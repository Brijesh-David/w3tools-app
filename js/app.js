import { $, $$, L, applyLang, setLang, lang, t, say, store } from './core.js';
import { GROUPS, TOOLS } from './tools.js';
import { toolPicture, groupPicture } from './icons.js';
import { HELP } from './help.js';
import { showInfo, infoAt } from './info.js';
import { markWanted } from './mark.js';

const settings = store.get('settings', {});
const saveSetting = (key, value) => { settings[key] = value; store.set('settings', settings); };

const toolAt = path => TOOLS.find(tool => `/${tool.id}` === path.replace(/\/$/, ''));
const groupAt = path => GROUPS.find(group => `/c/${group.id}` === path.replace(/\/$/, ''));

/* ---------- Home page: groups to choose from, and the tools of the chosen group ---------- */
const tile = tool => `
    <li><a class="tile c-${tool.group}" href="/${tool.id}" data-tool="${tool.id}">${toolPicture(tool.id)}
        <span><strong ${L(tool.gu, tool.en)}></strong><small ${L(tool.aboutGu, tool.aboutEn)}></small></span></a></li>`;

$('#groups').innerHTML = GROUPS.map(group => `
    <a class="group c-${group.id}" href="/c/${group.id}" data-group="${group.id}">${groupPicture(group.id)}
        <span><strong ${L(group.gu, group.en)}></strong><small ${L(`${TOOLS.filter(tool => tool.group === group.id).length} tools`, `${TOOLS.filter(tool => tool.group === group.id).length} tools`)}></small></span></a>`).join('');
$('#tools').innerHTML = TOOLS.map(tile).join('');

/* ---------- The last five tools, on this device only ---------- */
const RECENT = 5;
const recentTools = () => store.get('recent', []).map(id => TOOLS.find(tool => tool.id === id)).filter(Boolean).slice(0, RECENT);
function rememberTool(id) {
    store.set('recent', [id, ...recentTools().map(tool => tool.id).filter(other => other !== id)].slice(0, RECENT));
}
function showRecent() {
    const tools = recentTools();
    $('#recent').hidden = tools.length === 0 || $('#search').value.trim() !== '';
    $('#recentTools').innerHTML = tools.map(tool => `<li><a class="recent c-${tool.group}" href="/${tool.id}">${toolPicture(tool.id)}<span ${L(tool.gu, tool.en)}></span></a></li>`).join('');
    applyLang($('#recentTools'));
}

let shownGroup = GROUPS.find(group => group.id === settings.group) || GROUPS[0];

function showTools() {
    const words = $('#search').value.toLowerCase().normalize('NFC').split(/\s+/).filter(Boolean);
    let found = 0;
    for (const tool of TOOLS) {
        const group = GROUPS.find(item => item.id === tool.group);
        const text = [tool.gu, tool.en, tool.aboutGu, tool.aboutEn, tool.words, group.gu, group.en].join(' ').toLowerCase().normalize('NFC');
        const match = words.length ? words.every(word => text.includes(word)) : tool.group === shownGroup.id;
        $(`#tools [data-tool="${tool.id}"]`).parentElement.hidden = !match;
        if (match) found++;
    }
    $$('.group').forEach(link => {
        if (!words.length && link.dataset.group === shownGroup.id) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
    });
    $('#shelf').className = words.length ? '' : `c-${shownGroup.id}`;
    if (words.length) say($('#shelfTitle'), 'મળેલાં tools', 'Tools found');
    else say($('#shelfTitle'), shownGroup.gu, shownGroup.en);
    $('#noResult').hidden = found > 0;
    showRecent();
}
$('#search').addEventListener('input', showTools);

/* ---------- Pages: each tool is created once and then kept, so its work is not lost ---------- */
const pages = new Map();

async function openPage(moveFocus) {
    const tool = toolAt(location.pathname), group = groupAt(location.pathname);
    const info = infoAt(location.pathname);
    if (!tool && !group && !info && location.pathname !== '/') history.replaceState(null, '', '/');
    $('#home').hidden = Boolean(tool || info);
    $('#infoPage').hidden = !info;
    if (info) {
        showInfo(info.id);
        scrollTo(0, 0);
        if (moveFocus) $('#infoPage h1:not([hidden] *)').focus({ preventScroll: true });
    }
    $('#toolPage').hidden = !tool;
    pages.forEach((page, id) => { page.hidden = id !== tool?.id; });
    if (group) {
        shownGroup = group;
        $('#search').value = '';
        saveSetting('group', group.id);
    }
    updateTitle();
    if (info) return;
    if (!tool) return showTools();

    rememberTool(tool.id);
    const home = GROUPS.find(item => item.id === tool.group);
    $('#toolHead').className = `c-${tool.group}`;
    $('#toolPicture').innerHTML = toolPicture(tool.id);
    say($('#toolTitle'), tool.gu, tool.en);
    say($('#toolAbout'), tool.aboutGu, tool.aboutEn);
    $('#backLink').href = `/c/${tool.group}`;
    say($('#backLink'), `← ${home.gu}`, `← ${home.en}`);
    say($('#moreTitle'), `${home.gu}: બીજા tools`, `${home.en}: other tools`);
    $('#toolHelp').hidden = !HELP[tool.id];
    $('#toolHelp').open = false;
    $('#toolHelp ol').innerHTML = HELP[tool.id] ? HELP[tool.id][0].map((step, index) => `<li ${L(step, HELP[tool.id][1][index])}></li>`).join('') : '';
    applyLang($('#toolHelp'));
    $('#markChoice').hidden = !(tool.group === 'pdf' && tool.id !== 'pdf2img') && !['passport', 'idcard'].includes(tool.id);
    $('#moreTools').innerHTML = TOOLS.filter(other => other.group === tool.group && other !== tool).map(tile).join('');
    applyLang($('#moreTools'));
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
    const shown = toolAt(location.pathname) || groupAt(location.pathname) || infoAt(location.pathname);
    document.title = shown ? `${t(shown.gu, shown.en)} – w3tools` : t('w3tools – રોજના કામના tools', 'w3tools – everyday tools');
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

/* ---------- The name of the app in PDFs ---------- */
const showMark = () => $$('[data-mark]').forEach(box => { box.checked = markWanted(); });
document.addEventListener('change', event => {
    if (!event.target.matches('[data-mark]')) return;
    saveSetting('mark', event.target.checked);
    showMark();
    dispatchEvent(new Event('markchange'));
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
    navigator.serviceWorker.controller?.postMessage('refresh');
}

applyLang();
openPage(false);
showMark();
