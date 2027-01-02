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

        // Target pages reset their own state when entered via the left panel
        // (Router re-renders the page, including on same-hash clicks).

        // Handle club page - navigate to selected club if available
        if (page === 'club') {
            if (AppState && AppState.selectedClubId) {
                Router.navigate('club', AppState.selectedClubId);
            } else {
                // No club selected yet, show placeholder
                console.log('[PanelManager] No club selected yet');
            }
            return;
        }

        Router.navigate(page, panel);
    }
};


