import React, { useMemo, useState, useCallback } from 'react';
import Board from '../components/Board';
import * as Engine from '@engine';

const { getLegalMoves } = Engine;

// Fallback 32-piece setup:
// a-row: 6 knights + 2 queens (cols 4 & 5)
// b-row: 8 white pawns
// g-row: 8 black pawns
// h-row: 6 rooks + 2 kings (cols 4 & 5)
const FALLBACK_BOARD = {
  a1: 'WN', a2: 'WN', a3: 'WN', a4: 'QW', a5: 'QB', a6: 'WN', a7: 'WN', a8: 'WN',
  b1: 'WP', b2: 'WP', b3: 'WP', b4: 'WP', b5: 'WP', b6: 'WP', b7: 'WP', b8: 'WP',
  g1: 'BP', g2: 'BP', g3: 'BP', g4: 'BP', g5: 'BP', g6: 'BP', g7: 'BP', g8: 'BP',
  h1: 'BR', h2: 'BR', h3: 'BR', h4: 'KW', h5: 'KB', h6: 'BR', h7: 'BR', h8: 'BR',
};

function createInitialState() {
  if (typeof Engine.createInitialState === 'function') return Engine.createInitialState();
  if (typeof Engine.getInitialState === 'function') return Engine.getInitialState();
  if (Engine.initialState) return Engine.initialState;
  if (Engine.INITIAL_STATE) return Engine.INITIAL_STATE;
  return {
    board: { ...FALLBACK_BOARD },
    turn: 'white',
  };
}

function getPiece(board, sq) {
  if (!board) return null;
  if (Array.isArray(board)) {
    const r = sq.charCodeAt(0) - 97;
    const c = parseInt(sq[1], 10) - 1;
    return board[r]?.[c] ?? null;
  }
  return board[sq] ?? null;
}

function setPiece(board, from, to, code) {
  if (Array.isArray(board)) {
    const next = board.map((row) => row.slice());
    const fr = from.charCodeAt(0) - 97;
    const fc = parseInt(from[1], 10) - 1;
    const tr = to.charCodeAt(0) - 97;
    const tc = parseInt(to[1], 10) - 1;
    next[tr][tc] = code;
    next[fr][fc] = null;
    return next;
  }
  return { ...board, [to]: code, [from]: null };
}

function countCodes(board, codes) {
  let n = 0;
  if (Array.isArray(board)) {
    for (const row of board) for (const c of row) if (codes.includes(c)) n++;
  } else if (board) {
    for (const c of Object.values(board)) if (codes.includes(c)) n++;
  }
  return n;
}

