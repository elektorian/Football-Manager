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

        // Switching left-panel tabs resets panel selector state (year/round) to null
        if (window.ClubPanel && typeof ClubPanel.resetScheduleState === 'function') {
            ClubPanel.resetScheduleState();
        }
        if (window.ClubPanel && typeof ClubPanel.resetSquadState === 'function') {
            ClubPanel.resetSquadState();
        }
        if (window.TournamentsPanel && typeof TournamentsPanel.resetState === 'function') {
            TournamentsPanel.resetState();
        }
        if (window.PlayerPanel && typeof PlayerPanel.resetState === 'function') {
            PlayerPanel.resetState();
        }
        
        // Handle club page - navigate to selected club if available
        if (page === 'club') {
            if (AppState && AppState.selectedClubId) {
                const clubId = AppState.selectedClubId;
                const targetHash = `club/${clubId}`;
                const isSameHash = window.location.hash.slice(1) === targetHash;
                window.location.hash = targetHash;
                setState(page, clubId);
                if (isSameHash) {
                    Router.loadPage('club', clubId).then(() => {
                        if (ClubPanel.loadClubInfo) {
                            ClubPanel.clubId = clubId;
                            ClubPanel.loadClubInfo();
                        }
                    });
                }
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


