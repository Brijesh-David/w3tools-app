import { $, L, t, say, onLang, parseNumber, formatMoney, formatNumber, factRows } from '../core.js';

export function gst(amount, rate, included) {
    const base = included ? amount * 100 / (100 + rate) : amount;
    return { base, tax: base * rate / 100, total: base * (100 + rate) / 100 };
}

export function mount(root) {
    root.innerHTML = `
        <div class="panel">
            <div class="fields">
                <div><label for="gstAmount" ${L('રકમ (₹)', 'Amount (₹)')}></label><input type="text" inputmode="decimal" id="gstAmount" value="1000" autocomplete="off"></div>
                <div><label for="gstRate" ${L('GST દર (%)', 'GST rate (%)')}></label><input type="text" inputmode="decimal" id="gstRate" value="18" autocomplete="off"></div>
                <div><label for="gstMode" ${L('આ રકમમાં GST', 'In this amount, GST is')}></label><select id="gstMode"><option value="add" ${L('ઉમેરવાનો બાકી છે', 'not included yet')}></option><option value="in" ${L('આવી ગયો છે', 'already included')}></option></select></div>
            </div>
            <div class="buttons">${[5, 18, 40].map(rate => `<button class="second" data-rate="${rate}">${rate}%</button>`).join('')}</div>
            <p class="warn" id="gstError" role="alert"></p>
        </div>
        <div class="panel" id="gstResult" aria-live="polite">
            <h2 ${L('કુલ રકમ', 'Total')}></h2><p class="big" id="gstMain"></p>
            <table class="facts"><tbody id="gstFacts"></tbody></table>
            <p class="note" ${L('તમારી વસ્તુનો દર bill કે GST ની site પર તપાસો; દર બદલાતા રહે છે.', 'Check the rate of your item on a bill or the GST site; rates change.')}></p>
        </div>`;
    function update() {
        const amount = parseNumber($('#gstAmount', root).value), rate = parseNumber($('#gstRate', root).value);
        const valid = amount >= 0 && rate >= 0 && rate <= 100;
        say($('#gstError', root), valid ? '' : 'બરાબર રકમ અને દર લખો.', valid ? '' : 'Enter a valid amount and rate.');
        $('#gstResult', root).hidden = !valid;
        if (!valid) return;
        const { base, tax, total } = gst(amount, rate, $('#gstMode', root).value === 'in'), half = `${formatNumber(rate / 2)}%`;
        $('#gstMain', root).textContent = formatMoney(total);
        $('#gstFacts', root).innerHTML = factRows([
            [t('GST વગરની રકમ', 'Amount without GST'), formatMoney(base)], [`GST (${formatNumber(rate)}%)`, formatMoney(tax)],
            [t(`રાજ્યમાં જ વેચાણ: CGST ${half} + SGST ${half}`, `Sale within the state: CGST ${half} + SGST ${half}`), `${formatMoney(tax / 2)} + ${formatMoney(tax / 2)}`]
        ]);
    }
    root.addEventListener('click', event => {
        const { rate } = event.target.dataset;
        if (rate) { $('#gstRate', root).value = rate; update(); }
    });
    root.addEventListener('input', update);
    onLang(update);
    update();
}
