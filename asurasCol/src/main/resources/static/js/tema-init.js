(function () {
    'use strict';

    function getKey() {
        var uid = window.MC_USER_ID || 'guest';
        return 'mc-tema-' + uid;
    }

    function aplicarTema(tema) {
        if (tema === 'oscuro' || tema === 'dark') {
            document.documentElement.setAttribute('data-theme', 'dark');
        } else {
            document.documentElement.removeAttribute('data-theme');
        }
    }

    if (window.AG_ACCOUNT_THEME === 'claro' || window.AG_ACCOUNT_THEME === 'oscuro') {
        aplicarTema(window.AG_ACCOUNT_THEME);
        return;
    }
    var key = getKey();
    try {
    var temaSession = sessionStorage.getItem(key);
    if (temaSession) {
        aplicarTema(temaSession);
        return;
    }

    var temaLocal = localStorage.getItem(key);
    if (temaLocal) {
        aplicarTema(temaLocal);
        sessionStorage.setItem(key, temaLocal);
        return;
    }

    } catch (e) { /* Storage may be disabled; the account theme still works. */ }
})();