/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: '#4F46E5',
        secondary: '#10B981',
        accent: '#F59E0B',
        ink: '#1E1B4B',
        paper: '#F6F4FF',
      },
      fontFamily: {
        sans: ['Nunito', 'sans-serif'],
        display: ['Fraunces', 'serif'],
      },
      boxShadow: {
        card: '0 10px 30px -18px rgba(79, 70, 229, 0.45)',
      },
    },
  },
  plugins: [],
};
