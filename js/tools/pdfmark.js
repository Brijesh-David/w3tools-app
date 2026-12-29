import { $, L, t, UserError } from '../core.js';
import { loadFonts } from '../photo.js';
import { openPicture, showProblem } from '../pdf.js';
import { makePdfForm, drawWords, embedCanvas, stamp, seenSize, onePage } from '../pdfstamp.js';

export function mount(root) {
    const el = name => $(`#mark${name}`, root);
    let logo = null;
    const form = makePdfForm(root, {
        id: 'mark', ending: 'watermark', run: ['Watermark મૂકો અને download કરો', 'Add the watermark and download'],
        options: `
            <div class="fields">
                <div><label for="markKind" ${L('શું મૂકવું છે?', 'What should it show?')}></label><select id="markKind"><option value="words" ${L('લખાણ', 'Words')}></option><option value="logo" ${L('Logo કે ફોટો', 'A logo or photo')}></option></select></div>
                <div id="markWordsBox"><label for="markWords" ${L('લખાણ', 'Words')}></label><input type="text" id="markWords" maxlength="80"></div>
                <div id="markLogoBox" hidden><label for="markLogo" ${L('Logo પસંદ કરો', 'Choose the logo')}></label><input type="file" id="markLogo" accept="image/*"></div>
                <div><label for="markTurn" ${L('દિશા', 'Direction')}></label><select id="markTurn"><option value="slant" ${L('ત્રાંસું', 'Slanting')}></option><option value="straight" ${L('સીધું', 'Straight')}></option></select></div>
                <div><label for="markSize" ${L('માપ', 'Size')}></label><select id="markSize"><option value="0.35" ${L('નાનું', 'Small')}></option><option value="0.6" selected ${L('મધ્યમ', 'Medium')}></option><option value="0.85" ${L('મોટું', 'Large')}></option></select></div>
                <div><label for="markFaint" ${L('કેટલું ઘાટું?', 'How strong?')}></label><select id="markFaint"><option value="0.1" ${L('ઝાંખું', 'Faint')}></option><option value="0.2" selected ${L('મધ્યમ', 'Medium')}></option><option value="0.4" ${L('ઘાટું', 'Strong')}></option></select></div>
                <div id="markColourBox"><label for="markColour" ${L('રંગ', 'Colour')}></label><input type="color" id="markColour" value="#b83827"></div>
            </div>`,
        async build(source, sample) {
            const words = el('Kind').value === 'words';
            if (words && !el('Words').value.trim()) throw new UserError('Watermark નું લખાણ લખો.', 'Write the words of the watermark.');
            if (!words && !logo) throw new UserError('પહેલાં logo પસંદ કરો.', 'First choose the logo.');
            await loadFonts();
            const pdf = sample ? await onePage(source, 0) : source, canvas = words ? drawWords(el('Words').value.trim(), { colour: el('Colour').value, bold: true }).canvas : logo;
            const image = await embedCanvas(pdf, canvas), shape = canvas.height / canvas.width, part = Number(el('Size').value), slant = el('Turn').value === 'slant';
            for (const page of pdf.getPages()) {
                const seen = seenSize(page), angle = slant ? Math.atan2(seen.height, seen.width) * 180 / Math.PI : 0;
                // Short words and tall logos are kept from growing too high
                const width = Math.min((slant ? Math.hypot(seen.width, seen.height) * 0.85 : seen.width) * part, Math.min(seen.width, seen.height) * part * 0.75 / shape), height = width * shape;
                stamp(page, image, { x: (seen.width - width) / 2, y: (seen.height - height) / 2, width, height, angle, opacity: Number(el('Faint').value) });
            }
            return pdf;
        }
    });
    el('Words').value = t('નકલ', 'COPY');
    el('Kind').addEventListener('input', () => {
        const words = el('Kind').value === 'words';
        el('WordsBox').hidden = el('ColourBox').hidden = !words;
        el('LogoBox').hidden = words;
    });
    el('Logo').addEventListener('change', async event => {
        const file = event.target.files[0];
        logo = null;
        try {
            const picture = file ? await openPicture(file) : null;
            if (picture && file === event.target.files[0]) {
                const scale = Math.min(1, 1600 / Math.max(picture.width, picture.height));
                logo = document.createElement('canvas');
                logo.width = Math.round(picture.width * scale);
                logo.height = Math.round(picture.height * scale);
                logo.getContext('2d').drawImage(picture, 0, 0, logo.width, logo.height);
            }
            form.refresh();
        } catch (error) {
            console.error(error);
            showProblem(el('Status'), error);
        }
    });
}
