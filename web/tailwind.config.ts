import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#EEF3FF",
          100: "#D9E4FF",
          200: "#B3C7FF",
          300: "#8AA9FF",
          400: "#5C87FF",
          500: "#2F66FF",
          600: "#1B5BFF",
          700: "#1547D1",
          800: "#1239A8",
          900: "#0E2C82",
        },
        ink: {
          50: "#F6F8FB",
          100: "#EEF1F6",
          200: "#DFE4EC",
          300: "#C6CDD8",
          400: "#9AA4B2",
          500: "#6B7280",
          600: "#4B5563",
          700: "#374151",
          800: "#1F2937",
          900: "#0F172A",
        },
        status: {
          hold: "#F59E0B",
          done: "#10B981",
          progress: "#3B82F6",
          danger: "#E53E3E",
          neutral: "#6B7280",
        },
      },
      fontFamily: {
        sans: [
          "Pretendard",
          "Noto Sans KR",
          "system-ui",
          "-apple-system",
          "sans-serif",
        ],
      },
      boxShadow: {
        card: "0 1px 2px rgba(15, 23, 42, 0.04), 0 1px 3px rgba(15, 23, 42, 0.06)",
        floating: "0 12px 32px rgba(15, 23, 42, 0.12)",
      },
    },
  },
  plugins: [],
};

export default config;
