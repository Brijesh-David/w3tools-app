import { $, L, t, say, onLang, store, formatNumber, latinDigits } from '../core.js';

// Each unit: [id, Gujarati, English, size in the base unit of its kind]
const SQUARE_FOOT = 0.09290304;
const GUNTHA = 1089 * SQUARE_FOOT; // one fortieth of an acre
const KINDS = {
    length: ['લંબાઈ', 'Length', [
        ['mm', 'મિલિમીટર', 'Millimetre', 0.001], ['cm', 'સેન્ટિમીટર', 'Centimetre', 0.01], ['m', 'મીટર', 'Metre', 1], ['km', 'કિલોમીટર', 'Kilometre', 1000],
        ['in', 'ઇંચ', 'Inch', 0.0254], ['ft', 'ફૂટ', 'Foot', 0.3048], ['yd', 'વાર', 'Yard', 0.9144], ['mi', 'માઇલ', 'Mile', 1609.344]]],
    weight: ['વજન', 'Weight', [
        ['mg', 'મિલિગ્રામ', 'Milligram', 0.001], ['g', 'ગ્રામ', 'Gram', 1], ['tola', 'તોલો (11.6638 ગ્રામ)', 'Tola (11.6638 g)', 11.6638038], ['kg', 'કિલોગ્રામ', 'Kilogram', 1000],
        ['man', 'મણ (20 કિલો)', 'Man (20 kg)', 20000], ['quintal', 'ક્વિન્ટલ', 'Quintal', 100000], ['ton', 'ટન (1000 કિલો)', 'Tonne', 1000000],
        ['oz', 'ઔંસ', 'Ounce', 28.349523125], ['lb', 'પાઉન્ડ', 'Pound', 453.59237]]],
    temperature: ['તાપમાન', 'Temperature', [['c', 'સેલ્સિયસ (°C)', 'Celsius (°C)'], ['f', 'ફેરનહીટ (°F)', 'Fahrenheit (°F)'], ['k', 'કેલ્વિન (K)', 'Kelvin (K)']]],
    volume: ['પ્રવાહી', 'Volume', [
        ['ml', 'મિલિલિટર', 'Millilitre', 0.001], ['l', 'લિટર', 'Litre', 1], ['m3', 'ઘન મીટર', 'Cubic metre', 1000], ['ft3', 'ઘન ફૂટ', 'Cubic foot', 28.316846592],
        ['cup', 'કપ (250 મિલિ)', 'Cup (250 ml)', 0.25], ['gal', 'ગેલન (US)', 'Gallon (US)', 3.785411784]]],
    data: ['Data (ફાઇલનું માપ)', 'Data size', [
        ['bit', 'Bit', 'Bit', 0.125], ['b', 'Byte', 'Byte', 1], ['kb', 'KB (1024 byte)', 'KB (1024 bytes)', 1024], ['mb', 'MB (1024 KB)', 'MB (1024 KB)', 1024 ** 2], ['gb', 'GB (1024 MB)', 'GB (1024 MB)', 1024 ** 3], ['tb', 'TB (1024 GB)', 'TB (1024 GB)', 1024 ** 4]]]
};
const LAND = [
    ['vigha', 'વીઘા', 'Vigha', null], ['guntha', 'ગુંઠા', 'Guntha', GUNTHA], ['acre', 'એકર', 'Acre', GUNTHA * 40], ['ha', 'હેક્ટર', 'Hectare', 10000],
    ['m2', 'ચોરસ મીટર', 'Square metre', 1], ['ft2', 'ચોરસ ફૂટ', 'Square foot', SQUARE_FOOT], ['vaar', 'ચોરસ વાર', 'Square yard (vaar)', SQUARE_FOOT * 9]
];

const toCelsius = { c: v => v, f: v => (v - 32) * 5 / 9, k: v => v - 273.15 };
const fromCelsius = { c: v => v, f: v => v * 9 / 5 + 32, k: v => v + 273.15 };

