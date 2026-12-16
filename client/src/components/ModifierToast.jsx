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

  const isEnraged = toast.type === 'ENRAGED_KING';
  const accent = isEnraged ? '#ffb347' : '#ff8fb8';
  const glow = isEnraged ? 'rgba(255, 179, 71, 0.32)' : 'rgba(255, 143, 184, 0.32)';
  const bg = isEnraged
    ? 'linear-gradient(135deg, #3a2a1d 0%, #2b2118 100%)'
    : 'linear-gradient(135deg, #3a1f2a 0%, #2b181f 100%)';
  const textColor = isEnraged ? '#ffe8cc' : '#ffe0ec';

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
          background: bg,
          border: `1px solid ${accent}`,
          borderRadius: 12,
          padding: '14px 24px',
          color: textColor,
          fontSize: 14,
          fontWeight: 600,
          boxShadow: `0 8px 32px ${glow}, 0 0 60px rgba(0,0,0,0.35)`,
          textAlign: 'center',
          maxWidth: 420,
        }}
      >
        {text}
      </div>
    </div>
  );
}