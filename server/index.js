// server/index.js
// YURI vs YAOI Chess — Express + Socket.IO game server (ESM).
//
// Client -> Server:
//   create_room                       (ack: { roomCode } | { error })
//   join_room { roomCode }            (ack: { roomCode } | { error })
//   make_move { from, to, promotionCode? }
//   request_rematch
//   leave_room
// Server -> Client:
//   game_start          { side, opponentSide, state, roomCode }
//   game_state          { state }
//   modifier_triggered  { type: 'ENRAGED_KING' | 'HEARTBROKEN_QUEEN', side }
//   game_over           { winnerSide, outcome }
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
// In-memory rooms
// rooms: Map<code, { players: [{ socketId, side }], state, rematchVotes: Set<string> }>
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

// Randomly assigns sides, resets state, emits game_start to each player.
function startGame(room, roomCode) {
  const sides =
    Math.random() < 0.5 ? [QUEENS_ARMY, KINGS_ARMY] : [KINGS_ARMY, QUEENS_ARMY];

  room.players.forEach((p, i) => {
    p.side = sides[i];
  });
  room.state = createInitialState();
  room.rematchVotes.clear();

  for (const p of room.players) {
    emitToSocket(p.socketId, 'game_start', {
      side: p.side,
      opponentSide: otherSide(p.side),
      state: room.state,
      roomCode,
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
    rooms.delete(code);
    return;
  }

  // Room is shorthanded: reset it so the remaining player waits for a new opponent.
  room.state = null;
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
    const cb = args.find((a) => typeof a === 'function');

    // Leave any room this socket was already in.
    if (socket.data.roomCode) leaveCurrentRoom(socket);

    const roomCode = generateRoomCode();
    rooms.set(roomCode, {
      players: [{ socketId: socket.id, side: null }],
      state: null,
      rematchVotes: new Set(),
    });
    socket.data.roomCode = roomCode;

    if (cb) cb({ roomCode });
  });

  socket.on('join_room', (...args) => {
    const payload = args.find((a) => a && typeof a === 'object') || null;
    const cb = args.find((a) => typeof a === 'function');
    const respond = (res) => {
      if (cb) cb(res);
    };

    const rawCode = payload ? payload.roomCode : args.find((a) => typeof a === 'string');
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
    const payload = args.find((a) => a && typeof a === 'object') || {};
    const { from, to, promotionCode } = payload;

    const code = socket.data.roomCode;
    const room = code && rooms.get(code);
    if (!room || !room.state) return;

    const player = room.players.find((p) => p.socketId === socket.id);
    if (!player || !player.side) return;

    // Turn check.
    if (room.state.turn !== player.side) return;

    const prevState = room.state;
    let nextState;
    try {
      nextState = applyMove(prevState, from, to, promotionCode);
    } catch (err) {
      console.error(`[room ${code}] rejected move ${from}->${to}: ${err.message}`);
      return;
    }

    room.state = nextState;
    emitToRoom(room, 'game_state', { state: nextState });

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

    const status = getGameStatus(nextState);
    if (status.over) {
      emitToRoom(room, 'game_over', {
        winnerSide: status.winnerSide,
        outcome: status.outcome,
      });
    }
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

  // Any GET that is not /socket.io and was not served by express.static
  // falls back to index.html. Socket.IO's own routes are never swallowed.
  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    if (req.path.startsWith('/socket.io')) return next();
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

httpServer.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});