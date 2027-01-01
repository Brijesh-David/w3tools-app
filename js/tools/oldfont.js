import { $, L, LA, say, copyText, download, safeFileName, UserError } from '../core.js';
import { baseName, showProblem, clearStatus } from '../pdf.js';
import { OLD_FONTS, toUnicode, guess, lostRa } from '../oldfonts.js';
import { changeWord } from '../worddoc.js';

// Old text files are often not in UTF-8
async function readText(file) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (bytes[0] === 0xFF && bytes[1] === 0xFE) return new TextDecoder('utf-16le').decode(bytes);
    try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { return new TextDecoder('windows-1252').decode(bytes); }
}

export function mount(root) {
    root.innerHTML = `
        <div class="panel">
            <label for="oldText" ${L('જૂના font નું લખાણ', 'Text in the old font')}></label>
            <textarea id="oldText" rows="6" spellcheck="false" ${LA('placeholder', 'અહીં paste કરો. તે આવું દેખાશે: +©ÉÉ­Ò અથવા VDFZL', 'Paste here. It looks like this: +©ÉÉ­Ò or VDFZL')}></textarea>
            <div class="fields oldfont-fields">
                <div><label for="oldFile" ${L('અથવા ફાઇલ પસંદ કરો (.txt, .docx)', 'Or choose a file (.txt, .docx)')}></label><input type="file" id="oldFile" accept=".txt,.docx,text/plain"></div>
                <div><label for="oldFont" ${L('જૂનો font', 'Old font')}></label><select id="oldFont"><option value="" ${L('આપોઆપ ઓળખો', 'Recognise it')}></option>${OLD_FONTS.map(({ id, name }) => `<option value="${id}">${name}</option>`).join('')}</select></div>
            </div>
            <p class="note" id="oldStatus" role="status"></p>
            <p class="warn" id="oldWarning" role="alert"></p>
        </div>
        <div class="panel">
            <label for="newText" ${L('Unicode ગુજરાતી (અહીં જ સુધારી શકાય)', 'Unicode Gujarati (you can correct it here)')}></label>
            <textarea id="newText" rows="8" lang="gu"></textarea>
            <div class="buttons"><button type="button" id="newCopy" ${L('Copy કરો', 'Copy')}></button><button type="button" class="second" id="newSave" ${L('.txt download કરો', 'Download .txt')}></button><button type="button" class="second" id="newWord" hidden ${L('નવી Word ફાઇલ download કરો', 'Download the new Word file')}></button></div>
            <p class="note" ${L('વાપરતાં પહેલાં એક વાર વાંચી લો. જોડાક્ષરમાં ક્યાંક સુધારો જોઈ શકે.', 'Read it once before you use it. Some joined letters may need a correction.')}></p>
        </div>`;
    const el = id => $(`#${id}`, root), nameOf = id => OLD_FONTS.find(font => font.id === id).name;
    let wordFile = null, wordBlob = null, title = 'unicode', turn = 0;

    function changeText() {
        const text = el('oldText').value, id = el('oldFont').value || (text.trim() ? guess(text) : null);
        clearStatus(el('oldStatus'));
        say(el('oldWarning'), '', '');
        if (!text.trim()) { el('newText').value = ''; return; }
        if ((text.match(/[઀-૿]/g) || []).length > 3 && !el('oldFont').value) {
            el('newText').value = text;
            return say(el('oldStatus'), 'આ લખાણ પહેલેથી Unicode માં છે.', 'This text is already in Unicode.');
        }
        if (!id) {
            el('newText').value = '';
            return say(el('oldStatus'), 'Font ઓળખાયો નહીં. ઉપરથી font પસંદ કરો.', 'The font was not recognised. Please choose it above.');
        }
        el('newText').value = toUnicode(text, id);
        say(el('oldStatus'), `Font: ${nameOf(id)}`, `Font: ${nameOf(id)}`);
        if (lostRa(text, id)) say(el('oldWarning'), 'આ લખાણમાં એકેય "ર" નથી. Copy કરતાં તે ખોવાઈ ગયા લાગે છે. ફાઇલ પસંદ કરો, અથવા સીધું Word માંથી copy કરો.', 'There is no "ર" in this text. It seems to have been lost while copying. Choose the file, or copy straight from Word.');
    }
    async function changeFile() {
        const mine = ++turn;
        clearStatus(el('oldStatus'));
        say(el('oldWarning'), '', '');
        say(el('oldStatus'), 'ફાઇલ વંચાય છે…', 'Reading the file…');
        try {
            const result = await changeWord(wordFile, el('oldFont').value);
            if (mine !== turn) return;
            wordBlob = result.found.length ? result.blob : null;
            el('newWord').hidden = !wordBlob;
            el('newText').value = result.text;
            if (!result.found.length) throw new UserError('આ Word ફાઇલમાં અમને ઓળખીતો જૂનો font મળ્યો નહીં. ઉપરથી font પસંદ કરો.', 'No old font that we know was found in this Word file. Please choose the font above.');
            const names = result.found.map(nameOf).join(', ');
            say(el('oldStatus'), `Word ફાઇલ બદલાઈ. Font: ${names}`, `The Word file was changed. Font: ${names}`);
        } catch (error) {
            console.error(error);
            if (mine === turn) showProblem(el('oldStatus'), error);
        }
    }
    const change = () => wordFile ? changeFile() : changeText();
    el('oldText').addEventListener('input', () => {
        turn++;
        wordFile = wordBlob = null;
        title = 'unicode';
        el('oldFile').value = '';
        el('newWord').hidden = true;
        changeText();
    });
    el('oldFont').addEventListener('change', change);
    el('oldFile').addEventListener('change', async event => {
        const file = event.target.files[0];
        if (!file) return;
        turn++;
        wordFile = wordBlob = null;
        el('newWord').hidden = true;
        title = safeFileName(baseName(file));
        if (/\.docx$/i.test(file.name)) {
            wordFile = file;
            el('oldText').value = '';
            return changeFile();
        }
        el('oldText').value = await readText(file);
        changeText();
    });
    el('newCopy').addEventListener('click', event => copyText(event.currentTarget, el('newText').value));
    el('newSave').addEventListener('click', () => download(`\uFEFF${el('newText').value}`, `${title}-unicode.txt`));
    el('newWord').addEventListener('click', () => { if (wordBlob) download(wordBlob, `${title}-unicode.docx`); });
}
