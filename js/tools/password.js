import { $, L, copyText } from '../core.js';

// Letters that look alike (0 O, 1 l I) are left out
const SETS = { lower: 'abcdefghijkmnpqrstuvwxyz', upper: 'ABCDEFGHJKLMNPQRSTUVWXYZ', digits: '23456789', signs: '!@#$%&*?-_+=' };

function randomBelow(limit) {
    const values = new Uint32Array(1), top = Math.floor(2 ** 32 / limit) * limit;
    do crypto.getRandomValues(values); while (values[0] >= top); // keeps every choice equally likely
    return values[0] % limit;
}
export function makePassword(length, names) {
    const sets = names.map(name => SETS[name]), all = sets.join('');
    const result = sets.map(set => set[randomBelow(set.length)]);
    while (result.length < length) result.push(all[randomBelow(all.length)]);
    for (let index = result.length - 1; index > 0; index--) {
        const other = randomBelow(index + 1);
        [result[index], result[other]] = [result[other], result[index]];
    }
    return result.join('');
}

export function mount(root) {
    root.innerHTML = `
        <div class="panel">
            <p class="big password" id="passOut" aria-live="polite"></p>
            <div class="buttons"><button id="passCopy" ${L('Copy કરો', 'Copy')}></button><button class="second" id="passNew" ${L('બીજો બનાવો', 'Make another')}></button></div>
            <div style="margin-top:1.5rem"><label for="passLength"><span ${L('લંબાઈ', 'Length')}></span>: <span id="passSize"></span></label><input type="range" id="passLength" min="8" max="40" value="16"></div>
            <label class="check"><input type="checkbox" data-set="upper" checked><span ${L('મોટા અક્ષર (A-Z)', 'Capital letters (A-Z)')}></span></label>
            <label class="check"><input type="checkbox" data-set="digits" checked><span ${L('અંકો (2-9)', 'Digits (2-9)')}></span></label>
            <label class="check"><input type="checkbox" data-set="signs" checked><span ${L('ચિહ્નો (!@#)', 'Signs (!@#)')}></span></label>
            <p class="note" ${L('Password આ જ ફોન કે કમ્પ્યુટરમાં બને છે અને ક્યાંય સચવાતો કે મોકલાતો નથી.', 'The password is made on this device and is not saved or sent anywhere.')}></p>
        </div>`;
    const update = () => {
        const length = Number($('#passLength', root).value);
        $('#passSize', root).textContent = length;
        $('#passOut', root).textContent = makePassword(length, ['lower', ...[...root.querySelectorAll('[data-set]:checked')].map(input => input.dataset.set)]);
    };
    root.addEventListener('input', update);
    $('#passNew', root).addEventListener('click', update);
    $('#passCopy', root).addEventListener('click', event => copyText(event.currentTarget, $('#passOut', root).textContent));
    update();
}
