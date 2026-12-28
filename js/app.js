import { $, $$, L, LA, applyLang, setLang, lang, t, say, store } from './core.js';
import { GROUPS, TOOLS } from './tools.js';

const settings = store.get('settings', {});
const saveSetting = (key, value) => { settings[key] = value; store.set('settings', settings); };

/* ---------- Home page ---------- */
$('#toolList').innerHTML = GROUPS.map(group => `
    <section class="group" data-group="${group.id}">
        <h2 ${L(group.gu, group.en)}></h2>
        <ul>${TOOLS.filter(tool => tool.group === group.id).map(tool => `
            <li><a class="tile" href="/${tool.id}" data-tool="${tool.id}">
                ${tool.icon}
                <span><strong ${L(tool.gu, tool.en)}></strong><small ${L(tool.aboutGu, tool.aboutEn)}></small></span>
            </a></li>`).join('')}
        </ul>
    </section>`).join('');

$('#search').addEventListener('input', event => {
    const words = event.target.value.toLowerCase().normalize('NFC').split(/\s+/).filter(Boolean);
    let found = 0;
    for (const tool of TOOLS) {
        const text = [tool.gu, tool.en, tool.aboutGu, tool.aboutEn, tool.words].join(' ').toLowerCase().normalize('NFC');
        const match = words.every(word => text.includes(word));
        $(`[data-tool="${tool.id}"]`).parentElement.hidden = !match;
        if (match) found++;
    }
    $$('.group').forEach(group => { group.hidden = !$('li:not([hidden])', group); });
    $('#noResult').hidden = found > 0;
});

/* ---------- Pages: each tool is created once and then kept, so its work is not lost ---------- */
const pages = new Map();

async function openPage(moveFocus) {
    const tool = TOOLS.find(item => `/${item.id}` === location.pathname.replace(/\/$/, ''));
    if (!tool && location.pathname !== '/') history.replaceState(null, '', '/');
    $('#home').hidden = Boolean(tool);
    $('#toolPage').hidden = !tool;
    pages.forEach((page, id) => { page.hidden = id !== tool?.id; });
    updateTitle();
    if (!tool) return;

    say($('#toolTitle'), tool.gu, tool.en);
    say($('#toolAbout'), tool.aboutGu, tool.aboutEn);
    scrollTo(0, 0);
    if (moveFocus) $('#toolTitle').focus({ preventScroll: true });
    if (pages.has(tool.id)) return;

    const page = document.createElement('div');
    page.className = `tool tool-${tool.id}`;
    pages.set(tool.id, page);
    $('#toolBody').append(page);
    try {
        const module = await import(`./tools/${tool.file}.js`);
        module.mount(page, tool);
        applyLang(page);
    } catch (error) {
        console.error(error);
        pages.delete(tool.id);
        page.remove();
        say($('#toolAbout'), 'આ tool ખૂલ્યું નહીં. Internet તપાસીને page ફરી ખોલો.', 'This tool could not be opened. Check your internet connection and reload the page.');
    }
}

function updateTitle() {
    const tool = TOOLS.find(item => `/${item.id}` === location.pathname.replace(/\/$/, ''));
    document.title = tool ? `${t(tool.gu, tool.en)} – w3tools` : t('w3tools – રોજના કામના tools', 'w3tools – everyday tools');
}

document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="/"]');
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    if (link.pathname !== location.pathname) history.pushState(null, '', link.pathname);
    openPage(true);
});
addEventListener('popstate', () => openPage(true));

/* ---------- Language and theme ---------- */
$('#langButton').addEventListener('click', () => {
    const next = lang() === 'gu' ? 'en' : 'gu';
    saveSetting('lang', next);
    setLang(next);
    updateTitle();
});
$('#themeButton').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    saveSetting('theme', next);
});

/* ---------- Install as an app ---------- */
let installPrompt = null;
const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const isApple = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installPrompt = event;
    $('#installBox').hidden = false;
});
addEventListener('appinstalled', () => { $('#installBox').hidden = true; });
if (isApple && !installed) {
    // iPhone and iPad have no install prompt, so explain the steps instead
    $('#installBox').hidden = false;
    $('#installButton').hidden = true;
    say($('#installText'), 'App તરીકે રાખવા: Share બટન દબાવો, પછી "Add to Home Screen" પસંદ કરો.', 'To keep it as an app: tap Share, then "Add to Home Screen".');
}
$('#installButton').addEventListener('click', async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt = null;
    $('#installBox').hidden = true;
});

if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(error => console.warn('Offline use is not available:', error));
}

applyLang();
openPage(false);
