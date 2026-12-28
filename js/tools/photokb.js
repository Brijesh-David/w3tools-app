import { $, L, say, download, parseNumber, safeFileName, UserError } from '../core.js';
import { makeCropper, makeCanvas, toJpeg, padJpeg } from '../photo.js';

// Width and height in pixels, smallest and largest KB
const PRESETS = {
    photo: ['ફોટો (3.5 × 4.5 cm)', 'Photo (3.5 × 4.5 cm)', 413, 531, 20, 50],
    sign: ['સહી (3.5 × 1.5 cm)', 'Signature (3.5 × 1.5 cm)', 413, 177, 10, 20],
    keep: ['આખો ફોટો, ફક્ત KB ઘટાડો', 'Whole photo, only fewer KB', '', '', '', 200]
};

// Makes the paper white and the ink dark
function whitenPaper(canvas) {
    const context = canvas.getContext('2d'), image = context.getImageData(0, 0, canvas.width, canvas.height), { data } = image;
    const counts = new Array(256).fill(0), light = index => Math.round(0.299 * data[index] + 0.587 * data[index + 1] + 0.114 * data[index + 2]);
    for (let index = 0; index < data.length; index += 4) counts[light(index)]++;
    const level = part => { let sum = 0; return counts.findIndex(count => (sum += count) >= part * data.length / 4); };
    const paper = level(0.4) * 0.92, ink = Math.min(level(0.01), paper - 20);
    for (let index = 0; index < data.length; index += 4) {
        for (let part = index; part < index + 3; part++) data[part] = (data[part] - ink) * 255 / (paper - ink);
    }
    context.putImageData(image, 0, 0);
}

// The best JPEG that is not larger than the limit. Some sites count 1 KB as 1000 bytes and some as
// 1024, so the largest size uses 1000 and the smallest uses 1024: then both ways of counting agree.
export async function fitJpeg(canvas, minKb, maxKb, mayShrink) {
    const largest = maxKb * 1000, smallest = Math.min(minKb * 1024, largest);
    const finish = async blob => ({ blob: blob.size < smallest ? await padJpeg(blob, smallest) : blob, width: canvas.width, height: canvas.height });
    const fine = await toJpeg(canvas, 0.95);
    if (fine.size <= largest) return finish(fine);

    // When the photo may become smaller, shrinking looks better than a very low quality
    let low = mayShrink ? 0.5 : 0.1, high = 0.95;
    let best = await toJpeg(canvas, low);
    while (best.size > largest) {
        if (!mayShrink || Math.min(canvas.width, canvas.height) < 40) throw new UserError('આ માપમાં આટલા ઓછા KB શક્ય નથી. માપ નાનું કરો કે KB વધારો.', 'This size cannot fit in so few KB. Use a smaller width and height or allow more KB.');
        // The number of bytes follows the area, so the right size can be estimated directly
        const scale = Math.min(0.95, Math.sqrt(largest / best.size) * 0.97);
        const smaller = makeCanvas(canvas.width * scale, canvas.height * scale);
        smaller.context.drawImage(canvas, 0, 0, smaller.canvas.width, smaller.canvas.height);
        canvas = smaller.canvas;
        best = await toJpeg(canvas, low);
    }
    for (let step = 0; step < 6; step++) {
        const quality = (low + high) / 2, blob = await toJpeg(canvas, quality);
        if (blob.size <= largest) { best = blob; low = quality; } else high = quality;
    }
    return finish(best);
}

