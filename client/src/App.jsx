// client/src/App.jsx — REPLACE ENTIRE FILE
import { useEffect, useRef, useState } from 'react';
import { socket } from './socket';
import GameScreen from './screens/GameScreen';
import * as Engine from '@engine';

const getLegalMoves =
  Engine.getLegalMoves ||
  Engine.default?.getLegalMoves ||
  Engine.default;

const getGameStatus =
  Engine.getGameStatus ||
  Engine.default?.getGameStatus;

const BOARD_FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const BOARD_RANKS = ['1', '2', '3', '4', '5', '6', '7', '8'];

const OWN_CODES = {
  queens: ['QW', 'QB', 'WP', 'WN'],
  kings: ['KW', 'KB', 'BP', 'BR'],
};

const PIECE_NAMES = {
  WP: 'White Pawn',
  BP: 'Black Pawn',
  WN: 'White Knight',
  BR: 'Black Rook',
  QW: 'White Queen',
  QB: 'Black Queen',
  KW: 'White King',
  KB: 'Black King',
};

function tc(label, baseSeconds, incrementSeconds) {
  return { label, baseSeconds, incrementSeconds };
}

const TIME_CONTROL_GROUPS = [
  {
    name: 'Bullet',
    options: [tc('1+0', 60, 0), tc('1+1', 60, 1), tc('2+1', 120, 1)],
  },
  {
    name: 'Blitz',
    options: [tc('3+0', 180, 0), tc('3+2', 180, 2), tc('5+0', 300, 0)],
  },
  {
    name: 'Rapid',
    options: [tc('10+0', 600, 0), tc('10+1', 600, 1), tc('15+10', 900, 10)],
  },
];

const MORE_TIME_CONTROL_GROUPS = [
  {
    name: 'Bullet',
    options: [tc('1+2', 60, 2), tc('2+0', 120, 0)],
  },
  {
    name: 'Blitz',
    options: [tc('3+1', 180, 1), tc('5+3', 300, 3)],
  },
  {
    name: 'Rapid',
    options: [tc('10+5', 600, 5), tc('15+0', 900, 0), tc('20+0', 1200, 0)],
  },
  {
    name: 'Classical',
    options: [tc('30+0', 1800, 0), tc('30+20', 1800, 20), tc('60+0', 3600, 0)],
  },
];

const DEFAULT_TIME_CONTROL = tc('10+1', 600, 1);

function isSameTimeControl(a, b) {
  return (
    !!a &&
    !!b &&
    a.label === b.label &&
    a.baseSeconds === b.baseSeconds &&
    a.incrementSeconds === b.incrementSeconds
  );
}

function unwrapValue(v) {
  if (v && typeof v === 'object') {
    for (const key of ['side', 'color', 'army', 'team', 'name', 'code', 'id', 'value']) {
      const c = v[key];
      if (c !== undefined && c !== null) return c;
    }
  }
  return v;
}

function normalizeSide(value) {
  const v = unwrapValue(value);
  if (v == null) return null;
  if (typeof v === 'number') {
    if (v === 0) return 'queens';
    if (v === 1) return 'kings';
    return null;
  }
  const s = String(v).toLowerCase().replace(/[^a-z0-9]/g, '');
  if (
    s === 'queens' || s === 'queensarmy' || s === 'white' ||
    s === 'w' || s === 'qw' || s === 'wp' || s === 'wn' || s === '0'
  ) return 'queens';
  if (
    s === 'kings' || s === 'kingsarmy' || s === 'black' ||
    s === 'b' || s === 'kb' || s === 'bp' || s === 'br' || s === '1'
  ) return 'kings';
  return null;
}

function normalizeTurn(turn) {
  const v = unwrapValue(turn);
  if (v == null) return undefined;
  if (typeof v === 'number') {
    if (v === 0) return 'white';
    if (v === 1) return 'black';
    return undefined;
  }
  const s = String(v).toLowerCase().replace(/[^a-z0-9]/g, '');
  if (
    s === 'white' || s === 'queens' || s === 'queensarmy' ||
    s === 'w' || s === 'qw' || s === 'wp' || s === 'wn' || s === '0'
  ) return 'white';
  if (
    s === 'black' || s === 'kings' || s === 'kingsarmy' ||
    s === 'b' || s === 'kb' || s === 'bp' || s === 'br' || s === '1'
  ) return 'black';
  return undefined;
}

function normalizeOutcome(raw) {
  if (!raw) return null;
  const s = String(raw).toUpperCase().replace(/[^A-Z]/g, '');
  if (s === 'FULLVICTORY') return 'FULL_VICTORY';
  if (s === 'HALFVICTORY') return 'HALF_VICTORY';
  return String(raw).toUpperCase();
}

function turnToSide(turn) {
  const t = normalizeTurn(turn);
  if (t === 'white') return 'queens';
  if (t === 'black') return 'kings';
  return null;
}

function getPieceCode(cell) {
  if (!cell) return '';
  if (typeof cell === 'string') return cell.toUpperCase();
  return String(cell.code || cell.piece || cell.type || '').toUpperCase();
}

function pieceAt(board, id) {
  if (!board) return null;

  if (Array.isArray(board)) {
    const c = BOARD_FILES.indexOf(id[0]);
    const r = BOARD_RANKS.indexOf(id[1]);
    const row = board[r];
    return row ? row[c] ?? null : null;
  }

  return board[id] ?? null;
}

function isOwnPiece(code, side) {
  return (OWN_CODES[side] || []).includes(code);
}

