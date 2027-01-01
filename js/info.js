// The pages "About us" and "Help", and the news of a newer version
import { $, L, applyLang, say } from './core.js';
import { GROUPS, TOOLS } from './tools.js';
import { HELP } from './help.js';
import { VERSION, NEWS } from './version.js';
import { toolPicture } from './icons.js';

const PAGES = [{ id: 'about', gu: 'અમારા વિશે', en: 'About us' }, { id: 'help', gu: 'મદદ', en: 'Help' }];
export const infoAt = path => PAGES.find(page => `/${page.id}` === path.replace(/\/$/, ''));

$('#footVersion').textContent = `v${VERSION}`;
$('#aboutPage').innerHTML = `
    <h1 tabindex="-1" ${L('અમારા વિશે', 'About us')}></h1>
    <div class="panel">
        <p ${L('w3tools રોજનાં કામ માટેનાં મફત tools છે, ગુજરાતી અને English માં. શિક્ષકો, વિદ્યાર્થીઓ, દુકાનદારો અને ઘરના કામ માટે.', 'w3tools is a set of free tools for everyday jobs, in Gujarati and English: for teachers, students, shopkeepers and the home.')}></p>
        <ul class="points">
            <li ${L('મફત છે. Account કે login ની જરૂર નથી.', 'Free, without an account or login.')}></li>
            <li ${L('તમારી ફાઇલો ક્યાંય મોકલાતી નથી. બધું કામ તમારા ફોન કે કમ્પ્યુટરમાં જ થાય છે.', 'Your files are not sent anywhere. All the work is done on your own phone or computer.')}></li>
            <li ${L('App તરીકે install થાય છે, અને મોટા ભાગના tools internet વગર ચાલે છે.', 'It installs as an app, and most tools work without internet.')}></li>
        </ul>
    </div>
    <div class="panel">
        <h2 ${L('App નો version', 'Version of the app')}></h2>
        <p class="version">w3tools v${VERSION}</p>
        <div class="buttons"><button type="button" class="second" id="updateCheck" ${L('નવું update છે કે નહીં તે જુઓ', 'Look for an update')}></button></div>
        <p class="note" id="updateAnswer" role="status"></p>
        <h3 ${L('શું નવું છે?', 'What is new?')}></h3>
        <ul class="news">${NEWS.map(item => `<li><strong>v${item.version}</strong> <span class="note">${item.date}</span><br><span ${L(item.gu, item.en)}></span></li>`).join('')}</ul>
    </div>
    <div class="panel">
        <h2 ${L('PDF માં app નું નામ', 'The name of the app in PDFs')}></h2>
        <label class="check"><input type="checkbox" data-mark><span ${L('PDF માં નીચે ઝાંખા અક્ષરે app નું નામ અને version રાખો', 'Keep the name and version of the app in faint letters at the foot of PDFs')}></span></label>
        <p class="note" ${L('ID card જેવાં નાનાં પેજ પર તે લખાતું નથી.', 'It is not written on small pages such as single ID cards.')}></p>
    </div>`;
$('#helpPage').innerHTML = `
    <h1 tabindex="-1" ${L('મદદ', 'Help')}></h1>
    <p class="lead" ${L('Tool ના નામ પર દબાવો એટલે તેની રીત દેખાશે.', 'Press the name of a tool to see how it works.')}></p>
    ${GROUPS.filter(group => TOOLS.some(tool => tool.group === group.id && HELP[tool.id])).map(group => `
        <h2 ${L(group.gu, group.en)}></h2>
        ${TOOLS.filter(tool => tool.group === group.id && HELP[tool.id]).map(tool => `
            <details class="help c-${tool.group}"><summary>${toolPicture(tool.id)}<span ${L(tool.gu, tool.en)}></span></summary>
                <ol>${HELP[tool.id][0].map((step, index) => `<li ${L(step, HELP[tool.id][1][index])}></li>`).join('')}</ol>
                <p><a href="/${tool.id}" ${L('આ tool ખોલો →', 'Open this tool →')}></a></p></details>`).join('')}`).join('')}
    <h2 ${L('App અને print', 'The app and printing')}></h2>
    <details class="help"><summary><span ${L('ફોન કે PC માં app install કરવી', 'Installing the app on a phone or PC')}></span></summary><ol>
        <li ${L('Android કે PC: Chrome કે Edge માં આ site ખોલો અને "Install" દબાવો.', 'Android or PC: open this site in Chrome or Edge and press "Install".')}></li>
        <li ${L('iPhone કે iPad: Share દબાવો, પછી "Add to Home Screen".', 'iPhone or iPad: tap Share, then "Add to Home Screen".')}></li></ol></details>
    <details class="help"><summary><span ${L('Print માં માપ બદલાઈ જાય તો', 'If the size changes in print')}></span></summary><ol>
        <li ${L('Print ની બારીમાં "Actual size" અથવા "100%" પસંદ કરો. "Fit to page" ન રાખો.', 'Choose "Actual size" or "100%" in the print window, not "Fit to page".')}></li></ol></details>`;

export function showInfo(id) {
    PAGES.forEach(page => { $(`#${page.id}Page`).hidden = page.id !== id; });
    applyLang($('#infoPage'));
}

/* ---------- Is a newer version out? ---------- */
const parts = version => version.split('.').map(Number);
const newer = (one, other) => { const a = parts(one), b = parts(other), place = a.findIndex((part, index) => part !== b[index]); return place >= 0 && a[place] > b[place]; };
let lastLook = 0;
async function lookForUpdate() {
    lastLook = Date.now();
    const response = await fetch('/version.json', { cache: 'no-store' });
    if (!response.ok) throw new Error(`version.json: ${response.status}`);
    const { version } = await response.json(), found = newer(version, VERSION);
    $('#updateBox').hidden = !found;
    if (found) say($('#updateText'), `નવું version v${version} આવ્યું છે. ચાલુ કામ પૂરું કરીને update કરો.`, `Version v${version} is out. Finish what you are doing, then update.`);
    return found && version;
}
$('#updateButton').addEventListener('click', () => location.reload());
$('#updateCheck').addEventListener('click', async () => {
    const answer = $('#updateAnswer');
    say(answer, 'તપાસાય છે…', 'Looking…');
    try {
        const version = await lookForUpdate();
        if (version) say(answer, `નવું version v${version} આવ્યું છે. નીચે "હમણાં update કરો" દબાવો.`, `Version v${version} is out. Press "Update now" below.`);
        else say(answer, 'તમારી પાસે નવીનતમ version છે. ✓', 'You have the newest version. ✓');
    } catch {
        say(answer, 'તપાસી શકાયું નહીં. Internet ચાલુ છે કે નહીં તે જુઓ.', 'Could not look. Check your internet connection.');
    }
});
// At the start, and when an app that stayed open for an hour is looked at again
const quietly = () => lookForUpdate().catch(() => { /* offline: nothing to tell */ });
quietly();
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - lastLook > 3600000) quietly(); });