export function mount(root) {
    const field = (id, gu, en) => `<div><label for="${id}" ${L(gu, en)}></label><input type="text" inputmode="numeric" id="${id}" autocomplete="off"></div>`;
    root.innerHTML = `
        <div class="panel">
            <label for="kbFile" ${L('ફોટો પસંદ કરો', 'Choose a photo')}></label>
            <input type="file" id="kbFile" accept="image/*">
            <p class="warn" id="kbFileError" role="alert"></p>
        </div>
        <div class="panel">
            <label for="kbPreset" ${L('શું બનાવવું છે?', 'What do you need?')}></label>
            <select id="kbPreset">${Object.entries(PRESETS).map(([key, [gu, en]]) => `<option value="${key}" ${L(gu, en)}></option>`).join('')}</select>
            <p class="note" ${L('તમારા ફોર્મમાં લખેલું માપ અને KB અહીં લખો; દરેક ફોર્મમાં જુદું હોય છે.', 'Enter the size and KB written on your form; every form is different.')}></p>
            <div class="fields">${field('kbWidth', 'પહોળાઈ (pixel)', 'Width (pixels)')}${field('kbHeight', 'ઊંચાઈ (pixel)', 'Height (pixels)')}${field('kbMin', 'ઓછામાં ઓછા KB', 'At least (KB)')}${field('kbMax', 'વધુમાં વધુ KB', 'At most (KB)')}</div>
            <label class="check"><input type="checkbox" id="kbWhite"><span ${L('કાગળ એકદમ સફેદ કરો (સહી માટે)', 'Make the paper white (for signatures)')}></span></label>
            <div class="cropper" id="kbCrop" hidden></div>
        </div>
        <div class="panel preview" id="kbResult" hidden>
            <img id="kbImage" alt=""><p class="big" id="kbSize"></p>
            <p class="note" id="kbInfo" role="status"></p>
            <div class="buttons"><button id="kbSave" ${L('JPG download કરો', 'Download JPG')}></button></div>
        </div>
        <p class="note" id="kbBusy" role="status"></p>
        <p class="warn" id="kbError" role="alert"></p>`;
    const el = id => $(`#${id}`, root);
    let result = null, ticket = 0, timer = null, title = 'photo';
    const cropper = makeCropper(el('kbCrop'), () => { clearTimeout(timer); timer = setTimeout(make, 250); });

    function values() {
        const read = id => el(id).value.trim() === '' ? 0 : parseNumber(el(id).value);
        const [width, height, min, max] = ['kbWidth', 'kbHeight', 'kbMin', 'kbMax'].map(read);
        const fixed = width > 0 && height > 0, size = cropper.size;
        const valid = [width, height, min].every(value => value >= 0 && value <= 6000) && !Number.isNaN(max) && max >= 1 && min <= max;
        return { width: fixed ? width : size?.width, height: fixed ? height : size?.height, min, max, fixed, valid };
    }
    function refresh() { // the form changed
        const { width, height, valid } = values();
        ticket++;
        el('kbResult').hidden = true;
        say(el('kbBusy'), '', '');
        say(el('kbError'), valid ? '' : 'માપ અને KB બરાબર લખો.', valid ? '' : 'Check the size and KB.');
        el('kbCrop').hidden = !cropper.size;
        if (cropper.size && valid) cropper.setAspect(width / height);
    }
    async function make() {
        const { width, height, min, max, fixed, valid } = values(), mine = ++ticket;
        if (!valid || !cropper.size) return;
        say(el('kbBusy'), 'ફોટો તૈયાર થાય છે…', 'Preparing the photo…');
        try {
            const canvas = cropper.render(width, height);
            if (el('kbWhite').checked) whitenPaper(canvas);
            const made = await fitJpeg(canvas, min, max, !fixed);
            if (mine !== ticket) return;
            result = made.blob;
            if (el('kbImage').src) URL.revokeObjectURL(el('kbImage').src);
            el('kbImage').src = URL.createObjectURL(result);
            el('kbSize').textContent = `${(result.size / 1024).toFixed(1)} KB`;
            say(el('kbInfo'), `${made.width} × ${made.height} pixel`, `${made.width} × ${made.height} pixels`);
            say(el('kbError'), '', '');
            el('kbResult').hidden = false;
        } catch (error) {
            if (mine !== ticket) return;
            console.error(error);
            el('kbResult').hidden = true;
            say(el('kbError'), error.gu || 'ફોટો બની શક્યો નહીં.', error.gu ? error.en : 'The photo could not be made.');
        } finally {
            if (mine === ticket) say(el('kbBusy'), '', '');
        }
    }
    function usePreset() {
        PRESETS[el('kbPreset').value].slice(2).forEach((value, index) => { el(['kbWidth', 'kbHeight', 'kbMin', 'kbMax'][index]).value = value; });
        el('kbWhite').checked = el('kbPreset').value === 'sign';
    }
    el('kbPreset').addEventListener('change', () => { usePreset(); refresh(); });
    ['kbWidth', 'kbHeight', 'kbMin', 'kbMax', 'kbWhite'].forEach(id => el(id).addEventListener('input', refresh));
    el('kbFile').addEventListener('change', async event => {
        const file = event.target.files[0];
        if (!file) return;
        say(el('kbFileError'), '', '');
        try {
            await cropper.open(file);
            title = file.name.replace(/\.[^.]+$/, '');
            refresh();
        } catch (error) {
            say(el('kbFileError'), error.gu || 'ફોટો ખૂલ્યો નહીં.', error.gu ? error.en : 'The photo could not be opened.');
        }
    });
    el('kbSave').addEventListener('click', () => download(result, `${safeFileName(title)}-${Math.floor(result.size / 1024)}kb.jpg`));
    usePreset();
}
