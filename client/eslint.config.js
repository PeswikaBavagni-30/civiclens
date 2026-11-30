import js from "@eslint/js";
import globals from "globals";
import hooks from "eslint-plugin-react-hooks";
export default [js.configs.recommended, {
  files: ["src/**/*.{js,jsx}"],
  languageOptions: { globals: globals.browser, parserOptions: { ecmaFeatures: { jsx: true } } },
  plugins: { hooks }, rules: { "hooks/rules-of-hooks": "error", "no-unused-vars": ["error", { varsIgnorePattern: "^[A-Z]" }] },
}];
