import React from 'react';

// Two-tone palette: flat fill, soft shade on the right side, dark outline
const PALETTE = {
  white: { fill: '#f9f9f8', shade: '#d5d3ce', line: '#43413e' },
  black: { fill: '#5b5855', shade: '#44413f', line: '#242220' },
};
const STROKE_WIDTH = 2.2;

function Svg({ size, style, className, children }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 60 60"
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: 'block', overflow: 'visible', ...style }}
      className={className}
    >
      {children}
    </svg>
  );
}

const outline = (c) => ({
  fill: c.fill,
  stroke: c.line,
  strokeWidth: STROKE_WIDTH,
  strokeLinejoin: 'round',
  strokeLinecap: 'round',
});

// Shared wide base
function Base({ c }) {
  return (
    <>
      <path d="M11 55 C10 49 14 46.5 19 46.5 H41 C46 46.5 50 49 49 55 Z" {...outline(c)} />
      <path d="M38 47.8 H41 C45 47.8 48 49.8 47.8 53.7 H42 C42 50.8 40.5 48.8 38 47.8 Z" fill={c.shade} />
    </>
  );
}

export function Pawn({ variant = 'white', ...props }) {
  const c = PALETTE[variant];
  return (
    <Svg size={60} {...props}>
      <path d="M23 27 C23 35 20 40 16 47 H44 C40 40 37 35 37 27 Z" {...outline(c)} />
      <path d="M35 28 C35.500 36 38 41 41.500 45.700 H36 C36 39 34 33 31 28 Z" fill={c.shade} />
      <Base c={c} />
      <circle cx="30" cy="18" r="10" {...outline(c)} />
      <path d="M33 9.800 C41 12.500 41 24 32 26.800 C37 22 37.500 15 33 9.800 Z" fill={c.shade} />
      <path d="M21 27 H39" {...outline(c)} strokeWidth="3.2" />
    </Svg>
  );
}

export function Knight({ variant = 'white', ...props }) {
  const c = PALETTE[variant];
  return (
    <Svg size={60} {...props}>
      <path
        d="M17 47 C17 39 24 36 28 30 C24 33 20 32 18 35 C15 39 9 36 10 31
           C11 26 17 21 19 17 C21 13 24 11 27 10.500 L27 4 L33 9
           C44 11 50 22 49 34 C48.500 39 46 43 45 47 Z"
        {...outline(c)}
      />
      <path d="M36 11.500 C45 16 48 25 46.500 35 C45.500 40 43.500 43 43 45.800 H35 C43 34 45 22 36 11.500 Z" fill={c.shade} />
      <circle cx="24.500" cy="18.500" r="2.200" fill={c.line} />
      <circle cx="14" cy="31" r="1.300" fill={c.line} />
      <Base c={c} />
    </Svg>
  );
}

export function Rook({ variant = 'black', ...props }) {
  const c = PALETTE[variant];
  return (
    <Svg size={60} {...props}>
      <path d="M19 22 L17 47 H43 L41 22 Z" {...outline(c)} />
      <path d="M35 23 H39.900 L41.700 45.800 H36 Z" fill={c.shade} />
      <path d="M13 9 H21 V14 H26 V9 H34 V14 H39 V9 H47 V20 L42 24 H18 L13 20 Z" {...outline(c)} />
      <path d="M41 10.200 H45.800 V19.500 L41.500 22.800 H36 L41 19 Z" fill={c.shade} />
      <Base c={c} />
    </Svg>
  );
}

export function Queen({ variant = 'white', ...props }) {
  const c = PALETTE[variant];
  const tips = [[9, 18], [19, 11], [30, 8], [41, 11], [51, 18]];
  return (
    <Svg size={60} {...props}>
      <path
        d="M17 40 L10 19 L19.500 29 L20 13 L26.500 27 L30 10 L33.500 27 L40 13 L40.500 29 L50 19 L43 40 Z"
        {...outline(c)}
      />
      <path d="M48 22.500 L42 38.800 H36 C40 35 42 31 42 29 Z" fill={c.shade} />
      {tips.map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="3.600" {...outline(c)} />
      ))}
      <path d="M17 40 C20 38 40 38 43 40 L41 47 H19 Z" {...outline(c)} />
      <path d="M36 39.800 L41.500 40.600 L40 45.800 H35 Z" fill={c.shade} />
      <Base c={c} />
    </Svg>
  );
}

export function King({ variant = 'white', ...props }) {
  const c = PALETTE[variant];
  return (
    <Svg size={60} {...props}>
      <path d="M27.500 3 H32.500 V8 H37.500 V13 H32.500 V23 H27.500 V13 H22.500 V8 H27.500 Z" {...outline(c)} />
      <path
        d="M19 41 C9 34 8 23 17 20 C23 18.500 28 22 30 26 C32 22 37 18.500 43 20 C52 23 51 34 41 41 Z"
        {...outline(c)}
      />
      <path d="M43 21.500 C50 24 50 33 40.500 39.800 H35 C44 34 47 27 43 21.500 Z" fill={c.shade} />
      <path d="M18 40 C22 37.500 38 37.500 42 40 L41 47 H19 Z" {...outline(c)} />
      <path d="M36 39.300 L40.700 40.600 L40 45.800 H35 Z" fill={c.shade} />
      <Base c={c} />
    </Svg>
  );
}

const PIECES = {
  WN: [Knight, 'white'],
  WP: [Pawn, 'white'],
  BP: [Pawn, 'black'],
  BR: [Rook, 'black'],
  QW: [Queen, 'white'],
  QB: [Queen, 'black'],
  KW: [King, 'white'],
  KB: [King, 'black'],
};

export default function Piece({ code, ...props }) {
  if (!PIECES[code]) return null;
  const [Shape, variant] = PIECES[code];
  return <Shape variant={variant} {...props} />;
}