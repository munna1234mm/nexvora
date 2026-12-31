/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Hind Siliguri"', 'Inter', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', '"Hind Siliguri"', 'sans-serif'],
      },
      colors: {
        obsidian: {
          950: '#040712',
          900: '#080d1e',
          850: '#0c1328',
          800: '#111b36',
          700: '#1a274d',
        },
        // Nexvora Official Brand Palette (Electric Cyan -> Royal Blue -> Violet)
        gold: {
          200: '#bae6fd',
          300: '#7dd3fc',
          400: '#38bdf8',
          500: '#3b82f6',
          600: '#7c3aed',
        },
      },
      boxShadow: {
        gold: '0 0 34px -6px rgba(56, 189, 248, 0.38)',
        card: '0 14px 44px -15px rgba(2, 6, 23, 0.85)',
      },
    },
  },
  plugins: [],
};
