const PLAYER_HISTORY_COLUMNS = [
    { key: 'season', label: 'Season', numeric: true },
    { key: 'clubName', label: 'Club', numeric: false },
    { key: 'tournamentName', label: 'Tournament', numeric: false },
    { key: 'matchesFromStart', label: 'Matches', numeric: true },
    { key: 'goals', label: 'Goals', numeric: true },
    { key: 'assists', label: 'Assists', numeric: true }
];

// Bottom-to-top, left-to-right order matching the pitch mockup.
const PLAYER_TACTICAL_POSITIONS = [
    { key: 'GK', left: 50, top: 93 },
    { key: 'LD', left: 12, top: 78 },
    { key: 'CD', left: 37, top: 78 },
    { key: 'CD', left: 63, top: 78 },
    { key: 'RD', left: 88, top: 78 },
    { key: 'DM', left: 50, top: 63 },
    { key: 'LM', left: 12, top: 48 },
    { key: 'CM', left: 37, top: 48 },
    { key: 'CM', left: 63, top: 48 },
    { key: 'RM', left: 88, top: 48 },
    { key: 'LF', left: 12, top: 32 },
    { key: 'AM', left: 50, top: 32 },
    { key: 'RF', left: 88, top: 32 },
    { key: 'CF', left: 50, top: 16 }
];

// Port of backend TacticalRoleKnowledge.fromLevel bands (0/5/10/15/19)
// applied to the 0..20 role knowledge scale.
const PLAYER_TACTICAL_ROLE_LEVELS = [
    { className: 'awful', minKnowledge: 0 },
    { className: 'bad', minKnowledge: 5 },
    { className: 'medium', minKnowledge: 10 },
    { className: 'good', minKnowledge: 15 },
    { className: 'great', minKnowledge: 19 }
];

function resolvePlayerTacticalRoleLevel(knowledge) {
    const value = Math.max(0, Math.min(20, Number(knowledge)));
    let level = PLAYER_TACTICAL_ROLE_LEVELS[0];
    for (const candidate of PLAYER_TACTICAL_ROLE_LEVELS) {
        if (value >= candidate.minKnowledge) level = candidate;
    }
    return level.className;
}

function extractPlayerTacticalRoleNumber(rawValue) {
    if (rawValue === null || rawValue === undefined || rawValue === '') return null;
    const candidate = typeof rawValue === 'object' ? rawValue.value : rawValue;
    if (candidate === null || candidate === undefined || candidate === '') return null;
    const value = Number(candidate);
    return Number.isFinite(value) ? value : null;
}

