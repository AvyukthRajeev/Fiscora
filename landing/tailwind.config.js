/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#080B10',
          900: '#0B0F14',
          850: '#0E1319',
          800: '#121820',
          750: '#161D27',
          700: '#1B2330',
          600: '#232D3D',
          500: '#2E3A4E',
        },
        accent: 'rgb(var(--accent) / <alpha-value>)',
        'accent-soft': 'rgb(var(--accent-soft) / <alpha-value>)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Sora', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
      boxShadow: {
        card: '0 1px 0 0 rgb(255 255 255 / 0.05) inset, 0 8px 24px -12px rgb(0 0 0 / 0.5)',
        'card-hover': '0 1px 0 0 rgb(255 255 255 / 0.1) inset, 0 16px 36px -12px rgb(0 0 0 / 0.7)',
        glow: '0 0 0 1px rgb(var(--accent) / 0.3), 0 12px 40px -10px rgb(var(--accent) / 0.45)',
        'glow-lg': '0 0 60px -10px rgb(var(--accent) / 0.35)',
      },
      keyframes: {
        'float-slow': {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        'pulse-glow': {
          '0%, 100%': { opacity: '0.6', transform: 'scale(1)' },
          '50%': { opacity: '1', transform: 'scale(1.05)' },
        },
        warp: {
          '0%': { transform: 'scale(1)', opacity: '0' },
          '50%': { opacity: '1' },
          '100%': { transform: 'scale(25)', opacity: '0' },
        },
      },
      animation: {
        'float-slow': 'float-slow 6s ease-in-out infinite',
        'pulse-glow': 'pulse-glow 3s ease-in-out infinite',
        warp: 'warp 0.8s ease-in forwards',
      },
    },
  },
  plugins: [],
}
