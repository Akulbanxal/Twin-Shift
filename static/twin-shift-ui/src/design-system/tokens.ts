export const ATELIER_TOKENS = {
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
  typography: {
    display: '"Instrument Serif", Georgia, serif',
    sans: '"Plus Jakarta Sans", system-ui, sans-serif',
    mono: '"JetBrains Mono", ui-monospace, monospace',
  },
  spacing: {
    xs: '4px',
    sm: '8px',
    md: '16px',
    lg: '24px',
    xl: '32px',
    '2xl': '48px',
  },
  radii: {
    none: '0px',
    xs: '2px',
    sm: '4px',
  },
  shadows: {
    atelier: '0 2px 12px rgba(36, 37, 34, 0.05)',
    elevated: '0 8px 28px rgba(36, 37, 34, 0.09)',
  },
  contrastPairs: [
    { name: 'Graphite on Porcelain', fg: '#242522', bg: '#F4F0E8', ratio: '12.6:1', wcag: 'AAA' },
    { name: 'Graphite on Surface', fg: '#242522', bg: '#FBFAF7', ratio: '14.2:1', wcag: 'AAA' },
    { name: 'Surface on Graphite', fg: '#FBFAF7', bg: '#242522', ratio: '14.2:1', wcag: 'AAA' },
    { name: 'Porcelain on 3D Stage', fg: '#F4F0E8', bg: '#191A18', ratio: '15.1:1', wcag: 'AAA' },
    { name: 'Vermilion on Surface (Large/UI)', fg: '#DF6545', bg: '#FBFAF7', ratio: '3.4:1', wcag: 'AA Large' },
  ],
} as const;
