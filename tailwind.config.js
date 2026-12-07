/**
 * Tokens mirror DESIGN.md (Viễn Thông 88 - VT88 Figma design system). Update both files together.
 */
module.exports = {
  darkMode: ["selector", '[zaui-theme="dark"]'],
  content: ["./src/**/*.{js,jsx,ts,tsx,vue}"],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#0754BF",
          active: "#073775",
          strong: "#073775",
          soft: "#E7F2FF",
          disabled: "#B3CEEF",
          sky: "#08A9ED",
        },
        accent: {
          DEFAULT: "#F97916",
          active: "#EA580C",
          soft: "#FFF1E4",
          dark: "#8C3707",
        },
        ink: "#102747",
        body: "#344860",
        muted: {
          DEFAULT: "#53647C",
          soft: "#7B8CA3",
        },
        hairline: {
          DEFAULT: "#CBD8E7",
          soft: "#E2EAF4",
          strong: "#9EB3CC",
        },
        canvas: "#F4F7FB",
        surface: {
          DEFAULT: "#FFFFFF",
          soft: "#F4F7FB",
          subtle: "#E9EFF6",
          strong: "#E9EFF6",
        },
        success: {
          bg: "#E4F5EB",
          text: "#15613C",
        },
        warning: {
          bg: "#FFF1E4",
          text: "#8C3707",
        },
        danger: {
          DEFAULT: "#A6262F",
          hover: "#8A1E26",
          bg: "#FDEBEA",
          text: "#A6262F",
        },
        info: {
          bg: "#E7F2FF",
          text: "#073775",
        },
        legal: "#0754BF",
      },
      fontFamily: {
        sans: [
          "Be Vietnam Pro",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "sans-serif",
        ],
        mono: ["Roboto Mono", "monospace"],
      },
      fontSize: {
        display: ["46px", { lineHeight: "54px", letterSpacing: "-1.4px", fontWeight: "700" }],
        h1: ["28px", { lineHeight: "36px", letterSpacing: "-0.45px", fontWeight: "700" }],
        h2: ["20px", { lineHeight: "28px", letterSpacing: "-0.2px", fontWeight: "700" }],
        title: ["16px", { lineHeight: "24px", fontWeight: "600" }],
        body: ["14px", { lineHeight: "22px", fontWeight: "400" }],
        label: ["14px", { lineHeight: "20px", fontWeight: "600" }],
        small: ["12px", { lineHeight: "18px", fontWeight: "400" }],
        micro: ["11px", { lineHeight: "16px", fontWeight: "600" }],
        price: ["20px", { lineHeight: "28px", letterSpacing: "-0.2px", fontWeight: "700" }],
        // Legacy aliases preserved for backward compatibility
        "display-xl": ["28px", { lineHeight: "36px", letterSpacing: "-0.45px", fontWeight: "700" }],
        "display-lg": ["22px", { lineHeight: "1.2", letterSpacing: "-0.32px", fontWeight: "700" }],
        "display-md": ["20px", { lineHeight: "28px", letterSpacing: "-0.2px", fontWeight: "700" }],
        "display-sm": ["20px", { lineHeight: "28px", letterSpacing: "-0.2px", fontWeight: "600" }],
        "title-md": ["16px", { lineHeight: "24px", fontWeight: "600" }],
        "title-sm": ["16px", { lineHeight: "24px", fontWeight: "500" }],
        "body-md": ["16px", { lineHeight: "1.5", fontWeight: "400" }],
        "body-sm": ["14px", { lineHeight: "22px", fontWeight: "400" }],
        caption: ["14px", { lineHeight: "20px", fontWeight: "600" }],
        "caption-sm": ["12px", { lineHeight: "18px", fontWeight: "400" }],
        badge: ["11px", { lineHeight: "16px", fontWeight: "600" }],
      },
      borderRadius: {
        none: "0px",
        xs: "4px",
        sm: "8px",
        md: "16px",
        lg: "20px",
        xl: "24px",
        full: "9999px",
      },
      spacing: {
        xxs: "2px",
        xs: "4px",
        sm: "8px",
        md: "12px",
        base: "16px",
        lg: "24px",
        xl: "32px",
        xxl: "48px",
        section: "64px",
      },
      boxShadow: {
        card: "0 1px 2px rgba(16, 39, 71, 0.04)",
        float: "0 6px 20px rgba(16, 39, 71, 0.08), 0 1px 3px rgba(16, 39, 71, 0.04)",
      },
    },
  },
};
