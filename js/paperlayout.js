// Places the chosen parts of a question bank on screens or sheets, and draws them
import { makeCanvas } from './photo.js';
import { drawPage } from './pdf.js';
import { drawWords } from './pdfstamp.js';

export const SHAPES = { board: { width: 960, height: 540, margin: 14, gap: 22 }, a4: { width: 595.28, height: 841.89, margin: 20, gap: 20 } };
const TITLE = 15; // letter size of the title, in the points of the question bank

// Parts that belong together stay together: a question with its choices, and a heading with the question below it
function group(parts) {
    const groups = [];
    parts.forEach((part, index) => {
        const before = parts[index - 1], joined = before && before.page === part.page && before.column === part.column && part.top - before.bottom < 16 && part.top >= before.bottom - 1;
        const more = part.kind === 'more' || (part.kind === 'rest' && part.goesOn) || (part.kind === 'part' && joined);
        const space = !before ? 0 : joined ? Math.min(part.top - before.bottom, more ? 5 : 8) : more ? 3 : 8;
        const item = { part, space: Math.max(0, space), height: part.bottom - part.top };
        const last = groups.at(-1);
        if (last && (more || (last.heading && heightOf(last.items) < 90))) {
            last.items.push(item);
            if (!more) last.heading = part.kind !== 'question' && part.kind !== 'part';
        } else groups.push({ items: [item], heading: part.kind !== 'question' && part.kind !== 'part' });
    });
    return groups;
}
const heightOf = items => items.reduce((sum, item, index) => sum + item.height + (index ? item.space : 0), 0);

// Lets the groups flow down the columns of as many pages as needed
function flow(groups, room, titleRoom, columns) {
    const spots = [];
    let page = 0, column = 0, y = titleRoom;
    const next = () => { if (++column === columns) { column = 0; page++; } y = page ? 0 : titleRoom; };
    for (const { items } of groups) {
        const top = () => page ? 0 : titleRoom, whole = heightOf(items);
        if (y > top() && y + items[0].space + whole > room && whole <= room * 0.8) next();
        for (const item of items) {
            const space = y > top() ? item.space : 0;
            if (y > top() && y + space + item.height > room) next();
            y += y > top() ? item.space : 0;
            spots.push({ part: item.part, page, column, y, height: item.height });
            y += item.height;
        }
    }
    return { spots, pages: page + 1, fits: groups.every(({ items }) => items.every(item => item.height <= room - titleRoom)) };
}

// Takes up the room that is left at the foot of a page by moving the questions a little apart
function spread(plan, groups, room) {
    const firsts = new Set(groups.map(({ items }) => items[0].part));
    let usual = 12;
    for (let page = 0; page < plan.pages; page++) {
        for (let column = 0; column < plan.columns; column++) {
            const spots = plan.spots.filter(spot => spot.page === page && spot.column === column), starts = spots.filter((spot, index) => index && firsts.has(spot.part));
            if (!starts.length) continue;
            const last = spots.at(-1), extra = Math.max(0, Math.min(usual, (room - last.y - last.height) / starts.length - 0.01));
            if (page < plan.pages - 1) usual = Math.max(3, extra); // the last page looks like the ones before it
            let moved = 0;
            for (const spot of spots) { if (starts.includes(spot)) moved += extra; spot.y += moved; }
        }
    }
}

// The largest letters with which everything fits on the wanted number of screens or sheets.
// A4 with sheets 0: as large as the width of the paper allows, on as many sheets as that takes.
export function arrange(parts, title, shapeName, sheets) {
    const shape = SHAPES[shapeName], wide = shape.width - 2 * shape.margin, high = shape.height - 2 * shape.margin, groups = group(parts);
    // Only what was chosen counts for the width, not the empty edges of the question bank
    const trim = Math.max(0, Math.min(...parts.map(part => (part.inkLeft ?? part.left) - part.left))), content = Math.max(60, ...parts.map(part => (part.inkRight ?? part.right) - part.left - trim));
    const lines = title.trim() ? title.trim().split('\n').length : 0, titleRoom = lines ? lines * TITLE * 1.5 + 5 : 0, largest = shapeName === 'a4' ? 1.6 : Infinity;
    const attempt = (columns, scale) => ({ columns, scale, ...flow(groups, high / scale, titleRoom, columns) });
    const widest = columns => Math.min(largest, (wide - (columns - 1) * shape.gap) / columns / content);
    const search = (columns, pages, low = 0.05) => {
        let top = widest(columns), found = attempt(columns, top);
        if (found.fits && found.pages <= pages) return found;
        found = null;
        for (let round = 0; round < 16; round++) {
            const scale = (low + top) / 2, now = attempt(columns, scale);
            if (now.fits && now.pages <= pages) { low = scale; found = now; } else top = scale;
        }
        return found;
    };
    let best;
    if (!sheets) {
        best = attempt(1, widest(1));
        // Hardly smaller letters can save a sheet that would be nearly empty, or keep a tall table whole
        if (!best.fits) best = search(1, Infinity) || best;
        else if (best.pages > 1) best = search(1, best.pages - 1, best.scale * 0.9) || best;
    } else {
        for (let columns = 1; columns <= (shapeName === 'a4' ? 3 : 5); columns++) {
            const found = search(columns, sheets);
            if (found && (!best || found.scale > best.scale * 1.02)) best = found;
        }
        best ??= attempt(shapeName === 'a4' ? 3 : 5, 0.05);
    }
    if (shapeName === 'a4') spread(best, groups, high / best.scale);
    return { ...best, shape, title: title.trim(), titleRoom, trim, content, columnWidth: (wide - (best.columns - 1) * shape.gap) / best.columns };
}

