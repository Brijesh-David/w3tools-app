// Drawing one ID card or certificate. Every place and size is in millimetres; letters are in points.
import { t } from './core.js';
import { makeCanvas } from './photo.js';

const POINT = 25.4 / 72, LINE = 1.4; // height of a line of text, in letter sizes
const GOLD = '#f3b33d', INK = '#1a2140';

export const KINDS = {
    wide: { gu: 'ID card, આડું (8.6 × 5.4 cm)', en: 'ID card, wide (8.6 × 5.4 cm)', width: 86, height: 54, dpi: 300, card: true },
    tall: { gu: 'ID card, ઊભું (5.4 × 8.6 cm)', en: 'ID card, tall (5.4 × 8.6 cm)', width: 54, height: 86, dpi: 300, card: true },
    certificate: { gu: 'પ્રમાણપત્ર, આડું A4', en: 'Certificate, wide A4', width: 297, height: 210, dpi: 220 },
    letter: { gu: 'પ્રમાણપત્ર, ઊભું A4', en: 'Certificate, tall A4', width: 210, height: 297, dpi: 220 }
};

const text = (value, x, y, w, size, more) => ({ type: 'text', text: value, x, y, w, size, align: 'center', lines: 1, bold: false, colour: INK, ...more });
const picture = (type, x, y, w, h) => ({ type, x, y, w, h });

// What stands on a card before the person changes anything. A `role` takes its words from a field of the form.
export function firstItems(kind, own, columns, nameColumn, colour) {
    const { width, height, card } = KINDS[kind], name = `{${nameColumn}}`, others = columns.filter(column => column !== nameColumn);
    const white = { colour: '#ffffff' }, left = { align: 'left' }, strong = { bold: true, colour, tint: true };
    if (own) return card
        ? [picture('photo', width * 0.06, height * 0.3, width > height ? 21 : 18, width > height ? 27 : 23), text(name, width * 0.36, height * 0.35, width * 0.6, 11, { ...left, bold: true })]
        : [text(name, width * 0.15, height * 0.45, width * 0.7, 32, { bold: true })];
    if (kind === 'wide') return [
        picture('logo', 2.5, 1.7, 9.6, 9.6), text('', 13, 1.5, 60, 11, { role: 'org', bold: true, ...white }), text('', 13, 7.6, 60, 7, { role: 'address', ...white }),
        text('', 27, 14.8, 56, 8, { role: 'heading', ...left, ...strong }), picture('photo', 3.5, 17.5, 21, 27), text(name, 27, 19, 56, 11, { ...left, bold: true }),
        ...others.slice(0, 5).map((column, index) => text(`${column}: {${column}}`, 27, 25.3 + index * 4.1, index < 4 ? 56 : 30, 7.5, left)),
        picture('sign', 60, 41, 22, 6), text('', 58, 47.2, 26, 7, { role: 'signer' })];
    if (kind === 'tall') return [
        picture('logo', 3, 19.5, 11, 11), text('', 2, 1.5, 50, 10.5, { role: 'org', bold: true, lines: 2, ...white }), text('', 2, 12.4, 50, 6.5, { role: 'address', ...white }),
        text('', 14, 18.3, 26, 8, { role: 'heading', ...strong }), picture('photo', 16.5, 23, 21, 27), text(name, 2, 50.8, 50, 11, { bold: true }),
        ...others.slice(0, 4).map((column, index) => text(`${column}: {${column}}`, 2, 56.8 + index * 4, 50, 7.5)),
        picture('sign', 17, 73.2, 20, 5.3), text('', 12, 78.9, 30, 7, { role: 'signer' })];
    const wide = kind === 'certificate', lead = t('આથી પ્રમાણિત કરવામાં આવે છે કે', 'This is to certify that');
    const place = wide ? { org: [58.5, 25, 180, 26], address: [58.5, 39, 180, 12], heading: [48.5, 54, 200, 40], lead: [48.5, 80, 200, 18], name: [38.5, 91, 220, 34], body: [43.5, 111, 210, 19], foot: 172 }
        : { org: [51, 32, 108, 22], address: [51, 55, 108, 12], heading: [25, 78, 160, 36], lead: [25, 111, 160, 17], name: [25, 123, 160, 30], body: [28, 146, 154, 18], foot: 246 };
    return [
        wide ? picture('logo', 25, 24, 28, 28) : picture('logo', 22, 30, 27, 27), text('', ...place.org, { role: 'org', bold: true, lines: wide ? 1 : 2 }), text('', ...place.address, { role: 'address' }),
        text('', ...place.heading, { role: 'heading', ...strong }), text(lead, ...place.lead), text(name, ...place.name, { bold: true }), text('', ...place.body, { role: 'body', lines: wide ? 4 : 9 }),
        text(`${t('તારીખ', 'Date')}: ${new Date().toLocaleDateString('en-GB')}`, 25, place.foot, 65, 13, left),
        picture('sign', width - 85, place.foot - 19, 50, 18), text('', width - 95, place.foot, 70, 13, { role: 'signer' })];
}