const PlayerPanel = {
    currentTab: 'profile',
    playerId: null,
    profile: null,

    // Player history state
    historyPeriods: [],
    historySummary: { matches: 0, matchesFromBench: null, goals: 0, assists: 0 },
    historySortColumn: 'season',
    historySortDirection: 'desc',
    historyLoaded: false,
    _historyRequestSeq: 0,
    _pendingScroll: {},

    loadEpoch: 0,
    _profileRequestSeq: 0,

    init() {
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.player-panel')) return;

            const tabBtn = e.target.closest('.player-panel .tab-btn');
            if (tabBtn) {
                this.switchTab(tabBtn.dataset.tab);
                return;
            }

            const historySortHeader = e.target.closest('.player-history-sort-header');
            if (historySortHeader) {
                this.sortHistory(historySortHeader.dataset.historySortKey);
            }
        });
    },

    renderContent(playerId) {
        this.playerId = playerId && playerId !== 'player' ? String(playerId) : null;
        this.currentTab = 'profile';
        this.profile = null;
        this._profileRequestSeq += 1;

        this.historyPeriods = [];
        this.historySummary = { matches: 0, matchesFromBench: null, goals: 0, assists: 0 };
        this.historySortColumn = 'season';
        this.historySortDirection = 'desc';
        this.historyLoaded = false;
        this._historyRequestSeq += 1;
        this._pendingScroll = {};
        this.loadEpoch += 1;

        return `
            <div class="player-panel" data-player-id="${this._escapeAttr(this.playerId || '')}">
                <div class="player-tabs">
                    <button class="tab-btn active" data-tab="profile">Profile</button>
                    <button class="tab-btn" data-tab="history">History</button>
                </div>
                <div class="player-content">
                    <div class="tab-content active" data-tab="profile">
                        <div id="player-profile-content" class="player-profile-content">
                            ${this.playerId
                                ? '<div class="tab-placeholder">Loading profile...</div>'
                                : '<div class="tab-placeholder">Player not selected</div>'}
                        </div>
                    </div>
                    <div class="tab-content" data-tab="history">
                        <div class="player-history-scroll" id="player-history-content">
                            ${this.playerId
                                ? '<div class="tab-placeholder">Loading history...</div>'
                                : '<div class="tab-placeholder">Player not selected</div>'}
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    switchTab(tab) {
        this.currentTab = tab;

        const panel = document.querySelector('.player-panel');
        if (!panel) return;

        panel.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tab === tab);
        });
        panel.querySelectorAll('.tab-content').forEach(content => {
            content.classList.toggle('active', content.dataset.tab === tab);
        });

        if (tab === 'history' && !this.historyLoaded && this.playerId) {
            this.loadHistory();
        }
        this._notifyStateChanged();
    },

    captureState() {
        return {
            currentTab: this.currentTab,
            historySortColumn: this.historySortColumn,
            historySortDirection: this.historySortDirection,
            scroll: {
                profile: this._captureScroll('.player-content .tab-content[data-tab="profile"]'),
                history: this._captureScroll('.player-history-scroll')
            }
        };
    },

    restoreState(snapshot) {
        if (!snapshot || typeof snapshot !== 'object') return;
        if (snapshot.historySortColumn && PLAYER_HISTORY_COLUMNS.some(column => column.key === snapshot.historySortColumn)) {
            this.historySortColumn = snapshot.historySortColumn;
        }
        this.historySortDirection = snapshot.historySortDirection === 'asc' ? 'asc' : 'desc';
        this._pendingScroll = snapshot.scroll && typeof snapshot.scroll === 'object'
            ? { ...snapshot.scroll }
            : {};
        this.switchTab(snapshot.currentTab === 'history' ? 'history' : 'profile');
    },

    _notifyStateChanged() {
        if (window.Router && typeof window.Router.saveCurrentState === 'function') {
            window.Router.saveCurrentState();
        }
    },

    _captureScroll(selector) {
        const element = document.querySelector(selector);
        if (!element) return null;
        return { scrollTop: element.scrollTop, scrollLeft: element.scrollLeft };
    },

    _applyPendingScroll(key) {
        const position = this._pendingScroll && this._pendingScroll[key];
        if (!position) return;
        const selector = key === 'history'
            ? '.player-history-scroll'
            : '.player-content .tab-content[data-tab="profile"]';
        const element = document.querySelector(selector);
        if (!element) return;
        element.scrollTop = Number(position.scrollTop) || 0;
        element.scrollLeft = Number(position.scrollLeft) || 0;
        delete this._pendingScroll[key];
    },

    async loadProfile() {
        if (!this.playerId) return;

        const epoch = this.loadEpoch;
        const requestSeq = ++this._profileRequestSeq;
        this._renderProfileMessage('Loading profile...');

        try {
            const response = await fetch(`/panel/player/${encodeURIComponent(this.playerId)}/profile`);
            if (!response.ok) throw new Error('Failed to load player profile');
            const data = await response.json();
            if (epoch !== this.loadEpoch || requestSeq !== this._profileRequestSeq) return;

            this.profile = data;
            this._renderProfile(data);
        } catch (error) {
            if (epoch !== this.loadEpoch || requestSeq !== this._profileRequestSeq) return;
            console.error('[PlayerPanel] Error loading player profile:', error);
            this._renderProfileMessage('Failed to load player profile', true);
        }
    },

    _renderProfileMessage(text, isError = false) {
        const content = document.getElementById('player-profile-content');
        if (!content) return;
        const className = isError ? 'error-message' : 'tab-placeholder';
        content.innerHTML = `<div class="${className}">${this._escapeHtml(text)}</div>`;
    },

    _renderProfile(profile) {
        const content = document.getElementById('player-profile-content');
        if (!content) return;

        if (!profile || typeof profile !== 'object') {
            content.innerHTML = '<div class="tab-placeholder">No profile data</div>';
            return;
        }

        const name = profile.name === null || profile.name === undefined ? '' : String(profile.name);
        const age = profile.age === null || profile.age === undefined ? '\u2014' : String(profile.age);
        const birthday = this._formatDate(profile.birthday) || '\u2014';
        const contract = profile.contract;
        const hasContract = contract && typeof contract === 'object';
        const clubHtml = hasContract
            ? EntityLink.render('club', contract.clubId, contract.clubName || '')
            : '\u2014';
        const contractUntil = hasContract && contract.endYear !== null && contract.endYear !== undefined
            ? String(contract.endYear)
            : '\u2014';

        content.innerHTML = `
            <div class="player-profile">
                <div class="player-profile-info">
                    <div class="player-profile-name">${this._escapeHtml(name)}</div>
                    <div class="player-profile-photo" aria-hidden="true"></div>
                    <div class="player-profile-block player-profile-personal">
                        <div class="player-profile-row">
                            <span class="player-profile-label">Age:</span>
                            <span class="player-profile-value">${this._escapeHtml(age)}</span>
                        </div>
                        <div class="player-profile-row">
                            <span class="player-profile-label">Birthday:</span>
                            <span class="player-profile-value">${this._escapeHtml(birthday)}</span>
                        </div>
                    </div>
                    <div class="player-profile-block player-profile-contract">
                        <div class="player-profile-row">
                            <span class="player-profile-label">Contract:</span>
                            <span class="player-profile-value">${clubHtml}</span>
                        </div>
                        <div class="player-profile-row">
                            <span class="player-profile-label">until:</span>
                            <span class="player-profile-value">${this._escapeHtml(contractUntil)}</span>
                        </div>
                    </div>
                </div>
                ${this._renderTacticalRoles(profile.tacticalRolesAbility, profile.tacticalRolesKnowledge)}
            </div>
        `;
        this._applyPendingScroll('profile');
    },

    _renderTacticalRoles(tacticalRolesAbility, tacticalRolesKnowledge) {
        const abilities = tacticalRolesAbility && typeof tacticalRolesAbility === 'object' ? tacticalRolesAbility : {};
        const knowledge = tacticalRolesKnowledge && typeof tacticalRolesKnowledge === 'object' ? tacticalRolesKnowledge : {};
        const hasOwn = Object.prototype.hasOwnProperty;
        const dots = PLAYER_TACTICAL_POSITIONS.map(position => {
            if (!hasOwn.call(knowledge, position.key)) return '';
            const knowledgeValue = extractPlayerTacticalRoleNumber(knowledge[position.key]);
            const ability = extractPlayerTacticalRoleNumber(abilities[position.key]);
            if (knowledgeValue === null || ability === null) return '';

            const level = resolvePlayerTacticalRoleLevel(knowledgeValue);
            const label = this._escapeAttr(`${position.key}: ${ability}`);
            return `
                <div class="tactical-role-marker" style="left: ${position.left}%; top: ${position.top}%;" title="${label}" aria-label="${label}">
                    <div class="tactical-role-dot role-${level}"></div>
                    <span class="tactical-role-ability">${this._escapeHtml(String(ability))}</span>
                </div>
            `;
        }).join('');

        return `
            <div class="player-tactical-pitch" role="img" aria-label="Tactical roles">
                <div class="tactical-pitch-halfway"></div>
                <div class="tactical-pitch-circle"></div>
                <div class="tactical-pitch-box tactical-pitch-box-top"></div>
                <div class="tactical-pitch-box tactical-pitch-box-bottom"></div>
                ${dots}
            </div>
        `;
    },

    async loadHistory() {
        if (!this.playerId) return;

        const epoch = this.loadEpoch;
        const requestSeq = ++this._historyRequestSeq;
        this._renderHistoryMessage('Loading history...');

        try {
            const response = await fetch(`/panel/player/${encodeURIComponent(this.playerId)}/history`);
            if (!response.ok) throw new Error('Failed to load player history');
            const data = await response.json();
            if (epoch !== this.loadEpoch || requestSeq !== this._historyRequestSeq) return;

            this.historyPeriods = Array.isArray(data.periods) ? data.periods : [];
            const hasBenchData = this.historyPeriods.some(period =>
                period && period.matchesFromBench !== null && period.matchesFromBench !== undefined && period.matchesFromBench !== ''
            );
            this.historySummary = {
                matches: this._toNumber(data.matchesSum),
                matchesFromBench: hasBenchData
                    ? this.historyPeriods.reduce((sum, period) => sum + this._toNumber(period ? period.matchesFromBench : 0), 0)
                    : null,
                goals: this._toNumber(data.goalsSum),
                assists: this._toNumber(data.assistsSum)
            };
            this.historyLoaded = true;
            this._renderHistoryTable();
        } catch (error) {
            if (epoch !== this.loadEpoch || requestSeq !== this._historyRequestSeq) return;
            console.error('[PlayerPanel] Error loading player history:', error);
            this._renderHistoryMessage('Failed to load player history', true);
        }
    },

    _renderHistoryMessage(text, isError = false) {
        const content = document.getElementById('player-history-content');
        if (!content) return;
        const className = isError ? 'error-message' : 'tab-placeholder';
        content.innerHTML = `<div class="${className}">${this._escapeHtml(text)}</div>`;
    },

    _renderHistoryTable() {
        const content = document.getElementById('player-history-content');
        if (!content) return;

        const periods = this._getSortedHistoryPeriods();
        const headerCells = PLAYER_HISTORY_COLUMNS.map(column => {
            const isSorted = this.historySortColumn === column.key;
            const sortClass = isSorted
                ? (this.historySortDirection === 'asc' ? ' sort-asc' : ' sort-desc')
                : '';
            return `
                <th class="sortable-header player-history-sort-header${sortClass}"
                    data-history-sort-key="${this._escapeAttr(column.key)}"
                    scope="col"
                    title="Click to sort">${this._escapeHtml(column.label)}</th>
            `;
        }).join('');

        const rowsHtml = periods.map(period => `
            <tr>
                <td class="history-season">${this._escapeHtml(this._value(period.season))}</td>
                <td class="history-club">${EntityLink.render('club', period.clubId, period.clubName || '')}</td>
                <td class="history-tournament">${EntityLink.render('tournament', period.tournamentId, period.tournamentName || '')}</td>
                <td class="history-number">${this._escapeHtml(this._formatMatchCount(period.matchesFromStart, period.matchesFromBench))}</td>
                <td class="history-number">${this._escapeHtml(this._value(period.goals))}</td>
                <td class="history-number">${this._escapeHtml(this._value(period.assists))}</td>
            </tr>
        `).join('');

        const summary = this.historySummary || { matches: 0, matchesFromBench: null, goals: 0, assists: 0 };
        const summaryRow = `
            <tr class="player-history-summary-row">
                <td></td>
                <td></td>
                <td></td>
                <td class="history-number">${this._escapeHtml(this._formatMatchCount(summary.matches, summary.matchesFromBench))}</td>
                <td class="history-number">${this._escapeHtml(this._value(summary.goals))}</td>
                <td class="history-number">${this._escapeHtml(this._value(summary.assists))}</td>
            </tr>
        `;

        content.innerHTML = `
            <table class="league-table player-history-table">
                <thead>
                    <tr>${headerCells}</tr>
                </thead>
                <tbody>
                    ${rowsHtml}
                    ${summaryRow}
                </tbody>
            </table>
        `;
        this._applyPendingScroll('history');
    },

    _getSortedHistoryPeriods() {
        const column = this.historySortColumn;
        const direction = this.historySortDirection === 'asc' ? 1 : -1;
        const columnConfig = PLAYER_HISTORY_COLUMNS.find(item => item.key === column);
        if (!columnConfig) return [...this.historyPeriods];

        return [...this.historyPeriods].sort((a, b) => {
            const comparison = this._compareHistoryValues(
                a ? a[column] : null,
                b ? b[column] : null,
                columnConfig.numeric
            );
            if (comparison !== 0) return comparison * direction;

            const seasonComparison = this._compareHistoryValues(
                a ? a.season : null,
                b ? b.season : null,
                true
            );
            if (seasonComparison !== 0) return seasonComparison;

            const clubComparison = this._compareText(a ? a.clubName : '', b ? b.clubName : '');
            if (clubComparison !== 0) return clubComparison;

            return this._compareText(a ? a.tournamentName : '', b ? b.tournamentName : '');
        });
    },

    _compareHistoryValues(left, right, numeric) {
        if (numeric) {
            const leftNumber = this._toNumber(left);
            const rightNumber = this._toNumber(right);
            return leftNumber - rightNumber;
        }
        return this._compareText(left, right);
    },

    _compareText(left, right) {
        return String(left ?? '').localeCompare(String(right ?? ''), undefined, {
            numeric: true,
            sensitivity: 'base'
        });
    },

    _toNumber(value) {
        if (value === null || value === undefined || value === '') return 0;
        const number = Number(value);
        return Number.isFinite(number) ? number : 0;
    },

    _value(value) {
        return value === null || value === undefined ? '' : String(value);
    },

    sortHistory(columnKey) {
        if (!columnKey || !PLAYER_HISTORY_COLUMNS.some(column => column.key === columnKey)) return;

        if (this.historySortColumn === columnKey) {
            this.historySortDirection = this.historySortDirection === 'asc' ? 'desc' : 'asc';
        } else {
            this.historySortColumn = columnKey;
            this.historySortDirection = 'asc';
        }
        this._renderHistoryTable();
        this._notifyStateChanged();
    },

    _formatMatchCount(matches, matchesFromBench) {
        const total = this._value(matches);
        if (total === '' || matchesFromBench === null || matchesFromBench === undefined || matchesFromBench === '') {
            return total;
        }
        if (this._toNumber(matchesFromBench) === 0) {
            return total;
        }
        return `${total}(${this._value(matchesFromBench)})`;
    },

    _formatDate(value) {
        if (!value) return '';
        const parts = String(value).split('-');
        if (parts.length !== 3) return String(value);
        return `${parts[2]}.${parts[1]}.${parts[0]}`;
    },

    resetState() {
        this.loadEpoch += 1;
        this._historyRequestSeq += 1;
        this.profile = null;
        this.historyPeriods = [];
        this.historySummary = { matches: 0, matchesFromBench: null, goals: 0, assists: 0 };
        this.historyLoaded = false;
        this.playerId = null;
        this._pendingScroll = {};
    },

    _escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text === null || text === undefined ? '' : String(text);
        return div.innerHTML;
    },

    _escapeAttr(text) {
        return this._escapeHtml(text)
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }
};

window.PlayerPanel = PlayerPanel;
