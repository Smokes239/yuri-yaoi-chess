/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Remapped semantic tokens (kept so existing classes never break)
        bg: '#262421',
        card: '#312e2b',
        cardAlt: '#2b2926',
        borderPurple: '#3d3b38',
        accentPink: '#81b64c',
        accentPinkDark: '#6d9c3f',

        // Explicit Chess.com-inspired palette
        boardDark: '#769656',
        boardLight: '#eeeed2',
        highlight: '#f6f669',
        panel: '#2b2926',
        panelBorder: '#403e3b',
        muted: '#b8b6b4',
        mutedDark: '#8b8987',
        enraged: '#ffb347',
        heartbroken: '#ff8fb8',
      },
      fontFamily: {
        serif: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};