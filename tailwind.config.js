/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        graphite: "#14171C",
        surface: "#1B1F26",
        card: "#1B1F26",
        border: "#2A2F38",
        grid: "#2A2F38",
        "text-primary": "#E6E9EF",
        "text-muted": "#8B93A1",
        verified: "#4ADE80",
        success: "#4ADE80",
        pending: "#E8A33D",
        unverified: "#E8A33D",
        background: "#14171C",
        foreground: "#E6E9EF",
      },
      fontFamily: {
        space: ["var(--font-space-grotesk)", "Space Grotesk", "sans-serif"],
        inter: ["var(--font-inter)", "Inter", "sans-serif"],
        mono: ["var(--font-ibm-plex-mono)", "IBM Plex Mono", "monospace"],
      },
    },
  },
  plugins: [],
};
