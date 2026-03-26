/* ===================================================================
   Court Monolith — Client Logic
   =================================================================== */

const $ = id => document.getElementById(id);

/* ---------- Firebase Configuration ---------- */
// TODO: Replace with your Firebase project config
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_PROJECT.firebaseapp.com",
    projectId: "YOUR_PROJECT_ID",
};
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();

/* ---------- Screen elements ---------- */
const authScreen = $('authScreen');
const dashboardScreen = $('dashboardScreen');
const scoreboard = $('scoreboard');
const newGameModal = $('newGameModal');
const undoBtn = $('undo');
const shareBtn = $('shareBtn');
const modeSelect = $('modeSelect');
const backToDash = $('backToDash');

/* ---------- Auth elements ---------- */
const googleBtn = $('googleBtn');
const appleBtn = $('appleBtn');
const facebookBtn = $('facebookBtn');
const logoutBtn = $('logoutBtn');
const userAvatar = $('userAvatar');
const userNameEl = $('userName');

/* ---------- Dashboard elements ---------- */
const newGameBtn = $('newGameBtn');
const activeGameSection = $('activeGameSection');
const activeGameCard = $('activeGameCard');
const gameHistoryEl = $('gameHistory');
const startGameBtn = $('startGameBtn');
const closeModalBtn = $('closeModalBtn');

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

/* ---------- Current user state ---------- */
let currentUser = null;
let currentSessionId = null;

/* ---------- Session ID generator ---------- */
function generateSessionId(uid) {
    const now = new Date();
    const yy = String(now.getFullYear()).slice(2);
    const mo = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    return `${uid}-${yy}${mo}${dd}-${hh}${mm}${ss}`;
}

function getConfig() {
    const sport = document.querySelector('#sportToggle .active')?.dataset.value || 'padel';
    const bestOf = Number(document.querySelector('#bestOfToggle .active')?.dataset.value || 3);
    const mode = modeSelect ? modeSelect.value : 'doubles';
    const goldenPoint = sport === 'padel' && (document.querySelector('#gpToggle .active')?.dataset.value || 'on') === 'on';
    return { sport, bestOf, mode, goldenPoint };
}

/* ---------- Screen navigation ---------- */
function showScreen(screen) {
    authScreen.classList.add('hidden');
    dashboardScreen.classList.add('hidden');
    scoreboard.classList.add('hidden');
    screen.classList.remove('hidden');
}

/* ===================================================================
   AUTHENTICATION
   =================================================================== */
googleBtn.addEventListener('click', () => {
    const provider = new firebase.auth.GoogleAuthProvider();
    auth.signInWithPopup(provider).catch(err => console.error('Google sign-in error', err));
});

appleBtn.addEventListener('click', () => {
    const provider = new firebase.auth.OAuthProvider('apple.com');
    auth.signInWithPopup(provider).catch(err => console.error('Apple sign-in error', err));
});

facebookBtn.addEventListener('click', () => {
    const provider = new firebase.auth.FacebookAuthProvider();
    auth.signInWithPopup(provider).catch(err => console.error('Facebook sign-in error', err));
});

logoutBtn.addEventListener('click', () => {
    auth.signOut();
});

auth.onAuthStateChanged(user => {
    if (user) {
        currentUser = { uid: user.uid, name: user.displayName || 'Player', photo: user.photoURL };
        userNameEl.textContent = currentUser.name;
        if (currentUser.photo) {
            userAvatar.src = currentUser.photo;
            userAvatar.style.display = '';
        } else {
            userAvatar.style.display = 'none';
        }
        showScreen(dashboardScreen);
        loadDashboard();
    } else {
        currentUser = null;
        if (ws) { ws.close(); ws = null; }
        showScreen(authScreen);
    }
});

/* ===================================================================
   DASHBOARD
   =================================================================== */
