import { $, L, t, say, download, safeFileName, UserError } from '../core.js';
import { toJpeg } from '../photo.js';
import { newPdf, editPdf, toBlob, view, drawPage, onRun, clearStatus, kb, baseName } from '../pdf.js';
import { makePageEditor } from '../pdfedit.js';
import { ownBox } from '../pdfstamp.js';

// The commonest colour just outside a box, so that an erased part looks like the paper around it
export function paperAround(canvas, { x, y, w, h }) {
    const context = canvas.getContext('2d', { willReadFrequently: true }), thick = Math.max(2, Math.round(canvas.width / 300));
    const left = Math.round(x * canvas.width), top = Math.round(y * canvas.height), width = Math.max(1, Math.round(w * canvas.width)), height = Math.max(1, Math.round(h * canvas.height)), shades = new Map();
    for (const [fromX, fromY, wide, high] of [[left, top - thick, width, thick], [left, top + height, width, thick], [left - thick, top, thick, height], [left + width, top, thick, height]]) {
        const startX = Math.max(0, fromX), startY = Math.max(0, fromY), realWide = Math.min(canvas.width, fromX + wide) - startX, realHigh = Math.min(canvas.height, fromY + high) - startY;
        if (realWide <= 0 || realHigh <= 0) continue;
        const { data } = context.getImageData(startX, startY, realWide, realHigh);
        for (let index = 0; index < data.length; index += 4) {
            const key = (data[index] >> 4) << 8 | (data[index + 1] >> 4) << 4 | data[index + 2] >> 4, shade = shades.get(key) || [0, 0, 0, 0];
            shade[0]++; shade[1] += data[index]; shade[2] += data[index + 1]; shade[3] += data[index + 2];
            shades.set(key, shade);
        }
    }
    const best = [...shades.values()].sort((a, b) => b[0] - a[0])[0];
    return best ? best.slice(1).map(sum => Math.round(sum / best[0])) : [255, 255, 255];
}
const fromHex = hex => [1, 3, 5].map(place => parseInt(hex.slice(place, place + 2), 16));
const colourOf = (item, canvas) => item.look === 'erase' ? paperAround(canvas, item) : item.look === 'colour' ? fromHex(item.colour) : item.look === 'white' ? [255, 255, 255] : [0, 0, 0];

