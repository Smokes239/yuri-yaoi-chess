import { useEffect, useRef, useState } from 'react';
import { socket } from './socket';

function formatCode(raw) {
  return String(raw || '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 4);
}

const ROOM_FROM_URL = new URLSearchParams(window.location.search).get('room');
const INITIAL_CODE = ROOM_FROM_URL ? formatCode(ROOM_FROM_URL) : '';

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

export default function App() {
  const [phase, setPhase] = useState('lobby');
  const [roomCode, setRoomCode] = useState(null);
  const [side, setSide] = useState(null);
  const [joinCode, setJoinCode] = useState(INITIAL_CODE);
  const [toasts, setToasts] = useState([]);
  const [busy, setBusy] = useState(false);
  const [connected, setConnected] = useState(socket.connected);

  const toastId = useRef(0);
  const autoJoined = useRef(false);
  const busyTimer = useRef(null);

  const pushToast = (msg) => {
    const id = ++toastId.current;
    setToasts((t) => [...t, { id, msg }]);
    window.setTimeout(() => {
      setToasts((t) => t.filter((x) => x.id !== id));
    }, 3500);
  };

  const clearBusyTimer = () => {
    if (busyTimer.current) {
      window.clearTimeout(busyTimer.current);
      busyTimer.current = null;
    }
  };

  const startBusy = () => {
    setBusy(true);
    clearBusyTimer();
    busyTimer.current = window.setTimeout(() => {
      setBusy(false);
      pushToast('No response from server — is it running on port 3001?');
    }, 8000);
  };

  const stopBusy = () => {
    clearBusyTimer();
    setBusy(false);
  };

  useEffect(() => {
    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);

    const handleGameStart = (payload) => {
      const code = payload?.roomCode;
      if (code) setRoomCode(String(code).toUpperCase());
      setSide(payload?.side || 'queens');
      setPhase('playing');
      stopBusy();
    };

    const handleError = (payload) => {
      const msg =
        typeof payload === 'string'
          ? payload
          : payload?.message || payload?.error || 'Something went wrong';
      pushToast(msg);
      stopBusy();
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', handleError);
    socket.on('game_start', handleGameStart);
    socket.on('error', handleError);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', handleError);
      socket.off('game_start', handleGameStart);
      socket.off('error', handleError);
    };
  }, []);

  const createRoom = () => {
    if (busy) return;
    startBusy();

    const emit = () => {
      socket.emit('create_room', (res) => {
        stopBusy();
        if (!res || res.error) {
          pushToast(res?.error || 'Could not create room');
          return;
        }
        setRoomCode(String(res.roomCode).toUpperCase());
      });
    };

    if (socket.connected) emit();
    else socket.once('connect', emit);
  };

  const joinRoom = (rawCode) => {
    if (busy) return;

    const code = formatCode(rawCode);
    if (code.length !== 4) {
      pushToast('Enter a 4-character room code');
      return;
    }

    startBusy();

    const emit = () => {
      socket.emit('join_room', { roomCode: code }, (res) => {
        stopBusy();
        if (!res || res.error) {
          pushToast(res?.error || 'Could not join room');
          return;
        }
        setRoomCode(String(res.roomCode).toUpperCase());
      });
    };

    if (socket.connected) emit();
    else socket.once('connect', emit);
  };

  useEffect(() => {
    if (!INITIAL_CODE || INITIAL_CODE.length !== 4 || autoJoined.current) return;
    autoJoined.current = true;
    joinRoom(INITIAL_CODE);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleJoinSubmit = (e) => {
    e.preventDefault();
    joinRoom(joinCode);
  };

  const handleCopy = async () => {
    if (!roomCode) return;
    const link = `${window.location.origin}/?room=${roomCode}`;
    try {
      await navigator.clipboard.writeText(link);
      pushToast('Invite link copied');
    } catch {
      pushToast('Could not copy — copy the code manually');
    }
  };

  if (phase === 'playing') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-6 text-center">
        <div className="text-[11px] tracking-[0.35em] text-accentPink/80">
          DUEL IN PROGRESS
        </div>
        <div className="font-serif text-3xl md:text-4xl">
          Game Screen placeholder — you are {side}
        </div>
        {roomCode && (
          <div className="text-sm text-white/40">Room {roomCode}</div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg text-white">
      <header className="flex items-center justify-between px-6 py-4 border-b border-borderPurple">
        <div className="flex items-center gap-3">
          <span className="font-serif text-lg tracking-wide">
            YURI VS YAOI
          </span>
          <span className="flex items-center gap-2 text-[11px] tracking-[0.2em] text-white/60">
            <span
              className={`w-2 h-2 rounded-full ${
                connected
                  ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]'
                  : 'bg-red-400 shadow-[0_0_8px_rgba(248,113,113,0.9)]'
              }`}
            />
            {connected ? 'ONLINE MATCH' : 'OFFLINE'}
          </span>
        </div>
        <DiamondIcon className="w-6 h-6 text-accentPink" />
      </header>

      <section className="px-6 pt-10 pb-6 max-w-5xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="text-[11px] tracking-[0.35em] text-accentPink/80 mb-3">
              THE CAPTURE VARIANT
            </p>
            <h1 className="font-serif text-4xl md:text-6xl leading-tight">
              YURI <span className="text-accentPink">vs</span> YAOI Chess
            </h1>
            <p className="mt-4 text-white/60 max-w-md">
              Two armies. Four royals. Capture the other pair to win.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-borderPurple bg-card px-4 py-2 text-[11px] tracking-[0.2em] text-white/70 self-start md:self-end">
            <DiamondIcon className="w-4 h-4 text-accentPink" />
            DUEL MODE 1 vs 1
          </div>
        </div>
      </section>

      <main className="px-6 pb-16 max-w-5xl mx-auto grid md:grid-cols-2 gap-5">
        {roomCode ? (
          <section className="rounded-2xl border border-accentPink/30 bg-card p-6 shadow-[0_0_40px_rgba(244,167,216,0.06)]">
            <div className="flex items-center justify-between mb-4">
              <span className="text-[11px] tracking-[0.25em] text-accentPink/80">
                ROOM CODE
              </span>
              <DiamondIcon className="w-4 h-4 text-accentPink" />
            </div>
            <div className="font-serif text-5xl tracking-[0.35em] text-white">
              {roomCode}
            </div>
            <p className="mt-4 text-sm text-white/70">
              Private match — Play with a friend
            </p>
            <p className="text-sm text-white/45">
              Share this room to invite them.
            </p>
            <div className="mt-5 flex items-center gap-2 text-[11px] tracking-[0.2em] text-white/50">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              WAITING FOR OPPONENT
            </div>
            <button
              onClick={handleCopy}
              className="mt-6 w-full rounded-xl bg-accentPink px-4 py-3 text-sm font-semibold text-[#120e1f] hover:bg-accentPinkDark transition-colors"
            >
              Copy invite link
            </button>
          </section>
        ) : (
          <section className="rounded-2xl border border-borderPurple bg-cardAlt p-6">
            <h2 className="font-serif text-xl">Create Private Match</h2>
            <p className="mt-2 text-sm text-white/50">
              Start a duel and invite a friend with a link.
            </p>
            <button
              onClick={createRoom}
              disabled={busy}
              className="mt-6 w-full rounded-xl bg-accentPink px-4 py-3 text-sm font-semibold text-[#120e1f] hover:bg-accentPinkDark transition-colors disabled:opacity-50"
            >
              {busy ? 'Creating…' : 'Create Private Match'}
            </button>
          </section>
        )}

        <section className="rounded-2xl border border-borderPurple bg-card p-6">
          <h2 className="font-serif text-xl">Join Match</h2>
          <p className="mt-2 text-sm text-white/50">
            Enter the 4-character code from your invite.
          </p>
          <form onSubmit={handleJoinSubmit} className="mt-6 flex gap-2">
            <input
              value={joinCode}
              onChange={(e) => setJoinCode(formatCode(e.target.value))}
              placeholder="CODE"
              maxLength={4}
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              className="flex-1 rounded-xl border border-borderPurple bg-cardAlt px-4 py-3 font-mono text-lg tracking-[0.4em] text-white placeholder-white/25 outline-none focus:border-accentPink"
            />
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl border border-accentPink px-5 py-3 text-sm font-semibold text-accentPink hover:bg-accentPink hover:text-[#120e1f] transition-colors disabled:opacity-50"
            >
              Join
            </button>
          </form>
        </section>
      </main>

      <div className="fixed bottom-6 right-6 flex flex-col gap-2 z-50">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="rounded-lg border border-accentPink/30 bg-card px-4 py-2 text-sm text-white/80 shadow-lg"
          >
            {t.msg}
          </div>
        ))}
      </div>
    </div>
  );
}