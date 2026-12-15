import React, { useState, useCallback } from 'react';
import Board from '../components/Board';
import { getLegalMoves } from '@engine';

const INITIAL_BOARD = {
  a1: 'QW',
  a3: 'QB',
  a6: 'BR',
  a8: 'BP',
  h1: 'KW',
  h3: 'KB',
  h6: 'WN',
  h8: 'WP',
};

export default function GameScreen() {
  const [state, setState] = useState({ board: INITIAL_BOARD });
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [legalMoves, setLegalMoves] = useState([]);
  const [lastMove, setLastMove] = useState(null);

  const enragedSquare = null;
  const heartbrokenSquare = null;

  const handleSquareClick = useCallback(
    (square) => {
      const board = state.board;

      if (selectedSquare && legalMoves.includes(square)) {
        const nextBoard = {
          ...board,
          [square]: board[selectedSquare],
          [selectedSquare]: null,
        };
        setState((prev) => ({ ...prev, board: nextBoard }));
        setLastMove({ from: selectedSquare, to: square });
        setSelectedSquare(null);
        setLegalMoves([]);
        return;
      }

      if (board[square]) {
        setSelectedSquare(square);
        setLegalMoves(getLegalMoves(state, square));
      } else {
        setSelectedSquare(null);
        setLegalMoves([]);
      }
    },
    [state, selectedSquare, legalMoves]
  );

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#1a1226',
      }}
    >
      <Board
        board={state.board}
        selectedSquare={selectedSquare}
        legalMoves={legalMoves}
        lastMove={lastMove}
        enragedSquare={enragedSquare}
        heartbrokenSquare={heartbrokenSquare}
        onSquareClick={handleSquareClick}
      />
    </div>
  );
}