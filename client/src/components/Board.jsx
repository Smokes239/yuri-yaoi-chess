import React from 'react';
import Piece from './Piece';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['1', '2', '3', '4', '5', '6', '7', '8'];

const DARK_SQUARE = '#6c5888';
const LIGHT_SQUARE = '#c7b4dc';
const SELECTED_BG = '#f4a7d8';
const LABEL_COLOR = '#c7b4dc';

const BOARD_SIZE = 'min(78vmin, 640px)';
const LABEL_WIDTH = 22;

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
  top: '6%',
  right: '6%',
  width: '22%',
  height: '22%',
  background: 'linear-gradient(180deg, #ffb347 0%, #ff5722 100%)',
  clipPath:
    'polygon(50% 0%, 68% 28%, 62% 52%, 78% 46%, 72% 78%, 50% 100%, 28% 78%, 22% 46%, 38% 52%, 32% 28%)',
  pointerEvents: 'none',
};

const heartBadge = {
  position: 'absolute',
  bottom: '6%',
  right: '6%',
  width: '22%',
  height: '22%',
  background: 'linear-gradient(180deg, #ff8fb8 0%, #d6336c 100%)',
  clipPath:
    'polygon(50% 100%, 0% 45%, 0% 25%, 15% 5%, 35% 5%, 43% 20%, 50% 8%, 57% 20%, 65% 5%, 85% 5%, 100% 25%, 100% 45%)',
  pointerEvents: 'none',
};

export default function Board({
  board,
  selectedSquare,
  legalMoves,
  lastMove,
  enragedSquare,
  heartbrokenSquare,
  onSquareClick,
  orientation = 'kings',
}) {
  const legal = legalMoves || [];

  // Kings' perspective: Kings' Army (rank 8) at bottom.
  // Top-to-bottom ranks: 1 -> 8. Left-to-right files: h -> a.
  //
  // Queens' perspective: Queens' Army (rank 1) at bottom.
  // Top-to-bottom ranks: 8 -> 1. Left-to-right files: a -> h.
  const flipped = orientation === 'queens';

  const displayRanks = flipped ? [...RANKS].reverse() : [...RANKS];
  const displayFiles = flipped ? [...FILES] : [...FILES].reverse();

  return (
    <div style={{ display: 'inline-flex', flexDirection: 'column', userSelect: 'none' }}>
      <div style={{ display: 'flex' }}>
        <div style={{ display: 'flex', flexDirection: 'column', width: LABEL_WIDTH }}>
          {displayRanks.map((rank) => (
            <div
              key={rank}
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 13,
                color: LABEL_COLOR,
              }}
            >
              {rank}
            </div>
          ))}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(8, 1fr)',
            gridTemplateRows: 'repeat(8, 1fr)',
            width: BOARD_SIZE,
            aspectRatio: '1 / 1',
            flexShrink: 0,
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.35)',
          }}
        >
          {displayRanks.map((rank) =>
            displayFiles.map((file) => {
              const id = file + rank;
              const piece = pieceAt(board, id);

              const fileIndex = FILES.indexOf(file);
              const rankIndex = RANKS.indexOf(rank);
              const isDark = (rankIndex + fileIndex) % 2 === 0;

              const isSelected = selectedSquare === id;
              const isLegal = legal.includes(id);
              const isOccupied = !!piece;
              const isLast = lastMove && (lastMove.from === id || lastMove.to === id);

              const shadows = [];
              if (isLast) shadows.push('inset 0 0 0 2px rgba(255, 255, 255, 0.4)');
              if (isSelected) shadows.push('inset 0 0 0 3px #ffffff');

              return (
                <div
                  key={id}
                  onClick={() => onSquareClick && onSquareClick(id)}
                  style={{
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: isSelected
                      ? SELECTED_BG
                      : isDark
                      ? DARK_SQUARE
                      : LIGHT_SQUARE,
                    boxShadow: shadows.length ? shadows.join(', ') : undefined,
                    cursor: 'pointer',
                  }}
                >
                  {piece && (
                    <Piece
                      code={piece}
                      size={60}
                      style={{ width: '82%', height: '82%', pointerEvents: 'none' }}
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
                        background: 'rgba(26, 12, 40, 0.5)',
                        pointerEvents: 'none',
                      }}
                    />
                  )}

                  {isLegal && isOccupied && (
                    <div
                      style={{
                        position: 'absolute',
                        top: '50%',
                        left: '50%',
                        width: '80%',
                        height: '80%',
                        transform: 'translate(-50%, -50%)',
                        borderRadius: '50%',
                        border: '4px solid rgba(244, 167, 216, 0.95)',
                        boxSizing: 'border-box',
                        pointerEvents: 'none',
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
      </div>

      <div style={{ display: 'flex' }}>
        <div style={{ width: LABEL_WIDTH }} />
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(8, 1fr)',
            width: BOARD_SIZE,
          }}
        >
          {displayFiles.map((file) => (
            <div
              key={file}
              style={{
                textAlign: 'center',
                fontSize: 13,
                color: LABEL_COLOR,
                paddingTop: 4,
              }}
            >
              {file}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}