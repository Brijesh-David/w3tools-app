import { $, L, say, latinDigits } from '../core.js';

const BASES = [['10', 'Decimal (0-9)', ''], ['2', 'Binary (0, 1)', '0b'], ['8', 'Octal (0-7)', '0o'], ['16', 'Hexadecimal (0-9, A-F)', '0x']];
const DIGITS = { 10: /^[0-9]+$/, 2: /^[01]+$/, 8: /^[0-7]+$/, 16: /^[0-9a-f]+$/i };

export function mount(root) {
    root.innerHTML = `
        <div class="panel">
            <p class="note" ${L('કોઈ પણ ખાનામાં સંખ્યા લખો, બાકીનાં આપોઆપ ભરાશે.', 'Type a number in any box and the others fill themselves.')}></p>
            <div class="fields">${BASES.map(([base, name]) => `<div><label for="base${base}">${name}</label><input type="text" id="base${base}" data-base="${base}" autocomplete="off" autocapitalize="off" spellcheck="false"></div>`).join('')}</div>
            <p class="warn" id="baseError" role="alert"></p>
        </div>`;
    root.addEventListener('input', event => {
        const { base } = event.target.dataset;
        const prefix = BASES.find(item => item[0] === base)[2];
        let text = latinDigits(event.target.value).replace(/[\s,_]/g, '');
        const negative = text.startsWith('-');
        text = text.replace(/^-/, '');
        const valid = text === '' || DIGITS[base].test(text);
        say($('#baseError', root), valid ? '' : 'આ પદ્ધતિમાં આવો અંક હોતો નથી.', valid ? '' : 'That digit does not exist in this number system.');
        // BigInt keeps every digit of long numbers
        const value = valid && text ? BigInt(prefix + text) * (negative ? -1n : 1n) : null;
        root.querySelectorAll('input').forEach(input => {
            if (input !== event.target) input.value = value === null ? '' : value.toString(Number(input.dataset.base)).toUpperCase();
        });
    });
}