function findSquareByCodes(board, codes) {
  if (!board) return null;

  if (Array.isArray(board)) {
    for (let r = 0; r < 8; r += 1) {
      for (let c = 0; c < 8; c += 1) {
        const id = BOARD_FILES[c] + BOARD_RANKS[r];
        const code = getPieceCode(pieceAt(board, id));
        if (codes.includes(code)) return id;
      }
    }
    return null;
  }

  if (typeof board === 'object') {
    for (const id of Object.keys(board)) {
      const code = getPieceCode(board[id]);
      if (codes.includes(code)) return id;
    }
  }

  return null;
}

function extractLastMove(next) {
  const lm = next?.lastMove || next?.move;
  if (lm && lm.from && lm.to) return { from: lm.from, to: lm.to };
  if (next?.from && next?.to) return { from: next.from, to: next.to };
  return null;
}

function sideOfPieceCode(code) {
  if (!code) return null;
  if (code === 'WP' || code === 'WN' || code === 'QW' || code === 'QB') return 'queens';
  if (code === 'BP' || code === 'BR' || code === 'KW' || code === 'KB') return 'kings';
  return null;
}

function lastMoveKey(lm) {
  if (!lm || !lm.from || !lm.to) return '';
  return `${lm.from}-${lm.to}`;
}

function boardEntryCode(board, sq) {
  return getPieceCode(pieceAt(board, sq)) || null;
}

// Derive the move that just happened by diffing two boards. Robust against
// whatever format `state.lastMove` uses (square strings, { r, c }, or absent).
// Returns null if the boards are identical or the diff is ambiguous.
function diffMoveFromBoards(prevBoard, nextBoard) {
  if (!prevBoard || !nextBoard) return null;
  const emptied = [];
  const occupied = [];
  for (const f of BOARD_FILES) {
    for (const r of BOARD_RANKS) {
      const sq = f + r;
      const p = boardEntryCode(prevBoard, sq);
      const n = boardEntryCode(nextBoard, sq);
      if (p === n) continue;
      if (p && !n) emptied.push(sq);
      else if (!p && n) occupied.push({ sq });
      else if (p && n && p !== n) occupied.push({ sq });
    }
  }
  if (emptied.length !== 1 || occupied.length !== 1) return null;
  return { from: emptied[0], to: occupied[0].sq };
}

function normalizeState(st) {
  if (!st || typeof st !== 'object') return st;
  const out = { ...st };
  if (out.turn !== undefined) {
    const t = normalizeTurn(out.turn);
    out.turn = t ?? out.turn;
  }
  out.board = out.board ?? out.position ?? out.squares ?? out.pieces ?? null;
  return out;
}

function toObjectBoard(board) {
  if (!board) return null;

  if (Array.isArray(board)) {
    const out = {};
    for (let r = 0; r < 8; r += 1) {
      for (let c = 0; c < 8; c += 1) {
        const id = BOARD_FILES[c] + BOARD_RANKS[r];
        const row = board[r];
        const cell = row ? row[c] : null;
        out[id] = getPieceCode(cell) || null;
      }
    }
    return out;
  }

  if (typeof board === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(board)) {
      out[String(k).toLowerCase()] = getPieceCode(v) || null;
    }
    return out;
  }

  return null;
}

function toArrayBoard(board) {
  if (!board) return null;

  if (Array.isArray(board)) {
    return board.map((row) =>
      Array.isArray(row) ? row.map((c) => getPieceCode(c) || null) : []
    );
  }

  if (typeof board === 'object') {
    const arr = Array.from({ length: 8 }, () => Array(8).fill(null));
    for (const [k, v] of Object.entries(board)) {
      const id = String(k).toLowerCase();
      const c = BOARD_FILES.indexOf(id[0]);
      const r = BOARD_RANKS.indexOf(id[1]);
      if (r >= 0 && c >= 0) arr[r][c] = getPieceCode(v) || null;
    }
    return arr;
  }

  return null;
}

function indexToSquare(r, c) {
  if (
    typeof r === 'number' &&
    typeof c === 'number' &&
    r >= 0 &&
    r < 8 &&
    c >= 0 &&
    c < 8
  ) {
    return BOARD_FILES[c] + BOARD_RANKS[r];
  }
  return null;
}

function valueToSquare(val) {
  if (!val) return null;

  if (typeof val === 'string') {
    const s = val.trim().toLowerCase();
    if (/^[a-h][1-8]$/.test(s)) return s;
    const tail = s.slice(-2);
    if (/^[a-h][1-8]$/.test(tail)) return tail;
    return null;
  }

  if (Array.isArray(val) && val.length === 2) {
    const [a, b] = val;
    if (typeof a === 'number' && typeof b === 'number') return indexToSquare(a, b);
    if (typeof a === 'string' && typeof b === 'string') {
      const f = BOARD_FILES.indexOf(a.toLowerCase());
      const r = BOARD_RANKS.indexOf(b);
      if (f >= 0 && r >= 0) return BOARD_FILES[f] + BOARD_RANKS[r];
    }
    return null;
  }

  if (typeof val === 'object') {
    const rRaw =
      val.rank ?? val.row ?? val.r ?? val.y ??
      (typeof val[0] === 'number' ? val[0] : undefined);
    const cRaw =
      val.file ?? val.col ?? val.c ?? val.x ??
      (typeof val[1] === 'number' ? val[1] : undefined);

    if (typeof rRaw === 'number' && typeof cRaw === 'number') {
      return indexToSquare(rRaw, cRaw);
    }

    if (typeof rRaw === 'string' && typeof cRaw === 'string') {
      const f = BOARD_FILES.indexOf(rRaw.toLowerCase());
      const r = BOARD_RANKS.indexOf(cRaw);
      if (f >= 0 && r >= 0) return BOARD_FILES[f] + BOARD_RANKS[r];
    }
  }

  return null;
}

