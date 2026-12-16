// client/src/components/OutcomeModal.jsx
import React from 'react';

export default function OutcomeModal({ gameOver, mySide, rematchPending, onRematch, onHome }) {
  if (!gameOver) return null;

  const isWinner = gameOver.winnerSide === mySide;
  const isTimeout = gameOver.reason === 'timeout';

  let title = 'Defeat';
  let subtitle = isTimeout
    ? 'You ran out of time.'
    : 'Both of your royals were captured.';

  if (isWinner) {
    if (gameOver.outcome === 'HALF_VICTORY') {
      title = 'Half Victory';
      subtitle = isTimeout
        ? 'Opponent ran out of time — but you had already lost one of your own royals.'
        : 'Both opposing royals captured — but you lost one of your own.';
    } else {
      title = 'Full Victory';
      subtitle = isTimeout
        ? 'Opponent ran out of time.'
        : 'Both opposing royals captured.';
    }
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(18, 17, 16, 0.82)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 900,
        padding: 24,
      }}
    >
      <div
        style={{
          background: '#312e2b',
          border: '1px solid #4a4744',
          borderRadius: 16,
          padding: 40,
          maxWidth: 440,
          width: '100%',
          textAlign: 'center',
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.6)',
        }}
      >
        <div style={{ fontSize: 44, marginBottom: 12, color: isWinner ? '#81b64c' : '#b8b6b4' }}>
          {isWinner ? '♛' : '♚'}
        </div>
        <h2
          style={{
            margin: 0,
            fontSize: 32,
            fontWeight: 700,
            color: isWinner ? '#81b64c' : '#e8e6e3',
            fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
          }}
        >
          {title}
        </h2>
        <p style={{ marginTop: 12, fontSize: 15, color: '#b8b6b4', lineHeight: 1.5 }}>
          {subtitle}
        </p>

        <button
          type="button"
          onClick={onRematch}
          disabled={rematchPending}
          style={{
            marginTop: 28,
            width: '100%',
            background: rematchPending ? '#3d3b38' : '#81b64c',
            color: rematchPending ? '#8b8987' : '#ffffff',
            border: 'none',
            borderRadius: 10,
            padding: '14px 20px',
            fontWeight: 700,
            fontSize: 15,
            cursor: rematchPending ? 'not-allowed' : 'pointer',
          }}
        >
          {rematchPending ? 'Waiting for opponent…' : 'Rematch'}
        </button>

        <button
          type="button"
          onClick={onHome}
          style={{
            marginTop: 12,
            width: '100%',
            background: 'transparent',
            color: '#d5d3d0',
            border: '1px solid #4a4744',
            borderRadius: 10,
            padding: '14px 20px',
            fontWeight: 700,
            fontSize: 15,
            cursor: 'pointer',
          }}
        >
          Return to Home
        </button>
      </div>
    </div>
  );
}