// Darker letters on white paper. The grey or yellowish paper of a scan becomes white too.
function darken(canvas) {
    const context = canvas.getContext('2d', { willReadFrequently: true }), small = makeCanvas(200, 280);
    small.context.drawImage(canvas, 0, 0, 200, 280);
    const sample = small.context.getImageData(0, 0, 200, 280).data, paper = [0, 1, 2].map(channel => {
        const counts = new Uint32Array(256);
        for (let index = channel; index < sample.length; index += 4) counts[sample[index]]++;
        let best = 255;
        for (let shade = 130; shade < 256; shade++) if (counts[shade] > counts[best]) best = shade;
        return best;
    });
    if (Math.min(...paper) < 248) {
        const image = context.getImageData(0, 0, canvas.width, canvas.height), { data } = image;
        const levels = paper.map(shade => Uint8ClampedArray.from({ length: 256 }, (_, value) => 255 * (value - 25) / (shade * 0.88 - 25)));
        for (let index = 0; index < data.length; index += 4) for (let channel = 0; channel < 3; channel++) data[index + channel] = levels[channel][data[index + channel]];
        context.putImageData(image, 0, 0);
    }
    // Letters laid over themselves get darker, white stays white
    context.globalCompositeOperation = 'multiply';
    context.drawImage(canvas, 0, 0);
}

// Draws one page of a layout: sharpness is in dots per point of the finished page
export async function drawLayout(pdf, plan, only, sharpness, bold) {
    const { shape, scale } = plan, wanted = plan.spots.filter(spot => spot.page === only);
    const { canvas, context } = makeCanvas(shape.width * sharpness, shape.height * sharpness), factor = scale * sharpness, titleRoom = only ? 0 : plan.titleRoom * scale;
    if (only === 0 && plan.title) {
        const words = drawWords(plan.title, { bold: true, centre: true }), size = TITLE * factor / words.em;
        const width = Math.min(words.canvas.width * size, canvas.width - 2 * shape.margin * sharpness), height = width * words.canvas.height / words.canvas.width;
        context.drawImage(words.canvas, (canvas.width - width) / 2, shape.margin * sharpness, width, height);
    }
    // Every page of the question bank is drawn once, as sharp as it will be shown
    for (const source of new Set(wanted.map(spot => spot.part.page))) {
        const drawn = await drawPage(pdf, source, factor * 72, 6000), ratio = drawn.canvas.width / drawn.width;
        if (bold) darken(drawn.canvas);
        // A single column stands in the middle
        const spare = plan.columns === 1 ? Math.max(0, plan.columnWidth - plan.content * scale) / 2 : 0;
        for (const { part, column, y } of wanted.filter(spot => spot.part.page === source)) {
            const left = part.left + plan.trim, width = Math.min(part.right - left, plan.content), height = part.bottom - part.top;
            context.drawImage(drawn.canvas, left * ratio, part.top * ratio, width * ratio, height * ratio,
                (shape.margin + spare + column * (plan.columnWidth + shape.gap)) * sharpness, (shape.margin + y * scale) * sharpness, width * factor, height * factor);
        }
        drawn.canvas.width = 0; // gives the memory back at once
    }
    // A thin line between the columns
    context.fillStyle = '#c3c8da';
    for (let column = 1; column <= Math.max(0, ...wanted.map(spot => spot.column)); column++) {
        context.fillRect(Math.round((shape.margin + column * (plan.columnWidth + shape.gap) - shape.gap / 2) * sharpness), (shape.margin + titleRoom) * sharpness, Math.max(1, sharpness * 0.7), canvas.height - (2 * shape.margin + titleRoom) * sharpness);
    }
    return canvas;
}
