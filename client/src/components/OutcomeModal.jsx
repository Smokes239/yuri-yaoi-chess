// client/src/components/OutcomeModal.jsx
import React from 'react';

export default function OutcomeModal({ gameOver, mySide, rematchPending, onRematch, onHome }) {
  if (!gameOver) return null;

    const isWinner = gameOver.winnerSide === mySide;
  let title = 'Defeat';
  let subtitle = 'Both of your royals were captured.';

  if (isWinner) {
    if (gameOver.outcome === 'HALF_VICTORY') {
      title = 'Half Victory';
      subtitle = 'Both opposing royals captured — but you lost one of your own.';
    } else {
      title = 'Full Victory';
      subtitle = 'Both opposing royals captured.';
    }
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(8, 4, 16, 0.82)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 900,
        padding: 24,
      }}
    >
      <div
        style={{
          background: '#221930',
          border: '1px solid #f4a7d8',
          borderRadius: 20,
          padding: 40,
          maxWidth: 440,
          width: '100%',
          textAlign: 'center',
          boxShadow: '0 20px 60px rgba(244,167,216,0.25)',
        }}
      >
        <div style={{ fontSize: 44, marginBottom: 12 }}>
          {isWinner ? '♛' : '♚'}
        </div>
        <h2
          style={{
            margin: 0,
            fontSize: 32,
            fontWeight: 700,
            color: isWinner ? '#f4a7d8' : '#c9b8e0',
            fontFamily: 'Georgia, serif',
          }}
        >
          {title}
        </h2>
        <p style={{ marginTop: 12, fontSize: 15, color: '#c9b8e0', lineHeight: 1.5 }}>
          {subtitle}
        </p>

        <button
          type="button"
          onClick={onRematch}
          disabled={rematchPending}
          style={{
            marginTop: 28,
            width: '100%',
            background: rematchPending ? '#2c203b' : '#f4a7d8',
            color: rematchPending ? '#9b89b3' : '#24112f',
            border: 'none',
            borderRadius: 12,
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
            color: '#f4a7d8',
            border: '1px solid #f4a7d8',
            borderRadius: 12,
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