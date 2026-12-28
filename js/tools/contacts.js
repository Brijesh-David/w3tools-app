import { $, L, t, say, loadScript, download, safeFileName, makeZip, UserError } from '../core.js';

const text = value => value === null || value === undefined ? '' : String(value).trim();
const phone = value => text(value).replace(/[\s()-]/g, '');
const escapeCard = value => value.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');

export function makeCard({ name, phones, email, organisation }) {
    return ['BEGIN:VCARD', 'VERSION:3.0', `FN:${escapeCard(name)}`, `N:;${escapeCard(name)};;;`,
        ...phones.map((number, index) => `TEL;TYPE=CELL${index ? '' : ',PREF'}:${number}`),
        ...(email ? [`EMAIL;TYPE=INTERNET:${email}`] : []), ...(organisation ? [`ORG:${escapeCard(organisation)}`] : []),
        'END:VCARD', ''].join('\r\n');
}

// One contact that holds every number, each labelled with its person's name
export function makeGroupCard(title, people) {
    const label = name => name.replace(/[:;=,\s]+/g, ' ').trim();
    return ['BEGIN:VCARD', 'VERSION:2.1', `FN:${title}`, `N:;${title.replace(/;/g, ' ')};;;`,
        ...people.flatMap(person => person.phones.map(number => `TEL;X-${label(person.name)}:${number}`)), 'END:VCARD', ''].join('\r\n');
}

const FIELDS = [
    ['name', 'નામનું ખાનું', 'Name column', /name|નામ/i], ['phone', 'મોબાઇલ નંબરનું ખાનું', 'Mobile number column', /mobile|phone|contact|whatsapp|મોબાઇલ|મોબાઈલ|ફોન|નંબર/i],
    ['prefix', 'નામની આગળ ઉમેરો (જેમ કે રોલ નંબર)', 'Add before the name (such as roll number)', null], ['phone2', 'બીજો નંબર', 'Second number', null],
    ['email', 'Email', 'Email', /e-?mail|ઇમેઇલ|ઈમેલ/i], ['organisation', 'સંસ્થા કે શાળા', 'Organisation or school', null]
];