export default function GameScreen() {
  const [state, setState] = useState(createInitialState);
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [legalMoves, setLegalMoves] = useState([]);
  const [lastMove, setLastMove] = useState(null);
  const [roomCode] = useState('WL2R');

  const board = state.board;

  const queensInPlay = useMemo(() => countCodes(board, ['QW', 'QB']), [board]);
  const kingsInPlay = useMemo(() => countCodes(board, ['KW', 'KB']), [board]);

  const handleSquareClick = useCallback(
    (square) => {
      if (selectedSquare && legalMoves.includes(square)) {
        const code = getPiece(board, selectedSquare);
        const nextBoard = setPiece(board, selectedSquare, square, code);
        const nextState = { ...state, board: nextBoard };
        setState(nextState);
        setLastMove({ from: selectedSquare, to: square });
        setSelectedSquare(null);
        setLegalMoves([]);
        return;
      }

      if (getPiece(board, square)) {
        setSelectedSquare(square);
        try {
          const moves = getLegalMoves(state, square) || [];
          setLegalMoves(moves);
        } catch {
          setLegalMoves([]);
        }
      } else {
        setSelectedSquare(null);
        setLegalMoves([]);
      }
    },
    [board, selectedSquare, legalMoves, state]
  );

  const enragedSquare = state.enragedSquare ?? null;
  const heartbrokenSquare = state.heartbrokenSquare ?? null;

  return (
    <div style={{ background: '#140f1e', minHeight: '100vh', color: '#f4eefc', padding: '24px 32px' }}>
      <div
        style={{
          maxWidth: 1180,
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) 360px',
          gap: 24,
          alignItems: 'start',
        }}
      >
        {/* LEFT COLUMN */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Opponent bar */}
          <div style={barStyle}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={dotStyle} />
              <div>
                <div style={smallLabel}>OPPONENT</div>
                <div style={{ fontSize: 14 }}>Kings' Army · Black</div>
              </div>
            </div>
          </div>

          {/* Board */}
          <div style={{ display: 'flex', justifyContent: 'center', padding: '8px 0' }}>
            <Board
              board={board}
              selectedSquare={selectedSquare}
              legalMoves={legalMoves}
              lastMove={lastMove}
              enragedSquare={enragedSquare}
              heartbrokenSquare={heartbrokenSquare}
              onSquareClick={handleSquareClick}
            />
          </div>

          {/* You bar */}
          <div style={{ ...barStyle, justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={dotStyle} />
              <div>
                <div style={smallLabel}>YOU</div>
                <div style={{ fontSize: 14 }}>Queens' Army · White</div>
              </div>
            </div>
            <span
              style={{
                background: '#f4a7d8',
                color: '#24112f',
                fontWeight: 700,
                fontSize: 11,
                letterSpacing: '0.08em',
                padding: '6px 14px',
                borderRadius: 999,
              }}
            >
              YOUR TURN
            </span>
          </div>
        </div>

        {/* RIGHT SIDEBAR */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Private Match */}
          <div style={cardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={cardTitle}>Private Match</h2>
              <span style={{ color: '#f4a7d8', fontSize: 16 }}>◇</span>
            </div>
            <p style={cardSub}>Play with a friend</p>
            <p style={{ ...cardSub, marginTop: 2 }}>Share this room to invite them.</p>

            <div style={roomBox}>
              <span style={{ fontSize: 10, letterSpacing: '0.12em', color: '#9b89b3' }}>ROOM</span>
              <span style={{ fontSize: 16, fontWeight: 700, letterSpacing: '0.15em' }}>
                {roomCode.split('').join(' ')}
              </span>
            </div>

            <button
              type="button"
              onClick={() => navigator.clipboard?.writeText(window.location.href)}
              style={pinkButton}
            >
              Copy invite link
            </button>
          </div>

          {/* Crown Tracker */}
          <div style={cardStyle}>
            <h2 style={cardTitle}>Crown Tracker</h2>
            <p style={cardSub}>Capture both opposing royals to win.</p>

            <div style={trackerRow}>
              <span style={{ color: '#b895d6', marginRight: 8 }}>♛</span>
              <div style={{ flex: 1, fontSize: 13, lineHeight: 1.35 }}>
                Queens' Army · White · both queens in play
              </div>
              <span style={pill}>{queensInPlay} / 2</span>
            </div>

            <div style={{ ...trackerRow, marginTop: 10 }}>
              <span style={{ color: '#b895d6', marginRight: 8 }}>♚</span>
              <div style={{ flex: 1, fontSize: 13, lineHeight: 1.35 }}>
                Kings' Army · Black · both kings in play
              </div>
              <span style={pill}>{kingsInPlay} / 2</span>
            </div>
          </div>

          {/* Variant Rules */}
          <div style={cardStyle}>
            <h2 style={cardTitle}>Variant Rules</h2>

            <div style={{ marginTop: 12 }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'baseline' }}>
                <span style={ruleNum}>01</span>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>Enraged King</div>
                  <div style={{ fontSize: 12.5, color: '#a896bf', marginTop: 2, lineHeight: 1.4 }}>
                    When the Queens' Army captures a king, the surviving king can move and capture like a queen.
                  </div>
                </div>
              </div>
            </div>

            <div style={{ marginTop: 14 }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'baseline' }}>
                <span style={ruleNum}>02</span>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>Heartbroken Queen</div>
                  <div style={{ fontSize: 12.5, color: '#a896bf', marginTop: 2, lineHeight: 1.4 }}>
                    When the Kings' Army captures a queen, the surviving queen moves and captures at half her usual range.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const barStyle = {
  display: 'flex',
  alignItems: 'center',
  background: '#221930',
  border: '1px solid #372a4a',
  borderRadius: 12,
  padding: '14px 20px',
};

const dotStyle = {
  width: 12,
  height: 12,
  borderRadius: '50%',
  background: '#f4eefc',
  display: 'inline-block',
  flexShrink: 0,
};

const smallLabel = {
  fontSize: 10,
  letterSpacing: '0.1em',
  color: '#9b89b3',
  marginBottom: 3,
};

const cardStyle = {
  background: '#221930',
  border: '1px solid #372a4a',
  borderRadius: 14,
  padding: 20,
};

const cardTitle = {
  margin: 0,
  fontSize: 17,
  fontWeight: 700,
};

const cardSub = {
  margin: '6px 0 0',
  fontSize: 12.5,
  color: '#a896bf',
};

const roomBox = {
  marginTop: 14,
  background: '#1a1226',
  border: '1px solid #372a4a',
  borderRadius: 10,
  padding: '12px 14px',
  display: 'flex',
  alignItems: 'center',
  gap: 14,
};

const pinkButton = {
  marginTop: 12,
  width: '100%',
  background: '#f4a7d8',
  color: '#24112f',
  border: 'none',
  borderRadius: 10,
  padding: '12px 16px',
  fontWeight: 700,
  fontSize: 14,
  cursor: 'pointer',
};

const trackerRow = {
  marginTop: 12,
  background: '#1a1226',
  border: '1px solid #322542',
  borderRadius: 10,
  padding: '12px 14px',
  display: 'flex',
  alignItems: 'center',
};

const pill = {
  background: '#2c203b',
  border: '1px solid #46355e',
  borderRadius: 999,
  padding: '3px 10px',
  fontSize: 12,
  color: '#d9c9ea',
};

const ruleNum = {
  color: '#f4a7d8',
  fontSize: 12,
  fontWeight: 700,
  minWidth: 20,
};