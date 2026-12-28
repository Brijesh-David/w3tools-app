import { $, L, t, onLang, parseNumber, formatNumber } from '../core.js';

const SUMS = [
    { gu: 'કોઈ રકમના ટકા', en: 'Percent of an amount', a: ['ટકા (%)', 'Percent (%)', 15], b: ['રકમ', 'Amount', 2000], make: (a, b) => [a * b / 100, ''] },
    { gu: 'કેટલા ટકા થયા? (પરિણામ)', en: 'What percent is it? (marks)', a: ['મેળવેલા ગુણ', 'Marks scored', 432], b: ['કુલ ગુણ', 'Total marks', 600], make: (a, b) => b === 0 ? null : [a / b * 100, '%'] },
    { gu: 'કેટલા ટકા વધ્યું કે ઘટ્યું?', en: 'How much did it rise or fall?', a: ['પહેલાં', 'Before', 80], b: ['હવે', 'Now', 100], make: (a, b) => a === 0 ? null : [Math.abs(b - a) / Math.abs(a) * 100, '%', b >= a ? ['વધ્યું', 'rise'] : ['ઘટ્યું', 'fall']] },
    { gu: 'વળતર પછીની કિંમત', en: 'Price after a discount', a: ['મૂળ કિંમત', 'Original price', 1500], b: ['વળતર (%)', 'Discount (%)', 20], make: (a, b) => [a * (100 - b) / 100, ''] }
];

export function mount(root) {
    root.innerHTML = SUMS.map((sum, index) => `
        <div class="panel"><h2 ${L(sum.gu, sum.en)}></h2><div class="fields">
            ${['a', 'b'].map(part => `<div><label for="percent${index}${part}" ${L(sum[part][0], sum[part][1])}></label><input type="text" inputmode="decimal" id="percent${index}${part}" value="${sum[part][2]}" autocomplete="off"></div>`).join('')}
            <p class="big" id="percentOut${index}" aria-live="polite"></p></div></div>`).join('');
    function update() {
        SUMS.forEach((sum, index) => {
            const [a, b] = ['a', 'b'].map(part => parseNumber($(`#percent${index}${part}`, root).value));
            const result = Number.isNaN(a + b) ? null : sum.make(a, b);
            $(`#percentOut${index}`, root).textContent = result ? `${formatNumber(Number(result[0].toFixed(2)))}${result[1]}${result[2] ? ` ${t(...result[2])}` : ''}` : '–';
        });
    }
    root.addEventListener('input', update);
    onLang(update);
    update();
}
