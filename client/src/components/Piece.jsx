import React from 'react';

// Softer grey-edge palette
const LIGHT_FILL = '#f8f7f4';
const LIGHT_STROKE = '#6b6864';
const DARK_FILL = '#2f2c29';
const DARK_STROKE = '#9a9793';
const STROKE_WIDTH = 2.4;

const svgBase = {
  display: 'block',
  overflow: 'visible',
};

export function Knight({ variant = 'white', size = 60, style, className }) {
  const fill = variant === 'black' ? DARK_FILL : LIGHT_FILL;
  const stroke = variant === 'black' ? DARK_STROKE : LIGHT_STROKE;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 60 60"
      xmlns="http://www.w3.org/2000/svg"
      style={{ ...svgBase, ...style }}
      className={className}
    >
      <path
        d="M21 47.5
           C22 41.5 24 37.5 28 34.5
           C25 35 22 35 19 34
           C15.5 33 13.5 30 14.5 27
           C15.5 24 18 22 21 20
           C24 18 26 15.5 27 12.5
           L26 9.5
           L30.5 8
           L32.5 5
           L35.5 9
           C37.5 11 38.5 13.5 39.5 17
           C43.5 25 45.5 35 45.5 47.5
           Z"
        fill={fill}
        stroke={stroke}
        strokeWidth={STROKE_WIDTH}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx="24" cy="20.5" r="1.6" fill={stroke} />
      <rect
        x="11"
        y="47.5"
        width="38"
        height="7"
        rx="3.5"
        fill={fill}
        stroke={stroke}
        strokeWidth={STROKE_WIDTH}
      />
    </svg>
  );
}

export function Pawn({ variant = 'white', size = 60, style, className }) {
  const fill = variant === 'black' ? DARK_FILL : LIGHT_FILL;
  const stroke = variant === 'black' ? DARK_STROKE : LIGHT_STROKE;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 60 60"
      xmlns="http://www.w3.org/2000/svg"
      style={{ ...svgBase, ...style }}
      className={className}
    >
      <circle
        cx="30"
        cy="15.5"
        r="7.5"
        fill={fill}
        stroke={stroke}
        strokeWidth={STROKE_WIDTH}
      />
      <path
        d="M23.5 23
           C23 26.5 21.5 30.5 20 34.5
           C18.5 38.5 17.5 42.5 17 45.5
           L43 45.5
           C42.5 42.5 41.5 38.5 40 34.5
           C38.5 30.5 37 26.5 36.5 23
           Z"
        fill={fill}
        stroke={stroke}
        strokeWidth={STROKE_WIDTH}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <rect
        x="12.5"
        y="45.5"
        width="35"
        height="7.5"
        rx="3.5"
        fill={fill}
        stroke={stroke}
        strokeWidth={STROKE_WIDTH}
      />
    </svg>
  );
}

