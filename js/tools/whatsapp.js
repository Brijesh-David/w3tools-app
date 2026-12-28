import { $, L, say, latinDigits, copyText } from '../core.js';

// Returns the full number without +, or '' when it cannot be right
export function fullNumber(text, country) {
    let digits = latinDigits(text).replace(/[\s().-]/g, '');
    if (/^(\+|00)\d{8,15}$/.test(digits)) return digits.replace(/^(\+|00)/, '');
    if (!/^\d+$/.test(digits)) return '';
    digits = digits.replace(/^0+/, '');
    if (country === '91') {
        if (/^91\d{10}$/.test(digits)) return digits;
        return /^[6-9]\d{9}$/.test(digits) ? `91${digits}` : '';
    }
    return digits.length >= 6 && digits.length + country.length <= 15 ? country + digits : '';
}

export function mount(root) {
    root.innerHTML = `
        <div class="panel">
            <div class="fields">
                <div><label for="waCountry" ${L('દેશનો code', 'Country code')}></label><input type="text" inputmode="numeric" id="waCountry" value="91" maxlength="4"></div>
                <div><label for="waNumber" ${L('મોબાઇલ નંબર', 'Mobile number')}></label><input type="tel" id="waNumber" autocomplete="off" placeholder="98765 43210"></div>
            </div>
            <div style="margin-top:1rem"><label for="waText" ${L('સંદેશો (ન લખો તો ચાલે)', 'Message (optional)')}></label><textarea id="waText" rows="4"></textarea></div>
            <p class="warn" id="waError" role="alert"></p>
            <div class="buttons"><button id="waOpen" ${L('WhatsApp ખોલો', 'Open WhatsApp')}></button><button class="second" id="waCopy" ${L('Link copy કરો', 'Copy link')}></button></div>
            <p class="note" ${L('નંબર contacts માં સચવાતો નથી. બટન દબાવશો ત્યારે જ નંબર અને સંદેશો WhatsApp ને જાય છે.', 'The number is not saved in your contacts. The number and message go to WhatsApp only when you press the button.')}></p>
        </div>`;
    const el = id => $(`#${id}`, root);
    function link() {
        const number = fullNumber(el('waNumber').value, latinDigits(el('waCountry').value).replace(/\D/g, ''));
        say(el('waError'), number ? '' : 'બરાબર મોબાઇલ નંબર લખો.', number ? '' : 'Enter a valid mobile number.');
        const text = el('waText').value.trim();
        return number ? `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ''}` : '';
    }
    el('waOpen').addEventListener('click', () => { const url = link(); if (url) window.open(url, '_blank', 'noopener'); });
    el('waCopy').addEventListener('click', () => { const url = link(); if (url) copyText(el('waCopy'), url); });
    root.addEventListener('input', () => say(el('waError'), '', ''));
}
