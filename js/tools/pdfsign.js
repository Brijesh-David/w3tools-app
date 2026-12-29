import { $, L, LA, t } from '../core.js';
import { openPicture, onRun, showProblem, clearStatus } from '../pdf.js';
import { makePageEditor } from '../pdfedit.js';
import { addPlaced } from '../pdfstamp.js';

const newCanvas = (width, height) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(width)), height: Math.max(1, Math.round(height)) });

// Takes the paper away from a photo of a signature or stamp. Paper is what is about as bright as the brightest
// places around it, so shadows and yellowish light do not matter; ink is darker in at least one colour.
export function removePaper(source) {
    const scale = Math.min(1, 1400 / Math.max(source.width, source.height)), canvas = newCanvas(source.width * scale, source.height * scale), { width, height } = canvas;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(source, 0, 0, width, height);
    const image = context.getImageData(0, 0, width, height), { data } = image;
    for (let index = 3; index < data.length; index += 4) if (data[index] < 250) return canvas; // it has no paper
    const cell = Math.max(8, Math.ceil(Math.max(width, height) / 14)), columns = Math.ceil(width / cell), rows = Math.ceil(height / cell);
    const least = index => Math.min(data[index], data[index + 1], data[index + 2]);
    const bright = Array.from({ length: columns * rows }, (_, place) => {
        const left = place % columns * cell, top = Math.floor(place / columns) * cell, values = [];
        for (let y = top; y < Math.min(height, top + cell); y += 2) for (let x = left; x < Math.min(width, left + cell); x += 2) values.push(least((y * width + x) * 4));
        return values.sort((a, b) => a - b)[Math.floor(values.length * 0.85)];
    });
    const paperAt = (column, row) => {
        let best = 0;
        for (let y = Math.max(0, row - 1); y <= Math.min(rows - 1, row + 1); y++) for (let x = Math.max(0, column - 1); x <= Math.min(columns - 1, column + 1); x++) best = Math.max(best, bright[y * columns + x]);
        return best;
    };
    const paper = Array.from({ length: columns * rows }, (_, place) => paperAt(place % columns, Math.floor(place / columns)));
    const smooth = (x, y) => {
        const across = Math.min(columns - 1, Math.max(0, x / cell - 0.5)), down = Math.min(rows - 1, Math.max(0, y / cell - 0.5)), column = Math.floor(across), row = Math.floor(down);
        const right = Math.min(columns - 1, column + 1), below = Math.min(rows - 1, row + 1), a = across - column, b = down - row;
        return (paper[row * columns + column] * (1 - a) + paper[row * columns + right] * a) * (1 - b) + (paper[below * columns + column] * (1 - a) + paper[below * columns + right] * a) * b;
    };
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
        const index = (y * width + x) * 4, part = least(index) / Math.max(1, smooth(x, y));
        data[index + 3] = Math.round(255 * Math.min(1, Math.max(0, (0.84 - part) / 0.24)));
    }
    context.putImageData(image, 0, 0);
    return canvas;
}

// Cuts away the empty space around the ink
export function trim(canvas) {
    const { width, height } = canvas, { data } = canvas.getContext('2d').getImageData(0, 0, width, height);
    let [left, top, right, bottom] = [width, height, -1, -1];
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (data[(y * width + x) * 4 + 3] > 60) {
        left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y);
    }
    if (right < 0) return null;
    const result = newCanvas(right - left + 5, bottom - top + 5);
    result.getContext('2d').drawImage(canvas, 2 - left, 2 - top);
    return result;
}

