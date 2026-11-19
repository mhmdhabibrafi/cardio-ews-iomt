/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563EB', // Primary
          700: '#1D4ED8', // Primary Hover
          800: '#1e40af',
          900: '#1e3a8a',
          950: '#172554',
        },
        medical: {
          teal: '#0D9488',
          normal: '#16A34A',
          warning: '#D97706',
          critical: '#DC2626',
          unreliable: '#7C3AED',
          disconnected: '#64748B',
        },
        surface: {
          light: '#FFFFFF',
          dark: '#111C2E',
          darkElevated: '#172338',
        },
        page: {
          light: '#F7F9FC',
          dark: '#0B1220',
        },
        border: {
          light: '#E5EAF1',
          dark: '#273449',
        },
      },
      fontFamily: {
        heading: ['var(--font-heading)', 'Plus Jakarta Sans', 'sans-serif'],
        sans: ['var(--font-body)', 'Inter', 'sans-serif'],
        mono: ['var(--font-mono)', 'Roboto Mono', 'monospace'],
      },
      boxShadow: {
        'soft-sm': '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        'soft': '0 2px 8px -2px rgba(16, 24, 40, 0.06), 0 1px 4px -1px rgba(16, 24, 40, 0.04)',
        'soft-md': '0 4px 16px -4px rgba(16, 24, 40, 0.08), 0 2px 6px -2px rgba(16, 24, 40, 0.03)',
        'soft-lg': '0 12px 24px -6px rgba(16, 24, 40, 0.12), 0 4px 8px -2px rgba(16, 24, 40, 0.04)',
        'glow-teal': '0 0 20px -3px rgba(13, 148, 136, 0.25)',
        'glow-critical': '0 0 20px -3px rgba(220, 38, 38, 0.35)',
      },
      spacing: {
        'sidebar-w': '256px',
        'sidebar-collapsed': '76px',
        'header-h': '72px',
      },
      borderRadius: {
        'card': '16px',
        'btn': '11px',
      },
      animation: {
        'pulse-subtle': 'pulseSubtle 2.5s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'sweep': 'sweep 4s linear infinite',
      },
      keyframes: {
        pulseSubtle: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.65' },
        },
      },
    },
  },
  plugins: [],
};
