import { $, L, download, parseNumber, safeFileName, UserError } from '../core.js';
import { toJpeg } from '../photo.js';
import { newPdf, editPdf, view, drawPage, toBlob, onRun, clearStatus, baseName, kb } from '../pdf.js';

const MAX_PAGES = 100;
// From clear to very small: dots per inch and JPEG quality
const LEVELS = [[150, 0.65], [130, 0.5], [110, 0.45], [90, 0.4], [72, 0.35], [55, 0.3]];

function makeGrey(canvas) {
    const context = canvas.getContext('2d'), image = context.getImageData(0, 0, canvas.width, canvas.height), { data } = image;
    for (let index = 0; index < data.length; index += 4) data[index] = data[index + 1] = data[index + 2] = 0.299 * data[index] + 0.587 * data[index + 1] + 0.114 * data[index + 2];
    context.putImageData(image, 0, 0);
}

export function mount(root) {
    root.innerHTML = `
        <div class="panel"><label for="smallFile" ${L('PDF પસંદ કરો', 'Choose a PDF')}></label><input type="file" id="smallFile" accept="application/pdf,.pdf"></div>
        <div class="panel">
            <div class="fields"><div><label for="smallKb" ${L('વધુમાં વધુ કેટલા KB? (ખાલી = બને તેટલી ચોખ્ખી રાખીને નાની)', 'At most how many KB? (empty = smaller but still clear)')}></label><input type="text" inputmode="numeric" id="smallKb" autocomplete="off" placeholder="200"></div></div>
            <label class="check"><input type="checkbox" id="smallGrey"><span ${L('રંગ વગર (વધુ નાની થાય)', 'Without colour (even smaller)')}></span></label>
            <button id="smallRun" disabled ${L('PDF નાની કરો', 'Make the PDF smaller')}></button>
            <p class="note" id="smallStatus" role="status"></p>
            <p class="note" ${L('નાની કરવા માટે પાનાં ફોટામાં ફેરવાય છે, એટલે નવી PDF નું લખાણ select નહીં થાય. મૂળ ફાઇલ સાચવી રાખજો.', 'Pages are turned into pictures to make the file smaller, so text in the new PDF cannot be selected. Keep your original file.')}></p>
        </div>`;
    const input = $('#smallFile', root), run = $('#smallRun', root), status = $('#smallStatus', root);
    input.addEventListener('change', () => { run.disabled = !input.files[0]; clearStatus(status); });

    onRun(run, status, async show => {
        const file = input.files[0], wanted = $('#smallKb', root).value.trim(), limit = wanted ? parseNumber(wanted) * 1000 : 0;
        if (wanted && !(limit >= 5000)) throw new UserError('5 કે વધુ KB લખો.', 'Enter 5 KB or more.');
        const name = `${safeFileName(baseName(file))}-small.pdf`;
        const done = (blob, gu, en) => {
            download(blob, name);
            show(`Download થયું: ${kb(file.size)} માંથી ${kb(blob.size)}. ${gu}`, `Downloaded: ${kb(file.size)} became ${kb(blob.size)}. ${en}`);
        };
        if (limit && file.size <= limit) return show(`આ PDF પહેલેથી ${kb(file.size)} ની જ છે.`, `This PDF is already only ${kb(file.size)}.`);

        // Sometimes tidying the file is enough, and then its text stays text
        const grey = $('#smallGrey', root).checked;
        if (limit && !grey) {
            const tidy = await editPdf(file).then(toBlob).catch(() => null);
            if (tidy && tidy.size <= limit) return done(tidy, 'લખાણ select થઈ શકશે.', 'Its text can still be selected.');
        }

        const { task, pdf } = await view(file);
        try {
            if (pdf.numPages > MAX_PAGES) throw new UserError(`આ PDF માં ${pdf.numPages} પાનાં છે. પહેલાં તેને ${MAX_PAGES} પાનાં સુધીના ભાગમાં વહેંચો.`, `This PDF has ${pdf.numPages} pages. Split it into parts of up to ${MAX_PAGES} pages first.`);
            for (const [level, [dpi, quality]] of (limit ? LEVELS : LEVELS.slice(0, 1)).entries()) {
                const result = await newPdf();
                let size = 0;
                for (let number = 1; number <= pdf.numPages && (!limit || size <= limit); number++) {
                    show(`પ્રયત્ન ${level + 1}: પાનું ${number} / ${pdf.numPages}…`, `Try ${level + 1}: page ${number} of ${pdf.numPages}…`);
                    const { canvas, width, height } = await drawPage(pdf, number, dpi);
                    if (grey) makeGrey(canvas);
                    const jpeg = await toJpeg(canvas, quality);
                    canvas.width = canvas.height = 0;
                    size += jpeg.size + 300;
                    result.addPage([width, height]).drawImage(await result.embedJpg(await jpeg.arrayBuffer()), { x: 0, y: 0, width, height });
                }
                if (limit && size > limit) continue;
                const blob = await toBlob(result);
                if (limit && blob.size > limit) continue;
                if (blob.size >= file.size) return show('આ PDF પહેલેથી જ નાની છે; આ રીતે વધુ નાની થતી નથી.', 'This PDF is already small; it does not get smaller this way.');
                return done(blob, 'મોકલતાં પહેલાં ખોલીને જોઈ લો કે બધું વંચાય છે.', 'Open it and check that everything is readable before you send it.');
            }
            throw new UserError('આટલા ઓછા KB માં PDF વંચાય તેવી રહેતી નથી. KB વધારો અથવા ઓછાં પાનાં લો.', 'The PDF would not be readable in so few KB. Allow more KB or use fewer pages.');
        } finally {
            task.destroy();
        }
    });
}
