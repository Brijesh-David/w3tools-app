// Places the chosen parts of a question bank on screens or sheets, and draws them
import { makeCanvas } from './photo.js';
import { drawPage } from './pdf.js';
import { drawWords } from './pdfstamp.js';

export const SHAPES = { board: { width: 960, height: 540, margin: 14, gap: 22 }, a4: { width: 595.28, height: 841.89, margin: 36, gap: 24 } };
const TITLE = 15; // letter size of the title, in the points of the question bank

// Parts that belong together stay together: a question with its choices, and a heading with the question below it
function group(parts) {
    const groups = [];
    parts.forEach((part, index) => {
        const before = parts[index - 1], joined = before && before.page === part.page && before.column === part.column && part.top - before.bottom < 16 && part.top >= before.bottom - 1;
        const more = part.kind === 'more' || part.kind === 'rest' || (part.kind === 'part' && joined);
        const space = !before ? 0 : joined ? Math.min(part.top - before.bottom, more ? 5 : 8) : more ? 3 : 8;
        const item = { part, space: Math.max(0, space), height: part.bottom - part.top };
        const last = groups.at(-1);
        if (last && (more || last.heading)) {
            last.items.push(item);
            if (!more) last.heading = part.kind === 'heading';
        } else groups.push({ items: [item], heading: part.kind === 'heading' });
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

// Board: the largest letters with which everything fits on the wanted number of screens. A4: letters of normal size.
export function arrange(parts, title, shapeName, screens, size = 1) {
    const shape = SHAPES[shapeName], wide = shape.width - 2 * shape.margin, high = shape.height - 2 * shape.margin;
    const groups = group(parts), content = Math.max(60, ...parts.map(part => part.right - part.left)), lines = title.trim() ? title.trim().split('\n').length : 0, titleRoom = lines ? lines * TITLE * 1.5 + 5 : 0;
    const attempt = (columns, scale) => ({ columns, scale, ...flow(groups, high / scale, titleRoom, columns) });
    const widest = columns => (wide - (columns - 1) * shape.gap) / columns / content;
    let best;
    if (shapeName === 'a4') {
        const columns = size < 0.8 ? 2 : 1;
        best = attempt(columns, Math.min(widest(columns), size * 1.05));
    } else {
        for (let columns = 1; columns <= 5; columns++) {
            let low = 0.05, top = widest(columns), found = attempt(columns, top);
            if (!(found.fits && found.pages <= screens)) {
                found = null;
                for (let round = 0; round < 16; round++) {
                    const scale = (low + top) / 2, now = attempt(columns, scale);
                    if (now.fits && now.pages <= screens) { low = scale; found = now; } else top = scale;
                }
            }
            if (found && (!best || found.scale > best.scale * 1.02)) best = found;
        }
        best ??= attempt(5, 0.05);
    }
    const columnWidth = (wide - (best.columns - 1) * shape.gap) / best.columns;
    return { ...best, shape, title: title.trim(), titleRoom, content, columnWidth };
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

// Draws the pages of a layout one after the other: sharpness is in dots per point of the finished page
export async function drawLayout(pdf, plan, sharpness, { bold, only, each }) {
    const sheets = new Map(), { shape, scale } = plan;
    const wanted = plan.spots.filter(spot => only === undefined || spot.page === only);
    const sheet = page => {
        if (!sheets.has(page)) {
            const made = makeCanvas(shape.width * sharpness, shape.height * sharpness);
            if (page === 0 && plan.title) {
                const { canvas, em } = drawWords(plan.title, { bold: true, centre: true }), size = TITLE * scale * sharpness / em, width = Math.min(canvas.width * size, made.canvas.width - 2 * shape.margin * sharpness), height = width * canvas.height / canvas.width;
                made.context.drawImage(canvas, (made.canvas.width - width) / 2, shape.margin * sharpness, width, height);
            }
            sheets.set(page, made);
        }
        return sheets.get(page);
    };
    if (only !== undefined) sheet(only); else for (let page = 0; page < plan.pages; page++) sheet(page);
    // Every page of the question bank is drawn once, as sharp as it will be shown
    const numbers = [...new Set(wanted.map(spot => spot.part.page))];
    for (const [index, number] of numbers.entries()) {
        each?.(index + 1, numbers.length);
        const source = await drawPage(pdf, number, scale * sharpness * 72, 6000), ratio = source.canvas.width / source.width;
        if (bold) darken(source.canvas);
        for (const { part, page, column, y } of wanted.filter(spot => spot.part.page === number)) {
            const { context } = sheet(page), spare = Math.max(0, plan.columnWidth - plan.content * scale) / (plan.columns === 1 ? 2 : Infinity);
            const x = (shape.margin + spare + column * (plan.columnWidth + shape.gap)) * sharpness, factor = scale * sharpness;
            context.drawImage(source.canvas, part.left * ratio, part.top * ratio, (part.right - part.left) * ratio, (part.bottom - part.top) * ratio,
                x, (shape.margin + y * scale) * sharpness, (part.right - part.left) * factor, (part.bottom - part.top) * factor);
        }
        source.canvas.width = 0; // gives the memory back at once
    }
    // A thin line between the columns
    for (const [page, { context, canvas }] of sheets) {
        context.fillStyle = '#c3c8da';
        const used = Math.max(0, ...wanted.filter(spot => spot.page === page).map(spot => spot.column));
        for (let column = 1; column <= used; column++) context.fillRect(Math.round((shape.margin + column * (plan.columnWidth + shape.gap) - shape.gap / 2) * sharpness), (shape.margin + (page ? 0 : plan.titleRoom * scale)) * sharpness, Math.max(1, sharpness * 0.7), canvas.height - (2 * shape.margin + (page ? 0 : plan.titleRoom * scale)) * sharpness);
    }
    return [...sheets.entries()].sort((a, b) => a[0] - b[0]).map(([, { canvas }]) => canvas);
}
