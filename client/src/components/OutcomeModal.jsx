// client/src/components/OutcomeModal.jsx
export default function OutcomeModal({
  mySide,
  winnerSide,
  outcome,
  rematchWaiting,
  onRematch,
  onHome,
}) {
  const won = winnerSide === mySide;

  let title = 'Defeat';
  let subtitle = 'Both of your royals were captured.';

  if (won) {
    if (outcome === 'FULL_VICTORY') {
      title = 'Full Victory';
      subtitle = 'Both opposing royals captured.';
    } else if (outcome === 'HALF_VICTORY') {
      title = 'Half Victory';
      subtitle = 'Both opposing royals captured — but you lost one of your own.';
    } else {
      title = 'Victory';
      subtitle = 'Both opposing royals captured.';
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-6">
      <div className="w-full max-w-md rounded-2xl border border-accentPink/35 bg-card p-6 shadow-[0_0_60px_rgba(244,167,216,0.12)]">
        <p className="text-[11px] tracking-[0.3em] text-accentPink/80">
          MATCH COMPLETE
        </p>
        <h2 className="mt-2 font-serif text-3xl text-white">{title}</h2>
        <p className="mt-3 text-sm leading-relaxed text-white/60">{subtitle}</p>

        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            onClick={onRematch}
            disabled={rematchWaiting}
            className="w-full rounded-xl bg-accentPink px-4 py-3 text-sm font-semibold text-[#120e1f] transition-colors hover:bg-accentPinkDark disabled:cursor-not-allowed disabled:opacity-60"
          >
            {rematchWaiting ? 'Waiting for opponent…' : 'Rematch'}
          </button>

          <button
            type="button"
            onClick={onHome}
            className="w-full rounded-xl border border-borderPurple px-4 py-3 text-sm font-semibold text-white/75 transition-colors hover:border-accentPink hover:text-accentPink"
          >
            Return to Home
          </button>
        </div>
      </div>
    </div>
  );
}