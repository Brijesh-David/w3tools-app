// Old Gujarati fonts put Gujarati shapes in the places of English letters. These tables say what each place shows.
// Inside the tables: R reph (the hook of ર્ above a letter), I the sign of િ that is typed before its letter,
// B the upright stroke that completes a half letter.
const fill = (from, text) => Object.fromEntries(text.trim().split(/\s+/).map((value, index) => [from + index, value === '.' ? '' : value]));
const same = text => Object.fromEntries([...text].map(letter => [letter.charCodeAt(0), letter]));

// C-DAC (GIST, ISFOC): GJ-TTAvantika, Dwarika, Krishna, Yashoda and the others
const GIST = {
    ...same('!(),-./:;?'), 0x22: '‘', 0x23: '', 0x24: 'ૐ', 0x25: 'ઽ', 0x26: 'ઃ', 0x27: '’', 0x2A: '।', 0x2B: 'અ',
    ...fill(0x30, '૦ ૧ ૨ ૩ ૪ ૫ ૬ ૭ ૮ ૯'), 0x3C: 'ઇ', 0x3D: 'ઇં', 0x3E: 'ઈ', 0x40: 'ઈં',
    ...fill(0x41, 'ઉ ઉં ઊ ઊં ઋ ૠ ક્ ક ક્ક ક્ર ક્ષ્ ખ્ ખ્ર્ ગ્ ગ્ર્ ઘ્ ઘ્ર્ ઙ ચ્ ચ્ર્ છ જ્ જ જા જી જ્ર જ્ઞ્ ઝ્ ઝ ઝ્ર ઞ્ ટ ટ્ટ ટ્ઠ ઠ ઠ્ઠ ડ ડ્ડ ડ્ઢ ઢ ણ્ ણુ ણૂ ત્ ત્ર્ ત્ત્ થ્ થ્ર્ દ દ્ર દ્મ દ્દ દ્ધ દ્ય દ્વ દૃ ધ્ ધ્ર્ ન્ ન્ર્ ન્ન્ પ્'),
    ...fill(0xA1, 'પ્ર્ ફ્ ફ ફ્ર બ્ બ્ર્ ભ્ ભ્ર્ મ્ મ્ર્ ય્ ્ય ર રુ રૂ રૂ લ્ ળ્ ળ વ્ વ્ર્ શ્ શ્ શ્ર્ શ્ચ્ ષ્ સ્ સ્ર્ હ્ હ હ્ર હૃ હ્મ હ્ય ્ ્ર ં ઁ R Rં'),
    ...fill(0xC9, 'ા I Iં IR IRં I Iં IR IRં ી ીં ીR ીRં ુ ્રુ ુ ુ ૂ ્રૂ ૂ ૂ ૃ ૃ ે ેં ેR ેRં ૈ ૈં ૈR ૈRં ૅ ૅં ૅR ૅRં'),
    ...fill(0xEC, '. . . . . . . . . . . . . . . . .')
};

