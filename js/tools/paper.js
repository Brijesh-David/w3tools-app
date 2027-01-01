import { $, L, LA, t, say, onLang, download, safeFileName, UserError } from '../core.js';
import { toJpeg, loadFonts } from '../photo.js';
import { view, drawPage, newPdf, toBlob, onRun, showProblem, clearStatus, kb, baseName } from '../pdf.js';
import { readPage } from '../lines.js';
import { arrange, drawLayout, SHAPES } from '../paperlayout.js';

/* ---------- The last work, kept in this browser together with its PDF ---------- */
const base = () => new Promise((resolve, reject) => {
    const request = indexedDB.open('w3tools-paper', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('last');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
});
async function keep(mode, work) {
    const store = await base();
    try {
        return await new Promise((resolve, reject) => {
            const change = store.transaction('last', mode), request = work(change.objectStore('last'));
            change.oncomplete = () => resolve(request.result);
            change.onerror = change.onabort = () => reject(change.error);
        });
    } finally {
        store.close();
    }
}
const load = key => keep('readonly', last => last.get(key));
const save = (key, value) => keep('readwrite', last => last.put(value, key));

const inOrder = parts => [...parts].sort((a, b) => a.page - b.page || a.column - b.column || a.top - b.top);

export function mount(root) {
    root.innerHTML = `
        <div class="panel">
            <label for="paperFile" ${L('પ્રશ્ન બેંકની PDF પસંદ કરો', 'Choose the PDF of the question bank')}></label>
            <input type="file" id="paperFile" accept="application/pdf,.pdf">
            <p class="note" id="paperInfo" role="status"></p>
        </div>
        <div id="paperWork" hidden>
            <div class="panel">
                <h2 ${L('1. પ્રશ્નો પસંદ કરો', '1. Pick the questions')}></h2>
                <p class="note" ${L('જોઈતા પ્રશ્ન કે સૂચના પર દબાવો, લીલું થશે. ફરી દબાવશો તો નીકળી જશે.', 'Tap a question or instruction you want and it turns green. Tap again to leave it out.')}></p>
                <div class="fields">
                    <div><label for="paperWay" ${L('પાનાના ભાગ કેવી રીતે?', 'How should a page be divided?')}></label><select id="paperWay">
                        <option value="question" ${L('પ્રશ્ન પ્રમાણે (આપોઆપ)', 'By question (automatic)')}></option><option value="line" ${L('એક એક લીટી', 'Line by line')}></option>
                        <option value="20" ${L('20 સરખા ભાગ', '20 equal parts')}></option><option value="35" ${L('35 સરખા ભાગ', '35 equal parts')}></option><option value="50" ${L('50 સરખા ભાગ', '50 equal parts')}></option></select></div>
                    <div><label for="paperColumns" ${L('પ્રશ્ન બેંકમાં કૉલમ', 'Columns in the question bank')}></label><select id="paperColumns"><option value="1">1</option><option value="2">2</option></select></div>
                    <div><label for="paperPage" ${L('પાનું', 'Page')}></label><select id="paperPage"></select></div>
                </div>
                <div class="buttons"><button type="button" class="second" id="paperAll" ${L('આખું પાનું લો', 'Take the whole page')}></button><button type="button" class="second" id="paperNone" ${L('આ પાનામાંથી બધું કાઢો', 'Clear this page')}></button></div>
                <p class="warn" id="paperError" role="alert"></p>
                <p class="note" id="paperScan" hidden ${L('આ scan કરેલું પાનું છે. પ્રશ્નો બરાબર અલગ ન પડે તો ઉપર "એક એક લીટી" કે સરખા ભાગ પસંદ કરો.', 'This page is a scan. If the questions are not divided well, choose "Line by line" or equal parts above.')}></p>
                <div class="paper-page" id="paperPageBox"><canvas id="paperView" role="img" ${LA('aria-label', 'પ્રશ્ન બેંકનું પાનું', 'Page of the question bank')}></canvas><div id="paperParts"></div></div>
                <div class="paper-bar">
                    <button type="button" class="second" id="paperBefore" ${LA('aria-label', 'આગલું પાનું', 'Previous page')}>←</button>
                    <button type="button" class="second" id="paperAfter" ${LA('aria-label', 'પછીનું પાનું', 'Next page')}>→</button>
                    <span id="paperCount" role="status"></span>
                    <button type="button" class="second" id="paperUndo" ${LA('aria-label', 'પાછું લો', 'Undo')}>↶</button>
                    <button type="button" class="second" id="paperRedo" ${LA('aria-label', 'ફરી કરો', 'Redo')}>↷</button>
                    <button type="button" id="paperGo" ${L('પેપર ↓', 'Paper ↓')}></button>
                </div>
            </div>
            <div class="panel" id="paperEnd">
                <h2 ${L('2. પેપર', '2. The paper')}></h2>
                <label for="paperTitle" ${L('પેપરનું મથાળું (જરૂરી નથી)', 'Title of the paper (optional)')}></label>
                <textarea id="paperTitle" rows="2" maxlength="300" ${LA('placeholder', 'જેમ કે: એકમ કસોટી – વિજ્ઞાન, ધોરણ 9, ગુણ 25', 'For example: Unit test – Science, Class 9, Marks 25')}></textarea>
                <div class="fields paper-options">
                    <div><label for="paperShape" ${L('શાના માટે?', 'What is it for?')}></label><select id="paperShape"><option value="board" ${L('Smart board (આડું)', 'Smart board (wide)')}></option><option value="a4" ${L('A4 કાગળ (print)', 'A4 paper (print)')}></option></select></div>
                    <div><label for="paperApart" ${L('પેજ કેવી રીતે પાડવાં?', 'How should pages be made?')}></label><select id="paperApart"><option value="" ${L('સળંગ, જગ્યા પ્રમાણે', 'One after the other, as they fit')}></option><option value="yes" ${L('પ્રશ્ન બેંકના દરેક પાનાનું અલગ પેજ', 'A separate page for each page of the question bank')}></option></select></div>
                    <div id="paperScreensBox"><label for="paperScreens" ${L('કેટલી screen માં? (વધુ screen = મોટા અક્ષર)', 'On how many screens? (more screens, larger letters)')}></label><select id="paperScreens">${[1, 2, 3, 4, 5, 6, 8, 10].map(count => `<option>${count}</option>`).join('')}</select></div>
                    <div id="paperSizeBox" hidden><label for="paperSize" ${L('અક્ષર', 'Letters')}></label><select id="paperSize"><option value="0.75" ${L('નાના (2 કૉલમ)', 'Small (2 columns)')}></option><option value="1" selected ${L('સામાન્ય', 'Normal')}></option><option value="1.3" ${L('મોટા', 'Large')}></option></select></div>
                </div>
                <label class="check"><input type="checkbox" id="paperBold" checked><span ${L('અક્ષર ઘાટા કરો (દૂરથી સારા દેખાય)', 'Darker letters (easier to read from far)')}></span></label>
                <p class="note" id="paperEmpty" ${L('પેપર જોવા ઉપરથી પ્રશ્નો પસંદ કરો.', 'Pick questions above to see the paper.')}></p>
                <div id="paperReady" hidden>
                    <div class="preview"><canvas class="sheet" id="paperPreview" role="img" ${LA('aria-label', 'પેપરનો નમૂનો', 'Preview of the paper')}></canvas>
                        <div class="buttons" id="paperPreviewPages"><button type="button" class="second" id="paperLess" ${LA('aria-label', 'આગલું', 'Previous')}>←</button><span id="paperWhich"></span><button type="button" class="second" id="paperMore" ${LA('aria-label', 'પછીનું', 'Next')}>→</button></div></div>
                    <div class="buttons"><button type="button" id="paperShow" ${L('Board પર આખી screen માં બતાવો', 'Show full screen on the board')}></button>
                        <button type="button" class="second" id="paperPdf" ${L('PDF download કરો', 'Download PDF')}></button><button type="button" class="second" id="paperPng" ${L('PNG ફોટો download કરો', 'Download PNG')}></button></div>
                </div>
                <p class="note" id="paperStatus" role="status"></p>
                <p class="note" ${L('તમારું કામ આ ફોન કે કમ્પ્યુટરમાં આપોઆપ સચવાય છે. પેજ બંધ થઈ જાય તો ફરી અહીં આવો, ત્યાંથી જ શરૂ થશે.', 'Your work is saved on this device by itself. If the page closes, come back here and go on from the same place.')}></p>
                <div class="buttons"><button type="button" class="quiet" id="paperForget" ${L('સાચવેલું કામ ભૂંસો', 'Delete the saved work')}></button></div>
            </div>
        </div>
        <div class="paper-board" id="paperBoard" role="dialog" aria-modal="true" tabindex="-1" ${LA('aria-label', 'Board પર પેપર', 'Paper on the board')} hidden>
            <canvas id="paperScreen"></canvas>
            <div class="paper-board-bar"><button type="button" id="boardBefore" ${LA('aria-label', 'આગલી screen', 'Previous screen')}>←</button><span id="boardWhich"></span><button type="button" id="boardAfter" ${LA('aria-label', 'પછીની screen', 'Next screen')}>→</button>
                <button type="button" id="boardSmaller" ${LA('aria-label', 'અક્ષર નાના', 'Smaller letters')}>અ−</button><button type="button" id="boardLarger" ${LA('aria-label', 'અક્ષર મોટા', 'Larger letters')}>અ+</button><button type="button" id="boardClose" ${LA('aria-label', 'બંધ કરો', 'Close')}>×</button></div>
        </div>`;
    const el = name => $(`#paper${name}`, root), board = name => $(`#board${name}`, root);
    let file = null, task = null, pdf = null, current = 1, chosen = new Map(), past = [], future = [], turn = 0, shown = null, ticket = 0;
    let found = new Map(); // what was found on each page, by way of dividing

    const way = () => ['question', 'line'].includes(el('Way').value) ? 'auto' : Number(el('Way').value);
    function partsOf(number) {
        const key = `${number}:${el('Columns').value}:${way()}`;
        if (!found.has(key)) {
            const reading = readPage(pdf, number, Number(el('Columns').value), way());
            reading.catch(() => found.delete(key));
            found.set(key, reading);
        }
        return found.get(key);
    }

    /* ---------- Saving, undo and redo ---------- */
    let saving = null;
    const settings = ['Way', 'Columns', 'Title', 'Shape', 'Apart', 'Screens', 'Size'];
    function remember() {
        clearTimeout(saving);
        saving = setTimeout(saveNow, 300);
    }
    function saveNow() {
        clearTimeout(saving);
        saving = null;
        if (!file) return;
        save('state', { chosen: [...chosen.values()], current, bold: el('Bold').checked, ...Object.fromEntries(settings.map(name => [name, el(name).value])) })
            .catch(error => console.warn('The work could not be saved:', error));
    }
    addEventListener('pagehide', () => { if (saving) saveNow(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && saving) saveNow(); });

    function change(next) {
        past.push(chosen);
        if (past.length > 200) past.shift();
        future = [];
        chosen = next;
        changed();
    }
    function changed() {
        paint();
        preview();
        remember();
    }
    const undo = () => { if (past.length) { future.push(chosen); chosen = past.pop(); changed(); } };
    const redo = () => { if (future.length) { past.push(chosen); chosen = future.pop(); changed(); } };
    el('Undo').addEventListener('click', undo);
    el('Redo').addEventListener('click', redo);
    document.addEventListener('keydown', event => {
        if (!root.offsetParent || !pdf || !(event.ctrlKey || event.metaKey) || /^(textarea|input)$/i.test(event.target.tagName)) return;
        const key = event.key.toLowerCase();
        if (key === 'z' || key === 'y') {
            event.preventDefault();
            if (key === 'y' || event.shiftKey) redo(); else undo();
        }
    });

    /* ---------- The page of the question bank ---------- */
    // What is tapped as one piece: a line or part, or all lines of a question
    function pieces() {
        if (!shown) return [];
        const list = [], own = new Set(shown.parts.map(part => part.key)), byBlock = el('Way').value === 'question';
        for (const part of shown.parts) {
            const last = list.at(-1);
            if (byBlock && last && last.block === part.block) last.parts.push(part);
            else list.push({ block: part.block, parts: [part] });
        }
        // Chosen earlier with another way of dividing: still shown, so that it can be taken out
        for (const part of chosen.values()) if (part.page === current && !own.has(part.key)) list.push({ parts: [part], other: true });
        return list;
    }
    function paint() {
        const list = pieces(), box = el('Parts'), { width, height } = shown || { width: 1, height: 1 };
        const focused = [...box.children].indexOf(document.activeElement);
        box.replaceChildren(...list.map((piece, index) => {
            const button = document.createElement('button'), first = piece.parts[0], last = piece.parts.at(-1), taken = piece.parts.filter(part => chosen.has(part.key)).length;
            button.type = 'button';
            button.className = `paper-part${piece.other ? ' other' : ''}`;
            button.dataset.index = index;
            button.setAttribute('aria-pressed', taken === piece.parts.length ? 'true' : taken ? 'mixed' : 'false');
            button.setAttribute('aria-label', first.text || t(`ભાગ ${index + 1}`, `Part ${index + 1}`));
            button.style.cssText = `left:${(first.left - 5) / width * 100}%;width:${(first.right - first.left + 10) / width * 100}%;top:${first.top / height * 100}%;height:${(last.bottom - first.top) / height * 100}%`;
            return button;
        }));
        if (focused >= 0) box.children[focused]?.focus({ preventScroll: true });
        const all = [...chosen.values()], questions = all.filter(part => part.kind === 'question').length;
        if (questions) say(el('Count'), `${questions} પ્રશ્ન પસંદ`, plural(questions));
        else say(el('Count'), `${all.length} ભાગ પસંદ`, `${all.length} part${all.length === 1 ? '' : 's'} picked`);
        el('Undo').disabled = past.length === 0;
        el('Redo').disabled = future.length === 0;
        for (const option of el('Page').options) {
            const count = all.filter(part => part.page === Number(option.value)).length;
            option.textContent = `${option.value} / ${pdf.numPages}${count ? ' ✓' : ''}`;
        }
    }
    const plural = count => `${count} question${count === 1 ? '' : 's'} picked`;
    async function showPage() {
        const mine = ++turn;
        el('Before').disabled = current === 1;
        el('After').disabled = current === pdf.numPages;
        el('Page').value = current;
        clearStatus(el('Error'));
        try {
            const [drawn, parts] = await Promise.all([drawPage(pdf, current, 150, 2200), partsOf(current)]);
            if (mine !== turn) return;
            el('View').width = drawn.canvas.width;
            el('View').height = drawn.canvas.height;
            el('View').getContext('2d').drawImage(drawn.canvas, 0, 0);
            shown = parts;
            paint();
            if (parts.parts.length === 0) say(el('Error'), 'આ પાનું ખાલી છે.', 'This page is empty.');
            el('Scan').hidden = !parts.scanned;
            if (current < pdf.numPages) partsOf(current + 1).catch(() => { /* reported when that page is opened */ });
        } catch (error) {
            console.error(error);
            if (mine === turn) showProblem(el('Error'), error);
        }
    }
    function goTo(number, scroll) {
        current = number;
        shown = null;
        el('Parts').replaceChildren();
        showPage();
        remember();
        if (scroll) el('PageBox').scrollIntoView({ block: 'start' });
    }
    el('Before').addEventListener('click', () => goTo(current - 1, true));
    el('After').addEventListener('click', () => goTo(current + 1, true));
    el('Page').addEventListener('change', () => goTo(Number(el('Page').value)));
    ['Way', 'Columns'].forEach(name => el(name).addEventListener('change', () => goTo(current)));

    // A question can go on at the top of the next page
    async function withRest(piece) {
        const parts = [...piece.parts], list = shown.parts, first = parts[0], last = parts.at(-1);
        if (el('Way').value !== 'question' || piece.other) return parts;
        try {
            if (last === list.at(-1) && last.kind !== 'heading' && current < pdf.numPages) {
                const next = (await partsOf(current + 1)).parts;
                if (next[0]?.goesOn) parts.push(...next.filter(part => part.block === next[0].block));
            }
            if (first === list[0] && first.goesOn && current > 1) {
                const before = (await partsOf(current - 1)).parts;
                if (before.at(-1)?.kind !== 'heading') parts.unshift(...before.filter(part => part.block === before.at(-1)?.block));
            }
        } catch (error) { console.warn(error); }
        return parts;
    }
    el('Parts').addEventListener('click', async event => {
        const button = event.target.closest('.paper-part');
        if (!button) return;
        const piece = pieces()[Number(button.dataset.index)], wasOn = piece.parts.every(part => chosen.has(part.key)), parts = await withRest(piece), next = new Map(chosen);
        for (const part of parts) if (wasOn) next.delete(part.key); else next.set(part.key, part);
        change(next);
    });
    el('All').addEventListener('click', () => {
        if (!shown) return;
        const next = new Map([...chosen].filter(([, part]) => part.page !== current));
        shown.parts.forEach(part => next.set(part.key, part));
        change(next);
    });
    el('None').addEventListener('click', () => change(new Map([...chosen].filter(([, part]) => part.page !== current))));
    el('Go').addEventListener('click', () => el('End').scrollIntoView({ block: 'start' }));

    /* ---------- The paper ---------- */
    let plan = null, sheet = 0, timer = null, drawing = 0;
    const makePlan = (shape = el('Shape').value) => arrange(inOrder(chosen.values()), el('Title').value, shape, Number(el('Screens').value), Number(el('Size').value), Boolean(el('Apart').value));
    function preview() {
        clearTimeout(timer);
        timer = setTimeout(drawPreview, 250);
    }
    async function drawPreview() {
        const mine = ++drawing, isBoard = el('Shape').value === 'board';
        el('ScreensBox').hidden = !isBoard;
        el('SizeBox').hidden = isBoard;
        el('Empty').hidden = chosen.size > 0;
        el('Ready').hidden = chosen.size === 0;
        if (!chosen.size || !pdf) return;
        plan = makePlan();
        sheet = Math.min(sheet, plan.pages - 1);
        el('PreviewPages').hidden = plan.pages === 1;
        el('Less').disabled = sheet === 0;
        el('More').disabled = sheet === plan.pages - 1;
        say(el('Which'), `${plan.pages} માંથી ${sheet + 1}`, `${sheet + 1} of ${plan.pages}`);
        try {
            await loadFonts();
            const canvas = await drawLayout(pdf, plan, sheet, isBoard ? 1.7 : 1.6, el('Bold').checked);
            if (mine !== drawing) return;
            el('Preview').width = canvas.width;
            el('Preview').height = canvas.height;
            el('Preview').getContext('2d').drawImage(canvas, 0, 0);
            // On one screen many questions become too small to read from the back of the room
            if (isBoard && plan.scale < 0.85 && el('Screens').value !== '10') say(el('Status'), 'અક્ષર નાના છે. છેલ્લી પાટલી સુધી વંચાય તે માટે ઉપર screen ની સંખ્યા વધારો.', 'The letters are small. Choose more screens above so that the last row can read them.');
            else clearStatus(el('Status'));
        } catch (error) {
            console.error(error);
            if (mine === drawing) showProblem(el('Status'), error);
        }
    }
    el('Less').addEventListener('click', () => { sheet--; drawPreview(); });
    el('More').addEventListener('click', () => { sheet++; drawPreview(); });
    ['Title', 'Shape', 'Apart', 'Screens', 'Size', 'Bold'].forEach(name => el(name).addEventListener('input', () => { preview(); remember(); }));

    const fileName = ending => `${safeFileName(baseName(file))}-${ending}`;
    // A board picture is as sharp as a 4K screen, a sheet of paper has 250 dots per inch
    async function makeSheets(show, use) {
        if (!chosen.size) throw new UserError('પહેલાં પ્રશ્નો પસંદ કરો.', 'First pick some questions.');
        await loadFonts();
        const made = makePlan(), sharpness = made.shape === SHAPES.board ? 4 : 250 / 72;
        for (let page = 0; page < made.pages; page++) {
            show(`${made.pages} માંથી ${page + 1} બને છે…`, `Making ${page + 1} of ${made.pages}…`);
            const canvas = await drawLayout(pdf, made, page, sharpness, el('Bold').checked);
            await use(canvas, made.shape);
            canvas.width = 0;
        }
        return made.pages;
    }
    onRun(el('Pdf'), el('Status'), async show => {
        const result = await newPdf(), pages = await makeSheets(show, async (canvas, { width, height }) => {
            result.addPage([width, height]).drawImage(await result.embedJpg(await (await toJpeg(canvas, 0.9)).arrayBuffer()), { x: 0, y: 0, width, height });
        }), blob = await toBlob(result);
        download(blob, fileName('paper.pdf'));
        show(`Download થયું: ${pages} પાનાં, ${kb(blob.size)}.`, `Downloaded: ${pages} page(s), ${kb(blob.size)}.`);
    });
    // Every page is a file of its own. A short rest in between, or some browsers keep only the last one.
    onRun(el('Png'), el('Status'), async show => {
        let size = 0, number = 0;
        const only = makePlan().pages === 1, pages = await makeSheets(show, async canvas => {
            const blob = await new Promise((resolve, reject) => canvas.toBlob(result => result ? resolve(result) : reject(new Error('PNG failed')), 'image/png'));
            if (number++) await new Promise(resolve => setTimeout(resolve, 600));
            download(blob, fileName(only ? 'paper.png' : `paper-${number}.png`));
            size += blob.size;
        });
        if (only) show(`Download થયું: 1 PNG, ${kb(size)}.`, `Downloaded: 1 PNG, ${kb(size)}.`);
        else show(`Download થયું: ${pages} અલગ PNG, ${kb(size)}. Browser "ઘણી ફાઇલો" ની રજા માગે તો Allow દબાવો.`, `Downloaded: ${pages} separate PNG files, ${kb(size)}. If the browser asks about several files, choose Allow.`);
    });

    /* ---------- Full screen on the board ---------- */
    let screen = 0, showing = 0;
    async function drawBoard() {
        const mine = ++showing, made = makePlan('board');
        screen = Math.min(screen, made.pages - 1);
        board('Before').disabled = screen === 0;
        board('After').disabled = screen === made.pages - 1;
        board('Smaller').disabled = el('Screens').selectedIndex === 0;
        board('Larger').disabled = el('Screens').selectedIndex === el('Screens').options.length - 1;
        board('Which').textContent = `${screen + 1} / ${made.pages}`;
        try {
            const sharpness = Math.min(4, Math.min(innerWidth / made.shape.width, innerHeight / made.shape.height) * devicePixelRatio);
            const canvas = await drawLayout(pdf, made, screen, sharpness, el('Bold').checked);
            if (mine !== showing) return;
            el('Screen').width = canvas.width;
            el('Screen').height = canvas.height;
            el('Screen').getContext('2d').drawImage(canvas, 0, 0);
        } catch (error) {
            console.error(error);
            closeBoard();
            showProblem(el('Status'), error);
        }
    }
    async function openBoard() {
        screen = 0;
        el('Board').hidden = false;
        document.body.style.overflow = 'hidden';
        el('Board').focus();
        try { await el('Board').requestFullscreen?.(); } catch { /* it still fills the window */ }
        await loadFonts();
        drawBoard();
    }
    function closeBoard() {
        if (el('Board').hidden) return;
        showing++;
        el('Board').hidden = true;
        document.body.style.overflow = '';
        if (document.fullscreenElement) document.exitFullscreen().catch(() => { /* already left */ });
        el('Show').focus();
        preview();
    }
    const turnTo = by => { if (!(by < 0 ? board('Before') : board('After')).disabled) { screen += by; drawBoard(); } };
    function resize(by) {
        if ((by < 0 ? board('Smaller') : board('Larger')).disabled) return;
        el('Screens').selectedIndex += by;
        screen = 0;
        remember();
        drawBoard();
    }
    el('Show').addEventListener('click', openBoard);
    board('Before').addEventListener('click', () => turnTo(-1));
    board('After').addEventListener('click', () => turnTo(1));
    board('Smaller').addEventListener('click', () => resize(-1));
    board('Larger').addEventListener('click', () => resize(1));
    board('Close').addEventListener('click', closeBoard);
    el('Board').addEventListener('keydown', event => {
        const action = { ArrowRight: () => turnTo(1), PageDown: () => turnTo(1), ArrowLeft: () => turnTo(-1), PageUp: () => turnTo(-1), '+': () => resize(1), '-': () => resize(-1), Escape: closeBoard }[event.key];
        if (!action) return;
        event.preventDefault();
        action();
    });
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) closeBoard(); });
    let resizing = null;
    addEventListener('resize', () => { if (!el('Board').hidden) { clearTimeout(resizing); resizing = setTimeout(drawBoard, 200); } });

    /* ---------- Opening a file, or the last work ---------- */
    async function open(next, state) {
        const mine = ++ticket;
        clearStatus(el('Info'));
        say(el('Info'), 'PDF ખૂલે છે…', 'Opening the PDF…');
        const opened = await view(next);
        if (mine !== ticket) return opened.task.destroy();
        saveNow();
        task?.destroy();
        ({ task, pdf } = opened);
        file = next;
        found = new Map();
        past = [];
        future = [];
        sheet = 0;
        chosen = new Map((state?.chosen || []).map(part => [part.key, part]));
        if (state) {
            settings.forEach(name => { if (state[name] !== undefined) el(name).value = state[name]; });
            el('Bold').checked = state.bold;
        } else el('Title').value = '';
        el('Page').replaceChildren(...Array.from({ length: pdf.numPages }, (_, index) => new Option(index + 1, index + 1)));
        el('Work').hidden = false;
        if (state) say(el('Info'), `તમારું છેલ્લું કામ ખૂલ્યું: ${file.name}`, `Your last work is open: ${file.name}`);
        else say(el('Info'), `${pdf.numPages} પાનાં, ${kb(file.size)}`, `${pdf.numPages} page(s), ${kb(file.size)}`);
        goTo(Math.min(pdf.numPages, state?.current || 1));
        preview();
        if (!state) {
            try {
                // The old state must never meet the new file
                await keep('readwrite', last => { last.delete('state'); return last.put({ blob: new Blob([next]), name: next.name }, 'file'); });
                saveNow();
            } catch (error) { console.warn('The file could not be saved:', error); }
        }
    }
    el('File').addEventListener('change', async event => {
        const next = event.target.files[0];
        if (!next) return;
        try {
            await open(next);
        } catch (error) {
            console.error(error);
            if (next === event.target.files[0]) showProblem(el('Info'), error);
        }
    });
    el('Forget').addEventListener('click', async () => {
        ticket++;
        clearTimeout(saving);
        saving = null;
        await keep('readwrite', last => last.clear()).catch(error => console.warn(error));
        task?.destroy();
        task = pdf = file = null;
        el('File').value = '';
        el('Work').hidden = true;
        say(el('Info'), 'સાચવેલું કામ ભૂંસાઈ ગયું.', 'The saved work was deleted.');
    });
    (async () => {
        try {
            const last = await load('file'), state = last && await load('state');
            if (last && ticket === 0) await open(new File([last.blob], last.name, { type: 'application/pdf' }), state || { chosen: [], bold: true });
        } catch (error) {
            console.warn('The last work could not be opened:', error);
            clearStatus(el('Info'));
        }
    })();
    onLang(() => { if (pdf) paint(); });
}
