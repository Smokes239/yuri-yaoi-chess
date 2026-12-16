// server/index.js
// YURI vs YAOI Chess — Express + Socket.IO game server (ESM).
//
// Client -> Server:
//   create_room { timeControl? }      (ack: { roomCode, timeControl } | { error })
//   join_room { roomCode }            (ack: { roomCode } | { error })
//   make_move { from, to, promotionCode? }
//   request_rematch
//   leave_room
// Server -> Client:
//   game_start          { side, opponentSide, state, roomCode, timeControl, clocks }
//   game_state          { state, clocks, timeControl }
//   modifier_triggered  { type: 'ENRAGED_KING' | 'HEARTBROKEN_QUEEN', side }
//   game_over           { winnerSide, outcome, reason, clocks }
//   opponent_left       { roomCode }

import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { Server } from 'socket.io';
import {
  createInitialState,
  applyMove,
  getGameStatus,
  getTimeoutStatus,
  QUEENS_ARMY,
  KINGS_ARMY,
} from '../shared/engine.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3001;
const IS_PROD = process.env.NODE_ENV === 'production';

const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  cors: { origin: true, credentials: true },
});

// ---------------------------------------------------------------------------
// Time controls
// ---------------------------------------------------------------------------
const DEFAULT_TIME_CONTROL = {
  label: '10+1',
  baseSeconds: 600,
  incrementSeconds: 1,
};

function sanitizeTimeControl(raw) {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_TIME_CONTROL };

  const baseSeconds = Number(raw.baseSeconds);
  const incrementSeconds = Number(raw.incrementSeconds);

  if (!Number.isFinite(baseSeconds) || baseSeconds < 5 || baseSeconds > 7200) {
    return { ...DEFAULT_TIME_CONTROL };
  }
  if (
    !Number.isFinite(incrementSeconds) ||
    incrementSeconds < 0 ||
    incrementSeconds > 300
  ) {
    return { ...DEFAULT_TIME_CONTROL };
  }

  const b = Math.floor(baseSeconds);
  const i = Math.floor(incrementSeconds);
  const label =
    typeof raw.label === 'string' && raw.label.trim()
      ? raw.label.trim().slice(0, 12)
      : `${Math.round(b / 60)}+${i}`;

  return { label, baseSeconds: b, incrementSeconds: i };
}

// ---------------------------------------------------------------------------
// In-memory rooms
// rooms: Map<code, { players, state, rematchVotes, timeControl, clocks, ... }>
// ---------------------------------------------------------------------------
const rooms = new Map();

const CODE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const CODE_LENGTH = 4;

