import React, { useRef, useState } from 'react';
import Piece from './Piece';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['1', '2', '3', '4', '5', '6', '7', '8'];

const OWN_CODES = {
  queens: ['QW', 'QB', 'WP', 'WN'],
  kings: ['KW', 'KB', 'BP', 'BR'],
};

function getPieceCodeSafe(piece) {
  if (!piece) return '';
  if (typeof piece === 'string') return piece.toUpperCase();
  return String(piece.code || piece.piece || piece.type || '').toUpperCase();
}

// Chess.com-inspired palette
const DARK_SQUARE = '#739552';
const LIGHT_SQUARE = '#ebecd0';
const SELECTED_BG = '#f6f669';
const LAST_MOVE_OVERLAY = 'rgba(255, 255, 51, 0.38)';
const LEGAL_DOT = 'rgba(32, 30, 27, 0.24)';
const LEGAL_CAPTURE_RING = 'rgba(32, 30, 27, 0.42)';

// Premove palette (slight red tint)
const PREMOVE_OVERLAY = 'rgba(200, 70, 70, 0.35)';
const PREMOVE_SELECTED_BG = '#f27c7c';
const PREMOVE_LEGAL_DOT = 'rgba(170, 40, 40, 0.55)';
const PREMOVE_LEGAL_RING = 'rgba(170, 40, 40, 0.65)';

const BOARD_SIZE = 'min(76vmin, 640px)';

function pieceAt(board, id) {
  if (!board) return null;

  if (Array.isArray(board)) {
    const c = FILES.indexOf(id[0]);
    const r = RANKS.indexOf(id[1]);
    const row = board[r];
    return row ? row[c] ?? null : null;
  }

  return board[id] ?? null;
}

const flameBadge = {
  position: 'absolute',
  top: '5%',
  right: '5%',
  width: '22%',
  height: '22%',
  background: 'linear-gradient(180deg, #ffb347 0%, #e05a1e 100%)',
  clipPath:
    'polygon(50% 0%, 68% 28%, 62% 52%, 78% 46%, 72% 78%, 50% 100%, 28% 78%, 22% 46%, 38% 52%, 32% 28%)',
  filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.45))',
  pointerEvents: 'none',
};

const heartBadge = {
  position: 'absolute',
  bottom: '5%',
  right: '5%',
  width: '22%',
  height: '22%',
  background: 'linear-gradient(180deg, #ff8fb8 0%, #c92a5c 100%)',
  clipPath:
    'polygon(50% 100%, 0% 45%, 0% 25%, 15% 5%, 35% 5%, 43% 20%, 50% 8%, 57% 20%, 65% 5%, 85% 5%, 100% 25%, 100% 45%)',
  filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.45))',
  pointerEvents: 'none',
};

