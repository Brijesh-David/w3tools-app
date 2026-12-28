import { $, L, t, say, onLang, formatNumber, plural } from '../core.js';
import { fromInput, toInput, today, addMonths, daysBetween, period, longDate } from '../dates.js';

export function mount(root) {
    root.innerHTML = `
        <div class="panel">
            <div class="fields">
                <div><label for="ageBirth" ${L('જન્મ તારીખ', 'Date of birth')}></label><input type="date" id="ageBirth" min="1850-01-01"></div>
                <div><label for="ageOn" ${L('કઈ તારીખે ઉંમર જોઈએ?', 'Age on which date?')}></label><input type="date" id="ageOn"></div>
            </div>
            <p class="warn" id="ageError" role="alert"></p>
        </div>
        <div class="panel" id="ageResult" aria-live="polite" hidden>
            <p class="big" id="ageMain"></p>
            <table class="facts"><tbody id="ageFacts"></tbody></table>
        </div>`;
    $('#ageOn', root).value = toInput(today());

    function update() {
        const birth = fromInput($('#ageBirth', root).value), on = fromInput($('#ageOn', root).value);
        const wrong = birth && on && birth > on;
        say($('#ageError', root), wrong ? 'જન્મ તારીખ બીજી તારીખ પછીની છે.' : '', wrong ? 'The date of birth is after the other date.' : '');
        $('#ageResult', root).hidden = !birth || !on || wrong;
        if ($('#ageResult', root).hidden) return;

        const age = period(birth, on);
        $('#ageMain', root).textContent = t(`${age.years} વર્ષ, ${age.months} મહિના, ${age.days} દિવસ`, `${plural(age.years, 'year')}, ${plural(age.months, 'month')}, ${plural(age.days, 'day')}`);
        const next = addMonths(birth, (age.years + 1) * 12);
        const days = daysBetween(birth, on), wait = daysBetween(on, next);
        const facts = [
            [t('જન્મનો દિવસ', 'Born on'), longDate(birth)],
            [t('આવતો જન્મદિવસ', 'Next birthday'), `${longDate(next)} (${t(`${wait} દિવસ બાકી`, `in ${plural(wait, 'day')}`)})`],
            [t('કુલ મહિના', 'Total months'), formatNumber(age.totalMonths)],
            [t('કુલ અઠવાડિયાં', 'Total weeks'), formatNumber(Math.floor(days / 7))],
            [t('કુલ દિવસ', 'Total days'), formatNumber(days)]
        ];
        $('#ageFacts', root).innerHTML = facts.map(([name, value]) => `<tr><th scope="row">${name}</th><td>${value}</td></tr>`).join('');
    }
    root.addEventListener('input', update);
    onLang(update);
}
