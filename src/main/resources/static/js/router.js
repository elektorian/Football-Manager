const DEFAULT_TOURNAMENT_ID = 'de124c17-15e1-4e72-80a9-c4fb22d8b5f9';

const Router = {
    stateProviders: {},
    _activeRouteKey: null,
    _routeReady: false,
    _loadSeq: 0,
    _currentIndex: 0,
    _saveTimer: null,

    init() {
        this._initializeEntryState();
        window.addEventListener('popstate', () => this.handleHistoryPop());
        window.addEventListener('hashchange', () => this.handleHashChangeEvent());
        window.addEventListener('beforeunload', () => this.saveCurrentState());
        window.addEventListener('scroll', () => this.scheduleStateSave(), true);
    },

    registerStateProvider(page, provider) {
        if (!page || !provider) return;
        this.stateProviders[page] = provider;
    },

    parseHash() {
        const hash = window.location.hash.slice(1);
        if (!hash) {
            return { page: 'incoming', panel: 'incoming' };
        }
        const parts = hash.split('/');
        if (parts.length === 1) {
            return { page: parts[0], panel: parts[0] };
        }
        return { page: parts[0], panel: parts[1] };
    },

    hashFor(page, panel) {
        return page === panel ? String(page) : `${page}/${panel}`;
    },

    _routeKey(page, panel) {
        return `${page}/${panel}`;
    },

    _ensureEntryState(page, panel, preserveUi = false) {
        const route = this.hashFor(page, panel);
        const current = window.history.state;
        if (current && typeof current === 'object' && current.fm && current.route === route) {
            return current;
        }

        const index = Number.isInteger(this._currentIndex) ? this._currentIndex : 0;
        const ui = preserveUi && current && typeof current === 'object' ? (current.ui ?? null) : null;
        const state = { fm: true, fmIndex: index, route, ui };
        try {
            window.history.replaceState(state, '', window.location.href);
        } catch (error) {
            console.error('[Router] replaceState error:', error);
        }
        return state;
    },

    _initializeEntryState() {
        const { page, panel } = this.parseHash();
        const state = this._ensureEntryState(page, panel, true);
        this._currentIndex = Number.isInteger(state.fmIndex) ? state.fmIndex : 0;
    },

    getInitialRestoreState() {
        const { page, panel } = this.parseHash();
        const route = this.hashFor(page, panel);
        const state = window.history.state;
        if (state && state.fm && state.route === route && state.ui) {
            return state.ui;
        }
        return null;
    },

    navigate(page, panel) {
        if (!page) return;

        const targetPage = String(page);
        const targetPanel = panel === undefined || panel === null || panel === ''
            ? targetPage
            : String(panel);
        const current = this.parseHash();
        const currentKey = this._routeKey(current.page, current.panel);
        const targetKey = this._routeKey(targetPage, targetPanel);

        if (targetKey === currentKey) {
            this.reloadCurrentPage();
            return;
        }

        this._cancelScheduledSave();
        this.saveCurrentState();

        const currentState = window.history.state;
        const currentIndex = currentState && Number.isInteger(currentState.fmIndex)
            ? currentState.fmIndex
            : this._currentIndex;
        const nextIndex = (Number.isInteger(currentIndex) ? currentIndex : 0) + 1;
        const route = this.hashFor(targetPage, targetPanel);

        try {
            window.history.pushState(
                { fm: true, fmIndex: nextIndex, route, ui: null },
                '',
                `${window.location.pathname}${window.location.search}#${route}`
            );
        } catch (error) {
            console.error('[Router] pushState error:', error);
            window.location.hash = route;
            return;
        }

        this.loadRoute(targetPage, targetPanel, { restoreState: null });
    },

    updateHash(page, panel) {
        this.navigate(page, panel);
    },

    reloadCurrentPage() {
        const { page, panel } = this.parseHash();
        this.loadRoute(page, panel, { restoreState: null });
    },

    goBack() {
        const state = window.history.state;
        const index = state && Number.isInteger(state.fmIndex) ? state.fmIndex : 0;
        if (index > 0) {
            window.history.back();
            return;
        }

        const { page, panel } = this.parseHash();
        if (!(page === 'incoming' && panel === 'incoming')) {
            this.navigate('incoming', 'incoming');
        }
    },

    handleHistoryPop() {
        const { page, panel } = this.parseHash();
        const key = this._routeKey(page, panel);
        if (key === this._activeRouteKey) return;

        const state = window.history.state;
        const route = this.hashFor(page, panel);
        let restoreState = null;
        if (state && state.fm && state.route === route) {
            restoreState = state.ui || null;
            this._currentIndex = Number.isInteger(state.fmIndex) ? state.fmIndex : 0;
        } else {
            this._ensureEntryState(page, panel, false);
        }
        this.loadRoute(page, panel, { restoreState });
    },

    handleHashChangeEvent() {
        const { page, panel } = this.parseHash();
        const key = this._routeKey(page, panel);
        if (key === this._activeRouteKey) return;

        const state = window.history.state;
        const route = this.hashFor(page, panel);
        let restoreState = null;
        if (state && state.fm && state.route === route) {
            restoreState = state.ui || null;
            this._currentIndex = Number.isInteger(state.fmIndex) ? state.fmIndex : 0;
        } else {
            const nextIndex = (Number.isInteger(this._currentIndex) ? this._currentIndex : 0) + 1;
            this._currentIndex = nextIndex;
            try {
                window.history.replaceState(
                    { fm: true, fmIndex: nextIndex, route, ui: null },
                    '',
                    window.location.href
                );
            } catch (error) {
                console.error('[Router] replaceState error:', error);
            }
        }
        this.loadRoute(page, panel, { restoreState });
    },

    handleHashChange() {
        this.handleHistoryPop();
    },

    async loadRoute(page, panel, options = {}) {
        const key = this._routeKey(page, panel);
        this._activeRouteKey = key;
        this._routeReady = false;
        this._cancelScheduledSave();

        const loadSeq = ++this._loadSeq;
        const historyState = window.history.state;
        this._currentIndex = historyState && Number.isInteger(historyState.fmIndex)
            ? historyState.fmIndex
            : 0;

        if (page === 'club' && panel !== 'club') {
            AppState.selectedClubId = panel;
        }
        setState(page, panel);

        try {
            await this.loadPage(page, panel, { ...options, loadSeq });
        } catch (error) {
            console.error('[Router] loadRoute error:', error);
        }

        if (loadSeq !== this._loadSeq) return;
        this._routeReady = true;
        this._updateBackButtonState();
    },

    async loadPage(page, panel, options = {}) {
        try {
            const loadSeq = options.loadSeq;
            console.log(`[Router] loadPage called: page=${page}, panel=${panel}`);
            const content = await this.fetchContent(page, panel);
            if (loadSeq !== undefined && loadSeq !== this._loadSeq) return;

            console.log(`[Router] content received, length=${content.length}`);
            this.renderContent(page, panel, content);
            this.restorePageState(page, panel, options.restoreState);
            await this.activatePage(page, panel);
            if (loadSeq !== undefined && loadSeq !== this._loadSeq) return;
            console.log('[Router] renderContent done');
        } catch (error) {
            console.error('[Router] loadPage error:', error);
            this.showError(error.message);
        }
    },

    async fetchContent(page, panel) {
        if (page === 'tournaments') {
            return await this.fetchTournamentsContent(panel);
        }
        if (page === 'player') {
            return await this.fetchPlayerContent(panel);
        }
        const pageData = App.getPageContent(page, panel);
        return pageData.content;
    },

    async fetchPlayerContent(panel) {
        const playerId = panel && panel !== 'player' ? panel : null;
        return PlayerPanel.renderContent(playerId);
    },

    _resolveTournamentId(panel) {
        return panel && this._isUuid(panel) ? panel : DEFAULT_TOURNAMENT_ID;
    },

    async fetchTournamentsContent(panel) {
        const tournamentId = this._resolveTournamentId(panel);
        return TournamentsPanel.renderContent(tournamentId);
    },

    restorePageState(page, panel, uiState) {
        if (!uiState || typeof uiState !== 'object') return;
        const provider = this.stateProviders[page];
        if (!provider || typeof provider.restoreState !== 'function') return;
        try {
            provider.restoreState(uiState);
        } catch (error) {
            console.error(`[Router] restorePageState error for page=${page}:`, error);
        }
    },

    async activatePage(page, panel) {
        if (page === 'incoming') {
            if (App && typeof App.loadMessages === 'function') {
                await App.loadMessages();
            }
            return;
        }
        if (page === 'club') {
            const clubId = panel && panel !== 'club' ? panel : null;
            if (clubId && window.ClubPanel && typeof ClubPanel.loadClubInfo === 'function') {
                ClubPanel.clubId = clubId;
                await ClubPanel.loadClubInfo();
            }
            return;
        }
        if (page === 'player') {
            if (window.PlayerPanel && typeof PlayerPanel.loadProfile === 'function') {
                await PlayerPanel.loadProfile();
            }
            return;
        }
        if (page === 'tournaments') {
            if (window.TournamentsPanel && typeof TournamentsPanel.loadPageContent === 'function') {
                await TournamentsPanel.loadPageContent(this._resolveTournamentId(panel));
            }
        }
    },

    _isUuid(value) {
        return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
    },

    renderContent(page, panel, content) {
        const title = document.getElementById('panel-title');
        const contentDiv = document.getElementById('panel-content');

        // Don't display page name as text on any page
        title.textContent = '';
        contentDiv.innerHTML = content;
        console.log('[Router] Content rendered. panel-content now has', contentDiv.children.length, 'children');
    },

    captureCurrentUiState() {
        const { page, panel } = this.parseHash();
        const key = this._routeKey(page, panel);
        if (key !== this._activeRouteKey) return null;
        const provider = this.stateProviders[page];
        if (!provider || typeof provider.captureState !== 'function') return null;
        try {
            return provider.captureState();
        } catch (error) {
            console.error(`[Router] captureState error for page=${page}:`, error);
            return null;
        }
    },

    saveCurrentState() {
        if (!this._routeReady) return;
        const { page, panel } = this.parseHash();
        if (this._routeKey(page, panel) !== this._activeRouteKey) return;

        const route = this.hashFor(page, panel);
        const current = window.history.state;
        const ui = this.captureCurrentUiState();
        const state = {
            ...(current && typeof current === 'object' ? current : {}),
            fm: true,
            fmIndex: current && Number.isInteger(current.fmIndex) ? current.fmIndex : this._currentIndex,
            route,
            ui
        };
        try {
            window.history.replaceState(state, '', window.location.href);
        } catch (error) {
            console.error('[Router] saveCurrentState error:', error);
        }
    },

    scheduleStateSave() {
        if (this._saveTimer || !this._routeReady) return;
        this._saveTimer = setTimeout(() => {
            this._saveTimer = null;
            this.saveCurrentState();
        }, 150);
    },

    _cancelScheduledSave() {
        if (!this._saveTimer) return;
        clearTimeout(this._saveTimer);
        this._saveTimer = null;
    },

    _updateBackButtonState() {
        const button = document.getElementById('back-btn');
        if (!button) return;
        const state = window.history.state;
        const index = state && Number.isInteger(state.fmIndex) ? state.fmIndex : 0;
        const { page, panel } = this.parseHash();
        const isHome = page === 'incoming' && panel === 'incoming';
        button.disabled = index <= 0 && isHome;
        button.title = button.disabled ? 'No previous page' : 'Back';
    },

    showError(message) {
        const contentDiv = document.getElementById('panel-content');
        contentDiv.innerHTML = `<div class="error-message">${this.escapeHtml(message)}</div>`;
    },

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
};

window.Router = Router;
