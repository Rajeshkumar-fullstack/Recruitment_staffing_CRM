/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '"Plus Jakarta Sans"',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'sans-serif',
        ],
      },
      colors: {
        crm: {
          primary: '#2563EB',
          hover: '#1D4ED8',
          navy: '#1E3A8A',
          deep: '#1E40AF',
          tint: '#EFF6FF',
          soft: '#DBEAFE',
          accent: '#38BDF8',
          ink: '#0F172A',
          muted: '#64748B',
          border: '#E2E8F0',
          page: '#F5F8FF',
          success: '#15803D',
          warning: '#B45309',
          danger: '#B91C1C',
        },
        brand: {
          50: '#EFF6FF',
          100: '#DBEAFE',
          200: '#E2E8F0',
          300: '#93C5FD',
          400: '#38BDF8',
          500: '#2563EB',
          600: '#2563EB',
          700: '#1D4ED8',
          800: '#1E40AF',
          900: '#1E3A8A',
          950: '#0F172A',
        },
      },
      borderRadius: {
        control: '10px',
        card: '16px',
        panel: '20px',
      },
      boxShadow: {
        card: '0 4px 16px -4px rgba(15, 23, 42, 0.05), 0 1px 3px 0 rgba(15, 23, 42, 0.03)',
        'card-hover':
          '0 12px 28px -6px rgba(37, 99, 235, 0.14), 0 4px 10px -4px rgba(15, 23, 42, 0.06)',
        'login-card':
          '0 16px 40px -12px rgba(37, 99, 235, 0.14), 0 2px 8px -2px rgba(15, 23, 42, 0.05)',
        'focus-blue': '0 0 0 4px rgba(37, 99, 235, 0.16)',
      },
      keyframes: {
        'crm-page-enter': {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'crm-card-enter': {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'crm-dropdown-enter': {
          '0%': { opacity: '0', transform: 'translateY(-4px) scale(0.98)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'crm-toast-enter': {
          '0%': { opacity: '0', transform: 'translateX(12px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
      },
      animation: {
        'page-enter': 'crm-page-enter 350ms cubic-bezier(0.22, 1, 0.36, 1) both',
        'card-enter': 'crm-card-enter 500ms cubic-bezier(0.22, 1, 0.36, 1) both',
        'dropdown-enter': 'crm-dropdown-enter 200ms cubic-bezier(0.22, 1, 0.36, 1) both',
        'toast-enter': 'crm-toast-enter 300ms cubic-bezier(0.22, 1, 0.36, 1) both',
      },
    },
  },
  plugins: [],
}
