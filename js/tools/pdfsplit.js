import { $, L, say, download, parseNumber, safeFileName, makeZip, UserError } from '../core.js';
import { newPdf, editPdf, toBlob, parsePageList, onRun, showProblem, clearStatus, baseName, kb } from '../pdf.js';

export function mount(root) {
    root.innerHTML = `
        <div class="panel"><label for="splitFile" ${L('PDF પસંદ કરો', 'Choose a PDF')}></label><input type="file" id="splitFile" accept="application/pdf,.pdf"><p class="note" id="splitInfo" role="status"></p></div>
        <div class="panel">
            <div class="fields">
                <div><label for="splitMode" ${L('શું કરવું છે?', 'What do you want to do?')}></label><select id="splitMode">
                    <option value="pick" ${L('અમુક પાનાંની એક PDF', 'One PDF of some pages')}></option>
                    <option value="drop" ${L('અમુક પાનાં કાઢી નાખો', 'Remove some pages')}></option>
                    <option value="parts" ${L('સરખા ભાગમાં વહેંચો (ZIP)', 'Split into equal parts (ZIP)')}></option></select></div>
                <div id="splitPagesField"><label for="splitPages" ${L('કયાં પાનાં? જેમ કે 1-3, 7', 'Which pages? For example 1-3, 7')}></label><input type="text" id="splitPages" autocomplete="off"></div>
                <div id="splitSizeField" hidden><label for="splitSize" ${L('દરેક ભાગમાં કેટલાં પાનાં?', 'How many pages in each part?')}></label><input type="text" inputmode="numeric" id="splitSize" value="1" autocomplete="off"></div>
            </div>
            <div class="buttons"><button id="splitRun" disabled ${L('નવી PDF બનાવો', 'Make the new PDF')}></button></div>
            <p class="note" id="splitStatus" role="status"></p>
        </div>`;
    const el = id => $(`#${id}`, root);
    let source = null, title = '';

    el('splitFile').addEventListener('change', async event => {
        const file = event.target.files[0];
        source = null;
        el('splitRun').disabled = true;
        clearStatus(el('splitInfo'));
        clearStatus(el('splitStatus'));
        if (!file) return;
        try {
            const pdf = await editPdf(file);
            if (file !== event.target.files[0]) return;
            source = pdf;
            title = safeFileName(baseName(file));
            el('splitRun').disabled = false;
            say(el('splitInfo'), `આ PDF માં ${pdf.getPageCount()} પાનાં છે.`, `This PDF has ${pdf.getPageCount()} pages.`);
        } catch (error) {
            showProblem(el('splitInfo'), error);
        }
    });
    el('splitMode').addEventListener('change', () => {
        el('splitPagesField').hidden = el('splitMode').value === 'parts';
        el('splitSizeField').hidden = el('splitMode').value !== 'parts';
    });

    async function take(numbers) {
        const result = await newPdf();
        (await result.copyPages(source, numbers.map(number => number - 1))).forEach(page => result.addPage(page));
        return toBlob(result);
    }
    onRun(el('splitRun'), el('splitStatus'), async show => {
        const total = source.getPageCount(), all = Array.from({ length: total }, (_, index) => index + 1), mode = el('splitMode').value;
        if (mode !== 'parts') {
            let numbers = parsePageList(el('splitPages').value, total);
            if (mode === 'drop') {
                const dropped = new Set(numbers);
                numbers = all.filter(number => !dropped.has(number));
                if (numbers.length === 0) throw new UserError('બધાં પાનાં કાઢી નાખવાથી કંઈ બાકી રહેતું નથી.', 'Nothing is left if you remove every page.');
            }
            const blob = await take(numbers);
            download(blob, `${title}-${numbers.length === 1 ? numbers[0] : 'pages'}.pdf`);
            return show(`Download થયું: ${numbers.length} પાનાં, ${kb(blob.size)}.`, `Downloaded: ${numbers.length} page(s), ${kb(blob.size)}.`);
        }
        const size = parseNumber(el('splitSize').value);
        if (!Number.isInteger(size) || size < 1 || size >= total) throw new UserError(`1 થી ${Math.max(1, total - 1)} વચ્ચેની સંખ્યા લખો.`, `Enter a number from 1 to ${Math.max(1, total - 1)}.`);
        const parts = [];
        for (let start = 0; start < total; start += size) {
            const numbers = all.slice(start, start + size);
            show(`પાનું ${numbers[0]} / ${total}…`, `Page ${numbers[0]} of ${total}…`);
            const range = numbers.length === 1 ? numbers[0] : `${numbers[0]}-${numbers.at(-1)}`;
            parts.push({ name: `${title}-${range}.pdf`, data: new Uint8Array(await (await take(numbers)).arrayBuffer()) });
        }
        download(makeZip(parts), `${title}.zip`);
        show(`Download થયું: ZIP માં ${parts.length} PDF.`, `Downloaded: ${parts.length} PDFs in a ZIP.`);
    });
}
