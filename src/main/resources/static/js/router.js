const Router = {
    init() {
        window.addEventListener('hashchange', () => this.handleHashChange());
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

    updateHash(page, panel) {
        if (page === panel) {
            window.location.hash = page;
        } else {
            window.location.hash = `${page}/${panel}`;
        }
    },

    handleHashChange() {
        const { page, panel } = this.parseHash();
        if (page === 'club' && panel !== 'club') {
            AppState.selectedClubId = panel;
        }
        setState(page, panel);
        this.loadPage(page, panel).then(() => {
            if (page === 'incoming' && panel === 'incoming' && App.loadMessages) {
                App.loadMessages();
            }
            if (page === 'club' && panel !== 'club' && ClubPanel.loadClubInfo) {
                ClubPanel.clubId = panel;
                ClubPanel.loadClubInfo();
            }
        });
    },

    async loadPage(page, panel) {
        try {
            console.log(`[Router] loadPage called: page=${page}, panel=${panel}`);
            const content = await this.fetchContent(page, panel);
            console.log(`[Router] content received, length=${content.length}`);
            this.renderContent(page, panel, content);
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
        const html = PlayerPanel.renderContent(playerId);
        setTimeout(() => {
            if (playerId) {
                PlayerPanel.loadProfile();
            }
        }, 0);
        return html;
    },

    async fetchTournamentsContent(panel) {
        const defaultTournamentId = 'de124c17-15e1-4e72-80a9-c4fb22d8b5f9';
        const tournamentId = panel && this._isUuid(panel) ? panel : defaultTournamentId;
        const html = TournamentsPanel.renderContent(tournamentId);
        setTimeout(() => {
            TournamentsPanel.loadPageContent(tournamentId);
        }, 0);
        return html;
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
