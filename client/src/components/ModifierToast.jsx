// client/src/components/ModifierToast.jsx
import React from 'react';

const MESSAGES = {
  ENRAGED_KING: 'A King is enraged! The surviving King moves like a Queen.',
  HEARTBROKEN_QUEEN: "A Queen is heartbroken! The surviving Queen's range is halved.",
};

export default function ModifierToast({ toast }) {
  if (!toast) return null;
  const text = MESSAGES[toast.type];
  if (!text) return null;

  return (
    <div
      style={{
        position: 'fixed',
        top: 24,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 1000,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          background: 'linear-gradient(135deg, #3a1d4d 0%, #4a2361 100%)',
          border: '1px solid #f4a7d8',
          borderRadius: 14,
          padding: '14px 24px',
          color: '#f4eefc',
          fontSize: 14,
          fontWeight: 600,
          boxShadow: '0 8px 32px rgba(244,167,216,0.35), 0 0 60px rgba(244,167,216,0.15)',
          textAlign: 'center',
          maxWidth: 420,
        }}
      >
        {text}
      </div>
    </div>
  );
}