import { $, L, t, download, safeFileName, UserError } from '../core.js';
import { newPdf, editPdf, toBlob, onRun, clearStatus, kb, baseName } from '../pdf.js';
import { makePageEditor } from '../pdfedit.js';
import { ownBox } from '../pdfstamp.js';

export function mount(root) {
    root.innerHTML = `<div id="cropEditor"></div>
        <div class="panel" id="cropEnd" hidden>
            <button id="cropRun" ${L('કાપીને નવી PDF બનાવો', 'Crop and make a new PDF')}></button><p class="note" id="cropStatus" role="status"></p>
            <p class="note" ${L('દરેક ચોકઠાનું એક નવું પાનું બને છે. જે પાના પર ચોકઠું નથી તે નવી PDF માં નહીં આવે.', 'Every box becomes one new page. Pages without a box are left out of the new PDF.')}></p>
            <p class="note" ${L('બહારનો ભાગ દેખાતો નથી, પણ ફાઇલમાં છુપાયેલો રહે છે. ખાનગી વિગત કાઢવા "PDF માં ઢાંકો કે ભૂંસો" વાપરો.', 'The part outside is out of sight but still inside the file. To remove private details use "Hide or erase in a PDF".')}></p></div>`;
    const el = name => $(`#crop${name}`, root);
    const label = () => t('રાખવાનો ભાગ', 'Part to keep');
    const editor = makePageEditor(el('Editor'), {
        id: 'crop', frame: true,
        onOpen() {
            el('End').hidden = false;
            clearStatus(el('Status'));
            const item = { w: 0.84, h: 0.84, label };
            editor.add(item, true, true);
            editor.moveTo(item, 0.08, 0.08);
        },
        tools: `<div class="buttons edit-tools"><button type="button" data-everywhere="yes" ${L('બધાં પાનાં માટે ચોકઠું', 'Box for every page')}></button><button type="button" class="second" data-everywhere="" ${L('ફક્ત આ પાના માટે ચોકઠું', 'Box for this page only')}></button></div>`
    });
    root.addEventListener('click', event => {
        const button = event.target.closest('[data-everywhere]');
        if (button) editor.add({ w: 0.5, h: 0.3, label }, true, Boolean(button.dataset.everywhere));
    });
    onRun(el('Run'), el('Status'), async show => {
        const boxes = editor.items.map(item => ({ ...item })), from = editor.file;
        if (boxes.length === 0) throw new UserError('પહેલાં રાખવાના ભાગ પર ચોકઠું મૂકો.', 'First put a box over the part to keep.');
        const source = await editPdf(from), result = await newPdf(), { PDFName, PDFPage } = PDFLib;
        const parts = source.getPages().flatMap((page, index) => boxes.filter(box => box.page === null || box.page === index + 1).map(box => ({ index, box })));
        const indexes = [...new Set(parts.map(part => part.index))], copies = new Map((await result.copyPages(source, indexes)).map((page, place) => [indexes[place], page]));
        const used = new Set();
        for (const { index, box } of parts) {
            let page = copies.get(index);
            const area = ownBox(source.getPage(index), box);
            // A second part of the same page shares its letters and pictures, so the file does not grow
            if (used.has(index)) {
                const node = page.node.clone(result.context);
                page = PDFPage.of(node, result.context.register(node), result);
            }
            used.add(index);
            page.setMediaBox(area.x, area.y, area.width, area.height);
            page.setCropBox(area.x, area.y, area.width, area.height);
            ['BleedBox', 'TrimBox', 'ArtBox', 'W3toolsMark'].forEach(name => page.node.delete(PDFName.of(name)));
            result.addPage(page);
        }
        const blob = await toBlob(result);
        download(blob, `${safeFileName(baseName(from))}-cropped.pdf`);
        show(`Download થયું: ${result.getPageCount()} પાનાં, ${kb(blob.size)}.`, `Downloaded: ${result.getPageCount()} page(s), ${kb(blob.size)}.`);
    });
}
