// shared/engine.js
// YURI vs YAOI Chess — core rules engine (ESM, pure functions, immutable state).
// Standard chess coordinates: files a-h are columns, ranks 1-8 are rows.

const FILES = 'abcdefgh';
const RANKS = '12345678';

export const QUEENS_ARMY = 'QUEENS_ARMY';
export const KINGS_ARMY = 'KINGS_ARMY';

const PIECE_SIDE = {
  WN: QUEENS_ARMY,
  WP: QUEENS_ARMY,
  QW: QUEENS_ARMY,
  QB: QUEENS_ARMY,
  BR: KINGS_ARMY,
  BP: KINGS_ARMY,
  KW: KINGS_ARMY,
  KB: KINGS_ARMY,
};

const ROYALS_BY_SIDE = {
  QUEENS_ARMY: ['QB', 'QW'],
  KINGS_ARMY: ['KB', 'KW'],
};

const ROOK_DIRS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];
const BISHOP_DIRS = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
];
const QUEEN_DIRS = [...ROOK_DIRS, ...BISHOP_DIRS];
const KNIGHT_OFFSETS = [
  [-2, -1],
  [-2, 1],
  [-1, -2],
  [-1, 2],
  [1, -2],
  [1, 2],
  [2, -1],
  [2, 1],
];

// r = rank index: 0 => rank 1, 7 => rank 8
// c = file index: 0 => file a, 7 => file h
function sqToRC(sq) {
  const c = FILES.indexOf(sq[0]);
  const r = RANKS.indexOf(sq[1]);
  return { r, c };
}

function rcToSq(r, c) {
  return FILES[c] + RANKS[r];
}