function normalizeLegalMoves(raw) {
  if (!raw) return [];
  let list = raw;
  if (!Array.isArray(list) && typeof list === 'object') {
    list = list.moves || list.legalMoves || list.legal || list.targets;
  }
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const m of list) {
    let sq = null;
    if (typeof m === 'string') sq = valueToSquare(m);
    else if (Array.isArray(m)) sq = valueToSquare(m);
    else if (m && typeof m === 'object') {
      sq =
        valueToSquare(m.to) ||
        valueToSquare(m.square) ||
        valueToSquare(m.id) ||
        valueToSquare(m.target) ||
        valueToSquare(m.dest) ||
        valueToSquare(m.pos) ||
        valueToSquare(m.position) ||
        valueToSquare(m.sq) ||
        valueToSquare(m.cell) ||
        valueToSquare(m.coord) ||
        valueToSquare(m.coordinates) ||
        valueToSquare(m.move) ||
        valueToSquare(m);
    }
    if (sq && !out.includes(sq)) out.push(sq);
  }
  return out;
}

function getTurnVariants(turn, side) {
  const t = normalizeTurn(turn) || 'white';
  const sideName = side || turnToSide(t) || 'queens';
  const variants = new Set();
  variants.add(t);
  variants.add(t === 'white' ? 'w' : 'b');
  variants.add(sideName);
  return Array.from(variants).filter(Boolean);
}

function robustGetLegalMoves(state, square, side) {
  if (!state) return { moves: [], used: null };
  if (typeof getLegalMoves !== 'function') return { moves: [], used: null };

  const boards = [];
  if (state.board) {
    boards.push({ label: 'original', board: state.board });
    if (Array.isArray(state.board)) {
      const obj = toObjectBoard(state.board);
      if (obj) boards.push({ label: 'object', board: obj });
    } else if (typeof state.board === 'object') {
      const arr = toArrayBoard(state.board);
      if (arr) boards.push({ label: 'array', board: arr });
    }
  }
  if (!boards.length) boards.push({ label: 'null', board: state.board });

  const turns = getTurnVariants(state.turn, side);

  for (const { label: boardLabel, board } of boards) {
    for (const turn of turns) {
      const candidate = { ...state, board, turn };
      try {
        const raw = getLegalMoves(candidate, square);
        const moves = normalizeLegalMoves(raw);
        if (moves.length > 0) return { moves, used: { board: boardLabel, turn } };
      } catch (err) {
        console.warn(`[engine] getLegalMoves threw for board=${boardLabel}, turn=${turn}:`, err);
      }
    }
  }
  return { moves: [], used: null };
}

// ---------------------------------------------------------------------------
// Pseudo-legal move generator for premoves.
// Returns every square the piece at `square` could move to according to its
// movement rules, ignoring blockers and capture requirements. Own-piece
// squares are INCLUDED on purpose: a common premove pattern is "my piece
// here gets captured, then I recapture onto that square" — so the plan needs
// to be expressible even while the square still holds my own piece. The
// actual validity is only checked later when the premove is auto-executed
// against the real incoming state.
// ---------------------------------------------------------------------------
const ORTHO_DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DIAG_DIRS = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const ALL_8_DIRS = [...ORTHO_DIRS, ...DIAG_DIRS];
const KNIGHT_OFFSETS = [
  [1, 2], [2, 1], [-1, 2], [-2, 1],
  [1, -2], [2, -1], [-1, -2], [-2, -1],
];

function getPseudoLegalMoves(state, square) {
  if (!state || !state.board || !square) return [];

  const pieceRaw = pieceAt(state.board, square);
  const code = getPieceCode(pieceRaw);
  if (!code) return [];

  const c = BOARD_FILES.indexOf(square[0]);
  const r = BOARD_RANKS.indexOf(square[1]);
  if (c < 0 || r < 0) return [];

  const moves = [];
  const add = (cc, rr) => {
    if (cc >= 0 && cc < 8 && rr >= 0 && rr < 8) {
      const id = BOARD_FILES[cc] + BOARD_RANKS[rr];
      if (id !== square && !moves.includes(id)) moves.push(id);
    }
  };

  const addRays = (dirs, maxRange) => {
    const range = maxRange == null ? 7 : maxRange;
    for (const [dc, dr] of dirs) {
      for (let step = 1; step <= range; step += 1) {
        const cc = c + dc * step;
        const rr = r + dr * step;
        if (cc < 0 || cc >= 8 || rr < 0 || rr >= 8) break;
        add(cc, rr);
      }
    }
  };

  const enraged = !!state.enragedKingActive;
  const heartbroken = !!state.heartbrokenQueenActive;

  switch (code) {
    case 'WP': {
      add(c, r + 1);
      if (r === 1) add(c, r + 2);
      add(c - 1, r + 1);
      add(c + 1, r + 1);
      break;
    }
    case 'BP': {
      add(c, r - 1);
      if (r === 6) add(c, r - 2);
      add(c - 1, r - 1);
      add(c + 1, r - 1);
      break;
    }
    case 'WN': {
      for (const [dc, dr] of KNIGHT_OFFSETS) add(c + dc, r + dr);
      break;
    }
    case 'BR': {
      addRays(ORTHO_DIRS);
      break;
    }
    case 'QW':
    case 'QB': {
      addRays(ALL_8_DIRS, heartbroken ? 3 : 7);
      break;
    }
    case 'KW':
    case 'KB': {
      if (enraged) addRays(ALL_8_DIRS);
      else for (const [dc, dr] of ALL_8_DIRS) add(c + dc, r + dr);
      break;
    }
    default:
      break;
  }

  return moves;
}

