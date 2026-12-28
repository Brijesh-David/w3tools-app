import { $, L, LA, t, say, onLang, store, loadScript, download, safeFileName, latinDigits, escapeHtml, UserError } from '../core.js';
import { imageToCanvas, pdfPageToCanvas, cropCanvas, cleanForOcr, applyFixes } from '../ocr-engine.js';

const TESSERACT = '/vendor/tesseract', PDFJS = '/vendor/pdfjs';
const MAX_PDF_MB = 50, MAX_PDF_PAGES = 50, MIN_BOX = 0.01;

const STARTER_FIXES = [
    { wrong: 'શ્રાદ્ધા', right: 'શ્રદ્ધા', inside: true },
    { wrong: 'થ્રાદ્ધા', right: 'શ્રદ્ધા', inside: true },
    { wrong: 'દ્રાદ્ધા', right: 'શ્રદ્ધા', inside: true },
    { wrong: 'વિધાર્થી', right: 'વિદ્યાર્થી', inside: true },
    { wrong: 'પ્રાથર્ના', right: 'પ્રાર્થના', inside: true },
    { wrong: 'પ્રાથના', right: 'પ્રાર્થના', inside: true }
];

const isPdf = file => file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
const within = (value, low, high) => Math.min(high, Math.max(low, value));

// "1-3, 7" -> [1, 2, 3, 7]; Gujarati digits work too
export function parsePageList(list, total) {
    const pages = new Set();
    for (const part of latinDigits(list).replace(/[–—]/g, '-').split(',').map(item => item.trim()).filter(Boolean)) {
        const match = part.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
        if (!match) throw new UserError(`"${part}" પાના નંબર નથી. આ રીતે લખો: 1-10, 15`, `"${part}" is not a page number. Write pages like 1-10, 15.`);
        const first = Math.max(1, Number(match[1])), last = Math.min(total, Number(match[2] || match[1]));
        for (let number = first; number <= last; number++) pages.add(number);
    }
    if (pages.size === 0) throw new UserError(`1 થી ${total} વચ્ચેનાં પાનાં લખો.`, `Choose pages between 1 and ${total}.`);
    if (pages.size > MAX_PDF_PAGES) throw new UserError(`${pages.size} પાનાં પસંદ થયાં છે. એક વખતમાં ${MAX_PDF_PAGES} પાનાં સુધી વાંચો.`, `${pages.size} pages are selected. Please read up to ${MAX_PDF_PAGES} pages at a time.`);
    return [...pages].sort((a, b) => a - b);
}

// Tesseract.js reports a failed language download only through errorHandler and
// otherwise waits forever, so turn that report into a normal error
function startWorker(languages, logger) {
    return new Promise((resolve, reject) => {
        Tesseract.createWorker(languages, Tesseract.OEM.LSTM_ONLY, {
            workerPath: `${TESSERACT}/worker.min.js`, workerBlobURL: false, corePath: TESSERACT,
            langPath: `${location.origin}/vendor/tessdata`, gzip: false,
            cacheMethod: 'none', // the service worker already keeps these files
            logger,
            errorHandler: error => { console.error('OCR engine:', error); reject(error); }
        }).then(resolve, reject);
    });
}

