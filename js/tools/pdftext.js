import { $, L, t, onLang } from '../core.js';
import { loadFonts } from '../photo.js';
import { onRun, clearStatus } from '../pdf.js';
import { makePageEditor } from '../pdfedit.js';
import { drawWords, addPlaced } from '../pdfstamp.js';

// Drawn as lines, because many fonts have no such letters
const MARKS = {
    tick: ['✓', 'M12 55L38 82 88 18'], cross: ['✗', 'M18 18L82 82M82 18L18 82'], dot: ['●', 'M50 50h.01'], ring: ['○', 'M50 12a38 38 0 1 0 .01 0z']
};
function drawMark(kind, colour) {
    const canvas = Object.assign(document.createElement('canvas'), { width: 200, height: 200 }), context = canvas.getContext('2d');
    context.scale(2, 2);
    Object.assign(context, { strokeStyle: colour, lineWidth: kind === 'dot' ? 70 : kind === 'ring' ? 8 : 13, lineCap: 'round', lineJoin: 'round' });
    context.stroke(new Path2D(MARKS[kind][1]));
    return canvas;
}

export function mount(root) {
    root.innerHTML = `<div id="writeEditor"></div>
        <div class="panel" id="writeEnd" hidden><button id="writeRun" ${L('PDF download કરો', 'Download the PDF')}></button><p class="note" id="writeStatus" role="status"></p></div>`;
    const el = name => $(`#write${name}`, root);
    let colour = '#1a2140', points = 12; // the last choice is kept for the next words
    const editor = makePageEditor(el('Editor'), {
        id: 'write', onOpen() { el('End').hidden = false; clearStatus(el('Status')); }, onSelect: fillPanel,
        tools: `<div class="buttons edit-tools"><button type="button" data-add="words" ${L('લખાણ ઉમેરો', 'Add words')}></button><button type="button" class="second" data-add="date" ${L('આજની તારીખ', "Today's date")}></button>
            ${Object.entries(MARKS).map(([kind, [sign]]) => `<button type="button" class="second" data-add="${kind}" aria-label="${kind}">${sign}</button>`).join('')}</div>`,
        panel: `
            <div id="writeWordsBox"><label for="writeWords" ${L('લખાણ', 'Words')}></label><textarea id="writeWords" rows="2"></textarea></div>
            <div class="fields">
                <div id="writeSizeBox"><label for="writeSize" ${L('અક્ષરનું માપ', 'Letter size')}></label><input type="number" id="writeSize" min="4" max="150" step="0.5"></div>
                <div><label for="writeColour" ${L('રંગ', 'Colour')}></label><input type="color" id="writeColour"></div>
            </div>
            <label class="check" id="writeBoldBox"><input type="checkbox" id="writeBold"><span ${L('ઘાટા અક્ષર', 'Bold letters')}></span></label>`
    });
    const sizeOf = item => item.w * editor.size.width * item.em / item.canvas.width;
    function render(item, size) {
        const blank = !item.words.trim(), { canvas, em } = drawWords(blank ? t('અહીં લખો', 'Write here') : item.words, { colour: blank ? '#9aa3bf' : item.colour, bold: item.bold });
        item.em = em;
        return [canvas, canvas.width * size / em / editor.size.width];
    }
    function fillPanel(item, onlySize) {
        if (!item) return;
        if (item.words !== undefined && document.activeElement !== el('Size')) el('Size').value = Math.round(sizeOf(item) * 2) / 2;
        if (item.words !== undefined) points = sizeOf(item);
        if (onlySize) return;
        ['WordsBox', 'SizeBox', 'BoldBox'].forEach(name => { el(name).hidden = item.words === undefined; });
        el('Colour').value = item.colour;
        if (item.words !== undefined) {
            el('Words').value = item.words;
            el('Bold').checked = item.bold;
        }
    }
    root.addEventListener('click', async event => {
        const kind = event.target.closest('[data-add]')?.dataset.add;
        if (!kind) return;
        await loadFonts();
        if (MARKS[kind]) return editor.add({ mark: kind, colour, canvas: drawMark(kind, colour), w: 14 / editor.size.width, label: () => MARKS[kind][0] });
        const item = { words: kind === 'date' ? new Date().toLocaleDateString('en-GB') : '', bold: false, colour, label: () => item.words || t('ખાલી લખાણ', 'Empty words') };
        [item.canvas, item.w] = render(item, points);
        editor.add(item, false);
        if (kind === 'words') el('Words').focus({ preventScroll: true });
    });
    el('Panel').addEventListener('input', event => {
        const item = editor.selected, name = event.target.id;
        if (name === 'writeColour') colour = item.colour = event.target.value;
        if (item.mark) {
            if (name === 'writeColour') editor.setPicture(item, drawMark(item.mark, item.colour), item.w);
            return;
        }
        let size = sizeOf(item);
        if (name === 'writeWords') item.words = event.target.value;
        else if (name === 'writeBold') item.bold = event.target.checked;
        else if (name === 'writeSize') {
            const typed = Number(event.target.value);
            if (!(typed >= 4 && typed <= 150)) return;
            points = size = typed;
        } else if (name !== 'writeColour') return;
        editor.setPicture(item, ...render(item, size));
    });
    onLang(() => editor.items.filter(item => item.words !== undefined && !item.words.trim()).forEach(item => editor.setPicture(item, ...render(item, sizeOf(item)))));
    // Boxes in which nothing was written are left out
    onRun(el('Run'), el('Status'), show => addPlaced(editor, editor.items.filter(item => item.mark || item.words.trim()), 'filled', show));
}
