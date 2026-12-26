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
          950: '#0B0D10',
          900: '#11151B',
          850: '#161B23',
          800: '#1C222D',
          700: '#27303F',
          600: '#374254',
        },
        amberfit: {
          400: '#FBBF24',
          500: '#F59E0B',
          600: '#D97706',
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