export function mount(root) {
    root.innerHTML = `
        <div class="panel">
            <label for="ocrFiles" ${L('ફોટા કે PDF પસંદ કરો (અથવા screenshot paste કરો)', 'Choose photos or PDFs (or paste a screenshot)')}></label>
            <input type="file" id="ocrFiles" accept="image/png,image/jpeg,image/webp,image/bmp,image/gif,application/pdf,.pdf" multiple>
            <p class="note" ${L('ફાઇલ ક્યાંય મોકલાતી નથી, આ જ ફોન કે કમ્પ્યુટરમાં વંચાય છે. પહેલી વાર OCR ના ભાગ download થશે (આશરે 7 MB).', 'Files are not sent anywhere; they are read on this device. The first use downloads the OCR parts (about 7 MB).')}></p>
            <p class="warn" id="ocrFileError" role="alert"></p>
        </div>

        <div class="panel preview" id="ocrPreviewPanel" hidden>
            <label for="ocrBoxMode" ${L('કયો ભાગ વાંચવો? જોઈએ તેટલાં box દોરો. Box નહીં દોરો તો આખું પાનું વંચાશે.', 'Which parts should be read? Draw as many boxes as you need. Without a box the whole page is read.')}></label>
            <select id="ocrBoxMode">
                <option value="shared" ${L('બધાં પાનાં પર એકસરખાં box', 'Reusable boxes: the same on every page')}></option>
                <option value="page" ${L('દરેક પાના માટે અલગ box', 'Per-page boxes: different on each page')}></option>
            </select>
            <p class="note" id="ocrBoxHint" role="status"></p>
            <div class="stage" id="ocrStage"><canvas id="ocrPreview" role="img" ${LA('aria-label', 'પસંદ કરેલું પાનું', 'The selected page')}></canvas><div id="ocrBoxes"></div></div>
            <div class="buttons" id="ocrPager">
                <button class="second" id="ocrPrev" ${L('← પાછળ', '← Previous')}></button><span id="ocrPageLabel"></span><button class="second" id="ocrNext" ${L('આગળ →', 'Next →')}></button>
            </div>
            <div class="buttons">
                <button class="second" id="ocrScroll" aria-pressed="false" ${L('દોરવાનું બંધ (page સરકાવો)', 'Stop drawing (scroll the page)')}></button>
                <button class="second" id="ocrCopyBoxes" ${L('એકસરખાં box અહીં લાવો', 'Copy reusable boxes here')}></button>
                <button class="second" id="ocrClearBoxes" ${L('Box કાઢી નાખો', 'Clear boxes')}></button>
            </div>
        </div>

        <div class="panel">
            <div class="fields">
                <div id="ocrPagesField" hidden><label for="ocrPages" ${L('PDF નાં કયાં પાનાં? (ખાલી = બધાં, વધુમાં વધુ 50)', 'Which PDF pages? (empty = all, up to 50)')}></label><input type="text" id="ocrPages" autocomplete="off" placeholder="1-10, 15"></div>
                <div><label for="ocrLang" ${L('લખાણની ભાષા', 'Language of the text')}></label><select id="ocrLang">
                    <option value="guj" ${L('ગુજરાતી', 'Gujarati')}></option><option value="guj+eng" ${L('ગુજરાતી + English', 'Gujarati + English')}></option>
                    <option value="guj+hin" ${L('ગુજરાતી + હિન્દી', 'Gujarati + Hindi')}></option><option value="eng">English</option></select></div>
                <div><label for="ocrLayout" ${L('લખાણની ગોઠવણી', 'Layout of the text')}></label><select id="ocrLayout">
                    <option value="3" ${L('આપોઆપ (આખું પાનું, કૉલમ)', 'Automatic (full page, columns)')}></option><option value="6" ${L('એક જ ફકરો', 'Single block of text')}></option>
                    <option value="7" ${L('એક જ લીટી', 'Single line')}></option><option value="11" ${L('છૂટુંછવાયું (poster, form)', 'Scattered text (posters, forms)')}></option></select></div>
            </div>
            <div class="buttons"><button id="ocrRun" disabled ${L('લખાણ કાઢો', 'Extract text')}></button><button class="second" id="ocrStop" hidden ${L('રોકો', 'Stop')}></button></div>
            <div id="ocrStatusBox" hidden><p id="ocrStatus" role="status"></p><progress id="ocrProgress" max="1" value="0"></progress></div>
        </div>

        <div class="panel" id="ocrResult" hidden>
            <label for="ocrOutput" ${L('મળેલું લખાણ (અહીં જ સુધારી શકાય)', 'Extracted text (you can edit it here)')}></label>
            <textarea class="ocr-output" id="ocrOutput" spellcheck="false"></textarea>
            <div class="buttons"><button id="ocrCopy" ${L('Copy કરો', 'Copy')}></button><button class="second" id="ocrSave" ${L('.txt download કરો', 'Download .txt')}></button></div>
        </div>

        <div class="panel">
            <h2 ${L('વારંવાર થતી ભૂલો સુધારો', 'Common mistakes and corrections')}></h2>
            <p class="note" ${L('Tool એ ખોટો વાંચેલો શબ્દ અને સાચો શબ્દ ઉમેરો. હવે પછીના દરેક scan માં તે આપોઆપ સુધરશે. ઉપરના લખાણમાં ખોટો શબ્દ select કરશો તો અહીં આપોઆપ લખાઈ જશે.', 'Add a word that was read wrongly and the true word. It is then corrected in every later scan. If you select a wrong word in the text above, it is filled in here.')}></p>
            <form id="ocrFixForm">
                <div class="fields">
                    <div><label for="ocrFixWrong" ${L('ખોટો શબ્દ', 'Mistake')}></label><input type="text" id="ocrFixWrong" autocomplete="off" required></div>
                    <div><label for="ocrFixRight" ${L('સાચો શબ્દ', 'Correction')}></label><input type="text" id="ocrFixRight" autocomplete="off" required></div>
                </div>
                <label class="check"><input type="checkbox" id="ocrFixInside"><span ${L('મોટા શબ્દની અંદર આવે ત્યાં પણ સુધારો', 'Also correct it inside longer words')}></span></label>
                <button ${L('સુધારો ઉમેરો', 'Add correction')}></button>
            </form>
            <p class="note" id="ocrFixMessage" role="status"></p>
            <label class="check"><input type="checkbox" id="ocrFixOn" checked><span ${L('આ ભૂલો આપોઆપ સુધારો', 'Correct these mistakes automatically')}></span></label>
            <ul class="list fix-list" id="ocrFixList"></ul>
        </div>`;
    const el = id => $(`#${id}`, root);

    let files = [];
    let job = null; // the running job; replaced or cleared to cancel it
    // Boxes to read: { x, y, width, height } as fractions of the page, in reading order
    let sharedBoxes = [];
    let pageBoxes = {}; // "file index:page number" -> boxes that replace the shared ones there
    let preview = { file: 0, page: 1 , total: 1 };
    let previewTicket = 0; // only the newest preview request may draw
    const pdfTasks = new Map(); // file -> PDF.js loading task

    const showError = (target, error) => say(target, `⚠️ ${error.gu || 'કંઈક ખોટું થયું. ફરી પ્રયત્ન કરો.'}`, `⚠️ ${error.gu ? error.en : 'Something went wrong. Please try again.'}`);

    /* ---------- Choosing files ---------- */
    function stopJob() {
        job?.worker?.terminate();
        job = null;
        el('ocrRun').disabled = files.length === 0;
        el('ocrStop').hidden = true;
    }

    function setFiles(chosen) {
        const tooBig = chosen.find(file => isPdf(file) && file.size > MAX_PDF_MB * 1024 * 1024);
        files = tooBig ? [] : chosen;
        stopJob();
        pdfTasks.forEach(task => task.destroy());
        pdfTasks.clear();
        previewTicket++;
        sharedBoxes = [];
        pageBoxes = {};
        el('ocrBoxMode').value = 'shared';
        el('ocrOutput').value = el('ocrPages').value = '';
        el('ocrPagesField').hidden = !files.some(isPdf);
        el('ocrStatusBox').hidden = el('ocrResult').hidden = el('ocrPreviewPanel').hidden = true;
        say(el('ocrFileError'), '', '');
        if (tooBig) showError(el('ocrFileError'), new UserError(`"${tooBig.name}" ${MAX_PDF_MB} MB થી મોટી છે. પહેલાં તેને નાની PDF માં વહેંચો.`, `"${tooBig.name}" is larger than ${MAX_PDF_MB} MB. Split it into smaller PDFs first.`));
        if (files.length) showPreview(0, 1);
    }
    el('ocrFiles').addEventListener('change', event => setFiles([...event.target.files]));
    document.addEventListener('paste', event => {
        if (root.offsetParent === null) return;
        const images = [...event.clipboardData.files].filter(file => file.type.startsWith('image/'));
        if (images.length === 0) return;
        event.preventDefault();
        el('ocrFiles').value = '';
        setFiles(images);
    });

    async function openImage(file) {
        try {
            return await imageToCanvas(file);
        } catch {
            throw new UserError(`"${file.name}" ફોટા તરીકે ખૂલ્યો નહીં.`, `"${file.name}" could not be opened as an image.`);
        }
    }

    // Opens a PDF once; the preview and the OCR run share it
    async function openPdf(file) {
        await loadScript(`${PDFJS}/pdf.min.js`);
        pdfjsLib.GlobalWorkerOptions.workerSrc = `${PDFJS}/pdf.worker.min.js`;
        const data = await file.arrayBuffer();
        if (!pdfTasks.has(file)) {
            pdfTasks.set(file, pdfjsLib.getDocument({
                data, cMapUrl: `${PDFJS}/cmaps/`, cMapPacked: true, standardFontDataUrl: `${PDFJS}/standard_fonts/`,
                isEvalSupported: false // never run code from a PDF
            }));
        }
        try {
            return await pdfTasks.get(file).promise;
        } catch (error) {
            throw error.name === 'PasswordException'
                ? new UserError(`"${file.name}" પર password છે. પહેલાં password કાઢો.`, `"${file.name}" is password protected. Remove the password and try again.`)
                : new UserError(`"${file.name}" PDF તરીકે ખૂલી નહીં.`, `"${file.name}" could not be opened as a PDF.`);
        }
    }

    /* ---------- Preview ---------- */
    async function showPreview(fileIndex, wantedPage) { // page 'last' means the last page of that file
        const ticket = ++previewTicket;
        const file = files[fileIndex];
        try {
            let picture, total = 1, page = 1;
            if (isPdf(file)) {
                const pdf = await openPdf(file);
                if (ticket !== previewTicket) return;
                total = pdf.numPages;
                page = wantedPage === 'last' ? total : wantedPage;
                if (total > MAX_PDF_PAGES && !el('ocrPages').value) el('ocrPages').value = `1-${MAX_PDF_PAGES}`;
                picture = await pdfPageToCanvas(pdf, page, 1400);
            } else {
                picture = await openImage(file);
            }
            if (ticket !== previewTicket) return;
            const canvas = el('ocrPreview');
            canvas.width = picture.width;
            canvas.height = picture.height;
            canvas.getContext('2d').drawImage(picture, 0, 0);
            preview = { file: fileIndex, page, total };
            const name = files.length > 1 ? `${file.name}: ` : '';
            say(el('ocrPageLabel'), `${name}પાનું ${page} / ${total}`, `${name}Page ${page} of ${total}`);
            el('ocrPrev').disabled = fileIndex === 0 && page === 1;
            el('ocrNext').disabled = fileIndex === files.length - 1 && page === total;
            el('ocrPager').hidden = total === 1 && files.length === 1;
            el('ocrPreviewPanel').hidden = false;
            renderBoxes();
        } catch (error) {
            if (ticket === previewTicket) showError(el('ocrFileError'), error);
        }
    }
    function movePreview(step) {
        const { file, page, total } = preview;
        if (page + step >= 1 && page + step <= total) showPreview(file, page + step);
        else if (files[file + step]) showPreview(file + step, step > 0 ? 1 : 'last');
    }
    el('ocrPrev').addEventListener('click', () => movePreview(-1));
    el('ocrNext').addEventListener('click', () => movePreview(1));

    /* ---------- Boxes ---------- */
    const perPage = () => el('ocrBoxMode').value === 'page';
    const previewKey = () => `${preview.file}:${preview.page}`;
    // The boxes being edited: this page's own boxes, or the shared ones
    const editable = () => perPage() ? pageBoxes[previewKey()] || [] : sharedBoxes;
    function setEditable(boxes) {
        if (!perPage()) sharedBoxes = boxes;
        else if (boxes.length) pageBoxes[previewKey()] = boxes;
        else delete pageBoxes[previewKey()];
        renderBoxes();
    }

    function renderBoxes() {
        const own = editable();
        const reused = perPage() && own.length === 0;
        el('ocrBoxes').innerHTML = (reused ? sharedBoxes : own).map((box, index) => `
            <div class="box${reused ? ' reused' : perPage() ? ' own' : ''}" data-index="${index}" style="left:${box.x * 100}%;top:${box.y * 100}%;width:${box.width * 100}%;height:${box.height * 100}%">
                <span class="box-number">${index + 1}</span>${reused ? '' : `<button type="button" class="box-remove" data-remove="${index}" aria-label="${t(`Box ${index + 1} કાઢો`, `Remove box ${index + 1}`)}">×</button><span class="box-grip"></span>`}
            </div>`).join('');
        el('ocrClearBoxes').disabled = own.length === 0;
        el('ocrCopyBoxes').hidden = !perPage();
        el('ocrCopyBoxes').disabled = sharedBoxes.length === 0;
        if (!perPage()) say(el('ocrBoxHint'), 'પાના પર ઘસીને box દોરો. લખાણ box ના નંબર પ્રમાણે આવશે.', 'Drag on the page to draw a box. Text comes in the order of the box numbers.');
        else if (!reused) say(el('ocrBoxHint'), 'આ પાનાનાં પોતાનાં box વપરાશે.', 'This page uses its own boxes.');
        else if (sharedBoxes.length) say(el('ocrBoxHint'), 'અહીં હજી એકસરખાં box (તૂટક લીટી) વપરાશે. ફક્ત આ પાના માટે બદલવા અહીં દોરો.', 'This page still uses the reusable boxes (dashed). Draw here to replace them on this page only.');
        else say(el('ocrBoxHint'), 'અહીં box નથી, એટલે આખું પાનું વંચાશે. ભાગ પસંદ કરવા દોરો.', 'No boxes here yet, so the whole page is read. Draw to choose parts of this page.');
    }
    el('ocrBoxMode').addEventListener('change', renderBoxes);
    el('ocrClearBoxes').addEventListener('click', () => setEditable([]));
    el('ocrCopyBoxes').addEventListener('click', () => setEditable([...editable(), ...sharedBoxes]));
    el('ocrBoxes').addEventListener('click', event => {
        const remove = event.target.closest('[data-remove]');
        if (remove) setEditable(editable().filter((box, index) => index !== Number(remove.dataset.remove)));
    });

    // On a phone the page picture can fill the screen, so drawing can be switched off to scroll
    let drawing = true;
    el('ocrScroll').addEventListener('click', () => {
        drawing = !drawing;
        el('ocrStage').classList.toggle('scrolling', !drawing);
        if (drawing) say(el('ocrScroll'), 'દોરવાનું બંધ (page સરકાવો)', 'Stop drawing (scroll the page)');
        else say(el('ocrScroll'), 'Box દોરવાનું ચાલુ કરો', 'Start drawing boxes');
    });
    el('ocrScroll').hidden = !navigator.maxTouchPoints;

    // Drag empty space to draw a box, a box to move it, or its corner to resize it
    let drag = null;
    const stage = el('ocrStage');
    function pointer(event) {
        const area = stage.getBoundingClientRect();
        return { x: within((event.clientX - area.left) / area.width, 0, 1), y: within((event.clientY - area.top) / area.height, 0, 1) };
    }
    stage.addEventListener('pointerdown', event => {
        if (!drawing || event.button !== 0 || !event.isPrimary || event.target.closest('.box-remove')) return;
        event.preventDefault();
        stage.setPointerCapture(event.pointerId);
        const target = event.target.closest('.box');
        const boxes = editable();
        const index = target ? Number(target.dataset.index) : boxes.length;
        const action = !target ? 'draw' : event.target.closest('.box-grip') ? 'resize' : 'move';
        drag = { action, boxes, index, start: pointer(event), original: boxes[index] };
    });
    stage.addEventListener('pointermove', event => {
        if (!drag) return;
        const { action, boxes, index, start, original } = drag;
        const end = pointer(event), dx = end.x - start.x, dy = end.y - start.y;
        const box = action === 'move' ? { ...original, x: within(original.x + dx, 0, 1 - original.width), y: within(original.y + dy, 0, 1 - original.height) }
            : action === 'resize' ? { ...original, width: within(original.width + dx, MIN_BOX, 1 - original.x), height: within(original.height + dy, MIN_BOX, 1 - original.y) }
            : { x: Math.min(start.x, end.x), y: Math.min(start.y, end.y), width: Math.abs(dx), height: Math.abs(dy) };
        const changed = [...boxes];
        if (box.width >= MIN_BOX && box.height >= MIN_BOX) changed[index] = box;
        setEditable(changed);
    });
    ['pointerup', 'pointercancel'].forEach(type => stage.addEventListener(type, () => { drag = null; }));

    /* ---------- Reading ---------- */
    // Yields one page at a time so that long PDFs do not fill the memory
    async function* readPages(chosen, pageList) {
        for (const [fileIndex, file] of chosen.entries()) {
            if (!isPdf(file)) {
                yield { gu: file.name, en: file.name, key: `${fileIndex}:1`, canvas: await openImage(file) };
                continue;
            }
            const pdf = await openPdf(file);
            const numbers = parsePageList(pageList || `1-${pdf.numPages}`, pdf.numPages);
            for (const [index, number] of numbers.entries()) {
                yield {
                    gu: `પાનું ${number} (${numbers.length} માંથી ${index + 1})`, en: `page ${number} (${index + 1} of ${numbers.length})`,
                    key: `${fileIndex}:${number}`, canvas: await pdfPageToCanvas(pdf, number)
                };
            }
        }
    }

    async function run() {
        if (files.length === 0) return;
        stopJob();
        const current = job = { worker: null };
        const cancelled = () => job !== current;
        const chosen = files, shared = sharedBoxes, own = perPage() ? { ...pageBoxes } : {};
        const pageList = el('ocrPages').value.trim(), layout = el('ocrLayout').value;
        const show = (gu, en, progress) => {
            if (cancelled()) return;
            say(el('ocrStatus'), gu, en);
            el('ocrProgress').value = progress;
        };

        el('ocrRun').disabled = true;
        el('ocrStop').hidden = false;
        el('ocrStatusBox').hidden = false;
        el('ocrResult').hidden = true;
        el('ocrOutput').value = '';
        show('OCR તૈયાર થાય છે (પહેલી વાર થોડો સમય લાગશે)…', 'Preparing the OCR engine (the first time takes a little longer)…', 0);

        let label = { gu: '', en: '' }, pageCount = 0, readCount = 0, confidence = 0, fixCount = 0;
        try {
            await loadScript(`${TESSERACT}/tesseract.min.js`);
            if (cancelled()) return;
            let worker;
            try {
                worker = await startWorker(el('ocrLang').value.split('+'), event => {
                    const percent = Math.round(event.progress * 100);
                    if (event.status === 'recognizing text') show(`${label.gu} વંચાય છે (${percent}%)`, `Reading ${label.en} (${percent}%)`, event.progress);
                });
            } catch {
                throw new UserError('OCR શરૂ ન થયું. Internet તપાસીને ફરી પ્રયત્ન કરો.', 'The OCR engine could not start. Check your internet connection and try again.');
            }
            if (cancelled()) { worker.terminate(); return; }
            current.worker = worker;
            await worker.setParameters({ tessedit_pageseg_mode: layout });

            // Automatic layout can overlook a small box with only a line or two, so read that again as one block
            const readText = async canvas => {
                let { data } = await worker.recognize(canvas);
                if (!data.text.trim() && layout === '3' && !cancelled()) {
                    await worker.setParameters({ tessedit_pageseg_mode: '6' });
                    ({ data } = await worker.recognize(canvas));
                    await worker.setParameters({ tessedit_pageseg_mode: layout });
                }
                return data;
            };

            for await (const page of readPages(chosen, pageList)) {
                if (cancelled()) return;
                const boxes = own[page.key] || shared;
                const areas = boxes.length ? boxes : [null];
                for (const [index, box] of areas.entries()) {
                    label = areas.length > 1 ? { gu: `${page.gu}, box ${index + 1}/${areas.length}`, en: `${page.en}, box ${index + 1} of ${areas.length}` } : page;
                    show(`${label.gu} વંચાય છે`, `Reading ${label.en}`, 0);
                    const canvas = cleanForOcr(box ? cropCanvas(page.canvas, box) : page.canvas);
                    const data = await readText(canvas);
                    if (cancelled()) return;
                    canvas.width = canvas.height = 0; // release the pixels straight away
                    readCount++;
                    confidence += data.confidence;
                    const { text, count } = applyFixes(data.text.normalize('NFC').trim(), el('ocrFixOn').checked ? fixes : []);
                    fixCount += count;
                    if (text) el('ocrOutput').value += (el('ocrOutput').value ? '\n\n' : '') + text;
                    el('ocrResult').hidden = false;
                }
                page.canvas.width = page.canvas.height = 0;
                pageCount++;
            }
            if (el('ocrOutput').value.trim()) {
                const sure = Math.round(confidence / readCount);
                show(`પૂરું થયું: ${pageCount} પાનાં વંચાયાં, અંદાજિત ચોકસાઈ ${sure}%${fixCount ? `, ${fixCount} ભૂલ આપોઆપ સુધરી` : ''}.`,
                    `Done: ${pageCount} page(s) read, average confidence ${sure}%${fixCount ? `, ${fixCount} common mistake(s) corrected` : ''}.`, 1);
            } else {
                show('લખાણ મળ્યું નહીં. વધુ સ્પષ્ટ ફોટો કે બીજી ગોઠવણી અજમાવો.', 'No text was found. Try a sharper image or another layout.', 1);
            }
        } catch (error) {
            console.error(error);
            if (!cancelled()) { showError(el('ocrStatus'), error); el('ocrProgress').value = 0; }
        } finally {
            if (!cancelled()) stopJob();
        }
    }
    el('ocrRun').addEventListener('click', run);
    el('ocrStop').addEventListener('click', () => {
        stopJob();
        say(el('ocrStatus'), 'રોકી દીધું. વંચાયેલાં પાનાં નીચે રાખ્યાં છે.', 'Stopped. Any pages already read are kept below.');
    });

    el('ocrCopy').addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(el('ocrOutput').value);
        } catch {
            el('ocrOutput').select();
            document.execCommand('copy');
        }
        say(el('ocrCopy'), 'Copy થયું ✓', 'Copied ✓');
        setTimeout(() => say(el('ocrCopy'), 'Copy કરો', 'Copy'), 1500);
    });
    el('ocrSave').addEventListener('click', () => download(el('ocrOutput').value, `${safeFileName((files[0]?.name || 'ocr').replace(/\.[^.]+$/, ''))}.txt`));

    /* ---------- Corrections: { wrong, right, inside } pairs kept in this browser ---------- */
    const saved = store.get('ocrCorrections', null);
    let fixes = Array.isArray(saved) ? saved.filter(fix => fix && typeof fix.wrong === 'string' && fix.wrong && typeof fix.right === 'string') : STARTER_FIXES;

    function renderFixes() {
        el('ocrFixList').innerHTML = fixes.map((fix, index) => `
            <li><span>${escapeHtml(fix.wrong)} → <strong>${escapeHtml(fix.right)}</strong>${fix.inside ? ` <span class="note">${t('(શબ્દની અંદર પણ)', '(also inside words)')}</span>` : ''}</span>
            <button type="button" class="second" data-fix="${index}" aria-label="${t('કાઢો', 'Remove')} ${escapeHtml(fix.wrong)}">${t('કાઢો', 'Remove')}</button></li>`).join('');
    }
    el('ocrFixList').addEventListener('click', event => {
        const button = event.target.closest('[data-fix]');
        if (!button) return;
        fixes = fixes.filter((fix, index) => index !== Number(button.dataset.fix));
        store.set('ocrCorrections', fixes);
        renderFixes();
    });
    el('ocrFixForm').addEventListener('submit', event => {
        event.preventDefault();
        const wrong = el('ocrFixWrong').value.normalize('NFC').trim(), right = el('ocrFixRight').value.normalize('NFC').trim();
        if (!wrong || !right || wrong === right) return say(el('ocrFixMessage'), '⚠️ ખોટો શબ્દ અને તેનાથી જુદો સાચો શબ્દ લખો.', '⚠️ Write the mistake and a different correction.');
        const fix = { wrong, right, inside: el('ocrFixInside').checked };
        fixes = [fix, ...fixes.filter(other => other.wrong !== wrong)];
        const kept = store.set('ocrCorrections', fixes);
        renderFixes();
        const fixed = applyFixes(el('ocrOutput').value, [fix]);
        if (fixed.count) el('ocrOutput').value = fixed.text;
        say(el('ocrFixMessage'), `ઉમેરાયું: ${wrong} → ${right}. ઉપરના લખાણમાં ${fixed.count} જગ્યાએ સુધાર્યું.${kept ? '' : ' ⚠️ આ browser માં યાદી સાચવી શકાઈ નહીં.'}`,
            `Added ${wrong} → ${right}. ${fixed.count} corrected in the text above.${kept ? '' : ' ⚠️ This browser did not allow saving the list.'}`);
        event.target.reset();
        el('ocrFixWrong').focus();
    });
    el('ocrOutput').addEventListener('select', event => {
        const { value, selectionStart, selectionEnd } = event.target;
        const selected = value.slice(selectionStart, selectionEnd).trim();
        if (selected && selected.length <= 60 && !selected.includes('\n')) el('ocrFixWrong').value = selected;
    });

    onLang(() => { renderFixes(); renderBoxes(); });
    renderFixes();
}
