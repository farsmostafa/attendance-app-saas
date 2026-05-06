/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        canvas: '#F7F5F0',
        surface: '#FFFFFF',
        ink: '#1A1A1A',
        teal: '#06B6D4',
        blue: '#3B82F6',
        amber: '#F59E0B',
        red: '#EF4444',
      },
      fontFamily: {
        sans: ['Inter-Regular', 'Cairo-Regular'],
        medium: ['Inter-Medium', 'Cairo-Medium'],
        semibold: ['Inter-SemiBold', 'Cairo-SemiBold'],
        bold: ['Inter-Bold', 'Cairo-Bold'],
      },
    },
  },
  plugins: [],
};
