import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#3730A3",
          deep: "#1F108E",
          dark: "#0F0069",
          tint: "#E2DFFF",
          surface: "#F2F3FF",
        },
        amber: {
          brand: "#FEA619",
          accent: "#F59E0B",
          tint: "#FFDDB8",
          ink: "#2A1700",
          dark: "#653E00",
        },
        surface: {
          canvas: "#FAF8FF",
          slate: "#F8FAFC",
          card: "#FFFFFF",
          border: "#C8C4D5",
          subtle: "#EAEDFF",
        },
        ink: {
          DEFAULT: "#131B2E",
          secondary: "#464553",
          muted: "#777584",
        },
        status: {
          success: "#16A34A",
          warning: "#EA580C",
          danger: "#DC2626",
          dangerDeep: "#BA1A1A",
          dangerBg: "#FFDAD6",
          dangerInk: "#93000A",
        },
      },
      fontFamily: {
        sans: [
          "var(--font-ibm-plex-arabic)",
          "var(--font-cairo)",
          "IBM Plex Sans Arabic",
          "Cairo",
          "Tahoma",
          "sans-serif",
        ],
      },
      borderRadius: {
        card: "12px",
      },
      boxShadow: {
        card: "0px 1px 2px 0px rgba(0, 0, 0, 0.05)",
        elevated: "0px 4px 16px 0px rgba(15, 23, 42, 0.08)",
        soft: "0px 4px 6px -1px rgba(0, 0, 0, 0.1), 0px 2px 4px -2px rgba(0, 0, 0, 0.1)",
      },
    },
  },
  plugins: [],
};

export default config;
