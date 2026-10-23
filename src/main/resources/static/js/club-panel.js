const ClubPanel = {
    currentTab: 'info',
    clubId: null,
    clubName: null,

    init() {
        document.addEventListener('click', (e) => {
            const tabBtn = e.target.closest('.tab-btn');
            if (tabBtn) {
                this.switchTab(tabBtn.dataset.tab);
                return;
            }
        });
    },

    switchTab(tab) {
        this.currentTab = tab;

        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tab === tab);
        });

        document.querySelectorAll('.tab-content').forEach(content => {
            const contentTab = content.dataset.tab;
            content.style.display = contentTab === tab ? 'block' : 'none';
        });
    },

    renderContent(clubId) {
        this.clubId = clubId;
        return `
            <div class="club-panel" data-club-id="${clubId}">
                <div class="club-tabs">
                    <button class="tab-btn active" data-tab="info">Info</button>
                    <button class="tab-btn" data-tab="squad">Squad</button>
                    <button class="tab-btn" data-tab="schedule">Schedule</button>
                </div>
                <div class="club-content">
                    <div class="tab-content active" data-tab="info">
                        <div class="club-info-content">
                            <span class="club-info-name">Loading...</span>
                        </div>
                    </div>
                    <div class="tab-content" data-tab="squad">
                        <div class="tab-placeholder">Loading squad...</div>
                    </div>
                    <div class="tab-content" data-tab="schedule">
                        <div class="tab-placeholder">Loading schedule...</div>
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
