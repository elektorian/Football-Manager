const TournamentsPanel = {
    currentTab: 'league-info',
    tournamentId: null,

    // League table state
    leagueYears: [],
    leagueSelectedYear: null,
    leagueLeagueData: null,

    // Schedule state
    scheduleYears: [],
    scheduleSelectedYear: null,
    scheduleStages: [],
    scheduleSelectedStage: null,

    // Used to ignore stale responses after navigating away from the panel
    loadEpoch: 0,
    _scheduleRequestSeq: 0,
    _leagueRequestSeq: 0,
    _pendingRestore: null,
    _pendingScroll: {},

    resetState() {
        this.loadEpoch += 1;
        this.currentTab = 'league-info';
        this.leagueYears = [];
        this.leagueSelectedYear = null;
        this.leagueLeagueData = null;
        this.scheduleYears = [];
        this.scheduleSelectedYear = null;
        this.scheduleStages = [];
        this.scheduleSelectedStage = null;
        this._pendingRestore = null;
        this._pendingScroll = {};
        this.closeDropdown();
    },

    captureState() {
        return {
            currentTab: this.currentTab,
            leagueSelectedYear: this.leagueSelectedYear,
            scheduleSelectedYear: this.scheduleSelectedYear,
            scheduleSelectedStage: this.scheduleSelectedStage,
            scroll: {
                table: this._captureScroll('#league-table-wrapper'),
                schedule: this._captureScroll('#schedule-content')
            }
        };
    },

    restoreState(snapshot) {
        if (!snapshot || typeof snapshot !== 'object') return;
        this._pendingRestore = snapshot;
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
        const selector = key === 'table' ? '#league-table-wrapper' : '#schedule-content';
        const element = document.querySelector(selector);
        if (!element) return;
        element.scrollTop = Number(position.scrollTop) || 0;
        element.scrollLeft = Number(position.scrollLeft) || 0;
        delete this._pendingScroll[key];
    },

    init() {
        document.addEventListener('click', (e) => {
            // Dropdown toggles (season / round selectors)
            const toggle = e.target.closest('.selector-value-dropdown[data-dropdown]');
            if (toggle && toggle.closest('.tournaments-panel')) {
                this.toggleSelectorDropdown(toggle.dataset.dropdown);
                return;
            }

            // Dropdown option selection
            const option = e.target.closest('.selector-dropdown-option');
            if (option && option.closest('.tournaments-panel')) {
                this.selectDropdownOption(option.dataset.dropdown, option.dataset.value);
                return;
            }

            // Clicks inside the dropdown (e.g. scrollbar) should not close it
            if (e.target.closest('.selector-dropdown')) return;

            this.closeDropdown();

            // Ignore clicks outside the tournaments panel (e.g. on club tabs)
            if (!e.target.closest('.tournaments-panel')) return;

            // Tab switching
            const tabBtn = e.target.closest('.tab-btn');
            if (tabBtn) {
                this.switchTab(tabBtn.dataset.tab);
                return;
            }

            // Selector arrow buttons
            const prevBtn = e.target.closest('.selector-prev');
            if (prevBtn) {
                const selector = prevBtn.dataset.selector;
                if (selector === 'year') {
                    this.prevYear();
                } else if (selector === 'stage') {
                    this.prevStage();
                }
                return;
            }

            const nextBtn = e.target.closest('.selector-next');
            if (nextBtn) {
                const selector = nextBtn.dataset.selector;
                if (selector === 'year') {
                    this.nextYear();
                } else if (selector === 'stage') {
                    this.nextStage();
                }
                return;
            }

            // League table year selector buttons
            const leaguePrev = e.target.closest('.league-year-prev');
            if (leaguePrev) {
                this.leaguePrevYear();
                return;
            }

            const leagueNext = e.target.closest('.league-year-next');
            if (leagueNext) {
                this.leagueNextYear();
                return;
            }
        });
    },

    switchTab(tab) {
        this.currentTab = tab;

        const panel = document.querySelector('.tournaments-panel');
        if (!panel) return;

        // Update tab button styles
        panel.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tab === tab);
        });

        // Show/hide tab content
        panel.querySelectorAll('.tab-content').forEach(content => {
            const contentTab = content.dataset.tab;
            content.style.display = contentTab === tab ? 'block' : 'none';
        });

        // Load schedule data lazily on first switch
        const scheduleContent = panel.querySelector('.tab-content[data-tab="schedule"]');
        if (tab === 'schedule' && scheduleContent && !scheduleContent.dataset.loaded) {
            this.loadScheduleData().then(() => {
                scheduleContent.dataset.loaded = 'true';
            });
        }
        this._notifyStateChanged();
    },

    renderContent(tournamentId) {
        this.tournamentId = tournamentId;
        return `
            <div class="tournaments-panel" data-tournament-id="${tournamentId}">
                <div class="tournaments-tabs">
                    <button class="tab-btn active" data-tab="league-info">League info</button>
                    <button class="tab-btn" data-tab="table">Table</button>
                    <button class="tab-btn" data-tab="schedule">Schedule</button>
                </div>
                <div class="tab-content active" data-tab="league-info">
                    <div class="placeholder">League info panel content</div>
                </div>
                <div class="tab-content" data-tab="table">
                    <div class="schedule-controls">
                        <div class="selector-group">
                            <span class="selector-label">season</span>
                            <button class="selector-btn league-year-prev">&lt;</button>
                            <span class="selector-value selector-value-dropdown" id="league-year-display" data-dropdown="league-year" title="Choose season">Loading...</span>
                            <button class="selector-btn league-year-next">&gt;</button>
                        </div>
                    </div>
                    <div class="league-table-wrapper" id="league-table-wrapper">
                        <div class="placeholder">Loading league table...</div>
                    </div>
                </div>
                <div class="tab-content" data-tab="schedule">
                    <div class="schedule-controls">
                        <div class="selector-group">
                            <span class="selector-label">season</span>
                            <button class="selector-btn selector-prev" data-selector="year">&lt;</button>
                            <span class="selector-value selector-value-dropdown" id="schedule-year-display" data-dropdown="schedule-year" title="Choose season">Loading...</span>
                            <button class="selector-btn selector-next" data-selector="year">&gt;</button>
                        </div>
                        <div class="selector-group">
                            <span class="selector-label">round</span>
                            <button class="selector-btn selector-prev" data-selector="stage">&lt;</button>
                            <span class="selector-value selector-value-dropdown" id="schedule-stage-display" data-dropdown="schedule-stage" title="Choose round">Loading...</span>
                            <button class="selector-btn selector-next" data-selector="stage">&gt;</button>
                        </div>
                    </div>
                    <div class="schedule-content" id="schedule-content">
                        <div class="placeholder">Loading schedule...</div>
                    </div>
                </div>
            </div>
        `;
    },

    async loadPageContent(tournamentId) {
        const panelContent = document.getElementById('panel-content');
        if (!panelContent) return;

        const restore = this._pendingRestore && typeof this._pendingRestore === 'object'
            ? this._pendingRestore
            : null;
        this.resetState();
        const epoch = this.loadEpoch;
        this._pendingScroll = restore && restore.scroll && typeof restore.scroll === 'object'
            ? { ...restore.scroll }
            : {};

        let restoredTab = 'league-info';
        if (restore) {
            if (['league-info', 'table', 'schedule'].includes(restore.currentTab)) {
                restoredTab = restore.currentTab;
            }
            const restoredYear = Number.isInteger(restore.scheduleSelectedYear)
                ? restore.scheduleSelectedYear
                : null;
            const restoredLeagueYear = Number.isInteger(restore.leagueSelectedYear)
                ? restore.leagueSelectedYear
                : restoredYear;
            const restoredStage = Number.isInteger(restore.scheduleSelectedStage)
                ? restore.scheduleSelectedStage
                : null;
            this.scheduleSelectedYear = restoredYear;
            this.scheduleSelectedStage = restoredStage;
            this.leagueSelectedYear = restoredLeagueYear;
        }

        panelContent.innerHTML = this.renderContent(tournamentId);
        const scheduleContent = panelContent.querySelector('.tab-content[data-tab="schedule"]');
        if (scheduleContent) {
            scheduleContent.dataset.loaded = 'true';
        }
        this.switchTab(restoredTab);

        // Load league table data (restored year or backend default season)
        const leagueSeq = ++this._leagueRequestSeq;
        const leagueResponse = await this._fetchLeagueData(tournamentId, this.leagueSelectedYear);
        if (epoch !== this.loadEpoch || leagueSeq !== this._leagueRequestSeq) return;
        if (!document.querySelector('.tournaments-panel')) return;
        if (leagueResponse) {
            this.leagueLeagueData = leagueResponse.leagueData;

            const leagueWrapper = document.getElementById('league-table-wrapper');
            if (leagueWrapper) {
                leagueWrapper.innerHTML = LeagueTable.render(this.leagueLeagueData);
                this._applyPendingScroll('table');
            }
        } else {
            const leagueWrapper = document.getElementById('league-table-wrapper');
            if (leagueWrapper) {
                leagueWrapper.innerHTML = '<div class="error-message">Failed to load league data</div>';
            }
        }

        // Load schedule data (restored year/stage or backend defaults)
        this.loadScheduleData().then(() => {
            if (epoch !== this.loadEpoch) return;

            const currentScheduleContent = document.querySelector('.tournaments-panel .tab-content[data-tab="schedule"]');
            if (currentScheduleContent) {
                currentScheduleContent.dataset.loaded = 'true';
            }
        });
    },

    _applyScheduleData(data) {
        this.scheduleYears = data.allYears || [];
        this.scheduleSelectedYear = data.selectedYear;
        this.scheduleStages = data.allRounds || [];
        this.scheduleSelectedStage = data.selectedRound;

        // Year is shared between the Table and Schedule tabs
        this.leagueYears = this.scheduleYears;
        const leagueYearChanged = this.leagueSelectedYear !== null
            && this.leagueSelectedYear !== this.scheduleSelectedYear;
        if (this.scheduleSelectedYear !== null) {
            this.leagueSelectedYear = this.scheduleSelectedYear;
        }
        if (leagueYearChanged) {
            this._loadLeagueTableForYear(this.leagueSelectedYear);
        }

        this._updateScheduleSelectors();
        this._renderScheduleMatches(data.matches);
        this._notifyStateChanged();
    },

    async _fetchLeagueData(tournamentId, year = null) {
        try {
            const query = year !== null && year !== undefined
                ? `?year=${encodeURIComponent(year)}`
                : '';
            const response = await fetch(`/panels/tournaments/league/${tournamentId}${query}`);
            if (!response.ok) return null;
            const leagueData = await response.json();
            return { leagueData };
        } catch (error) {
            console.error('[TournamentsPanel] Error fetching league data:', error);
            return null;
        }
    },

    async loadScheduleData() {
        if (!this.tournamentId) return;

        const epoch = this.loadEpoch;
        const requestSeq = ++this._scheduleRequestSeq;
        try {
            const params = new URLSearchParams({
                tournament: this.tournamentId,
            });
            if (this.scheduleSelectedYear !== null) params.append('year', this.scheduleSelectedYear);
            if (this.scheduleSelectedStage !== null) params.append('stage', this.scheduleSelectedStage);

            const response = await fetch(`/panels/tournaments/schedule?${params}`);
            if (!response.ok) throw new Error('Failed to load schedule');

            const data = await response.json();
            if (epoch !== this.loadEpoch || requestSeq !== this._scheduleRequestSeq) return;

            this._applyScheduleData(data);
        } catch (error) {
            if (epoch !== this.loadEpoch || requestSeq !== this._scheduleRequestSeq) return;
            console.error('[TournamentsPanel] Error loading schedule:', error);
            const contentEl = document.getElementById('schedule-content');
            if (contentEl) {
                contentEl.innerHTML = '<div class="error-message">Failed to load schedule data</div>';
            }
        }
    },

    _updateScheduleSelectors() {
        const yearDisplay = document.getElementById('schedule-year-display');
        const stageDisplay = document.getElementById('schedule-stage-display');
        const leagueYearDisplay = document.getElementById('league-year-display');

        if (yearDisplay) {
            yearDisplay.textContent = this.scheduleSelectedYear !== null
                ? this._formatYear(this.scheduleSelectedYear)
                : 'N/A';
        }
        if (leagueYearDisplay) {
            leagueYearDisplay.textContent = this.leagueSelectedYear !== null
                ? this._formatYear(this.leagueSelectedYear)
                : 'N/A';
        }
        if (stageDisplay) {
            if (!this.scheduleStages || this.scheduleStages.length === 0) {
                stageDisplay.textContent = 'No stages';
            } else {
                const idx = this.scheduleStages.indexOf(this.scheduleSelectedStage);
                stageDisplay.textContent = idx >= 0
                    ? `Stage ${idx + 1} of ${this.scheduleStages.length}`
                    : `Stage 1 of ${this.scheduleStages.length}`;
            }
        }
    },

    _getDropdownConfig(dropdownKey) {
        const configs = {
            'schedule-year': {
                toggleId: 'schedule-year-display',
                selectedValue: this.scheduleSelectedYear,
                options: (this.scheduleYears || []).map(year => ({
                    value: year,
                    label: this._formatYear(year)
                }))
            },
            'schedule-stage': {
                toggleId: 'schedule-stage-display',
                selectedValue: this.scheduleSelectedStage,
                options: (this.scheduleStages || []).map(stage => ({
                    value: stage,
                    label: `Stage ${stage}`
                }))
            },
            'league-year': {
                toggleId: 'league-year-display',
                selectedValue: this.leagueSelectedYear,
                options: (this.leagueYears || []).map(year => ({
                    value: year,
                    label: this._formatYear(year)
                }))
            }
        };
        return configs[dropdownKey] || null;
    },

    toggleSelectorDropdown(dropdownKey) {
        const config = this._getDropdownConfig(dropdownKey);
        if (!config) return;

        const toggle = document.getElementById(config.toggleId);
        if (!toggle) return;

        const existing = toggle.parentElement.querySelector('.selector-dropdown');
        this.closeDropdown();
        if (existing) return;

        if (config.options.length === 0) return;

        const dropdown = document.createElement('div');
        dropdown.className = 'selector-dropdown';
        dropdown.dataset.dropdown = dropdownKey;

        dropdown.innerHTML = config.options.map(({ value, label }) => `
            <div class="selector-dropdown-option${value === config.selectedValue ? ' selected' : ''}"
                 data-dropdown="${dropdownKey}"
                 data-value="${value}">${this._escapeHtml(label)}</div>
        `).join('');

        toggle.parentElement.appendChild(dropdown);

        const selectedOption = dropdown.querySelector('.selector-dropdown-option.selected');
        if (selectedOption && typeof selectedOption.scrollIntoView === 'function') {
            selectedOption.scrollIntoView({ block: 'nearest' });
        }
    },

    selectDropdownOption(dropdownKey, rawValue) {
        const value = Number(rawValue);
        this.closeDropdown();
        if (rawValue === undefined || Number.isNaN(value)) return;

        if (dropdownKey === 'league-year' || dropdownKey === 'schedule-year') {
            this._selectYear(value);
        } else if (dropdownKey === 'schedule-stage') {
            this._selectStage(value);
        }
    },

    // Year is shared: changing it on either tab updates both tabs and reloads both views
    _selectYear(year) {
        if (year === null || year === undefined) return;

        const changed = year !== this.scheduleSelectedYear || year !== this.leagueSelectedYear;
        this.scheduleSelectedYear = year;
        this.leagueSelectedYear = year;
        this._updateScheduleSelectors();
        this._notifyStateChanged();
        if (!changed) return;

        this._loadLeagueTableForYear(year);
        this._fetchScheduleForCurrentSelection();
    },

    _selectStage(stage) {
        if (stage === null || stage === undefined || stage === this.scheduleSelectedStage) return;

        this.scheduleSelectedStage = stage;
        this._updateScheduleSelectors();
        this._notifyStateChanged();
        this._fetchScheduleForCurrentSelection();
    },

    closeDropdown() {
        document.querySelectorAll('.tournaments-panel .selector-dropdown').forEach(dropdown => dropdown.remove());
    },

    _renderScheduleMatches(matches) {
        const contentEl = document.getElementById('schedule-content');
        if (!contentEl) return;

        if (!matches || matches.length === 0) {
            contentEl.innerHTML = '<div class="placeholder">No matches found for this round</div>';
            return;
        }

        const rowsHtml = matches.map(match => {
            const homeScore = match.homeTeamScore !== null && match.homeTeamScore !== undefined
                ? match.homeTeamScore.toString()
                : '';
            const awayScore = match.awayTeamScore !== null && match.awayTeamScore !== undefined
                ? match.awayTeamScore.toString()
                : '';
            const date = match.date ? this._formatDate(match.date) : '';

            return `
                <div class="match-row">
                    <span class="match-date">${date}</span>
                    <span class="match-teams">${EntityLink.render('club', match.homeTeamId, match.homeTeamName || '')}</span>
                    <span class="match-score">
                        <span class="score-home">${homeScore}</span> : <span class="score-away">${awayScore}</span>
                    </span>
                    <span class="match-teams">${EntityLink.render('club', match.awayTeamId, match.awayTeamName || '')}</span>
                </div>
            `;
        }).join('');

        contentEl.innerHTML = `<div class="match-rows">${rowsHtml}</div>`;
        this._applyPendingScroll('schedule');
    },

    _formatDate(dateStr) {
        if (!dateStr) return '';
        const parts = dateStr.split('-');
        return `${parts[2]}.${parts[1]}.${parts[0]}`;
    },

    _formatYear(year) {
        const endYear = String(year + 1).slice(-2);
        return `${year}/${endYear}`;
    },

    _escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    },

    prevYear() {
        if (!this.scheduleYears.length) return;
        const idx = this.scheduleYears.indexOf(this.scheduleSelectedYear);
        if (idx > 0) {
            this._selectYear(this.scheduleYears[idx - 1]);
        }
    },

    nextYear() {
        if (!this.scheduleYears.length) return;
        const idx = this.scheduleYears.indexOf(this.scheduleSelectedYear);
        if (idx >= 0 && idx < this.scheduleYears.length - 1) {
            this._selectYear(this.scheduleYears[idx + 1]);
        }
    },

    prevStage() {
        if (!this.scheduleStages.length) return;
        const idx = this.scheduleStages.indexOf(this.scheduleSelectedStage);
        if (idx > 0) {
            this._selectStage(this.scheduleStages[idx - 1]);
        }
    },

    nextStage() {
        if (!this.scheduleStages.length) return;
        const idx = this.scheduleStages.indexOf(this.scheduleSelectedStage);
        if (idx >= 0 && idx < this.scheduleStages.length - 1) {
            this._selectStage(this.scheduleStages[idx + 1]);
        }
    },

    async _fetchScheduleForCurrentSelection() {
        if (!this.tournamentId || this.scheduleSelectedYear === null || this.scheduleSelectedStage === null) return;

        const epoch = this.loadEpoch;
        const requestSeq = ++this._scheduleRequestSeq;
        try {
            const params = new URLSearchParams({
                tournament: this.tournamentId,
                year: this.scheduleSelectedYear,
                stage: this.scheduleSelectedStage,
            });

            const response = await fetch(`/panels/tournaments/schedule?${params}`);
            if (!response.ok) throw new Error('Failed to load schedule');
            const data = await response.json();
            if (epoch !== this.loadEpoch || requestSeq !== this._scheduleRequestSeq) return;

            this._applyScheduleData(data);
        } catch (error) {
            if (epoch !== this.loadEpoch || requestSeq !== this._scheduleRequestSeq) return;
            console.error('[TournamentsPanel] Error fetching schedule:', error);
            const contentEl = document.getElementById('schedule-content');
            if (contentEl) {
                contentEl.innerHTML = '<div class="error-message">Failed to load schedule data</div>';
            }
        }
    },

    leaguePrevYear() {
        if (!this.leagueYears.length) return;
        const idx = this.leagueYears.indexOf(this.leagueSelectedYear);
        if (idx > 0) {
            this._selectYear(this.leagueYears[idx - 1]);
        }
    },

    leagueNextYear() {
        if (!this.leagueYears.length) return;
        const idx = this.leagueYears.indexOf(this.leagueSelectedYear);
        if (idx >= 0 && idx < this.leagueYears.length - 1) {
            this._selectYear(this.leagueYears[idx + 1]);
        }
    },

    async _loadLeagueTableForYear(year) {
        if (!this.tournamentId) return;

        const wrapper = document.getElementById('league-table-wrapper');
        if (!wrapper) return;

        const epoch = this.loadEpoch;
        const requestSeq = ++this._leagueRequestSeq;
        try {
            const response = await fetch(`/panels/tournaments/league/${this.tournamentId}?year=${year}`);
            if (!response.ok) throw new Error('Failed to load league data');
            const leagueData = await response.json();
            if (epoch !== this.loadEpoch || requestSeq !== this._leagueRequestSeq) return;
            wrapper.innerHTML = LeagueTable.render(leagueData);
            this._applyPendingScroll('table');
        } catch (error) {
            if (epoch !== this.loadEpoch || requestSeq !== this._leagueRequestSeq) return;
            console.error('[TournamentsPanel] Error loading league table:', error);
            wrapper.innerHTML = '<div class="error-message">Failed to load league data</div>';
        }
    }
};

window.TournamentsPanel = TournamentsPanel;
