const path = require('path');
const express = require('express');
const http = require('http');
const WebSocket = require('ws');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// In-memory simple session store. Replace with DB-backed store later.
const sessions = new Map();

/* ---------- REST API for dashboard ---------- */

// Get all games for a user
app.get('/api/games', (req, res) => {
    const userId = req.query.userId;
    if (!userId) return res.status(400).json({ error: 'userId required' });
    const games = [];
    for (const [id, sess] of sessions) {
        if (sess.userId === userId) {
            games.push({
                sessionId: id,
                config: sess.state.config,
                sets: sess.state.sets,
                games: sess.state.games,
                pointCounts: sess.state.pointCounts,
                createdAt: sess.createdAt,
                status: sess.status || 'active'
            });
        }
    }
    games.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json(games);
});

// Create a new game
app.post('/api/games', (req, res) => {
    const { sessionId, userId, config } = req.body;
    if (!sessionId || !userId) return res.status(400).json({ error: 'sessionId and userId required' });
    if (sessions.has(sessionId)) return res.status(409).json({ error: 'Game already exists' });
    sessions.set(sessionId, {
        state: makeInitialState(config),
        sockets: new Set(),
        createdAt: new Date(),
        userId,
        status: 'active'
    });
    res.json({ sessionId });
});

function makeInitialState(config) {
    return {
        pointCounts: [0, 0], games: [0, 0], sets: [0, 0],
        tiebreak: false, deuceCount: 0, history: [],
        config: {
            sport: (config && config.sport) || 'padel',
            bestOf: [1, 3, 5].includes(Number(config && config.bestOf)) ? Number(config.bestOf) : 3,
            mode: (config && config.mode) || 'doubles',
            goldenPoint: config && config.goldenPoint !== undefined ? !!config.goldenPoint : true
        }
    };
}

function broadcastState(id) {
    const sess = sessions.get(id);
    if (!sess) return;
    const msg = JSON.stringify({ type: 'state', state: sess.state });
    sess.sockets.forEach(s => { if (s.readyState === WebSocket.OPEN) s.send(msg); });
}

function snapshot(state) {
    return {
        pointCounts: [state.pointCounts[0], state.pointCounts[1]],
        games: [state.games[0], state.games[1]],
        sets: [state.sets[0], state.sets[1]],
        tiebreak: !!state.tiebreak,
        deuceCount: state.deuceCount || 0
    };
}

wss.on('connection', (ws) => {
    ws.on('message', (raw) => {
        try {
            const { action, payload } = JSON.parse(raw);
            if (action === 'join') {
                const id = payload.id;
                const userId = payload.userId;
                if (!sessions.has(id)) sessions.set(id, { state: makeInitialState(payload.config), sockets: new Set(), createdAt: new Date(), userId: userId || null, status: 'active' });
                const sess = sessions.get(id);
                sess.sockets.add(ws);
                ws._sessionId = id;
                ws.send(JSON.stringify({ type: 'state', state: sess.state }));
                return;
            }
            const id = ws._sessionId;
            const sess = sessions.get(id);
            if (!sess) return;

            if (action === 'point') {
                const idx = Number(payload);
                if (!(idx === 0 || idx === 1)) return;
                // store snapshot for undo
                sess.state.history.push(snapshot(sess.state));

                // tiebreak scoring
                if (sess.state.tiebreak) {
                    sess.state.pointCounts[idx] += 1;
                    const a = sess.state.pointCounts[idx];
                    const b = sess.state.pointCounts[1 - idx];
                    if (a >= 7 && a - b >= 2) {
                        // win tiebreak -> win game
                        sess.state.games[idx] += 1;
                        sess.state.pointCounts = [0, 0];
                        sess.state.tiebreak = false;
                        // check set
                        if (sess.state.games[idx] >= 6 && sess.state.games[idx] - sess.state.games[1 - idx] >= 2) {
                            sess.state.sets[idx] += 1;
                            sess.state.games = [0, 0];
                        }
                    }
                } else {
                    // normal game scoring
                    sess.state.pointCounts[idx] += 1;
                    const a = sess.state.pointCounts[idx];
                    const b = sess.state.pointCounts[1 - idx];
                    const isPadel = sess.state.config && sess.state.config.sport === 'padel';
                    const gpEnabled = isPadel && sess.state.config.goldenPoint !== false;

                    // Track deuce occurrences
                    if (a >= 3 && b >= 3 && a === b) {
                        sess.state.deuceCount = (sess.state.deuceCount || 0) + 1;
                        // Scores are tied — no game won yet
                    } else {
                        // Golden Point: activates at 2nd deuce onward when enabled for Padel
                        const isGP = gpEnabled && (sess.state.deuceCount || 0) >= 2;
                        const gameWon = isGP
                            ? (a >= 4 && a > b)          // GP: any lead after deuce wins
                            : (a >= 4 && a - b >= 2);    // Standard: need 2-point lead

                        if (gameWon) {
                            // win game
                            sess.state.games[idx] += 1;
                            sess.state.pointCounts = [0, 0];
                            sess.state.deuceCount = 0; // reset for next game
                            // check set
                            if (sess.state.games[idx] >= 6 && sess.state.games[idx] - sess.state.games[1 - idx] >= 2) {
                                sess.state.sets[idx] += 1;
                                sess.state.games = [0, 0];
                            } else if (sess.state.games[0] === 6 && sess.state.games[1] === 6) {
                                // start tiebreak at 6-6
                                sess.state.tiebreak = true;
                                sess.state.pointCounts = [0, 0];
                            }
                        }
                    }
                }

                broadcastState(id);
                return;
            }

            if (action === 'undo') {
                if (sess.state.history.length === 0) return;
                const prev = sess.state.history.pop();
                if (!prev) return;
                sess.state.pointCounts = [prev.pointCounts[0], prev.pointCounts[1]];
                sess.state.games = [prev.games[0], prev.games[1]];
                sess.state.sets = [prev.sets[0], prev.sets[1]];
                sess.state.tiebreak = !!prev.tiebreak;
                sess.state.deuceCount = prev.deuceCount || 0;
                broadcastState(id);
                return;
            }
        } catch (e) { console.error('ws msg error', e); }
    });
    ws.on('close', () => {
        const id = ws._sessionId; if (!id) return;
        const sess = sessions.get(id); if (!sess) return;
        sess.sockets.delete(ws);
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server listening on ${PORT}`));
