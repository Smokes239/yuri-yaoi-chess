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
      <section className="rounded-xl border border-[#3d3b38] bg-[#2b2926] p-5 shadow-lg">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Private Match</h2>
          <DiamondIcon className="h-4 w-4 text-[#81b64c]" />
        </div>
        <p className="mt-2 text-sm text-[#b8b6b4]">Play with a friend</p>
        <p className="text-sm text-[#8b8987]">Share this room to invite them.</p>

        <div className="mt-4 flex items-center gap-3 rounded-lg border border-[#403e3b] bg-[#262421] px-3 py-2.5">
          <span className="text-[10px] tracking-[0.2em] text-[#8b8987]">ROOM</span>
          <span className="font-mono text-lg font-bold tracking-[0.25em] text-white">
            {roomCode || '····'}
          </span>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="mt-3 w-full rounded-lg bg-[#81b64c] px-4 py-2.5 text-sm font-bold text-white shadow transition-colors hover:bg-[#6d9c3f]"
        >
          Copy invite link
        </button>
      </section>

      <section className="rounded-xl border border-[#3d3b38] bg-[#2b2926] p-5 shadow-lg">
        <h2 className="text-lg font-bold text-white">Crown Tracker</h2>
        <p className="mt-1 text-sm text-[#8b8987]">
          Capture both opposing royals to win.
        </p>

        <div className="mt-4 flex flex-col gap-2">
          {ARMIES.map((a) => {
            const n = counts[a.key] ?? 2;
            return (
              <div
                key={a.key}
                className="flex items-center justify-between gap-3 rounded-lg border border-[#403e3b] bg-[#262421] px-3 py-2.5"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <CrownIcon className="h-4 w-4 shrink-0 text-[#81b64c]" />
                  <div className="min-w-0 text-sm leading-snug text-[#e8e6e3]">
                    {a.label} · {a.color} ·{' '}
                    <span className="text-[#8b8987]">{royalStatus(a.key, n)}</span>
                  </div>
                </div>
                <span className="shrink-0 rounded-full border border-[#4a4744] bg-[#312e2b] px-2.5 py-1 text-[11px] font-semibold text-[#d5d3d0]">
                  {n} / 2
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-xl border border-[#3d3b38] bg-[#2b2926] p-5 shadow-lg">
        <h2 className="text-lg font-bold text-white">Variant Rules</h2>
        <ol className="mt-4 flex flex-col gap-3">
          {RULES.map((r) => (
            <li key={r.n} className="flex gap-3">
              <span className="pt-0.5 font-mono text-[11px] font-bold tracking-[0.1em] text-[#81b64c]">
                {r.n}
              </span>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[#e8e6e3]">{r.title}</div>
                <p className="mt-0.5 text-[13px] leading-snug text-[#9c9a97]">{r.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </aside>
  );
}