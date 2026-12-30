/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: {
          base: '#08090C',
          surface: '#0F1116',
          elevated: '#151821',
          panel: '#1B1F2A',
        },
        border: {
          subtle: '#232836',
          strong: '#333A4D',
        },
        redline: {
          DEFAULT: '#E11D2E',
          hover: '#F02D3E',
          dim: '#7A111B',
          glow: 'rgba(225, 29, 46, 0.22)',
        },
        metal: {
          100: '#EDF0F5',
          200: '#C9CFD9',
          300: '#9BA3B4',
          400: '#6D7587',
          500: '#495062',
        },
        amber: {
          warn: '#F59E0B',
        },
        emerald: {
          ok: '#10B981',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      },
      borderRadius: {
        sm: '4px',
        DEFAULT: '6px',
        md: '8px',
        lg: '10px',
      },
      boxShadow: {
        panel: '0 8px 32px rgba(0, 0, 0, 0.45)',
        redglow: '0 0 24px rgba(225, 29, 46, 0.22)',
      },
    },
  },
  plugins: [],
}
