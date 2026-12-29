// Reading an Excel or CSV file, shared by the tools that start from a list
import { loadScript, UserError } from './core.js';

const text = value => value === null || value === undefined ? '' : String(value).trim();

async function openSheet(file, options) {
    await loadScript('/vendor/xlsx/xlsx.full.min.js');
    try {
        // SheetJS guesses the wrong letters for a Gujarati CSV, so decode that here
        const book = /\.csv$/i.test(file.name) ? XLSX.read((await file.text()).replace(/^\uFEFF/, ''), { type: 'string', raw: true })
            : XLSX.read(await file.arrayBuffer(), { type: 'array', ...options });
        return { sheet: book.Sheets[book.SheetNames[0]], date1904: Boolean(book.Workbook?.WBProps?.date1904) };
    } catch (error) {
        console.error(error);
        throw new UserError('આ ફાઇલ ખૂલી નહીં. Excel કે CSV ફાઇલ પસંદ કરો.', 'This file could not be opened. Choose an Excel or CSV file.');
    }
}
const toRows = sheet => XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', blankrows: false });

// The rows with their stored values: numbers stay numbers
export const readRows = async file => toRows((await openSheet(file)).sheet);

// The first row as unique column names and the others as text, the way a person sees them in Excel
export async function readTable(file) {
    const { sheet, date1904 } = await openSheet(file, { cellNF: true });
    for (const cell of Object.values(sheet)) {
        if (cell?.t !== 'n') continue;
        const format = String(cell.z ?? 'General');
        const date = XLSX.SSF.is_date(format) && /[dy]/i.test(format) ? XLSX.SSF.parse_date_code(cell.v, { date1904 }) : null;
        // Dates are written the Indian way; long numbers such as mobile numbers keep every digit
        cell.v = date ? `${String(date.d).padStart(2, '0')}/${String(date.m).padStart(2, '0')}/${date.y}` : /^(General|@)$/i.test(format) ? String(cell.v) : cell.w ?? String(cell.v);
        cell.t = 's';
    }
    const [header = [], ...body] = toRows(sheet);
    const rows = body.map(row => row.map(text)).filter(row => row.some(Boolean));
    if (rows.length === 0) throw new UserError('આ ફાઇલમાં ખાનાંનાં નામ નીચે કોઈ માહિતી નથી.', 'There is no data below the column names in this file.');
    const used = new Set(), columns = [];
    header.forEach((title, index) => {
        if (!text(title) && !rows.some(row => row[index])) return;
        const name = text(title).replace(/[{}\s]+/g, ' ').trim().normalize('NFC') || `${index + 1}`;
        let unique = name;
        for (let number = 2; used.has(unique); number++) unique = `${name} ${number}`;
        used.add(unique);
        columns.push({ name: unique, index });
    });
    return { columns: columns.map(column => column.name), rows: rows.map(row => Object.fromEntries(columns.map(({ name, index }) => [name, row[index] ?? '']))) };
}