export function mount(root, tool) {
    const land = tool.id === 'land', id = name => `${tool.id}${name}`;
    root.innerHTML = `
        <div class="panel">
            <div class="fields">
                ${land ? '' : `<div><label for="${id('Kind')}" ${L('શાનું માપ?', 'What kind?')}></label><select id="${id('Kind')}">${Object.entries(KINDS).map(([key, [gu, en]]) => `<option value="${key}" ${L(gu, en)}></option>`).join('')}</select></div>`}
                <div><label for="${id('Value')}" ${L('કેટલું?', 'How much?')}></label><input type="text" inputmode="decimal" id="${id('Value')}" value="1" autocomplete="off"></div>
                <div><label for="${id('Unit')}" ${L('કયા એકમમાં?', 'In which unit?')}></label><select id="${id('Unit')}"></select></div>
                ${land ? `<div><label for="${id('Vigha')}" ${L('તમારા વિસ્તારમાં 1 વીઘાના ગુંઠા', 'Gunthas in 1 vigha in your area')}></label><input type="text" inputmode="decimal" id="${id('Vigha')}" autocomplete="off"></div>` : ''}
            </div>
            ${land ? `<p class="note" ${L('વીઘાનું માપ વિસ્તાર પ્રમાણે જુદું હોય છે, જેમ કે 16 કે 23.5 ગુંઠા. ઉપર તમારે ત્યાંનું માપ લખો; તે સચવાઈ રહેશે. દસ્તાવેજ માટે તલાટી કે સરકારી record ની ખાતરી કરો.', 'The size of a vigha differs by area, for example 16 or 23.5 gunthas. Enter your local size above and it is remembered. For legal papers, confirm with official records.')}></p>` : ''}
            <p class="warn" id="${id('Error')}" role="alert"></p>
            <table class="facts" aria-live="polite"><tbody id="${id('Table')}"></tbody></table>
        </div>`;
    const el = name => $(`#${id(name)}`, root);
    const number = text => { const plain = latinDigits(text).replace(/[,\s]/g, ''); return plain === '' ? NaN : Number(plain); };
    if (land) el('Vigha').value = store.get('vigha', 16);

    const kind = () => land ? 'land' : el('Kind').value;
    const units = () => land ? LAND.map(unit => unit[0] === 'vigha' ? [...unit.slice(0, 3), GUNTHA * number(el('Vigha').value)] : unit) : KINDS[kind()][2];

    function fillUnits() {
        const start = { length: 'ft', weight: 'kg', temperature: 'c', volume: 'l', data: 'mb', land: 'vigha' }[kind()];
        el('Unit').innerHTML = units().map(([key, gu, en]) => `<option value="${key}" ${L(gu, en)}>${t(gu, en)}</option>`).join('');
        el('Unit').value = start;
    }
    function update() {
        const value = number(el('Value').value), list = units(), from = el('Unit').value;
        const local = land ? number(el('Vigha').value) : 1;
        const valid = Number.isFinite(value) && Number.isFinite(local) && local > 0;
        say(el('Error'), valid ? '' : 'બરાબર સંખ્યા લખો.', valid ? '' : 'Enter a valid number.');
        if (land && valid) store.set('vigha', local);
        const size = list.find(unit => unit[0] === from)[3];
        el('Table').innerHTML = !valid ? '' : list.filter(unit => unit[0] !== from).map(([key, gu, en, other]) => {
            const result = kind() === 'temperature' ? fromCelsius[key](toCelsius[from](value)) : value * size / other;
            return `<tr><th scope="row">${t(gu, en)}</th><td>${formatNumber(Number(result.toPrecision(12)), 8)}</td></tr>`;
        }).join('');
    }
    root.addEventListener('input', event => {
        if (event.target === el('Kind')) fillUnits();
        update();
    });
    onLang(update);
    fillUnits();
    update();
}
