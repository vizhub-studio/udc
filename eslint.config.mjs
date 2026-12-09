import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist/**", "node_modules/**"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["src/**/*.ts", "test/**/*.ts", "*.config.ts"],
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
    },
  },
  {
    files: [
      "scripts/**/*.{js,mjs}",
      "examples/**/*.{js,mjs}",
      "*.config.{js,mjs}",
    ],
    languageOptions: {
      // Node.js runtime globals used by these scripts.
      globals: {
        console: "readonly",
        URL: "readonly",
      },
    },
  },
);
