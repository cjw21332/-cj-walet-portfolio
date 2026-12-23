/** @type {import('tailwindcss').Config} */
const token = name => `rgb(var(--${name}) / <alpha-value>)`
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: ['class', ':root:not(.light)'],
  theme: {
    screens: { sm: '640px', md: '768px', lg: '1024px', xl: '1280px', wide: { raw: '(min-aspect-ratio: 1/1) and (min-width: 700px)' }, short: { raw: '(min-aspect-ratio: 1/1) and (max-height: 520px)' } },
    extend: {
      colors: Object.fromEntries(['paper', 'raised', 'ink', 'muted', 'rule', 'accent', 'sky', 'lamp'].map(n => [n, token(n)])),
      fontFamily: { sans: ['Overpass', '"Overpass Fallback"', 'system-ui', 'sans-serif'], mono: ['"Overpass Mono"', 'ui-monospace', 'Consolas', 'monospace'] },
      maxWidth: { page: '90rem' },
      borderRadius: { DEFAULT: '6px' },
    },
  },
  plugins: [],
}
