// client/src/App.jsx — REPLACE ENTIRE FILE
import { useEffect, useRef, useState } from 'react';
import { socket } from './socket';
import GameScreen from './screens/GameScreen';
import ModifierToast from './components/ModifierToast';
import OutcomeModal from './components/OutcomeModal';
import * as Engine from '@engine';

const getLegalMoves =
  Engine.getLegalMoves ||
  Engine.default?.getLegalMoves ||
  Engine.default;

const BOARD_ROWS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const BOARD_COLS = ['1', '2', '3', '4', '5', '6', '7', '8'];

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

// ───────────────── NORMALIZERS ─────────────────
function unwrapValue(v) {
  if (v && typeof v === 'object') {
    return v.side || v.color || v.army || v.team || v.name;
  }
  return v;
}

function normalizeSide(value) {
  const v = unwrapValue(value);
  if (v == null) return null;
  const s = String(v).toLowerCase();
  if (s === 'queens' || s === 'white' || s === 'w' || s === 'qw') return 'queens';
  if (s === 'kings' || s === 'black' || s === 'b' || s === 'kb') return 'kings';
  return null;
}

function normalizeTurn(turn) {
  const v = unwrapValue(turn);
  if (v == null) return undefined;
  const s = String(v).toLowerCase();
  if (s === 'white' || s === 'queens' || s === 'w') return 'white';
  if (s === 'black' || s === 'kings' || s === 'b') return 'black';
  return undefined;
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
    const r = BOARD_ROWS.indexOf(id[0]);
    const c = parseInt(id[1], 10) - 1;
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
        const id = BOARD_ROWS[r] + BOARD_COLS[c];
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

function normalizeState(st) {
  if (!st || typeof st !== 'object') return st;
  const out = { ...st };
  if (out.turn !== undefined) {
    const t = normalizeTurn(out.turn);
    out.turn = t ?? out.turn;
  }
  out.board =
    out.board ?? out.position ?? out.squares ?? out.pieces ?? null;
  return out;
}

// ───────────────── BOARD CONVERSION (engine format safety) ─────────────────
function toObjectBoard(board) {
  if (!board) return null;

  if (Array.isArray(board)) {
    const out = {};
    for (let r = 0; r < 8; r += 1) {
      for (let c = 0; c < 8; c += 1) {
        const id = BOARD_ROWS[r] + BOARD_COLS[c];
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
      const r = BOARD_ROWS.indexOf(id[0]);
      const c = BOARD_COLS.indexOf(id[1]);
      if (r >= 0 && c >= 0) arr[r][c] = getPieceCode(v) || null;
    }
    return arr;
  }

  return null;
}

// ───────────────── LEGAL MOVE NORMALIZATION ─────────────────
function indexToSquare(r, c) {
  if (
    typeof r === 'number' &&
    typeof c === 'number' &&
    r >= 0 &&
    r < 8 &&
    c >= 0 &&
    c < 8
  ) {
    return BOARD_ROWS[r] + BOARD_COLS[c];
  }
  return null;
}

function valueToSquare(val) {
  if (!val) return null;

  if (typeof val === 'string') {
    const s = val.trim().toLowerCase();
    if (/^[a-h][1-8]$/.test(s)) return s;
    // e.g. "b1b2" or "b1-c2"
    const tail = s.slice(-2);
    if (/^[a-h][1-8]$/.test(tail)) return tail;
    return null;
  }

  if (Array.isArray(val) && val.length === 2) {
    const [a, b] = val;
    if (typeof a === 'number' && typeof b === 'number') {
      return indexToSquare(a, b);
    }
    if (typeof a === 'string' && typeof b === 'string') {
      const r = BOARD_ROWS.indexOf(a.toLowerCase());
      const c = BOARD_COLS.indexOf(b);
      if (r >= 0 && c >= 0) return BOARD_ROWS[r] + BOARD_COLS[c];
    }
    return null;
  }

  if (typeof val === 'object') {
    const r =
      val.row ?? val.r ?? val.rank ?? val.y ?? (typeof val[0] === 'number' ? val[0] : undefined);
    const c =
      val.col ?? val.c ?? val.file ?? val.x ?? (typeof val[1] === 'number' ? val[1] : undefined);

    if (typeof r === 'number' && typeof c === 'number') {
      return indexToSquare(r, c);
    }

    if (typeof r === 'string' && typeof c === 'string') {
      const rr = BOARD_ROWS.indexOf(r.toLowerCase());
      const cc = BOARD_COLS.indexOf(c);
      if (rr >= 0 && cc >= 0) return BOARD_ROWS[rr] + BOARD_COLS[cc];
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

    if (typeof m === 'string') {
      sq = valueToSquare(m);
    } else if (Array.isArray(m)) {
      sq = valueToSquare(m);
    } else if (m && typeof m === 'object') {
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

// ───────────────── ROBUST ENGINE CALL ─────────────────
function getTurnVariants(turn, side) {
  const t = normalizeTurn(turn) || 'white';
  const sideName = side || turnToSide(t) || 'queens';
  const variants = new Set();

  variants.add(t); // 'white' | 'black'
  variants.add(t === 'white' ? 'w' : 'b');
  variants.add(sideName); // 'queens' | 'kings'

  return Array.from(variants).filter(Boolean);
}

function robustGetLegalMoves(state, square, side) {
  if (!state) return { moves: [], used: null };

  if (typeof getLegalMoves !== 'function') {
    // eslint-disable-next-line no-console
    console.error(
      '[engine] getLegalMoves is NOT a function. @engine exports =',
      Object.keys(Engine)
    );
    return { moves: [], used: null };
  }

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

  if (!boards.length) {
    boards.push({ label: 'null', board: state.board });
  }

  const turns = getTurnVariants(state.turn, side);

  for (const { label: boardLabel, board } of boards) {
    for (const turn of turns) {
      const candidate = {
        ...state,
        board,
        turn,
      };

      try {
        const raw = getLegalMoves(candidate, square);
        const moves = normalizeLegalMoves(raw);

        if (moves.length > 0) {
          return { moves, used: { board: boardLabel, turn } };
        }
      } catch (err) {
        // eslint-disable-next-line no-console
        console.warn(
          `[engine] getLegalMoves threw for board=${boardLabel}, turn=${turn}:`,
          err
        );
      }
    }
  }

  return { moves: [], used: null };
}

// ───────────────── SIDE EXTRACTION ─────────────────
function extractSide(payload) {
  if (!payload || typeof payload !== 'object') return null;

  const candidates = [
    payload.side,
    payload.yourSide,
    payload.playerSide,
    payload.mySide,
    payload.army,
    payload.color,
    payload.team,
    payload.player?.side,
    payload.player?.army,
    payload.you?.side,
    payload.state?.side,
    payload.state?.yourSide,
    payload.state?.playerSide,
    payload.state?.mySide,
    payload.state?.army,
    payload.state?.color,
    payload.game?.side,
    payload.meta?.side,
    payload.data?.side,
  ];

  for (const c of candidates) {
    const s = normalizeSide(c);
    if (s) return s;
  }

  const oppCandidates = [
    payload.opponentSide,
    payload.oppSide,
    payload.opponent?.side,
    payload.state?.opponentSide,
    payload.state?.oppSide,
  ];

  for (const c of oppCandidates) {
    const s = normalizeSide(c);
    if (s) return s === 'queens' ? 'kings' : 'queens';
  }

  return null;
}

function formatCode(raw) {
  return String(raw || '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 4);
}

const ROOM_FROM_URL = new URLSearchParams(window.location.search).get('room');
const INITIAL_CODE = ROOM_FROM_URL ? formatCode(ROOM_FROM_URL) : '';

function DiamondIcon({ className = '' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      <path d="M12 3l7 9-7 9-7-9 7-9z" />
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
  const [connected, setConnected] = useState(socket.connected);

  const [gameState, setGameState] = useState(null);
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [legalMoves, setLegalMoves] = useState([]);
  const [lastMove, setLastMove] = useState(null);
  const [statusLine, setStatusLine] = useState('');
  const [gameOver, setGameOver] = useState(null);
  const [rematchWaiting, setRematchWaiting] = useState(false);
  const [modifierToast, setModifierToast] = useState(null);

  const toastId = useRef(0);
  const autoJoined = useRef(false);
  const busyTimer = useRef(null);
  const sideRef = useRef(null);

  const pushToast = (msg) => {
    const id = ++toastId.current;
    setToasts((t) => [...t, { id, msg }]);
    window.setTimeout(() => {
      setToasts((t) => t.filter((x) => x.id !== id));
    }, 3500);
  };

  const applySide = (raw, source) => {
    const s = normalizeSide(raw);
    if (!s) return null;
    if (sideRef.current !== s) {
      // eslint-disable-next-line no-console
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
    // eslint-disable-next-line no-console
    console.log('[engine] getLegalMoves typeof =', typeof getLegalMoves);

    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);

    const handleGameStart = (payload) => {
      // eslint-disable-next-line no-console
      console.log('[game_start] payload =', payload);

      const code = payload?.roomCode;
      if (code) setRoomCode(String(code).toUpperCase());

      const payloadSide = extractSide(payload);
      let finalSide = payloadSide || sideRef.current || 'queens';

      if (!payloadSide && !sideRef.current) {
        // eslint-disable-next-line no-console
        console.error(
          '[game_start] no side in payload and no cached side — defaulting to queens'
        );
      }

      applySide(finalSide, 'game_start');

      const rawState = payload?.state || payload?.gameState || {};
      const st = normalizeState(rawState);
      const initialTurn = normalizeTurn(st?.turn) || 'white';

      if (!st?.board) {
        // eslint-disable-next-line no-console
        console.error(
          '[game_start] NO BOARD in state. state keys =',
          st ? Object.keys(st) : '(state is null)'
        );
      } else {
        // eslint-disable-next-line no-console
        console.log(
          '[game_start] board type =',
          Array.isArray(st.board) ? 'array' : typeof st.board,
          'sample =',
          Array.isArray(st.board) ? st.board[1] : st.board?.b1
        );
      }

      setGameState({
        ...st,
        board: st?.board ?? null,
        turn: initialTurn,
      });

      setSelectedSquare(null);
      setLegalMoves([]);
      setLastMove(extractLastMove(st));
      setStatusLine('');
      setGameOver(null);
      setRematchWaiting(false);
      setModifierToast(null);
      setPhase('playing');
      stopBusy();
    };

    const handleGameState = (payload) => {
      const next = normalizeState(
        payload?.state || payload?.gameState || payload
      );
      if (!next || typeof next !== 'object') return;

      // eslint-disable-next-line no-console
      console.log('[game_state]', next);

      setGameState((prev) => {
        const merged = { ...(prev || {}), ...next };
        if (merged.turn === undefined) {
          merged.turn = prev?.turn || 'white';
        }
        return merged;
      });

      setSelectedSquare(null);
      setLegalMoves([]);
      setLastMove(extractLastMove(next));
      setStatusLine('');
    };

    const handleGameOver = (payload) => {
      setGameOver(payload || {});
      setSelectedSquare(null);
      setLegalMoves([]);
    };

    const handleModifierTriggered = (payload) => {
      const type = payload?.type;
      if (type === 'ENRAGED_KING' || type === 'HEARTBROKEN_QUEEN') {
        setModifierToast(type);
      }
    };

    const handleError = (payload) => {
      const msg =
        typeof payload === 'string'
          ? payload
          : payload?.message || payload?.error || 'Something went wrong';
      pushToast(msg);
      stopBusy();
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', handleError);
    socket.on('game_start', handleGameStart);
    socket.on('game_state', handleGameState);
    socket.on('state_update', handleGameState);
    socket.on('game_over', handleGameOver);
    socket.on('modifier_triggered', handleModifierTriggered);
    socket.on('error', handleError);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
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

    const emit = () => {
      socket.emit('create_room', (res) => {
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    setSelectedSquare(null);
    setLegalMoves([]);
    setLastMove(null);
    setStatusLine('');
    setGameOver(null);
    setRematchWaiting(false);
    setModifierToast(null);
    setBusy(false);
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

  const handleSquareClick = (square) => {
    if (!gameState || !side || gameOver) return;

    if (!gameState.board) {
      // eslint-disable-next-line no-console
      console.warn('[click] ignored: board is null');
      return;
    }

    const turnSide = turnToSide(gameState.turn);
    if (turnSide !== side) {
      // eslint-disable-next-line no-console
      console.log(
        `[click blocked] turn=${gameState.turn}→${turnSide}, side=${side}, sq=${square}`
      );
      return;
    }

    const piece = pieceAt(gameState.board, square);
    const code = getPieceCode(piece);

    // ── MOVE ──
    if (selectedSquare && legalMoves.includes(square)) {
      const movingCode = getPieceCode(pieceAt(gameState.board, selectedSquare));
      let promotionCode;

      if (movingCode === 'WP' && square[0] === 'h') promotionCode = 'WN';
      else if (movingCode === 'BP' && square[0] === 'a') promotionCode = 'BR';

      const payload = { from: selectedSquare, to: square };
      if (promotionCode) payload.promotionCode = promotionCode;

      // eslint-disable-next-line no-console
      console.log('[make_move]', payload);

      socket.emit('make_move', payload);
      setSelectedSquare(null);
      setLegalMoves([]);
      setStatusLine('');
      return;
    }

    // ── SELECT ──
    if (piece && isOwnPiece(code, side)) {
      const { moves, used } = robustGetLegalMoves(gameState, square, side);

      // eslint-disable-next-line no-console
      console.log(
        `[select] ${code}@${square} → moves=`,
        moves,
        'used=',
        used
      );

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
  };

  const header = (
    <header className="flex items-center justify-between border-b border-borderPurple px-6 py-4">
      <div className="flex items-center gap-3">
        <span className="font-serif text-lg tracking-wide">YURI VS YAOI</span>
        <span className="flex items-center gap-2 text-[11px] tracking-[0.2em] text-white/60">
          <span
            className={`h-2 w-2 rounded-full ${
              connected
                ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]'
                : 'bg-red-400 shadow-[0_0_8px_rgba(248,113,113,0.9)]'
            }`}
          />
          {connected ? 'ONLINE MATCH' : 'OFFLINE'}
        </span>
      </div>
      <DiamondIcon className="h-6 w-6 text-accentPink" />
    </header>
  );

  const toastLayer = (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="rounded-lg border border-accentPink/30 bg-card px-4 py-2 text-sm text-white/80 shadow-lg"
        >
          {t.msg}
        </div>
      ))}
    </div>
  );

  if (phase === 'playing') {
    const myTurn = turnToSide(gameState?.turn) === side;
    const opponentSide =
      side === 'queens' ? 'kings' : side === 'kings' ? 'queens' : null;

    const enragedSquare = gameState?.enragedKingActive
      ? findSquareByCodes(gameState.board, ['KW', 'KB'])
      : null;
    const heartbrokenSquare = gameState?.heartbrokenQueenActive
      ? findSquareByCodes(gameState.board, ['QW', 'QB'])
      : null;

    return (
      <div className="min-h-screen bg-bg text-white">
        {header}
        <GameScreen
          roomCode={roomCode}
          mySide={side}
          opponentSide={opponentSide}
          state={gameState}
          selectedSquare={selectedSquare}
          legalMoves={legalMoves}
          lastMove={lastMove}
          enragedSquare={enragedSquare}
          heartbrokenSquare={heartbrokenSquare}
          onSquareClick={handleSquareClick}
          onCopyLink={handleCopy}
          statusLine={statusLine}
          myTurn={myTurn}
        />

        <ModifierToast
          type={modifierToast}
          onDone={() => setModifierToast(null)}
        />

        {gameOver && (
          <OutcomeModal
            mySide={side}
            winnerSide={gameOver.winnerSide}
            outcome={gameOver.outcome}
            rematchWaiting={rematchWaiting}
            onRematch={handleRematch}
            onHome={handleReturnHome}
          />
        )}

        {toastLayer}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg text-white">
      {header}

      <section className="mx-auto max-w-5xl px-6 pb-6 pt-10">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="mb-3 text-[11px] tracking-[0.35em] text-accentPink/80">
              THE CAPTURE VARIANT
            </p>
            <h1 className="font-serif text-4xl leading-tight md:text-6xl">
              YURI <span className="text-accentPink">vs</span> YAOI Chess
            </h1>
            <p className="mt-4 max-w-md text-white/60">
              Two armies. Four royals. Capture the other pair to win.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start rounded-full border border-borderPurple bg-card px-4 py-2 text-[11px] tracking-[0.2em] text-white/70 md:self-end">
            <DiamondIcon className="h-4 w-4 text-accentPink" />
            DUEL MODE 1 vs 1
          </div>
        </div>
      </section>

      <main className="mx-auto grid max-w-5xl gap-5 px-6 pb-16 md:grid-cols-2">
        {roomCode ? (
          <section className="rounded-2xl border border-accentPink/30 bg-card p-6 shadow-[0_0_40px_rgba(244,167,216,0.06)]">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-[11px] tracking-[0.25em] text-accentPink/80">
                ROOM CODE
              </span>
              <DiamondIcon className="h-4 w-4 text-accentPink" />
            </div>
            <div className="font-serif text-5xl tracking-[0.35em] text-white">
              {roomCode}
            </div>
            <p className="mt-4 text-sm text-white/70">
              Private match — Play with a friend
            </p>
            <p className="text-sm text-white/45">
              Share this room to invite them.
            </p>
            <div className="mt-5 flex items-center gap-2 text-[11px] tracking-[0.2em] text-white/50">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              WAITING FOR OPPONENT
            </div>
            <button
              onClick={handleCopy}
              className="mt-6 w-full rounded-xl bg-accentPink px-4 py-3 text-sm font-semibold text-[#120e1f] transition-colors hover:bg-accentPinkDark"
            >
              Copy invite link
            </button>
          </section>
        ) : (
          <section className="rounded-2xl border border-borderPurple bg-cardAlt p-6">
            <h2 className="font-serif text-xl">Create Private Match</h2>
            <p className="mt-2 text-sm text-white/50">
              Start a duel and invite a friend with a link.
            </p>
            <button
              onClick={createRoom}
              disabled={busy}
              className="mt-6 w-full rounded-xl bg-accentPink px-4 py-3 text-sm font-semibold text-[#120e1f] transition-colors hover:bg-accentPinkDark disabled:opacity-50"
            >
              {busy ? 'Creating…' : 'Create Private Match'}
            </button>
          </section>
        )}

        <section className="rounded-2xl border border-borderPurple bg-card p-6">
          <h2 className="font-serif text-xl">Join Match</h2>
          <p className="mt-2 text-sm text-white/50">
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
              className="flex-1 rounded-xl border border-borderPurple bg-cardAlt px-4 py-3 font-mono text-lg tracking-[0.4em] text-white placeholder-white/25 outline-none focus:border-accentPink"
            />
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl border border-accentPink px-5 py-3 text-sm font-semibold text-accentPink transition-colors hover:bg-accentPink hover:text-[#120e1f] disabled:opacity-50"
            >
              Join
            </button>
          </form>
        </section>
      </main>

      {toastLayer}
    </div>
  );
}