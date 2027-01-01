// A page of a PDF with things on it that can be moved and sized; used to sign, write on and hide parts of a PDF
import { $, L, LA, say, onLang } from './core.js';
import { view, editPdf, drawPage, showProblem, clearStatus, kb } from './pdf.js';

// item: { page (from 1, or null for every page), x, y, w, h, canvas, label }. Places are parts of the page, from 0 to 1.
// With a canvas the item keeps the shape of its picture; without one it is a box of any shape, filled with
// what look(item, view) returns. With `frame` the boxes show what is kept: the rest of the page is darkened.
export function makePageEditor(root, { id, tools, panel = '', changes = true, frame = false, look = null, onOpen = () => {}, onSelect = () => {} }) {
    root.innerHTML = `
        <div class="panel">
            <label for="${id}File" ${L('PDF પસંદ કરો', 'Choose a PDF')}></label>
            <input type="file" id="${id}File" accept="application/pdf,.pdf">
            <p class="note" id="${id}Info" role="status"></p>
        </div>
        <div class="panel" id="${id}Work" hidden>
            ${tools}
            <p class="note" ${L('પાના પર જ્યાં મૂકવું હોય ત્યાં પહેલાં દબાવો, પછી ઉપરનું બટન દબાવો. ઘસીને ખસેડો, ખૂણો ખેંચીને માપ બદલો.', 'Tap the place on the page first, then the button above. Drag to move, pull the corner to change the size.')}></p>
            <div class="preview">
                <div class="buttons"><button type="button" class="second" id="${id}Before" ${LA('aria-label', 'આગલું પાનું', 'Previous page')}>←</button><span id="${id}Which" aria-live="polite"></span><button type="button" class="second" id="${id}After" ${LA('aria-label', 'પછીનું પાનું', 'Next page')}>→</button></div>
                <div class="stage edit-stage${frame ? ' framing' : ''}" id="${id}Stage"><canvas id="${id}View" role="img" ${LA('aria-label', 'PDF નું પાનું', 'Page of the PDF')}></canvas><div class="edit-spot" id="${id}Spot" hidden></div></div>
            </div>
            <div class="edit-panel" id="${id}Panel" hidden>
                ${panel}
                <label class="check"><input type="checkbox" id="${id}All"><span ${L('બધાં પાનાં પર આ જ જગ્યાએ', 'In this place on every page')}></span></label>
                <div class="buttons">
                    <button type="button" class="second" id="${id}Less" ${L('નાનું −', 'Smaller −')}></button><button type="button" class="second" id="${id}More" ${L('મોટું +', 'Bigger +')}></button>
                    <button type="button" class="second" id="${id}Remove" ${L('કાઢી નાખો', 'Remove')}></button>
                </div>
            </div>
        </div>`;
    const el = name => $(`#${id}${name}`, root), stage = el('Stage');
    let file = null, task = null, pdf = null, current = 1, items = [], selected = null, spot = null, turn = 0, size = { width: 595, height: 842 };
    const nodes = new Map();

    /* ---------- Pages ---------- */
    async function showPage() {
        const mine = ++turn, number = current;
        el('Before').disabled = number === 1;
        el('After').disabled = number === pdf.numPages;
        say(el('Which'), `${pdf.numPages} માંથી ${number}`, `${number} of ${pdf.numPages}`);
        try {
            const drawn = await drawPage(pdf, number, 130, 1700);
            if (mine !== turn) return;
            size = { width: drawn.width, height: drawn.height };
            const viewer = el('View');
            viewer.width = drawn.canvas.width;
            viewer.height = drawn.canvas.height;
            viewer.getContext('2d').drawImage(drawn.canvas, 0, 0);
            build();
        } catch (error) {
            if (mine === turn) showProblem(el('Info'), error);
        }
    }
    function step(by) {
        current += by;
        select(null);
        setSpot(null);
        nodes.forEach(node => node.remove());
        nodes.clear();
        showPage();
    }
    el('Before').addEventListener('click', () => step(-1));
    el('After').addEventListener('click', () => step(1));
    el('File').addEventListener('change', async event => {
        const chosen = event.target.files[0];
        el('Work').hidden = true;
        clearStatus(el('Info'));
        turn++;
        if (!chosen) return;
        say(el('Info'), 'PDF ખૂલે છે…', 'Opening the PDF…');
        try {
            if (changes) await editPdf(chosen); // finds out at once if the file may not be changed
            const opened = await view(chosen);
            if (chosen !== event.target.files[0]) return void opened.task.destroy();
            task?.destroy();
            ({ task, pdf } = opened);
            file = chosen;
            items = [];
            current = 1;
            select(null);
            setSpot(null);
            say(el('Info'), `${pdf.numPages} પાનાં, ${kb(file.size)}`, `${pdf.numPages} page(s), ${kb(file.size)}`);
            el('Work').hidden = false;
            onOpen();
            await showPage();
        } catch (error) {
            if (chosen === event.target.files[0]) showProblem(el('Info'), error);
        }
    });

    /* ---------- Things on the page ---------- */
    const heightOf = item => item.canvas ? item.w * size.width * item.canvas.height / item.canvas.width / size.height : item.h;
    function place(item) {
        const node = nodes.get(item);
        if (!node) return;
        node.style.cssText = `left:${item.x * 100}%;top:${item.y * 100}%;width:${item.w * 100}%;height:${heightOf(item) * 100}%`;
        if (look) node.style.background = look(item, el('View'));
        node.setAttribute('aria-pressed', item === selected);
        node.setAttribute('aria-label', item.label());
    }
    function build() {
        nodes.forEach(node => node.remove());
        nodes.clear();
        for (const item of items.filter(item => item.page === null || item.page === current)) {
            const node = document.createElement('div');
            node.className = 'edit-item';
            node.tabIndex = 0;
            node.setAttribute('role', 'button');
            if (item.canvas) node.append(item.canvas);
            const grip = document.createElement('div');
            grip.className = 'edit-grip';
            node.append(grip);
            nodes.set(item, node);
            stage.append(node);
            place(item);
        }
    }
    function select(item) {
        selected = item;
        nodes.forEach((node, other) => place(other));
        el('Panel').hidden = !item;
        if (item) el('All').checked = item.page === null;
        onSelect(item);
    }
    function setSpot(value) {
        spot = value;
        el('Spot').hidden = !value;
        if (value) el('Spot').style.cssText = `left:${value.x * 100}%;top:${value.y * 100}%`;
    }
    const between = (value, low, high) => Math.min(Math.max(value, low), Math.max(low, high));
    function moveTo(item, x, y) {
        item.x = between(x, 0, 1 - item.w);
        item.y = between(y, 0, 1 - heightOf(item));
        place(item);
    }
    function resize(item, w, h) {
        if (item.canvas) {
            const most = Math.min(1 - item.x, item.w * (1 - item.y) / heightOf(item));
            item.w = between(w, 0.008, most);
        } else {
            item.w = between(w, 0.01, 1 - item.x);
            item.h = between(h, 0.005, 1 - item.y);
        }
        place(item);
        if (item === selected) onSelect(item, true);
    }
    const scale = (item, by) => resize(item, item.w * by, item.canvas ? 0 : item.h * by);
    function remove(item) {
        items = items.filter(other => other !== item);
        nodes.get(item)?.remove();
        nodes.delete(item);
        select(null);
    }
    el('Less').addEventListener('click', () => scale(selected, 1 / 1.1));
    el('More').addEventListener('click', () => scale(selected, 1.1));
    el('Remove').addEventListener('click', () => remove(selected));
    el('All').addEventListener('change', event => { selected.page = event.target.checked ? null : current; });

    const itemOf = target => [...nodes].find(([, node]) => node.contains(target))?.[0];
    const pointAt = event => { const box = el('View').getBoundingClientRect(); return { x: between((event.clientX - box.left) / box.width, 0, 1), y: between((event.clientY - box.top) / box.height, 0, 1) }; };
    let drag = null;
    stage.addEventListener('pointerdown', event => {
        const item = itemOf(event.target);
        if (!item || event.button !== 0) return;
        nodes.get(item).setPointerCapture(event.pointerId);
        select(item);
        drag = { item, from: pointAt(event), x: item.x, y: item.y, w: item.w, h: heightOf(item), grip: event.target.classList.contains('edit-grip') };
    });
    stage.addEventListener('pointermove', event => {
        if (!drag) return;
        const point = pointAt(event), dx = point.x - drag.from.x, dy = point.y - drag.from.y;
        if (drag.grip) resize(drag.item, drag.w + dx, drag.h + dy);
        else moveTo(drag.item, drag.x + dx, drag.y + dy);
    });
    ['pointerup', 'pointercancel'].forEach(type => stage.addEventListener(type, () => { drag = null; }));
    stage.addEventListener('click', event => {
        if (itemOf(event.target)) return;
        setSpot(pointAt(event));
        select(null);
    });
    stage.addEventListener('keydown', event => {
        const item = itemOf(event.target), arrow = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
        if (!item) return;
        if (arrow) {
            select(item);
            if (event.shiftKey) resize(item, item.w + arrow[0] * 0.004, heightOf(item) + arrow[1] * 0.004);
            else moveTo(item, item.x + arrow[0] * 0.003, item.y + arrow[1] * 0.003);
        } else if (event.key === 'Enter' || event.key === ' ') select(item);
        else if (event.key === 'Delete') remove(item);
        else return;
        event.preventDefault();
    });
    onLang(() => nodes.forEach((node, item) => place(item)));

    return {
        get file() { return file; }, get pdf() { return pdf; }, get items() { return items; }, get selected() { return selected; }, get size() { return size; },
        // Puts a new item where the person tapped, or in the middle. `middle`: that spot is the middle of the item, not its left edge.
        add(item, middle = true, everywhere = false) {
            items = [...items, item];
            item.page = everywhere ? null : current;
            const { x, y } = spot || { x: 0.5, y: 0.4 }, height = heightOf(item);
            moveTo(item, middle || !spot ? x - item.w / 2 : x, y - height / 2);
            setSpot(null);
            build();
            select(item);
            const box = nodes.get(item).getBoundingClientRect();
            if (box.top < 0 || box.bottom > innerHeight) nodes.get(item).scrollIntoView({ block: 'center' });
        },
        // Shows a changed picture at the same letter size: `w` is the new width as a part of the page
        setPicture(item, canvas, w) {
            item.canvas = canvas;
            item.w = w;
            build();
        },
        select, resize, moveTo, refresh: () => nodes.forEach((node, item) => place(item)),
        placesOn: number => items.filter(item => item.page === null || item.page === number)
    };
}

// The size of a picture for a page that may differ from the one it was placed on
export function boxOn(item, seen) {
    const width = item.w * seen.width, height = width * item.canvas.height / item.canvas.width;
    return { x: item.x * seen.width, y: Math.min(item.y * seen.height, Math.max(0, seen.height - height)), width, height };
}

