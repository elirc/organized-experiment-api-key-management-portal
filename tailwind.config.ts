import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0b1220",
        mist: "#ecf3ff",
        ocean: "#0f4c81",
        leaf: "#1d6f5f",
        sand: "#f4efe5",
        ember: "#bf4b39"
      },
      boxShadow: {
        panel: "0 18px 50px rgba(11, 18, 32, 0.10)"
      }
    }
  },
  plugins: []
};

export default config;
