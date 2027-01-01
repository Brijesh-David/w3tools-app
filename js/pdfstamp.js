// Putting words and pictures on the pages of a PDF, and the form shared by the tools that change a whole PDF
import { $, L, LA, say, download, safeFileName, UserError } from './core.js';
import { boxOn } from './pdfedit.js';
import { newPdf, editPdf, toBlob, view, drawPage, onRun, showProblem, clearStatus, kb, baseName } from './pdf.js';

export const EM = 100; // letters are drawn 100 pixels high, about 600 dots per inch at 12 points

// pdf-lib cannot join Gujarati letters, so the browser writes them on a see-through canvas
export function drawWords(words, { colour = '#1a2140', bold = false, centre = false } = {}) {
    const lines = words.split('\n'), font = `${bold ? 700 : 400} ${EM}px "Hind Vadodara", "Noto Sans Gujarati", "Nirmala UI", sans-serif`, edge = EM * 0.1;
    const canvas = document.createElement('canvas'), context = canvas.getContext('2d');
    context.font = font;
    const width = Math.max(EM * 0.3, ...lines.map(line => context.measureText(line).width)) + 2 * edge;
    // Very long words would not fit in a canvas on a phone
    const scale = Math.min(1, 4000 / width, 4000 / (lines.length * EM * 1.5));
    canvas.width = Math.ceil(width * scale);
    canvas.height = Math.ceil(lines.length * EM * 1.5 * scale);
    context.scale(scale, scale);
    context.font = font;
    context.fillStyle = colour;
    context.textAlign = centre ? 'center' : 'left';
    lines.forEach((line, index) => context.fillText(line, centre ? width / 2 : edge, EM * (index * 1.5 + 1.08)));
    return { canvas, em: EM * scale };
}

export async function embedCanvas(pdf, canvas) {
    const blob = await new Promise((resolve, reject) => canvas.toBlob(result => result ? resolve(result) : reject(new Error('PNG failed')), 'image/png'));
    return pdf.embedPng(await blob.arrayBuffer());
}

/* ---------- Places on a page ---------- */
// A page can be turned and cropped. These work with the page as a person sees it: points from its top left corner.
const turnOf = page => ((page.getRotation().angle % 360) + 360) % 360;
// Some files have a crop box that is larger than the paper; only the part on the paper is shown
export function seenBox(page) {
    const crop = page.getCropBox(), paper = page.getMediaBox();
    const x = Math.max(crop.x, paper.x), y = Math.max(crop.y, paper.y), width = Math.min(crop.x + crop.width, paper.x + paper.width) - x, height = Math.min(crop.y + crop.height, paper.y + paper.height) - y;
    return width > 0 && height > 0 ? { x, y, width, height } : paper;
}
export function seenSize(page) {
    const { width, height } = seenBox(page);
    return turnOf(page) % 180 ? { width: height, height: width } : { width, height };
}
// A point measured from the lower left corner of the page as it is seen, in the page's own points
export function ownPoint(page, across, up) {
    const box = seenBox(page), turn = turnOf(page), [x, y] = { 0: [across, up], 90: [box.width - up, across], 180: [box.width - across, box.height - up], 270: [up, box.height - across] }[turn];
    return { x: box.x + x, y: box.y + y, turn };
}
export function stamp(page, image, { x, y, width, height, angle = 0, opacity = 1 }) {
    const seen = seenSize(page), radians = angle * Math.PI / 180;
    // The lower left corner of the picture after turning it around its middle, measured upwards
    const across = x + width / 2 - Math.cos(radians) * width / 2 + Math.sin(radians) * height / 2;
    const up = seen.height - y - height / 2 - Math.sin(radians) * width / 2 - Math.cos(radians) * height / 2;
    const place = ownPoint(page, across, up);
    page.drawImage(image, { x: place.x, y: place.y, width, height, rotate: PDFLib.degrees(place.turn + angle), opacity });
}

// A box given in parts of the page (0 to 1, from the top left) as a rectangle in the page's own points
export function ownBox(page, { x, y, w, h }) {
    const box = seenBox(page), { width, height } = seenSize(page), turn = turnOf(page);
    const corners = [[x * width, height - y * height], [(x + w) * width, height - (y + h) * height]].map(([across, up]) => ({ 0: [across, up], 90: [box.width - up, across], 180: [box.width - across, box.height - up], 270: [up, box.height - across] }[turn]));
    const [left, right] = corners.map(corner => corner[0]).sort((a, b) => a - b), [bottom, top] = corners.map(corner => corner[1]).sort((a, b) => a - b);
    return { x: box.x + left, y: box.y + bottom, width: right - left, height: top - bottom };
}

