// Finds the lines of a page by looking at its ink, and the questions by their numbers. Places are in points from the top left.
import { drawPage } from './pdf.js';

const DPI = 110, POINTS = 72 / DPI;
const NUMBER = /^[(\[]?\s*[0-9૦-૯०-९]{1,3}\s*[.)\]](?![0-9૦-૯०-९])/, CHOICE = /^[(\[]?\s*([A-Ha-h]|[ivxIVX]{1,4}|[અબકડ]|[क-घ])\s*[.)\]]/;
const HEADING = /^(section|question|q\s*[.\-]|પ્રશ્ન\s*[-–—]?\s*[0-9૦-૯]|प्रश्न\s*[-–—]?\s*[0-9०-९]|વિભાગ|विभाग|[[(]\s*विभाग|[•●▪*\uf0b7\uf0a7])/i;

// Dark dots of a canvas: paper that is grey or yellowish on a scan does not count as ink
function readInk(canvas) {
    const { width, height } = canvas, { data } = canvas.getContext('2d').getImageData(0, 0, width, height), light = new Uint8Array(width * height), counts = new Uint32Array(256);
    for (let index = 0; index < light.length; index++) counts[light[index] = (data[index * 4] * 3 + data[index * 4 + 1] * 6 + data[index * 4 + 2]) / 10]++;
    let paper = 255;
    for (let shade = 128; shade < 256; shade++) if (counts[shade] >= counts[paper]) paper = shade;
    const limit = Math.max(70, paper - 65);
    return { width, height, dark: light.map(shade => shade < limit ? 1 : 0) };
}

// Rows of ink between two columns, as [top, bottom] in dots
function findRows({ width, height, dark }, from, to, skip) {
    const rows = [], least = Math.max(1, Math.round((to - from) * 0.0012));
    let start = -1;
    for (let y = Math.round(height * 0.01); y <= height; y++) {
        let ink = 0;
        if (y < height * 0.99) for (let x = from; x < to; x++) if (dark[y * width + x] && !skip?.[x]) ink++;
        if (ink >= least) { if (start < 0) start = y; } else if (start >= 0) { rows.push([start, y]); start = -1; }
    }
    // Dots, lower signs and underlines belong to the line they nearly touch
    const merged = [];
    for (const row of rows) {
        const before = merged.at(-1), gap = before ? row[0] - before[1] : Infinity;
        if (gap <= 1 || (gap <= 5 && (row[1] - row[0] <= 4 || before[1] - before[0] <= 4))) before[1] = row[1];
        else merged.push(row);
    }
    return merged.filter(([top, bottom]) => bottom - top > 2);
}
function findEdges({ width, dark }, [top, bottom], from, to) {
    let left = to, right = from;
    for (let y = top; y < bottom; y++) {
        for (let x = from; x < left; x++) if (dark[y * width + x]) { left = x; break; }
        for (let x = to - 1; x > right; x--) if (dark[y * width + x]) { right = x; break; }
    }
    return [left, right + 1];
}
// A frame around the whole page would make it one piece, so its upright lines are left out of the count
function uprights({ width, height, dark }, from, to) {
    const skip = new Uint8Array(width);
    for (let x = from; x < to; x++) {
        let run = 0;
        for (let y = 0; y < height && !skip[x]; y++) { run = dark[y * width + x] ? run + 1 : 0; if (run > height * 0.3) skip[x] = 1; }
    }
    return skip.map((value, x) => value || skip[x - 1] || skip[x + 1] ? 1 : 0);
}

const middleOf = numbers => [...numbers].sort((a, b) => a - b)[Math.floor(numbers.length / 2)] || 0;

// way: 'auto' for real lines, or a number for that many equal parts (moved a little so that no letter is cut)
export async function readPage(pdf, number, columns, way) {
    const { canvas, width, height } = await drawPage(pdf, number, DPI), ink = readInk(canvas), scale = width / canvas.width, side = Math.round(canvas.width * 0.012);
    const page = await pdf.getPage(number), viewport = page.getViewport({ scale: 1 });
    const words = way === 'auto' ? (await page.getTextContent()).items.filter(item => item.str?.trim()).map(item => {
        const [x, y] = viewport.convertToViewportPoint(item.transform[4], item.transform[5]);
        return { x, y: y - Math.hypot(item.transform[2], item.transform[3]) * 0.3, text: item.str, font: item.fontName };
    }) : [];
    const parts = [];
    let inked = false;
    for (let column = 0; column < columns; column++) {
        const from = column === 0 ? side : Math.round(canvas.width * column / columns), to = column === columns - 1 ? canvas.width - side : Math.round(canvas.width * (column + 1) / columns);
        let rows = findRows(ink, from, to);
        if (rows.some(([top, bottom]) => bottom - top > ink.height * 0.45)) rows = findRows(ink, from, to, uprights(ink, from, to));
        if (way !== 'auto' && rows.length) rows = equalParts(ink, rows, from, to, way);
        const lines = rows.map(row => {
            const [left, right] = findEdges(ink, row, from, to), top = row[0] * POINTS, bottom = row[1] * POINTS;
            const inside = words.filter(word => word.y > top - 1 && word.y < bottom + 1 && word.x >= from * scale - 2 && word.x < to * scale).sort((a, b) => a.x - b.x);
            return { top, bottom, left: left * scale, right: right * scale, text: inside.map(word => word.text).join(' ').replace(/^(\S{1,4})\s+([.)\]])/, '$1$2').trim(), font: inside.find(word => word.text.trim().length > 3)?.font };
        // A lone number at the foot or head of the page is its page number
        }).filter(line => way !== 'auto' || !(/^[-–\s]*[0-9૦-૯०-९]{1,4}[-–\s]*$/.test(line.text) && (line.top > height * 0.9 || line.bottom < height * 0.08)));
        if (lines.length === 0) continue;
        inked = true;
        const left = Math.min(...lines.map(line => line.left)), right = Math.max(...lines.map(line => line.right));
        const kinds = way === 'auto' ? sortLines(lines) : lines.map(() => 'part');
        let block = -1;
        lines.forEach((line, index) => {
            if (kinds[index] !== 'more' || index === 0) block++;
            const above = index ? line.top - lines[index - 1].bottom : 3, below = index < lines.length - 1 ? lines[index + 1].top - line.bottom : 3, edge = way === 'auto' ? 1.5 : 0.7;
            parts.push({
                key: `${way}${columns}:${number}:${column}:${index}`, page: number, column, block: `${column}:${block}`, kind: kinds[index], text: line.text.slice(0, 80),
                goesOn: kinds[index] === 'rest' && CHOICE.test(line.text), // only a choice such as (B) or (ii) surely belongs to the page before
                top: line.top - Math.min(edge, above / 2), bottom: line.bottom + Math.min(edge, below / 2), left: left - 1.5, right: right + 1.5
            });
        });
    }
    return { width, height, parts, scanned: way === 'auto' && inked && words.length === 0 };
}

