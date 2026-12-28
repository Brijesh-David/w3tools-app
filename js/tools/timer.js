import { $, L, say } from '../core.js';

const two = number => String(number).padStart(2, '0');
function clock(ms, hundredths) {
    const total = hundredths ? Math.floor(ms / 10) : Math.ceil(ms / 1000) * 100;
    const seconds = Math.floor(total / 100);
    return `${two(Math.floor(seconds / 3600))}:${two(Math.floor(seconds / 60) % 60)}:${two(seconds % 60)}${hundredths ? `.${two(total % 100)}` : ''}`;
}

export function mount(root) {
    root.innerHTML = `
        <div class="panel">
            <h2>Timer</h2>
            <div class="fields">
                <div><label for="timerHours" ${L('કલાક', 'Hours')}></label><input type="number" id="timerHours" min="0" max="99" value="0"></div>
                <div><label for="timerMinutes" ${L('મિનિટ', 'Minutes')}></label><input type="number" id="timerMinutes" min="0" max="999" value="5"></div>
                <div><label for="timerSeconds" ${L('સેકન્ડ', 'Seconds')}></label><input type="number" id="timerSeconds" min="0" max="999" value="0"></div>
            </div>
            <p class="big" id="timerTime" role="timer">00:05:00</p>
            <p class="note" id="timerNote" role="status"></p>
            <div class="buttons"><button id="timerStart"></button><button class="second" id="timerReset" ${L('ફરીથી', 'Reset')}></button></div>
        </div>
        <div class="panel">
            <h2>Stopwatch</h2>
            <p class="big" id="watchTime" role="timer">00:00:00.00</p>
            <div class="buttons"><button id="watchStart"></button><button class="second" id="watchLap" disabled>Lap</button><button class="second" id="watchReset" ${L('ફરીથી', 'Reset')}></button></div>
            <ol class="list" id="watchLaps"></ol>
        </div>`;
    const el = id => $(`#${id}`, root);

    /* Both clocks compare real times, so they stay right while the page is in the background */
    let end = 0, left = 0, ticker = null, started = false;
    let audio = null, alarm = null;

    function beep() {
        if (!audio) return;
        for (const delay of [0, 0.25, 0.5]) {
            const tone = audio.createOscillator(), volume = audio.createGain();
            tone.frequency.value = 880;
            volume.gain.setValueAtTime(0.3, audio.currentTime + delay);
            volume.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + delay + 0.2);
            tone.connect(volume).connect(audio.destination);
            tone.start(audio.currentTime + delay);
            tone.stop(audio.currentTime + delay + 0.2);
        }
    }
    function stopAlarm() { clearInterval(alarm); alarm = null; }

    const chosenTime = () => 1000 * ['timerHours', 'timerMinutes', 'timerSeconds']
        .reduce((sum, id, index) => sum + Math.max(0, Math.floor(Number(el(id).value) || 0)) * [3600, 60, 1][index], 0);
    function timerButton() {
        if (alarm) say(el('timerStart'), 'અવાજ બંધ કરો', 'Stop the sound');
        else if (ticker) say(el('timerStart'), 'થોભો', 'Pause');
        else if (started) say(el('timerStart'), 'આગળ વધો', 'Continue');
        else say(el('timerStart'), 'શરૂ કરો', 'Start');
    }
    function resetTimer() {
        clearInterval(ticker);
        ticker = null;
        started = false;
        stopAlarm();
        left = chosenTime();
        el('timerTime').textContent = clock(left);
        say(el('timerNote'), '', '');
        timerButton();
    }
    function tick() {
        left = Math.max(0, end - Date.now());
        el('timerTime').textContent = clock(left);
        if (left > 0) return;
        clearInterval(ticker);
        ticker = null;
        started = false;
        say(el('timerNote'), 'સમય પૂરો થયો!', 'Time is up!');
        beep();
        let count = 0;
        alarm = setInterval(() => { if (++count < 60) beep(); else { stopAlarm(); timerButton(); } }, 1000);
        navigator.vibrate?.([400, 200, 400]);
        timerButton();
    }
    el('timerStart').addEventListener('click', () => {
        if (alarm) return resetTimer();
        if (ticker) {
            clearInterval(ticker);
            ticker = null;
            left = Math.max(0, end - Date.now());
        } else {
            if (!started) left = chosenTime();
            if (left === 0) return say(el('timerNote'), 'પહેલાં સમય લખો.', 'Enter a time first.');
            say(el('timerNote'), '', '');
            // Browsers allow sound only after a click, so prepare it now
            audio ??= window.AudioContext ? new AudioContext() : null;
            audio?.resume();
            started = true;
            end = Date.now() + left;
            ticker = setInterval(tick, 200);
        }
        timerButton();
    });
    el('timerReset').addEventListener('click', resetTimer);
    ['timerHours', 'timerMinutes', 'timerSeconds'].forEach(id => el(id).addEventListener('input', resetTimer));

    let watchFrom = 0, watched = 0, watchTicker = null, laps = [];
    const watchNow = () => watched + (watchTicker ? Date.now() - watchFrom : 0);
    const watchButton = () => watchTicker ? say(el('watchStart'), 'થોભો', 'Pause') : watched ? say(el('watchStart'), 'આગળ વધો', 'Continue') : say(el('watchStart'), 'શરૂ કરો', 'Start');
    const showWatch = () => { el('watchTime').textContent = clock(watchNow(), true); };
    function showLaps() {
        el('watchLaps').innerHTML = laps.map((time, index) => `<li><span>Lap ${index + 1}</span><span>+${clock(time - (laps[index - 1] || 0), true)}</span><span>${clock(time, true)}</span></li>`).reverse().join('');
    }
    el('watchStart').addEventListener('click', () => {
        if (watchTicker) {
            watched = watchNow();
            clearInterval(watchTicker);
            watchTicker = null;
        } else {
            watchFrom = Date.now();
            watchTicker = setInterval(showWatch, 50);
        }
        el('watchLap').disabled = !watchTicker;
        showWatch();
        watchButton();
    });
    el('watchLap').addEventListener('click', () => { laps.push(watchNow()); showLaps(); });
    el('watchReset').addEventListener('click', () => {
        clearInterval(watchTicker);
        watchTicker = null;
        watched = 0;
        laps = [];
        el('watchLap').disabled = true;
        showWatch();
        showLaps();
        watchButton();
    });

    timerButton();
    watchButton();
    left = chosenTime();
}
