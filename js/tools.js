// The list of tools. To add one: create js/tools/<file>.js with an exported mount(root, tool),
// add it here, and add the file to SHELL in sw.js so that it works offline.

const icon = paths => `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;

export const GROUPS = [
    { id: 'docs', gu: 'લખાણ અને ફાઇલો', en: 'Text and files' },
    { id: 'time', gu: 'સમય અને તારીખ', en: 'Time and dates' },
    { id: 'convert', gu: 'માપ અને ગણતરી', en: 'Units and numbers' }
];

export const TOOLS = [
    {
        id: 'ocr', group: 'docs', file: 'ocr',
        gu: 'ગુજરાતી OCR', en: 'Gujarati OCR',
        aboutGu: 'ફોટા, scan અને PDF માંથી લખાણ કાઢો', aboutEn: 'Get text out of photos, scans and PDFs',
        words: 'pdf image photo text scan લખાણ ફોટો પુસ્તક',
        icon: icon('<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 9h8M8 12h8M8 15h5"/>')
    },
    {
        id: 'contacts', group: 'docs', file: 'contacts',
        gu: 'Excel માંથી contacts', en: 'Excel to contacts',
        aboutGu: 'નામ-નંબરની યાદી ફોનમાં એકસાથે ઉમેરો', aboutEn: 'Add a list of names and numbers to your phone at once',
        words: 'vcf vcard csv xlsx phone mobile સંપર્ક મોબાઇલ નંબર',
        icon: icon('<path d="M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM3 8h3M3 12h3M3 16h3M8.500 17c.5-2 2-3 4-3s3.500 1 4 3"/><circle cx="12.500" cy="9.500" r="2.200"/>')
    },
    {
        id: 'age', group: 'time', file: 'age',
        gu: 'ઉંમર ગણો', en: 'Age calculator',
        aboutGu: 'વર્ષ, મહિના, દિવસ અને આવતો જન્મદિવસ', aboutEn: 'Years, months, days and the next birthday',
        words: 'birthday dob જન્મ તારીખ વય',
        icon: icon('<path d="M4 20h16M5 20v-7h14v7M5 16c1.500 1.300 3 1.300 4.700 0 1.500 1.300 3 1.300 4.600 0 1.700 1.300 3.200 1.300 4.700 0M12 13V9M12 6.500c-1-1-.8-2 0-3.500.8 1.500 1 2.500 0 3.500z"/>')
    },
    {
        id: 'dates', group: 'time', file: 'dates',
        gu: 'તારીખનો હિસાબ', en: 'Date calculator',
        aboutGu: 'બે તારીખ વચ્ચેના દિવસ, અથવા દિવસ ઉમેરો-બાદ કરો', aboutEn: 'Days between two dates, or add and subtract days',
        words: 'difference days between દિવસ ગણતરી',
        icon: icon('<rect x="4" y="5" width="16" height="15" rx="1"/><path d="M4 10h16M8 3v4M16 3v4M8 15h8M14 13l2 2-2 2"/>')
    },
    {
        id: 'timer', group: 'time', file: 'timer',
        gu: 'Timer અને stopwatch', en: 'Timer and stopwatch',
        aboutGu: 'સમય પૂરો થાય ત્યારે અવાજ, અને lap ની નોંધ', aboutEn: 'A sound when time is up, and lap times',
        words: 'alarm clock ઘડિયાળ સમય',
        icon: icon('<circle cx="12" cy="13.500" r="7.500"/><path d="M12 13.500V9M9.500 3h5M12 3v3M18 6l1.500 1.500"/>')
    },
    {
        id: 'countdown', group: 'time', file: 'countdown',
        gu: 'પ્રસંગનું countdown', en: 'Event countdown',
        aboutGu: 'લગ્ન, પરીક્ષા કે તહેવારને કેટલા દિવસ બાકી?', aboutEn: 'How long until a wedding, exam or festival?',
        words: 'wedding exam festival લગ્ન પરીક્ષા તહેવાર બાકી',
        icon: icon('<path d="M7 3h10M7 21h10M8 3v3.500c0 2 4 3.500 4 5.500s-4 3.500-4 5.500V21M16 3v3.500c0 2-4 3.500-4 5.500s4 3.500 4 5.500V21"/>')
    },
    {
        id: 'land', group: 'convert', file: 'units',
        gu: 'જમીનનું માપ', en: 'Land area',
        aboutGu: 'વીઘા, ગુંઠા, એકર, હેક્ટર, ચોરસ મીટર, વાર', aboutEn: 'Vigha, guntha, acre, hectare, square metre and vaar',
        words: 'bigha vigha guntha acre hectare area ખેતર ક્ષેત્રફળ વાર',
        icon: icon('<path d="M3 17l6-11h12l-6 11zM7 10.500h12M12 6l-6 11"/><path d="M3 20h12"/>')
    },
    {
        id: 'units', group: 'convert', file: 'units',
        gu: 'એકમ બદલો', en: 'Unit converter',
        aboutGu: 'લંબાઈ, વજન, તાપમાન, પ્રવાહી અને data', aboutEn: 'Length, weight, temperature, volume and data',
        words: 'length weight temperature tola kg feet inch mb gb લંબાઈ વજન તાપમાન તોલા ફૂટ ઇંચ કિલો લિટર',
        icon: icon('<path d="M3 15.500L15.500 3 21 8.500 8.500 21zM7 11.500l2 2M10 8.500l3 3M13 5.500l2 2"/>')
    },
    {
        id: 'bases', group: 'convert', file: 'bases',
        gu: 'Binary, hex, decimal', en: 'Binary, hex, decimal',
        aboutGu: 'સંખ્યાને એક પદ્ધતિમાંથી બીજીમાં ફેરવો', aboutEn: 'Convert numbers between number systems',
        words: 'octal number system computer સંખ્યા પદ્ધતિ',
        icon: icon('<path d="M6 5h3v6H6zM15 5l1.500-1v7M6 14l1.500-1v7M13.500 14h3v6h-3z"/>')
    }
];
