import { $, L, t, download, safeFileName, UserError } from '../core.js';
import { toJpeg } from '../photo.js';
import { newPdf, toBlob, view, drawPage, onRun, clearStatus, kb, baseName } from '../pdf.js';
import { makePageEditor } from '../pdfedit.js';

export function mount(root) {
    root.innerHTML = `<div id="hideEditor"></div>
        <div class="panel" id="hideEnd" hidden>
            <p class="note" ${L('ઢાંકેલી વિગત નવી ફાઇલમાં રહેતી જ નથી, એટલે કોઈ તેને પાછી કાઢી શકશે નહીં. તે માટે બધાં પાનાં ફોટા જેવાં બને છે, તેથી તેમાંનું લખાણ copy નહીં થાય.', 'The hidden details are not in the new file at all, so nobody can bring them back. For this every page becomes a picture, and its text can no longer be copied.')}></p>
            <button id="hideRun" ${L('કાયમ માટે ઢાંકો અને download કરો', 'Hide for good and download')}></button><p class="note" id="hideStatus" role="status"></p>
            <p class="note" ${L('મોકલતાં પહેલાં નવી ફાઇલ ખોલીને બધાં પાનાં જોઈ લો. મૂળ ફાઇલમાં વિગત હજી છે.', 'Open the new file and look at every page before you send it. The original file still has the details.')}></p></div>`;
    const el = name => $(`#hide${name}`, root);
    const editor = makePageEditor(el('Editor'), {
        id: 'hide', changes: false, onOpen() { el('End').hidden = false; clearStatus(el('Status')); },
        tools: `<div class="buttons edit-tools"><button type="button" id="hideAdd" ${L('ઢાંકવાનું ચોકઠું મૂકો', 'Add a box to hide something')}></button></div>`
    });
    el('Add').addEventListener('click', () => editor.add({ w: 0.28, h: 0.03, label: () => t('ઢાંકવાનું ચોકઠું', 'Box that hides') }));
    onRun(el('Run'), el('Status'), async show => {
        const boxes = editor.items.map(item => ({ ...item })), from = editor.file;
        if (boxes.length === 0) throw new UserError('પહેલાં ઢાંકવાની જગ્યાએ ચોકઠું મૂકો.', 'First put a box over what you want to hide.');
        const { task, pdf } = await view(from);
        try {
            const result = await newPdf(); // a fresh file: no old text, notes, names or earlier versions come along
            for (let number = 1; number <= pdf.numPages; number++) {
                show(`${pdf.numPages} માંથી ${number} પાનું બને છે…`, `Making page ${number} of ${pdf.numPages}…`);
                const { canvas, width, height } = await drawPage(pdf, number, 200), context = canvas.getContext('2d');
                context.fillStyle = '#000';
                for (const box of boxes) if (box.page === null || box.page === number) {
                    const left = Math.floor(box.x * canvas.width) - 1, top = Math.floor(box.y * canvas.height) - 1;
                    context.fillRect(left, top, Math.ceil((box.x + box.w) * canvas.width) + 1 - left, Math.ceil((box.y + box.h) * canvas.height) + 1 - top);
                }
                result.addPage([width, height]).drawImage(await result.embedJpg(await (await toJpeg(canvas, 0.85)).arrayBuffer()), { x: 0, y: 0, width, height });
            }
            const blob = await toBlob(result);
            download(blob, `${safeFileName(baseName(from))}-hidden.pdf`);
            show(`Download થયું: ${pdf.numPages} પાનાં, ${kb(blob.size)}.`, `Downloaded: ${pdf.numPages} page(s), ${kb(blob.size)}.`);
        } finally {
            task.destroy();
        }
    });
}
