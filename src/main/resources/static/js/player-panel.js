const PlayerPanel = {
    currentTab: 'profile',
    playerId: null,
    profile: null,
    loadEpoch: 0,
    _profileRequestSeq: 0,

    init() {
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.player-panel')) return;
            const tabBtn = e.target.closest('.player-panel .tab-btn');
            if (!tabBtn) return;
            this.switchTab(tabBtn.dataset.tab);
        });
    },

    renderContent(playerId) {
        this.playerId = playerId && playerId !== 'player' ? String(playerId) : null;
        this.currentTab = 'profile';
        this.profile = null;
        this._profileRequestSeq += 1;
        this.loadEpoch += 1;

        return `
            <div class="player-panel" data-player-id="${this._escapeAttr(this.playerId || '')}">
                <div class="player-tabs">
                    <button class="tab-btn active" data-tab="profile">Profile</button>
                    <button class="tab-btn" data-tab="history">History</button>
                </div>
                <div class="player-content">
                    <div class="tab-content active" data-tab="profile">
                        <div id="player-profile-content" class="player-profile-content">
                            ${this.playerId
                                ? '<div class="tab-placeholder">Loading profile...</div>'
                                : '<div class="tab-placeholder">Player not selected</div>'}
                        </div>
                    </div>
                    <div class="tab-content" data-tab="history">
                        <div class="tab-placeholder">History is not available yet</div>
                    </div>
                </div>
            </div>
        `;
    },

    switchTab(tab) {
        this.currentTab = tab;

        const panel = document.querySelector('.player-panel');
        if (!panel) return;

        panel.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tab === tab);
        });
        panel.querySelectorAll('.tab-content').forEach(content => {
            content.classList.toggle('active', content.dataset.tab === tab);
        });
    },

    async loadProfile() {
        if (!this.playerId) return;

        const epoch = this.loadEpoch;
        const requestSeq = ++this._profileRequestSeq;
        this._renderProfileMessage('Loading profile...');

        try {
            const response = await fetch(`/panel/player/${encodeURIComponent(this.playerId)}/profile`);
            if (!response.ok) throw new Error('Failed to load player profile');
            const data = await response.json();
            if (epoch !== this.loadEpoch || requestSeq !== this._profileRequestSeq) return;

            this.profile = data;
            this._renderProfile(data);
        } catch (error) {
            if (epoch !== this.loadEpoch || requestSeq !== this._profileRequestSeq) return;
            console.error('[PlayerPanel] Error loading player profile:', error);
            this._renderProfileMessage('Failed to load player profile', true);
        }
    },

    _renderProfileMessage(text, isError = false) {
        const content = document.getElementById('player-profile-content');
        if (!content) return;
        const className = isError ? 'error-message' : 'tab-placeholder';
        content.innerHTML = `<div class="${className}">${this._escapeHtml(text)}</div>`;
    },

    _renderProfile(profile) {
        const content = document.getElementById('player-profile-content');
        if (!content) return;

        if (!profile || typeof profile !== 'object') {
            content.innerHTML = '<div class="tab-placeholder">No profile data</div>';
            return;
        }

        const name = profile.name === null || profile.name === undefined ? '' : String(profile.name);
        const age = profile.age === null || profile.age === undefined ? '\u2014' : String(profile.age);
        const birthday = this._formatDate(profile.birthday) || '\u2014';
        const contract = profile.contract;
        const hasContract = contract && typeof contract === 'object';
        const clubHtml = hasContract
            ? EntityLink.render('club', contract.clubId, contract.clubName || '')
            : '\u2014';
        const contractUntil = hasContract
            ? this._formatContractYear(contract.expirationDate)
            : '\u2014';

        content.innerHTML = `
            <div class="player-profile">
                <div class="player-profile-name">${this._escapeHtml(name)}</div>
                <div class="player-profile-photo" aria-hidden="true"></div>
                <div class="player-profile-block player-profile-personal">
                    <div class="player-profile-row">
                        <span class="player-profile-label">Age:</span>
                        <span class="player-profile-value">${this._escapeHtml(age)}</span>
                    </div>
                    <div class="player-profile-row">
                        <span class="player-profile-label">Birthday:</span>
                        <span class="player-profile-value">${this._escapeHtml(birthday)}</span>
                    </div>
                </div>
                <div class="player-profile-block player-profile-contract">
                    <div class="player-profile-row">
                        <span class="player-profile-label">Contract:</span>
                        <span class="player-profile-value">${clubHtml}</span>
                    </div>
                    <div class="player-profile-row">
                        <span class="player-profile-label">until:</span>
                        <span class="player-profile-value">${this._escapeHtml(contractUntil)}</span>
                    </div>
                </div>
            </div>
        `;
    },

    _formatDate(value) {
        if (!value) return '';
        const parts = String(value).split('-');
        if (parts.length !== 3) return String(value);
        return `${parts[2]}.${parts[1]}.${parts[0]}`;
    },

    _formatContractYear(value) {
        if (!value) return '\u2014';
        return String(value).slice(0, 4);
    },

    resetState() {
        this.loadEpoch += 1;
        this.profile = null;
        this.playerId = null;
    },

    _escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text === null || text === undefined ? '' : String(text);
        return div.innerHTML;
    },

    _escapeAttr(text) {
        return this._escapeHtml(text)
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }
};

window.PlayerPanel = PlayerPanel;
