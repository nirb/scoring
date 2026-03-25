/* ===================================================================
   Court Monolith — Client Logic
   =================================================================== */

const $ = id => document.getElementById(id);

const connectScreen = $('connectScreen');
const connectBtn = $('connectBtn');
const sessionIdEl = $('sessionId');
const scoreboard = $('scoreboard');
const undoBtn = $('undo');
const shareBtn = $('shareBtn');
const modeSelect = $('modeSelect');

/* ---------- Config toggle logic ---------- */
function initToggle(groupId) {
    const group = $(groupId);
    if (!group) return;
    group.addEventListener('click', e => {
        const btn = e.target.closest('.config-toggle__btn');
        if (!btn) return;
        group.querySelectorAll('.config-toggle__btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
    });
}
initToggle('sportToggle');
initToggle('bestOfToggle');
initToggle('gpToggle');

/* Show/hide Golden Point toggle based on sport */
const gpGroup = $('gpGroup');
function updateGpVisibility() {
    const sport = document.querySelector('#sportToggle .active')?.dataset.value || 'padel';
    if (gpGroup) gpGroup.style.display = sport === 'padel' ? '' : 'none';
}
updateGpVisibility();
document.querySelectorAll('#sportToggle .config-toggle__btn').forEach(b =>
    b.addEventListener('click', () => setTimeout(updateGpVisibility, 0))
);

const countryInput = $('countryInput');
const cityInput = $('cityInput');
const regenerateBtn = $('regenerateBtn');
const locateBtn = $('locateBtn');

/* ---------- Geolocation auto-detect ---------- */
function detectLocation() {
    if (!navigator.geolocation) { console.warn('Geolocation not supported'); return; }
    navigator.geolocation.getCurrentPosition(
        async (pos) => {
            try {
                const { latitude, longitude } = pos.coords;
                const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&accept-language=en`, {
                    headers: { 'User-Agent': 'CourtMonolith/1.0' }
                });
                const data = await res.json();
                const addr = data.address || {};
                const country = addr.country_code ? addr.country_code.toUpperCase() : '';
                const city = addr.city || addr.town || addr.village || addr.county || '';
                if (country && countryInput) { countryInput.value = country; countryInput.placeholder = 'e.g. IL'; }
                if (city && cityInput) { cityInput.value = city; cityInput.placeholder = 'e.g. Tel Aviv'; }
                generateSessionId();
            } catch (err) {
                console.warn('Reverse geocoding failed', err);
                if (countryInput) countryInput.placeholder = 'e.g. Isr';
                if (cityInput) cityInput.placeholder = 'e.g. TLV';
            }
        },
        (err) => {
            console.warn('Geolocation denied', err);
            if (countryInput) countryInput.placeholder = 'e.g. Isr';
            if (cityInput) cityInput.placeholder = 'e.g. TLV';
        },
        { enableHighAccuracy: false, timeout: 8000 }
    );
}

// Auto-detect on page load
detectLocation();
if (locateBtn) locateBtn.addEventListener('click', detectLocation);

/* ---------- Session ID generator ---------- */
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function generateSessionId() {
    const sport = (document.querySelector('#sportToggle .active')?.dataset.value || 'padel')[0].toUpperCase(); // P or T
    const now = new Date();
    const day = DAYS[now.getDay()];
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const country = (countryInput.value.trim() || 'XX').replace(/\s+/g, '');
    const city = (cityInput.value.trim() || 'XX').replace(/\s+/g, '');
    const rand = String(Math.floor(1000 + Math.random() * 9000)); // 4-digit
    const id = `${sport}-${day}-${hh}${mm}-${country}-${city}-${rand}`;
    sessionIdEl.value = id;
}

// Regenerate on any config change
function onConfigChange() { generateSessionId(); }

document.querySelectorAll('#sportToggle .config-toggle__btn').forEach(b => b.addEventListener('click', onConfigChange));
if (countryInput) countryInput.addEventListener('input', onConfigChange);
if (cityInput) cityInput.addEventListener('input', onConfigChange);
if (regenerateBtn) regenerateBtn.addEventListener('click', generateSessionId);

// Generate initial ID on page load
generateSessionId();

function getConfig() {
    const sport = document.querySelector('#sportToggle .active')?.dataset.value || 'padel';
    const bestOf = Number(document.querySelector('#bestOfToggle .active')?.dataset.value || 3);
    const mode = modeSelect ? modeSelect.value : 'doubles';
    const goldenPoint = sport === 'padel' && (document.querySelector('#gpToggle .active')?.dataset.value || 'on') === 'on';
    return { sport, bestOf, mode, goldenPoint };
}

const pointsEls = [$('points0'), $('points1')];
const gamesEls = [$('games0'), $('games1')];
const setsEls = [$('sets0'), $('sets1')];
const playerEls = [$('player0'), $('player1')];
const labelEls = [$('label0'), $('label1')];
const nameEls = [$('name0'), $('name1')];
const progressText = $('progressText');
const mobileProgressText = $('mobileProgressText');

let ws;
let state = { pointCounts: [0, 0], games: [0, 0], sets: [0, 0], tiebreak: false, history: [] };

/* ---------- Point labels ---------- */
function pointLabel(pc, other, tiebreak, sport, deuceCount, goldenPoint) {
    if (tiebreak) return String(pc);
    const labels = ['0', '15', '30', '40'];
    const isPadel = sport === 'padel';
    const isGP = isPadel && goldenPoint && deuceCount >= 2;
    if (pc >= 3 && other >= 3) {
        if (pc === other) return isGP ? 'GP' : 'Deuce';
        if (pc > other) return 'Ad';  // In GP mode this state won't occur (game already won)
        return '40';
    }
    return labels[pc] || '0';
}

/* ---------- Update UI ---------- */
function updateUI() {
    const a = state.pointCounts[0];
    const b = state.pointCounts[1];

    const sport = (state.config && state.config.sport) || 'padel';
    const isPadel = sport === 'padel';
    const gpEnabled = isPadel && state.config && state.config.goldenPoint !== false;
    const dc = state.deuceCount || 0;

    if (!state.tiebreak && a >= 3 && b >= 3 && a === b) {
        const isGP = gpEnabled && dc >= 2;
        const deuceLabel = isGP ? 'GP' : 'Deuce';
        pointsEls[0].textContent = deuceLabel;
        pointsEls[1].textContent = deuceLabel;
    } else {
        pointsEls[0].textContent = pointLabel(a, b, state.tiebreak, sport, dc, gpEnabled);
        pointsEls[1].textContent = pointLabel(b, a, state.tiebreak, sport, dc, gpEnabled);
    }

    gamesEls[0].textContent = state.games[0];
    gamesEls[1].textContent = state.games[1];
    setsEls[0].textContent = state.sets[0];
    setsEls[1].textContent = state.sets[1];

    // Update player/team labels based on mode
    const isDoubles = state.config && state.config.mode === 'doubles';
    const tags = isDoubles ? ['Team A', 'Team B'] : ['Player 1', 'Player 2'];
    const shortTags = isDoubles ? ['A', 'B'] : ['P1', 'P2'];
    if (labelEls[0]) labelEls[0].textContent = tags[0];
    if (labelEls[1]) labelEls[1].textContent = tags[1];
    if (nameEls[0]) nameEls[0].textContent = tags[0].toUpperCase();
    if (nameEls[1]) nameEls[1].textContent = tags[1].toUpperCase();

    // Progress bar text
    const prog = `${shortTags[0]} ${state.sets[0]}·${state.games[0]}  —  ${shortTags[1]} ${state.sets[1]}·${state.games[1]}`;
    if (progressText) progressText.textContent = prog;
    if (mobileProgressText) mobileProgressText.textContent = prog;
}

/* ---------- WebSocket ---------- */
function send(action, payload = {}) {
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(JSON.stringify({ action, payload }));
}

connectBtn.addEventListener('click', () => {
    const id = sessionIdEl.value.trim();
    if (id.length < 4) { alert('Session ID must be at least 4 characters'); return; }
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    ws = new WebSocket(`${proto}://${location.host}`);
    ws.addEventListener('open', () => {
        send('join', { id, config: getConfig() });
        connectScreen.classList.add('hidden');
        scoreboard.classList.remove('hidden');
    });
    ws.addEventListener('message', e => {
        const msg = JSON.parse(e.data);
        if (msg.type === 'state') {
            state = msg.state;
            updateUI();
        }
    });
    ws.addEventListener('close', () => {
        connectScreen.classList.remove('hidden');
        scoreboard.classList.add('hidden');
    });
});

/* Also allow Enter key to connect */
sessionIdEl.addEventListener('keydown', e => {
    if (e.key === 'Enter') connectBtn.click();
});

/* ---------- Scoring (tap player block) ---------- */
playerEls.forEach((el, idx) => {
    if (!el) return;
    el.addEventListener('click', () => send('point', idx));
});

/* ---------- Undo ---------- */
undoBtn.addEventListener('click', () => send('undo'));

/* ---------- Share ---------- */
shareBtn.addEventListener('click', () => {
    const p0 = pointsEls[0].textContent;
    const p1 = pointsEls[1].textContent;
    const text = [
        'Court Monolith — Match Result',
        `Sets: ${state.sets[0]} - ${state.sets[1]}`,
        `Games: ${state.games[0]} - ${state.games[1]}`,
        `Current: ${p0} - ${p1}`
    ].join('\n');

    if (navigator.share) {
        navigator.share({ title: 'Match Result', text }).catch(() => { });
    } else {
        prompt('Copy result:', text);
    }
});

/* Initial render */
updateUI();
