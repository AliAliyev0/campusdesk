/* Loaded before the page is drawn, so that a dark page does not flash white. Without a choice, the device decides. */
(() => {
    const device = matchMedia('(prefers-color-scheme: dark)');
    const chosen = () => {
        try {
            return localStorage.getItem('theme');
        } catch {
            return null;
        }
    };
    const apply = () => {
        document.documentElement.dataset.theme = chosen() ?? (device.matches ? 'dark' : 'light');
    };
    apply();
    device.addEventListener('change', apply);
    // Another open tab changed it.
    addEventListener('storage', apply);
})();
