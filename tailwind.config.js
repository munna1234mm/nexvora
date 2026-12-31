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
          950: '#06070b',
          900: '#0b0d14',
          850: '#10131d',
          800: '#161a27',
          700: '#22283a',
        },
        gold: {
          300: '#fde08d',
          400: '#f7c948',
          500: '#e5a91a',
          600: '#c4860b',
        },
      },
      boxShadow: {
        gold: '0 0 30px -8px rgba(247, 201, 72, 0.28)',
        card: '0 10px 40px -15px rgba(0, 0, 0, 0.7)',
      },
    },
  },
  plugins: [],
};