// question: starts a question; heading: starts something else; more: goes on with what is above
function sortLines(lines) {
    const gaps = lines.slice(1).map((line, index) => line.top - lines[index].bottom), usual = middleOf(gaps), tight = [...gaps].sort((a, b) => a - b)[Math.floor(gaps.length * 0.2)] || 0, readable = lines.filter(line => line.text).length > lines.length / 2;
    const edge = Math.min(...lines.map(line => line.left)), end = Math.max(...lines.map(line => line.right));
    let start = null, asks = false;
    return lines.map((line, index) => {
        const gap = index ? gaps[index - 1] : Infinity;
        let kind = 'more';
        if (NUMBER.test(line.text)) kind = 'question';
        // On a scan nothing can be read, but the number of a question stands out to the left of its other lines
        else if (!readable && lines[index + 1]?.left > line.left + 8 && line.right - line.left > 60 && (!asks || line.left < lines[index - 1].left - 8)) kind = 'question';
        else if (HEADING.test(line.text)) kind = 'heading';
        else if (CHOICE.test(line.text)) kind = index ? 'more' : 'rest';
        else if (!start) kind = readable && line.text ? 'rest' : 'heading';
        else if (asks && /^[(\[]/.test(line.text) && line.left - edge > 60 && Math.abs(line.left - edge - end + line.right) < 14) kind = 'heading';
        // Below a question: a line in the middle of the page, or one at the edge after a wide gap, is the next heading. A formula is not.
        else if (asks && line.text.length > 14 && gap > Math.max(tight * 1.6, tight + 3) && (line.left < start.left + 4 || (line.left - edge > 60 && Math.abs(line.left - edge - end + line.right) < 14))) kind = 'heading';
        else if (line.left < start.left - 5 || gap > Math.max(usual * 1.7, usual + 4)) kind = 'heading';
        if (kind !== 'more') { start = line; asks = kind === 'question'; }
        return kind;
    });
}

function equalParts(ink, rows, from, to, count) {
    const top = Math.max(0, rows[0][0] - 1), bottom = Math.min(ink.height, rows.at(-1)[1] + 1), size = (bottom - top) / count, cuts = [top];
    for (let part = 1; part < count; part++) {
        const wanted = top + part * size;
        let best = Math.round(wanted), least = Infinity;
        for (let y = Math.round(wanted - size * 0.45); y <= wanted + size * 0.45; y++) {
            let dots = 0;
            for (let x = from; x < to; x++) dots += ink.dark[y * ink.width + x];
            const cost = dots * 4 + Math.abs(y - wanted) * 0.2;
            if (cost < least) { least = cost; best = y; }
        }
        if (best > cuts.at(-1) + 2) cuts.push(best);
    }
    cuts.push(bottom);
    // Parts without any ink are of no use
    return cuts.slice(1).map((end, index) => [cuts[index], end]).filter(([start, end]) => { for (let index = start * ink.width; index < end * ink.width; index++) if (ink.dark[index]) return true; return false; });
}