export function mount(root) {
    root.innerHTML = `<div id="hideEditor"></div>
        <div class="panel" id="hideEnd" hidden>
            <label for="hideWay" ${L('નવી PDF કેવી જોઈએ?', 'What should the new PDF be like?')}></label>
            <select id="hideWay"><option value="safe" ${L('વિગત કાયમ માટે કાઢો (આધાર નંબર, ખાનગી વિગત)', 'Remove for good (Aadhaar number, private details)')}></option><option value="cover" ${L('ફક્ત ઉપરથી ઢાંકો (header, logo, નકામું લખાણ)', 'Only cover it (header, logo, unwanted words)')}></option></select>
            <p class="note" id="hideAbout"></p>
            <div class="buttons"><button id="hideRun" ${L('નવી PDF download કરો', 'Download the new PDF')}></button></div><p class="note" id="hideStatus" role="status"></p>
            <p class="note" ${L('મોકલતાં પહેલાં નવી ફાઇલ ખોલીને બધાં પાનાં જોઈ લો. મૂળ ફાઇલમાં વિગત હજી છે.', 'Open the new file and look at every page before you send it. The original file still has the details.')}></p></div>`;
    const el = name => $(`#hide${name}`, root);
    let last = { look: 'black', colour: '#26397d' }; // a new box looks like the one before
    const editor = makePageEditor(el('Editor'), {
        id: 'hide', changes: false, onOpen() { el('End').hidden = false; clearStatus(el('Status')); },
        // The chosen box is a little see-through, so that one can see what it covers
        look: (item, canvas) => `rgb(${colourOf(item, canvas).join(' ')} / ${item === editor.selected ? 0.72 : 1})`,
        onSelect(item) {
            if (!item) return;
            el('Look').value = item.look;
            el('Colour').value = item.colour;
            el('ColourBox').hidden = item.look !== 'colour';
        },
        panel: `
            <div class="fields">
                <div><label for="hideLook" ${L('કેવી રીતે ઢાંકવું?', 'How should it be hidden?')}></label><select id="hideLook">
                    <option value="black" ${L('કાળું ચોકઠું', 'Black box')}></option><option value="white" ${L('સફેદ ચોકઠું', 'White box')}></option>
                    <option value="colour" ${L('મારા રંગનું ચોકઠું', 'Box in my own colour')}></option><option value="erase" ${L('ભૂંસી નાખો (આસપાસના કાગળ જેવું)', 'Erase (like the paper around it)')}></option></select></div>
                <div id="hideColourBox" hidden><label for="hideColour" ${L('રંગ', 'Colour')}></label><input type="color" id="hideColour" value="#26397d"></div>
            </div>`,
        tools: `
            <div class="buttons edit-tools"><button type="button" data-everywhere="yes" ${L('બધાં પાનાં પર ઢાંકો', 'Hide on every page')}></button><button type="button" class="second" data-everywhere="" ${L('ફક્ત આ પાના પર ઢાંકો', 'Hide on this page only')}></button></div>`
    });
    root.addEventListener('click', event => {
        const button = event.target.closest('[data-everywhere]');
        if (button) editor.add({ w: 0.28, h: 0.03, ...last, label: () => t('ઢાંકવાનું ચોકઠું', 'Box that hides') }, true, Boolean(button.dataset.everywhere));
    });
    ['Look', 'Colour'].forEach(name => el(name).addEventListener('input', () => {
        el('ColourBox').hidden = el('Look').value !== 'colour';
        last = { look: el('Look').value, colour: el('Colour').value };
        Object.assign(editor.selected, last);
        editor.refresh();
    }));
    function about() {
        if (el('Way').value === 'safe') say(el('About'), 'ઢાંકેલી વિગત નવી ફાઇલમાં રહેતી જ નથી, એટલે કોઈ તેને પાછી કાઢી શકશે નહીં. તે માટે બધાં પાનાં ફોટા જેવાં બને છે, તેથી તેમાંનું લખાણ copy નહીં થાય.', 'The hidden details are not in the new file at all, so nobody can bring them back. For this every page becomes a picture, and its text can no longer be copied.');
        else say(el('About'), 'પાનાંની quality અને લખાણ જેમનાં તેમ રહે છે. પણ ચોકઠા નીચેની વિગત ફાઇલમાં રહે છે અને જાણકાર તેને કાઢી શકે. ખાનગી વિગત માટે આ ન વાપરો.', 'The pages keep their quality and their text. But what is under the box stays in the file and can be brought back. Do not use this for private details.');
    }
    el('Way').addEventListener('change', about);
    about();

    // Every page becomes a picture in a fresh file: no old text, notes, names or earlier versions come along
    async function makeSafe(pdf, boxesOn, show) {
        const result = await newPdf();
        for (let number = 1; number <= pdf.numPages; number++) {
            show(`${pdf.numPages} માંથી ${number} પાનું બને છે…`, `Making page ${number} of ${pdf.numPages}…`);
            const { canvas, width, height } = await drawPage(pdf, number, 200), context = canvas.getContext('2d');
            const painted = boxesOn(number).map(box => [box, colourOf(box, canvas)]); // all colours are read before anything is painted
            for (const [box, colour] of painted) {
                const left = Math.floor(box.x * canvas.width) - 1, top = Math.floor(box.y * canvas.height) - 1;
                context.fillStyle = `rgb(${colour.join(' ')})`;
                context.fillRect(left, top, Math.ceil((box.x + box.w) * canvas.width) + 1 - left, Math.ceil((box.y + box.h) * canvas.height) + 1 - top);
            }
            result.addPage([width, height]).drawImage(await result.embedJpg(await (await toJpeg(canvas, 0.85)).arrayBuffer()), { x: 0, y: 0, width, height });
        }
        return result;
    }
    async function makeCovered(pdf, file, boxesOn, show) {
        const result = await editPdf(file), { PDFName, PDFArray, rgb } = PDFLib;
        for (const [index, page] of result.getPages().entries()) {
            const boxes = boxesOn(index + 1);
            if (boxes.length === 0) continue;
            show(`${pdf.numPages} માંથી ${index + 1} પાનું બને છે…`, `Making page ${index + 1} of ${pdf.numPages}…`);
            const canvas = boxes.some(box => box.look === 'erase') ? (await drawPage(pdf, index + 1, 90)).canvas : null;
            const areas = boxes.map(box => ({ ...ownBox(page, box), color: rgb(...colourOf(box, canvas).map(part => part / 255)) }));
            areas.forEach(area => page.drawRectangle(area));
            // Form boxes, links and notes lie above the page, so those under a box are taken off
            const notes = page.node.Annots();
            for (let place = (notes?.size() || 0) - 1; place >= 0; place--) {
                const edges = notes.lookup(place)?.get?.(PDFName.of('Rect')) && notes.lookup(place).lookup(PDFName.of('Rect'), PDFArray).asRectangle();
                if (edges && areas.some(area => edges.x < area.x + area.width && edges.x + edges.width > area.x && edges.y < area.y + area.height && edges.y + edges.height > area.y)) notes.remove(place);
            }
        }
        return result;
    }
    onRun(el('Run'), el('Status'), async show => {
        const boxes = editor.items.map(item => ({ ...item })), from = editor.file, boxesOn = number => boxes.filter(box => box.page === null || box.page === number);
        if (boxes.length === 0) throw new UserError('પહેલાં ઢાંકવાની જગ્યાએ ચોકઠું મૂકો.', 'First put a box over what you want to hide.');
        const safe = el('Way').value === 'safe', { task, pdf } = await view(from);
        try {
            const result = safe ? await makeSafe(pdf, boxesOn, show) : await makeCovered(pdf, from, boxesOn, show), blob = await toBlob(result);
            download(blob, `${safeFileName(baseName(from))}-${safe ? 'hidden' : 'covered'}.pdf`);
            show(`Download થયું: ${pdf.numPages} પાનાં, ${kb(blob.size)}.`, `Downloaded: ${pdf.numPages} page(s), ${kb(blob.size)}.`);
        } finally {
            task.destroy();
        }
    });
}
