/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        "dark-bg": "#09090b",
        "dark-card": "#18181b",
        "dark-border": "#27272a",
        "neon-primary": "#10b981",
        "neon-secondary": "#3b82f6",
        "neon-accent": "#f43f5e",
      },
      borderRadius: {
        '3xl': '24px',
        '4xl': '32px',
      }
    },
  },
  plugins: [],
};

