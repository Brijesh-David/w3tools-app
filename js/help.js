// Short instructions, shown on the page of each tool and together on /help. Each: [Gujarati steps, English steps].
export const HELP = {
    paper: [[
        'પ્રશ્ન બેંકની PDF પસંદ કરો. જોઈતા પ્રશ્ન અને સૂચના પર દબાવો, લીલાં થશે. ફરી દબાવો તો નીકળી જશે.',
        'ભૂલ થાય તો ↶ થી પાછું લો. Scan કરેલી PDF માં પ્રશ્નો અલગ ન પડે તો "એક એક લીટી" કે સરખા ભાગ પસંદ કરો.',
        'મથાળું લખો, જેમ કે "એકમ કસોટી – વિજ્ઞાન, ધોરણ 9".',
        '"પેજનું માપ" માં A4 અને "કેટલા A4 પેજમાં" માં "આપોઆપ" રાખો, એટલે સૌથી મોટા અક્ષર આવશે. કાગળ બચાવવો હોય તો 1 કે 2 પસંદ કરો.',
        'PDF કે PNG download કરો. PNG માં દરેક A4 પેજની અલગ ફાઇલ મળે છે.',
        'વર્ગમાં "Board પર આખી screen માં બતાવો" દબાવો. અક્ષર મોટા કરવા "અ+" દબાવો.'
    ], [
        'Choose the PDF of the question bank. Tap the questions and instructions you want; they turn green. Tap again to leave one out.',
        'Use ↶ to undo. If the questions of a scanned PDF are not divided well, choose "Line by line" or equal parts.',
        'Write a title, such as "Unit test – Science, Class 9".',
        'Keep "Page size" on A4 and the number of pages on "Automatic" for the largest letters. Choose 1 or 2 pages to save paper.',
        'Download a PDF or PNG. With PNG every A4 page is a file of its own.',
        'In class, press "Show full screen on the board". Press "અ+" for larger letters.'
    ]],
    pdfmerge: [['બે કે વધુ PDF પસંદ કરો.', '↑ ↓ થી ક્રમ ગોઠવો, × થી કાઢો.', '"PDF જોડો" દબાવો.'], ['Choose two or more PDFs.', 'Set the order with ↑ ↓, remove with ×.', 'Press "Join the PDFs".']],
    pdfsplit: [['PDF પસંદ કરો અને શું કરવું છે તે પસંદ કરો.', 'પાના નંબર લખો, જેમ કે 1-3, 7.', '"નવી PDF બનાવો" દબાવો. સરખા ભાગ કરો તો બધી ફાઇલો એક ZIP માં આવે છે.'], ['Choose the PDF and what you want to do.', 'Write the page numbers, such as 1-3, 7.', 'Press "Make the new PDF". Equal parts come together in one ZIP.']],
    pdfpages: [['PDF પસંદ કરો. બધાં પાનાં નાના ફોટામાં દેખાશે.', '← → થી પાનું ખસેડો, ⟳ થી ફેરવો, × થી કાઢો.', 'ભૂલ થાય તો "પાછું લાવો" દબાવો, પછી PDF download કરો.'], ['Choose the PDF. All pages appear as small pictures.', 'Move a page with ← →, turn it with ⟳, remove it with ×.', 'Press "Undo" after a mistake, then download the PDF.']],
    pdfcrop: [['PDF પસંદ કરો. રાખવાના ભાગ પર ચોકઠું ખસેડો અને ખૂણો ખેંચીને માપ આપો.', 'એક જ પાના માટે અલગ ચોકઠું જોઈએ તો "ફક્ત આ પાના માટે ચોકઠું" દબાવો.', '"કાપીને નવી PDF બનાવો" દબાવો. દરેક ચોકઠાનું એક પાનું બનશે.'], ['Choose the PDF. Move the box over the part to keep and pull its corner to size it.', 'For a box on one page only, press "Box for this page only".', 'Press "Crop and make a new PDF". Every box becomes one page.']],
    pdfsmall: [['PDF પસંદ કરો.', 'ફોર્મમાં માગેલા KB લખો.', '"PDF નાની કરો" દબાવો, પછી ખોલીને જોઈ લો કે બધું વંચાય છે.'], ['Choose the PDF.', 'Write the KB the form allows.', 'Press the button, then open the new file and check that everything can be read.']],
    pdfsign: [['સફેદ કાગળ પર ઘાટી શાહીથી સહી કે સિક્કો કરો અને અજવાળામાં સીધો ફોટો પાડો.', 'PDF પસંદ કરો. જ્યાં સહી જોઈએ ત્યાં પાના પર દબાવો, પછી ફોટો પસંદ કરો. કાગળનો સફેદ ભાગ આપોઆપ નીકળી જશે.', 'ફોટો ન હોય તો "આંગળીથી સહી કરો" દબાવો.', 'ઘસીને ખસેડો, ખૂણો ખેંચીને માપ બદલો, પછી PDF download કરો.'], ['Sign or stamp on white paper with dark ink and take a straight photo in good light.', 'Choose the PDF. Tap the place on the page, then choose the photo. The white paper is taken away by itself.', 'Without a photo, press "Sign with your finger".', 'Drag to move, pull the corner to size, then download the PDF.']],
    pdftext: [['ફોર્મની PDF પસંદ કરો.', 'પાના પર જ્યાં લખવું હોય ત્યાં પહેલાં દબાવો, પછી ઉપરથી "લખાણ ઉમેરો", તારીખ કે ✓ દબાવો.', 'નીચેના ખાનામાં લખો. અક્ષરનું માપ અને રંગ પણ ત્યાં જ બદલાય છે.', 'લખાણ ખાનામાં બરાબર ન બેસે તો ઘસીને ખસેડો, પછી PDF download કરો.'], ['Choose the PDF of the form.', 'First tap the place on the page, then press "Add words", the date or ✓ above it.', 'Write in the box below. The size and colour of the letters are there too.', 'Drag the words if they are not quite in place, then download the PDF.']],
    pdfnumber: [['PDF પસંદ કરો. જગ્યા, લખવાની રીત અને અંક (123 કે ૧૨૩) પસંદ કરો.', 'પહેલા પાના પર નંબર ન જોઈએ તો "કયાં પાનાં?" માં 2-10 જેવું લખો.', 'નમૂનો જોઈને download કરો.'], ['Choose the PDF, the place, the style and the digits (123 or ૧૨૩).', 'To leave out the first page, write something like 2-10 under "Which pages?".', 'Look at the preview and download.']],
    pdfmark: [['PDF પસંદ કરો. લખાણ લખો અથવા logo પસંદ કરો.', 'દિશા, માપ અને ઘાટાપણું બદલો. નમૂનો તરત દેખાય છે.', 'Download કરો.'], ['Choose the PDF. Write the words or choose a logo.', 'Change the direction, size and strength; the preview follows.', 'Download.']],
    pdfnup: [['PDF પસંદ કરો અને એક કાગળ પર 2 કે 4 પાનાં પસંદ કરો.', 'Download કરીને print કરો.'], ['Choose the PDF and 2 or 4 pages for each sheet.', 'Download and print.']],
    pdfhide: [['PDF પસંદ કરો. ઢાંકવાની જગ્યા પર દબાવો, પછી "બધાં પાનાં પર" કે "ફક્ત આ પાના પર" દબાવો.', 'નીચેથી કાળું, સફેદ, તમારો રંગ કે "ભૂંસી નાખો" પસંદ કરો.', 'આધાર નંબર જેવી ખાનગી વિગત માટે "વિગત કાયમ માટે કાઢો" જ રાખો.', 'Download કરેલી ફાઇલ ખોલીને દરેક પાનું જોઈ લો, પછી મોકલો.'], ['Choose the PDF. Tap the place to hide, then press "on every page" or "on this page only".', 'Below, choose black, white, your own colour or "Erase".', 'For private details such as an Aadhaar number keep "Remove for good".', 'Open the new file and look at every page before you send it.']],
    img2pdf: [['ફોટા પસંદ કરો અને ↑ ↓ થી ક્રમ ગોઠવો.', 'પાનાનું માપ પસંદ કરીને "PDF બનાવો" દબાવો.'], ['Choose the photos and set their order with ↑ ↓.', 'Choose the page size and press "Make the PDF".']],
    pdf2img: [['PDF પસંદ કરો. અમુક જ પાનાં જોઈએ તો નંબર લખો.', 'Print માટે 300 DPI પસંદ કરો, પછી "ફોટા બનાવો" દબાવો.'], ['Choose the PDF. Write page numbers if you only want some.', 'Choose 300 DPI for printing, then press "Make the photos".']],
    ocr: [['ફોટો કે PDF પસંદ કરો. સીધો, સાફ અને અજવાળામાં લીધેલો ફોટો સારો વંચાય છે.', 'અમુક જ ભાગ જોઈએ તો તેના પર box દોરો.', 'ભાષા પસંદ કરીને "લખાણ કાઢો" દબાવો.', 'ભૂલ હોય તો ત્યાં જ સુધારો, પછી copy કે download કરો.'], ['Choose a photo or PDF. Straight, clear photos in good light are read best.', 'Draw a box if you only want one part.', 'Choose the language and start reading.', 'Correct mistakes in place, then copy or download.']],
    oldfont: [[
        'જૂના font માં લખેલું લખાણ copy કરીને મૂકો, અથવા .txt કે Word (.docx) ફાઇલ પસંદ કરો.',
        'Font આપોઆપ ઓળખાય છે. લખાણ બરાબર ન દેખાય તો font જાતે પસંદ કરો.',
        'બદલાયેલું લખાણ તપાસો, પછી copy કે download કરો. Word ફાઇલ નવી Word ફાઇલ તરીકે પણ મળે છે.',
        'GJ-TT font માં "ર" ગાયબ થઈ જાય તો copy ને બદલે ફાઇલ પસંદ કરો.'
    ], [
        'Paste text written in an old font, or choose a .txt or Word (.docx) file.',
        'The font is recognised by itself. If the text looks wrong, choose the font yourself.',
        'Check the new text, then copy or download it. A Word file can be downloaded as a new Word file.',
        'If "ર" goes missing with a GJ-TT font, choose the file instead of copying the text.'
    ]],
    photokb: [['ફોટો પસંદ કરો અને ફોટો કે સહી પસંદ કરો.', 'ફોર્મમાં લખેલું માપ અને KB લખો.', 'ફોટો ઘસીને ગોઠવો અને JPG download કરો.'], ['Choose the photo, and whether it is a photo or a signature.', 'Write the size and KB given in the form.', 'Drag the photo into place and download the JPG.']],
    passport: [['સાદી દીવાલ આગળ સામેથી લીધેલો ફોટો પસંદ કરો.', 'ફોટાનું માપ, કાગળ અને સફેદ કિનારી પસંદ કરો. ચહેરો વચ્ચે આવે તેમ ગોઠવો.', 'PDF download કરો અને print કરતી વખતે "Actual size" કે "100%" પસંદ કરો.', 'પાતળી લીટી પર કાપો. એક ફોટો ફૂટપટ્ટીથી માપી લો: પાસપોર્ટ ફોટો 3.5 × 4.5 cm થવો જોઈએ.'], ['Choose a photo taken from the front against a plain wall.', 'Choose the photo size, paper and white border, and put the face in the middle.', 'Download the PDF and choose "Actual size" or "100%" when printing.', 'Cut along the thin lines. Measure one photo: a passport photo should be 3.5 × 4.5 cm.']],
    idcard: [['Excel ની પહેલી હરોળમાં ખાનાંનાં નામ રાખો: નામ, રોલ નંબર, ધોરણ. પછી ફાઇલ પસંદ કરો.', 'Card કે પ્રમાણપત્ર પસંદ કરો, સંસ્થાનું નામ અને logo ઉમેરો. પોતાની design પણ લઈ શકાય.', 'ફોટાની ફાઇલનાં નામ રોલ નંબર પ્રમાણે રાખો, જેમ કે 12.jpg, અને બધા એકસાથે પસંદ કરો.', 'લખાણ ઘસીને ગોઠવો, → થી બીજાં card જોઈ લો, પછી download કરો.', 'Print માં "Actual size" પસંદ કરો.'], ['Keep column names in the first row of the Excel file: Name, Roll number, Class. Then choose the file.', 'Choose a card or certificate and add the name and logo. Your own design works too.', 'Name the photo files by roll number, such as 12.jpg, and choose them all together.', 'Drag the words into place, look at other cards with →, then download.', 'Choose "Actual size" when printing.']],
    contacts: [['Excel ની પહેલી હરોળમાં ખાનાંનાં નામ રાખો: નામ, મોબાઇલ. પછી ફાઇલ પસંદ કરો.', 'કયા ખાનામાં શું છે તે તપાસો.', 'Download થયેલી .vcf ફાઇલ ફોનમાં ખોલો.'], ['Keep column names in the first row of the Excel file: Name, Mobile. Then choose the file.', 'Check what is in each column.', 'Open the downloaded .vcf file on your phone.']],
    qr: [['QR શાના માટે છે તે પસંદ કરો અને વિગત લખો.', 'QR download કરો.', 'છાપતાં પહેલાં scan કરી જુઓ. UPI હોય તો ₹1 મોકલીને નામ તપાસો.'], ['Choose what the QR code is for and write the details.', 'Download it.', 'Scan it before printing. For UPI, send ₹1 and check the name.']]
};
