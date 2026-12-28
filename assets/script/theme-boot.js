// Before first paint, on every page: the system's light or dark theme, and the saved
// sidebar state.
// A file, not inline, so the Content-Security-Policy can refuse inline scripts.
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
function followSystemTheme() {
    document.documentElement.toggleAttribute('data-theme', systemDark.matches);
    if (systemDark.matches) document.documentElement.dataset.theme = 'dark';
}
followSystemTheme();
systemDark.addEventListener('change', followSystemTheme);
try {
    if (localStorage.getItem('ledger_side_nav') === 'closed') {
        document.documentElement.dataset.sideNav = 'closed';
    }
} catch (e) {}
