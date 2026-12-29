import { $, $$, L, LA, t, say, store, onLang, download, safeFileName, makeZip, parseNumber, UserError } from '../core.js';
import { toJpeg, setJpegDpi } from '../photo.js';
import { isPdf, view, drawPage, parsePageList, newPdf, toBlob, onRun, showProblem, clearStatus, kb, baseName } from '../pdf.js';
import { readTable } from '../sheet.js';
import { KINDS, firstItems, itemHeight, drawCard, loadFonts } from '../card.js';
import { layout } from './passport.js';

const A4 = [210, 297], GAP = 1.5, POINTS = 72 / 25.4;
const ROLES = [
    ['org', 'શાળા કે સંસ્થાનું નામ', 'School or organisation'], ['address', 'સરનામું', 'Address'],
    ['heading', 'મથાળું', 'Heading'], ['signer', 'સહી કરનાર', 'Signed by']
];
const SAMPLE = {
    gu: [['નામ', 'રોલ નંબર', 'ધોરણ', 'જન્મ તારીખ', 'મોબાઇલ'], ['આરવ પટેલ', '1', '8-અ', '14/06/2013', '90000 00001'], ['દિયા શાહ', '2', '8-અ', '02/11/2012', '90000 00002'], ['ક્રિષ્ના રાજેન્દ્રકુમાર ત્રિવેદી', '3', '8-બ', '27/01/2013', '90000 00003']],
    en: [['Name', 'Roll number', 'Class', 'Date of birth', 'Mobile'], ['Aarav Patel', '1', '8-A', '14/06/2013', '90000 00001'], ['Diya Shah', '2', '8-A', '02/11/2012', '90000 00002'], ['Krishna Rajendrakumar Trivedi', '3', '8-B', '27/01/2013', '90000 00003']]
};
const plain = value => value.normalize('NFC').trim().toLowerCase();
const withoutEnding = name => plain(name).replace(/\.(jpe?g|png|webp|heic|gif|bmp)$/, '');

async function openPicture(file) {
    if (isPdf(file)) {
        const { task, pdf } = await view(file);
        try { return (await drawPage(pdf, 1, 300, 4000)).canvas; } finally { task.destroy(); }
    }
    const bitmap = await createImageBitmap(file).catch(() => { throw new UserError(`"${file.name}" ફોટા તરીકે ખૂલ્યો નહીં. JPG કે PNG પસંદ કરો.`, `"${file.name}" could not be opened. Choose a JPG or PNG picture.`); });
    const scale = Math.min(1, 4000 / Math.max(bitmap.width, bitmap.height));
    if (scale === 1) return bitmap;
    const canvas = document.createElement('canvas'); // see-through parts of a logo stay see-through
    canvas.width = bitmap.width * scale;
    canvas.height = bitmap.height * scale;
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return canvas;
}

