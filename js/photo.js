// Shared by the photo tools: a crop frame with zoom and turn, JPEG helpers and a one-page PDF
import { $, L, LA, UserError } from './core.js';

export function makeCanvas(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width);
    canvas.height = Math.round(height);
    const context = canvas.getContext('2d');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.imageSmoothingQuality = 'high';
    return { canvas, context };
}

export const toJpeg = (canvas, quality) => new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('JPEG failed')), 'image/jpeg', quality));

export function makeCropper(root, onChange) {
    root.innerHTML = `
        <canvas class="crop-view" tabindex="0" role="application" ${LA('aria-label', 'ફોટો: ખસેડવા ઘસો અથવા તીરની key વાપરો', 'Photo: drag or use the arrow keys to move it')}></canvas>
        <label class="zoom"><span ${L('નાનું-મોટું કરો', 'Zoom')}></span><input type="range" min="0" max="100" value="0"></label>
        <button type="button" class="second" ${L('ફેરવો ⟳', 'Turn ⟳')}></button>`;
    const view = $('canvas', root), slider = $('input', root);
    let picture = null, aspect = 1;
    let zoom = 1, x = 0.5, y = 0.5; // zoom 1 fills the frame; x and y are the picture point in the middle

    // The part of the picture inside the frame, in picture pixels
    function frame() {
        const fill = Math.min(picture.width / aspect, picture.height); // frame height that just fills
        const height = fill / zoom, width = height * aspect;
        const middle = (value, part, whole) => part >= whole ? whole / 2 : Math.min(whole - part / 2, Math.max(part / 2, value * whole));
        return { width, height, left: middle(x, width, picture.width) - width / 2, top: middle(y, height, picture.height) - height / 2 };
    }
    function drawTo(context, width, height) {
        const part = frame(), scale = width / part.width;
        context.fillStyle = '#fff';
        context.fillRect(0, 0, width, height);
        // Shrinking a lot in one step gives rough edges, so go down by halves first
        let source = picture, ratio = 1;
        while (scale / ratio < 0.5) {
            const half = makeCanvas(source.width / 2, source.height / 2);
            half.context.drawImage(source, 0, 0, half.canvas.width, half.canvas.height);
            source = half.canvas;
            ratio /= 2;
        }
        context.imageSmoothingQuality = 'high';
        context.drawImage(source, -part.left * scale, -part.top * scale, picture.width * scale, picture.height * scale);
    }
    function redraw() {
        if (!picture) return;
        const longest = 640;
        view.width = Math.round(aspect >= 1 ? longest : longest * aspect);
        view.height = Math.round(view.width / aspect);
        drawTo(view.getContext('2d'), view.width, view.height);
        onChange();
    }
    function move(dx, dy) { // in parts of the frame
        const part = frame();
        x = (part.left + part.width / 2 - dx * part.width) / picture.width;
        y = (part.top + part.height / 2 - dy * part.height) / picture.height;
        redraw();
    }
    // 0 fills the frame, 100 is five times closer
    slider.addEventListener('input', () => { zoom = 5 ** (slider.value / 100); redraw(); });
    let last = null;
    view.addEventListener('pointerdown', event => { view.setPointerCapture(event.pointerId); last = event; });
    view.addEventListener('pointermove', event => {
        if (!last) return;
        const box = view.getBoundingClientRect();
        move((event.clientX - last.clientX) / box.width, (event.clientY - last.clientY) / box.height);
        last = event;
    });
    ['pointerup', 'pointercancel'].forEach(type => view.addEventListener(type, () => { last = null; }));
    view.addEventListener('keydown', event => {
        const step = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, -0.02], ArrowDown: [0, 0.02] }[event.key];
        if (!step) return;
        event.preventDefault();
        move(...step);
    });
    $('button', root).addEventListener('click', () => {
        const { canvas, context } = makeCanvas(picture.height, picture.width);
        context.translate(canvas.width, 0);
        context.rotate(Math.PI / 2);
        context.drawImage(picture, 0, 0);
        picture = canvas;
        x = y = 0.5;
        redraw();
    });

    return {
        async open(file) {
            let bitmap;
            try {
                bitmap = await createImageBitmap(file);
            } catch {
                throw new UserError(`"${file.name}" ફોટા તરીકે ખૂલ્યો નહીં. JPG કે PNG ફોટો પસંદ કરો.`, `"${file.name}" could not be opened. Choose a JPG or PNG photo.`);
            }
            const scale = Math.min(1, 4000 / Math.max(bitmap.width, bitmap.height)); // saves memory on phones
            const { canvas, context } = makeCanvas(bitmap.width * scale, bitmap.height * scale);
            context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
            bitmap.close();
            picture = canvas;
            zoom = 1;
            slider.value = 0;
            x = y = 0.5;
        },
        get size() { return picture && { width: picture.width, height: picture.height }; },
        setAspect(value) { aspect = value; redraw(); },
        render(width, height) {
            const { canvas, context } = makeCanvas(width, height);
            drawTo(context, canvas.width, canvas.height);
            return canvas;
        }
    };
}

