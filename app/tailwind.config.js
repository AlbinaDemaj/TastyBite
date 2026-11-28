/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        cream: "#FFF7EE",
        flour: "#F5EADB",
        crust: "#E8D9C4",
        espresso: "#2B1D14",
        cocoa: "#4A3426",
        nutmeg: "#7D6656",
        butter: "#F6C453",
        tomato: { DEFAULT: "#E85D3F", dark: "#C9472B" },
        basil: "#3F7D4E",
      },
      fontFamily: {
        display: ["'Young Serif'", "Georgia", "serif"],
        sans: ["'Plus Jakarta Sans'", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(43,29,20,.05), 0 12px 30px -14px rgba(43,29,20,.22)",
        lift: "0 30px 60px -25px rgba(43,29,20,.4)",
      },
      keyframes: {
        "fade-in": { from: { opacity: 0 }, to: { opacity: 1 } },
        shimmer: { from: { backgroundPosition: "-200% 0" }, to: { backgroundPosition: "200% 0" } },
      },
      animation: {
        "fade-in": "fade-in .4s ease-out both",
        shimmer: "shimmer 1.6s linear infinite",
      },
    },
  },
  plugins: [],
};
