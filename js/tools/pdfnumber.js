import { $, L, latinDigits, UserError } from '../core.js';
import { loadFonts } from '../photo.js';
import { parsePageList } from '../pdf.js';
import { makePdfForm, drawWords, embedCanvas, stamp, seenSize, onePage } from '../pdfstamp.js';

const gujaratiDigits = text => text.replace(/\d/g, digit => String.fromCharCode(0x0AE6 + Number(digit)));
const EDGE = 22; // points from the edge of the paper, which every printer can reach

export function mount(root) {
    const el = name => $(`#number${name}`, root);
    makePdfForm(root, {
        id: 'number', ending: 'numbered', run: ['નંબર મૂકો અને download કરો', 'Add the numbers and download'],
        options: `
            <div class="fields">
                <div><label for="numberPlace" ${L('ક્યાં?', 'Where?')}></label><select id="numberPlace">
                    <option value="bottom center" ${L('નીચે વચ્ચે', 'Bottom centre')}></option><option value="bottom right" ${L('નીચે જમણે', 'Bottom right')}></option><option value="bottom left" ${L('નીચે ડાબે', 'Bottom left')}></option>
                    <option value="top center" ${L('ઉપર વચ્ચે', 'Top centre')}></option><option value="top right" ${L('ઉપર જમણે', 'Top right')}></option><option value="top left" ${L('ઉપર ડાબે', 'Top left')}></option></select></div>
                <div><label for="numberStyle" ${L('કેવી રીતે લખવું?', 'How should it look?')}></label><select id="numberStyle"><option value="#">1</option><option value="# / $">1 / 10</option><option value="પાનું #">પાનું 1</option><option value="Page #">Page 1</option></select></div>
                <div><label for="numberDigits" ${L('અંક', 'Digits')}></label><select id="numberDigits"><option value="latin">123</option><option value="gujarati">૧૨૩</option></select></div>
                <div><label for="numberSize" ${L('અક્ષરનું માપ', 'Letter size')}></label><select id="numberSize"><option value="9" ${L('નાનું', 'Small')}></option><option value="12" selected ${L('મધ્યમ', 'Medium')}></option><option value="16" ${L('મોટું', 'Large')}></option></select></div>
                <div><label for="numberFirst" ${L('કયા અંકથી શરૂ કરવું?', 'Start from which number?')}></label><input type="text" inputmode="numeric" id="numberFirst" value="1" autocomplete="off"></div>
                <div><label for="numberPages" ${L('કયાં પાનાં? (ખાલી = બધાં, અથવા 2-10)', 'Which pages? (empty = all, or 2-10)')}></label><input type="text" id="numberPages" autocomplete="off"></div>
            </div>`,
        async build(source, sample) {
            const typed = latinDigits(el('First').value).trim() || '1', total = source.getPageCount();
            if (!/^\d{1,6}$/.test(typed)) throw new UserError('શરૂઆતનો અંક બરાબર લખો, જેમ કે 1.', 'Write a starting number, such as 1.');
            const pages = el('Pages').value.trim() ? parsePageList(el('Pages').value, total) : Array.from({ length: total }, (_, index) => index + 1);
            const first = Number(typed), last = first + pages.length - 1, [vertical, side] = el('Place').value.split(' '), size = Number(el('Size').value);
            const pdf = sample ? await onePage(source, pages[0] - 1) : source;
            await loadFonts();
            for (const [index, number] of (sample ? pages.slice(0, 1) : pages).entries()) {
                const latin = el('Style').value.replace('#', first + index).replace('$', last);
                const { canvas, em } = drawWords(el('Digits').value === 'gujarati' ? gujaratiDigits(latin) : latin), page = pdf.getPage(sample ? 0 : number - 1), seen = seenSize(page);
                const width = canvas.width * size / em, height = canvas.height * size / em;
                stamp(page, await embedCanvas(pdf, canvas), {
                    width, height, x: { left: EDGE, center: (seen.width - width) / 2, right: seen.width - width - EDGE }[side], y: vertical === 'top' ? EDGE - height * 0.2 : seen.height - height - EDGE * 0.7
                });
            }
            return pdf;
        }
    });
}
