(() => {
    const fmt = new Intl.NumberFormat('es-CO', {maximumFractionDigits: 0});
    document.querySelectorAll('.marcaciones-page input[name="valor"]').forEach(input => {
        const formatear = () => {
            // No transformar entradas inválidas en montos distintos; el servidor valida.
            const raw = input.value.trim().replace(/^\$\s*/, '');
            if (/^\d+$|^\d{1,3}(\.\d{3})+$/.test(raw)) {
                const n = Number(raw.replace(/\./g, ''));
                if (Number.isSafeInteger(n)) input.value = '$ ' + fmt.format(n);
            }
        };
        input.addEventListener('blur', formatear);
        input.addEventListener('focus', () => {
            const raw = input.value.trim().replace(/^\$\s*/, '');
            if (/^\d+$|^\d{1,3}(\.\d{3})+$/.test(raw)) input.value = raw.replace(/\./g, '');
        });
    });
})();
