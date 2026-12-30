const RECENT_MATCHES_COUNT = 5;

const ClubPanel = {
    currentTab: 'info',
    clubId: null,
    clubName: null,

    init() {
        document.addEventListener('click', (e) => {
            // Ignore clicks outside the club panel (e.g. on tournaments tabs)
            if (!e.target.closest('.club-panel')) return;

            const tabBtn = e.target.closest('.tab-btn');
            if (tabBtn) {
                this.switchTab(tabBtn.dataset.tab);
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
    },

    renderContent(clubId) {
        this.clubId = clubId;
        this.currentTab = 'info';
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
