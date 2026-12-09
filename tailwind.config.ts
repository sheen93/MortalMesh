import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'var(--font-sans)',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
        mono: [
          'var(--font-mono)',
          'SF Mono',
          'Fira Code',
          'ui-monospace',
          'monospace',
        ],
        serif: ['var(--font-cormorant)', 'Georgia', 'serif'],
      },
      colors: {
        studio: {
          white: '#FFFFFF',
          grey: '#808080',
          black: '#000000',
        },
        'walnut-deep': '#1C1714',
        'vellum-warm': '#F3ECE0',
        'iron-gall': '#1E1B18',
        'brass-aged': '#B5945B',
        'glass-slate': 'rgba(24, 22, 20, 0.76)',
        'vermilion-bone': '#B93A32',
        'terracotta-flex': '#C76743',
        'cobalt-ext': '#3E638C',
        'sage-stab': '#4E7B61',
        'amber-spiral': '#C98B32',
        'silver-teal': '#7E9A9A',
        'apricot-fat': '#E6B38A',
        'col-erase-blue': '#2E73B8',
        'parchment-center': '#F5EEDD',
        'parchment-mid': '#EFE5CE',
        'parchment-edge': '#E7D9BC',
        'ink-primary': '#211C17',
        'ink-muted': '#4A3F33',
        'bone-ivory': '#FAF4E6',
        'bone-shadow': '#E4D3B2',
        'callout-vermilion': '#B83B4B',
        'callout-label': '#9B2C3B',
        'blueprint-guide': '#355E8C',
      },
    },
  },
  plugins: [],
};

export default config;