export function mount(root) {
    const saved = store.get('idcard', {});
    const kinds = Object.entries(KINDS).map(([key, { gu, en }]) => `<option value="${key}" ${L(gu, en)}></option>`).join('');
    root.innerHTML = `
        <div class="panel">
            <h2 ${L('1. યાદી', '1. The list')}></h2>
            <label for="cardSheet" ${L('Excel કે CSV ફાઇલ પસંદ કરો', 'Choose an Excel or CSV file')}></label>
            <input type="file" id="cardSheet" accept=".xlsx,.xls,.csv,.ods">
            <p class="note" ${L('પહેલી હરોળમાં ખાનાંનાં નામ, જેમ કે નામ, રોલ નંબર, ધોરણ. દરેક હરોળનું એક card બનશે.', 'The first row holds the column names, such as Name, Roll number, Class. Every other row becomes one card.')}></p>
            <div class="buttons"><button type="button" class="second" id="cardSample" ${L('નમૂનાની યાદીથી અજમાવો', 'Try it with a sample list')}></button></div>
            <p class="note" id="cardSheetStatus" role="status"></p>
        </div>
        <div id="cardWork" hidden>
            <div class="panel">
                <h2 ${L('2. Design', '2. The design')}></h2>
                <div class="fields">
                    <div><label for="cardKind" ${L('શું બનાવવું છે?', 'What do you want to make?')}></label><select id="cardKind">${kinds}</select></div>
                    <div><label for="cardOwn" ${L('Design', 'Design')}></label><select id="cardOwn"><option value="" ${L('તૈયાર design', 'Ready design')}></option><option value="own" ${L('મારી પોતાની design', 'My own design')}></option></select></div>
                    <div><label for="cardName" ${L('નામનું ખાનું', 'Name column')}></label><select id="cardName"></select></div>
                </div>
                <div id="cardOwnBox" hidden>
                    <label for="cardBack" ${L('ખાલી card કે પ્રમાણપત્રની ફાઇલ (JPG, PNG કે PDF)', 'The empty card or certificate (JPG, PNG or PDF)')}></label>
                    <input type="file" id="cardBack" accept="image/*,application/pdf,.pdf">
                    <p class="note" ${L('નામ અને વિગતની જગ્યા ખાલી હોય તેવી ફાઇલ લો. વિગતો નીચે તેના પર ગોઠવી શકાશે.', 'Use a file where the places for the name and details are empty. You can put the details on it below.')}></p>
                </div>
                <div id="cardReadyBox">
                    <div class="fields">
                        ${ROLES.map(([key, gu, en]) => `<div><label for="card-${key}" ${L(gu, en)}></label><input type="text" id="card-${key}" maxlength="150"></div>`).join('')}
                        <div><label for="cardColour" ${L('રંગ', 'Colour')}></label><input type="color" id="cardColour"></div>
                        <div><label for="cardLogo" ${L('Logo (જરૂરી નથી)', 'Logo (optional)')}></label><input type="file" id="cardLogo" accept="image/*"></div>
                        <div><label for="cardSign" ${L('સહીનો ફોટો (જરૂરી નથી)', 'Photo of the signature (optional)')}></label><input type="file" id="cardSign" accept="image/*"></div>
                    </div>
                    <div id="cardBodyBox"><label for="card-body" ${L('પ્રમાણપત્રનું લખાણ', 'Words of the certificate')}></label><textarea id="card-body" rows="3"></textarea></div>
                </div>
                <p class="note" id="cardDesignStatus" role="status"></p>
            </div>
            <div class="panel" id="cardPhotoBox">
                <h2 ${L('3. ફોટા', '3. The photos')}></h2>
                <div class="fields">
                    <div><label for="cardPhotos" ${L('બધાના ફોટા એકસાથે પસંદ કરો', "Choose everyone's photos together")}></label><input type="file" id="cardPhotos" accept="image/*" multiple></div>
                    <div><label for="cardMatch" ${L('ફોટાની ફાઇલનું નામ કયા ખાના પ્રમાણે છે?', 'Which column matches the photo file names?')}></label><select id="cardMatch"></select></div>
                </div>
                <p class="note" id="cardPhotoStatus" role="status"></p>
            </div>
            <div class="panel">
                <h2 ${L('ગોઠવણી', 'Arrange')}></h2>
                <p class="note" ${L('લખાણ કે ફોટાને ઘસીને ખસેડો. બદલવા માટે તેના પર દબાવો.', 'Drag words or a photo to move them. Tap one to change it.')}></p>
                <div class="preview">
                    <div class="stage card-stage"><canvas id="cardView" role="img" ${LA('aria-label', 'Card નો નમૂનો', 'Preview of the card')}></canvas><div id="cardItems"></div></div>
                    <div class="buttons"><button type="button" class="second" id="cardBefore" ${LA('aria-label', 'આગલું card', 'Previous card')}>←</button><span id="cardWhich" aria-live="polite"></span><button type="button" class="second" id="cardAfter" ${LA('aria-label', 'પછીનું card', 'Next card')}>→</button></div>
                </div>
                <div class="card-edit" id="cardEdit" hidden>
                    <div id="cardTextBox"><label for="cardText" ${L('લખાણ', 'Words')}></label><textarea id="cardText" rows="2"></textarea>
                        <p class="note" ${L('{ } વચ્ચે ખાનાનું નામ લખો ત્યાં દરેકની પોતાની વિગત આવશે.', "A column name between { } is replaced with each person's own detail.")}></p></div>
                    <div class="fields">
                        <div data-for="text"><label for="cardSize" ${L('અક્ષરનું માપ', 'Letter size')}></label><input type="number" id="cardSize" min="4" max="120" step="0.5"></div>
                        <div data-for="text"><label for="cardAlign" ${L('ગોઠવણ', 'Alignment')}></label><select id="cardAlign"><option value="left" ${L('ડાબે', 'Left')}></option><option value="center" ${L('વચ્ચે', 'Centre')}></option><option value="right" ${L('જમણે', 'Right')}></option></select></div>
                        <div data-for="text"><label for="cardLines" ${L('વધુમાં વધુ લીટી', 'Most lines')}></label><input type="number" id="cardLines" min="1" max="20"></div>
                        <div data-for="text"><label for="cardInk" ${L('અક્ષરનો રંગ', 'Letter colour')}></label><input type="color" id="cardInk"></div>
                        <div><label for="cardWide" ${L('પહોળાઈ (mm)', 'Width (mm)')}></label><input type="number" id="cardWide" min="3" max="297" step="0.5"></div>
                        <div data-for="picture"><label for="cardHigh" ${L('ઊંચાઈ (mm)', 'Height (mm)')}></label><input type="number" id="cardHigh" min="3" max="297" step="0.5"></div>
                    </div>
                    <label class="check" data-for="text"><input type="checkbox" id="cardBold"><span ${L('ઘાટા અક્ષર', 'Bold letters')}></span></label>
                    <div class="buttons"><button type="button" class="second" id="cardRemove" ${L('આ કાઢી નાખો', 'Remove this')}></button></div>
                </div>
                <div class="fields card-add">
                    <div><label for="cardNew" ${L('Card પર બીજું ઉમેરો', 'Add something to the card')}></label><select id="cardNew"></select></div>
                    <div class="buttons"><button type="button" class="second" id="cardAdd" ${L('ઉમેરો', 'Add')}></button><button type="button" class="second" id="cardReset" ${L('ગોઠવણી પહેલાં જેવી કરો', 'Reset the arrangement')}></button></div>
                </div>
            </div>
            <div class="panel">
                <h2 ${L('Download', 'Download')}></h2>
                <div class="fields">
                    <div><label for="cardOut" ${L('કેવી રીતે?', 'How?')}></label><select id="cardOut">
                        <option value="sheet" ${L('PDF, એક A4 પર ઘણાં card (print માટે)', 'PDF, many cards on an A4 page (to print)')}></option>
                        <option value="single" ${L('PDF, દરેકનું અલગ પાનું', 'PDF, one on each page')}></option>
                        <option value="zip" ${L('દરેકનો અલગ JPG ફોટો (ZIP)', 'A separate JPG picture for each (ZIP)')}></option></select></div>
                    <div><label for="cardRows" ${L('કોનાં? (ખાલી = બધાનાં, અથવા 1-10, 15)', 'Which ones? (empty = all, or 1-10, 15)')}></label><input type="text" id="cardRows" autocomplete="off"></div>
                </div>
                <div class="buttons"><button id="cardRun" ${L('બનાવો અને download કરો', 'Make and download')}></button></div>
                <p class="note" id="cardStatus" role="status"></p>
                <p class="note" ${L('Print કરતી વખતે "Actual size" કે "100%" પસંદ કરો, નહીંતર card નું માપ બદલાઈ જશે.', 'When printing, choose "Actual size" or "100%", or the cards will change size.')}></p>
            </div>
        </div>`;
    const el = id => $(`#${id}`, root);
    let columns = [], rows = [], title = 'cards', shown = 0, items = [], selected = null, matched = 0;
    let background = null, logo = null, sign = null, photos = new Map(), openPhoto = { file: null, image: null };

    /* ---------- The words of the form ---------- */
    const firstWords = () => ({
        org: '', address: '', signer: t('આચાર્ય', 'Principal'), heading: isCard() ? t('ઓળખપત્ર', 'Identity card') : t('પ્રમાણપત્ર', 'Certificate'),
        body: t('એ અમારી સંસ્થાના કાર્યક્રમમાં ઉત્સાહથી ભાગ લીધો છે.\nઅમે તેમના ઉજ્જવળ ભવિષ્ય માટે શુભેચ્છા પાઠવીએ છીએ.', 'took part in our programme with enthusiasm.\nWe wish them a bright future.')
    });
    const isCard = () => Boolean(KINDS[el('cardKind').value].card);
    const isOwn = () => el('cardOwn').value === 'own';
    const wordsOf = item => item.role ? el(`card-${item.role}`).value : item.text;
    const cardHeight = () => { const { width, height } = KINDS[el('cardKind').value]; return isOwn() && background ? width * background.height / background.width : height; };
    const theCard = () => ({ kind: el('cardKind').value, height: cardHeight(), colour: el('cardColour').value, background: isOwn() ? background : null, items, words: wordsOf, logo, sign });
    ['org', 'address', 'signer'].forEach(key => { el(`card-${key}`).value = saved[key] ?? firstWords()[key]; });
    el('cardColour').value = saved.colour || '#26397d';
    const remember = () => store.set('idcard', { ...Object.fromEntries(['org', 'address', 'signer'].map(key => [key, el(`card-${key}`).value])), colour: el('cardColour').value });

    /* ---------- The list ---------- */
    const fillSelect = (select, names, none) => {
        select.replaceChildren(...(none ? [new Option(t(...none), '')] : []), ...names.map(name => new Option(name, name)));
        if (none) [select.options[0].dataset.gu, select.options[0].dataset.en] = none;
    };
    function useTable(table, name) {
        ({ columns, rows } = table);
        title = name;
        shown = 0;
        fillSelect(el('cardName'), columns);
        el('cardName').value = columns.find(column => /^(full |student )?name$|^(પૂરું |વિદ્યાર્થીનું )?નામ$/i.test(column)) || columns.find(column => /name|નામ/i.test(column)) || columns[0];
        fillSelect(el('cardMatch'), columns, ['ફોટા નથી', 'No photos']);
        fillNew();
        el('cardWork').hidden = false;
        say(el('cardSheetStatus'), `${rows.length} નામ મળ્યાં.`, `${rows.length} rows found.`);
        clearStatus(el('cardStatus'));
        matchPhotos(true);
        startDesign();
    }
    function fillNew() {
        fillSelect(el('cardNew'), columns);
        for (const [value, gu, en] of [['#text', 'સાદું લખાણ', 'Plain words'], ['#photo', 'ફોટાની જગ્યા', 'Place for the photo'], ['#logo', 'Logo', 'Logo'], ['#sign', 'સહીનો ફોટો', 'Signature']]) {
            if ((value === '#logo' || value === '#sign') && isOwn()) continue; // these come from the ready design's form
            const option = new Option(t(gu, en), value);
            Object.assign(option.dataset, { gu, en });
            el('cardNew').append(option);
        }
    }
    el('cardSheet').addEventListener('change', async event => {
        const file = event.target.files[0];
        if (!file) return;
        el('cardWork').hidden = true;
        clearStatus(el('cardSheetStatus'));
        try {
            const table = await readTable(file);
            if (file === event.target.files[0]) useTable(table, baseName(file));
        } catch (error) {
            console.error(error);
            showProblem(el('cardSheetStatus'), error);
        }
    });
    el('cardSample').addEventListener('click', () => {
        const [names, ...people] = SAMPLE[t('gu', 'en')];
        el('cardSheet').value = '';
        el('cardSheetStatus').classList.remove('warn');
        useTable({ columns: names, rows: people.map(person => Object.fromEntries(names.map((name, index) => [name, person[index]]))) }, 'sample');
    });

    /* ---------- The design ---------- */
    function startDesign() {
        const kind = el('cardKind').value;
        el('cardOwnBox').hidden = !isOwn();
        el('cardReadyBox').hidden = isOwn();
        el('cardBodyBox').hidden = isCard();
        items = firstItems(kind, isOwn(), columns, el('cardName').value, el('cardColour').value);
        const sheets = layout([KINDS[kind].width, cardHeight()], A4).most > 1;
        $('[value="sheet"]', el('cardOut')).hidden = !sheets;
        $('[value="sheet"]', el('cardOut')).disabled = !sheets;
        el('cardOut').value = sheets ? 'sheet' : 'single';
        select(null);
        showPhotoBox();
        buildItems();
        redraw();
    }
    const showPhotoBox = () => { el('cardPhotoBox').hidden = !items.some(item => item.type === 'photo'); };
    // Changing between a card and a certificate brings that one's own first words, unless the person wrote something
    let lastWords = {};
    function newWords() {
        const words = firstWords();
        for (const key of ['heading', 'body']) if (!el(`card-${key}`).value || el(`card-${key}`).value === lastWords[key]) el(`card-${key}`).value = words[key];
        lastWords = words;
    }
    newWords();
    el('cardKind').addEventListener('change', () => { newWords(); startDesign(); });
    el('cardOwn').addEventListener('change', () => { clearStatus(el('cardDesignStatus')); fillNew(); startDesign(); });
    ['cardName', 'cardReset'].forEach(id => el(id).addEventListener(id === 'cardReset' ? 'click' : 'change', startDesign));
    [...ROLES.map(([key]) => key), 'body'].forEach(key => el(`card-${key}`).addEventListener('input', () => {
        if (selected?.role === key) el('cardText').value = el(`card-${key}`).value;
        remember();
        redraw();
    }));
    el('cardColour').addEventListener('input', () => {
        items.filter(item => item.tint).forEach(item => { item.colour = el('cardColour').value; });
        if (selected?.tint) el('cardInk').value = selected.colour;
        remember();
        redraw();
    });
    const onPicture = (id, use) => el(id).addEventListener('change', async event => {
        const file = event.target.files[0];
        clearStatus(el('cardDesignStatus'));
        try {
            const image = file ? await openPicture(file) : null;
            if (file === event.target.files[0]) use(image);
        } catch (error) {
            console.error(error);
            showProblem(el('cardDesignStatus'), error);
        }
    });
    onPicture('cardLogo', image => { logo = image; redraw(); });
    onPicture('cardSign', image => { sign = image; redraw(); });
    onPicture('cardBack', image => {
        background = image;
        // A tall picture needs a tall card
        if (image && image.width !== image.height) el('cardKind').value = isCard() ? (image.width > image.height ? 'wide' : 'tall') : (image.width > image.height ? 'certificate' : 'letter');
        newWords();
        startDesign();
    });

    /* ---------- Photos ---------- */
    const photoOf = row => el('cardMatch').value ? photos.get(withoutEnding(row[el('cardMatch').value] || '')) : undefined;
    function matchPhotos(guess) {
        const count = column => rows.filter(row => photos.has(withoutEnding(row[column] || ''))).length;
        if (guess && photos.size) {
            const best = [...columns].sort((a, b) => count(b) - count(a))[0];
            el('cardMatch').value = count(best) ? best : '';
        }
        const column = el('cardMatch').value;
        matched = column ? count(column) : 0;
        const status = el('cardPhotoStatus');
        status.classList.toggle('warn', photos.size > 0 && matched < rows.length);
        if (!photos.size) return say(status, 'ફાઇલનું નામ યાદી સાથે મળવું જોઈએ, જેમ કે રોલ નંબર 12 માટે 12.jpg. ફોટા ન હોય તો ત્યાં ખાલી ચોકઠું રહેશે.', 'Each file name should match the list, such as 12.jpg for roll number 12. Without photos an empty frame is left.');
        if (matched === rows.length) return say(status, `બધા ${matched} ફોટા મળી ગયા.`, `All ${matched} photos were matched.`);
        const missing = rows.filter(row => !photoOf(row)).slice(0, 5).map(row => row[el('cardName').value]).filter(Boolean).join(', ');
        say(status, `${rows.length} માંથી ${matched} ના ફોટા મળ્યા. બાકી: ${missing}${rows.length - matched > 5 ? '…' : ''}`, `Photos matched for ${matched} of ${rows.length}. Missing: ${missing}${rows.length - matched > 5 ? '…' : ''}`);
    }
    el('cardPhotos').addEventListener('change', event => {
        photos = new Map([...event.target.files].map(file => [withoutEnding(file.name), file]));
        matchPhotos(true);
        redraw();
    });
    el('cardMatch').addEventListener('change', () => { matchPhotos(false); redraw(); });
    async function photoFor(row) {
        const file = items.some(item => item.type === 'photo') ? photoOf(row) : null;
        if (!file) return null;
        if (openPhoto.file !== file) {
            const image = await openPicture(file);
            openPhoto.image?.close?.();
            openPhoto = { file, image };
        }
        return openPhoto.image;
    }

    /* ---------- The preview, with a handle over every item ---------- */
    const layer = el('cardItems'), nodes = new Map();
    let working = false, again = false, busy = false;
    async function redraw() {
        placeItems();
        if (busy) return; // the cards are being made; the preview follows afterwards
        if (working) { again = true; return; }
        working = true;
        try {
            do {
                again = false;
                await loadFonts();
                const row = rows[shown];
                if (!row) break;
                const photo = await photoFor(row).catch(error => { showProblem(el('cardPhotoStatus'), error); return null; });
                const { width } = KINDS[el('cardKind').value], card = theCard(), canvas = drawCard(card, row, photo, 1200 * 25.4 / Math.max(width, card.height));
                const viewer = el('cardView');
                viewer.width = canvas.width;
                viewer.height = canvas.height;
                viewer.style.width = `${Math.min(40, 36 * canvas.width / canvas.height)}rem`;
                viewer.getContext('2d').drawImage(canvas, 0, 0);
                say(el('cardWhich'), `${rows.length} માંથી ${shown + 1}`, `${shown + 1} of ${rows.length}`);
                el('cardBefore').disabled = shown === 0;
                el('cardAfter').disabled = shown === rows.length - 1;
            } while (again);
        } finally {
            working = false;
        }
    }
    const step = by => { shown = Math.min(rows.length - 1, Math.max(0, shown + by)); redraw(); };
    el('cardBefore').addEventListener('click', () => step(-1));
    el('cardAfter').addEventListener('click', () => step(1));

    const labelOf = item => item.type === 'text' ? wordsOf(item) || t('ખાલી લખાણ', 'Empty words') : { photo: t('ફોટો', 'Photo'), logo: 'Logo', sign: t('સહી', 'Signature') }[item.type];
    const inUse = item => item.type === 'photo' || (item.type === 'text' ? Boolean(wordsOf(item)) || item === selected : Boolean({ logo, sign }[item.type]));
    function placeItems() {
        const { width } = KINDS[el('cardKind').value], height = cardHeight();
        for (const [item, node] of nodes) {
            node.hidden = !inUse(item);
            node.style.cssText = `left:${item.x / width * 100}%;top:${item.y / height * 100}%;width:${item.w / width * 100}%;height:${itemHeight(item) / height * 100}%`;
            node.setAttribute('aria-pressed', item === selected);
            node.setAttribute('aria-label', labelOf(item));
        }
    }
    function buildItems() {
        nodes.clear();
        layer.replaceChildren(...items.map(item => {
            const node = document.createElement('div');
            node.className = 'card-item';
            node.tabIndex = 0;
            node.setAttribute('role', 'button');
            nodes.set(item, node);
            return node;
        }));
        placeItems();
    }
    const itemAt = node => [...nodes].find(([, other]) => other === node)?.[0];
    function moveTo(item, x, y) {
        const { width } = KINDS[el('cardKind').value], height = cardHeight(), room = Math.min(3, item.w / 2);
        item.x = Math.min(width - room, Math.max(room - item.w, x));
        item.y = Math.min(height - room, Math.max(room - itemHeight(item), y));
        redraw();
    }
    let drag = null;
    layer.addEventListener('pointerdown', event => {
        const item = itemAt(event.target);
        if (!item) return;
        event.target.setPointerCapture(event.pointerId);
        select(item);
        drag = { item, x: item.x, y: item.y, startX: event.clientX, startY: event.clientY, moved: false };
    });
    layer.addEventListener('pointermove', event => {
        if (!drag) return;
        const dx = event.clientX - drag.startX, dy = event.clientY - drag.startY;
        if (!drag.moved && Math.hypot(dx, dy) < 4) return; // a tap only chooses
        drag.moved = true;
        const mm = KINDS[el('cardKind').value].width / el('cardView').getBoundingClientRect().width;
        moveTo(drag.item, drag.x + dx * mm, drag.y + dy * mm);
    });
    ['pointerup', 'pointercancel'].forEach(type => layer.addEventListener(type, () => { drag = null; }));
    layer.addEventListener('keydown', event => {
        const item = itemAt(event.target), arrow = { ArrowLeft: [-0.5, 0], ArrowRight: [0.5, 0], ArrowUp: [0, -0.5], ArrowDown: [0, 0.5] }[event.key];
        if (!item || !(arrow || event.key === 'Enter' || event.key === ' ')) return;
        event.preventDefault();
        select(item);
        if (arrow) moveTo(item, item.x + arrow[0], item.y + arrow[1]);
    });

    /* ---------- Changing one item ---------- */
    function select(item) {
        selected = item;
        el('cardEdit').hidden = !item;
        placeItems();
        if (!item) return;
        const isText = item.type === 'text';
        el('cardTextBox').hidden = !isText;
        $$('[data-for]', el('cardEdit')).forEach(box => { box.hidden = (box.dataset.for === 'text') !== isText; });
        el('cardWide').value = item.w;
        if (!isText) { el('cardHigh').value = item.h; return; }
        el('cardText').value = wordsOf(item);
        el('cardSize').value = item.size;
        el('cardAlign').value = item.align;
        el('cardLines').value = item.lines;
        el('cardInk').value = item.colour;
        el('cardBold').checked = item.bold;
    }
    el('cardEdit').addEventListener('input', event => {
        const { id, value, checked, min, max } = event.target;
        const number = Math.min(Number(max), Math.max(Number(min), parseNumber(value))); // NaN while the box is empty
        if (id === 'cardText') {
            if (selected.role) { el(`card-${selected.role}`).value = value; remember(); } else selected.text = value;
        }
        if (id === 'cardAlign') selected.align = value;
        if (id === 'cardInk') { selected.colour = value; selected.tint = false; }
        if (id === 'cardBold') selected.bold = checked;
        const field = { cardSize: 'size', cardLines: 'lines', cardWide: 'w', cardHigh: 'h' }[id];
        if (field && number) selected[field] = field === 'lines' ? Math.round(number) : number;
        redraw();
    });
    el('cardRemove').addEventListener('click', () => {
        items = items.filter(item => item !== selected);
        select(null);
        showPhotoBox();
        buildItems();
        redraw();
    });
    el('cardAdd').addEventListener('click', () => {
        const kind = KINDS[el('cardKind').value], height = cardHeight(), value = el('cardNew').value, middle = { x: kind.width * 0.25, y: height * 0.45, w: kind.width * 0.5 };
        const type = { '#photo': 'photo', '#logo': 'logo', '#sign': 'sign' }[value];
        if ((type === 'logo' && !logo) || (type === 'sign' && !sign)) return showProblem(el('cardDesignStatus'), new UserError('પહેલાં ઉપર logo કે સહીનો ફોટો પસંદ કરો.', 'First choose the logo or signature picture above.'));
        const item = type ? { type, x: middle.x, y: height * 0.3, w: kind.card ? 21 : 35, h: type === 'photo' ? (kind.card ? 27 : 45) : kind.card ? 10 : 25 }
            : { type: 'text', text: value === '#text' ? t('નવું લખાણ', 'New words') : `{${value}}`, ...middle, size: kind.card ? 8 : 16, align: 'center', lines: 1, bold: false, colour: '#1a2140' };
        items = [...items, item];
        showPhotoBox();
        buildItems();
        select(item);
        redraw();
    });
    onLang(placeItems);

    /* ---------- Making the files ---------- */
    onRun(el('cardRun'), el('cardStatus'), async show => {
        if (isOwn() && !background) throw new UserError('પહેલાં તમારી design ની ફાઇલ પસંદ કરો.', 'First choose the file with your own design.');
        const wanted = el('cardRows').value.trim() ? parsePageList(el('cardRows').value, rows.length).map(number => number - 1) : rows.map((row, index) => index);
        // A copy, so that a change made meanwhile does not end up on half of the cards
        const chosen = wanted.map(index => rows[index]), card = theCard(), out = el('cardOut').value, nameColumn = el('cardName').value, { width, dpi } = KINDS[card.kind], fileName = safeFileName(title);
        const words = new Map(card.items.map(item => [item, wordsOf(item)])), copies = card.items.map(item => ({ item: { ...item }, words: words.get(item) }));
        card.items = copies.map(copy => copy.item);
        card.words = item => copies.find(copy => copy.item === item).words;
        await loadFonts();
        while (working) await new Promise(resolve => setTimeout(resolve, 50));
        busy = true;
        $$('input, select, button', el('cardPhotoBox')).forEach(control => { control.disabled = true; });
        try {
            const makeJpeg = async index => {
                show(`${chosen.length} માંથી ${index + 1} તૈયાર થાય છે…`, `Making ${index + 1} of ${chosen.length}…`);
                return setJpegDpi(await toJpeg(drawCard(card, chosen[index], await photoFor(chosen[index]), dpi), 0.92), dpi);
            };
            let blob, pages = 0;
            if (out === 'zip') {
                const files = [];
                for (const index of chosen.keys()) files.push({ name: `${wanted[index] + 1}-${safeFileName(chosen[index][nameColumn] || '')}.jpg`, data: new Uint8Array(await (await makeJpeg(index)).arrayBuffer()) });
                blob = makeZip(files);
            } else {
                const pdf = await newPdf(), size = [width, card.height], plan = out === 'sheet' ? layout(size, A4) : { pageWidth: width, pageHeight: card.height, columns: 1, rows: 1, most: 1 };
                pdf.catalog.getOrCreateViewerPreferences().setPrintScaling(PDFLib.PrintScaling.None);
                const left = (plan.pageWidth - plan.columns * width - (plan.columns - 1) * GAP) / 2, top = (plan.pageHeight - plan.rows * card.height - (plan.rows - 1) * GAP) / 2;
                let page;
                for (const index of chosen.keys()) {
                    const place = index % plan.most;
                    if (place === 0) page = pdf.addPage([plan.pageWidth * POINTS, plan.pageHeight * POINTS]);
                    const x = left + (place % plan.columns) * (width + GAP), y = top + Math.floor(place / plan.columns) * (card.height + GAP);
                    const box = { x: x * POINTS, y: (plan.pageHeight - y - card.height) * POINTS, width: width * POINTS, height: card.height * POINTS };
                    page.drawImage(await pdf.embedJpg(await (await makeJpeg(index)).arrayBuffer()), box);
                    if (out === 'sheet') page.drawRectangle({ ...box, borderColor: PDFLib.rgb(0.6, 0.6, 0.6), borderWidth: 0.4 }); // a thin line to cut along
                }
                pages = pdf.getPageCount();
                blob = await toBlob(pdf);
            }
            download(blob, `${fileName}.${out === 'zip' ? 'zip' : 'pdf'}`);
            show(`Download થયું: ${chosen.length} ${card.kind === 'wide' || card.kind === 'tall' ? 'card' : 'પ્રમાણપત્ર'}${pages ? `, ${pages} પાનાં` : ''}, ${kb(blob.size)}.`, `Downloaded: ${chosen.length} made${pages ? `, ${pages} page(s)` : ''}, ${kb(blob.size)}.`);
        } finally {
            busy = false;
            $$('input, select, button', el('cardPhotoBox')).forEach(control => { control.disabled = false; });
            redraw();
        }
    });
}
