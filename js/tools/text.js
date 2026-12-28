import { $, L, t, onLang, latinDigits, formatNumber, factRows, copyText } from '../core.js';

export function countText(text) {
    // Counts letters as people see them: "ક્ષિ" is one, not four
    const letters = Intl.Segmenter ? [...new Intl.Segmenter('gu').segment(text.replace(/\s/g, ''))].length : [...text.replace(/\s/g, '')].length;
    return {
        words: text.split(/\s+/).filter(word => /[\p{L}\p{N}]/u.test(word)).length, letters,
        characters: [...text].length, lines: text ? text.split('\n').length : 0,
        paragraphs: text.split(/\n\s*\n/).filter(part => part.trim()).length
    };
}
const ACTIONS = {
    toGujarati: text => text.replace(/[0-9]/g, digit => '૦૧૨૩૪૫૬૭૮૯'[digit]),
    toEnglish: latinDigits,
    spaces: text => text.replace(/[^\S\n]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/ +([,.;:!?।])/g, '$1').replace(/\n{3,}/g, '\n\n').trim(),
    join: text => text.split(/\n\s*\n/).map(part => part.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean).join('\n\n')
};

export function mount(root) {
    root.innerHTML = `
        <div class="panel">
            <label for="textIn" ${L('અહીં લખાણ લખો કે paste કરો', 'Type or paste your text here')}></label>
            <textarea id="textIn" rows="12"></textarea>
            <div class="buttons">
                <button class="second" data-do="toGujarati">123 → ૧૨૩</button><button class="second" data-do="toEnglish">૧૨૩ → 123</button>
                <button class="second" data-do="spaces" ${L('વધારાની જગ્યા કાઢો', 'Remove extra spaces')}></button>
                <button class="second" data-do="join" ${L('તૂટેલી લીટીઓ જોડો', 'Join broken lines')}></button>
                <button class="second" id="textUndo" disabled ${L('પાછું લાવો', 'Undo')}></button>
                <button id="textCopy" ${L('Copy કરો', 'Copy')}></button>
            </div>
            <table class="facts" aria-live="polite"><tbody id="textFacts"></tbody></table>
        </div>`;
    const input = $('#textIn', root), undo = $('#textUndo', root);
    let before = [];
    function update() {
        const count = countText(input.value);
        $('#textFacts', root).innerHTML = factRows([
            [t('શબ્દો', 'Words'), count.words], [t('અક્ષરો (જગ્યા વગર)', 'Letters (without spaces)'), count.letters],
            [t('Computer ના characters (જગ્યા સાથે)', 'Characters (with spaces)'), count.characters], [t('લીટીઓ', 'Lines'), count.lines], [t('ફકરા', 'Paragraphs'), count.paragraphs]
        ].map(([name, value]) => [name, formatNumber(value)]));
        undo.disabled = before.length === 0;
    }
    input.addEventListener('input', update);
    root.addEventListener('click', event => {
        const action = event.target.closest('[data-do]')?.dataset.do;
        if (!action) return;
        const changed = ACTIONS[action](input.value);
        if (changed === input.value) return;
        before.push(input.value);
        input.value = changed;
        update();
    });
    undo.addEventListener('click', () => { input.value = before.pop() ?? input.value; update(); });
    $('#textCopy', root).addEventListener('click', event => copyText(event.currentTarget, input.value));
    onLang(update);
    update();
}
