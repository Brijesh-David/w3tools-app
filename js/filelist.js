// A list of chosen files that can be put in order; used by the tools that join files
import { $, L, t, escapeHtml, onLang } from './core.js';
import { kb } from './pdf.js';

export function makeFileList(root, { id, accept, gu, en, thumbnails = false, onChange }) {
    root.innerHTML = `
        <label for="${id}" ${L(gu, en)}></label>
        <input type="file" id="${id}" accept="${accept}" multiple>
        <p class="note" ${L('વધુ ફાઇલો ઉમેરવા ફરી પસંદ કરો. ક્રમ ↑ ↓ થી બદલો.', 'Choose again to add more files. Change the order with ↑ ↓.')}></p>
        <ol class="list files"></ol>`;
    const input = $('input', root), list = $('ol', root);
    let items = [];
    function render() {
        list.innerHTML = items.map(({ file, url }, index) => `
            <li>${url ? `<img src="${url}" alt="">` : ''}<span class="file-name">${index + 1}. ${escapeHtml(file.name)} <span class="note">${kb(file.size)}</span></span>
                <button type="button" class="second" data-step="-1" data-index="${index}" aria-label="${t('ઉપર લો', 'Move up')}" ${index === 0 ? 'disabled' : ''}>↑</button>
                <button type="button" class="second" data-step="1" data-index="${index}" aria-label="${t('નીચે લો', 'Move down')}" ${index === items.length - 1 ? 'disabled' : ''}>↓</button>
                <button type="button" class="second" data-step="0" data-index="${index}" aria-label="${t('કાઢો', 'Remove')}">×</button></li>`).join('');
        onChange(items.map(item => item.file));
    }
    input.addEventListener('change', () => {
        items.push(...[...input.files].map(file => ({ file, url: thumbnails ? URL.createObjectURL(file) : '' })));
        input.value = ''; // so that the same file can be added again
        render();
    });
    list.addEventListener('click', event => {
        const button = event.target.closest('button');
        if (!button) return;
        const index = Number(button.dataset.index), step = Number(button.dataset.step);
        const [item] = items.splice(index, 1);
        if (step) items.splice(index + step, 0, item);
        else if (item.url) URL.revokeObjectURL(item.url);
        render();
    });
    onLang(render);
    render();
}
