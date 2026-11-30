export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: { extend: {
    colors: {
      peacock: { 50: "#eef8fa", 100: "#d5eef3", 200: "#a9dce6", 500: "#0090ad", 600: "#007a96", 700: "#00627a", 800: "#004e62", 900: "#003a4a" },
      leaf: { 50: "#ecfaf4", 100: "#cff3e2", 400: "#34c48b", 600: "#0b8457", 700: "#086b46" },
    },
    fontFamily: { sans: ["Segoe UI", "Nirmala UI", "system-ui", "Noto Sans Devanagari", "Noto Sans Telugu", "sans-serif"] },
  } },
};
