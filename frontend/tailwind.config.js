/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#4F46E5",
        secondary: "#6366F1",

        success: "#10B981",
        warning: "#F59E0B",
        danger: "#EF4444",

        background: "#F8FAFC",
        surface: "#FFFFFF",

        border: "#E5E7EB",

        text: {
          DEFAULT: "#111827",
          light: "#6B7280",
          muted: "#9CA3AF",
        },
      },

      fontFamily: {
        sans: ["Inter", "sans-serif"],
      },

      borderRadius: {
        xl: "14px",
        "2xl": "18px",
      },

      boxShadow: {
        card: "0 6px 24px rgba(15,23,42,0.08)",
        soft: "0 2px 8px rgba(0,0,0,.06)",
      },

      spacing: {
        18: "4.5rem",
      },

      screens: {
        xs: "480px",
      },
    },
  },
  plugins: [],
};