function generateRoomCode() {
  let code = '';
  do {
    code = '';
    for (let i = 0; i < CODE_LENGTH; i++) {
      code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
  } while (rooms.has(code));
  return code;
}

function normalizeCode(raw) {
  if (typeof raw !== 'string') return null;
  const code = raw.trim().toUpperCase();
  return /^[A-Z0-9]{4}$/.test(code) ? code : null;
}

function otherSide(side) {
  return side === QUEENS_ARMY ? KINGS_ARMY : QUEENS_ARMY;
}

function emitToSocket(socketId, event, payload) {
  io.to(socketId).emit(event, payload);
}

function emitToRoom(room, event, payload) {
  for (const p of room.players) emitToSocket(p.socketId, event, payload);
}

// ---------------------------------------------------------------------------
// Clock helpers
// ---------------------------------------------------------------------------
function clearClockTimer(room) {
  if (room.clockTimer) {
    clearTimeout(room.clockTimer);
    room.clockTimer = null;
  }
  room.clockTimerToken = (room.clockTimerToken || 0) + 1;
}

function getPublicClocks(room) {
  const clocks = room.clocks || {
    [QUEENS_ARMY]: 0,
    [KINGS_ARMY]: 0,
  };

  return {
    [QUEENS_ARMY]: Math.max(0, Math.round(clocks[QUEENS_ARMY] || 0)),
    [KINGS_ARMY]: Math.max(0, Math.round(clocks[KINGS_ARMY] || 0)),
    runningSide: room.clockRunningSide || null,
    firstMoveMade: !!room.firstMoveMade,
  };
}

function syncRunningClock(room, now = Date.now()) {
  if (!room.clockRunningSide || !room.clockLastTickAt) return;

  const side = room.clockRunningSide;
  const elapsed = Math.max(0, now - room.clockLastTickAt);

  room.clocks[side] = Math.max(0, room.clocks[side] - elapsed);
  room.clockLastTickAt = now;
}

function endByTimeout(room, code, timedOutSide) {
  if (room.over) return;

  room.over = true;
  room.clockRunningSide = null;
  room.clockLastTickAt = null;

  if (room.clocks) room.clocks[timedOutSide] = 0;

  clearClockTimer(room);

  const status = getTimeoutStatus(room.state, timedOutSide);

  emitToRoom(room, 'game_state', {
    state: room.state,
    clocks: getPublicClocks(room),
    timeControl: room.timeControl,
  });

  emitToRoom(room, 'game_over', {
    winnerSide: status.winnerSide,
    outcome: status.outcome,
    reason: 'timeout',
    clocks: getPublicClocks(room),
  });
}

function scheduleClockTimeout(room, code, side) {
  clearClockTimer(room);

  if (room.over || room.clockRunningSide !== side) return;

  const remaining = Math.max(0, room.clocks[side] || 0);
  const token = room.clockTimerToken;

  room.clockTimer = setTimeout(() => {
    room.clockTimer = null;

    if (
      room.over ||
      room.clockRunningSide !== side ||
      room.clockTimerToken !== token
    ) {
      return;
    }

    const now = Date.now();
    syncRunningClock(room, now);

    if ((room.clocks[side] || 0) > 0) {
      scheduleClockTimeout(room, code, side);
      return;
    }

    endByTimeout(room, code, side);
  }, remaining + 5);
}

// Randomly assigns sides, resets state/clocks, emits game_start to each player.
function startGame(room, roomCode) {
  const sides =
    Math.random() < 0.5 ? [QUEENS_ARMY, KINGS_ARMY] : [KINGS_ARMY, QUEENS_ARMY];

  room.players.forEach((p, i) => {
    p.side = sides[i];
  });

  const timeControl = room.timeControl || sanitizeTimeControl(null);
  room.timeControl = timeControl;

  room.state = createInitialState();
  room.rematchVotes.clear();
  room.over = false;
  room.firstMoveMade = false;
  room.clockRunningSide = null;
  room.clockLastTickAt = null;

  clearClockTimer(room);

  const baseMs = timeControl.baseSeconds * 1000;
  room.clocks = {
    [QUEENS_ARMY]: baseMs,
    [KINGS_ARMY]: baseMs,
  };

  for (const p of room.players) {
    emitToSocket(p.socketId, 'game_start', {
      side: p.side,
      opponentSide: otherSide(p.side),
      state: room.state,
      roomCode,
      timeControl: room.timeControl,
      clocks: getPublicClocks(room),
    });
  }
}

function leaveCurrentRoom(socket) {
  const code = socket.data.roomCode;
  socket.data.roomCode = null;
  if (!code) return;

  const room = rooms.get(code);
  if (!room) return;

  room.players = room.players.filter((p) => p.socketId !== socket.id);
  room.rematchVotes.delete(socket.id);

  if (room.players.length === 0) {
    clearClockTimer(room);
    rooms.delete(code);
    return;
  }

  // Room is shorthanded: stop clocks and reset so remaining player waits.
  clearClockTimer(room);
  room.state = null;
  room.over = true;
  room.firstMoveMade = false;
  room.clockRunningSide = null;
  room.clockLastTickAt = null;
  room.rematchVotes.clear();

  for (const p of room.players) p.side = null;

  emitToRoom(room, 'opponent_left', { roomCode: code });
}

// ---------------------------------------------------------------------------
// Socket.IO
// ---------------------------------------------------------------------------
io.on('connection', (socket) => {
  socket.data.roomCode = null;

  socket.on('create_room', (...args) => {
    const payload =
      args.find((a) => a && typeof a === 'object') || {};
    const cb = args.find((a) => typeof a === 'function');

    // Leave any room this socket was already in.
    if (socket.data.roomCode) leaveCurrentRoom(socket);

    const roomCode = generateRoomCode();
    const timeControl = sanitizeTimeControl(payload.timeControl);
    const baseMs = timeControl.baseSeconds * 1000;

    rooms.set(roomCode, {
      players: [{ socketId: socket.id, side: null }],
      state: null,
      rematchVotes: new Set(),
      timeControl,
      clocks: {
        [QUEENS_ARMY]: baseMs,
        [KINGS_ARMY]: baseMs,
      },
      clockRunningSide: null,
      clockLastTickAt: null,
      clockTimer: null,
      clockTimerToken: 0,
      firstMoveMade: false,
      over: false,
    });

    socket.data.roomCode = roomCode;

    if (cb) cb({ roomCode, timeControl });
  });

  socket.on('join_room', (...args) => {
    const payload =
      args.find((a) => a && typeof a === 'object') || null;
    const cb = args.find((a) => typeof a === 'function');

    const respond = (res) => {
      if (cb) cb(res);
    };

    const rawCode = payload
      ? payload.roomCode
      : args.find((a) => typeof a === 'string');
    const code = normalizeCode(rawCode);
    if (!code) return respond({ error: 'Invalid room code' });

    const room = rooms.get(code);
    if (!room) return respond({ error: 'Room not found' });
    if (room.players.some((p) => p.socketId === socket.id)) {
      return respond({ error: 'Already in this room' });
    }
    if (room.players.length >= 2) return respond({ error: 'Room is full' });

    // Leave any other room first.
    if (socket.data.roomCode && socket.data.roomCode !== code) {
      leaveCurrentRoom(socket);
    }

    room.players.push({ socketId: socket.id, side: null });
    socket.data.roomCode = code;
    respond({ roomCode: code });

    if (room.players.length === 2) {
      startGame(room, code);
    }
  });

  socket.on('make_move', (...args) => {
    const payload =
      args.find((a) => a && typeof a === 'object') || {};
    const { from, to, promotionCode } = payload;

    const code = socket.data.roomCode;
    const room = code && rooms.get(code);
    if (!room || !room.state || room.over) return;

    const player = room.players.find((p) => p.socketId === socket.id);
    if (!player || !player.side) return;

    // Turn check.
    if (room.state.turn !== player.side) return;

    const now = Date.now();

    // If the mover's clock is running, consume elapsed time and check timeout.
    if (room.clockRunningSide === player.side) {
      syncRunningClock(room, now);
      if ((room.clocks[player.side] || 0) <= 0) {
        endByTimeout(room, code, player.side);
        return;
      }
    }

    const prevState = room.state;
    let nextState;

    try {
      nextState = applyMove(prevState, from, to, promotionCode);
    } catch (err) {
      console.error(`[room ${code}] rejected move ${from}->${to}: ${err.message}`);
      return;
    }

    room.state = nextState;
    room.firstMoveMade = true;

    // Stop mover's clock.
    room.clockRunningSide = null;
    room.clockLastTickAt = null;

    // Add increment to the mover.
    const incMs = (room.timeControl?.incrementSeconds || 0) * 1000;
    if (incMs > 0) {
      room.clocks[player.side] = (room.clocks[player.side] || 0) + incMs;
    }

    const status = getGameStatus(nextState);

    if (status.over) {
      room.over = true;
      clearClockTimer(room);

      emitToRoom(room, 'game_state', {
        state: nextState,
        clocks: getPublicClocks(room),
        timeControl: room.timeControl,
      });

      if (!prevState.enragedKingActive && nextState.enragedKingActive) {
        emitToRoom(room, 'modifier_triggered', {
          type: 'ENRAGED_KING',
          side: KINGS_ARMY,
        });
      }
      if (!prevState.heartbrokenQueenActive && nextState.heartbrokenQueenActive) {
        emitToRoom(room, 'modifier_triggered', {
          type: 'HEARTBROKEN_QUEEN',
          side: QUEENS_ARMY,
        });
      }

      emitToRoom(room, 'game_over', {
        winnerSide: status.winnerSide,
        outcome: status.outcome,
        reason: 'royals',
        clocks: getPublicClocks(room),
      });
      return;
    }

    // Start opponent's clock.
    const nextTurn = nextState.turn;
    room.clockRunningSide = nextTurn;
    room.clockLastTickAt = Date.now();

    emitToRoom(room, 'game_state', {
      state: nextState,
      clocks: getPublicClocks(room),
      timeControl: room.timeControl,
    });

    if (!prevState.enragedKingActive && nextState.enragedKingActive) {
      emitToRoom(room, 'modifier_triggered', {
        type: 'ENRAGED_KING',
        side: KINGS_ARMY,
      });
    }
    if (!prevState.heartbrokenQueenActive && nextState.heartbrokenQueenActive) {
      emitToRoom(room, 'modifier_triggered', {
        type: 'HEARTBROKEN_QUEEN',
        side: QUEENS_ARMY,
      });
    }

    scheduleClockTimeout(room, code, nextTurn);
  });

  socket.on('request_rematch', () => {
    const code = socket.data.roomCode;
    const room = code && rooms.get(code);
    if (!room) return;

    const player = room.players.find((p) => p.socketId === socket.id);
    if (!player) return;

    room.rematchVotes.add(socket.id);

    const bothReady =
      room.players.length === 2 &&
      room.players.every((p) => room.rematchVotes.has(p.socketId));

    if (bothReady) startGame(room, code);
  });

  socket.on('leave_room', () => {
    leaveCurrentRoom(socket);
  });

  socket.on('disconnect', () => {
    leaveCurrentRoom(socket);
  });
});

// ---------------------------------------------------------------------------
// Production: serve the built client with SPA fallback
// ---------------------------------------------------------------------------
if (IS_PROD) {
  const clientDist = path.resolve(__dirname, '..', 'client', 'dist');

  app.use(express.static(clientDist));

  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    if (req.path.startsWith('/socket.io')) return next();
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

httpServer.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});