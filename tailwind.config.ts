import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        paper: "#fcfcfa",
        ink: "#111110",
        sub: "#76736a",
        line: "#d9d6ce",
      },
    },
  },
  plugins: [],
};
export default config;
