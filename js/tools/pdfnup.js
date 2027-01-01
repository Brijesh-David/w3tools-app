import { $, L } from '../core.js';
import { toJpeg } from '../photo.js';
import { newPdf, parsePageList, view, drawPage } from '../pdf.js';
import { makePdfForm, seenSize, seenBox } from '../pdfstamp.js';

const SHORT = 595.28, LONG = 841.89, EDGE = 17, GAP = 11; // points

// Filled-in form boxes, stamps and notes lie above the page itself and would be lost when a page is made smaller
const hasNotes = page => {
    const notes = page.node.Annots();
    for (let index = 0; index < (notes?.size() || 0); index++) {
        const kind = notes.lookup(index)?.get?.(PDFLib.PDFName.of('Subtype'))?.toString();
        if (kind && kind !== '/Link' && kind !== '/Popup') return true;
    }
    return false;
};

export function mount(root) {
    const el = name => $(`#nup${name}`, root);
    const form = makePdfForm(root, {
        id: 'nup', ending: 'sheets', run: ['બનાવો અને download કરો', 'Make and download'],
        options: `
            <div class="fields">
                <div><label for="nupCount" ${L('એક A4 કાગળ પર કેટલાં પાનાં?', 'How many pages on one A4 sheet?')}></label><select id="nupCount"><option value="2">2</option><option value="4">4</option></select></div>
                <div><label for="nupPages" ${L('કયાં પાનાં? (ખાલી = બધાં, અથવા 1-8)', 'Which pages? (empty = all, or 1-8)')}></label><input type="text" id="nupPages" autocomplete="off"></div>
            </div>
            <label class="check"><input type="checkbox" id="nupLines" checked><span ${L('દરેક પાના ફરતે પાતળી લીટી', 'A thin line around every page')}></span></label>`,
        async build(source, sample, show = () => {}) {
            const count = Number(el('Count').value), total = source.getPageCount(), wanted = el('Pages').value.trim() ? parsePageList(el('Pages').value, total) : Array.from({ length: total }, (_, index) => index + 1);
            const pages = sample ? wanted.slice(0, count) : wanted, first = seenSize(source.getPage(pages[0] - 1)), tall = first.height >= first.width;
            // Two tall pages stand side by side on a wide sheet; two wide pages lie one above the other
            const [columns, rows] = count === 4 ? [2, 2] : tall ? [2, 1] : [1, 2];
            const [sheetWidth, sheetHeight] = (count === 4) === tall ? [SHORT, LONG] : [LONG, SHORT];
            const cellWidth = (sheetWidth - 2 * EDGE - (columns - 1) * GAP) / columns, cellHeight = (sheetHeight - 2 * EDGE - (rows - 1) * GAP) / rows;
            const pdf = await newPdf();
            let sheet, viewer = null;
            try {
                for (const [index, number] of pages.entries()) {
                    if (index % 20 === 0) show(`${pages.length} માંથી ${index + 1} પાનું ગોઠવાય છે…`, `Placing page ${index + 1} of ${pages.length}…`);
                    const place = index % count, page = source.getPage(number - 1), seen = seenSize(page), box = seenBox(page), turn = ((page.getRotation().angle % 360) + 360) % 360;
                    if (place === 0) sheet = pdf.addPage([sheetWidth, sheetHeight]);
                    const scale = Math.min(cellWidth / seen.width, cellHeight / seen.height), width = seen.width * scale, height = seen.height * scale;
                    const x = EDGE + (place % columns) * (cellWidth + GAP) + (cellWidth - width) / 2, y = sheetHeight - EDGE - Math.floor(place / columns) * (cellHeight + GAP) - (cellHeight + height) / 2;
                    if (hasNotes(page)) {
                        viewer ??= await view(form.file);
                        const { canvas } = await drawPage(viewer.pdf, number, 220);
                        sheet.drawImage(await pdf.embedJpg(await (await toJpeg(canvas, 0.88)).arrayBuffer()), { x, y, width, height });
                    } else if (page.node.Contents()) { // an empty page has nothing to draw
                        const small = await pdf.embedPage(page, { left: box.x, bottom: box.y, right: box.x + box.width, top: box.y + box.height });
                        const [left, bottom] = { 0: [x, y], 90: [x, y + height], 180: [x + width, y + height], 270: [x + width, y] }[turn];
                        sheet.drawPage(small, { x: left, y: bottom, width: box.width * scale, height: box.height * scale, rotate: PDFLib.degrees(-turn) });
                    }
                    if (el('Lines').checked) sheet.drawRectangle({ x, y, width, height, borderColor: PDFLib.rgb(0.6, 0.6, 0.6), borderWidth: 0.5 });
                }
                await pdf.flush();
            } finally {
                viewer?.task.destroy();
            }
            return pdf;
        }
    });
}
