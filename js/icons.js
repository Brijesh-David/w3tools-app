// The pictures. Every group is a kite in its own colour, and every tool has its own small picture
// on a tile of that colour. Shapes: white, W; marigold, G; the group's colour, var(--c).
const W = 'fill="#fff"', G = 'fill="#f3b33d"', C = 'fill="var(--c)"';
const line = (d, width = 3, colour = 'var(--c)') => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const word = (text, x, y, size, colour = 'var(--c)') => `<text x="${x}" y="${y}" font-size="${size}" font-weight="700" text-anchor="middle" fill="${colour}">${text}</text>`;

const PICTURES = {
    ocr: `<path d="M17 11h23l8 8v34H17z" ${W}/><path d="M40 11v8h8z" ${G}/>${line('M23 25h17M23 47h12')}<path d="M8 32h48v7H8z" ${G}/>`,
    words: `<circle cx="25" cy="37" r="18" ${G}/>${line('M18 29h14M18 35h14M21 29c10 0 10 11 0 11h-2l10 9')}<path d="M34 8h20a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H44l-6 6v-6h-4a3 3 0 0 1-3-3V11a3 3 0 0 1 3-3z" ${W}/>${line('M37 14h14M37 20h9', 2.6)}`,
    sort: `<path d="M8 10h22v13H8z" ${G}/><path d="M8 26h30v13H8zM8 42h38v13H8z" ${W}/>${word('ક', 18, 21, 12)}${word('ખ', 18, 37, 12)}${word('ગ', 18, 53, 12)}${line('M52 12v22M46 28l6 7 6-7', 3.4, '#f3b33d')}`,
    text: `<path d="M10 9h44v36H10z" ${W}/>${word('અ', 32, 37, 26)}<rect x="24" y="40" width="32" height="16" rx="8" ${G}/>${word('123', 40, 52.500, 12)}`,
    paper: `<path d="M5 8h54v36H5z" ${W}/><path d="M29 44h6v8h-6zM20 52h24v5H20z" ${G}/>${line('M25 17h27M25 26h27M25 35h17')}<path d="M10 13h9v8h-9zM10 31h9v8h-9z" ${G}/>${line('M11 26l3 3 6-7', 2.8)}`,
    oldfont: `<path d="M5 9h25v25H5z" ${G}/>${word('©É', 17.500, 27, 15)}<path d="M31 29h28v28H31z" ${W}/>${word('મ', 45, 50, 21)}${line('M37 11c9-2 14 3 14 11M46 18l5 5 5-5', 3.4, '#fff')}`,
    pdfmerge: `<path d="M8 8h22v28H8zM34 8h22v28H34z" ${W}/>${line('M13 16h12M13 23h12M39 16h12M39 23h12')}<path d="M29 30h6v10h7L32 52 22 40h7z" ${G}/>${line('M14 57h36', 4, '#fff')}`,
    pdfsplit: `<path d="M7 10h21v44H7zM36 10h21v44H36z" ${W}/>${line('M12 19h11M12 27h11M41 19h11M41 27h11')}<path d="M32 6v52" stroke="#f3b33d" stroke-width="4" stroke-dasharray="6 5"/><path d="M12 36h11v11H12zM41 36h11v11H41z" ${G}/>`,
    pdfpages: `<path d="M8 20h26v36H8z" ${W}/>${line('M14 30h14M14 38h14M14 46h9')}<path d="M40 30h18v26H40z" ${G}/>${line('M24 13c8-8 22-5 25 7M50 9v12H38', 4, '#fff')}`,
    pdfcrop: `<path d="M14 12h38v42H14z" ${W}/><path d="M21 21h22v22H21z" ${G}/>${line('M26 28h12M26 35h8')}${line('M16 4v43h43M5 16h43v43', 5, '#1a2140')}`,
    pdfsmall: `<path d="M8 6h30v38H8z" ${W}/>${line('M14 15h18M14 23h18M14 31h11')}<path d="M36 34h20v24H36z" ${G}/>${word('KB', 46, 50, 12)}${line('M56 14L46 24M45 15v10h10', 3.6, '#f3b33d')}`,
    img2pdf: `<path d="M6 9h32v25H6z" ${G}/><path d="M9 31l8-11 7 8 4-5 7 8z" ${C}/><circle cx="30" cy="16" r="3" ${W}/><path d="M30 26h27v32H30z" ${W}/>${word('PDF', 43.500, 46, 12.500)}`,
    pdf2img: `<path d="M7 6h27v32H7z" ${W}/>${word('PDF', 20.500, 26, 12.500)}<path d="M24 31h34v26H24z" ${G}/><path d="M27 54l9-12 7 8 5-5 7 9z" ${C}/><circle cx="50" cy="38" r="3" ${W}/>`,
    pdfsign: `<path d="M9 6h38v52H9z" ${W}/>${line('M16 16h24M16 24h24')}${line('M15 47c5-14 9-14 7-3-1 7 5-6 8-6s-1 8 4 6l5-3', 2.8)}<circle cx="47" cy="45" r="11" ${G}/><circle cx="47" cy="45" r="7" fill="none" stroke="var(--c)" stroke-width="2.200"/>`,
    pdftext: `<path d="M8 6h36v52H8z" ${W}/><path d="M14 14h9v9h-9zM14 29h9v9h-9z" fill="none" stroke="var(--c)" stroke-width="2.600"/>${line('M16 18l3 3 6-8M28 20h10M28 34h10M14 48h12')}<path d="M54 22l6 6-23 23-9 3 3-9z" ${G}/>`,
    pdfnumber: `<path d="M7 6h30v40H7z" ${W}/>${line('M13 15h18M13 23h18M13 31h11')}<path d="M27 24h30v34H27z" ${G}/>${word('૧૨૩', 42, 47, 14)}`,
    pdfmark: `<path d="M11 6h42v52H11z" ${W}/>${line('M18 15h28M18 24h28M18 40h28M18 49h18')}<path d="M8 43L49 15l6 9-41 28z" ${G}/><path d="M17 43l31-21" stroke="var(--c)" stroke-width="3" stroke-dasharray="5 4"/>`,
    pdfnup: `<path d="M5 12h54v40H5z" ${G}/><path d="M9 16h21v32H9zM34 16h21v32H34z" ${W}/>${line('M14 24h11M14 31h11M14 38h7M39 24h11M39 31h11M39 38h7')}`,
    pdfhide: `<path d="M10 6h44v52H10z" ${W}/>${line('M17 15h30M17 49h20')}<path d="M16 23h32v8H16z" fill="#1a2140"/><path d="M16 36h20v7H16z" ${G}/>`,
    photokb: `<path d="M9 12h40v32H9z" ${W}/><path d="M13 40l10-14 8 10 5-6 9 10z" ${C}/><circle cx="38" cy="21" r="4" ${G}/><rect x="25" y="38" width="32" height="18" rx="4" ${G}/>${word('KB', 41, 52, 14)}`,
    passport: `<path d="M9 8h46v48H9z" ${W}/>${[[13, 12], [34, 12], [13, 34], [34, 34]].map(([x, y], index) => `<path d="M${x} ${y}h17v18H${x}z" ${index === 0 ? G : 'fill="var(--c)" opacity=".28"'}/><circle cx="${x + 8.500}" cy="${y + 6.500}" r="3.500" ${C}/><path d="M${x + 2} ${y + 18}c0-9 13-9 13 0z" ${C}/>`).join('')}`,
    idcard: `<path d="M6 20h38v28H6z" ${W}/><path d="M6 20h38v7H6z" ${G}/><circle cx="16" cy="35" r="3.600" ${C}/><path d="M9.500 45c0-9 13-9 13 0z" ${C}/>${line('M27 33h12M27 39h12', 2.6)}<circle cx="48" cy="42" r="9.500" ${G}/><path d="M43 49l-2 11 7-4 7 4-2-11z" ${G}/>${line('M44 42l3 3 5-6', 2.8)}`,
    contacts: `<path d="M8 12h28v40H8z" ${W}/>${line('M8 22h28M8 32h28M8 42h28M18 12v40', 2.4)}<rect x="32" y="22" width="24" height="34" rx="4" ${G}/><circle cx="44" cy="34" r="4.500" ${C}/><path d="M35 48c0-11 18-11 18 0z" ${C}/>`,
    whatsapp: `<path d="M32 8a23 23 0 1 1-11 43L9 55l4-11A23 23 0 0 1 32 8z" ${W}/><path d="M24 20l5-1 3 7-3 3c2 4 4 6 8 8l3-3 7 3-1 5c-1 3-5 4-9 3-9-3-15-9-16-17-1-4 0-7 3-8z" ${C}/><circle cx="50" cy="14" r="7" ${G}/>`,
    qr: `<path d="M8 8h48v48H8z" ${W}/>${[[13, 13], [37, 13], [13, 37]].map(([x, y]) => `<path d="M${x} ${y}h14v14H${x}z" ${C}/><path d="M${x + 4} ${y + 4}h6v6h-6z" ${W}/>`).join('')}<path d="M29 29h7v7h-7z" ${G}/><path d="M39 32h5v5h-5zM46 39h5v5h-5zM37 42h5v9h-5zM45 47h6v4h-6zM29 39h5v5h-5z" ${C}/>`,
    password: `<path d="M20 28v-7a12 12 0 0 1 24 0v7" fill="none" stroke="#fff" stroke-width="6"/><rect x="10" y="27" width="44" height="28" rx="4" ${G}/>${word('✱✱✱', 32, 46, 13)}`,
    emi: `<path d="M8 30L28 12l20 18v24H8z" ${W}/><path d="M22 38h12v16H22z" ${C}/><circle cx="46" cy="44" r="13" ${G}/>${line('M41 39h10M41 43h10M43 39c7 0 7 8 0 8l6 5', 2.4)}`,
    gst: `<path d="M13 7h38v49l-6-5-6 5-7-5-6 5-7-5-6 5z" ${W}/>${line('M20 16h24M20 23h15')}<rect x="19" y="29" width="26" height="15" rx="3" ${G}/>${word('GST', 32, 41, 12)}`,
    percent: `<circle cx="29" cy="35" r="21" ${W}/><path d="M33 31V9a22 22 0 0 1 22 22z" ${G}/>${line('M22 44l13-15', 3.4)}<circle cx="22" cy="31" r="3.600" ${C}/><circle cx="36" cy="43" r="3.600" ${C}/>`,
    age: `<path d="M30 21h4v10h-4z" ${W}/><path d="M32 6c5 6 5 12 0 13-5-1-5-7 0-13z" ${G}/><path d="M10 31h44v24H10z" ${W}/>${line('M10 39c4 5 8 5 11 0 4 5 8 5 11 0 4 5 8 5 11 0 3 5 7 5 11 0', 4)}`,
    dates: `<path d="M9 13h46v42H9z" ${W}/><path d="M9 13h46v11H9z" ${G}/>${line('M20 8v9M44 8v9', 4, '#fff')}${line('M18 40h26M37 33l8 7-8 7', 3.6)}`,
    timer: `<path d="M26 5h12v6H26z" ${G}/><circle cx="32" cy="35" r="22" ${W}/><path d="M32 35V19a16 16 0 0 1 16 16z" ${G}/>${line('M32 35V19M32 35h9', 3.4)}<path d="M48 12l6 6-4 4-6-6z" ${W}/>`,
    countdown: `<path d="M14 7h36v7H14zM14 50h36v7H14z" ${G}/><path d="M18 14h28c0 10-9 13-9 18s9 8 9 18H18c0-10 9-13 9-18s-9-8-9-18z" ${W}/><path d="M23 20h18c-2 5-7 7-9 11-2-4-7-6-9-11zM21 50c1-7 8-6 11-12 3 6 10 5 11 12z" ${G}/>`,
    land: `<path d="M20 14h36L44 50H8z" ${W}/><path d="M38 14h18l-6 18H32zM14 32h18l-6 18H8z" ${G}/><path d="M22 26l3-8M27 26l3-8M40 45l3-8M45 45l3-8" stroke="var(--c)" stroke-width="2.600" stroke-linecap="round"/>`,
    units: `<path d="M7 43L43 7l14 14-36 36z" ${G}/>${line('M15 36l6 6M22 29l4 4M29 22l6 6M36 15l4 4', 3)}<circle cx="47" cy="46" r="10" ${W}/>${line('M42 46h10M49 43l3 3-3 3', 2.4)}`,
    bases: `<rect x="8" y="10" width="48" height="33" rx="3" ${W}/><path d="M26 43h12v7H26zM19 49h26v6H19z" ${G}/>${word('1010', 32, 26, 14)}${word('FF', 32, 39, 12)}`
};
export const toolPicture = id => `<svg class="pic" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="13" ${C}/><svg x="4" y="4" width="56" height="56" viewBox="0 0 64 64">${PICTURES[id]}</svg></svg>`;

