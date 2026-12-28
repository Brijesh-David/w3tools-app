import { $, L, t, say, onLang, parseNumber, formatMoney, factRows } from '../core.js';

export function monthlyPayment(loan, yearlyRate, months) {
    const rate = yearlyRate / 1200;
    return rate === 0 ? loan / months : loan * rate / (1 - (1 + rate) ** -months);
}

export function mount(root) {
    root.innerHTML = `
        <div class="panel">
            <div class="fields">
                <div><label for="emiLoan" ${L('લોનની રકમ (₹)', 'Loan amount (₹)')}></label><input type="text" inputmode="decimal" id="emiLoan" value="5,00,000" autocomplete="off"></div>
                <div><label for="emiRate" ${L('વ્યાજ દર (વર્ષે %)', 'Interest rate (% per year)')}></label><input type="text" inputmode="decimal" id="emiRate" value="9" autocomplete="off"></div>
                <div><label for="emiYears" ${L('કેટલાં વર્ષ?', 'How many years?')}></label><input type="text" inputmode="decimal" id="emiYears" value="5" autocomplete="off"></div>
            </div>
            <p class="warn" id="emiError" role="alert"></p>
        </div>
        <div class="panel" id="emiResult" aria-live="polite">
            <h2 ${L('દર મહિનાનો હપતો', 'Monthly instalment')}></h2>
            <p class="big" id="emiMain"></p>
            <table class="facts"><tbody id="emiFacts"></tbody></table>
            <p class="note" ${L('Bank ની fee અને વીમો આમાં ગણ્યાં નથી.', 'Bank fees and insurance are not included.')}></p>
        </div>`;
    function update() {
        const [loan, rate, years] = ['emiLoan', 'emiRate', 'emiYears'].map(id => parseNumber($(`#${id}`, root).value));
        const months = Math.round(years * 12);
        const valid = loan > 0 && rate >= 0 && rate <= 100 && months >= 1 && months <= 600;
        say($('#emiError', root), valid ? '' : 'ત્રણે ખાનામાં બરાબર સંખ્યા લખો (50 વર્ષ સુધી).', valid ? '' : 'Enter a valid number in all three boxes (up to 50 years).');
        $('#emiResult', root).hidden = !valid;
        if (!valid) return;
        const monthly = monthlyPayment(loan, rate, months), total = monthly * months;
        $('#emiMain', root).textContent = formatMoney(Math.round(monthly));
        $('#emiFacts', root).innerHTML = factRows([
            [t('લોન', 'Loan'), formatMoney(loan)], [t('કુલ વ્યાજ', 'Total interest'), formatMoney(Math.round(total - loan))],
            [t('કુલ ચૂકવવાના', 'Total to pay'), formatMoney(Math.round(total))], [t('હપતા', 'Instalments'), months]
        ]);
    }
    root.addEventListener('input', update);
    onLang(update);
    update();
}
