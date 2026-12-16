// client/src/screens/GameScreen.jsx
import React from 'react';
import Board from '../components/Board';
import Sidebar from '../components/Sidebar';
import OutcomeModal from '../components/OutcomeModal';
import ModifierToast from '../components/ModifierToast';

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
  modifierToast,
  gameOver,
  rematchPending,
  onRematch,
  onHome,
}) {
  const board = state?.board;

  return (
    <div style={{ background: '#140f1e', minHeight: '100vh', color: '#f4eefc', padding: '24px 32px' }}>
      <div style={{ maxWidth: 1180, margin: '0 auto', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 360px', gap: 24, alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={barStyle}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ ...dotStyle, background: opponentSide === 'kings' ? '#221533' : '#f7f2ff', border: '1px solid #b895d6' }} />
              <div>
                <div style={smallLabel}>OPPONENT</div>
                <div style={{ fontSize: 14 }}>{armyName(opponentSide)} · {armyColor(opponentSide)}</div>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', padding: '8px 0' }}>
            <Board
              board={board}
              selectedSquare={selectedSquare}
              legalMoves={legalMoves}
              lastMove={lastMove}
              enragedSquare={enragedSquare}
              heartbrokenSquare={heartbrokenSquare}
              onSquareClick={onSquareClick}
              orientation={mySide}
            />
          </div>

          <div style={{ minHeight: 20, fontSize: 13, color: '#a896bf', padding: '0 4px', textAlign: 'center' }}>
            {statusLine}
          </div>

          <div style={{ ...barStyle, justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ ...dotStyle, background: mySide === 'kings' ? '#221533' : '#f7f2ff', border: '1px solid #b895d6' }} />
              <div>
                <div style={smallLabel}>YOU</div>
                <div style={{ fontSize: 14 }}>{armyName(mySide)} · {armyColor(mySide)}</div>
              </div>
            </div>
            <span style={{
              background: myTurn ? '#f4a7d8' : '#2c203b',
              color: myTurn ? '#24112f' : '#d9c9ea',
              fontWeight: 700,
              fontSize: 11,
              letterSpacing: '0.08em',
              padding: '6px 14px',
              borderRadius: 999,
            }}>
              {myTurn ? 'YOUR TURN' : "OPPONENT'S TURN"}
            </span>
          </div>
        </div>

        <Sidebar state={state} roomCode={roomCode} onCopyLink={onCopyLink} />
      </div>

      <ModifierToast toast={modifierToast} />
      {gameOver && (
        <OutcomeModal
          gameOver={gameOver}
          mySide={mySide}
          rematchPending={rematchPending}
          onRematch={onRematch}
          onHome={onHome}
        />
      )}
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