const KITES = {
    text: word('અ', 32, 38, 25, '#fff'),
    pdf: word('PDF', 32, 34.500, 15.500, '#fff'),
    photo: `<path d="M20 21h6l2-4h8l2 4h6v17H20z" ${W}/><circle cx="32" cy="29.500" r="5.500" ${C}/>`,
    phone: `<rect x="24" y="13" width="16" height="30" rx="3" ${W}/><path d="M27 18h10v17H27z" ${C}/><circle cx="32" cy="39" r="1.600" ${C}/>`,
    money: line('M24 18h16M24 24.500h16M27 18c11 0 11 12.500 0 12.500h-2L36 41', 3.4, '#fff'),
    time: `<circle cx="32" cy="28" r="11.500" ${W}/>${line('M32 21v7l5 3', 2.6)}`,
    units: `<path d="M18 23h28v12H18z" ${W}/>${line('M23 23v5M28 23v7M33 23v5M38 23v7M42.500 23v5', 2)}`
};
// The kite is split like a real patang: one half darker, a bow across, and a small tail
export const groupPicture = id => `<svg class="pic" viewBox="0 0 64 68" aria-hidden="true"><path d="M32 52l8 12H24z" ${G}/><path d="M32 1l29 27-29 27L3 28z" ${C}/><path d="M32 1v54L3 28z" fill="#000" opacity=".16"/><path d="M3 28Q32 7 61 28" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.500"/>${KITES[id]}</svg>`;
