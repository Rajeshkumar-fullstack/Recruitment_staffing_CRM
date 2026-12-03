import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Vite configuration for Recruitment & Staffing CRM (M1 Platform)
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: true,
  },
})
