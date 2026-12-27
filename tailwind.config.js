/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        obsidian: {
          950: '#0A0D0E',
          900: '#101518',
          850: '#161C20',
          800: '#1D252A',
          700: '#28333A',
          600: '#38464F',
        },
        cadence: {
          300: '#D9F99D',
          400: '#BEF264',
          500: '#A3E635',
          600: '#84CC16',
        },
        emeraldset: {
          400: '#34D399',
          500: '#10B981',
          600: '#059669',
        },
      },
    },
  },
  plugins: [],
};