async function loadDashboard() {
    if (!currentUser) return;
    try {
        const res = await fetch(`/api/games?userId=${encodeURIComponent(currentUser.uid)}`);
        const games = await res.json();

        const active = games.filter(g => g.status === 'active');
        const history = games.filter(g => g.status !== 'active');

        // Active game
        if (active.length > 0) {
            const g = active[0];
            activeGameSection.classList.remove('hidden');
            activeGameCard.innerHTML = renderGameCard(g, true);
            activeGameCard.onclick = () => joinGame(g.sessionId, g.config);
        } else {
            activeGameSection.classList.add('hidden');
        }

        // History
        if (history.length > 0) {
            gameHistoryEl.innerHTML = history.map(g =>
                `<div class="game-card" data-sid="${g.sessionId}">${renderGameCardInner(g, false)}</div>`
            ).join('');
            gameHistoryEl.querySelectorAll('.game-card').forEach(card => {
                card.addEventListener('click', () => {
                    const sid = card.dataset.sid;
                    const game = history.find(g => g.sessionId === sid);
                    if (game) joinGame(sid, game.config);
                });
            });
        } else {
            gameHistoryEl.innerHTML = '<p class="empty-state">No games yet — start your first match!</p>';
        }
    } catch (err) {
        console.error('Failed to load dashboard', err);
    }
}

function renderGameCard(game, isActive) {
    return `<div class="game-card ${isActive ? 'game-card--active' : ''}" style="border:none;padding:0">
        ${renderGameCardInner(game, isActive)}
    </div>`;
}

function renderGameCardInner(game, isActive) {
    const sport = game.config?.sport || 'padel';
    const mode = game.config?.mode || 'doubles';
    const sets = game.sets || [0, 0];
    const games = game.games || [0, 0];
    const date = new Date(game.createdAt);
    const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    return `
        <div class="game-card__info">
            <span class="game-card__sport">${sport} · ${mode}${isActive ? ' · LIVE' : ''}</span>
            <span class="game-card__score">Sets ${sets[0]}–${sets[1]}  ·  Games ${games[0]}–${games[1]}</span>
            <span class="game-card__date">${dateStr}</span>
        </div>
        <span class="material-symbols-outlined game-card__arrow">chevron_right</span>
    `;
}

/* ---------- New Game Modal ---------- */
newGameBtn.addEventListener('click', () => {
    newGameModal.classList.remove('hidden');
});

closeModalBtn.addEventListener('click', () => {
    newGameModal.classList.add('hidden');
});

newGameModal.addEventListener('click', e => {
    if (e.target === newGameModal) newGameModal.classList.add('hidden');
});

startGameBtn.addEventListener('click', async () => {
    if (!currentUser) return;
    const config = getConfig();
    const sessionId = generateSessionId(currentUser.uid);

    try {
        const res = await fetch('/api/games', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sessionId, userId: currentUser.uid, config })
        });
        if (!res.ok) { alert('Failed to create game'); return; }
        newGameModal.classList.add('hidden');
        joinGame(sessionId, config);
    } catch (err) {
        console.error('Failed to create game', err);
    }
});

/* ===================================================================
   SCOREBOARD
   =================================================================== */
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
        if (pc > other) return 'Ad';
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

    const isDoubles = state.config && state.config.mode === 'doubles';
    const tags = isDoubles ? ['Team A', 'Team B'] : ['Player 1', 'Player 2'];
    const shortTags = isDoubles ? ['A', 'B'] : ['P1', 'P2'];
    if (labelEls[0]) labelEls[0].textContent = tags[0];
    if (labelEls[1]) labelEls[1].textContent = tags[1];
    if (nameEls[0]) nameEls[0].textContent = tags[0].toUpperCase();
    if (nameEls[1]) nameEls[1].textContent = tags[1].toUpperCase();

    const prog = `${shortTags[0]} ${state.sets[0]}·${state.games[0]}  —  ${shortTags[1]} ${state.sets[1]}·${state.games[1]}`;
    if (progressText) progressText.textContent = prog;
    if (mobileProgressText) mobileProgressText.textContent = prog;
}

/* ---------- WebSocket ---------- */
function send(action, payload = {}) {
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(JSON.stringify({ action, payload }));
}

function joinGame(sessionId, config) {
    currentSessionId = sessionId;
    if (ws) { ws.close(); ws = null; }

    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    ws = new WebSocket(`${proto}://${location.host}`);
    ws.addEventListener('open', () => {
        send('join', { id: sessionId, userId: currentUser?.uid, config });
        showScreen(scoreboard);
    });
    ws.addEventListener('message', e => {
        const msg = JSON.parse(e.data);
        if (msg.type === 'state') {
            state = msg.state;
            updateUI();
        }
    });
    ws.addEventListener('close', () => {
        // Don't auto-navigate — user uses back button
    });
}

/* ---------- Back to dashboard ---------- */
backToDash.addEventListener('click', () => {
    showScreen(dashboardScreen);
    loadDashboard();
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