// LMG (Arun, Laxmi, Manoj, Paras, Rupen, Usha, Vipul) and with small differences Terafont
const LMG = {
    ...fill(0x21, '૧ R ૩ ૪ પ્ ૬ ૃ ૮ ૯ ૭ ત્ર લ ઢ ઈ ળ ડ ક્ષ્ × ઘ , પ ણ જ્ઞ ટ ઠ સ્ સ લ્ ્ર ઇ ળ્ % બ ખ હ મ ભ ા ન જ ય વ છ ી ો દ ફ'), 0x50: '.',
    ...fill(0x51, "ષ્ ચ ક ત ગ અ ધ શ થ ર ે ં ુ ણ્ ૦ શ્ બ્ ખ્ ' મ્ ભ્ ) ન્ ઝ ય્ વ્ ઋ I ? દ્ય : ઉ / ચ્ ( ત્ ગ્ – ધ્ શ્ થ્ શ્ર ૈ ્ર ૂ રૂ"),
    0x88: '’', 0x96: '્ય', 0x97: '‘', 0x98: '’', 0x99: '્ન', 0x9A: 'જ્ઞ્', 0x9B: 'ૐ', 0x9C: 'ત્ર્', 0x9D: 'શ્વ', 0x9E: 'ૈં', 0x9F: '્', 0xA0: ' ',
    ...fill(0xA1, 'દ્દ ઙ દ્વ ક્લ ઁ ! દ્ર ઝ્ર ક્ષ્ ણુ જ્ર " . ઈ Bૃ ૃ જ્ઞ્ય ÷'), 0xB3: '.',
    ...fill(0xB4, '+ ઊ ૅ * ; દૃ પ્ત ડ્ડ ૨ ખ્ન ત્ન ત્ત ત્ત્ય ૌ I Iં ીં Rં શ્ન શ્ર ત્ર્ય ક્ત ક્ર ફ્ર ક્ર દ્મ ટ્ટ દૃ લ્લ ઌ જી ક્ષ્ય જા Bુ Bૂ । ષ ક્ષ ષ્ટ દ્દ ઝ્ર પ્ર ક્ક જ્ સ્ત્ર 卐 દ્ધ દ્ર દ્વ દ્બ હ્ય ઈં ઇં ઊ ઊં ઉં હૃ હ્લ હ્ન હ્મ હ્વ હૃ [ ] ઢ્ઢ ઠ્ઠ ઙ્ખ ઙ્ક ડ્ઢ ઙ્ગ ઙ્મ ઙ્ઘ શ્ચ જ્જ ન્ન્')
};
const TERAFONT = { ...LMG, 0xC0: 'ત્ત્', 0xC9: 'ક્' };

// Gujrati Saral 1 to 4
const SARAL = {
    ...fill(0x21, 'ઢ " ઠ થ્ ળ્ શ્ \' ક્ષ્ જ્ઞ ષ્ જી , -'), 0x2E: '.',
    ...fill(0x2F, '્ર છ ઋ ધ ટ થ ળ ઘ શ્ર ષ ક્ષ : ; ૃ જા ં ? ધ્ અ બ્ ચ્ ડ ૈ ફ્ ગ્ હ્ ી જ્ ક્ લ્ મ્ ન્ ૌ પ્ ખ્ R સ્ ત્ ૂ વ્ ભ્ શ્ ય્ ઝ્ ઇ ્ ઉ ઘ્ ઼ ણ ા બ ચ દ ે ફ ગ હ I જ ક લ મ ન ો પ ખ ર સ ત ુ વ ભ શ ય ઝ ઈ ત્ત ઊ ણ્'),
    0x82: 'આ', 0x83: 'એ', 0x84: 'ઐ', 0x85: 'ઓ', 0x86: 'ઔ', 0x87: 'અં', 0x88: 'અઃ', 0x89: 'ઙ', 0x8A: 'ડ઼', 0x8B: 'ઞ', 0x8C: 'ઞ્', 0x8D: 'ઢ઼', 0x8E: 'ત્ર', 0x8F: 'ત્ર્', 0x90: 'જ્ઞ્',
    0x97: 'ૐ', 0x98: 'ઽ', 0x9A: '।', 0x9B: '॥', 0x9C: 'ઁ', 0xA0: ' ', 0xA1: 'ક્ક', 0xA2: 'ક્ર',
    ...fill(0xA4, 'ટ્ટ ટ્ઠ ટ્ય ટ્ર . ઠ્ઠ ઠ્ય . ડ્ડ . . ઢ્ઢ ઢ્ય . ત્ત્ . દ્દ દ્ધ દ્મ દ્ય દ્ર દ્વ . ફ્ર . રૂ . હૃ હ્મ હ્ય . શ્ચ શ્ન . સ્ત્ર . ૦ ૧ ૨ ૩ ૪ ૫ ૬ ૭ ૮ ૯ 0 1 2 3 4 5 6 7 8 9 ( ) * + - × ÷ / $')
};

