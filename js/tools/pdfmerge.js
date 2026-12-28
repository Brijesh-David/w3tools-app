import { $, L, download } from '../core.js';
import { newPdf, editPdf, toBlob, onRun, clearStatus, kb } from '../pdf.js';
import { makeFileList } from '../filelist.js';

export function mount(root) {
    root.innerHTML = `
        <div class="panel" id="mergeFiles"></div>
        <div class="panel"><button id="mergeRun" disabled ${L('PDF જોડો', 'Join the PDFs')}></button><p class="note" id="mergeStatus" role="status"></p></div>`;
    const run = $('#mergeRun', root), status = $('#mergeStatus', root);
    let files = [];
    makeFileList($('#mergeFiles', root), {
        id: 'mergeInput', accept: 'application/pdf,.pdf', gu: 'બે કે વધુ PDF પસંદ કરો', en: 'Choose two or more PDFs',
        onChange(list) { files = list; run.disabled = files.length < 2; clearStatus(status); }
    });
    onRun(run, status, async show => {
        const result = await newPdf(), chosen = [...files];
        for (const [index, file] of chosen.entries()) {
            show(`${chosen.length} માંથી ${index + 1} ફાઇલ જોડાય છે…`, `Joining file ${index + 1} of ${chosen.length}…`);
            const pdf = await editPdf(file);
            (await result.copyPages(pdf, pdf.getPageIndices())).forEach(page => result.addPage(page));
        }
        const blob = await toBlob(result);
        download(blob, 'joined.pdf');
        show(`Download થયું: ${result.getPageCount()} પાનાં, ${kb(blob.size)}.`, `Downloaded: ${result.getPageCount()} pages, ${kb(blob.size)}.`);
    });
}
