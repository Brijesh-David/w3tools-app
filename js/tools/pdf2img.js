import { $, L, download, safeFileName, makeZip } from '../core.js';
import { toJpeg, setJpegDpi } from '../photo.js';
import { view, drawPage, parsePageList, onRun, clearStatus, baseName } from '../pdf.js';

export function mount(root) {
    root.innerHTML = `
        <div class="panel"><label for="pagesFile" ${L('PDF પસંદ કરો', 'Choose a PDF')}></label><input type="file" id="pagesFile" accept="application/pdf,.pdf"></div>
        <div class="panel">
            <div class="fields">
                <div><label for="pagesList" ${L('કયાં પાનાં? (ખાલી = બધાં, 100 સુધી)', 'Which pages? (empty = all, up to 100)')}></label><input type="text" id="pagesList" autocomplete="off" placeholder="1-3, 7"></div>
                <div><label for="pagesDpi" ${L('ફોટાની quality', 'Photo quality')}></label><select id="pagesDpi"><option value="100" ${L('નાની (100 DPI)', 'Small (100 DPI)')}></option><option value="150" selected ${L('સામાન્ય (150 DPI)', 'Normal (150 DPI)')}></option><option value="300" ${L('Print માટે (300 DPI)', 'For printing (300 DPI)')}></option></select></div>
            </div>
            <div class="buttons"><button id="pagesRun" disabled ${L('ફોટા બનાવો', 'Make the photos')}></button></div>
            <p class="note" id="pagesStatus" role="status"></p>
        </div>`;
    const input = $('#pagesFile', root), run = $('#pagesRun', root), status = $('#pagesStatus', root);
    input.addEventListener('change', () => { run.disabled = !input.files[0]; clearStatus(status); });
    onRun(run, status, async show => {
        const file = input.files[0], dpi = Number($('#pagesDpi', root).value), title = safeFileName(baseName(file));
        const { task, pdf } = await view(file);
        try {
            const numbers = parsePageList($('#pagesList', root).value.trim() || `1-${pdf.numPages}`, pdf.numPages, 100), photos = [];
            for (const [index, number] of numbers.entries()) {
                show(`${numbers.length} માંથી ${index + 1} પાનું…`, `Page ${index + 1} of ${numbers.length}…`);
                const { canvas } = await drawPage(pdf, number, dpi);
                const blob = await setJpegDpi(await toJpeg(canvas, 0.9), dpi);
                canvas.width = canvas.height = 0;
                photos.push({ name: `${title}-${number}.jpg`, blob });
            }
            if (photos.length === 1) download(photos[0].blob, photos[0].name);
            else download(makeZip(await Promise.all(photos.map(async ({ name, blob }) => ({ name, data: new Uint8Array(await blob.arrayBuffer()) })))), `${title}.zip`);
            show(photos.length === 1 ? 'ફોટો download થયો.' : `Download થયું: ZIP માં ${photos.length} ફોટા.`, photos.length === 1 ? 'The photo is downloaded.' : `Downloaded: ${photos.length} photos in a ZIP.`);
        } finally {
            task.destroy();
        }
    });
}
