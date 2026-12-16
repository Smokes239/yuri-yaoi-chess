// shared/engine.test.js
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createInitialState,
  getLegalMoves,
  applyMove,
  getGameStatus,
  getTimeoutStatus,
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

test('initial placement: all 32 pieces on correct standard squares', () => {
  const state = createInitialState();

  const expected = {
    a1: 'WN', b1: 'WN', c1: 'WN', d1: 'QB', e1: 'QW', f1: 'WN', g1: 'WN', h1: 'WN',
    a2: 'WP', b2: 'WP', c2: 'WP', d2: 'WP', e2: 'WP', f2: 'WP', g2: 'WP', h2: 'WP',
    a7: 'BP', b7: 'BP', c7: 'BP', d7: 'BP', e7: 'BP', f7: 'BP', g7: 'BP', h7: 'BP',
    a8: 'BR', b8: 'BR', c8: 'BR', d8: 'KB', e8: 'KW', f8: 'BR', g8: 'BR', h8: 'BR',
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
  const state = makeState({ a2: 'WN' });
  const moves = getLegalMoves(state, 'a2').sort();
  assert.deepStrictEqual(moves, ['b4', 'c1', 'c3']);
});

test('pawn direction: WP moves toward rank 8, BP moves toward rank 1', () => {
  const state = createInitialState();

  assert.deepStrictEqual(getLegalMoves(state, 'b2').sort(), ['b3', 'b4']);
  assert.deepStrictEqual(getLegalMoves(state, 'g7').sort(), ['g5', 'g6']);
});

test('promotion: WP requires WN on rank 8, BP requires BR on rank 1', () => {
  const wpState = makeState({ g7: 'WP' });
  assert.throws(() => applyMove(wpState, 'g7', 'g8'));
  assert.throws(() => applyMove(wpState, 'g7', 'g8', 'BR'));
  const afterWP = applyMove(wpState, 'g7', 'g8', 'WN');
  assert.equal(afterWP.board.g8, 'WN');
  assert.equal(afterWP.board.g7, undefined);

  const bpState = makeState({ b2: 'BP' });
  assert.throws(() => applyMove(bpState, 'b2', 'b1'));
  assert.throws(() => applyMove(bpState, 'b2', 'b1', 'WN'));
  const afterBP = applyMove(bpState, 'b2', 'b1', 'BR');
  assert.equal(afterBP.board.b1, 'BR');
  assert.equal(afterBP.board.b2, undefined);

  const normalState = makeState({ b2: 'WP' });
  const moved = applyMove(normalState, 'b2', 'b3');
  assert.equal(moved.board.b3, 'WP');
});

test('enraged king: capturing a king activates it; survivor gains queen-like range', () => {
  const before = makeState({ e4: 'KW', d4: 'KB', d5: 'QW' });

  const kingMovesBefore = getLegalMoves(before, 'e4');
  assert.ok(!kingMovesBefore.includes('h4'), 'king should not reach h4 before enrage');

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

test('timeout: loser loses immediately; winner gets full or half victory', () => {
  const base = makeState({});

  // Queens' Army times out; Kings' Army wins.
  assert.deepStrictEqual(
    getTimeoutStatus(
      { ...base, capturedRoyals: { QUEENS_ARMY: 0, KINGS_ARMY: 0 } },
      QUEENS_ARMY
    ),
    {
      over: true,
      winnerSide: KINGS_ARMY,
      outcome: 'FULL_VICTORY',
      reason: 'timeout',
    }
  );

  // Kings' Army already lost one royal, so timeout win is only half victory.
  assert.deepStrictEqual(
    getTimeoutStatus(
      { ...base, capturedRoyals: { QUEENS_ARMY: 0, KINGS_ARMY: 1 } },
      QUEENS_ARMY
    ),
    {
      over: true,
      winnerSide: KINGS_ARMY,
      outcome: 'HALF_VICTORY',
      reason: 'timeout',
    }
  );

  // Kings' Army times out; Queens' Army wins.
  assert.deepStrictEqual(
    getTimeoutStatus(
      { ...base, capturedRoyals: { QUEENS_ARMY: 0, KINGS_ARMY: 0 } },
      KINGS_ARMY
    ),
    {
      over: true,
      winnerSide: QUEENS_ARMY,
      outcome: 'FULL_VICTORY',
      reason: 'timeout',
    }
  );

  // Queens' Army already lost one royal, so timeout win is only half victory.
  assert.deepStrictEqual(
    getTimeoutStatus(
      { ...base, capturedRoyals: { QUEENS_ARMY: 1, KINGS_ARMY: 0 } },
      KINGS_ARMY
    ),
    {
      over: true,
      winnerSide: QUEENS_ARMY,
      outcome: 'HALF_VICTORY',
      reason: 'timeout',
    }
  );
});