/* ---------- One file in, options, a preview and one file out ---------- */
// build(source, sample) returns the finished PDFDocument; with sample it only needs the first changed page
export function makePdfForm(root, { id, options, run, ending, build, ready = () => true }) {
    root.innerHTML = `
        <div class="panel">
            <label for="${id}File" ${L('PDF પસંદ કરો', 'Choose a PDF')}></label>
            <input type="file" id="${id}File" accept="application/pdf,.pdf">
            <p class="note" id="${id}Info" role="status"></p>
        </div>
        <div class="panel" id="${id}Work" hidden>
            ${options}
            <div class="preview"><canvas class="sheet" id="${id}View" role="img" ${LA('aria-label', 'પહેલા પાનાનો નમૂનો', 'Preview of the first page')}></canvas></div>
            <div class="buttons"><button id="${id}Run" ${L(...run)}></button></div>
            <p class="note" id="${id}Status" role="status"></p>
        </div>`;
    const el = name => $(`#${id}${name}`, root);
    let file = null, source = null, timer = null, turn = 0;

    async function preview() {
        const mine = ++turn;
        try {
            if (!ready()) return;
            const sample = await build(source, true);
            const { task, pdf } = await view(await toBlob(sample));
            try {
                const { canvas } = await drawPage(pdf, 1, 110, 1400);
                if (mine !== turn) return;
                el('View').width = canvas.width;
                el('View').height = canvas.height;
                el('View').getContext('2d').drawImage(canvas, 0, 0);
                clearStatus(el('Status'));
            } finally {
                task.destroy();
            }
        } catch (error) {
            if (mine !== turn) return;
            console.error(error);
            showProblem(el('Status'), error);
        }
    }
    const refresh = () => { clearTimeout(timer); if (source) timer = setTimeout(preview, 250); };
    el('File').addEventListener('change', async event => {
        const chosen = event.target.files[0];
        el('Work').hidden = true;
        source = null;
        clearStatus(el('Info'));
        if (!chosen) return;
        say(el('Info'), 'PDF ખૂલે છે…', 'Opening the PDF…');
        try {
            const opened = await editPdf(chosen);
            if (chosen !== event.target.files[0]) return;
            [file, source] = [chosen, opened];
            say(el('Info'), `${source.getPageCount()} પાનાં, ${kb(file.size)}`, `${source.getPageCount()} page(s), ${kb(file.size)}`);
            el('Work').hidden = false;
            refresh();
        } catch (error) {
            if (chosen === event.target.files[0]) showProblem(el('Info'), error);
        }
    });
    el('Work').addEventListener('input', refresh);
    addEventListener('markchange', refresh);
    onRun(el('Run'), el('Status'), async show => {
        clearTimeout(timer);
        turn++;
        const from = file, result = await build(await editPdf(from), false, show), blob = await toBlob(result);
        download(blob, `${safeFileName(baseName(from))}-${ending}.pdf`);
        show(`Download થયું: ${result.getPageCount()} પાનાં, ${kb(blob.size)}.`, `Downloaded: ${result.getPageCount()} page(s), ${kb(blob.size)}.`);
    });
    return { refresh, get file() { return file; } };
}

// A new PDF with one page of another, for previews
export async function onePage(source, index) {
    const pdf = await newPdf();
    pdf.addPage((await pdf.copyPages(source, [index]))[0]);
    return pdf;
}

// Writes the things placed in the page editor into the PDF
export async function addPlaced(editor, items, ending, show) {
    if (items.length === 0) throw new UserError('પાના પર હજી કંઈ મૂક્યું નથી.', 'Nothing has been put on the pages yet.');
    const from = editor.file, placed = items.map(item => ({ ...item })), pdf = await editPdf(from), images = new Map();
    for (const { canvas } of placed) if (!images.has(canvas)) images.set(canvas, await embedCanvas(pdf, canvas));
    pdf.getPages().forEach((page, index) => {
        for (const item of placed) if (item.page === null || item.page === index + 1) stamp(page, images.get(item.canvas), boxOn(item, seenSize(page)));
    });
    const blob = await toBlob(pdf);
    download(blob, `${safeFileName(baseName(from))}-${ending}.pdf`);
    show(`Download થયું: ${pdf.getPageCount()} પાનાં, ${kb(blob.size)}.`, `Downloaded: ${pdf.getPageCount()} page(s), ${kb(blob.size)}.`);
}