export default function Board({
  board,
  selectedSquare,
  legalMoves,
  lastMove,
  enragedSquare,
  heartbrokenSquare,
  premoves,
  premoveSelected,
  premoveLegalMoves,
  onSquareClick,
  onPremoveCancel,
  orientation = 'kings',
  mySide,
}) {
  const legal = legalMoves || [];
  const premoveLegal = premoveLegalMoves || [];
  const pmList = premoves || [];
  const ownCodes = OWN_CODES[mySide] || [];

  const gridRef = useRef(null);
  const dragRef = useRef(null);
  const suppressClickRef = useRef(false);
  const [dragState, setDragState] = useState(null);

  const isPremoveSquare = (id) =>
    pmList.some((pm) => pm && (pm.from === id || pm.to === id));

  // Kings' perspective: Kings' Army (rank 8) at bottom.
  // Top-to-bottom ranks: 1 -> 8. Left-to-right files: h -> a.
  //
  // Queens' perspective: Queens' Army (rank 1) at bottom.
  // Top-to-bottom ranks: 8 -> 1. Left-to-right files: a -> h.
  const flipped = orientation === 'queens';
  const displayRanks = flipped ? [...RANKS].reverse() : [...RANKS];
  const displayFiles = flipped ? [...FILES] : [...FILES].reverse();

  const handleClick = (id) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    if (onSquareClick) onSquareClick(id);
  };

  const handlePointerDown = (e, id) => {
    if (e.button !== 0) return; // left button only
    suppressClickRef.current = false;

    const piece = pieceAt(board, id);
    const code = getPieceCodeSafe(piece);
    if (!piece || !ownCodes.includes(code)) return; // only drag own pieces

    dragRef.current = {
      from: id,
      startX: e.clientX,
      startY: e.clientY,
      pointerId: e.pointerId,
      piece,
      active: false,
    };

    if (gridRef.current && gridRef.current.setPointerCapture) {
      try {
        gridRef.current.setPointerCapture(e.pointerId);
      } catch {}
    }
  };

  const handlePointerMove = (e) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;

    if (!d.active) {
      const dx = e.clientX - d.startX;
      const dy = e.clientY - d.startY;
      if (Math.hypot(dx, dy) < 5) return; // threshold so clicks still work
      d.active = true;
      suppressClickRef.current = true;
      // Reuse the existing click selection to compute legal targets + highlight.
      if (onSquareClick) onSquareClick(d.from);
    }

    const rect = gridRef.current ? gridRef.current.getBoundingClientRect() : null;
    const size = rect ? rect.width / 8 : 60;

    setDragState({
      from: d.from,
      piece: d.piece,
      x: e.clientX,
      y: e.clientY,
      size,
    });
  };

  const findSquareAt = (x, y) => {
    const el = document.elementFromPoint(x, y);
    if (!el) return null;
    const sqEl = el.closest('[data-square]');
    return sqEl ? sqEl.getAttribute('data-square') : null;
  };

  const handlePointerUp = (e) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    dragRef.current = null;

    if (gridRef.current && gridRef.current.releasePointerCapture) {
      try {
        gridRef.current.releasePointerCapture(e.pointerId);
      } catch {}
    }

    if (!d.active) {
      // It was a plain click — let the normal click event handle it.
      return;
    }

    setDragState(null);

    const target = findSquareAt(e.clientX, e.clientY);
    if (target && target !== d.from) {
      const isLegal = legal.includes(target) || premoveLegal.includes(target);
      if (isLegal && onSquareClick) onSquareClick(target);
    }

    // Suppress the click that may fire after a drag release.
    suppressClickRef.current = true;
    window.setTimeout(() => {
      suppressClickRef.current = false;
    }, 0);
  };

  const handlePointerCancel = (e) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    dragRef.current = null;

    if (gridRef.current && gridRef.current.releasePointerCapture) {
      try {
        gridRef.current.releasePointerCapture(e.pointerId);
      } catch {}
    }

    if (d.active) {
      setDragState(null);
    }
    suppressClickRef.current = false;
  };

  return (
    <div
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        userSelect: 'none',
        borderRadius: 6,
        overflow: 'hidden',
        boxShadow: '0 10px 30px rgba(0, 0, 0, 0.55)',
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        if (onPremoveCancel) onPremoveCancel();
      }}
    >
      <div
        ref={gridRef}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onDragStart={(e) => e.preventDefault()}
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(8, 1fr)',
          gridTemplateRows: 'repeat(8, 1fr)',
          width: BOARD_SIZE,
          aspectRatio: '1 / 1',
          flexShrink: 0,
          touchAction: 'none',
        }}
      >
        {displayRanks.map((rank, rIdx) =>
          displayFiles.map((file, fIdx) => {
            const id = file + rank;
            const piece = pieceAt(board, id);
            const isOwn = ownCodes.includes(getPieceCodeSafe(piece));

            const fileIndex = FILES.indexOf(file);
            const rankIndex = RANKS.indexOf(rank);
            const isDark = (rankIndex + fileIndex) % 2 === 0;

            const isPremoveSel = premoveSelected === id;
            const isSelected = selectedSquare === id || isPremoveSel;
            const isLegal = legal.includes(id) || premoveLegal.includes(id);
            const isPremoveLegal = premoveLegal.includes(id);
            const isOccupied = !!piece;
            const isLast = lastMove && (lastMove.from === id || lastMove.to === id);
            const isPremoveSq = isPremoveSquare(id);

            const showFileLabel = rIdx === 7;
            const showRankLabel = fIdx === 0;

            const isDragSource = dragState && dragState.from === id;
            const cellCursor = dragState ? 'grabbing' : isOwn ? 'grab' : 'pointer';

            return (
              <div
                key={id}
                data-square={id}
                onPointerDown={(e) => handlePointerDown(e, id)}
                onClick={() => handleClick(id)}
                style={{
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: isPremoveSel
                    ? PREMOVE_SELECTED_BG
                    : isSelected
                    ? SELECTED_BG
                    : isDark
                    ? DARK_SQUARE
                    : LIGHT_SQUARE,
                  cursor: cellCursor,
                }}
              >
                {(isLast || isPremoveSq) && !isSelected && (
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: isPremoveSq ? PREMOVE_OVERLAY : LAST_MOVE_OVERLAY,
                      pointerEvents: 'none',
                    }}
                  />
                )}

                {showRankLabel && (
                  <span
                    style={{
                      position: 'absolute',
                      top: 3,
                      left: 4,
                      fontSize: 'clamp(11px, 2.2vmin, 18px)',
                      fontWeight: 700,
                      lineHeight: 1,
                      color: isDark ? '#ebecd0' : DARK_SQUARE,
                      opacity: 0.9,
                      pointerEvents: 'none',
                    }}
                  >
                    {rank}
                  </span>
                )}

                {showFileLabel && (
                  <span
                    style={{
                      position: 'absolute',
                      bottom: 3,
                      right: 4,
                      fontSize: 'clamp(11px, 2.2vmin, 18px)',
                      fontWeight: 700,
                      lineHeight: 1,
                      color: isDark ? '#ebecd0' : DARK_SQUARE,
                      opacity: 0.9,
                      pointerEvents: 'none',
                    }}
                  >
                    {file}
                  </span>
                )}

                {piece && !isDragSource && (
                  <Piece
                    code={piece}
                    size={60}
                    style={{
                      width: '94%',
                      height: '94%',
                      pointerEvents: 'none',
                      position: 'relative',
                      zIndex: 2,
                    }}
                  />
                )}

                {isLegal && !isOccupied && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '50%',
                      left: '50%',
                      width: '28%',
                      height: '28%',
                      transform: 'translate(-50%, -50%)',
                      borderRadius: '50%',
                      background: isPremoveLegal ? PREMOVE_LEGAL_DOT : LEGAL_DOT,
                      pointerEvents: 'none',
                      zIndex: 1,
                    }}
                  />
                )}

                {isLegal && isOccupied && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '50%',
                      left: '50%',
                      width: '84%',
                      height: '84%',
                      transform: 'translate(-50%, -50%)',
                      borderRadius: '50%',
                      border: `4px solid ${
                        isPremoveLegal ? PREMOVE_LEGAL_RING : LEGAL_CAPTURE_RING
                      }`,
                      boxSizing: 'border-box',
                      pointerEvents: 'none',
                      zIndex: 1,
                    }}
                  />
                )}

                {enragedSquare === id && <div style={flameBadge} />}
                {heartbrokenSquare === id && <div style={heartBadge} />}
              </div>
            );
          })
        )}
      </div>

      {dragState && (
        <div
          style={{
            position: 'fixed',
            left: dragState.x,
            top: dragState.y,
            width: dragState.size,
            height: dragState.size,
            transform: 'translate(-50%, -50%)',
            pointerEvents: 'none',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Piece
            code={dragState.piece}
            size={60}
            style={{
              width: '94%',
              height: '94%',
            }}
          />
        </div>
      )}
    </div>
  );
}