// Runs before the page is drawn, so that the saved language and theme do not flash
(() => {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem('w3tools.settings')) || {}; } catch { /* first visit or storage blocked */ }
    const root = document.documentElement;
    root.lang = saved.lang === 'en' ? 'en' : 'gu';
    root.dataset.theme = saved.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
})();
