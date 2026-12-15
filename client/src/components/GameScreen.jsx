import Sidebar from './Sidebar';

const SIDE_META = {
  queens: { army: "Queens' Army", color: 'White', dotClass: 'bg-white' },
  kings: { army: "Kings' Army", color: 'Black', dotClass: 'bg-[#0b0813] ring-1 ring-white/40' },
};

function TurnBadge({ myTurn }) {
  return (
    <span
      className={
        myTurn
          ? 'shrink-0 rounded-full bg-accentPink px-3 py-1 text-[10px] font-semibold tracking-[0.2em] text-[#120e1f]'
          : 'shrink-0 rounded-full border border-borderPurple px-3 py-1 text-[10px] font-semibold tracking-[0.2em] text-white/60'
      }
    >
      {myTurn ? 'YOUR TURN' : "OPPONENT'S TURN"}
    </span>
  );
}

function InfoBar({ meta, label, badge }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-borderPurple bg-card px-4 py-3">
      <div className="flex min-w-0 items-center gap-3">
        <span className={`h-3 w-3 shrink-0 rounded-full ${meta.dotClass}`} />
        <div className="min-w-0">
          <div className="text-[10px] tracking-[0.25em] text-white/45">{label}</div>
          <div className="truncate text-sm text-white/90">
            {meta.army} · {meta.color}
          </div>
        </div>
      </div>
      {badge}
    </div>
  );
}

export default function GameScreen({
  roomCode,
  mySide,
  opponentSide,
  state,
  selectedSquare,
  legalMoves,
  lastMove,
  onSquareClick,
  onCopyLink,
  statusLine,
  myTurn,
}) {
  const myKey = mySide === 'kings' ? 'kings' : 'queens';
  const oppKey =
    opponentSide === 'kings'
      ? 'kings'
      : opponentSide === 'queens'
      ? 'queens'
      : myKey === 'queens'
      ? 'kings'
      : 'queens';

  const myMeta = SIDE_META[myKey];
  const oppMeta = SIDE_META[oppKey];

  const status =
    statusLine || (myTurn ? 'Your turn. Select a piece to move.' : 'Opponent is thinking...');

  const lastMoveText =
    lastMove && typeof lastMove === 'object'
      ? JSON.stringify(lastMove)
      : lastMove || '';

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-8">
      <div className="grid grid-cols-1 items-start gap-6 min-[900px]:grid-cols-[minmax(0,1fr)_360px]">
        <section className="flex flex-col gap-4">
          <InfoBar meta={oppMeta} label="OPPONENT" />

          <div
            className="mx-auto flex aspect-square w-full max-w-[560px] items-center justify-center rounded-xl border border-borderPurple bg-cardAlt text-sm text-white/35"
            aria-label="Board placeholder"
            data-selected-square={selectedSquare ?? ''}
            data-legal-moves={legalMoves?.length ?? 0}
            data-last-move={lastMoveText}
            onClick={onSquareClick}
          >
            Board coming in Chat 5
          </div>

          <InfoBar meta={myMeta} label="YOU" badge={<TurnBadge myTurn={myTurn} />} />

          <p className="min-h-[1.25rem] text-sm text-white/60">{status}</p>
        </section>

        <Sidebar state={state} roomCode={roomCode} onCopyLink={onCopyLink} />
      </div>
    </div>
  );
}