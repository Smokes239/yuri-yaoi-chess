// shared/engine.test.js
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createInitialState,
  getLegalMoves,
  applyMove,
  getGameStatus,
  QUEENS_ARMY,
  KINGS_ARMY,
} from './engine.js';

function makeState(board, overrides = {}) {
  return {
    board,
    turn: QUEENS_ARMY,
    capturedRoyals: { QUEENS_ARMY: 0, KINGS_ARMY: 0 },
    enragedKingActive: false,
    heartbrokenQueenActive: false,
    history: [],
    ...overrides,
  };
}

test('initial placement: all 32 pieces on correct squares', () => {
  const state = createInitialState();

  const expected = {
    a1: 'WN', a2: 'WN', a3: 'WN', a4: 'QB', a5: 'QW', a6: 'WN', a7: 'WN', a8: 'WN',
    b1: 'WP', b2: 'WP', b3: 'WP', b4: 'WP', b5: 'WP', b6: 'WP', b7: 'WP', b8: 'WP',
    g1: 'BP', g2: 'BP', g3: 'BP', g4: 'BP', g5: 'BP', g6: 'BP', g7: 'BP', g8: 'BP',
    h1: 'BR', h2: 'BR', h3: 'BR', h4: 'KB', h5: 'KW', h6: 'BR', h7: 'BR', h8: 'BR',
  };

  assert.equal(Object.keys(state.board).length, 32);

  for (const [sq, piece] of Object.entries(expected)) {
    assert.equal(state.board[sq], piece, `expected ${piece} at ${sq}`);
  }

  assert.equal(state.turn, QUEENS_ARMY);
  assert.deepStrictEqual(state.capturedRoyals, { QUEENS_ARMY: 0, KINGS_ARMY: 0 });
  assert.equal(state.enragedKingActive, false);
  assert.equal(state.heartbrokenQueenActive, false);
  assert.deepStrictEqual(state.history, []);
});

test('knight at a2 moves to c1, c3, b4 exactly', () => {
  // Isolated position so the b4 destination is unobstructed.
  const state = makeState({ a2: 'WN' });
  const moves = getLegalMoves(state, 'a2').sort();
  assert.deepStrictEqual(moves, ['b4', 'c1', 'c3']);
});

test('pawn direction: WP moves b->h, BP moves g->a', () => {
  const state = createInitialState();

  assert.deepStrictEqual(getLegalMoves(state, 'b1').sort(), ['c1', 'd1']);
  assert.deepStrictEqual(getLegalMoves(state, 'g1').sort(), ['e1', 'f1']);
});

test('promotion: WP requires WN, BP requires BR, otherwise throws', () => {
  // WP on g1 reaching h1
  const wpState = makeState({ g1: 'WP' });
  assert.throws(() => applyMove(wpState, 'g1', 'h1'));
  assert.throws(() => applyMove(wpState, 'g1', 'h1', 'BR'));
  const afterWP = applyMove(wpState, 'g1', 'h1', 'WN');
  assert.equal(afterWP.board.h1, 'WN');
  assert.equal(afterWP.board.g1, undefined);

  // BP on b1 reaching a1
  const bpState = makeState({ b1: 'BP' });
  assert.throws(() => applyMove(bpState, 'b1', 'a1'));
  assert.throws(() => applyMove(bpState, 'b1', 'a1', 'WN'));
  const afterBP = applyMove(bpState, 'b1', 'a1', 'BR');
  assert.equal(afterBP.board.a1, 'BR');
  assert.equal(afterBP.board.b1, undefined);

  // Non-promotion move requires no promotionCode
  const normalState = makeState({ b1: 'WP' });
  const moved = applyMove(normalState, 'b1', 'c1');
  assert.equal(moved.board.c1, 'WP');
});

test('enraged king: capturing a king activates it; survivor gains queen-like range', () => {
  const before = makeState({ e4: 'KW', d4: 'KB', d5: 'QW' });

  const kingMovesBefore = getLegalMoves(before, 'e4');
  assert.ok(!kingMovesBefore.includes('h4'), 'king should not reach h4 before enrage');

  // QW at d5 captures KB at d4
  const after = applyMove(before, 'd5', 'd4');

  assert.equal(after.capturedRoyals.KINGS_ARMY, 1);
  assert.equal(after.enragedKingActive, true);
  assert.equal(after.board.d4, 'QW');

  const kingMovesAfter = getLegalMoves(after, 'e4');
  assert.ok(kingMovesAfter.includes('h4'), 'enraged king should reach h4');
  assert.ok(kingMovesAfter.includes('e8'), 'enraged king should reach e8');
  assert.ok(kingMovesAfter.includes('d4'), 'enraged king should be able to capture adjacent QW');
});

test('heartbroken queen: capturing a queen activates it; survivor capped at 3 squares', () => {
  const before = makeState({ a1: 'QW', a8: 'QB', a5: 'BR' }, { turn: KINGS_ARMY });

  const queenMovesBefore = getLegalMoves(before, 'a8');
  assert.ok(queenMovesBefore.includes('e8'), 'queen should reach e8 before heartbroken');

  // BR at a5 captures QW at a1
  const after = applyMove(before, 'a5', 'a1');

  assert.equal(after.capturedRoyals.QUEENS_ARMY, 1);
  assert.equal(after.heartbrokenQueenActive, true);
  assert.equal(after.board.a1, 'BR');

  const queenMovesAfter = getLegalMoves(after, 'a8');
  assert.ok(!queenMovesAfter.includes('e8'), 'heartbroken queen cannot reach e8 (4 squares)');
  assert.ok(queenMovesAfter.includes('d8'), 'heartbroken queen reaches d8 (3 squares)');
  assert.ok(queenMovesAfter.includes('a5'), 'heartbroken queen reaches a5 (3 squares)');
  assert.ok(!queenMovesAfter.includes('a4'), 'heartbroken queen cannot reach a4 (4 squares)');
});

test('game status: full victory vs half victory for both sides', () => {
  const base = makeState({});

  const queensFull = { ...base, capturedRoyals: { QUEENS_ARMY: 0, KINGS_ARMY: 2 } };
  assert.deepStrictEqual(getGameStatus(queensFull), {
    over: true,
    winnerSide: QUEENS_ARMY,
    outcome: 'FULL_VICTORY',
  });

  const queensHalf = { ...base, capturedRoyals: { QUEENS_ARMY: 1, KINGS_ARMY: 2 } };
  assert.deepStrictEqual(getGameStatus(queensHalf), {
    over: true,
    winnerSide: QUEENS_ARMY,
    outcome: 'HALF_VICTORY',
  });

  const kingsFull = { ...base, capturedRoyals: { QUEENS_ARMY: 2, KINGS_ARMY: 0 } };
  assert.deepStrictEqual(getGameStatus(kingsFull), {
    over: true,
    winnerSide: KINGS_ARMY,
    outcome: 'FULL_VICTORY',
  });

  const kingsHalf = { ...base, capturedRoyals: { QUEENS_ARMY: 2, KINGS_ARMY: 1 } };
  assert.deepStrictEqual(getGameStatus(kingsHalf), {
    over: true,
    winnerSide: KINGS_ARMY,
    outcome: 'HALF_VICTORY',
  });

  const ongoing = { ...base, capturedRoyals: { QUEENS_ARMY: 0, KINGS_ARMY: 0 } };
  assert.deepStrictEqual(getGameStatus(ongoing), { over: false });
});