import { $, L, LA, t, lang, say, onLang, store, escapeHtml, plural } from '../core.js';

export function mount(root) {
    root.innerHTML = `
        <form class="panel" id="eventForm">
            <div class="fields">
                <div><label for="eventName" ${L('પ્રસંગ', 'Event')}></label><input type="text" id="eventName" required maxlength="80" autocomplete="off" ${LA('placeholder', 'જેમ કે બોર્ડની પરીક્ષા', 'For example board exam')}></div>
                <div><label for="eventTime" ${L('તારીખ અને સમય', 'Date and time')}></label><input type="datetime-local" id="eventTime" required></div>
            </div>
            <div class="buttons"><button ${L('ઉમેરો', 'Add')}></button><span class="note" id="eventNote" role="status" ${L('તમારા પ્રસંગો આ ફોન કે કમ્પ્યુટરમાં સચવાય છે.', 'Your events are saved on this device.')}></span></div>
        </form>
        <div id="eventList"></div>`;
    let events = store.get('events', []);

    function remaining(time) {
        const gap = Math.abs(time - Date.now()) / 1000;
        const [days, hours, minutes, seconds] = [Math.floor(gap / 86400), Math.floor(gap / 3600) % 24, Math.floor(gap / 60) % 60, Math.floor(gap) % 60];
        const text = t(`${days} દિવસ ${hours} કલાક ${minutes} મિનિટ ${seconds} સેકન્ડ`, `${plural(days, 'day')} ${plural(hours, 'hour')} ${minutes} min ${seconds} sec`);
        return time >= Date.now() ? text : t(`${days} દિવસ પહેલાં થઈ ગયું`, `${plural(days, 'day')} ago`);
    }
    function render() {
        events.sort((a, b) => a.time - b.time);
        const format = new Intl.DateTimeFormat(lang() === 'gu' ? 'gu-IN' : 'en-IN', { dateStyle: 'full', timeStyle: 'short' });
        $('#eventList', root).innerHTML = events.map((event, index) => `
            <div class="panel"><h2>${escapeHtml(event.name)}</h2><p class="big" data-time="${Number(event.time)}"></p>
            <p class="note">${format.format(event.time)}</p>
            <div class="buttons"><button class="second" data-remove="${index}">${t('કાઢી નાખો', 'Remove')}</button></div></div>`).join('');
        tick();
    }
    function tick() {
        if (root.hidden) return;
        root.querySelectorAll('[data-time]').forEach(el => { el.textContent = remaining(Number(el.dataset.time)); });
    }
    function save() {
        if (!store.set('events', events)) say($('#eventNote', root), 'આ browser માં સાચવી શકાયું નહીં.', 'This browser did not allow saving.');
        render();
    }
    $('#eventForm', root).addEventListener('submit', event => {
        event.preventDefault();
        const time = new Date($('#eventTime', root).value).getTime();
        const name = $('#eventName', root).value.trim();
        if (!name || Number.isNaN(time)) return;
        events.push({ name, time });
        event.target.reset();
        save();
    });
    root.addEventListener('click', event => {
        const button = event.target.closest('[data-remove]');
        if (!button) return;
        events.splice(Number(button.dataset.remove), 1);
        save();
    });
    onLang(render);
    setInterval(tick, 1000);
    render();
}