// HARI and GHANSHYAM
const HARI = {
    ...same('!%+,-./:;=?'), 0x22: '’', 0x23: 'ત્ર્', 0x24: 'રૂ', 0x26: 'ુ', 0x27: '‘', 0x28: 'I', 0x29: 'ી', 0x2A: 'ૂ',
    ...fill(0x30, '૦ ૧ ૨ ૩ ૪ ૫ ૬ ૭ ૮ ૯'), 0x3C: 'R', 0x3E: 'ં',
    ...fill(0x40, 'રુ સ્ ભ છ ડ ઈ ધ ઘ હ્ય I જી ખ ળ હ્મ ણ ષ્ ષ ઢ ત્ શ ટ ઊ શ્વ દ્ર જ્ઞ થ ૃ ે ્ર ૈ ્ર ત્ત્ ્ અ બ ચ દ ઇ ફ ગ હ ા જ ક લ મ ન દ્વ પ ઠ ર સ ત ઉ વ દ્ય ક્ષ ય ઝ ( ્ર ) શ્ર'),
    0x82: 'ં', 0x83: 'ે', 0x84: 'ીR', 0x85: 'ીRં', 0x86: 'Rં', 0x87: 'ઁ', 0x88: 'ૅ', 0x89: 'ુ', 0x8A: 'ૂ', 0x8B: '_', 0x91: '।', 0x92: '*', 0x95: '•', 0x96: '_', 0x97: '–', 0x98: '[', 0x99: ']', 0x9A: '{', 0x9B: '}', 0x9F: '°', 0xA0: ' ',
    ...fill(0xA1, '√ × ÷ ■ ★'), 0xAC: '●',
    ...fill(0xB1, 'ક્ ખ્ ગ્ ઘ્ ચ્ જ્ ણ્ થ્ ધ્ ન્ ્ન પ્ . બ્ ભ્ મ્ ય્ ્ય લ્ વ્ શ્ શ્ ળ્ ક્ષ્ જ્ઞ્ ક્ક ચ્ચ જ્જ ટ્ટ ઠ્ઠ ડ્ડ ઢ્ઢ દ્દ ન્ન લ્લ જા જ્ર ષ્ટ ષ્ઠ દૃ દ્ગ દ્બ દ્ઘ દ્ધ દ્ભ દ્મ પ્ત સ્ત્ર શ્ચ શ્ન હૃ ઋ ખ્ન'),
    0xF8: '卐', 0xFA: 'ૐ'
};

// The test on the name of a font, for Word files
export const OLD_FONTS = [
    { id: 'gist', name: 'GJ-TT… (C-DAC: Avantika, Dwarika, Krishna, Yashoda…)', table: GIST, test: /^gj-?tt|^gist-gj|^isfoc-guj/i },
    { id: 'lmg', name: 'LMG (Arun, Laxmi, Manoj, Rupen, Usha, Vipul), GujratiLys', table: LMG, test: /^lmg|gujratilys/i },
    { id: 'terafont', name: 'Terafont (Trilochan, Chandan, Varun…)', table: TERAFONT, test: /terafont/i },
    { id: 'saral', name: 'Gujrati Saral 1–4', table: SARAL, test: /saral/i },
    { id: 'hari', name: 'HARI, GHANSHYAM', table: HARI, test: /^hari\b|ghanshyam/i }
];

// Windows shows places 80 to 9F as these letters
const PLACES = Object.fromEntries([['€', 0x80], ['‚', 0x82], ['ƒ', 0x83], ['„', 0x84], ['…', 0x85], ['†', 0x86], ['‡', 0x87], ['ˆ', 0x88], ['‰', 0x89], ['Š', 0x8A], ['‹', 0x8B], ['Œ', 0x8C], ['Ž', 0x8E], ['‘', 0x91], ['’', 0x92], ['“', 0x93], ['”', 0x94], ['•', 0x95], ['–', 0x96], ['—', 0x97], ['˜', 0x98], ['™', 0x99], ['š', 0x9A], ['›', 0x9B], ['œ', 0x9C], ['ž', 0x9E], ['Ÿ', 0x9F], ['∙', 0xB7], ['ˉ', 0xAF]].map(([letter, place]) => [letter.codePointAt(0), place]));

