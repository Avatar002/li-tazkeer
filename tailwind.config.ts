import type { Config } from 'tailwindcss';

const token = (name: string): string => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ['./src/renderer/index.html', './src/renderer/src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: token('bg'),
        surface: token('surface'),
        'surface-2': token('surface-2'),
        line: token('line'),
        fg: token('fg'),
        muted: token('muted'),
        accent: token('accent'),
        'accent-fg': token('accent-fg'),
        gold: token('gold'),
        danger: token('danger'),
      },
      fontFamily: {
        sans: ['"Segoe UI"', 'system-ui', '"Noto Sans Arabic"', '"Noto Sans"', 'sans-serif'],
        quran: ['"Amiri Quran"', '"KFGQPC Uthmanic Script HAFS"', '"Noto Naskh Arabic"', '"Traditional Arabic"', 'serif'],
      },
      keyframes: {
        fadeUp: { from: { opacity: '0', transform: 'translateY(8px)' }, to: { opacity: '1', transform: 'none' } },
        drift: { '0%,100%': { transform: 'translate(0,0)' }, '50%': { transform: 'translate(14px,-10px)' } },
        twinkle: { '0%,100%': { opacity: '0.15' }, '50%': { opacity: '0.7' } },
        pulseRing: { '0%': { transform: 'scale(1)', opacity: '0.5' }, '100%': { transform: 'scale(1.35)', opacity: '0' } },
        shrink: { from: { transform: 'scaleX(1)' }, to: { transform: 'scaleX(0)' } },
      },
      animation: {
        'fade-up': 'fadeUp .35s ease-out both',
        drift: 'drift 90s ease-in-out infinite',
        twinkle: 'twinkle 6s ease-in-out infinite',
        'pulse-ring': 'pulseRing 1.2s ease-out',
      },
    },
  },
  plugins: [],
} satisfies Config;
