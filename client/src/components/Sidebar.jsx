// client/src/components/Sidebar.jsx
const ARMIES = [
  { key: 'queens', label: "Queens' Army", color: 'White', codes: ['QW', 'QB'] },
  { key: 'kings', label: "Kings' Army", color: 'Black', codes: ['KW', 'KB'] },
];

const RULES = [
  {
    n: '01',
    title: 'Enraged King',
    body: "When the Queens' Army captures a king, the surviving king can move and capture like a queen.",
  },
  {
    n: '02',
    title: 'Heartbroken Queen',
    body: "When the Kings' Army captures a queen, the surviving queen moves and captures at half her usual range.",
  },
  {
    n: '03',
    title: 'Pawn promotion',
    body: 'White pawns promote only to knights. Black pawns promote only to rooks.',
  },
  {
    n: '04',
    title: 'Half victory',
    body: 'Capture both opposing royals after losing one of your own to earn a half victory.',
  },
];

function DiamondIcon({ className = '' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      <path d="M12 3l7 9-7 9-7-9 7-9z" />
    </svg>
  );
}

function CrownIcon({ className = '' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      <path
        d="M4 18h16M4 18l-1-9 5 4 4-7 4 7 5-4-1 9"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

function flattenBoard(board) {
  if (!board) return null;

  if (Array.isArray(board)) {
    const out = [];
    for (const row of board) {
      if (Array.isArray(row)) {
        for (const cell of row) out.push(cell);
      } else {
        out.push(row);
      }
    }
    return out;
  }

  if (typeof board === 'object') return Object.values(board);

  return null;
}

function cellCode(cell) {
  if (!cell) return '';
  if (typeof cell === 'string') return cell.toUpperCase();
  return String(cell.code || cell.piece || cell.type || '').toUpperCase();
}

function countRoyals(board, codes) {
  const flat = flattenBoard(board);
  if (!flat) return 2;

  let n = 0;
  for (const cell of flat) {
    if (codes.includes(cellCode(cell))) n += 1;
  }
  return n;
}

function royalStatus(key, n) {
  if (n >= 2) return key === 'queens' ? 'both queens in play' : 'both kings in play';
  if (n === 1)
    return key === 'queens' ? '1 remaining · heartbroken' : '1 remaining · enraged';
  return 'captured';
}

export default function Sidebar({ state, roomCode, onCopyLink }) {
  const counts = ARMIES.reduce((acc, a) => {
    acc[a.key] = countRoyals(state?.board, a.codes);
    return acc;
  }, {});

  const handleCopy = () => {
    if (typeof onCopyLink === 'function') onCopyLink();
  };

  return (
    <aside className="flex flex-col gap-4">
      <section className="rounded-2xl border border-accentPink/30 bg-card p-5 shadow-[0_0_40px_rgba(244,167,216,0.06)]">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-lg">Private Match</h2>
          <DiamondIcon className="h-4 w-4 text-accentPink" />
        </div>
        <p className="mt-2 text-sm text-white/60">Play with a friend</p>
        <p className="text-sm text-white/45">Share this room to invite them.</p>

        <div className="mt-4 flex items-center gap-3 rounded-xl border border-borderPurple bg-cardAlt px-3 py-2.5">
          <span className="text-[10px] tracking-[0.25em] text-white/45">ROOM</span>
          <span className="font-mono text-lg tracking-[0.3em] text-white">
            {roomCode || '····'}
          </span>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="mt-3 w-full rounded-xl bg-accentPink px-4 py-2.5 text-sm font-semibold text-[#120e1f] transition-colors hover:bg-accentPinkDark"
        >
          Copy invite link
        </button>
      </section>

      <section className="rounded-2xl border border-borderPurple bg-card p-5">
        <h2 className="font-serif text-lg">Crown Tracker</h2>
        <p className="mt-1 text-sm text-white/50">
          Capture both opposing royals to win.
        </p>

        <div className="mt-4 flex flex-col gap-2">
          {ARMIES.map((a) => {
            const n = counts[a.key] ?? 2;
            return (
              <div
                key={a.key}
                className="flex items-center justify-between gap-3 rounded-xl border border-borderPurple bg-cardAlt px-3 py-2.5"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <CrownIcon className="h-4 w-4 shrink-0 text-accentPink" />
                  <div className="min-w-0 text-sm leading-snug text-white/85">
                    {a.label} · {a.color} ·{' '}
                    <span className="text-white/50">{royalStatus(a.key, n)}</span>
                  </div>
                </div>
                <span className="shrink-0 rounded-full border border-borderPurple px-2.5 py-1 text-[11px] text-white/70">
                  {n} / 2
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-borderPurple bg-card p-5">
        <h2 className="font-serif text-lg">Variant Rules</h2>
        <ol className="mt-4 flex flex-col gap-3">
          {RULES.map((r) => (
            <li key={r.n} className="flex gap-3">
              <span className="pt-0.5 font-mono text-[11px] tracking-[0.15em] text-accentPink/80">
                {r.n}
              </span>
              <div className="min-w-0">
                <div className="text-sm text-white/90">{r.title}</div>
                <p className="mt-0.5 text-[13px] leading-snug text-white/50">{r.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </aside>
  );
}