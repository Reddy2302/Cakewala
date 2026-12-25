import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#FCF8F3',
        cream: '#FFFDF9',
        pastelPink: '#F4C2C2',
        blush: '#FADADD',
        chocolate: '#4A2C2A',
        cocoa: '#2B1816',
        roseGold: '#C88A7B',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
} satisfies Config;
