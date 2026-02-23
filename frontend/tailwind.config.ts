import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        "gov-blue": "#003366",
        "gov-gold": "#C5A100",
        "gov-light": "#F8FAFC",
        "gov-dark": "#0F172A",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
export default config;
