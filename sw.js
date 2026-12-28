// Offline use. The app's own files come from the network when possible, so updates show at once,
// and from this cache otherwise. Large libraries never change under the same address, so they are
// kept after their first use. When a file in /vendor is replaced, raise VENDOR.
const APP = 'w3tools-app';
const VENDOR = 'w3tools-vendor-1';
const SHELL = [
    '/', '/css/app.css', '/manifest.webmanifest', '/icons/logo.svg', '/icons/icon-192.png',
    '/js/boot.js', '/js/core.js', '/js/tools.js', '/js/icons.js', '/js/app.js', '/js/dates.js', '/js/photo.js', '/js/pdf.js', '/js/filelist.js', '/js/ocr-engine.js',
    ...[
        'ocr', 'sort', 'text', 'pdfmerge', 'pdfsplit', 'pdfpages', 'pdfsmall', 'img2pdf', 'pdf2img', 'photokb', 'passport', 'contacts', 'whatsapp', 'qr', 'password', 'words', 'emi', 'gst', 'percent',
        'age', 'dates', 'timer', 'countdown', 'units', 'bases'
    ].map(name => `/js/tools/${name}.js`)
];
const FONTS = ['gujarati', 'latin'].flatMap(script => [400, 600, 700].map(weight => `/vendor/fonts/hind-vadodara-${script}-${weight}-normal.woff2`));

self.addEventListener('install', event => {
    event.waitUntil((async () => {
        await (await caches.open(APP)).addAll(SHELL.map(url => new Request(url, { cache: 'reload' })));
        await (await caches.open(VENDOR)).addAll(FONTS);
        await self.skipWaiting();
    })());
});

self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        for (const name of await caches.keys()) if (![APP, VENDOR].includes(name)) await caches.delete(name);
        await self.clients.claim();
    })());
});

// A missing file is answered with the home page, which must never be saved in its place
const usable = (response, isPage) => response.ok && response.type === 'basic' && !response.redirected
    && isPage === (response.headers.get('content-type') || '').includes('text/html');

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
    event.respondWith(url.pathname.startsWith('/vendor/') ? fromVendor(event) : fromApp(event));
});
