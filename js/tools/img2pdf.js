import { $, L, download, UserError } from '../core.js';
import { makeCanvas, toJpeg } from '../photo.js';
import { newPdf, toBlob, onRun, clearStatus, kb } from '../pdf.js';
import { makeFileList } from '../filelist.js';

const A4 = [595.28, 841.89], QUALITY = { good: [2480, 0.85], small: [1400, 0.6] };

export function mount(root) {
    root.innerHTML = `
        <div class="panel" id="imagesList"></div>
        <div class="panel">
            <div class="fields">
                <div><label for="imagesPage" ${L('પાનાનું માપ', 'Page size')}></label><select id="imagesPage"><option value="a4">A4</option><option value="photo" ${L('ફોટા જેવડું', 'Same as the photo')}></option></select></div>
                <div><label for="imagesQuality" ${L('ફાઇલનું માપ', 'File size')}></label><select id="imagesQuality"><option value="good" ${L('સારી quality', 'Good quality')}></option><option value="small" ${L('નાની ફાઇલ', 'Small file')}></option></select></div>
            </div>
            <div class="buttons"><button id="imagesRun" disabled ${L('PDF બનાવો', 'Make the PDF')}></button></div>
            <p class="note" id="imagesStatus" role="status"></p>
        </div>`;
    const run = $('#imagesRun', root), status = $('#imagesStatus', root);
    let files = [];
    makeFileList($('#imagesList', root), {
        id: 'imagesInput', accept: 'image/*', gu: 'ફોટા પસંદ કરો', en: 'Choose photos', thumbnails: true,
        onChange(list) { files = list; run.disabled = files.length === 0; clearStatus(status); }
    });
    onRun(run, status, async show => {
        const result = await newPdf(), chosen = [...files], [longest, quality] = QUALITY[$('#imagesQuality', root).value], a4 = $('#imagesPage', root).value === 'a4';
        for (const [index, file] of chosen.entries()) {
            show(`${chosen.length} માંથી ${index + 1} ફોટો ઉમેરાય છે…`, `Adding photo ${index + 1} of ${chosen.length}…`);
            const bitmap = await createImageBitmap(file).catch(() => { throw new UserError(`"${file.name}" ફોટા તરીકે ખૂલ્યો નહીં.`, `"${file.name}" could not be opened as a photo.`); });
            const scale = Math.min(1, longest / Math.max(bitmap.width, bitmap.height)), { canvas, context } = makeCanvas(bitmap.width * scale, bitmap.height * scale);
            context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
            bitmap.close();
            const picture = await result.embedJpg(await (await toJpeg(canvas, quality)).arrayBuffer());
            const wide = canvas.width > canvas.height;
            // A photo-sized page takes the longer side of A4, so that it prints sensibly
            const fit = A4[1] / Math.max(canvas.width, canvas.height);
            const [width, height] = !a4 ? [canvas.width * fit, canvas.height * fit] : wide ? [A4[1], A4[0]] : A4;
            const margin = a4 ? 20 : 0, size = picture.scaleToFit(width - 2 * margin, height - 2 * margin);
            result.addPage([width, height]).drawImage(picture, { x: (width - size.width) / 2, y: (height - size.height) / 2, width: size.width, height: size.height });
        }
        const blob = await toBlob(result);
        download(blob, 'photos.pdf');
        show(`Download થયું: ${chosen.length} પાનાં, ${kb(blob.size)}.`, `Downloaded: ${chosen.length} page(s), ${kb(blob.size)}.`);
    });
}
