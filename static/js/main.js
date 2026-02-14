/* =====================================================
   CONFIGURACIÓN GLOBAL
===================================================== */
const CONFIG = {
    API_BASE_URL: '/api',
    SEARCH_DEBOUNCE_MS: 300,
    NOTIFICATION_DURATION: 3000,
};

/* =====================================================
   UTILIDADES GENERALES
===================================================== */
const Utils = {
    debounce(func, wait) {
        let timeout;
        return (...args) => {
            clearTimeout(timeout);
            timeout = setTimeout(() => func(...args), wait);
        };
    },

    showLoading() {
        if (document.querySelector('.loader')) return;

        const loader = document.createElement('div');
        loader.className = 'loader';
        loader.textContent = '⏳ Cargando...';
        document.body.appendChild(loader);
    },

    hideLoading() {
        document.querySelector('.loader')?.remove();
    },

    getCsrfToken() {
        const name = 'csrftoken';
        return document.cookie
            .split(';')
            .map(c => c.trim())
            .find(c => c.startsWith(name + '='))
            ?.split('=')[1] || null;
    },

    calculateReturnDate(dias) {
        const date = new Date();
        date.setDate(date.getDate() + Number(dias));
        return date.toISOString().split('T')[0];
    }
};

/* =====================================================
   NOTIFICACIONES
===================================================== */
const Notifications = {
    show(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;

        document.body.appendChild(notification);
        setTimeout(() => notification.classList.add('show'), 10);

        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => notification.remove(), 300);
        }, CONFIG.NOTIFICATION_DURATION);
    },

    injectStyles() {
        const style = document.createElement('style');
        style.textContent = `
            .notification {
                position: fixed;
                top: 20px;
                right: 20px;
                padding: 15px 25px;
                border-radius: 5px;
                color: #fff;
                font-weight: 600;
                box-shadow: 0 5px 15px rgba(0,0,0,.3);
                transform: translateX(400px);
                transition: transform .3s;
                z-index: 9999;
            }
            .notification.show { transform: translateX(0); }
            .notification-success { background: #28a745; }
            .notification-error { background: #dc3545; }
            .notification-info { background: #17a2b8; }
        `;
        document.head.appendChild(style);
    }
};

/* =====================================================
   BÚSQUEDA EN TIEMPO REAL
===================================================== */
const Search = {
    init() {
        const input = document.getElementById('search-input');
        if (!input) return;

        const debouncedSearch = Utils.debounce(
            this.performSearch.bind(this),
            CONFIG.SEARCH_DEBOUNCE_MS
        );

        input.addEventListener('input', e => {
            if (e.target.value.length >= 3) {
                debouncedSearch(e.target.value);
            }
        });
    },

    async performSearch(query) {
        try {
            const response = await fetch(
                `${CONFIG.API_BASE_URL}/libros/?search=${encodeURIComponent(query)}`
            );
            const data = await response.json();
            this.renderResults(data.results || data);
        } catch (err) {
            console.error('Error en búsqueda:', err);
        }
    },

    renderResults(libros) {
        const container = document.getElementById('search-results');
        if (!container) return;

        if (!libros.length) {
            container.innerHTML = `<p>No se encontraron resultados</p>`;
            return;
        }

        container.innerHTML = libros.map(libro => `
            <div class="libro-card">
                <div class="libro-icon">📖</div>
                <h4>${libro.titulo}</h4>
                <p>${libro.autor_nombre}</p>
                <span>${libro.categoria_nombre}</span>
                <strong>
                    ${libro.stock_disponible > 0 ? 'Disponible' : 'No disponible'}
                </strong>
                <a href="/libros/${libro.id}/">Ver</a>
            </div>
        `).join('');
    }
};

/* =====================================================
   FILTROS DINÁMICOS
===================================================== */
const Filters = {
    init() {
        const form = document.getElementById('filtros-form');
        if (!form) return;

        form.addEventListener('change', e => {
            e.preventDefault();
            const params = new URLSearchParams(new FormData(form));
            window.location.href = `?${params}`;
        });
    }
};

/* =====================================================
   PRÉSTAMOS
===================================================== */
const Prestamos = {
    initForm() {
        const form = document.querySelector('.prestamo-form');
        if (!form) return;

        form.addEventListener('submit', e => {
            const terminos = form.querySelector('[name="acepto_terminos"]');
            if (!terminos?.checked) {
                e.preventDefault();
                alert('⚠️ Debes aceptar los términos y condiciones');
            }
        });
    },

    initRenovacion() {
        document.querySelectorAll('.btn-renovar').forEach(btn => {
            btn.addEventListener('click', async e => {
                e.preventDefault();
                if (!confirm('¿Renovar préstamo 14 días más?')) return;

                try {
                    Utils.showLoading();
                    const res = await fetch(
                        `/renovar-prestamo/${btn.dataset.prestamoId}/`,
                        {
                            method: 'POST',
                            headers: {
                                'X-CSRFToken': Utils.getCsrfToken()
                            }
                        }
                    );

                    Utils.hideLoading();

                    res.ok
                        ? Notifications.show('✅ Préstamo renovado', 'success')
                        : Notifications.show('❌ No se pudo renovar', 'error');

                    if (res.ok) setTimeout(() => location.reload(), 1500);
                } catch {
                    Utils.hideLoading();
                    Notifications.show('❌ Error de conexión', 'error');
                }
            });
        });
    }
};

/* =====================================================
   ANIMACIONES Y UI
===================================================== */
const UI = {
    observeAnimations() {
        const observer = new IntersectionObserver(entries => {
            entries.forEach(e => e.isIntersecting && e.target.classList.add('fade-in'));
        }, { threshold: 0.1 });

        document
            .querySelectorAll('.stat-card, .feature-card, .libro-card')
            .forEach(el => observer.observe(el));
    },

    smoothScroll() {
        document.querySelectorAll('a[href^="#"]').forEach(a => {
            a.addEventListener('click', e => {
                e.preventDefault();
                document
                    .querySelector(a.getAttribute('href'))
                    ?.scrollIntoView({ behavior: 'smooth' });
            });
        });
    }
};

/* =====================================================
   INICIALIZACIÓN GENERAL
===================================================== */
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 Sistema de Biblioteca iniciado');

    Notifications.injectStyles();
    Search.init();
    Filters.init();
    Prestamos.initForm();
    Prestamos.initRenovacion();
    UI.observeAnimations();
    UI.smoothScroll();
});