// Lenient premove application for the planning board. Moves the piece from
// `from` to `to` without validating legality, so chained premoves that rely
// on future positions (e.g. pawn push then diagonal capture into an empty
// square, or a planned recapture onto a square that still holds one of our
// own pieces) render correctly and remain chainable. The real move is still
// validated by the server and by the auto-execute check.
function applyPremoveLenient(state, from, to, promotionCode) {
  if (!state || !state.board) return state;

  const piece = pieceAt(state.board, from);
  const code = getPieceCode(piece);
  if (!code) return state;

  let newCode = code;
  const toRank = to[1];
  if (code === 'WP' && toRank === '8') newCode = promotionCode || 'WN';
  else if (code === 'BP' && toRank === '1') newCode = promotionCode || 'BR';

  let newBoard;
  if (Array.isArray(state.board)) {
    newBoard = state.board.map((row) => (Array.isArray(row) ? [...row] : row));
    const fromC = BOARD_FILES.indexOf(from[0]);
    const fromR = BOARD_RANKS.indexOf(from[1]);
    const toC = BOARD_FILES.indexOf(to[0]);
    const toR = BOARD_RANKS.indexOf(to[1]);
    if (fromR >= 0 && fromC >= 0 && newBoard[fromR]) newBoard[fromR][fromC] = null;
    if (toR >= 0 && toC >= 0 && newBoard[toR]) newBoard[toR][toC] = newCode;
  } else {
    newBoard = { ...state.board };
    newBoard[from] = null;
    newBoard[to] = newCode;
  }

  return { ...state, board: newBoard };
}

// Build a "planning" state by leniently applying queued premoves on top of
// the real state. Never throws — the chain breaks only when a premove's
// `from` square is empty (e.g. a piece was already moved by an earlier
// premove). Used for chaining premove selection and for rendering.
function buildPlanning(state, premoves) {
  if (!state || !state.board) {
    return { planningState: state, validPremoves: [] };
  }
  let st = state;
  const valid = [];
  for (const pm of premoves || []) {
    if (!pm || !pm.from || !pm.to) break;
    const piece = pieceAt(st.board, pm.from);
    if (!piece) break;
    st = applyPremoveLenient(st, pm.from, pm.to, pm.promotionCode);
    valid.push(pm);
  }
  return { planningState: st, validPremoves: valid };
}

function extractSide(payload) {
  if (!payload || typeof payload !== 'object') return null;

  const candidates = [
    payload.side, payload.yourSide, payload.playerSide, payload.mySide,
    payload.army, payload.color, payload.team,
    payload.player?.side, payload.player?.army,
    payload.you?.side,
    payload.state?.side, payload.state?.yourSide, payload.state?.playerSide,
    payload.state?.mySide, payload.state?.army, payload.state?.color,
    payload.game?.side, payload.meta?.side, payload.data?.side,
  ];

  for (const c of candidates) {
    const s = normalizeSide(c);
    if (s) return s;
  }

  const oppCandidates = [
    payload.opponentSide, payload.oppSide,
    payload.opponent?.side,
    payload.state?.opponentSide, payload.state?.oppSide,
  ];

  for (const c of oppCandidates) {
    const s = normalizeSide(c);
    if (s) return s === 'queens' ? 'kings' : 'queens';
  }

  return null;
}

function formatCode(raw) {
  return String(raw || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 4);
}

const ROOM_FROM_URL = new URLSearchParams(window.location.search).get('room');
const INITIAL_CODE = ROOM_FROM_URL ? formatCode(ROOM_FROM_URL) : '';

