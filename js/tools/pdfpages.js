import { $, L, t, onLang, say, download } from '../core.js';
import { newPdf, editPdf, view, drawPage, toBlob, onRun, showProblem, clearStatus, kb } from '../pdf.js';

export function mount(root) {
    root.innerHTML = `
        <div class="panel">
            <label for="arrangeFile" ${L('PDF પસંદ કરો (એકથી વધુ પણ ચાલે)', 'Choose a PDF (more than one is fine)')}></label>
            <input type="file" id="arrangeFile" accept="application/pdf,.pdf" multiple>
            <p class="note" id="arrangeInfo" role="status"></p>
        </div>
        <div id="arrangeWork" hidden>
            <p class="note" ${L('પાનું ખસેડવા ← → દબાવો; કમ્પ્યુટર પર પાનું ખેંચીને પણ મૂકી શકાય.', 'Press ← → to move a page; on a computer you can also drag it.')}></p>
            <ol class="sheets" id="arrangeList"></ol>
            <div class="panel"><div class="buttons" style="margin-top:0"><button id="arrangeRun" ${L('PDF download કરો', 'Download PDF')}></button>
                <button class="second" id="arrangeTurn" ${L('બધાં પાનાં ફેરવો ⟳', 'Turn every page ⟳')}></button>
                <button class="second" id="arrangeUndo" disabled ${L('પાછું લાવો', 'Undo')}></button></div>
                <p class="note" id="arrangeStatus" role="status"></p></div>
        </div>`;
    const el = id => $(`#${id}`, root), list = el('arrangeList');
    // Each page: { source, number, turn } where turn is added to the page's own rotation
    let pages = [], history = [];
    const pictures = new WeakMap(); // the page's source -> small pictures by page number

    // Draws small pictures only for the pages that come into view
    const watcher = new IntersectionObserver(entries => entries.forEach(async ({ isIntersecting, target }) => {
        if (!isIntersecting) return;
        watcher.unobserve(target);
        const page = pages[Number(target.dataset.index)];
        if (!page) return;
        const drawn = pictures.get(page.source);
        try {
            drawn[page.number] ??= drawPage(page.source.viewer, page.number, 72, 260).then(({ canvas }) => canvas.toDataURL('image/jpeg', 0.7));
            const image = $('img', target), url = await drawn[page.number];
            if (image) image.src = url;
        } catch (error) {
            console.error(error);
        }
    }), { rootMargin: '300px' });

    function render() {
        watcher.disconnect();
        const button = (action, label, text, off) => `<button type="button" class="second" data-do="${action}" aria-label="${label}" ${off ? 'disabled' : ''}>${text}</button>`;
        list.innerHTML = pages.map((page, index) => `
            <li draggable="true" data-index="${index}">
                <div class="sheet-picture"><img alt="" draggable="false" style="transform:rotate(${page.turn}deg)"></div>
                <strong>${index + 1}</strong>
                <div class="sheet-buttons">${button('left', t(`પાનું ${index + 1} આગળ લો`, `Move page ${index + 1} earlier`), '←', index === 0)}${button('turn', t(`પાનું ${index + 1} ફેરવો`, `Turn page ${index + 1}`), '⟳')}${button('remove', t(`પાનું ${index + 1} કાઢો`, `Remove page ${index + 1}`), '×', pages.length === 1)}${button('right', t(`પાનું ${index + 1} પાછળ લો`, `Move page ${index + 1} later`), '→', index === pages.length - 1)}</div>
            </li>`).join('');
        list.querySelectorAll('li').forEach(item => watcher.observe(item));
        el('arrangeWork').hidden = pages.length === 0;
        el('arrangeUndo').disabled = history.length === 0;
    }
    function change(next) {
        history.push(pages);
        pages = next;
        clearStatus(el('arrangeStatus'));
        render();
    }
    function moved(from, to) {
        const next = [...pages], [page] = next.splice(from, 1);
        next.splice(to, 0, page);
        change(next);
    }
    const turned = page => ({ ...page, turn: page.turn + 90 });

    list.addEventListener('click', event => {
        const action = event.target.closest('[data-do]')?.dataset.do;
        if (!action) return;
        const index = Number(event.target.closest('li').dataset.index);
        if (action === 'left') moved(index, index - 1);
        if (action === 'right') moved(index, index + 1);
        if (action === 'turn') change(pages.map((page, other) => other === index ? turned(page) : page));
        if (action === 'remove') change(pages.filter((page, other) => other !== index));
        const focus = { left: index - 1, right: index + 1 }[action] ?? Math.min(index, pages.length - 1);
        (list.children[focus]?.querySelector(`[data-do="${action}"]:not(:disabled)`) || list.children[focus]?.querySelector('button:not(:disabled)'))?.focus();
    });
    let dragged = null;
    list.addEventListener('dragstart', event => { dragged = Number(event.target.closest('li').dataset.index); event.dataTransfer.effectAllowed = 'move'; });
    list.addEventListener('dragover', event => { if (dragged !== null) event.preventDefault(); });
    list.addEventListener('drop', event => {
        const target = event.target.closest('li');
        event.preventDefault();
        if (target && dragged !== null && Number(target.dataset.index) !== dragged) moved(dragged, Number(target.dataset.index));
        dragged = null;
    });
    list.addEventListener('dragend', () => { dragged = null; });
    el('arrangeTurn').addEventListener('click', () => change(pages.map(turned)));
    el('arrangeUndo').addEventListener('click', () => { pages = history.pop() || pages; render(); });

    let ticket = 0, opened = [];
    el('arrangeFile').addEventListener('change', async event => {
        const mine = ++ticket, files = [...event.target.files], fresh = [], next = [];
        clearStatus(el('arrangeInfo'));
        if (files.length === 0) return;
        say(el('arrangeInfo'), 'PDF ખૂલે છે…', 'Opening the PDF…');
        try {
            for (const file of files) {
                const writer = await editPdf(file), { task, pdf } = await view(file);
                fresh.push(task);
                const source = { writer, viewer: pdf };
                pictures.set(source, {});
                for (let number = 1; number <= pdf.numPages; number++) next.push({ source, number, turn: 0 });
            }
            if (mine !== ticket) return fresh.forEach(task => task.destroy());
            opened.forEach(task => task.destroy());
            opened = fresh;
            pages = next;
            history = [];
            say(el('arrangeInfo'), `${pages.length} પાનાં`, `${pages.length} pages`);
            clearStatus(el('arrangeStatus'));
            render();
        } catch (error) {
            fresh.forEach(task => task.destroy());
            if (mine === ticket) showProblem(el('arrangeInfo'), error);
        }
    });

    onRun(el('arrangeRun'), el('arrangeStatus'), async show => {
        const result = await newPdf();
        for (const { source, number, turn } of pages) {
            const [page] = await result.copyPages(source.writer, [number - 1]);
            page.setRotation(PDFLib.degrees((page.getRotation().angle + turn) % 360));
            result.addPage(page);
        }
        const blob = await toBlob(result);
        download(blob, 'arranged.pdf');
        show(`Download થયું: ${pages.length} પાનાં, ${kb(blob.size)}.`, `Downloaded: ${pages.length} page(s), ${kb(blob.size)}.`);
    });
    onLang(render);
}