const LETTER = '[ક-હ]઼?', CLUSTER = `(?:${LETTER}્)*${LETTER}`, SIGN = '[ા-ૌ]';
const rule = (text, flags = 'g') => new RegExp(text.replaceAll('{K}', CLUSTER).replaceAll('{S}', SIGN), flags);
const RULES = [
    [/્?B/g, ''], [/્ા/g, ''], [/્્+/g, '્'], // the stroke completes a half letter
    [rule('({S}+)(્ર)'), '$2$1'], [rule('([ંઁ])({S})'), '$2$1'],
    [rule('IR(ં?)({K})'), 'ર્$2િ$1'], [rule('I(ં?)({K})R'), 'ર્$2િ$1'], [rule('I(ં?)({K})'), '$2િ$1'],
    [rule('({K})({S}*)R'), 'ર્$1$2'],
    [/ાે|ેા/g, 'ો'], [/ાૈ|ૈા/g, 'ૌ'], [/ાૅ|ૅા/g, 'ૉ'],
    [/અા/g, 'આ'], [/આે|અો/g, 'ઓ'], [/આૈ|અૌ/g, 'ઔ'], [/આૅ|અૉ/g, 'ઑ'], [/અે/g, 'એ'], [/અૈ/g, 'ઐ'], [/અૅ/g, 'ઍ'],
    [rule('([ંઁ])({S})'), '$2$1'], [/([ંઃ])\1+/g, '$1'],
    [/I/g, 'િ'], [/R/g, 'ર્']
];
const DIGIT = /[૦-૯]/;

export function toUnicode(text, id) {
    const { table } = OLD_FONTS.find(font => font.id === id);
    const codes = [...text].map(letter => { const code = letter.codePointAt(0); return code >= 0xF020 && code <= 0xF0FF ? code - 0xF000 : PLACES[code] ?? code; });
    const shown = codes.map((code, index) => {
        if (code === 0xA0 && id === 'terafont' && [0x52, 0x4B, 0x48].includes(codes[index + 1])) return 'ઞ્';
        return table[code] ?? (code > 0xFF || code <= 0x20 ? String.fromCodePoint(code) : '');
    });
    // These fonts have no 2 and 5 of their own: ર and પ look the same and are typed in their place
    if (id === 'lmg' || id === 'terafont') {
        const near = index => DIGIT.test(shown[index] || '') || (/[.,/]/.test(shown[index] || '') && (DIGIT.test(shown[index - 1] || '') && DIGIT.test(shown[index + 1] || '')));
        for (let round = 0; round < 2; round++) for (const order of [shown.keys(), [...shown.keys()].reverse()]) for (const index of order) {
            const digit = { 0x5A: '૨', 0x35: '૫' }[codes[index]];
            if (digit && (near(index - 1) || near(index + 1))) shown[index] = digit;
        }
    }
    return RULES.reduce((result, [from, to]) => result.replace(from, to), shown.join('')).normalize('NFC');
}

// Which table turns the text into real words? Words that everybody uses count for it, impossible spellings against it.
const COMMON = new Set('છે અને આ એ તે કે જે ના ની નું નો ને માં થી પણ હતું હતો હતી હતા કરે કરી કરો કરવા માટે સાથે બે એક તો જ છું છીએ હું અમે તમે આપ શ્રી થાય હોય પર બધા વગેરે જેમ એમ દરેક ગુજરાત ગુજરાતી તારીખ નામ રહે પછી ત્યારે જ્યારે કોઈ'.split(' '));
export function score(unicode) {
    const words = unicode.match(/[઀-૿]+/g) || [];
    if (words.length === 0) return -1;
    const known = words.filter(word => COMMON.has(word)).length, endings = words.filter(word => word.length > 3 && /(માં|નું|ના|ની|નો|ને|થી|વું|વા|શે)$/.test(word)).length;
    const wrong = (unicode.match(/(^|[^ક-હ઼ા-્])[ા-્]|[ા-ૌ][ા-ૌ]|્(?![ક-હ])|[અ-ઔ][ા-્]/g) || []).length;
    return (known * 3 + endings - wrong * 2) / words.length;
}
export function guess(text) {
    const tried = OLD_FONTS.map(({ id }) => ({ id, score: score(toUnicode(text.slice(0, 6000), id)) })).sort((a, b) => b.score - a.score);
    if (tried[0].score <= -0.5) return null;
    // LMG and Terafont are alike except for two places, which are half letters only in Terafont
    return tried[0].id === 'lmg' && /É[TIQ8G;]|À[JI]/.test(text) ? 'terafont' : tried[0].id;
}

// In the C-DAC fonts ર sits on an invisible letter (the soft hyphen), which many programs drop while copying
export const lostRa = (text, id) => id === 'gist' && !text.includes('\u00AD') && (text.match(/É/g) || []).length > 12;
