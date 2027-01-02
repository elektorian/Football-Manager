const RECENT_MATCHES_COUNT = 5;

const SQUAD_MIN_COLUMN_WIDTH = 60;
const SQUAD_DEFAULT_COLUMN_WIDTH = 160;
const SQUAD_COLUMN_WIDTHS = {
    name: 240,
    age: 90,
    contractExpirationDate: 180
};
// Row metadata used for links/navigation; it must not become a visible column.
const SQUAD_META_KEYS = new Set(['playerId']);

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

    // Club squad state
    squadColumns: [],
    squadRows: [],
    squadSortColumn: null,
    squadSortDirection: 'asc',
    squadLoaded: false,
    _squadRequestSeq: 0,
    _squadResize: null,
    _restoredSquadWidths: null,
    _pendingScroll: {},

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

    resetSquadState() {
        this._squadRequestSeq += 1;
        this.squadColumns = [];
        this.squadRows = [];
        this.squadSortColumn = null;
        this.squadSortDirection = 'asc';
        this.squadLoaded = false;
        this._restoredSquadWidths = null;
        this.stopSquadColumnResize();
    },

    captureState() {
        const squadColumnWidths = {};
        (this.squadColumns || []).forEach(column => {
            squadColumnWidths[column.key] = column.width;
        });
        return {
            currentTab: this.currentTab,
            squadSortColumn: this.squadSortColumn,
            squadSortDirection: this.squadSortDirection,
            squadColumnWidths,
            scheduleSelectedYear: this.scheduleSelectedYear,
            scheduleSortColumn: this.scheduleSortColumn,
            scheduleSortDirection: this.scheduleSortDirection,
            scroll: {
                info: this._captureScroll('.club-info-scroll'),
                squad: this._captureScroll('#club-squad-content'),
                schedule: this._captureScroll('#club-schedule-content')
            }
        };
    },

    restoreState(snapshot) {
        if (!snapshot || typeof snapshot !== 'object') return;
        const validTabs = ['info', 'squad', 'schedule'];
        const tab = validTabs.includes(snapshot.currentTab) ? snapshot.currentTab : 'info';
        this.squadSortColumn = typeof snapshot.squadSortColumn === 'string' ? snapshot.squadSortColumn : null;
        this.squadSortDirection = snapshot.squadSortDirection === 'desc' ? 'desc' : 'asc';
        this._restoredSquadWidths = snapshot.squadColumnWidths && typeof snapshot.squadColumnWidths === 'object'
            ? snapshot.squadColumnWidths
            : null;
        this.scheduleSortColumn = snapshot.scheduleSortColumn === 'tournament' ? 'tournament' : 'date';
        this.scheduleSortDirection = snapshot.scheduleSortDirection === 'desc' ? 'desc' : 'asc';
        this.scheduleSelectedYear = Number.isInteger(snapshot.scheduleSelectedYear)
            ? snapshot.scheduleSelectedYear
            : null;
        this._pendingScroll = snapshot.scroll && typeof snapshot.scroll === 'object'
            ? { ...snapshot.scroll }
            : {};
        this.switchTab(tab);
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
        const selectors = {
            info: '.club-info-scroll',
            squad: '#club-squad-content',
            schedule: '#club-schedule-content'
        };
        const element = document.querySelector(selectors[key]);
        if (!element) return;
        element.scrollTop = Number(position.scrollTop) || 0;
        element.scrollLeft = Number(position.scrollLeft) || 0;
        delete this._pendingScroll[key];
    },

    init() {
        document.addEventListener('pointerdown', (e) => {
            const resizer = e.target.closest('.club-panel .club-squad-resizer');
            if (!resizer) return;
            e.preventDefault();
            e.stopPropagation();
            this.startSquadColumnResize(resizer, e);
        });
        document.addEventListener('pointermove', (e) => this.resizeSquadColumn(e));
        document.addEventListener('pointerup', () => this.stopSquadColumnResize());
        document.addEventListener('pointercancel', () => this.stopSquadColumnResize());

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

            const squadSortHeader = e.target.closest('.club-squad-sort-header');
            if (squadSortHeader) {
                if (e.target.closest('.club-squad-resizer')) return;
                this.sortSquad(squadSortHeader.dataset.squadSortKey);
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

        if (tab === 'squad' && !this.squadLoaded) {
            this.loadSquad();
        }
        if (tab === 'schedule' && !this.scheduleLoaded) {
            this.loadSchedule();
        }
        this._notifyStateChanged();
    },

    renderContent(clubId) {
        this.clubId = clubId;
        this.currentTab = 'info';
        this.resetScheduleState();
        this.resetSquadState();
        this._pendingScroll = {};
        this._restoredSquadWidths = null;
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
                        <div class="club-squad-scroll" id="club-squad-content">
                            <div class="tab-placeholder">Loading squad...</div>
                        </div>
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
            this._applyPendingScroll('info');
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
                <div class="match-opponent">${EntityLink.render('club', match.opponentId, match.opponentName || '')}</div>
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

    async loadSquad() {
        if (!this.clubId) return;

        const epoch = this.loadEpoch;
        const requestSeq = ++this._squadRequestSeq;
        this._renderSquadMessage('Loading squad...');

        try {
            const response = await fetch(`/panels/clubs/${this.clubId}/squad`);
            if (!response.ok) throw new Error('Failed to load club squad');
            const data = await response.json();
            if (epoch !== this.loadEpoch || requestSeq !== this._squadRequestSeq) return;

            const restoredSortColumn = this.squadSortColumn;
            const restoredSortDirection = this.squadSortDirection;
            const restoredWidths = this._restoredSquadWidths;
            this._restoredSquadWidths = null;

            this.squadRows = this._extractSquadRows(data);
            this.squadColumns = this._buildSquadColumns(this.squadRows);
            if (restoredWidths) {
                this.squadColumns.forEach(column => {
                    const width = Number(restoredWidths[column.key]);
                    if (Number.isFinite(width) && width >= SQUAD_MIN_COLUMN_WIDTH) {
                        column.width = Math.round(width);
                    }
                });
            }
            this.squadSortColumn = restoredSortColumn && this.squadColumns.some(column => column.key === restoredSortColumn)
                ? restoredSortColumn
                : null;
            this.squadSortDirection = restoredSortDirection === 'desc' ? 'desc' : 'asc';
            this.squadLoaded = true;
            this._renderSquadTable();
            this._applyPendingScroll('squad');
        } catch (error) {
            if (epoch !== this.loadEpoch || requestSeq !== this._squadRequestSeq) return;
            console.error('[ClubPanel] Error loading club squad:', error);
            this._renderSquadMessage('Failed to load squad data', true);
        }
    },

    _extractSquadRows(data) {
        let source = null;
        if (Array.isArray(data)) {
            source = data;
        } else if (data && Array.isArray(data.players)) {
            source = data.players;
        } else if (data && Array.isArray(data.rows)) {
            source = data.rows;
        }
        if (!Array.isArray(source)) return [];
        return source.filter(row => row && typeof row === 'object' && !Array.isArray(row));
    },

    _buildSquadColumns(rows) {
        const keys = [];
        const seen = new Set();
        rows.forEach(row => {
            Object.keys(row).forEach(key => {
                if (SQUAD_META_KEYS.has(key)) return;
                if (!seen.has(key)) {
                    seen.add(key);
                    keys.push(key);
                }
            });
        });

        return keys.map(key => ({
            key,
            label: this._formatSquadColumnLabel(key),
            width: SQUAD_COLUMN_WIDTHS[key] ?? SQUAD_DEFAULT_COLUMN_WIDTH
        }));
    },

    _formatSquadColumnLabel(key) {
        return String(key)
            .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
            .replace(/[_-]+/g, ' ')
            .trim()
            .replace(/\b\w/g, char => char.toUpperCase());
    },

    _renderSquadMessage(text, isError = false) {
        const content = document.getElementById('club-squad-content');
        if (!content) return;

        const className = isError ? 'error-message' : 'tab-placeholder';
        content.innerHTML = `<div class="${className}">${this._escapeHtml(text)}</div>`;
    },

    _renderSquadTable() {
        const content = document.getElementById('club-squad-content');
        if (!content) return;

        if (!this.squadColumns.length) {
            content.innerHTML = '<div class="tab-placeholder">No players found</div>';
            return;
        }

        const scrollTop = content.scrollTop;
        const scrollLeft = content.scrollLeft;
        const columns = this.squadColumns;
        const rows = this._getSortedSquadRows();
        const totalWidth = columns.reduce((sum, column) => sum + column.width, 0);

        const colgroup = columns.map(column => `
            <col data-squad-col-key="${this._escapeAttr(column.key)}" style="width:${column.width}px">
        `).join('');

        const headerCells = columns.map(column => {
            const isSorted = this.squadSortColumn === column.key;
            const sortClass = isSorted
                ? (this.squadSortDirection === 'asc' ? ' sort-asc' : ' sort-desc')
                : '';
            return `
                <th class="club-squad-sort-header${sortClass}"
                    data-squad-sort-key="${this._escapeAttr(column.key)}"
                    scope="col"
                    title="Click to sort">
                    <span class="squad-header-label">${this._escapeHtml(column.label)}</span>
                    <span class="club-squad-resizer" data-squad-resize-key="${this._escapeAttr(column.key)}" aria-hidden="true"></span>
                </th>
            `;
        }).join('');

        const bodyRows = rows.map(row => {
            const cells = columns.map(column => {
                const value = this._getSquadCellValue(row, column.key);
                const cellHtml = this._renderSquadCell(row, column, value);
                return `<td title="${this._escapeAttr(value)}">${cellHtml}</td>`;
            }).join('');
            return `<tr>${cells}</tr>`;
        }).join('');

        content.innerHTML = `
            <table class="league-table club-squad-table" style="width:${totalWidth}px">
                <colgroup>${colgroup}</colgroup>
                <thead>
                    <tr>${headerCells}</tr>
                </thead>
                <tbody>${bodyRows}</tbody>
            </table>
        `;

        content.scrollTop = scrollTop;
        content.scrollLeft = scrollLeft;
    },

    _renderSquadCell(row, column, value) {
        if (column.key === 'name' && row && row.playerId) {
            return EntityLink.render('player', row.playerId, value);
        }
        return this._escapeHtml(value);
    },

    _getSquadCellValue(row, key) {
        const value = row ? row[key] : '';
        return value === null || value === undefined ? '' : String(value);
    },

    _getSortedSquadRows() {
        if (!this.squadSortColumn) return [...this.squadRows];

        const column = this.squadSortColumn;
        const direction = this.squadSortDirection === 'asc' ? 1 : -1;

        return [...this.squadRows].sort((a, b) => {
            const left = this._getSquadCellValue(a, column);
            const right = this._getSquadCellValue(b, column);
            return left.localeCompare(right, undefined, { numeric: true, sensitivity: 'base' }) * direction;
        });
    },

    sortSquad(columnKey) {
        if (!columnKey || !this.squadColumns.some(column => column.key === columnKey)) return;

        if (this.squadSortColumn === columnKey) {
            this.squadSortDirection = this.squadSortDirection === 'asc' ? 'desc' : 'asc';
        } else {
            this.squadSortColumn = columnKey;
            this.squadSortDirection = 'asc';
        }
        this._renderSquadTable();
        this._notifyStateChanged();
    },

    startSquadColumnResize(resizer, event) {
        const key = resizer.dataset.squadResizeKey;
        const table = resizer.closest('.club-squad-table');
        const column = this.squadColumns.find(item => item.key === key);
        if (!table || !column) return;

        const col = Array.from(table.querySelectorAll('col')).find(item => item.dataset.squadColKey === key);
        if (!col) return;

        this.stopSquadColumnResize();
        this._squadResize = {
            key,
            startX: event.clientX,
            startWidth: column.width,
            col,
            table,
            resizer
        };
        resizer.classList.add('resizing');
        document.body.classList.add('squad-column-resizing');
    },

    resizeSquadColumn(event) {
        const resize = this._squadResize;
        if (!resize) return;

        const column = this.squadColumns.find(item => item.key === resize.key);
        if (!column) return;

        const width = Math.max(
            SQUAD_MIN_COLUMN_WIDTH,
            Math.round(resize.startWidth + event.clientX - resize.startX)
        );
        column.width = width;
        resize.col.style.width = `${width}px`;
        resize.table.style.width = `${this.squadColumns.reduce((sum, item) => sum + item.width, 0)}px`;
    },

    stopSquadColumnResize() {
        if (!this._squadResize) return;
        this._squadResize.resizer.classList.remove('resizing');
        this._squadResize = null;
        document.body.classList.remove('squad-column-resizing');
        this._notifyStateChanged();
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
            this._applyPendingScroll('schedule');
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
                    <td class="schedule-tournament-name">${EntityLink.render('tournament', match.tournamentId, match.tournamentName || '')}</td>
                    <td class="schedule-opponent-name">${EntityLink.render('club', match.opponentId, match.opponentName || '')}</td>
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
        this._notifyStateChanged();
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
        this._notifyStateChanged();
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
        if (window.EntityLink) {
            EntityLink.navigate('club', id);
            return;
        }
        if (window.Router && typeof window.Router.navigate === 'function') {
            window.Router.navigate('club', id);
            return;
        }
        AppState.selectedClubId = id;
        setState('club', id);
        window.location.hash = `club/${id}`;
    },

    _escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    },

    _escapeAttr(text) {
        return this._escapeHtml(String(text ?? ''))
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }
};

window.ClubPanel = ClubPanel;
