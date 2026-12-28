// Image and text steps of the OCR tool. The settings were chosen by measuring errors on real Gujarati scans.

// Tesseract needs reasonably large letters: enlarge small images, shrink huge photos
const readingScale = longSide => longSide < 2000 ? Math.min(2, 2000 / longSide) : Math.min(1, 4000 / longSide);

export function newWhiteCanvas(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width);
    canvas.height = Math.round(height);
    const context = canvas.getContext('2d');
    context.fillStyle = 'white'; // transparent images would otherwise turn black
    context.fillRect(0, 0, canvas.width, canvas.height);
    return { canvas, context };
}

export async function imageToCanvas(file) {
    const bitmap = await createImageBitmap(file);
    const scale = readingScale(Math.max(bitmap.width, bitmap.height));
    const { canvas, context } = newWhiteCanvas(bitmap.width * scale, bitmap.height * scale);
    context.imageSmoothingQuality = 'high';
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return canvas;
}

export async function scannedPageSize(page, base) {
    const { fnArray, argsArray } = await page.getOperatorList();
    const { paintImageXObject, paintImageMaskXObject, paintInlineImageXObject } = pdfjsLib.OPS;
    const shape = (width, height) => Math.max(width, height) / Math.min(width, height);
    let largest = 0;
    fnArray.forEach((operation, index) => {
        if (![paintImageXObject, paintImageMaskXObject, paintInlineImageXObject].includes(operation)) return;
        const [image, imageWidth, imageHeight] = argsArray[index];
        const width = image.width || imageWidth, height = image.height || imageHeight;
        if (Math.min(width, height) < 500) return;
        if (Math.abs(shape(width, height) / shape(base.width, base.height) - 1) > 0.1) return;
        largest = Math.max(largest, width, height);
    });
    return largest;
}

export async function pdfPageToCanvas(pdf, pageNumber, longestSide = 4000) {
    const page = await pdf.getPage(pageNumber);
    const base = page.getViewport({ scale: 1 });
    const scan = await scannedPageSize(page, base);
    const target = scan ? scan * readingScale(scan) : Math.max(base.width, base.height) * 300 / 72; // else 300 DPI
    const scale = Math.min(target, longestSide) / Math.max(base.width, base.height);
    const viewport = page.getViewport({ scale });
    const { canvas, context } = newWhiteCanvas(viewport.width, viewport.height);
    await page.render({ canvasContext: context, viewport }).promise;
    page.cleanup();
    return canvas;
}

export function cleanForOcr(source) {
    const { width, height } = source;
    const image = source.getContext('2d').getImageData(0, 0, width, height);
    const pixels = image.data;
    const gray = new Uint8ClampedArray(width * height);
    for (let i = 0; i < gray.length; i++) {
        gray[i] = 0.299 * pixels[i * 4] + 0.587 * pixels[i * 4 + 1] + 0.114 * pixels[i * 4 + 2];
    }

    // Gaussian blur (1-4-6-4-1), first along the rows and then along the columns
    const rows = new Float32Array(gray.length);
    for (let y = 0; y < height; y++) {
        const start = y * width, end = start + width - 1;
        for (let i = start; i <= end; i++) {
            rows[i] = (gray[Math.max(start, i - 2)] + gray[Math.min(end, i + 2)]
                + 4 * (gray[Math.max(start, i - 1)] + gray[Math.min(end, i + 1)]) + 6 * gray[i]) / 16;
        }
    }
    for (let y = 0; y < height; y++) {
        const up2 = Math.max(0, y - 2) * width, up1 = Math.max(0, y - 1) * width, row = y * width;
        const down1 = Math.min(height - 1, y + 1) * width, down2 = Math.min(height - 1, y + 2) * width;
        for (let x = 0; x < width; x++) {
            const i = (row + x) * 4;
            pixels[i] = pixels[i + 1] = pixels[i + 2] = (rows[up2 + x] + rows[down2 + x]
                + 4 * (rows[up1 + x] + rows[down1 + x]) + 6 * rows[row + x]) / 16;
        }
    }
    source.getContext('2d').putImageData(image, 0, 0);

    const { canvas, context } = newWhiteCanvas(Math.max(1, width * 0.75), Math.max(1, height * 0.75));
    context.imageSmoothingQuality = 'high';
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    source.width = source.height = 0; // release the pixels straight away
    return canvas;
}

export function cropCanvas(source, box) {
    const margin = 20;
    const x = Math.round(source.width * box.x), y = Math.round(source.height * box.y);
    const width = Math.max(1, Math.round(source.width * box.width)), height = Math.max(1, Math.round(source.height * box.height));
    const { canvas, context } = newWhiteCanvas(width + 2 * margin, height + 2 * margin);
    context.drawImage(source, x, y, width, height, margin, margin, width, height);
    return canvas;
}

export function applyFixes(text, fixes) {
    let count = 0;
    // Longer mistakes first, so that a short one cannot break a longer one
    for (const { wrong, right, inside } of [...fixes].sort((a, b) => b.wrong.length - a.wrong.length)) {
        const escaped = wrong.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&');
        const pattern = inside ? escaped : `(?<![\\p{L}\\p{M}\\p{N}])${escaped}(?![\\p{L}\\p{M}\\p{N}])`;
        text = text.replace(new RegExp(pattern, 'gu'), () => { count++; return right; });
    }
    return { text, count };
}