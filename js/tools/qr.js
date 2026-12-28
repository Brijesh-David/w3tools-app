import { $, L, say, loadScript, download, latinDigits, parseNumber } from '../core.js';

const escapeWifi = text => text.replace(/([\\;,:"])/g, '\\$1');
const KINDS = {
    text: { gu: 'Link કે લખાણ', en: 'Link or text', fields: [['text', 'Link કે લખાણ', 'Link or text']], make: v => v.text },
    upi: {
        gu: 'UPI થી પૈસા લેવા', en: 'Receive money by UPI', fields: [['id', 'તમારું UPI ID (જેમ કે name@bank)', 'Your UPI ID (such as name@bank)'], ['name', 'નામ', 'Name'], ['amount', 'રકમ (ખાલી રાખો તો આપનાર લખશે)', 'Amount (empty = the payer decides)'], ['note', 'નોંધ', 'Note']],
        make(v) {
            if (!/^[\w.-]{2,}@[a-z][a-z0-9.-]+$/i.test(v.id)) return '';
            const amount = parseNumber(v.amount);
            if (v.amount && !(amount > 0)) return '';
            const query = [['pa', v.id], ['pn', v.name], ['am', v.amount && amount.toFixed(2)], ['tn', v.note], ['cu', 'INR']].filter(([, value]) => value);
            return `upi://pay?${query.map(([key, value]) => `${key}=${encodeURIComponent(value).replace(/%40/g, '@')}`).join('&')}`;
        }
    },
    wifi: { gu: 'Wi-Fi નો password', en: 'Wi-Fi password', fields: [['name', 'Wi-Fi નું નામ', 'Wi-Fi name'], ['password', 'Password', 'Password']], make: v => v.name ? `WIFI:T:${v.password ? 'WPA' : 'nopass'};S:${escapeWifi(v.name)};${v.password ? `P:${escapeWifi(v.password)};` : ''};` : '' },
    phone: { gu: 'ફોન નંબર', en: 'Phone number', fields: [['number', 'ફોન નંબર', 'Phone number']], make: v => { const number = latinDigits(v.number).replace(/[\s().-]/g, ''); return /^\+?\d{3,15}$/.test(number) ? `tel:${number}` : ''; } }
};

export function mount(root) {
    root.innerHTML = `
        <div class="panel">
            <label for="qrKind" ${L('QR શાના માટે?', 'What is the QR code for?')}></label>
            <select id="qrKind">${Object.entries(KINDS).map(([key, kind]) => `<option value="${key}" ${L(kind.gu, kind.en)}></option>`).join('')}</select>
            ${Object.entries(KINDS).map(([key, kind]) => `<div class="fields" data-kind="${key}" style="margin-top:1rem">${kind.fields.map(([name, gu, en]) => `<div><label for="qr-${key}-${name}" ${L(gu, en)}></label><input type="text" id="qr-${key}-${name}" data-name="${name}" autocomplete="off" autocapitalize="off"></div>`).join('')}</div>`).join('')}
            <div style="margin-top:1rem"><label for="qrTitle" ${L('QR ની નીચે શું લખવું? (ન લખો તો ચાલે)', 'Text under the QR code (optional)')}></label><input type="text" id="qrTitle" maxlength="40" autocomplete="off"></div>
            <p class="note" id="qrNote" role="status"></p>
        </div>
        <div class="panel preview" id="qrResult" hidden>
            <canvas id="qrCanvas" class="qr" role="img" aria-label="QR code"></canvas>
            <div class="buttons"><button id="qrSave" ${L('QR download કરો', 'Download QR code')}></button></div>
            <p class="note" id="qrUpiNote" ${L('છાપતાં પહેલાં એક વાર scan કરી નામ તપાસો, અને ₹1 મોકલી જુઓ.', 'Before printing, scan it once to check the name, and try it with ₹1.')}></p>
        </div>`;
    const el = id => $(`#${id}`, root);
    let ticket = 0;
    async function update() {
        const mine = ++ticket, kind = el('qrKind').value;
        root.querySelectorAll('[data-kind]').forEach(part => { part.hidden = part.dataset.kind !== kind; });
        const inputs = [...root.querySelectorAll(`[data-kind="${kind}"] input`)];
        const text = KINDS[kind].make(Object.fromEntries(inputs.map(input => [input.dataset.name, input.value.trim()])));
        const filled = inputs.some(input => input.value.trim());
        if (!text) el('qrResult').hidden = true;
        el('qrUpiNote').hidden = kind !== 'upi';
        say(el('qrNote'), text ? '' : filled ? 'વિગત હજી અધૂરી કે ખોટી છે.' : 'વિગત લખો એટલે QR બનશે.', text ? '' : filled ? 'The details are not complete or not valid yet.' : 'Fill in the details to make the QR code.');
        if (!text) return;
        try {
            await loadScript('/vendor/qrcode/qrcode.js');
            if (mine !== ticket) return;
            qrcode.stringToBytes = value => [...new TextEncoder().encode(value)];
            const code = qrcode(0, 'M');
            code.addData(text, 'Byte');
            code.make();
            draw(code, el('qrTitle').value.trim());
            el('qrResult').hidden = false; // shown only when the code is ready
        } catch (error) {
            console.error(error);
            el('qrResult').hidden = true;
            say(el('qrNote'), error.gu || 'આટલું લાંબું લખાણ QR માં સમાતું નથી.', error.en && error.gu ? error.en : 'This text is too long for a QR code.');
        }
    }
    function draw(code, title) {
        const count = code.getModuleCount(), cell = Math.max(4, Math.floor(1000 / (count + 8))), side = cell * (count + 8);
        const canvas = el('qrCanvas'), context = canvas.getContext('2d');
        canvas.width = side;
        canvas.height = side + (title ? 90 : 0);
        context.fillStyle = '#fff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.fillStyle = '#000';
        for (let row = 0; row < count; row++) for (let column = 0; column < count; column++) {
            if (code.isDark(row, column)) context.fillRect((column + 4) * cell, (row + 4) * cell, cell, cell);
        }
        if (!title) return;
        context.font = "600 52px 'Hind Vadodara', 'Noto Sans Gujarati', sans-serif";
        context.textAlign = 'center';
        context.fillText(title, side / 2, side + 30, side - 60);
    }
    el('qrSave').addEventListener('click', () => el('qrCanvas').toBlob(blob => download(blob, 'qr.png')));
    root.addEventListener('input', update);
    update();
}