export function mount(root) {
    root.innerHTML = `
        <div class="panel">
            <label for="contactFile" ${L('Excel કે CSV ફાઇલ પસંદ કરો', 'Choose an Excel or CSV file')}></label>
            <input type="file" id="contactFile" accept=".xlsx,.xls,.csv,.ods">
            <p class="note" ${L('પહેલી હરોળમાં ખાનાંનાં નામ હોવાં જોઈએ, જેમ કે નામ, મોબાઇલ.', 'The first row should hold the column names, such as Name and Mobile.')}></p>
            <p class="warn" id="contactError" role="alert"></p>
        </div>
        <div id="contactWork" hidden>
            <div class="panel">
                <h2 ${L('કયા ખાનામાં શું છે?', 'What is in each column?')}></h2>
                <div class="fields">${FIELDS.map(([key, gu, en]) => `<div><label for="contact-${key}" ${L(gu, en)}></label><select id="contact-${key}"></select></div>`).join('')}
                    <div><label for="contactSeparator" ${L('આગળના ભાગ અને નામ વચ્ચે', 'Between that part and the name')}></label><input type="text" id="contactSeparator" value="-" maxlength="5"></div>
                </div>
                <p class="note" id="contactSample" aria-live="polite"></p>
            </div>
            <div class="panel">
                <h2 ${L('કેવી રીતે સાચવવું?', 'How should they be saved?')}></h2>
                <p class="note" ${L('Download થયેલી .vcf ફાઇલ ફોનમાં ખોલશો એટલે contacts ઉમેરાઈ જશે.', 'Open the downloaded .vcf file on your phone to add the contacts.')}></p>
                <div class="buttons">
                    <button data-save="all" ${L('બધા contacts, એક ફાઇલમાં', 'All contacts in one file')}></button>
                    <button class="second" data-save="zip" ${L('દરેકની અલગ ફાઇલ (ZIP)', 'A separate file for each (ZIP)')}></button>
                </div>
                <div class="field" style="margin-top:1.5rem">
                    <label for="contactGroup" ${L('અથવા બધા નંબર એક જ contact માં. તેનું નામ:', 'Or all numbers inside one single contact, named:')}></label>
                    <input type="text" id="contactGroup" maxlength="80">
                </div>
                <div class="buttons"><button class="second" data-save="group" ${L('એક જ contact બનાવો', 'Make one contact')}></button></div>
                <p class="note" id="contactDone" role="status"></p>
            </div>
        </div>`;
    const el = id => $(`#${id}`, root);
    let rows = [], fileTitle = 'contacts';

    async function readRows(file) {
        await loadScript('/vendor/xlsx/xlsx.full.min.js');
        try {
            // SheetJS guesses the wrong letters for a Gujarati CSV, so decode that here
            const book = /\.csv$/i.test(file.name) ? XLSX.read((await file.text()).replace(/^\uFEFF/, ''), { type: 'string', raw: true })
                : XLSX.read(await file.arrayBuffer(), { type: 'array' });
            return XLSX.utils.sheet_to_json(book.Sheets[book.SheetNames[0]], { header: 1, defval: '', blankrows: false });
        } catch (error) {
            console.error(error);
            throw new UserError('આ ફાઇલ ખૂલી નહીં. Excel કે CSV ફાઇલ પસંદ કરો.', 'This file could not be opened. Choose an Excel or CSV file.');
        }
    }

    el('contactFile').addEventListener('change', async event => {
        const file = event.target.files[0];
        el('contactWork').hidden = true;
        say(el('contactError'), '', '');
        say(el('contactDone'), '', '');
        if (!file) return;
        try {
            const [header = [], ...body] = await readRows(file);
            if (file !== event.target.files[0]) return;
            if (body.length === 0) throw new UserError('આ ફાઇલમાં ખાનાંનાં નામ નીચે કોઈ માહિતી નથી.', 'There is no data below the column names in this file.');
            rows = body;
            fileTitle = file.name.replace(/\.[^.]+$/, '');
            el('contactGroup').value = fileTitle;
            const used = new Set();
            for (const [key, , , pattern] of FIELDS) {
                const select = el(`contact-${key}`);
                const none = new Option(t('નથી', 'None'), '');
                none.dataset.gu = 'નથી';
                none.dataset.en = 'None';
                select.replaceChildren(none, ...header.map((title, index) => new Option(text(title) || `${index + 1}`, index)));
                const guess = pattern ? header.findIndex((title, index) => !used.has(index) && pattern.test(text(title))) : -1;
                if (guess >= 0) { select.value = guess; used.add(guess); }
            }
            el('contactWork').hidden = false;
            showSample();
        } catch (error) {
            console.error(error);
            say(el('contactError'), error.gu || 'કંઈક ખોટું થયું.', error.en || 'Something went wrong.');
        }
    });

    function people() {
        const column = Object.fromEntries(FIELDS.map(([key]) => [key, el(`contact-${key}`).value]));
        const cell = (row, key) => column[key] === '' ? '' : text(row[column[key]]);
        return rows.map((row, index) => {
            const phones = [phone(cell(row, 'phone')), phone(cell(row, 'phone2'))].filter(Boolean);
            const prefix = cell(row, 'prefix'), name = cell(row, 'name') || phones[0] || `${index + 1}`;
            return { name: prefix ? `${prefix}${el('contactSeparator').value}${name}` : name, phones, email: cell(row, 'email'), organisation: cell(row, 'organisation') };
        }).filter(person => person.phones.length || person.email);
    }
    function showSample() {
        const found = people(), first = found[0];
        const sample = first ? `${first.name}, ${first.phones[0] || first.email}` : '';
        const skipped = rows.length - found.length;
        if (!first) return say(el('contactSample'), 'મોબાઇલ નંબરનું ખાનું પસંદ કરો.', 'Choose the mobile number column.');
        say(el('contactSample'), `${found.length} contacts મળ્યા${skipped ? ` (${skipped} હરોળમાં નંબર નથી)` : ''}. પહેલો: ${sample}`, `${found.length} contacts found${skipped ? ` (${skipped} rows have no number)` : ''}. First: ${sample}`);
    }
    el('contactWork').addEventListener('input', event => { if (event.target.id !== 'contactGroup') showSample(); });

    root.addEventListener('click', event => {
        const mode = event.target.closest('[data-save]')?.dataset.save;
        if (!mode) return;
        const list = people();
        if (list.length === 0) return say(el('contactDone'), 'પહેલાં મોબાઇલ નંબરનું ખાનું પસંદ કરો.', 'Choose the mobile number column first.');
        const type = 'text/vcard;charset=utf-8';
        if (mode === 'all') download(list.map(makeCard).join(''), `${safeFileName(fileTitle)}.vcf`, type);
        if (mode === 'zip') download(makeZip(list.map((person, index) => ({ name: `${index + 1}-${safeFileName(person.name)}.vcf`, text: makeCard(person) }))), `${safeFileName(fileTitle)}.zip`);
        if (mode === 'group') {
            const title = el('contactGroup').value.trim() || fileTitle;
            download(makeGroupCard(title, list), `${safeFileName(title)}.vcf`, type);
        }
        say(el('contactDone'), `${list.length} contacts download થયા.`, `${list.length} contacts downloaded.`);
    });
}
