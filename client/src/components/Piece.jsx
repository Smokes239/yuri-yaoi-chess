import React from 'react';

const WHITE = '#f7f2ff';
const DARK = '#2a1a3a';

export function Knight({ size = 60, style, className }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 60 60"
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: 'block', ...style }}
      className={className}
    >
      <path
        d="M14 49 L14 43 C14 36 18 30 24 26 L28 22 L26 13 L32 11 L37 15 C44 20 48 31 48 43 L48 49 Z"
        fill={WHITE}
        stroke={DARK}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle cx="37" cy="23" r="1.8" fill={DARK} />
    </svg>
  );
}

export function Pawn({ size = 60, style, className }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 60 60"
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: 'block', ...style }}
      className={className}
    >
      <circle cx="30" cy="15" r="8" fill={WHITE} stroke={DARK} strokeWidth="2.5" />
      <path
        d="M23 22 L37 22 L40 42 L20 42 Z"
        fill={WHITE}
        stroke={DARK}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <rect
        x="14"
        y="42"
        width="32"
        height="8"
        rx="3"
        fill={WHITE}
        stroke={DARK}
        strokeWidth="2.5"
      />
    </svg>
  );
}

export function Rook({ size = 60, style, className }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 60 60"
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: 'block', ...style }}
      className={className}
    >
      <path
        d="M16 24 L16 12 L22 12 L22 18 L27 18 L27 12 L33 12 L33 18 L38 18 L38 12 L44 12 L44 24 L42 24 L42 46 L46 46 L46 52 L14 52 L14 46 L18 46 L18 24 Z"
        fill={DARK}
        stroke={WHITE}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Queen({ variant = 'white', size = 60, style, className }) {
  const fill = variant === 'black' ? DARK : WHITE;
  const stroke = variant === 'black' ? WHITE : DARK;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 60 60"
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: 'block', ...style }}
      className={className}
    >
      <path
        d="M12 44 L16 24 L24 34 L30 18 L36 34 L44 24 L48 44 Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <rect
        x="12"
        y="44"
        width="36"
        height="6"
        rx="2"
        fill={fill}
        stroke={stroke}
        strokeWidth="2.5"
      />
      <circle cx="16" cy="24" r="3.5" fill={fill} stroke={stroke} strokeWidth="2.5" />
      <circle cx="30" cy="18" r="3.5" fill={fill} stroke={stroke} strokeWidth="2.5" />
      <circle cx="44" cy="24" r="3.5" fill={fill} stroke={stroke} strokeWidth="2.5" />
    </svg>
  );
}

export function King({ variant = 'white', size = 60, style, className }) {
  const fill = variant === 'black' ? DARK : WHITE;
  const stroke = variant === 'black' ? WHITE : DARK;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 60 60"
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: 'block', ...style }}
      className={className}
    >
      <rect x="28" y="4" width="4" height="22" fill={fill} stroke={stroke} strokeWidth="2" />
      <rect x="22" y="10" width="16" height="4" fill={fill} stroke={stroke} strokeWidth="2" />
      <path
        d="M12 46 L16 28 L24 36 L30 26 L36 36 L44 28 L48 46 Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <rect
        x="12"
        y="46"
        width="36"
        height="6"
        rx="2"
        fill={fill}
        stroke={stroke}
        strokeWidth="2.5"
      />
    </svg>
  );
}

export default function Piece({ code, size = 60, style, className }) {
  switch (code) {
    case 'WN':
      return <Knight size={size} style={style} className={className} />;
    case 'WP':
      return <Pawn size={size} style={style} className={className} />;
    case 'BR':
      return <Rook size={size} style={style} className={className} />;
    case 'QW':
      return <Queen variant="white" size={size} style={style} className={className} />;
    case 'QB':
      return <Queen variant="black" size={size} style={style} className={className} />;
    case 'KW':
      return <King variant="white" size={size} style={style} className={className} />;
    case 'KB':
      return <King variant="black" size={size} style={style} className={className} />;
    default:
      return null;
  }
}