// Shared by the PDF tools and the OCR tool. PDF.js draws pages, pdf-lib writes new files.
import { loadScript, latinDigits, say, UserError } from './core.js';
import { makeCanvas } from './photo.js';
import { markPages } from './mark.js';

const PDFJS = '/vendor/pdfjs';
export const isPdf = file => file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
export const kb = size => size < 1024 * 1024 ? `${Math.max(1, Math.round(size / 1024))} KB` : `${(size / 1024 / 1024).toFixed(1)} MB`;
export const baseName = file => file.name.replace(/\.[^.]+$/, '');

// "1-3, 7" -> [1, 2, 3, 7]; Gujarati digits work too
export function parsePageList(list, total, limit = Infinity) {
    const pages = new Set();
    for (const part of latinDigits(list).replace(/[–—]/g, '-').split(',').map(item => item.trim()).filter(Boolean)) {
        const match = part.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
        if (!match) throw new UserError(`"${part}" પાના નંબર નથી. આ રીતે લખો: 1-10, 15`, `"${part}" is not a page number. Write pages like 1-10, 15.`);
        const first = Math.max(1, Number(match[1])), last = Math.min(total, Number(match[2] || match[1]));
        for (let number = first; number <= last; number++) pages.add(number);
    }
    if (pages.size === 0) throw new UserError(`1 થી ${total} વચ્ચેનાં પાનાં લખો.`, `Choose pages between 1 and ${total}.`);
    if (pages.size > limit) throw new UserError(`${pages.size} પાનાં પસંદ થયાં છે. એક વખતમાં ${limit} પાનાં સુધી લો.`, `${pages.size} pages are selected. Please take up to ${limit} pages at a time.`);
    return [...pages].sort((a, b) => a - b);
}

/* ---------- Looking at a PDF ---------- */
// Returns a PDF.js loading task: use task.promise, and task.destroy() when finished
export async function startViewing(file) {
    await loadScript(`${PDFJS}/pdf.min.js`);
    pdfjsLib.GlobalWorkerOptions.workerSrc = `${PDFJS}/pdf.worker.min.js`;
    return pdfjsLib.getDocument({
        data: await file.arrayBuffer(), cMapUrl: `${PDFJS}/cmaps/`, cMapPacked: true, standardFontDataUrl: `${PDFJS}/standard_fonts/`,
        isEvalSupported: false // never run code from a PDF
    });
}
export const viewingError = (error, file) => error.name === 'PasswordException'
    ? new UserError(`"${file.name}" પર password છે. પહેલાં password કાઢો.`, `"${file.name}" is password protected. Remove the password and try again.`)
    : new UserError(`"${file.name}" PDF તરીકે ખૂલી નહીં.`, `"${file.name}" could not be opened as a PDF.`);
export async function view(file) {
    const task = await startViewing(file);
    try {
        return { task, pdf: await task.promise };
    } catch (error) {
        throw viewingError(error, file);
    }
}

// Draws a page at a number of dots per inch, or smaller so that it stays within the longest side
export async function drawPage(pdf, number, dpi, longest = 5000) {
    const page = await pdf.getPage(number), base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: Math.min(dpi / 72, longest / Math.max(base.width, base.height)) });
    const { canvas, context } = makeCanvas(viewport.width, viewport.height);
    await page.render({ canvasContext: context, viewport }).promise;
    page.cleanup();
    return { canvas, width: base.width, height: base.height };
}

// A picture to put on a page or card: a photo, or the first page of a PDF
export async function openPicture(file) {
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

/* ---------- Writing a PDF ---------- */
export async function newPdf() {
    await loadScript('/vendor/pdf-lib/pdf-lib.min.js');
    return PDFLib.PDFDocument.create();
}
export async function editPdf(file) {
    await loadScript('/vendor/pdf-lib/pdf-lib.min.js');
    let pdf;
    try {
        pdf = await PDFLib.PDFDocument.load(await file.arrayBuffer(), { updateMetadata: false });
        pdf.getPageCount();
    } catch (error) {
        console.error(error);
        throw /encrypt/i.test(error.message)
            ? new UserError(`"${file.name}" password થી સુરક્ષિત છે, એટલે તેમાં ફેરફાર થઈ શકતો નથી.`, `"${file.name}" is protected with a password, so it cannot be changed.`)
            : new UserError(`"${file.name}" PDF તરીકે ખૂલી નહીં.`, `"${file.name}" could not be opened as a PDF.`);
    }
    return pdf;
}
export async function toBlob(pdf) {
    await markPages(pdf);
    return new Blob([await pdf.save()], { type: 'application/pdf' });
}

/* ---------- Running a slow job from a button ---------- */
export function onRun(button, status, job) {
    button.addEventListener('click', async () => {
        button.disabled = true;
        status.classList.remove('warn');
        say(status, 'તૈયાર થાય છે…', 'Working…');
        try {
            await job((gu, en) => say(status, gu, en));
        } catch (error) {
            console.error(error);
            showProblem(status, error);
        } finally {
            button.disabled = false;
        }
    });
}
export function showProblem(status, error) {
    status.classList.add('warn');
    say(status, error.gu || 'કંઈક ખોટું થયું. ફરી પ્રયત્ન કરો.', error.gu ? error.en : 'Something went wrong. Please try again.');
}
export function clearStatus(status) {
    status.classList.remove('warn');
    say(status, '', '');
}
