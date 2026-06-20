/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#1e3a5f',
          light: '#3b82f6',
        },
        success: '#16a34a',
        warning: '#ca8a04',
        danger: '#dc2626',
      }
    },
  },
  plugins: [],
}
