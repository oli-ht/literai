/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: '#1c1917',
        secondary: '#44403c',
        accent: '#78716c',
        ink: '#1c1917',
        paper: '#f5f5f4',
      },
      fontFamily: {
        sans: ['ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['Georgia', 'Times New Roman', 'serif'],
      },
      boxShadow: {
        card: 'none',
      },
    },
  },
  plugins: [],
};
