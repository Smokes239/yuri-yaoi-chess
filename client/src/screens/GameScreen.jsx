// client/src/screens/GameScreen.jsx
import React, { useEffect, useRef, useState } from 'react';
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

function armyDot(side) {
  return side === 'kings' ? '#2f2c29' : '#f8f7f4';
}

function toEngineSide(side) {
  if (side === 'queens') return 'QUEENS_ARMY';
  if (side === 'kings') return 'KINGS_ARMY';
  return null;
}

function formatClock(ms) {
  const totalSeconds = Math.max(0, Math.ceil((ms || 0) / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

function ClockBox({ title, subtitle, ms, active, timeControl, hasClocks }) {
  return (
    <div
      style={{
        width: 118,
        background: active ? '#312e2b' : '#2b2926',
        border: `1px solid ${active ? '#81b64c' : '#3d3b38'}`,
        borderRadius: 10,
        padding: '10px 12px',
        boxShadow: active ? '0 0 18px rgba(129, 182, 76, 0.18)' : 'none',
        transition: 'border-color 120ms ease, background 120ms ease',
      }}
    >
      <div
        style={{
          fontSize: 10,
          letterSpacing: '0.16em',
          color: '#9c9a97',
          marginBottom: 4,
        }}
      >
        {title}
      </div>
      <div
        style={{
          fontSize: 20,
          fontWeight: 700,
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
          color: active ? '#ffffff' : '#e8e6e3',
          lineHeight: 1.1,
        }}
      >
        {hasClocks ? formatClock(ms) : '--:--'}
      </div>
      <div
        style={{
          fontSize: 10,
          color: '#8b8987',
          marginTop: 4,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {subtitle}
      </div>
      {timeControl?.label && (
        <div style={{ fontSize: 10, color: '#81b64c', marginTop: 2 }}>
          {timeControl.label}
        </div>
      )}
    </div>
  );
}

function formatMoveCoordinate(entry) {
  if (!entry) return '';
  const sep = entry.capturedCode ? 'x' : '-';
  let s = `${entry.from}${sep}${entry.to}`;
  if (entry.promotionCode) s += `=${entry.promotionCode}`;
  return s;
}

function MoveHistory({ moves }) {
  const scrollRef = useRef(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [moves.length]);

  const rows = [];
  let currentRow = null;
  for (const mv of moves) {
    if (mv.side === 'queens') {
      currentRow = { number: rows.length + 1, white: mv, black: null };
      rows.push(currentRow);
    } else if (mv.side === 'kings') {
      if (currentRow && !currentRow.black) {
        currentRow.black = mv;
      } else {
        currentRow = { number: rows.length + 1, white: null, black: mv };
        rows.push(currentRow);
      }
    } else {
      if (currentRow && !currentRow.black) {
        currentRow.black = mv;
      } else {
        currentRow = { number: rows.length + 1, white: mv, black: null };
        rows.push(currentRow);
      }
    }
  }

  return (
    <div
      ref={scrollRef}
      style={{
        width: 118,
        maxHeight: 240,
        minHeight: 0,
        overflowY: 'auto',
        overflowX: 'hidden',
        background: '#2b2926',
        border: '1px solid #3d3b38',
        borderRadius: 10,
        padding: '8px 8px',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
        boxSizing: 'border-box',
      }}
    >
      {rows.length === 0 ? (
        <div style={{ fontSize: 10, color: '#6f6d6a', textAlign: 'center' }}>
          No moves yet
        </div>
      ) : (
        rows.map((row) => (
          <div
            key={row.number}
            style={{
              fontSize: 10,
              lineHeight: 1.5,
              color: '#e8e6e3',
              whiteSpace: 'nowrap',
            }}
          >
            <span style={{ color: '#8b8987' }}>{row.number}.</span>{' '}
            <span>{row.white ? formatMoveCoordinate(row.white) : ''}</span>{' '}
            <span>{row.black ? formatMoveCoordinate(row.black) : ''}</span>
          </div>
        ))
      )}
    </div>
  );
}

export default function GameScreen({
  roomCode,
  mySide,
  opponentSide,
  state,
  displayBoard,
  selectedSquare,
  legalMoves,
  lastMove,
  enragedSquare,
  heartbrokenSquare,
  premoves,
  premoveSelected,
  premoveLegalMoves,
  onSquareClick,
  onPremoveCancel,
  onCopyLink,
  statusLine,
  myTurn,
  modifierToast,
  gameOver,
  rematchPending,
  onRematch,
  onHome,
  clocks,
  timeControl,
  moveHistory,
}) {
  const board = displayBoard ?? state?.board;

  const [liveClocks, setLiveClocks] = useState({
    QUEENS_ARMY: 0,
    KINGS_ARMY: 0,
  });

  useEffect(() => {
    if (!clocks) {
      setLiveClocks({ QUEENS_ARMY: 0, KINGS_ARMY: 0 });
      return undefined;
    }

    const base = {
      QUEENS_ARMY: Number(clocks.QUEENS_ARMY || 0),
      KINGS_ARMY: Number(clocks.KINGS_ARMY || 0),
    };

    setLiveClocks(base);

    const running = clocks.runningSide;
    if (!running) return undefined;

    const startedAt = Date.now();
    const id = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      setLiveClocks({
        QUEENS_ARMY: Math.max(
          0,
          base.QUEENS_ARMY - (running === 'QUEENS_ARMY' ? elapsed : 0)
        ),
        KINGS_ARMY: Math.max(
          0,
          base.KINGS_ARMY - (running === 'KINGS_ARMY' ? elapsed : 0)
        ),
      });
    }, 100);

    return () => window.clearInterval(id);
  }, [clocks]);

  const myEngineSide = toEngineSide(mySide);
  const opponentEngineSide = toEngineSide(opponentSide);
  const runningSide = clocks?.runningSide || null;
  const hasClocks = !!clocks;

  return (
    <div style={{ background: '#262421', minHeight: '100vh', color: '#e8e6e3', padding: '24px 32px' }}>
      <div style={{ maxWidth: 1180, margin: '0 auto', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 360px', gap: 24, alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={barStyle}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span
                style={{
                  ...dotStyle,
                  background: armyDot(opponentSide),
                  border: '1px solid #8b8987',
                }}
              />
              <div>
                <div style={smallLabel}>OPPONENT</div>
                <div style={{ fontSize: 14, color: '#e8e6e3' }}>
                  {armyName(opponentSide)} · {armyColor(opponentSide)}
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'stretch', gap: 16, padding: '8px 0' }}>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 12,
                padding: '4px 0',
              }}
            >
              <ClockBox
                title={armyColor(opponentSide).toUpperCase()}
                subtitle={armyName(opponentSide)}
                ms={opponentEngineSide ? liveClocks[opponentEngineSide] : 0}
                active={!!opponentEngineSide && runningSide === opponentEngineSide}
                timeControl={timeControl}
                hasClocks={hasClocks}
              />
              <MoveHistory moves={moveHistory || []} />
              <ClockBox
                title={armyColor(mySide).toUpperCase()}
                subtitle={armyName(mySide)}
                ms={myEngineSide ? liveClocks[myEngineSide] : 0}
                active={!!myEngineSide && runningSide === myEngineSide}
                timeControl={timeControl}
                hasClocks={hasClocks}
              />
            </div>

            <Board
              board={board}
              selectedSquare={selectedSquare}
              legalMoves={legalMoves}
              lastMove={lastMove}
              enragedSquare={enragedSquare}
              heartbrokenSquare={heartbrokenSquare}
              premoves={premoves}
              premoveSelected={premoveSelected}
              premoveLegalMoves={premoveLegalMoves}
              onSquareClick={onSquareClick}
              onPremoveCancel={onPremoveCancel}
              orientation={mySide}
              mySide={mySide}
            />
          </div>

          <div style={{ minHeight: 20, fontSize: 13, color: '#a3a2a0', padding: '0 4px', textAlign: 'center' }}>
            {statusLine}
          </div>

          {premoves && premoves.length > 0 && (
            <div style={{ fontSize: 12, color: '#e08a8a', padding: '0 4px', textAlign: 'center' }}>
              {premoves.length} premove{premoves.length > 1 ? 's' : ''} queued — right-click the board to cancel
            </div>
          )}

          <div style={{ ...barStyle, justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span
                style={{
                  ...dotStyle,
                  background: armyDot(mySide),
                  border: '1px solid #8b8987',
                }}
              />
              <div>
                <div style={smallLabel}>YOU</div>
                <div style={{ fontSize: 14, color: '#e8e6e3' }}>
                  {armyName(mySide)} · {armyColor(mySide)}
                </div>
              </div>
            </div>
            <span
              style={{
                background: myTurn ? '#81b64c' : '#3d3b38',
                color: myTurn ? '#ffffff' : '#b8b6b4',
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
  background: '#2b2926',
  border: '1px solid #3d3b38',
  borderRadius: 10,
  padding: '14px 20px',
};

const dotStyle = {
  width: 12,
  height: 12,
  borderRadius: '50%',
  display: 'inline-block',
  flexShrink: 0,
};

const smallLabel = {
  fontSize: 10,
  letterSpacing: '0.1em',
  color: '#9c9a97',
  marginBottom: 3,
};