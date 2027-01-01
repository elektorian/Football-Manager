// Central registry for name -> detail page cross-links.
// Future entity types: EntityLink.register('coach', 'coach', id => `coach/${encodeURIComponent(id)}`).
const EntityLink = {
    routes: {
        club: {
            page: 'club',
            buildHash: id => `club/${encodeURIComponent(id)}`
        },
        tournament: {
            page: 'tournaments',
            buildHash: id => `tournaments/${encodeURIComponent(id)}`
        },
        player: {
            page: 'player',
            buildHash: id => `player/${encodeURIComponent(id)}`
        }
    },

    init() {
        document.addEventListener('click', (e) => {
            const link = e.target.closest('a.entity-link[data-entity-type][data-entity-id]');
            if (!link) return;
            if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

            e.preventDefault();
            this.navigate(link.dataset.entityType, link.dataset.entityId);
        });
    },

    register(entityType, page, buildHash) {
        if (!entityType || !page || typeof buildHash !== 'function') return;
        this.routes[entityType] = { page, buildHash };
    },

    buildHash(entityType, entityId) {
        const route = this.routes[entityType];
        if (!route || entityId === null || entityId === undefined || entityId === '') return null;
        return route.buildHash(String(entityId));
    },

    buildHref(entityType, entityId) {
        const hash = this.buildHash(entityType, entityId);
        return hash === null ? null : `#${hash}`;
    },

    render(entityType, entityId, name, options = {}) {
        const text = name === null || name === undefined ? '' : String(name);
        const href = this.buildHref(entityType, entityId);
        if (!href) return this._escapeHtml(text);

        const className = options.className ? ` ${options.className}` : '';
        return `<a href="${this._escapeAttr(href)}" class="entity-link${className}" data-entity-type="${this._escapeAttr(entityType)}" data-entity-id="${this._escapeAttr(entityId)}">${this._escapeHtml(text)}</a>`;
    },

    navigate(entityType, entityId) {
        const route = this.routes[entityType];
        const hash = this.buildHash(entityType, entityId);
        if (!route || hash === null) return false;

        if (entityType === 'club' && window.AppState) {
            window.AppState.selectedClubId = String(entityId);
        }

        if (window.location.hash.slice(1) === hash) {
            if (window.AppState && typeof window.AppState.saveState === 'function') {
                window.AppState.saveState();
            }
            if (window.Router && typeof window.Router.loadPage === 'function') {
                window.Router.loadPage(route.page, String(entityId)).then(() => {
                    if (route.page === 'club' && window.ClubPanel && typeof window.ClubPanel.loadClubInfo === 'function') {
                        window.ClubPanel.clubId = String(entityId);
                        window.ClubPanel.loadClubInfo();
                    }
                });
            }
            return true;
        }

        window.location.hash = hash;
        return true;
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

window.EntityLink = EntityLink;