export function Rook({ variant = 'black', size = 60, style, className }) {
  const fill = variant === 'black' ? DARK_FILL : LIGHT_FILL;
  const stroke = variant === 'black' ? DARK_STROKE : LIGHT_STROKE;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 60 60"
      xmlns="http://www.w3.org/2000/svg"
      style={{ ...svgBase, ...style }}
      className={className}
    >
      <path
        d="M12 54.5 L12 49 L17 49 L17 46 L15 46 L15 40 L17 40 L17 25
           L14 25 L14 13 L20 13 L20 19 L27 19 L27 13 L33 13 L33 19
           L40 19 L40 13 L46 13 L46 25 L43 25 L43 40 L45 40 L45 46
           L43 46 L43 49 L48 49 L48 54.5 Z"
        fill={fill}
        stroke={stroke}
        strokeWidth={STROKE_WIDTH}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Queen({ variant = 'white', size = 60, style, className }) {
  const fill = variant === 'black' ? DARK_FILL : LIGHT_FILL;
  const stroke = variant === 'black' ? DARK_STROKE : LIGHT_STROKE;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 60 60"
      xmlns="http://www.w3.org/2000/svg"
      style={{ ...svgBase, ...style }}
      className={className}
    >
      <path
        d="M15 32 L14 21 L20 26 L23 15 L28 23 L30 9
           L32 23 L37 15 L40 26 L46 21 L45 32 Z"
        fill={fill}
        stroke={stroke}
        strokeWidth={STROKE_WIDTH}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx="14" cy="20" r="3" fill={fill} stroke={stroke} strokeWidth={STROKE_WIDTH} />
      <circle cx="23" cy="14" r="3" fill={fill} stroke={stroke} strokeWidth={STROKE_WIDTH} />
      <circle cx="30" cy="8" r="3.2" fill={fill} stroke={stroke} strokeWidth={STROKE_WIDTH} />
      <circle cx="37" cy="14" r="3" fill={fill} stroke={stroke} strokeWidth={STROKE_WIDTH} />
      <circle cx="46" cy="20" r="3" fill={fill} stroke={stroke} strokeWidth={STROKE_WIDTH} />
      <rect
        x="15"
        y="32"
        width="30"
        height="5"
        rx="2"
        fill={fill}
        stroke={stroke}
        strokeWidth={STROKE_WIDTH}
      />
      <path
        d="M20 37 C18 40.5 17 44 17 47.5 H43 C43 44 42 40.5 40 37 Z"
        fill={fill}
        stroke={stroke}
        strokeWidth={STROKE_WIDTH}
        strokeLinejoin="round"
      />
      <rect
        x="11"
        y="47.5"
        width="38"
        height="7"
        rx="3.5"
        fill={fill}
        stroke={stroke}
        strokeWidth={STROKE_WIDTH}
      />
    </svg>
  );
}

export function King({ variant = 'white', size = 60, style, className }) {
  const fill = variant === 'black' ? DARK_FILL : LIGHT_FILL;
  const stroke = variant === 'black' ? DARK_STROKE : LIGHT_STROKE;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 60 60"
      xmlns="http://www.w3.org/2000/svg"
      style={{ ...svgBase, ...style }}
      className={className}
    >
      <path
        d="M28.2 4 h3.6 v5.5 h5 v3.6 h-5 v8.9 h-3.6 v-8.9 h-5 v-3.6 h5 z"
        fill={fill}
        stroke={stroke}
        strokeWidth={STROKE_WIDTH}
        strokeLinejoin="round"
      />
      <path
        d="M16 33
           C15.5 28.5 17.5 25 21 23
           L25 27
           C27 24 28.5 22.2 30 22.2
           C31.5 22.2 33 24 35 27
           L39 23
           C42.5 25 44.5 28.5 44 33
           Z"
        fill={fill}
        stroke={stroke}
        strokeWidth={STROKE_WIDTH}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <rect
        x="15"
        y="33"
        width="30"
        height="5"
        rx="2"
        fill={fill}
        stroke={stroke}
        strokeWidth={STROKE_WIDTH}
      />
      <path
        d="M20 38 C18 41.5 17 44.5 17 47.5 H43 C43 44.5 42 41.5 40 38 Z"
        fill={fill}
        stroke={stroke}
        strokeWidth={STROKE_WIDTH}
        strokeLinejoin="round"
      />
      <rect
        x="11"
        y="47.5"
        width="38"
        height="7"
        rx="3.5"
        fill={fill}
        stroke={stroke}
        strokeWidth={STROKE_WIDTH}
      />
    </svg>
  );
}

export default function Piece({ code, size = 60, style, className }) {
  switch (code) {
    case 'WN': return <Knight variant="white" size={size} style={style} className={className} />;
    case 'WP': return <Pawn variant="white" size={size} style={style} className={className} />;
    case 'BP': return <Pawn variant="black" size={size} style={style} className={className} />;
    case 'BR': return <Rook variant="black" size={size} style={style} className={className} />;
    case 'QW': return <Queen variant="white" size={size} style={style} className={className} />;
    case 'QB': return <Queen variant="black" size={size} style={style} className={className} />;
    case 'KW': return <King variant="white" size={size} style={style} className={className} />;
    case 'KB': return <King variant="black" size={size} style={style} className={className} />;
    default: return null;
  }
}