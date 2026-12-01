/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ["'Outfit Variable'", "Outfit", "system-ui", "sans-serif"] },
      colors: {
        ink: { 950: "#05070f", 900: "#080b17", 800: "#0d1122", 700: "#141a31" },
        accent: { DEFAULT: "#3b5bff", soft: "#6a8bff" },
        ok: "#34d399",
        warn: "#fbbf24",
        bad: "#f87171",
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(106,139,255,0.35), 0 8px 40px -8px rgba(59,91,255,0.45)",
      },
    },
  },
  plugins: [],
};