// Writes the print resolution into a JPEG made by the browser, so that it prints at its true size
export async function setJpegDpi(blob, dpi) {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    if (bytes[2] === 0xFF && bytes[3] === 0xE0 && String.fromCharCode(...bytes.slice(6, 10)) === 'JFIF') {
        bytes[13] = 1; // dots per inch
        bytes[14] = bytes[16] = dpi >> 8;
        bytes[15] = bytes[17] = dpi & 255;
    }
    return new Blob([bytes], { type: 'image/jpeg' });
}

// Adds an empty comment to a JPEG to reach a required minimum size; the picture does not change
export async function padJpeg(blob, size) {
    const bytes = new Uint8Array(await blob.arrayBuffer()), parts = [bytes.slice(0, 2)];
    let missing = size - bytes.length;
    while (missing > 0) {
        const length = Math.min(65535, Math.max(2, missing - 2));
        const comment = new Uint8Array(length + 2).fill(32);
        comment.set([0xFF, 0xFE, length >> 8, length & 255]);
        parts.push(comment);
        missing -= comment.length;
    }
    // The JFIF block has to stay first
    const first = bytes[3] === 0xE0 ? 4 + (bytes[4] << 8 | bytes[5]) : 2;
    return new Blob([parts[0], bytes.slice(2, first), ...parts.slice(1), bytes.slice(first)], { type: 'image/jpeg' });
}

// A PDF with one picture that fills a page of the given size in millimetres
export async function jpegToPdf(blob, pixelWidth, pixelHeight, widthMm, heightMm, mark = '') {
    const points = mm => (mm * 72 / 25.4).toFixed(2), width = points(widthMm), height = points(heightMm);
    const picture = new Uint8Array(await blob.arrayBuffer()), encoder = new TextEncoder();
    // `mark` is a line of plain Latin letters in faint grey at the foot of the page
    const words = mark ? ` BT 0.66 0.66 0.69 rg /F 6.5 Tf ${(width - mark.length * 3.2 - 12).toFixed(2)} 5 Td (${mark.replace(/[\\()]/g, '\\$&')}) Tj ET` : '';
    const drawing = `q ${width} 0 0 ${height} 0 0 cm /P Do Q${words}`;
    const parts = [], offsets = [];
    let length = 0;
    const add = part => { const data = typeof part === 'string' ? encoder.encode(part) : part; parts.push(data); length += data.length; };
    add('%PDF-1.4\n');
    [
        ['<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None >> >>'], ['<< /Type /Pages /Kids [3 0 R] /Count 1 >>'],
        [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /XObject << /P 4 0 R >> /Font << /F << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> >> >> /Contents 5 0 R >>`],
        [`<< /Type /XObject /Subtype /Image /Width ${pixelWidth} /Height ${pixelHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${picture.length} >>\nstream\n`, picture, '\nendstream'],
        [`<< /Length ${drawing.length} >>\nstream\n${drawing}\nendstream`]
    ].forEach((body, index) => {
        offsets.push(length);
        add(`${index + 1} 0 obj\n`);
        body.forEach(add);
        add('\nendobj\n');
    });
    const start = length;
    add(`xref\n0 6\n0000000000 65535 f \n${offsets.map(offset => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`);
    return new Blob(parts, { type: 'application/pdf' });
}

// The canvas does not wait for web fonts by itself
export const loadFonts = () => Promise.all([400, 700].flatMap(weight => ['ક', 'A'].map(letter => document.fonts.load(`${weight} 20px "Hind Vadodara"`, letter)))).catch(() => { /* the device's own Gujarati font is used */ });
