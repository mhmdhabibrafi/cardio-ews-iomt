/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        clinical: {
          navy: '#0f172a',
          surface: '#1e293b',
          border: '#334155',
          text: '#f8fafc',
          muted: '#94a3b8',
        },
        severity: {
          normal: '#10b981',
          warning: '#f59e0b',
          critical: '#ef4444',
          unreliable: '#8b5cf6',
          disconnected: '#64748b',
        },
      },
    },
  },
  plugins: [],
};
