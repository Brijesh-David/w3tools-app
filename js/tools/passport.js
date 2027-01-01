import { $, L, say, download, parseNumber } from '../core.js';
import { MARK, markWanted } from '../mark.js';
import { makeCropper, makeCanvas, toJpeg, setJpegDpi, jpegToPdf } from '../photo.js';

const DPI = 300, GAP = 1.5, EDGE = 3; // millimetres
const dots = mm => Math.round(mm * DPI / 25.4);
const PHOTOS = { india: ['પાસપોર્ટ ફોટો 3.5 × 4.5 cm', 'Passport photo 3.5 × 4.5 cm', 35, 45], square: ['ચોરસ 5.1 × 5.1 cm (2 × 2 inch)', 'Square 5.1 × 5.1 cm (2 × 2 inch)', 50.8, 50.8], stamp: ['નાનો ફોટો 2.5 × 3 cm', 'Small photo 2.5 × 3 cm', 25, 30] };
const PAPERS = { small: ['4 × 6 inch (ફોટો કાગળ)', '4 × 6 inch (photo paper)', 101.6, 152.4], a4: ['A4', 'A4', 210, 297], medium: ['5 × 7 inch', '5 × 7 inch', 127, 177.8] };

// Tries the paper both ways round and keeps the one that holds more photos
export function layout(photo, paper, gap = GAP) {
    const [width, height] = photo;
    return [paper, [paper[1], paper[0]]].map(([pageWidth, pageHeight]) => {
        const columns = Math.floor((pageWidth - 2 * EDGE + gap) / (width + gap)), rows = Math.floor((pageHeight - 2 * EDGE + gap) / (height + gap));
        return { pageWidth, pageHeight, columns, rows, most: columns * rows };
    }).sort((a, b) => b.most - a.most)[0];
}

export function mount(root) {
    const options = list => Object.entries(list).map(([key, [gu, en]]) => `<option value="${key}" ${L(gu, en)}></option>`).join('');
    root.innerHTML = `
        <div class="panel">
            <label for="passFile" ${L('ફોટો પસંદ કરો', 'Choose a photo')}></label>
            <input type="file" id="passFile" accept="image/*">
            <p class="note" ${L('સાદી, આછી દીવાલ આગળ સામેથી લીધેલો ફોટો સારો રહે છે.', 'A photo taken from the front, against a plain light wall, works best.')}></p>
            <p class="warn" id="passError" role="alert"></p>
        </div>
        <div class="panel">
            <div class="fields">
                <div><label for="passPhoto" ${L('ફોટાનું માપ', 'Photo size')}></label><select id="passPhoto">${options(PHOTOS)}</select></div>
                <div><label for="passPaper" ${L('કાગળ', 'Paper')}></label><select id="passPaper">${options(PAPERS)}</select></div>
                <div><label for="passCount" ${L('કેટલા ફોટા? (ખાલી = આખો કાગળ)', 'How many? (empty = full sheet)')}></label><input type="text" inputmode="numeric" id="passCount" autocomplete="off"></div>
                <div><label for="passBorder" ${L('ફરતે સફેદ કિનારી', 'White border around it')}></label><select id="passBorder"><option value="0" ${L('નહીં', 'None')}></option><option value="1">1 mm</option><option value="2" selected>2 mm</option><option value="3">3 mm</option></select></div>
            </div>
            <p class="note" ${L('કિનારી માપની અંદર ગણાય છે: લીટી પર કાપશો એટલે ફોટો પસંદ કરેલા માપનો જ થશે.', 'The border is part of the size: cut along the lines and each photo has exactly the size you chose.')}></p>
            <div class="cropper" id="passCrop" hidden></div>
        </div>
        <div class="panel preview" id="passResult" hidden>
            <p class="note" id="passInfo" role="status"></p>
            <canvas id="passSheet" class="sheet" role="img" aria-label="Photo sheet"></canvas>
            <div class="buttons"><button id="passPdf" ${L('PDF download કરો', 'Download PDF')}></button><button class="second" id="passJpg" ${L('JPG download કરો', 'Download JPG')}></button></div>
            <p class="note" ${L('Print કરતી વખતે "Actual size" કે "100%" પસંદ કરો, નહીંતર ફોટાનું માપ બદલાઈ જશે.', 'When printing, choose "Actual size" or "100%", or the photos will change size.')}></p>
        </div>`;
    const el = id => $(`#${id}`, root);
    let plan = null, timer = null;
    const cropper = makeCropper(el('passCrop'), () => { clearTimeout(timer); timer = setTimeout(make, 200); });

    function refresh() {
        el('passCrop').hidden = !cropper.size;
        if (!cropper.size) return;
        const [, , width, height] = PHOTOS[el('passPhoto').value];
        const border = Number(el('passBorder').value);
        cropper.setAspect((width - 2 * border) / (height - 2 * border));
    }
    function make() {
        const [, , width, height] = PHOTOS[el('passPhoto').value];
        const border = Number(el('passBorder').value);
        plan = layout([width, height], PAPERS[el('passPaper').value].slice(2), 0); // neighbours share one line, so one cut parts them
        const wanted = parseNumber(el('passCount').value), count = wanted >= 1 ? Math.min(plan.most, Math.floor(wanted)) : plan.most;
        const photo = cropper.render(dots(width - 2 * border), dots(height - 2 * border));
        const { canvas, context } = makeCanvas(dots(plan.pageWidth), dots(plan.pageHeight));
        const left = (plan.pageWidth - plan.columns * width) / 2, top = (plan.pageHeight - plan.rows * height) / 2;
        for (let index = 0; index < count; index++) context.drawImage(photo, dots(left + (index % plan.columns) * width + border), dots(top + Math.floor(index / plan.columns) * height + border));
        // Thin lines to cut along. They run to the edge of the paper, so that a ruler or cutter can be lined up.
        context.fillStyle = '#999';
        for (let column = 0; column <= Math.min(count, plan.columns); column++) context.fillRect(dots(left + column * width) - 1, 0, 2, canvas.height);
        for (let row = 0; row <= Math.ceil(count / plan.columns); row++) context.fillRect(0, dots(top + row * height) - 1, canvas.width, 2);
        const sheet = el('passSheet');
        sheet.width = canvas.width;
        sheet.height = canvas.height;
        sheet.getContext('2d').drawImage(canvas, 0, 0);
        say(el('passInfo'), `${count} ફોટા (આ કાગળમાં વધુમાં વધુ ${plan.most})`, `${count} photos (this paper holds up to ${plan.most})`);
        el('passResult').hidden = false;
    }
    el('passFile').addEventListener('change', async event => {
        const file = event.target.files[0];
        if (!file) return;
        say(el('passError'), '', '');
        try {
            await cropper.open(file);
            refresh();
        } catch (error) {
            say(el('passError'), error.gu || 'ફોટો ખૂલ્યો નહીં.', error.gu ? error.en : 'The photo could not be opened.');
        }
    });
    ['passPhoto', 'passPaper', 'passCount', 'passBorder'].forEach(id => el(id).addEventListener('input', refresh));
    const jpeg = async () => setJpegDpi(await toJpeg(el('passSheet'), 0.95), DPI);
    el('passJpg').addEventListener('click', async () => download(await jpeg(), 'passport-photos.jpg'));
    el('passPdf').addEventListener('click', async () => {
        const sheet = el('passSheet');
        download(await jpegToPdf(await jpeg(), sheet.width, sheet.height, plan.pageWidth, plan.pageHeight, markWanted() ? MARK : ''), 'passport-photos.pdf');
    });
}