export function mount(root) {
    root.innerHTML = `<div id="signEditor"></div>
        <div class="panel" id="signEnd" hidden><button id="signRun" ${L('PDF download કરો', 'Download the PDF')}></button><p class="note" id="signStatus" role="status"></p>
            <p class="note" ${L('આ સહીનો ફોટો છે, digital signature (DSC) નથી.', 'This is a picture of a signature, not a digital signature certificate (DSC).')}></p></div>`;
    const el = name => $(`#sign${name}`, root);
    const editor = makePageEditor(el('Editor'), {
        id: 'sign', onOpen() { el('End').hidden = false; clearStatus(el('Status')); },
        tools: `
            <div class="fields">
                <div><label for="signPicture" ${L('સહી કે સિક્કાનો ફોટો', 'Photo of the signature or stamp')}></label><input type="file" id="signPicture" accept="image/*"></div>
                <div><label class="check"><input type="checkbox" id="signClear" checked><span ${L('પાછળનો સફેદ કાગળ કાઢી નાખો', 'Take away the white paper behind it')}></span></label></div>
            </div>
            <div class="buttons"><button type="button" id="signAdd" disabled ${L('પાના પર મૂકો', 'Put it on the page')}></button><button type="button" class="second" id="signDraw" ${L('આંગળીથી સહી કરો', 'Sign with your finger')}></button></div>
            <div id="signPadBox" hidden>
                <canvas id="signPad" width="1200" height="450" role="img" ${LA('aria-label', 'અહીં સહી કરો', 'Sign here')}></canvas>
                <div class="buttons"><button type="button" id="signUse" ${L('આ સહી મૂકો', 'Use this signature')}></button><button type="button" class="second" id="signWipe" ${L('ભૂંસો', 'Clear')}></button></div>
            </div>
            <p class="warn" id="signError" role="alert"></p>`
    });
    let picture = null, turn = 0;
    function put(canvas) {
        const copy = newCanvas(canvas.width, canvas.height); // every item shows its own canvas
        copy.getContext('2d').drawImage(canvas, 0, 0);
        const wide = Math.min(0.26, 0.14 * editor.size.height / editor.size.width * canvas.width / canvas.height);
        editor.add({ canvas: copy, w: wide, label: () => t('સહી કે સિક્કો', 'Signature or stamp') });
    }
    async function load(place) {
        const file = el('Picture').files[0], mine = ++turn;
        clearStatus(el('Error'));
        el('Add').disabled = true;
        picture = null;
        if (!file) return;
        try {
            const opened = await openPicture(file), clear = el('Clear').checked;
            if (mine !== turn) return;
            const plain = newCanvas(opened.width * Math.min(1, 1400 / Math.max(opened.width, opened.height)), opened.height * Math.min(1, 1400 / Math.max(opened.width, opened.height)));
            plain.getContext('2d').drawImage(opened, 0, 0, plain.width, plain.height);
            picture = clear ? trim(removePaper(opened)) : plain;
            if (!picture) {
                picture = plain;
                showProblem(el('Error'), { gu: 'આ ફોટામાં સહી અલગ ન પડી, એટલે આખો ફોટો લીધો છે. વધુ અજવાળામાં ફોટો લઈ જુઓ.', en: 'The signature could not be separated from the paper, so the whole photo is used. Try a photo in better light.' });
            }
            el('Add').disabled = false;
            if (place) put(picture);
        } catch (error) {
            console.error(error);
            if (mine === turn) showProblem(el('Error'), error);
        }
    }
    el('Picture').addEventListener('change', () => load(true));
    el('Clear').addEventListener('change', () => load(false));
    el('Add').addEventListener('click', () => put(picture));

    /* ---------- Signing with a finger ---------- */
    const pad = el('Pad'), pen = pad.getContext('2d');
    let last = null;
    const pointOn = event => { const box = pad.getBoundingClientRect(); return [(event.clientX - box.left) * pad.width / box.width, (event.clientY - box.top) * pad.height / box.height]; };
    el('Draw').addEventListener('click', () => { el('PadBox').hidden = !el('PadBox').hidden; });
    pad.addEventListener('pointerdown', event => { pad.setPointerCapture(event.pointerId); last = pointOn(event); draw(event); });
    pad.addEventListener('pointermove', event => { if (last) (event.getCoalescedEvents?.() || []).concat(event).forEach(draw); });
    ['pointerup', 'pointercancel'].forEach(type => pad.addEventListener(type, () => { last = null; }));
    function draw(event) {
        const point = pointOn(event);
        Object.assign(pen, { strokeStyle: '#1b2f8a', lineWidth: 9, lineCap: 'round', lineJoin: 'round' });
        pen.beginPath();
        pen.moveTo(...last);
        pen.lineTo(...point);
        pen.stroke();
        last = point;
    }
    el('Wipe').addEventListener('click', () => pen.clearRect(0, 0, pad.width, pad.height));
    el('Use').addEventListener('click', () => {
        const signature = trim(pad);
        clearStatus(el('Error'));
        if (!signature) return showProblem(el('Error'), { gu: 'પહેલાં ખાનામાં સહી કરો.', en: 'Sign in the box first.' });
        el('PadBox').hidden = true;
        put(signature);
    });
    onRun(el('Run'), el('Status'), show => addPlaced(editor, editor.items, 'signed', show));
}
