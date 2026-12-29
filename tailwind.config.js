/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // "Hang tag" palette: cobalt store colour, tag red for prices on sale, plain ink on a light ground.
        ink: { DEFAULT: '#16181D', soft: '#3A3F4A', muted: '#5E6573' },
        ground: '#F5F6F8',
        line: '#E3E5EA',
        cobalt: { 50: '#EDF0FD', 100: '#DCE2FB', 500: '#2242D6', 600: '#1B36B4', 700: '#162C92' },
        tag: { 50: '#FDEEEB', 500: '#E8412C', 600: '#C9331F' },
        // Kept so older class names still resolve while pages move to the new tokens.
        brand: { 50: '#EDF0FD', 100: '#DCE2FB', 500: '#2242D6', 600: '#1B36B4', 700: '#162C92' },
      },
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'sans-serif'],
      },
      borderRadius: { tag: '6px' },
    },
  },
  plugins: [],
};
