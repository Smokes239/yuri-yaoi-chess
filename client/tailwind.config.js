/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#120e1f',
        card: '#1e1830',
        cardAlt: '#1a142b',
        borderPurple: '#2e2445',
        accentPink: '#f4a7d8',
        accentPinkDark: '#d88fd0',
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'ui-serif', 'Georgia', 'serif'],
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};