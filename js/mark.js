// The name and version of the app in faint letters at the foot of every page of a PDF. People can turn it off.
import { store } from './core.js';
import { VERSION } from './version.js';
import { seenSize, ownPoint } from './pdfstamp.js';

export const MARK = `w3tools v${VERSION}  |  w3tools.pages.dev`;
const SIZE = 6.5;
export const markWanted = () => store.get('settings', {}).mark !== false;

export async function markPages(pdf) {
    if (!markWanted()) return;
    try {
        const { PDFName, PDFBool, StandardFonts, rgb, degrees } = PDFLib, sign = PDFName.of('W3toolsMark');
        let font = null;
        for (const page of pdf.getPages()) {
            const { width, height } = seenSize(page);
            // Not twice on a page that went through several tools, and not on something as small as an ID card
            if (page.node.get(sign) || Math.min(width, height) < 250) continue;
            font ??= await pdf.embedFont(StandardFonts.Helvetica);
            const place = ownPoint(page, width - font.widthOfTextAtSize(MARK, SIZE) - 14, 8);
            page.drawText(MARK, { x: place.x, y: place.y, size: SIZE, font, color: rgb(0.45, 0.45, 0.5), opacity: 0.6, rotate: degrees(place.turn) });
            page.node.set(sign, PDFBool.True);
        }
    } catch (error) {
        console.warn('The name of the app could not be written:', error); // the PDF itself matters more
    }
}