/* ---------- The ready designs ---------- */
function drawDesign(context, kind, colour, mm) {
    const { width, height, card } = KINDS[kind];
    const fill = (style, x, y, w, h) => { context.fillStyle = style; context.fillRect(x * mm, y * mm, w * mm, h * mm); };
    if (card) {
        const band = kind === 'wide' ? 13 : 17;
        fill(colour, 0, 0, width, band);
        fill(GOLD, 0, band, width, 0.7);
        fill(colour, 0, height - 2, width, 2);
        return;
    }
    const frame = (style, inset, thick) => {
        context.strokeStyle = style;
        context.lineWidth = thick * mm;
        context.strokeRect(inset * mm, inset * mm, (width - 2 * inset) * mm, (height - 2 * inset) * mm);
    };
    frame(colour, 9, 3);
    frame(GOLD, 13, 0.8);
    // A kite in every corner
    const kite = (x, y, size, style) => {
        context.fillStyle = style;
        context.beginPath();
        [[0, -size], [size, 0], [0, size], [-size, 0]].forEach(([dx, dy]) => context.lineTo((x + dx) * mm, (y + dy) * mm));
        context.fill();
    };
    for (const x of [13, width - 13]) for (const y of [13, height - 13]) {
        kite(x, y, 9, '#ffffff');
        kite(x, y, 7.5, colour);
        kite(x, y, 3.5, GOLD);
    }
}

/* ---------- Words and pictures ---------- */
// Fills {column} with the person's own value. A line whose columns are all empty is left out.
export function fillText(template, row) {
    let known = 0, filled = 0;
    const result = template.replace(/\{([^{}]+)\}/g, (whole, name) => {
        const value = row[name.trim().normalize('NFC')];
        if (value === undefined) return whole;
        known++;
        if (value) filled++;
        return value;
    });
    return known && !filled ? '' : result;
}

const font = (item, size) => `${item.bold ? 700 : 400} ${size}px "Hind Vadodara", "Noto Sans Gujarati", "Nirmala UI", sans-serif`;
function wrap(context, words, width) {
    const lines = [];
    for (const paragraph of words.split('\n')) {
        let current = '';
        for (const word of paragraph.split(/\s+/).filter(Boolean)) {
            const longer = current ? `${current} ${word}` : word;
            if (current && context.measureText(longer).width > width) { lines.push(current); current = word; }
            else current = longer;
        }
        lines.push(current);
    }
    return lines;
}
function drawText(context, item, words, mm) {
    const width = item.w * mm;
    let size = item.size * POINT * mm, lines;
    // Long names and addresses get smaller letters until they fit
    for (const least = size * 0.35; ; size *= 0.95) {
        context.font = font(item, size);
        lines = wrap(context, words, width);
        if (size <= least || (lines.length <= item.lines && lines.every(line => context.measureText(line).width <= width))) break;
    }
    context.fillStyle = item.colour;
    context.textAlign = item.align;
    const x = item.x * mm + { left: 0, center: width / 2, right: width }[item.align], full = item.size * POINT * mm;
    // A heading that needs less room than it has stays in the middle of its place; long text starts at the top
    const top = item.y * mm + (item.lines <= 2 ? Math.max(0, full * item.lines - size * lines.length) * LINE / 2 : 0);
    lines.forEach((line, index) => context.fillText(line, x, top + size * (index * LINE + 1.03)));
}
function drawPicture(context, item, image, mm) {
    const [x, y, w, h] = [item.x, item.y, item.w, item.h].map(value => value * mm);
    if (item.type === 'photo') {
        if (image) {
            // Fills the frame; what is cut comes mostly from below, so that the face stays
            const scale = Math.max(w / image.width, h / image.height), partWidth = w / scale, partHeight = h / scale;
            context.drawImage(image, (image.width - partWidth) / 2, (image.height - partHeight) * 0.25, partWidth, partHeight, x, y, w, h);
        }
        context.strokeStyle = '#8089a8';
        context.lineWidth = 0.2 * mm;
        context.strokeRect(x, y, w, h);
    } else if (image) {
        const scale = Math.min(w / image.width, h / image.height), width = image.width * scale, height = image.height * scale;
        context.drawImage(image, x + (w - width) / 2, y + (h - height) / 2, width, height);
    }
}

export const itemHeight = item => item.type === 'text' ? item.size * POINT * LINE * item.lines : item.h;

// card: { kind, height, colour, background, items, words(item), logo, sign }
export function drawCard(card, row, photo, dpi) {
    const { width } = KINDS[card.kind], mm = dpi / 25.4, { canvas, context } = makeCanvas(width * mm, card.height * mm);
    if (card.background) context.drawImage(card.background, 0, 0, canvas.width, canvas.height);
    else drawDesign(context, card.kind, card.colour, mm);
    for (const item of card.items) {
        if (item.type === 'text') {
            const words = fillText(card.words(item), row).trim();
            if (words) drawText(context, item, words, mm);
        } else drawPicture(context, item, { photo, logo: card.logo, sign: card.sign }[item.type], mm);
    }
    return canvas;
}

// The canvas does not wait for web fonts by itself
export const loadFonts = () => Promise.all([400, 700].flatMap(weight => ['ક', 'A'].map(letter => document.fonts.load(`${weight} 20px "Hind Vadodara"`, letter)))).catch(() => { /* the phone's own Gujarati font is used */ });
