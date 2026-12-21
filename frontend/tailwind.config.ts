import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          orange: "#FC8019",
          "orange-deep": "#E9680C",
          "orange-soft": "#FFF3E8",
        },
        surface: {
          bg: "#F8F9FB",
          card: "#FFFFFF",
          border: "#E5E7EB",
        },
        ink: {
          primary: "#18181B",
          secondary: "#71717A",
        },
        status: {
          success: "#16A34A",
          error: "#DC2626",
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Inter"', "system-ui", "-apple-system", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 3px 0 rgba(24, 24, 27, 0.06), 0 1px 2px -1px rgba(24, 24, 27, 0.04)",
        elevated: "0 10px 25px -5px rgba(24, 24, 27, 0.08), 0 8px 10px -6px rgba(24, 24, 27, 0.04)",
      },
    },
  },
  plugins: [],
};

export default config;
