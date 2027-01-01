// Word files (.docx): changes the text that is written in old Gujarati fonts and leaves everything else as it is
import { loadScript, makeZip, UserError } from './core.js';
import { OLD_FONTS, toUnicode } from './oldfonts.js';

const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main', NEW_FONT = 'Nirmala UI'; // comes with Windows
const child = (element, name) => element ? [...element.children].find(node => node.localName === name) : undefined;
const value = (element, name = 'val') => element?.getAttributeNS(W, name) || '';
const fontOf = properties => { const fonts = child(properties, 'rFonts'); return value(fonts, 'ascii') || value(fonts, 'hAnsi') || value(fonts, 'cs'); };
const owner = node => { for (let up = node.parentElement; up; up = up.parentElement) if (up.localName === 'p') return up; };
const oldFont = name => OLD_FONTS.find(font => font.test.test(name))?.id || null;

// Gujarati in Unicode takes its font, size and weight from the settings for "complex" letters
function renew(properties) {
    const document = properties.ownerDocument, make = name => document.createElementNS(W, `w:${name}`);
    const fonts = child(properties, 'rFonts') || properties.insertBefore(make('rFonts'), child(properties, 'rStyle')?.nextSibling || properties.firstChild);
    [...fonts.attributes].forEach(attribute => fonts.removeAttributeNode(attribute));
    ['ascii', 'hAnsi', 'cs'].forEach(name => fonts.setAttributeNS(W, `w:${name}`, NEW_FONT));
    for (const [name, twin] of [['b', 'bCs'], ['i', 'iCs'], ['sz', 'szCs']]) {
        const own = child(properties, name);
        if (!own) continue;
        child(properties, twin)?.remove();
        const copy = make(twin);
        if (own.hasAttributeNS(W, 'val')) copy.setAttributeNS(W, 'w:val', value(own));
        own.after(copy);
    }
}

// Fonts can also come from the style of a run or paragraph, or from the style that one is based on
function readStyles(xml) {
    const styles = new Map(), defaults = fontOf(xml?.getElementsByTagNameNS(W, 'rPrDefault')[0]?.firstElementChild);
    for (const style of xml?.getElementsByTagNameNS(W, 'style') || []) styles.set(value(style, 'styleId'), { font: fontOf(child(style, 'rPr')), base: value(child(style, 'basedOn')), usual: value(style, 'default') === '1' && value(style, 'type') === 'paragraph' });
    const usual = [...styles].find(([, style]) => style.usual)?.[0];
    return (...ids) => {
        for (let id of [...ids, usual]) for (let depth = 0; id && depth < 12; depth++) {
            const style = styles.get(id);
            if (style?.font) return style.font;
            id = style?.base;
        }
        return defaults;
    };
}

// forced: the table to use for all text that is not Unicode yet, when the file does not name an old font
export async function changeWord(file, forced) {
    await loadScript('/vendor/xlsx/xlsx.full.min.js');
    let files;
    try {
        const box = XLSX.CFB.read(new Uint8Array(await file.arrayBuffer()), { type: 'array' });
        files = box.FileIndex.map((entry, index) => ({ name: box.FullPaths[index].replace(/^Root Entry\//, ''), data: new Uint8Array(entry.content || []), folder: entry.type !== 2 })).filter(entry => !entry.folder && !entry.name.endsWith('/') && !entry.name.includes('\u0001'));
        if (!files.some(entry => entry.name === 'word/document.xml')) throw new Error('no document');
    } catch (error) {
        console.error(error);
        throw new UserError('આ Word ફાઇલ ખૂલી નહીં. જૂની .doc હોય તો Word માં "Save As" કરીને .docx બનાવો.', 'This Word file could not be opened. If it is an old .doc, use "Save As" in Word to make a .docx.');
    }
    const parse = name => { const entry = files.find(item => item.name === name); return entry && new DOMParser().parseFromString(new TextDecoder().decode(entry.data), 'application/xml'); };
    const write = (name, xml) => { files.find(item => item.name === name).data = new TextEncoder().encode(new XMLSerializer().serializeToString(xml)); };
    const stylesXml = parse('word/styles.xml'), styleFont = readStyles(stylesXml), found = new Set(), text = [];

    for (const { name } of files.filter(entry => /^word\/(document|header\d*|footer\d*|footnotes|endnotes)\.xml$/.test(entry.name))) {
        const xml = parse(name);
        for (const paragraph of xml.getElementsByTagNameNS(W, 'p')) {
            const paragraphStyle = value(child(child(paragraph, 'pPr'), 'pStyle'));
            let group = null, line = '';
            const finish = () => {
                if (!group) return;
                const changed = group.id ? toUnicode(group.text, group.id) : group.text;
                if (group.id) group.nodes.forEach((node, index) => { node.textContent = index ? '' : changed; node.setAttribute('xml:space', 'preserve'); });
                line += changed;
                group = null;
            };
            for (const run of paragraph.getElementsByTagNameNS(W, 'r')) {
                if (owner(run) !== paragraph) continue; // belongs to a text box inside
                const properties = child(run, 'rPr'), font = fontOf(properties) || styleFont(value(child(properties, 'rStyle')), paragraphStyle), look = properties ? new XMLSerializer().serializeToString(properties) : '';
                const words = [...run.children].filter(node => node.localName === 't').map(node => node.textContent).join('');
                const id = oldFont(font) || (forced && words && !/[઀-૿]/.test(words) ? forced : null);
                for (const node of [...run.children]) {
                    if (node.localName === 't') {
                        // A word can be spread over several runs that look the same; its letters have to be read together
                        if (group && (group.id !== id || group.look !== look)) finish();
                        group ??= { id, look, text: '', nodes: [] };
                        group.text += node.textContent;
                        group.nodes.push(node);
                    } else if (['tab', 'br', 'cr'].includes(node.localName)) { finish(); line += node.localName === 'tab' ? '\t' : '\n'; }
                }
                if (id && words) {
                    found.add(id);
                    const own = properties || run.insertBefore(xml.createElementNS(W, 'w:rPr'), run.firstChild);
                    renew(own);
                }
            }
            finish();
            if (name === 'word/document.xml') text.push(line);
        }
        write(name, xml);
    }
    if (stylesXml) {
        for (const style of stylesXml.getElementsByTagNameNS(W, 'style')) { const properties = child(style, 'rPr'); if (oldFont(fontOf(properties))) renew(properties); }
        write('word/styles.xml', stylesXml);
    }
    return { found: [...found], text: text.join('\n'), blob: new Blob([makeZip(files.map(({ name, data }) => ({ name, data })))], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }) };
}
