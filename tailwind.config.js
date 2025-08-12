/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class', // Enable class-based dark mode
  theme: {
    extend: {
      colors: {
        'medical-primary': '#0d3b66',
        'medical-secondary': '#2a7de1',
        'medical-accent': '#00a86b',
        'medical-success': '#10b981',
        'medical-warning': '#f59e0b',
        'medical-error': '#ef4444',
        'medical-light': '#f8fafc',
        'medical-dark': '#1e293b',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'Avenir', 'Helvetica', 'Arial', 'sans-serif'],
      },
      // Add dark mode variants
      backgroundColor: {
        'dark-bg': '#0f172a',
        'dark-card': '#1e293b',
        'dark-hover': '#334155',
      },
      textColor: {
        'dark-primary': '#f1f5f9',
        'dark-secondary': '#cbd5e1',
        'dark-muted': '#94a3b8',
      },
      borderColor: {
        'dark-border': '#374151',
      },
    },
  },
  plugins: [],
};