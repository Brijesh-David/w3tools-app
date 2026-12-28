import { $, L, LA, say, copyText } from '../core.js';

export function sortLines(text, { byLast, unique, reverse, numbers }) {
    const collator = new Intl.Collator('gu', { numeric: true });
    let lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    if (unique) lines = [...new Set(lines.map(line => line.normalize('NFC')))];
    const key = line => byLast ? `${line.split(/\s+/).at(-1)} ${line}` : line;
    lines.sort((a, b) => collator.compare(key(a), key(b)));
    if (reverse) lines.reverse();
    return numbers ? lines.map((line, index) => `${index + 1}. ${line}`) : lines;
}

export function mount(root) {
    const option = (id, gu, en) => `<label class="check"><input type="checkbox" id="${id}"><span ${L(gu, en)}></span></label>`;
    root.innerHTML = `
        <div class="panel">
            <label for="sortIn" ${L('યાદી (દરેક લીટીમાં એક નામ કે શબ્દ)', 'Your list (one name or word on each line)')}></label>
            <textarea id="sortIn" rows="9" ${LA('placeholder', 'રમેશ પટેલ\nઆશા શાહ\nકમલ જોષી', 'Ramesh Patel\nAsha Shah\nKamal Joshi')}></textarea>
            ${option('sortLast', 'છેલ્લા શબ્દ (અટક) પ્રમાણે ગોઠવો', 'Sort by the last word (surname)')}
            ${option('sortUnique', 'એકથી વધુ વાર આવેલી લીટી કાઢો', 'Remove repeated lines')}
            ${option('sortReverse', 'ઊંધા ક્રમમાં', 'Reverse order')}
            ${option('sortNumbers', 'આગળ નંબર લખો', 'Number the lines')}
        </div>
        <div class="panel">
            <label for="sortOut" ${L('ગોઠવેલી યાદી', 'Sorted list')}></label>
            <textarea id="sortOut" rows="9" readonly></textarea>
            <p class="note" id="sortCount" role="status"></p>
            <div class="buttons"><button id="sortCopy" ${L('Copy કરો', 'Copy')}></button></div>
        </div>`;
    const el = id => $(`#${id}`, root);
    function update() {
        const lines = sortLines(el('sortIn').value, { byLast: el('sortLast').checked, unique: el('sortUnique').checked, reverse: el('sortReverse').checked, numbers: el('sortNumbers').checked });
        el('sortOut').value = lines.join('\n');
        say(el('sortCount'), `${lines.length} લીટી`, `${lines.length} lines`);
    }
    root.addEventListener('input', update);
    el('sortCopy').addEventListener('click', () => copyText(el('sortCopy'), el('sortOut').value));
    update();
}
