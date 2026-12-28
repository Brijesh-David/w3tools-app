import { $, L, t, onLang, formatNumber, plural } from '../core.js';
import { fromInput, toInput, today, addDays, addMonths, daysBetween, period, longDate } from '../dates.js';

export function mount(root) {
    root.innerHTML = `
        <div class="panel">
            <h2 ${L('બે તારીખ વચ્ચે કેટલા દિવસ?', 'How many days between two dates?')}></h2>
            <div class="fields">
                <div><label for="dateFrom" ${L('પહેલી તારીખ', 'First date')}></label><input type="date" id="dateFrom"></div>
                <div><label for="dateTo" ${L('બીજી તારીખ', 'Second date')}></label><input type="date" id="dateTo"></div>
            </div>
            <label class="check"><input type="checkbox" id="dateBoth"><span ${L('બંને તારીખ ગણો (જેમ કે રજાના દિવસ)', 'Count both dates (for example days of leave)')}></span></label>
            <div aria-live="polite"><p class="big" id="dateDays"></p><p class="note" id="datePeriod"></p></div>
        </div>
        <div class="panel">
            <h2 ${L('તારીખમાં ઉમેરો કે બાદ કરો', 'Add to or subtract from a date')}></h2>
            <div class="fields">
                <div><label for="dateStart" ${L('તારીખ', 'Date')}></label><input type="date" id="dateStart"></div>
                <div><label for="dateAmount" ${L('કેટલા? (બાદ કરવા -30 લખો)', 'How many? (write -30 to subtract)')}></label><input type="number" id="dateAmount" value="30" step="1"></div>
                <div><label for="dateUnit" ${L('શું?', 'Of what?')}></label><select id="dateUnit">
                    <option value="day" ${L('દિવસ', 'Days')}></option><option value="week" ${L('અઠવાડિયાં', 'Weeks')}></option>
                    <option value="month" ${L('મહિના', 'Months')}></option><option value="year" ${L('વર્ષ', 'Years')}></option></select></div>
            </div>
            <p class="big" id="dateResult" aria-live="polite"></p>
        </div>`;
    $('#dateFrom', root).value = $('#dateStart', root).value = toInput(today());

    function update() {
        let from = fromInput($('#dateFrom', root).value), to = fromInput($('#dateTo', root).value);
        $('#dateDays', root).textContent = $('#datePeriod', root).textContent = '';
        if (from && to) {
            if (from > to) [from, to] = [to, from];
            if ($('#dateBoth', root).checked) to = addDays(to, 1);
            const days = daysBetween(from, to), parts = period(from, to);
            $('#dateDays', root).textContent = t(`${formatNumber(days)} દિવસ`, `${formatNumber(days)} ${days === 1 ? 'day' : 'days'}`);
            $('#datePeriod', root).textContent = t(
                `${parts.years} વર્ષ, ${parts.months} મહિના, ${parts.days} દિવસ; અથવા ${Math.floor(days / 7)} અઠવાડિયાં અને ${days % 7} દિવસ`,
                `${plural(parts.years, 'year')}, ${plural(parts.months, 'month')}, ${plural(parts.days, 'day')}; or ${plural(Math.floor(days / 7), 'week')} and ${plural(days % 7, 'day')}`);
        }

        const start = fromInput($('#dateStart', root).value), amount = Number($('#dateAmount', root).value);
        const unit = $('#dateUnit', root).value;
        const result = !start ? null : unit === 'day' ? addDays(start, amount) : unit === 'week' ? addDays(start, amount * 7) : addMonths(start, amount * (unit === 'year' ? 12 : 1));
        const valid = result && Number.isInteger(amount) && !Number.isNaN(result.getTime());
        $('#dateResult', root).textContent = valid ? longDate(result) : '';
    }
    root.addEventListener('input', update);
    onLang(update);
    update();
}
