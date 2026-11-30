/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        canvas: 'var(--bg-canvas)',
        'ash-surface': '#F3F2EE',
        'off-white': '#FAF9F6',
        'obsidian-footer': '#141413',
        card: {
          DEFAULT: 'var(--bg-card)',
          raised: 'var(--bg-card-raised)',
        },
        border: {
          subtle: 'var(--border-subtle)',
          strong: 'var(--border-strong)',
          hairline: 'var(--border-hairline)',
        },
        tprimary: 'var(--text-primary)',
        tsecondary: 'var(--text-secondary)',
        tmuted: 'var(--text-muted)',
        charcoal: '#18181B',
        stone: {
          DEFAULT: '#6E6D68',
          hairline: '#DEDCD6',
        },
        thermal: {
          DEFAULT: 'var(--accent-thermal)',
          hover: 'var(--accent-thermal-hover)',
          tint: 'var(--accent-thermal-tint)',
          terracotta: '#B85D3B',
        },
        sustainability: {
          DEFAULT: 'var(--accent-sustainability)',
          hover: 'var(--accent-sustainability-hover)',
          tint: 'var(--accent-sustainability-tint)',
          sage: '#4A6B61',
        },
      },
      borderRadius: {
        'xs': '2px',
        'sm': '4px',
        'panel': '4px',
        'card': '4px',
        'element': '4px',
        'pill': '10px',
        'inspector': '10px',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Newsreader', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        'hairline': '0 0 0 1px var(--border-subtle)',
        'soft': '0 4px 20px -2px rgba(24, 24, 27, 0.05), 0 1px 3px -1px rgba(24, 24, 27, 0.03)',
        'soft-dark': '0 4px 24px -2px rgba(0, 0, 0, 0.4), 0 2px 8px -1px rgba(0, 0, 0, 0.3)',
      },
      animation: {
        'drift': 'ambient-drift 14s ease-in-out infinite alternate',
        'fade-in': 'reveal-in 650ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
      },
      keyframes: {
        'ambient-drift': {
          '0%': { transform: 'translate(0, 0) scale(1)' },
          '100%': { transform: 'translate(8px, -6px) scale(1.02)' },
        },
        'reveal-in': {
          '0%': { opacity: '0', transform: 'translateY(18px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};
