const RECENT_MATCHES_COUNT = 5;

const ClubPanel = {
    currentTab: 'info',
    clubId: null,
    clubName: null,

    // Club schedule state
    scheduleYears: [],
    scheduleSelectedYear: null,
    scheduleMatches: [],
    scheduleSortColumn: 'date',
    scheduleSortDirection: 'asc',
    scheduleLoaded: false,
    loadEpoch: 0,
    _scheduleRequestSeq: 0,

    resetScheduleState() {
        this.loadEpoch += 1;
        this.scheduleYears = [];
        this.scheduleSelectedYear = null;
        this.scheduleMatches = [];
        this.scheduleSortColumn = 'date';
        this.scheduleSortDirection = 'asc';
        this.scheduleLoaded = false;
        this.closeDropdown();
    },

    init() {
        document.addEventListener('click', (e) => {
            // Club schedule year dropdown
            const yearToggle = e.target.closest('.club-panel .selector-value-dropdown[data-club-dropdown="year"]');
            if (yearToggle) {
                this.toggleYearDropdown();
                return;
            }

            const yearOption = e.target.closest('.club-panel .selector-dropdown-option[data-club-dropdown="year"]');
            if (yearOption) {
                this.selectYearOption(yearOption.dataset.value);
                return;
            }

            // Clicks inside the dropdown (e.g. scrollbar) should not close it
            if (e.target.closest('.club-panel .selector-dropdown')) return;

            this.closeDropdown();

            // Ignore clicks outside the club panel (e.g. on tournaments tabs)
            if (!e.target.closest('.club-panel')) return;

            const tabBtn = e.target.closest('.tab-btn');
            if (tabBtn) {
                this.switchTab(tabBtn.dataset.tab);
                return;
            }

            const sortHeader = e.target.closest('.club-sort-header');
            if (sortHeader) {
                this.sortSchedule(sortHeader.dataset.sortKey);
                return;
            }

            const prevYear = e.target.closest('.club-schedule-prev');
            if (prevYear) {
                this.prevScheduleYear();
                return;
            }

            const nextYear = e.target.closest('.club-schedule-next');
            if (nextYear) {
                this.nextScheduleYear();
                return;
            }

            const scheduleLink = e.target.closest('.recent-matches-schedule-link');
            if (scheduleLink) {
                e.preventDefault();
                this.switchTab('schedule');
                return;
            }
        });
    },

    switchTab(tab) {
        this.currentTab = tab;

        const panel = document.querySelector('.club-panel');
        if (!panel) return;

        panel.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tab === tab);
        });

        panel.querySelectorAll('.tab-content').forEach(content => {
            content.classList.toggle('active', content.dataset.tab === tab);
        });

        if (tab === 'schedule' && !this.scheduleLoaded) {
            this.loadSchedule();
        }
    },

    renderContent(clubId) {
        this.clubId = clubId;
        this.currentTab = 'info';
        this.resetScheduleState();
        return `
            <div class="club-panel" data-club-id="${clubId}">
                <div class="club-tabs">
                    <button class="tab-btn active" data-tab="info">Info</button>
                    <button class="tab-btn" data-tab="squad">Squad</button>
                    <button class="tab-btn" data-tab="schedule">Schedule</button>
                </div>
                <div class="club-content">
                    <div class="tab-content active" data-tab="info">
                        <div class="club-info-scroll">
                            <div class="club-info-content">
                                <span class="club-info-name">Loading...</span>
                            </div>
                        </div>
                        <div class="recent-matches-widget">
                            <div class="recent-matches-header">
                                <a class="recent-matches-schedule-link" href="#">Все матчи</a>
                            </div>
                            <div class="recent-matches-list">
                                ${Array.from({ length: RECENT_MATCHES_COUNT }, () => this.renderEmptyMatchCard()).join('')}
                            </div>
                        </div>
                    </div>
                    <div class="tab-content" data-tab="squad">
                        <div class="tab-placeholder">Loading squad...</div>
                    </div>
                    <div class="tab-content" data-tab="schedule">
                        <div class="schedule-controls club-schedule-controls">
                            <div class="selector-group">
                                <span class="selector-label">season</span>
                                <button class="selector-btn club-schedule-prev">&lt;</button>
                                <span class="selector-value selector-value-dropdown" id="club-schedule-year-display" data-club-dropdown="year" title="Choose season">Loading...</span>
                                <button class="selector-btn club-schedule-next">&gt;</button>
                            </div>
                        </div>
                        <div class="club-schedule-scroll" id="club-schedule-content">
                            <div class="tab-placeholder">Loading schedule...</div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    async loadClubInfo() {
        if (!this.clubId) return;

        try {
            const response = await fetch(`/panels/clubs/${this.clubId}`);
            if (!response.ok) throw new Error('Failed to load club info');
            const data = await response.json();

            this.clubName = data.name;
            this.updateInfoTab(data.name);
            this.renderRecentMatches(data.recentMatches);
        } catch (error) {
            console.error('[ClubPanel] Error loading club info:', error);
            const name = 'Error loading club';
            this.updateInfoTab(name);
        }
    },

    updateInfoTab(name) {
        const el = document.querySelector('.club-info-name');
        if (el) {
            el.textContent = name;
        }
    },

    renderRecentMatches(matches) {
        const panel = document.querySelector('.club-panel');
        if (!panel) return;

        const list = panel.querySelector('.recent-matches-list');
        if (!list) return;

        const safeMatches = Array.isArray(matches)
            ? matches.slice(0, RECENT_MATCHES_COUNT)
            : [];
        const cards = [];
        for (let i = 0; i < RECENT_MATCHES_COUNT; i++) {
            cards.push(i < safeMatches.length
                ? this.renderMatchCard(safeMatches[i])
                : this.renderEmptyMatchCard());
        }
        list.innerHTML = cards.join('');
    },

    renderEmptyMatchCard() {
        return `
            <div class="recent-match-card recent-match-card-empty">
                <span class="recent-match-placeholder">\u2014</span>
            </div>
        `;
    },

    renderMatchCard(match) {
        const ourGoals = this.formatGoals(match.ourGoals);
        const opponentGoals = this.formatGoals(match.opponentGoals);

        return `
            <div class="recent-match-card">
                <div class="match-opponent">${this._escapeHtml(match.opponentName)}</div>
                <div class="match-score">${ourGoals} - ${opponentGoals}</div>
                <div class="match-date">${this.formatDate(match.date)}</div>
            </div>
        `;
    },

    formatGoals(value) {
        return value === null || value === undefined ? '\u2014' : String(value);
    },

    formatDate(dateStr) {
        if (!dateStr) return '';
        const parts = dateStr.split('-');
        if (parts.length !== 3) return dateStr;
        return `${parts[2]}.${parts[1]}.${parts[0]}`;
    },

    formatYear(year) {
        return `${year}/${String(year + 1).slice(-2)}`;
    },

    async loadSchedule() {
        if (!this.clubId) return;

        const epoch = this.loadEpoch;
        const requestSeq = ++this._scheduleRequestSeq;
        this._renderScheduleMessage('Loading schedule...');

        try {
            const params = new URLSearchParams();
            if (this.scheduleSelectedYear !== null) {
                params.append('year', this.scheduleSelectedYear);
            }
            const query = params.toString();
            const response = await fetch(`/panels/clubs/${this.clubId}/schedule${query ? `?${query}` : ''}`);
            if (!response.ok) throw new Error('Failed to load club schedule');
            const data = await response.json();
            if (epoch !== this.loadEpoch || requestSeq !== this._scheduleRequestSeq) return;

            this.scheduleYears = data.allYears || [];
            this.scheduleSelectedYear = data.year;
            this.scheduleMatches = Array.isArray(data.matches) ? data.matches : [];
            this.scheduleLoaded = true;
            this._updateScheduleSelector();
            this._renderScheduleTable();
        } catch (error) {
            if (epoch !== this.loadEpoch || requestSeq !== this._scheduleRequestSeq) return;
            console.error('[ClubPanel] Error loading club schedule:', error);
            this._renderScheduleMessage('Failed to load schedule data', true);
        }
    },

    _updateScheduleSelector() {
        const display = document.getElementById('club-schedule-year-display');
        if (!display) return;

        display.textContent = this.scheduleSelectedYear !== null
            ? this.formatYear(this.scheduleSelectedYear)
            : 'N/A';
    },

    _renderScheduleMessage(text, isError = false) {
        const content = document.getElementById('club-schedule-content');
        if (!content) return;

        const className = isError ? 'error-message' : 'tab-placeholder';
        content.innerHTML = `<div class="${className}">${this._escapeHtml(text)}</div>`;
    },

    _renderScheduleTable() {
        const content = document.getElementById('club-schedule-content');
        if (!content) return;

        if (!this.scheduleMatches.length) {
            content.innerHTML = '<div class="tab-placeholder">No matches found for this season</div>';
            return;
        }

        const matches = this._getSortedScheduleMatches();
        const rowsHtml = matches.map(match => {
            const ourGoals = match.ourGoals !== null && match.ourGoals !== undefined
                ? match.ourGoals.toString()
                : '';
            const opponentGoals = match.opponentGoals !== null && match.opponentGoals !== undefined
                ? match.opponentGoals.toString()
                : '';
            const date = match.date ? this.formatDate(match.date) : '';

            return `
                <tr>
                    <td class="schedule-tournament-name">${this._escapeHtml(match.tournamentName || '')}</td>
                    <td class="schedule-opponent-name">${this._escapeHtml(match.opponentName || '')}</td>
                    <td>
                        <span class="match-score">
                            <span class="score-home">${ourGoals}</span> : <span class="score-away">${opponentGoals}</span>
                        </span>
                    </td>
                    <td class="schedule-date">${date}</td>
                </tr>
            `;
        }).join('');

        const sortClass = column => {
            if (this.scheduleSortColumn !== column) return '';
            return this.scheduleSortDirection === 'asc' ? ' sort-asc' : ' sort-desc';
        };

        content.innerHTML = `
            <table class="league-table club-schedule-table">
                <thead>
                    <tr>
                        <th class="club-sort-header${sortClass('tournament')}" data-sort-key="tournament">Tournament</th>
                        <th>Opponent</th>
                        <th>Result</th>
                        <th class="club-sort-header${sortClass('date')}" data-sort-key="date">Date</th>
                    </tr>
                </thead>
                <tbody>${rowsHtml}</tbody>
            </table>
        `;
    },

    _getSortedScheduleMatches() {
        const column = this.scheduleSortColumn;
        const direction = this.scheduleSortDirection === 'asc' ? 1 : -1;

        return [...this.scheduleMatches].sort((a, b) => {
            let comparison;
            if (column === 'tournament') {
                comparison = (a.tournamentName || '').localeCompare(b.tournamentName || '');
                if (comparison === 0) {
                    comparison = (a.date || '').localeCompare(b.date || '');
                }
            } else {
                comparison = (a.date || '').localeCompare(b.date || '');
                if (comparison === 0) {
                    comparison = (a.tournamentName || '').localeCompare(b.tournamentName || '');
                }
            }
            return comparison * direction;
        });
    },

    sortSchedule(column) {
        if (column !== 'tournament' && column !== 'date') return;

        if (this.scheduleSortColumn === column) {
            this.scheduleSortDirection = this.scheduleSortDirection === 'asc' ? 'desc' : 'asc';
        } else {
            this.scheduleSortColumn = column;
            this.scheduleSortDirection = 'asc';
        }
        this._renderScheduleTable();
    },

    toggleYearDropdown() {
        const toggle = document.getElementById('club-schedule-year-display');
        if (!toggle) return;

        const existing = toggle.parentElement.querySelector('.selector-dropdown');
        this.closeDropdown();
        if (existing || !this.scheduleYears.length) return;

        const dropdown = document.createElement('div');
        dropdown.className = 'selector-dropdown';
        dropdown.innerHTML = this.scheduleYears.map(year => `
            <div class="selector-dropdown-option${year === this.scheduleSelectedYear ? ' selected' : ''}"
                 data-club-dropdown="year"
                 data-value="${year}">${this._escapeHtml(this.formatYear(year))}</div>
        `).join('');

        toggle.parentElement.appendChild(dropdown);

        const selectedOption = dropdown.querySelector('.selector-dropdown-option.selected');
        if (selectedOption && typeof selectedOption.scrollIntoView === 'function') {
            selectedOption.scrollIntoView({ block: 'nearest' });
        }
    },

    selectYearOption(rawValue) {
        const value = Number(rawValue);
        this.closeDropdown();
        if (rawValue === undefined || Number.isNaN(value)) return;

        this._selectScheduleYear(value);
    },

    _selectScheduleYear(year) {
        if (year === null || year === undefined || year === this.scheduleSelectedYear) return;

        this.scheduleSelectedYear = year;
        this._updateScheduleSelector();
        this.loadSchedule();
    },

    prevScheduleYear() {
        if (!this.scheduleYears.length) return;
        const idx = this.scheduleYears.indexOf(this.scheduleSelectedYear);
        if (idx > 0) {
            this._selectScheduleYear(this.scheduleYears[idx - 1]);
        }
    },

    nextScheduleYear() {
        if (!this.scheduleYears.length) return;
        const idx = this.scheduleYears.indexOf(this.scheduleSelectedYear);
        if (idx >= 0 && idx < this.scheduleYears.length - 1) {
            this._selectScheduleYear(this.scheduleYears[idx + 1]);
        }
    },

    closeDropdown() {
        document.querySelectorAll('.club-panel .selector-dropdown').forEach(dropdown => dropdown.remove());
    },

    navigateToClub(id, name) {
        window.location.hash = `club/${id}`;
        setState('club', id);
        if (AppState) {
            AppState.selectedClubId = id;
        }
    },

    _escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
};

window.ClubPanel = ClubPanel;
