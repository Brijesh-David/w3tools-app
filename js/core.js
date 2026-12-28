// Helpers shared by every tool: two languages, saved data, downloads and script loading

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

export const escapeHtml = text => String(text).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

/* ---------- Gujarati and English ---------- */
export const lang = () => document.documentElement.lang;
export const t = (gu, en) => lang() === 'gu' ? gu : en;

// For templates: <h2 ${L('ઉંમર', 'Age')}></h2>, and LA for attributes such as placeholder
export const L = (gu, en) => `data-gu="${escapeHtml(gu)}" data-en="${escapeHtml(en)}"`;
export const LA = (name, gu, en) => `data-attr="${name}" data-attr-gu="${escapeHtml(gu)}" data-attr-en="${escapeHtml(en)}"`;

export function applyLang(root = document) {
    $$('[data-gu]', root).forEach(el => { el.textContent = el.dataset[lang()]; });
    $$('[data-attr]', root).forEach(el => { el.setAttribute(el.dataset.attr, lang() === 'gu' ? el.dataset.attrGu : el.dataset.attrEn); });
}

// Shows a message that also follows a later change of language
export function say(el, gu, en) {
    el.dataset.gu = gu;
    el.dataset.en = en;
    el.textContent = t(gu, en);
}

const langListeners = [];
export const onLang = listener => langListeners.push(listener);
export function setLang(value) {
    document.documentElement.lang = value;
    applyLang();
    langListeners.forEach(listener => listener());
}

// An error whose message can be shown to the user in both languages
export class UserError extends Error {
    constructor(gu, en) { super(en); this.gu = gu; this.en = en; }
}

/* ---------- Saved data (this browser only) ---------- */
export const store = {
    get(key, fallback) {
        try { return JSON.parse(localStorage.getItem(`w3tools.${key}`)) ?? fallback; } catch { return fallback; }
    },
    set(key, value) {
        try { localStorage.setItem(`w3tools.${key}`, JSON.stringify(value)); return true; } catch { return false; }
    }
};

/* ---------- Numbers ---------- */
// Whole numbers are shown in full, others with a limited number of digits
export const formatNumber = (value, digits = 10) => new Intl.NumberFormat('en-IN', { maximumSignificantDigits: Number.isSafeInteger(value) ? 16 : digits }).format(value);
export const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
export const latinDigits = text => String(text).replace(/[૦-૯]/g, d => d.charCodeAt(0) - 0x0AE6);

// Reads what a person typed: Gujarati digits, commas and spaces are all fine
export function parseNumber(text) {
    const plain = latinDigits(text).replace(/[,\s₹]/g, '');
    return /^-?(\d+\.?\d*|\.\d+)$/.test(plain) ? Number(plain) : NaN;
}
export const formatMoney = value => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(value);
export const factRows = facts => facts.map(([name, value]) => `<tr><th scope="row">${escapeHtml(name)}</th><td>${escapeHtml(value)}</td></tr>`).join('');

/* ---------- Files ---------- */
export async function copyText(button, text) {
    const { gu, en } = button.dataset;
    let done = true;
    try { await navigator.clipboard.writeText(text); } catch { done = false; }
    if (done) say(button, 'Copy થયું ✓', 'Copied ✓');
    else say(button, 'Copy ન થયું', 'Could not copy');
    clearTimeout(button.copyTimer);
    button.copyLabel ??= [gu, en];
    button.copyTimer = setTimeout(() => say(button, ...button.copyLabel), 1500);
}

export function download(data, fileName, type = 'text/plain;charset=utf-8') {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type }));
    link.download = fileName;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}

export const safeFileName = name => name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').trim().slice(0, 100) || 'file';

const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, value) => {
    for (let bit = 0; bit < 8; bit++) value = (value >>> 1) ^ (0xEDB88320 & -(value & 1));
    return value;
});
function crc32(bytes) {
    let crc = ~0;
    for (let index = 0; index < bytes.length; index++) crc = (crc >>> 8) ^ CRC_TABLE[(crc ^ bytes[index]) & 255];
    return ~crc >>> 0;
}

// A plain ZIP without compression: files are { name, text } or { name, data } with bytes
export function makeZip(files) {
    const encoder = new TextEncoder();
    const parts = [], directory = [];
    let offset = 0;
    for (const { name, text, data = encoder.encode(text) } of files) {
        const nameBytes = encoder.encode(name);
        const common = new DataView(new ArrayBuffer(26));
        common.setUint16(0, 20, true);
        common.setUint16(2, 0x0800, true); // names are UTF-8
        common.setUint16(8, 0x21, true); // 1 January 1980
        common.setUint32(10, crc32(data), true);
        common.setUint32(14, data.length, true);
        common.setUint32(18, data.length, true);
        common.setUint16(22, nameBytes.length, true);
        const ending = new DataView(new ArrayBuffer(14));
        ending.setUint32(10, offset, true);
        parts.push(new Uint8Array([0x50, 0x4B, 3, 4]), common, nameBytes, data);
        directory.push(new Uint8Array([0x50, 0x4B, 1, 2, 20, 0]), common, ending, nameBytes);
        offset += 30 + nameBytes.length + data.length;
    }
    const size = directory.reduce((sum, part) => sum + part.byteLength, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054B50, true);
    end.setUint16(8, files.length, true);
    end.setUint16(10, files.length, true);
    end.setUint32(12, size, true);
    end.setUint32(16, offset, true);
    return new Blob([...parts, ...directory, end], { type: 'application/zip' });
}

/* ---------- Large libraries, loaded only by the tools that need them ---------- */
// On the very first visit, wait until the service worker is in charge so that it keeps these files for offline use
const offlineReady = !navigator.serviceWorker || navigator.serviceWorker.controller ? Promise.resolve() : new Promise(resolve => {
    navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true });
    setTimeout(resolve, 5000);
});
const loads = {};
export function loadScript(url) {
    return loads[url] ??= offlineReady.then(() => new Promise((resolve, reject) => {
        const tag = document.createElement('script');
        tag.src = url;
        tag.onload = resolve;
        tag.onerror = () => {
            delete loads[url];
            tag.remove();
            reject(new UserError('Tool નો જરૂરી ભાગ download ન થયો. Internet તપાસીને ફરી પ્રયત્ન કરો.', 'A part of this tool could not be downloaded. Check your internet connection and try again.'));
        };
        document.head.append(tag);
    }));
}