function inBounds(r, c) {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

export function createInitialState() {
  const board = {};

  // Rank 1: Queens' Army back rank
  const rank1 = ['WN', 'WN', 'WN', 'QB', 'QW', 'WN', 'WN', 'WN'];
  rank1.forEach((p, i) => {
    board[FILES[i] + '1'] = p;
  });

  // Rank 2: Queens' pawns
  for (let i = 0; i < 8; i++) board[FILES[i] + '2'] = 'WP';

  // Rank 7: Kings' pawns
  for (let i = 0; i < 8; i++) board[FILES[i] + '7'] = 'BP';

  // Rank 8: Kings' Army back rank
  const rank8 = ['BR', 'BR', 'BR', 'KB', 'KW', 'BR', 'BR', 'BR'];
  rank8.forEach((p, i) => {
    board[FILES[i] + '8'] = p;
  });

  return {
    board,
    turn: QUEENS_ARMY,
    capturedRoyals: { QUEENS_ARMY: 0, KINGS_ARMY: 0 },
    enragedKingActive: false,
    heartbrokenQueenActive: false,
    history: [],
  };
}

function slideMoves(state, r, c, dirs, maxRange) {
  const piece = state.board[rcToSq(r, c)];
  const side = PIECE_SIDE[piece];
  const moves = [];

  for (const [dr, dc] of dirs) {
    for (let dist = 1; dist <= maxRange; dist++) {
      const nr = r + dr * dist;
      const nc = c + dc * dist;
      if (!inBounds(nr, nc)) break;

      const sq = rcToSq(nr, nc);
      const target = state.board[sq];

      if (!target) {
        moves.push(sq);
      } else {
        if (PIECE_SIDE[target] !== side) moves.push(sq);
        break;
      }
    }
  }

  return moves;
}

function knightMoves(state, r, c) {
  const piece = state.board[rcToSq(r, c)];
  const side = PIECE_SIDE[piece];
  const moves = [];

  for (const [dr, dc] of KNIGHT_OFFSETS) {
    const nr = r + dr;
    const nc = c + dc;
    if (!inBounds(nr, nc)) continue;

    const sq = rcToSq(nr, nc);
    const target = state.board[sq];
    if (!target || PIECE_SIDE[target] !== side) moves.push(sq);
  }

  return moves;
}

function pawnMoves(state, r, c, piece) {
  const side = PIECE_SIDE[piece];
  const dir = side === QUEENS_ARMY ? 1 : -1;

  // WP starts on rank 2 (r = 1), BP starts on rank 7 (r = 6)
  const startRankIndex = side === QUEENS_ARMY ? 1 : 6;
  const moves = [];

  const fwdR = r + dir;
  if (inBounds(fwdR, c) && !state.board[rcToSq(fwdR, c)]) {
    moves.push(rcToSq(fwdR, c));
    if (r === startRankIndex) {
      const fwd2R = r + 2 * dir;
      if (inBounds(fwd2R, c) && !state.board[rcToSq(fwd2R, c)]) {
        moves.push(rcToSq(fwd2R, c));
      }
    }
  }

  for (const dc of [-1, 1]) {
    const nr = r + dir;
    const nc = c + dc;
    if (!inBounds(nr, nc)) continue;
    const sq = rcToSq(nr, nc);
    const target = state.board[sq];
    if (target && PIECE_SIDE[target] !== side) moves.push(sq);
  }

  return moves;
}

export function getLegalMoves(state, square) {
  const piece = state.board[square];
  if (!piece) return [];

  const { r, c } = sqToRC(square);

  switch (piece) {
    case 'WN':
      return knightMoves(state, r, c);
    case 'WP':
      return pawnMoves(state, r, c, 'WP');
    case 'BP':
      return pawnMoves(state, r, c, 'BP');
    case 'BR':
      return slideMoves(state, r, c, ROOK_DIRS, 8);
    case 'QW':
    case 'QB': {
      const maxRange = state.heartbrokenQueenActive ? 3 : 8;
      return slideMoves(state, r, c, QUEEN_DIRS, maxRange);
    }
    case 'KW':
    case 'KB': {
      const maxRange = state.enragedKingActive ? 8 : 1;
      return slideMoves(state, r, c, QUEEN_DIRS, maxRange);
    }
    default:
      return [];
  }
}

export function applyMove(state, from, to, promotionCode) {
  const piece = state.board[from];
  if (!piece) throw new Error(`No piece at ${from}`);

  const legal = getLegalMoves(state, from);
  if (!legal.includes(to)) {
    throw new Error(`Illegal move from ${from} to ${to}`);
  }

  const movingSide = PIECE_SIDE[piece];
  const targetPiece = state.board[to];

  const newBoard = { ...state.board };
  delete newBoard[from];

  let newPiece = piece;
  const toRC = sqToRC(to);

  // WP promotes on rank 8 (r = 7); BP promotes on rank 1 (r = 0)
  if (piece === 'WP' && toRC.r === 7) {
    if (promotionCode !== 'WN') {
      throw new Error(`WP reaching rank 8 requires promotionCode 'WN'`);
    }
    newPiece = 'WN';
  } else if (piece === 'BP' && toRC.r === 0) {
    if (promotionCode !== 'BR') {
      throw new Error(`BP reaching rank 1 requires promotionCode 'BR'`);
    }
    newPiece = 'BR';
  } else if (promotionCode !== undefined) {
    throw new Error(`Unexpected promotionCode '${promotionCode}' for ${from} -> ${to}`);
  }

  newBoard[to] = newPiece;

  const newCapturedRoyals = { ...state.capturedRoyals };
  let enragedKingActive = state.enragedKingActive;
  let heartbrokenQueenActive = state.heartbrokenQueenActive;

  if (targetPiece) {
    const targetSide = PIECE_SIDE[targetPiece];
    if (ROYALS_BY_SIDE[targetSide].includes(targetPiece)) {
      newCapturedRoyals[targetSide] += 1;
      if (targetPiece === 'KB' || targetPiece === 'KW') {
        enragedKingActive = true;
      }
      if (targetPiece === 'QB' || targetPiece === 'QW') {
        heartbrokenQueenActive = true;
      }
    }
  }

  const nextTurn = movingSide === QUEENS_ARMY ? KINGS_ARMY : QUEENS_ARMY;

  return {
    board: newBoard,
    turn: nextTurn,
    capturedRoyals: newCapturedRoyals,
    enragedKingActive,
    heartbrokenQueenActive,
    history: [
      ...state.history,
      {
        from,
        to,
        piece,
        captured: targetPiece || null,
        promotion: newPiece !== piece ? newPiece : null,
      },
    ],
  };
}

export function getGameStatus(state) {
  const queensLost = state.capturedRoyals.QUEENS_ARMY;
  const kingsLost = state.capturedRoyals.KINGS_ARMY;

  if (queensLost >= 2) {
    return {
      over: true,
      winnerSide: KINGS_ARMY,
      outcome: kingsLost === 0 ? 'FULL_VICTORY' : 'HALF_VICTORY',
    };
  }

  if (kingsLost >= 2) {
    return {
      over: true,
      winnerSide: QUEENS_ARMY,
      outcome: queensLost === 0 ? 'FULL_VICTORY' : 'HALF_VICTORY',
    };
  }

  return { over: false };
}

// Timeout loses immediately regardless of royal count.
// Winner gets FULL_VICTORY if they still have both royals, otherwise HALF_VICTORY.
export function getTimeoutStatus(state, timedOutSide) {
  if (timedOutSide !== QUEENS_ARMY && timedOutSide !== KINGS_ARMY) {
    return { over: false };
  }

  const winnerSide =
    timedOutSide === QUEENS_ARMY ? KINGS_ARMY : QUEENS_ARMY;

  const winnerLostRoyals = state?.capturedRoyals?.[winnerSide] ?? 0;

  return {
    over: true,
    winnerSide,
    outcome: winnerLostRoyals === 0 ? 'FULL_VICTORY' : 'HALF_VICTORY',
    reason: 'timeout',
  };
}