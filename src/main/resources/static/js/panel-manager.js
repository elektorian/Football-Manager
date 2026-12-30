const PanelManager = {
    init() {
        this.bindLeftPanelClicks();
    },

    bindLeftPanelClicks() {
        document.querySelectorAll('.panel-item').forEach(item => {
            item.addEventListener('click', (e) => this.handlePanelClick(e));
        });
    },

    handlePanelClick(e) {
        const page = e.target.dataset.page || e.target.textContent.toLowerCase();
        const panel = e.target.dataset.panel || page;
        
        // Handle club page - navigate to selected club if available
        if (page === 'club') {
            if (AppState && AppState.selectedClubId) {
                const clubId = AppState.selectedClubId;
                if (page === panel) {
                    window.location.hash = `club/${clubId}`;
                } else {
                    window.location.hash = `${page}/${clubId}`;
                }
                setState(page, clubId);
            } else {
                // No club selected yet, show placeholder
                console.log('[PanelManager] No club selected yet');
            }
            return;
        }
        
        // Убираем дубли если page == panel
        const targetHash = page === panel ? page : `${page}/${panel}`;
        const isSameHash = window.location.hash.slice(1) === targetHash;
        window.location.hash = targetHash;
        setState(page, panel);

        // Re-entering Tournaments (even when the hash didn't change) resets its selectors
        if (page === 'tournaments' && isSameHash) {
            Router.loadPage('tournaments', panel);
        }
    }
};


