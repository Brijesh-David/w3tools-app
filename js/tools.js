// The list of tools. To add one: create js/tools/<file>.js with an exported mount(root, tool), add it
// here, draw its picture in js/icons.js, and add the file to SHELL in sw.js so that it works offline.

export const GROUPS = [
    { id: 'text', gu: 'લખાણ', en: 'Text' },
    { id: 'pdf', gu: 'PDF', en: 'PDF' },
    { id: 'photo', gu: 'ફોટા', en: 'Photos' },
    { id: 'phone', gu: 'ફોન અને internet', en: 'Phone and internet' },
    { id: 'money', gu: 'પૈસા', en: 'Money' },
    { id: 'time', gu: 'સમય અને તારીખ', en: 'Time and dates' },
    { id: 'units', gu: 'માપ અને સંખ્યા', en: 'Units and numbers' }
];

export const TOOLS = [
    {
        id: 'ocr', group: 'text', file: 'ocr', gu: 'ગુજરાતી OCR', en: 'Gujarati OCR',
        aboutGu: 'ફોટા, scan અને PDF માંથી લખાણ કાઢો', aboutEn: 'Get text out of photos, scans and PDFs',
        words: 'pdf image photo text scan લખાણ ફોટો પુસ્તક'
    },
    {
        id: 'sort', group: 'text', file: 'sort', gu: 'કક્કાવારી ગોઠવણી', en: 'Sort a list',
        aboutGu: 'નામ કે શબ્દોની યાદી ક્રમમાં ગોઠવો', aboutEn: 'Put names or words in alphabetical order',
        words: 'kakko alphabetical order કક્કો યાદી નામ ક્રમ'
    },
    {
        id: 'text', group: 'text', file: 'text', gu: 'શબ્દ ગણો, અંક બદલો', en: 'Count and tidy text',
        aboutGu: 'શબ્દો-અક્ષરો ગણો, ૧૨૩ ↔ 123, વધારાની જગ્યા કાઢો', aboutEn: 'Count words, change ૧૨૩ ↔ 123, remove extra spaces',
        words: 'word count letters digits અક્ષર ગણતરી આંકડા'
    },
    {
        id: 'oldfont', group: 'text', file: 'oldfont', gu: 'જૂના font → Unicode', en: 'Old font to Unicode',
        aboutGu: 'GJ-TT, LMG, Terafont, Saral નું લખાણ સાદા ગુજરાતીમાં', aboutEn: 'Text in GJ-TT, LMG, Terafont or Saral as normal Gujarati',
        words: 'convert converter non-unicode legacy lmg arun gist isfoc terafont saral hari ghanshyam krishna word docx ફોન્ટ યુનિકોડ ફેરવો જૂનું'
    },
    {
        id: 'paper', group: 'pdf', file: 'paper', gu: 'પ્રશ્ન બેંકમાંથી પેપર', en: 'Paper from a question bank',
        aboutGu: 'જોઈતા પ્રશ્નો પસંદ કરો, smart board પર બતાવો કે print કરો', aboutEn: 'Pick questions, then show them on a smart board or print',
        words: 'question bank paper exam test teacher school smart board પ્રશ્નબેંક પ્રશ્નપત્ર પરીક્ષા કસોટી શિક્ષક શાળા બોર્ડ'
    },
    {
        id: 'pdfmerge', group: 'pdf', file: 'pdfmerge', gu: 'PDF જોડો', en: 'Join PDFs',
        aboutGu: 'બે કે વધુ PDF ની એક ફાઇલ બનાવો', aboutEn: 'Make one file from two or more PDFs',
        words: 'merge combine jodo ભેગી'
    },
    {
        id: 'pdfsplit', group: 'pdf', file: 'pdfsplit', gu: 'PDF છૂટી પાડો', en: 'Split a PDF',
        aboutGu: 'અમુક પાનાં અલગ કાઢો કે ભાગ પાડો', aboutEn: 'Take out some pages or split into parts',
        words: 'split extract remove delete pages પાનાં કાઢો'
    },
    {
        id: 'pdfpages', group: 'pdf', file: 'pdfpages', gu: 'પાનાં ગોઠવો, ફેરવો', en: 'Arrange pages',
        aboutGu: 'પાનાંનો ક્રમ બદલો, ફેરવો કે કાઢો', aboutEn: 'Reorder, turn or remove pages',
        words: 'rotate reorder order આડું ઊભું ક્રમ'
    },
    {
        id: 'pdfcrop', group: 'pdf', file: 'pdfcrop', gu: 'PDF કાપો (crop)', en: 'Crop a PDF',
        aboutGu: 'પાનાનો જોઈતો ભાગ રાખીને નવી PDF બનાવો', aboutEn: 'Keep a part of the pages as a new PDF',
        words: 'crop cut trim margin કિનારી કાપો ભાગ'
    },
    {
        id: 'pdfsmall', group: 'pdf', file: 'pdfsmall', gu: 'PDF નાની કરો (KB)', en: 'Make a PDF smaller (KB)',
        aboutGu: 'ફોર્મની KB મર્યાદામાં PDF લાવો', aboutEn: 'Bring a PDF under a KB limit',
        words: 'compress reduce size form upload ફોર્મ મોટી'
    },
    {
        id: 'img2pdf', group: 'pdf', file: 'img2pdf', gu: 'ફોટામાંથી PDF', en: 'Photos to PDF',
        aboutGu: 'ઘણા ફોટાની એક PDF બનાવો', aboutEn: 'Make one PDF from many photos',
        words: 'jpg image document scan ફોટો દસ્તાવેજ'
    },
    {
        id: 'pdf2img', group: 'pdf', file: 'pdf2img', gu: 'PDF માંથી ફોટા', en: 'PDF to photos',
        aboutGu: 'દરેક પાનાનો JPG ફોટો બનાવો', aboutEn: 'Make a JPG photo of every page',
        words: 'jpg png image convert ફોટો'
    },
    {
        id: 'pdfsign', group: 'pdf', file: 'pdfsign', gu: 'PDF પર સહી-સિક્કો', en: 'Sign or stamp a PDF',
        aboutGu: 'સહી કે સિક્કાનો ફોટો PDF પર મૂકો', aboutEn: 'Put your signature or stamp on a PDF',
        words: 'signature stamp seal sahi sikko સહી સિક્કો'
    },
    {
        id: 'pdftext', group: 'pdf', file: 'pdftext', gu: 'PDF માં લખો', en: 'Write on a PDF',
        aboutGu: 'ફોર્મમાં લખાણ, તારીખ અને ✓ ઉમેરો', aboutEn: 'Add words, dates and ✓ to a form',
        words: 'fill form text tick type ફોર્મ ભરો લખાણ ટિક'
    },
    {
        id: 'pdfnumber', group: 'pdf', file: 'pdfnumber', gu: 'પાના નંબર મૂકો', en: 'Add page numbers',
        aboutGu: 'દરેક પાના પર નંબર, 123 કે ૧૨૩ માં', aboutEn: 'A number on every page, as 123 or ૧૨૩',
        words: 'page number numbering પાનાં ક્રમ નંબર'
    },
    {
        id: 'pdfmark', group: 'pdf', file: 'pdfmark', gu: 'PDF પર watermark', en: 'Watermark a PDF',
        aboutGu: 'દરેક પાના પર ઝાંખું નામ કે logo', aboutEn: 'A faint name or logo on every page',
        words: 'watermark copy logo school નકલ વોટરમાર્ક શાળા'
    },
    {
        id: 'pdfnup', group: 'pdf', file: 'pdfnup', gu: 'એક કાગળ પર 2 કે 4 પાનાં', en: '2 or 4 pages on a sheet',
        aboutGu: 'Print માં કાગળ બચાવો', aboutEn: 'Save paper when printing',
        words: 'nup print paper save handout કાગળ બચાવો છાપો'
    },
    {
        id: 'pdfhide', group: 'pdf', file: 'pdfhide', gu: 'PDF માં ઢાંકો કે ભૂંસો', en: 'Hide or erase in a PDF',
        aboutGu: 'આધાર નંબર, header કે logo એક કે બધાં પાનાં પરથી કાઢો', aboutEn: 'Remove an Aadhaar number, header or logo from one page or all',
        words: 'redact aadhaar aadhar black white box erase remove header footer hide mask ભૂંસો સફેદ આધાર છુપાવો કાળું ઢાંકો'
    },
    {
        id: 'photokb', group: 'photo', file: 'photokb', gu: 'ફોટો-સહી KB માં', en: 'Photo or signature in KB',
        aboutGu: 'ફોર્મમાં માગેલા માપ અને KB પ્રમાણે ફોટો બનાવો', aboutEn: 'Make a photo with the size and KB a form asks for',
        words: 'compress resize form signature exam sarkari સહી ફોર્મ પરીક્ષા નાનો crop'
    },
    {
        id: 'passport', group: 'photo', file: 'passport', gu: 'પાસપોર્ટ ફોટો sheet', en: 'Passport photo sheet',
        aboutGu: 'એક કાગળ પર ઘણા ફોટા, print માટે તૈયાર', aboutEn: 'Many photos on one sheet, ready to print',
        words: 'print a4 4x6 visa stamp size પાસપોર્ટ છાપો'
    },
    {
        id: 'idcard', group: 'photo', file: 'idcard', gu: 'Excel માંથી ID card, પ્રમાણપત્ર', en: 'ID cards and certificates',
        aboutGu: 'યાદીમાંથી બધાનાં card કે પ્રમાણપત્ર એકસાથે બનાવો', aboutEn: 'Make cards or certificates for a whole Excel list at once',
        words: 'excel id card icard certificate school student badge print ઓળખપત્ર આઇકાર્ડ આઈકાર્ડ સર્ટિફિકેટ શાળા વિદ્યાર્થી પ્રમાણપત્ર'
    },
    {
        id: 'contacts', group: 'phone', file: 'contacts', gu: 'Excel માંથી contacts', en: 'Excel to contacts',
        aboutGu: 'નામ-નંબરની યાદી ફોનમાં એકસાથે ઉમેરો', aboutEn: 'Add a list of names and numbers to your phone at once',
        words: 'vcf vcard csv xlsx phone mobile સંપર્ક મોબાઇલ નંબર'
    },
    {
        id: 'whatsapp', group: 'phone', file: 'whatsapp', gu: 'નંબર save વગર WhatsApp', en: 'WhatsApp without saving',
        aboutGu: 'Contact ઉમેર્યા વગર સીધો સંદેશો મોકલો', aboutEn: 'Send a message without adding a contact',
        words: 'message chat number સંદેશો મોબાઇલ'
    },
    {
        id: 'qr', group: 'phone', file: 'qr', gu: 'QR code બનાવો', en: 'QR code maker',
        aboutGu: 'UPI, link, Wi-Fi કે ફોન નંબર માટે', aboutEn: 'For UPI, links, Wi-Fi or a phone number',
        words: 'upi payment gpay phonepe wifi ક્યૂઆર દુકાન'
    },
    {
        id: 'password', group: 'phone', file: 'password', gu: 'મજબૂત password', en: 'Strong password',
        aboutGu: 'કોઈ ધારી ન શકે તેવો password બનાવો', aboutEn: 'Make a password nobody can guess',
        words: 'security random પાસવર્ડ સુરક્ષા'
    },
    {
        id: 'words', group: 'money', file: 'words', gu: 'રકમ શબ્દોમાં', en: 'Amount in words',
        aboutGu: 'ચેક અને પહોંચ માટે, ગુજરાતી અને English માં', aboutEn: 'For cheques and receipts, in Gujarati and English',
        words: 'cheque rupees number to words ચેક રૂપિયા અંક'
    },
    {
        id: 'emi', group: 'money', file: 'emi', gu: 'લોનનો હપતો (EMI)', en: 'Loan EMI',
        aboutGu: 'દર મહિને કેટલા ભરવાના અને કુલ વ્યાજ', aboutEn: 'The monthly instalment and total interest',
        words: 'loan interest home car bank લોન વ્યાજ બેંક'
    },
    {
        id: 'gst', group: 'money', file: 'gst', gu: 'GST ગણો', en: 'GST calculator',
        aboutGu: 'GST ઉમેરો અથવા bill માંથી છૂટો પાડો', aboutEn: 'Add GST or take it out of a price',
        words: 'tax bill cgst sgst વેરો બિલ'
    },
    {
        id: 'percent', group: 'money', file: 'percent', gu: 'ટકા ગણો', en: 'Percentages',
        aboutGu: 'પરિણામ, વળતર, વધારો અને ઘટાડો', aboutEn: 'Marks, discounts, rises and falls',
        words: 'percentage marks result discount પરિણામ ગુણ વળતર ટકાવારી'
    },
    {
        id: 'age', group: 'time', file: 'age', gu: 'ઉંમર ગણો', en: 'Age calculator',
        aboutGu: 'વર્ષ, મહિના, દિવસ અને આવતો જન્મદિવસ', aboutEn: 'Years, months, days and the next birthday',
        words: 'birthday dob જન્મ તારીખ વય'
    },
    {
        id: 'dates', group: 'time', file: 'dates', gu: 'તારીખનો હિસાબ', en: 'Date calculator',
        aboutGu: 'બે તારીખ વચ્ચેના દિવસ, ઉમેરો કે બાદ કરો', aboutEn: 'Days between two dates, or add and subtract days',
        words: 'difference days between દિવસ ગણતરી'
    },
    {
        id: 'timer', group: 'time', file: 'timer', gu: 'Timer અને stopwatch', en: 'Timer and stopwatch',
        aboutGu: 'સમય પૂરો થાય ત્યારે અવાજ, અને lap ની નોંધ', aboutEn: 'A sound when time is up, and lap times',
        words: 'alarm clock ઘડિયાળ સમય'
    },
    {
        id: 'countdown', group: 'time', file: 'countdown', gu: 'પ્રસંગનું countdown', en: 'Event countdown',
        aboutGu: 'લગ્ન, પરીક્ષા કે તહેવારને કેટલા દિવસ બાકી?', aboutEn: 'How long until a wedding, exam or festival?',
        words: 'wedding exam festival લગ્ન પરીક્ષા તહેવાર બાકી'
    },
    {
        id: 'land', group: 'units', file: 'units', gu: 'જમીનનું માપ', en: 'Land area',
        aboutGu: 'વીઘા, ગુંઠા, એકર, હેક્ટર, ચોરસ મીટર, વાર', aboutEn: 'Vigha, guntha, acre, hectare, square metre and vaar',
        words: 'bigha vigha guntha acre hectare area ખેતર ક્ષેત્રફળ વાર'
    },
    {
        id: 'units', group: 'units', file: 'units', gu: 'એકમ બદલો', en: 'Unit converter',
        aboutGu: 'લંબાઈ, વજન, તાપમાન, પ્રવાહી અને data', aboutEn: 'Length, weight, temperature, volume and data',
        words: 'length weight temperature tola kg feet inch mb gb લંબાઈ વજન તાપમાન તોલા ફૂટ ઇંચ કિલો લિટર'
    },
    {
        id: 'bases', group: 'units', file: 'bases', gu: 'Binary, hex, decimal', en: 'Binary, hex, decimal',
        aboutGu: 'સંખ્યાને એક પદ્ધતિમાંથી બીજીમાં ફેરવો', aboutEn: 'Convert numbers between number systems',
        words: 'octal number system computer સંખ્યા પદ્ધતિ'
    }
];
