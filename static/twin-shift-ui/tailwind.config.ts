import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        porcelain: '#F4F0E8',
        surface: '#FBFAF7',
        graphite: '#242522',
        stage3d: '#191A18',
        vermilion: '#DF6545',
        pollen: '#D6C65B',
        moss: '#8D9A78',
        warmborder: '#D9D3C8',
      },
      fontFamily: {
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        atelier: '0 2px 12px rgba(36, 37, 34, 0.05)',
      },
    },
  },
  plugins: [],
};

export default config;
