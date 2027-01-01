// Offline use. The app's own files come from the network when possible, so updates show at once,
// and from this cache otherwise. Large libraries never change under the same address, so they are
// kept after their first use. When a file in /vendor is replaced, raise VENDOR.
const APP = 'w3tools-app';
const VENDOR = 'w3tools-vendor-1';
const SHELL = [
    '/', '/css/app.css', '/manifest.webmanifest', '/icons/logo.svg', '/icons/icon-192.png',
    '/js/boot.js', '/js/core.js', '/js/tools.js', '/js/icons.js', '/js/app.js', '/js/version.js', '/js/mark.js', '/js/help.js', '/js/info.js', '/js/dates.js', '/js/photo.js', '/js/pdf.js', '/js/filelist.js', '/js/sheet.js', '/js/card.js', '/js/pdfstamp.js', '/js/pdfedit.js', '/js/lines.js', '/js/oldfonts.js', '/js/worddoc.js', '/js/paperlayout.js', '/js/ocr-engine.js',
    ...[
        'ocr', 'sort', 'text', 'oldfont', 'paper', 'pdfmerge', 'pdfsplit', 'pdfpages', 'pdfcrop', 'pdfsmall', 'img2pdf', 'pdf2img', 'pdfnumber', 'pdfmark', 'pdfsign', 'pdftext', 'pdfnup', 'pdfhide', 'photokb', 'passport', 'idcard', 'contacts', 'whatsapp', 'qr', 'password', 'words', 'emi', 'gst', 'percent',
        'age', 'dates', 'timer', 'countdown', 'units', 'bases'
    ].map(name => `/js/tools/${name}.js`)
];
const FONTS = ['gujarati', 'latin'].flatMap(script => [400, 600, 700].map(weight => `/vendor/fonts/hind-vadodara-${script}-${weight}-normal.woff2`));

// A missing file is answered with the home page, which must never be saved in its place
const usable = (response, isPage) => response.ok && response.type === 'basic' && !response.redirected
    && isPage === (response.headers.get('content-type') || '').includes('text/html');

// Saves every file of the app, but only when all of them arrived well. While a new version spreads
// over the servers some files can be missing, and a half-saved app would not open offline.
async function saveShell() {
    const files = await Promise.all(SHELL.map(async url => {
        const response = await fetch(url, { cache: 'no-cache' });
        if (!usable(response, url === '/')) throw new Error(`Not ready: ${url}`);
        return [url, response];
    }));
    const cache = await caches.open(APP);
    await Promise.all(files.map(([url, response]) => cache.put(url, response)));
}

self.addEventListener('install', event => {
    event.waitUntil((async () => {
        await saveShell();
        await (await caches.open(VENDOR)).addAll(FONTS);
        await self.skipWaiting();
    })());
});

// The page asks for this each time the app starts, so that the saved files all have the same age
self.addEventListener('message', event => {
    if (event.data === 'refresh') event.waitUntil(saveShell().catch(() => { /* offline: keep what we have */ }));
});

self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        for (const name of await caches.keys()) if (![APP, VENDOR].includes(name)) await caches.delete(name);
        await self.clients.claim();
    })());
});

async function fromVendor(event) {
    const cache = await caches.open(VENDOR);
    const saved = await cache.match(event.request, { ignoreSearch: true });
    if (saved) return saved;
    const response = await fetch(event.request);
    if (usable(response, false)) event.waitUntil(cache.put(event.request, response.clone()).catch(() => { /* storage is full */ }));
    return response;
}

async function fromApp(event) {
    const isPage = event.request.mode === 'navigate';
    const key = isPage ? '/' : event.request; // every address shows the same page
    const cache = await caches.open(APP);
    const network = fetch(event.request).then(response => {
        if (usable(response, isPage)) event.waitUntil(cache.put(key, response.clone()));
        return response;
    });
    const saved = await cache.match(key);
    if (!saved) return network;
    // On a very slow connection use the saved copy after three seconds
    const slow = new Promise(resolve => setTimeout(resolve, 3000, saved));
    return Promise.race([network.catch(() => saved), slow]).then(response => response.clone());
}

self.addEventListener('fetch', event => {
    const url = new URL(event.request.url);
    if (event.request.method !== 'GET' || url.origin !== location.origin) return;
    if (url.pathname === '/version.json') return; // always asked from the network: it tells whether a newer version is out
    event.respondWith(url.pathname.startsWith('/vendor/') ? fromVendor(event) : fromApp(event));
});