function GitHubIcon({ className = '' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.84 1.236 1.84 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.4 3-.405 1.02.005 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

export default function App() {
  const [phase, setPhase] = useState('lobby');
  const [roomCode, setRoomCode] = useState(null);
  const [side, setSide] = useState(null);
  const [joinCode, setJoinCode] = useState(INITIAL_CODE);
  const [toasts, setToasts] = useState([]);
  const [busy, setBusy] = useState(false);

  const [selectedTimeControl, setSelectedTimeControl] = useState(DEFAULT_TIME_CONTROL);
  const [activeTimeControl, setActiveTimeControl] = useState(null);
  const [clocks, setClocks] = useState(null);
  const [showMoreTimeControls, setShowMoreTimeControls] = useState(false);

  const [gameState, setGameState] = useState(null);
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [legalMoves, setLegalMoves] = useState([]);
  const [lastMove, setLastMove] = useState(null);
  const [statusLine, setStatusLine] = useState('');
  const [gameOver, setGameOver] = useState(null);
  const [rematchWaiting, setRematchWaiting] = useState(false);
  const [modifierToast, setModifierToast] = useState(null);
  const [moveHistory, setMoveHistory] = useState([]);

  // Premoves
  const [premoves, setPremoves] = useState([]);
  const [premoveSelected, setPremoveSelected] = useState(null);
  const [premoveLegalMoves, setPremoveLegalMoves] = useState([]);

  const toastId = useRef(0);
  const autoJoined = useRef(false);
  const busyTimer = useRef(null);
  const sideRef = useRef(null);
  const premovesRef = useRef([]);
  const gameStateRef = useRef(null);
  const gameOverRef = useRef(null);

  const pushToast = (msg) => {
    const id = ++toastId.current;
    setToasts((t) => [...t, { id, msg }]);
    window.setTimeout(() => {
      setToasts((t) => t.filter((x) => x.id !== id));
    }, 3500);
  };

  const updatePremoves = (next) => {
    const val = typeof next === 'function' ? next(premovesRef.current) : next;
    premovesRef.current = val;
    setPremoves(val);
  };

  const clearPremoveSelection = () => {
    setPremoveSelected(null);
    setPremoveLegalMoves([]);
  };

  const applySide = (raw, source) => {
    const s = normalizeSide(raw);
    if (!s) return null;
    if (sideRef.current !== s) {
      console.log(`[side] → ${s} (from ${source})`);
      sideRef.current = s;
      setSide(s);
    }
    return s;
  };

  const clearBusyTimer = () => {
    if (busyTimer.current) {
      window.clearTimeout(busyTimer.current);
      busyTimer.current = null;
    }
  };

  const startBusy = () => {
    setBusy(true);
    clearBusyTimer();
    busyTimer.current = window.setTimeout(() => {
      setBusy(false);
      pushToast('No response from server — is it running on port 3001?');
    }, 8000);
  };

  const stopBusy = () => {
    clearBusyTimer();
    setBusy(false);
  };

  useEffect(() => {
    const handleGameStart = (payload) => {
      const code = payload?.roomCode;
      if (code) setRoomCode(String(code).toUpperCase());

      const payloadSide = extractSide(payload);
      const cachedSide = sideRef.current;
      const finalSide = payloadSide || cachedSide || 'queens';

      if (!payloadSide && !cachedSide) {
        console.error(
          '[game_start] could not extract side. payload.side =',
          payload?.side,
          '| payload keys =',
          payload ? Object.keys(payload) : '(none)'
        );
      }

      applySide(finalSide, 'game_start');

      const rawState = payload?.state || payload?.gameState || {};
      const st = normalizeState(rawState);
      const initialTurn = normalizeTurn(st?.turn) || 'white';

      console.log(
        '[game_start] rawSide =', payload?.side,
        '| rawTurn =', st?.turn,
        '| normalizedSide =', finalSide,
        '| normalizedTurn =', initialTurn
      );

      const newGameState = { ...st, board: st?.board ?? null, turn: initialTurn };
      gameStateRef.current = newGameState;
      gameOverRef.current = null;
      setGameState(newGameState);
      setActiveTimeControl(payload?.timeControl || null);
      setClocks(payload?.clocks || null);
      setSelectedSquare(null);
      setLegalMoves([]);
      setLastMove(extractLastMove(st));
      setStatusLine('');
      setGameOver(null);
      setRematchWaiting(false);
      setModifierToast(null);
      updatePremoves([]);
      clearPremoveSelection();
      setMoveHistory([]);
      setPhase('playing');
      stopBusy();
    };

    const handleGameState = (payload) => {
      const rawState = payload?.state || payload?.gameState || payload;
      const next = normalizeState(rawState);
      if (!next || typeof next !== 'object') return;

      if (payload?.clocks) setClocks(payload.clocks);
      if (payload?.timeControl) setActiveTimeControl(payload.timeControl);

      const prev = gameStateRef.current || {};
      const merged = { ...prev, ...next };
      if (merged.turn === undefined) merged.turn = prev.turn || 'white';
      gameStateRef.current = merged;
      setGameState(merged);

      setSelectedSquare(null);
      setLegalMoves([]);
      clearPremoveSelection();
      setLastMove(extractLastMove(next));
      setStatusLine('');

      // Record move history by diffing prev.board vs next.board. This does
      // not depend on how the engine formats `lastMove`, so it works whether
      // lastMove uses square strings, { r, c } objects, or is absent.
      try {
        const diff = diffMoveFromBoards(prev.board, next.board);
        if (diff) {
          const pieceCode = boardEntryCode(prev.board, diff.from);
          const capturedCode = boardEntryCode(prev.board, diff.to) || null;
          let promotionCode = null;
          if (pieceCode === 'WP' && diff.to[1] === '8') promotionCode = 'WN';
          else if (pieceCode === 'BP' && diff.to[1] === '1') promotionCode = 'BR';
          const entry = {
            from: diff.from,
            to: diff.to,
            pieceCode,
            capturedCode,
            promotionCode,
            side: sideOfPieceCode(pieceCode),
          };
          setMoveHistory((h) => [...h, entry]);
        }
      } catch (err) {
        console.warn('[move-history] failed to record move:', err);
      }

      // Auto-execute queued premoves when it becomes our turn.
      try {
        const turnSide = turnToSide(merged.turn);
        const statusOver =
          typeof getGameStatus === 'function' && merged.capturedRoyals
            ? !!getGameStatus(merged)?.over
            : false;

        if (
          turnSide === sideRef.current &&
          premovesRef.current.length > 0 &&
          !gameOverRef.current &&
          !statusOver
        ) {
          const pm = premovesRef.current[0];
          const { moves } = robustGetLegalMoves(merged, pm.from, sideRef.current);
          if (moves.includes(pm.to)) {
            const movePayload = { from: pm.from, to: pm.to };
            if (pm.promotionCode) movePayload.promotionCode = pm.promotionCode;
            socket.emit('make_move', movePayload);
            updatePremoves((q) => q.slice(1));
          } else {
            updatePremoves([]);
          }
          clearPremoveSelection();
        }
      } catch (err) {
        console.warn('[premove] auto-execute failed:', err);
      }
    };

    const handleGameOver = (payload) => {
      const rawWinner =
        payload?.winnerSide ??
        payload?.winningSide ??
        payload?.winner ??
        payload?.side ??
        payload?.state?.winnerSide;

      const winnerSide = normalizeSide(rawWinner);
      const rawOutcome = payload?.outcome ?? payload?.result;
      const outcome = normalizeOutcome(rawOutcome);

      if (payload?.clocks) setClocks(payload.clocks);

      console.log(
        '[game_over] payload =', payload,
        '| rawWinner =', rawWinner,
        '| parsed winnerSide =', winnerSide,
        '| parsed outcome =', outcome,
        '| mySide =', sideRef.current
      );

      const go = {
        winnerSide: winnerSide || rawWinner,
        outcome: outcome || rawOutcome,
        reason: payload?.reason || null,
      };
      gameOverRef.current = go;
      setGameOver(go);

      setSelectedSquare(null);
      setLegalMoves([]);
      updatePremoves([]);
      clearPremoveSelection();
    };

    const handleModifierTriggered = (payload) => {
      const type = payload?.type;
      if (type !== 'ENRAGED_KING' && type !== 'HEARTBROKEN_QUEEN') return;

      const id = ++toastId.current;
      setModifierToast({ type, side: payload?.side, id });
      window.setTimeout(() => {
        setModifierToast((curr) => (curr && curr.id === id ? null : curr));
      }, 3000);
    };

    const handleError = (payload) => {
      const msg = typeof payload === 'string'
        ? payload
        : payload?.message || payload?.error || 'Something went wrong';
      pushToast(msg);
      stopBusy();
    };

    socket.on('connect_error', handleError);
    socket.on('game_start', handleGameStart);
    socket.on('game_state', handleGameState);
    socket.on('state_update', handleGameState);
    socket.on('game_over', handleGameOver);
    socket.on('modifier_triggered', handleModifierTriggered);
    socket.on('error', handleError);

    return () => {
      socket.off('connect_error', handleError);
      socket.off('game_start', handleGameStart);
      socket.off('game_state', handleGameState);
      socket.off('state_update', handleGameState);
      socket.off('game_over', handleGameOver);
      socket.off('modifier_triggered', handleModifierTriggered);
      socket.off('error', handleError);
    };
  }, []);

  const createRoom = () => {
    if (busy) return;
    startBusy();

    const payload = {
      timeControl: {
        label: selectedTimeControl.label,
        baseSeconds: selectedTimeControl.baseSeconds,
        incrementSeconds: selectedTimeControl.incrementSeconds,
      },
    };

    const emit = () => {
      socket.emit('create_room', payload, (res) => {
        stopBusy();
        if (!res || res.error) {
          pushToast(res?.error || 'Could not create room');
          return;
        }
        setRoomCode(String(res.roomCode).toUpperCase());
        const ackSide = extractSide(res);
        if (ackSide) applySide(ackSide, 'create_room ack');
      });
    };

    if (socket.connected) emit();
    else socket.once('connect', emit);
  };

  const joinRoom = (rawCode) => {
    if (busy) return;

    const code = formatCode(rawCode);
    if (code.length !== 4) {
      pushToast('Enter a 4-character room code');
      return;
    }

    startBusy();

    const emit = () => {
      socket.emit('join_room', { roomCode: code }, (res) => {
        stopBusy();
        if (!res || res.error) {
          pushToast(res?.error || 'Could not join room');
          return;
        }
        setRoomCode(String(res.roomCode).toUpperCase());
        const ackSide = extractSide(res);
        if (ackSide) applySide(ackSide, 'join_room ack');
      });
    };

    if (socket.connected) emit();
    else socket.once('connect', emit);
  };

  useEffect(() => {
    if (!INITIAL_CODE || INITIAL_CODE.length !== 4 || autoJoined.current) return;
    autoJoined.current = true;
    joinRoom(INITIAL_CODE);
  }, []);

  const handleJoinSubmit = (e) => {
    e.preventDefault();
    joinRoom(joinCode);
  };

  const handleCopy = async () => {
    if (!roomCode) return;
    const link = `${window.location.origin}/?room=${roomCode}`;
    try {
      await navigator.clipboard.writeText(link);
      pushToast('Invite link copied');
    } catch {
      pushToast('Could not copy — copy the code manually');
    }
  };

  const resetToLobby = () => {
    setPhase('lobby');
    setRoomCode(null);
    setSide(null);
    sideRef.current = null;
    setGameState(null);
    gameStateRef.current = null;
    gameOverRef.current = null;
    setActiveTimeControl(null);
    setClocks(null);
    setSelectedSquare(null);
    setLegalMoves([]);
    setLastMove(null);
    setStatusLine('');
    setGameOver(null);
    setRematchWaiting(false);
    setModifierToast(null);
    setBusy(false);
    updatePremoves([]);
    clearPremoveSelection();
    setMoveHistory([]);
    clearBusyTimer();
  };

  const handleRematch = () => {
    if (rematchWaiting) return;
    socket.emit('request_rematch');
    setRematchWaiting(true);
  };

  const handleReturnHome = () => {
    socket.emit('leave_room');
    resetToLobby();
  };

  const handlePremoveCancel = () => {
    updatePremoves([]);
    clearPremoveSelection();
    setStatusLine('');
  };

  const handleSquareClick = (square) => {
    if (!gameState || !side || gameOver) return;
    if (!gameState.board) return;

    const turnSide = turnToSide(gameState.turn);
    if (!turnSide) return;

    const isMyTurn = turnSide === side;

    if (isMyTurn) {
      const piece = pieceAt(gameState.board, square);
      const code = getPieceCode(piece);

      if (selectedSquare && legalMoves.includes(square)) {
        const movingCode = getPieceCode(pieceAt(gameState.board, selectedSquare));

        let promotionCode;
        if (movingCode === 'WP' && square[1] === '8') promotionCode = 'WN';
        else if (movingCode === 'BP' && square[1] === '1') promotionCode = 'BR';

        const payload = { from: selectedSquare, to: square };
        if (promotionCode) payload.promotionCode = promotionCode;

        socket.emit('make_move', payload);
        setSelectedSquare(null);
        setLegalMoves([]);
        setStatusLine('');
        return;
      }

      if (piece && isOwnPiece(code, side)) {
        const { moves } = robustGetLegalMoves(gameState, square, side);
        setSelectedSquare(square);
        setLegalMoves(moves);
        setStatusLine(
          moves.length > 0
            ? `${PIECE_NAMES[code] || code} at ${square} selected. Choose a highlighted square.`
            : `${PIECE_NAMES[code] || code} at ${square} has no legal moves.`
        );
        return;
      }

      setSelectedSquare(null);
      setLegalMoves([]);
      setStatusLine('');
      return;
    }

    // Premove mode — opponent's turn. Uses PSEUDO-LEGAL moves: any square the
    // piece could reach by its movement pattern, ignoring blockers and
    // capture requirements, INCLUDING squares that currently hold our own
    // pieces (so you can plan a recapture onto a square where your piece is
    // expected to be captured). The auto-execute validates against the real
    // state later and clears the entire queue if the move is illegal.
    const { planningState } = buildPlanning(gameState, premoves);
    const board = planningState?.board || gameState.board;
    const piece = pieceAt(board, square);
    const code = getPieceCode(piece);

    if (premoveSelected && premoveLegalMoves.includes(square)) {
      const movingCode = getPieceCode(pieceAt(board, premoveSelected));

      let promotionCode;
      if (movingCode === 'WP' && square[1] === '8') promotionCode = 'WN';
      else if (movingCode === 'BP' && square[1] === '1') promotionCode = 'BR';

      const pm = { from: premoveSelected, to: square };
      if (promotionCode) pm.promotionCode = promotionCode;

      updatePremoves((q) => [...q, pm]);
      clearPremoveSelection();
      setStatusLine('');
      return;
    }

    if (piece && isOwnPiece(code, side)) {
      // Pseudo-legal targets, including own-piece squares.
      const moves = getPseudoLegalMoves(planningState, square);

      setPremoveSelected(square);
      setPremoveLegalMoves(moves);
      setStatusLine(
        moves.length > 0
          ? `Premove: ${PIECE_NAMES[code] || code} at ${square}. Choose a destination (right-click to cancel).`
          : `Premove: ${PIECE_NAMES[code] || code} at ${square} has no moves.`
      );
      return;
    }

    clearPremoveSelection();
    setStatusLine('');
  };

  const renderTimeControlGroup = (group, prefix) => (
    <div key={`${prefix}-${group.name}`} className="mt-3">
      <div className="mb-1.5 text-[10px] tracking-[0.18em] text-[#8b8987]">
        {group.name.toUpperCase()}
      </div>
      <div className="grid grid-cols-3 gap-2">
        {group.options.map((opt) => {
          const selected = isSameTimeControl(selectedTimeControl, opt);
          return (
            <button
              key={`${prefix}-${opt.label}`}
              type="button"
              onClick={() => setSelectedTimeControl(opt)}
              disabled={busy}
              className={`rounded-lg border px-2 py-2 text-xs font-semibold transition-colors disabled:opacity-50 ${
                selected
                  ? 'border-[#81b64c] bg-[#81b64c] text-white'
                  : 'border-[#4a4744] bg-[#262421] text-[#d5d3d0] hover:border-[#81b64c] hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );

  const header = (
    <header className="flex items-center justify-between border-b border-[#3d3b38] bg-[#262421] px-6 py-4">
      <span className="font-bold text-lg tracking-wide text-white">Yuri vs Yaoi Chess</span>
    </header>
  );

  const githubLink = (
    <a
      href="https://github.com/Smokes239/yuri-yaoi-chess"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="View source on GitHub"
      title="View source on GitHub"
      className="fixed right-4 top-2 z-50 flex h-11 w-11 items-center justify-center rounded-full border border-[#3d3b38] bg-[#312e2b] text-[#b8b6b4] shadow-lg transition-colors hover:border-[#81b64c] hover:text-[#81b64c]"
    >
      <GitHubIcon className="h-5 w-5" />
    </a>
  );

  const toastLayer = (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="rounded-lg border border-[#4a4744] bg-[#312e2b] px-4 py-2 text-sm text-[#e8e6e3] shadow-lg"
        >
          {t.msg}
        </div>
      ))}
    </div>
  );

  const flaticonFooter = (
    <footer className="text-center text-sm text-[#8b8987] py-4 mt-8">
      Icon made by{' '}
      <a
        href="https://www.flaticon.com/authors/rizal2109"
        target="_blank"
        rel="noopener noreferrer"
        className="underline hover:text-[#e8e6e3]"
      >
        rizal2109
      </a>{' '}
      from{' '}
      <a
        href="https://www.flaticon.com/"
        target="_blank"
        rel="noopener noreferrer"
        className="underline hover:text-[#e8e6e3]"
      >
        www.flaticon.com
      </a>
    </footer>
  );

  if (phase === 'playing') {
    const myTurn = turnToSide(gameState?.turn) === side;
    const opponentSide = side === 'queens' ? 'kings' : side === 'kings' ? 'queens' : null;

    const enragedSquare = gameState?.enragedKingActive
      ? findSquareByCodes(gameState.board, ['KW', 'KB'])
      : null;

    const heartbrokenSquare = gameState?.heartbrokenQueenActive
      ? findSquareByCodes(gameState.board, ['QW', 'QB'])
      : null;

    // Only show the virtual (planning) board while it's the opponent's turn
    // and premoves are queued. On our own turn we always show the real board.
    const { planningState } = buildPlanning(gameState, premoves);
    const isOpponentTurn = turnToSide(gameState?.turn) !== side;
    const displayBoard =
      isOpponentTurn && premoves.length > 0
        ? planningState?.board || gameState?.board
        : gameState?.board;

    return (
      <div className="min-h-screen bg-[#262421] text-white">
        {header}
        {githubLink}
        <GameScreen
          roomCode={roomCode}
          mySide={side}
          opponentSide={opponentSide}
          state={gameState}
          displayBoard={displayBoard}
          selectedSquare={selectedSquare}
          legalMoves={legalMoves}
          lastMove={lastMove}
          enragedSquare={enragedSquare}
          heartbrokenSquare={heartbrokenSquare}
          premoves={premoves}
          premoveSelected={premoveSelected}
          premoveLegalMoves={premoveLegalMoves}
          onSquareClick={handleSquareClick}
          onPremoveCancel={handlePremoveCancel}
          onCopyLink={handleCopy}
          statusLine={statusLine}
          myTurn={myTurn}
          modifierToast={modifierToast}
          gameOver={gameOver}
          rematchPending={rematchWaiting}
          onRematch={handleRematch}
          onHome={handleReturnHome}
          clocks={clocks}
          timeControl={activeTimeControl}
          moveHistory={moveHistory}
        />
        {flaticonFooter}
        {toastLayer}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#262421] text-white">
      {header}
      {githubLink}
      <section className="mx-auto max-w-5xl px-6 pb-6 pt-8">
        <p className="max-w-md text-[#b8b6b4]">
          Two armies. Four royals. Capture the other pair to win.
        </p>
      </section>

      <main className="mx-auto grid max-w-5xl gap-5 px-6 pb-16 md:grid-cols-2">
        {roomCode ? (
          <section className="rounded-xl border border-[#3d3b38] bg-[#312e2b] p-6 shadow-lg">
            <div className="mb-4">
              <span className="text-[11px] tracking-[0.2em] text-[#a3a2a0]">ROOM CODE</span>
            </div>
            <div className="font-mono text-5xl font-bold tracking-[0.3em] text-white">
              {roomCode}
            </div>
            <p className="mt-4 text-sm text-[#d5d3d0]">Private match — Play with a friend</p>
            <p className="text-sm text-[#8b8987]">Share this room to invite them.</p>
            <div className="mt-5 flex items-center gap-2 text-[11px] tracking-[0.18em] text-[#a3a2a0]">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#81b64c]" />
              WAITING FOR OPPONENT
            </div>
            <button
              onClick={handleCopy}
              className="mt-6 w-full rounded-lg bg-[#81b64c] px-4 py-3 text-sm font-bold text-white shadow transition-colors hover:bg-[#6d9c3f]"
            >
              Copy invite link
            </button>
          </section>
        ) : (
          <section className="rounded-xl border border-[#3d3b38] bg-[#312e2b] p-6 shadow-lg">
            <h2 className="text-xl font-bold text-white">Create Private Match</h2>
            <p className="mt-2 text-sm text-[#a3a2a0]">
              Start a duel and invite a friend with a link.
            </p>

            <div className="mt-5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] tracking-[0.2em] text-[#a3a2a0]">
                  TIME CONTROL
                </span>
                <span className="rounded-full border border-[#81b64c] bg-[#262421] px-3 py-1 font-mono text-xs font-bold text-[#81b64c]">
                  {selectedTimeControl.label}
                </span>
              </div>

              {TIME_CONTROL_GROUPS.map((g) => renderTimeControlGroup(g, 'std'))}
              {showMoreTimeControls &&
                MORE_TIME_CONTROL_GROUPS.map((g) => renderTimeControlGroup(g, 'more'))}

              <button
                type="button"
                onClick={() => setShowMoreTimeControls((v) => !v)}
                className="mt-3 text-[11px] font-semibold tracking-[0.16em] text-[#81b64c] transition-colors hover:text-[#a6d46d]"
              >
                {showMoreTimeControls ? 'HIDE MORE TIME CONTROLS' : 'MORE TIME CONTROLS'}
              </button>
            </div>

            <button
              onClick={createRoom}
              disabled={busy}
              className="mt-6 w-full rounded-lg bg-[#81b64c] px-4 py-3 text-sm font-bold text-white shadow transition-colors hover:bg-[#6d9c3f] disabled:opacity-50"
            >
              {busy ? 'Creating…' : 'Create Private Match'}
            </button>
          </section>
        )}

        <section className="rounded-xl border border-[#3d3b38] bg-[#312e2b] p-6 shadow-lg">
          <h2 className="text-xl font-bold text-white">Join Match</h2>
          <p className="mt-2 text-sm text-[#a3a2a0]">
            Enter the 4-character code from your invite.
          </p>
          <form onSubmit={handleJoinSubmit} className="mt-6 flex gap-2">
            <input
              value={joinCode}
              onChange={(e) => setJoinCode(formatCode(e.target.value))}
              placeholder="CODE"
              maxLength={4}
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              className="flex-1 rounded-lg border border-[#4a4744] bg-[#262421] px-4 py-3 font-mono text-lg tracking-[0.35em] text-white placeholder-[#6f6d6a] outline-none focus:border-[#81b64c]"
            />
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg border border-[#81b64c] px-5 py-3 text-sm font-bold text-[#81b64c] transition-colors hover:bg-[#81b64c] hover:text-white disabled:opacity-50"
            >
              Join
            </button>
          </form>
        </section>
      </main>

      {flaticonFooter}
      {toastLayer}
    </div>
  );
}