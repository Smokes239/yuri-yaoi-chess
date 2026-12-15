// shared/engine.js
// YURI vs YAOI Chess — core rules engine (ESM, pure functions, immutable state).

const ROWS = 'abcdefgh';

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

function sqToRC(sq) {
  const r = ROWS.indexOf(sq[0]);
  const c = parseInt(sq.slice(1), 10) - 1;
  return { r, c };
}

function rcToSq(r, c) {
  return ROWS[r] + (c + 1);
}

function inBounds(r, c) {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

export function createInitialState() {
  const board = {};

  const rowA = ['WN', 'WN', 'WN', 'QB', 'QW', 'WN', 'WN', 'WN'];
  rowA.forEach((p, i) => {
    board['a' + (i + 1)] = p;
  });

  for (let i = 1; i <= 8; i++) board['b' + i] = 'WP';
  for (let i = 1; i <= 8; i++) board['g' + i] = 'BP';

  const rowH = ['BR', 'BR', 'BR', 'KB', 'KW', 'BR', 'BR', 'BR'];
  rowH.forEach((p, i) => {
    board['h' + (i + 1)] = p;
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
  const startRow = side === QUEENS_ARMY ? 1 : 6; // row b for WP, row g for BP
  const moves = [];

  const fwdR = r + dir;
  if (inBounds(fwdR, c) && !state.board[rcToSq(fwdR, c)]) {
    moves.push(rcToSq(fwdR, c));
    if (r === startRow) {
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

  if (piece === 'WP' && toRC.r === 7) {
    if (promotionCode !== 'WN') {
      throw new Error(`WP reaching row h requires promotionCode 'WN'`);
    }
    newPiece = 'WN';
  } else if (piece === 'BP' && toRC.r === 0) {
    if (promotionCode !== 'BR') {
      throw new Error(`BP reaching row a requires promotionCode 'BR'`);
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