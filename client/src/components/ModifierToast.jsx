// client/src/components/ModifierToast.jsx
import { useEffect } from 'react';

const MESSAGES = {
  ENRAGED_KING:
    'A King is enraged! The surviving King moves like a Queen.',
  HEARTBROKEN_QUEEN:
    "A Queen is heartbroken! The surviving Queen's range is halved.",
};

export default function ModifierToast({ type, onDone }) {
  useEffect(() => {
    if (!type) return undefined;

    const timer = window.setTimeout(() => {
      if (typeof onDone === 'function') onDone();
    }, 3000);

    return () => window.clearTimeout(timer);
  }, [type]);

  if (!type || !MESSAGES[type]) return null;

  return (
    <div className="fixed left-1/2 top-4 z-50 w-[min(92vw,560px)] -translate-x-1/2 rounded-xl border border-accentPink/40 bg-card px-4 py-3 text-center text-sm text-white/90 shadow-[0_0_30px_rgba(244,167,216,0.18)]">
      {MESSAGES[type]}
    </div>
  );
}