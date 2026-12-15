// client/src/screens/GameScreen.jsx
import React, { useMemo } from 'react';
import Board from '../components/Board';

function countCodes(board, codes) {
  let n = 0;
  if (Array.isArray(board)) {
    for (const row of board) for (const c of row) if (codes.includes(c)) n++;
  } else if (board) {
    for (const c of Object.values(board)) if (codes.includes(c)) n++;
  }
  return n;
}

function royalStatus(key, n) {
  if (n >= 2) return key === 'queens' ? 'both queens in play' : 'both kings in play';
  if (n === 1)
    return key === 'queens' ? '1 remaining · heartbroken' : '1 remaining · enraged';
  return 'captured';
}

function armyName(side) {
  return side === 'queens' ? "Queens' Army" : "Kings' Army";
}

function armyColor(side) {
  return side === 'queens' ? 'White' : 'Black';
}

export default function GameScreen({
  roomCode,
  mySide,
  opponentSide,
  state,
  selectedSquare,
  legalMoves,
  lastMove,
  enragedSquare,
  heartbrokenSquare,
  onSquareClick,
  onCopyLink,
  statusLine,
  myTurn,
}) {
  const board = state?.board;

  const queensInPlay = useMemo(() => countCodes(board, ['QW', 'QB']), [board]);
  const kingsInPlay = useMemo(() => countCodes(board, ['KW', 'KB']), [board]);

  const handleCopy = () => {
    if (typeof onCopyLink === 'function') {
      onCopyLink();
      return;
    }
    if (navigator.clipboard && roomCode) {
      navigator.clipboard.writeText(`${window.location.origin}/?room=${roomCode}`);
    }
  };

  return (
    <div
      style={{
        background: '#140f1e',
        minHeight: '100vh',
        color: '#f4eefc',
        padding: '24px 32px',
      }}
    >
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
              <span
                style={{
                  ...dotStyle,
                  background: opponentSide === 'kings' ? '#221533' : '#f7f2ff',
                  border: '1px solid #b895d6',
                }}
              />
              <div>
                <div style={smallLabel}>OPPONENT</div>
                <div style={{ fontSize: 14 }}>
                  {armyName(opponentSide)} · {armyColor(opponentSide)}
                </div>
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
              onSquareClick={onSquareClick}
            />
          </div>

          {/* Status line */}
          <div
            style={{
              minHeight: 20,
              fontSize: 13,
              color: '#a896bf',
              padding: '0 4px',
              textAlign: 'center',
            }}
          >
            {statusLine}
          </div>

          {/* You bar */}
          <div style={{ ...barStyle, justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span
                style={{
                  ...dotStyle,
                  background: mySide === 'kings' ? '#221533' : '#f7f2ff',
                  border: '1px solid #b895d6',
                }}
              />
              <div>
                <div style={smallLabel}>YOU</div>
                <div style={{ fontSize: 14 }}>
                  {armyName(mySide)} · {armyColor(mySide)}
                </div>
              </div>
            </div>
            <span
              style={{
                background: myTurn ? '#f4a7d8' : '#2c203b',
                color: myTurn ? '#24112f' : '#d9c9ea',
                fontWeight: 700,
                fontSize: 11,
                letterSpacing: '0.08em',
                padding: '6px 14px',
                borderRadius: 999,
              }}
            >
              {myTurn ? 'YOUR TURN' : "OPPONENT'S TURN"}
            </span>
          </div>
        </div>

        {/* RIGHT SIDEBAR */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Private Match */}
          <div style={cardStyle}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <h2 style={cardTitle}>Private Match</h2>
              <span style={{ color: '#f4a7d8', fontSize: 16 }}>◇</span>
            </div>
            <p style={cardSub}>Play with a friend</p>
            <p style={{ ...cardSub, marginTop: 2 }}>
              Share this room to invite them.
            </p>

            <div style={roomBox}>
              <span
                style={{ fontSize: 10, letterSpacing: '0.12em', color: '#9b89b3' }}
              >
                ROOM
              </span>
              <span
                style={{
                  fontSize: 16,
                  fontWeight: 700,
                  letterSpacing: '0.15em',
                }}
              >
                {(roomCode || '····').split('').join(' ')}
              </span>
            </div>

            <button type="button" onClick={handleCopy} style={pinkButton}>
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
                Queens' Army · White ·{' '}
                {royalStatus('queens', queensInPlay)}
              </div>
              <span style={pill}>{queensInPlay} / 2</span>
            </div>

            <div style={{ ...trackerRow, marginTop: 10 }}>
              <span style={{ color: '#b895d6', marginRight: 8 }}>♚</span>
              <div style={{ flex: 1, fontSize: 13, lineHeight: 1.35 }}>
                Kings' Army · Black ·{' '}
                {royalStatus('kings', kingsInPlay)}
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
                  <div style={{ fontWeight: 600, fontSize: 14 }}>
                    Enraged King
                  </div>
                  <div
                    style={{
                      fontSize: 12.5,
                      color: '#a896bf',
                      marginTop: 2,
                      lineHeight: 1.4,
                    }}
                  >
                    When the Queens' Army captures a king, the surviving king
                    can move and capture like a queen.
                  </div>
                </div>
              </div>
            </div>

            <div style={{ marginTop: 14 }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'baseline' }}>
                <span style={ruleNum}>02</span>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>
                    Heartbroken Queen
                  </div>
                  <div
                    style={{
                      fontSize: 12.5,
                      color: '#a896bf',
                      marginTop: 2,
                      lineHeight: 1.4,
                    }}
                  >
                    When the Kings' Army captures a queen, the surviving queen
                    moves and captures at half her usual range.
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