import { $, L, say, latinDigits, copyText } from '../core.js';

const GU = 'શૂન્ય એક બે ત્રણ ચાર પાંચ છ સાત આઠ નવ દસ અગિયાર બાર તેર ચૌદ પંદર સોળ સત્તર અઢાર ઓગણીસ વીસ એકવીસ બાવીસ ત્રેવીસ ચોવીસ પચ્ચીસ છવ્વીસ સત્તાવીસ અઠ્ઠાવીસ ઓગણત્રીસ ત્રીસ એકત્રીસ બત્રીસ તેત્રીસ ચોત્રીસ પાંત્રીસ છત્રીસ સાડત્રીસ આડત્રીસ ઓગણચાળીસ ચાળીસ એકતાળીસ બેતાળીસ તેતાળીસ ચુંમાળીસ પિસ્તાળીસ છેતાળીસ સુડતાળીસ અડતાળીસ ઓગણપચાસ પચાસ એકાવન બાવન ત્રેપન ચોપન પંચાવન છપ્પન સત્તાવન અઠ્ઠાવન ઓગણસાઠ સાઠ એકસઠ બાસઠ ત્રેસઠ ચોસઠ પાંસઠ છાસઠ સડસઠ અડસઠ અગણોસિત્તેર સિત્તેર એકોતેર બોતેર તોતેર ચુમોતેર પંચોતેર છોતેર સિત્યોતેર ઇઠ્યોતેર ઓગણાએંસી એંસી એક્યાસી બ્યાસી ત્યાસી ચોર્યાસી પંચાસી છ્યાસી સત્યાસી અઠ્યાસી નેવ્યાસી નેવું એકાણું બાણું ત્રાણું ચોરાણું પંચાણું છન્નું સત્તાણું અઠ્ઠાણું નવ્વાણું'.split(' ');
const GU_HUNDREDS = ['', 'એકસો', 'બસો', 'ત્રણસો', 'ચારસો', 'પાંચસો', 'છસો', 'સાતસો', 'આઠસો', 'નવસો'];
const EN = 'Zero One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve Thirteen Fourteen Fifteen Sixteen Seventeen Eighteen Nineteen'.split(' ');
const EN_TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

const small = {
    gu: number => GU[number],
    en: number => number < 20 ? EN[number] : EN_TENS[Math.floor(number / 10)] + (number % 10 ? ` ${EN[number % 10]}` : '')
};
const UNITS = { gu: ['કરોડ', 'લાખ', 'હજાર'], en: ['Crore', 'Lakh', 'Thousand'] };

export function toWords(number, language) {
    if (number === 0) return small[language](0);
    const parts = [];
    // Gujarati counts on with અબજ (100 crore); English cheques in India stay with crore
    if (language === 'gu' && number >= 1e9) {
        parts.push(toWords(Math.floor(number / 1e9), 'gu'), 'અબજ');
        number %= 1e9;
    }
    [10000000, 100000, 1000].forEach((size, index) => {
        const count = Math.floor(number / size);
        if (count) parts.push(toWords(count, language), UNITS[language][index]);
        number %= size;
    });
    const hundreds = Math.floor(number / 100);
    if (hundreds) parts.push(language === 'gu' ? GU_HUNDREDS[hundreds] : `${EN[hundreds]} Hundred`);
    if (number % 100) parts.push(small[language](number % 100));
    return parts.join(' ');
}

export function amountInWords(rupees, paise, language) {
    if (language === 'gu') return `${rupees || !paise ? `${toWords(rupees, 'gu')} રૂપિયા` : ''}${rupees && paise ? ' અને ' : ''}${paise ? `${toWords(paise, 'gu')} પૈસા` : ''} પૂરા`;
    return `${rupees || !paise ? `Rupees ${toWords(rupees, 'en')}` : ''}${rupees && paise ? ' and ' : ''}${paise ? `${toWords(paise, 'en')} Paise` : ''} Only`;
}

export function mount(root) {
    root.innerHTML = `
        <div class="panel">
            <label for="wordsAmount" ${L('રકમ (રૂપિયા)', 'Amount (rupees)')}></label>
            <input type="text" inputmode="decimal" id="wordsAmount" value="125000" autocomplete="off">
            <p class="warn" id="wordsError" role="alert"></p>
        </div>
        ${[['Gu', 'ગુજરાતીમાં', 'In Gujarati'], ['En', 'English માં', 'In English']].map(([id, gu, en]) => `
        <div class="panel"><h2 ${L(gu, en)}></h2><p class="words" id="words${id}" lang="${id.toLowerCase()}" aria-live="polite"></p>
            <div class="buttons"><button class="second" data-copy="words${id}" ${L('Copy કરો', 'Copy')}></button></div></div>`).join('')}`;
    function update() {
        const match = latinDigits($('#wordsAmount', root).value).replace(/[,\s₹]/g, '').match(/^(\d{1,12})(?:\.(\d{1,2})\d*)?$/);
        say($('#wordsError', root), match ? '' : 'બરાબર રકમ લખો, જેમ કે 1,25,000 અથવા 99.50', match ? '' : 'Enter a valid amount, such as 1,25,000 or 99.50');
        const rupees = match ? Number(match[1]) : 0, paise = match ? Number((match[2] || '').padEnd(2, '0')) : 0;
        $('#wordsGu', root).textContent = match ? amountInWords(rupees, paise, 'gu') : '';
        $('#wordsEn', root).textContent = match ? amountInWords(rupees, paise, 'en') : '';
    }
    root.addEventListener('input', update);
    root.addEventListener('click', event => {
        const button = event.target.closest('[data-copy]');
        if (button) copyText(button, $(`#${button.dataset.copy}`, root).textContent);
    });
    update();
}
