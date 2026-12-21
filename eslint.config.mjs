import { createConfigForNuxt } from "@nuxt/eslint-config/flat";
import stylistic from "@stylistic/eslint-plugin";
import prettier from "eslint-config-prettier/flat";

// Group short declarations, but give functions and larger statements their own space.
const separatedStatements = [
  "function",
  "multiline-block-like",
  "multiline-const",
  "multiline-let",
  "multiline-type",
  "multiline-export",
  "multiline-expression",
  "multiline-return",
];

export default createConfigForNuxt(
  {},
  { ignores: ["playwright-report/**", "test-results/**"] },
  {
    files: ["**/*.{ts,vue}"],
    rules: {
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports", fixStyle: "inline-type-imports" },
      ],
      "@typescript-eslint/naming-convention": ["error", { selector: "typeLike", format: ["PascalCase"] }],
    },
  },
  {
    files: ["app/components/**/*.vue"],
    rules: {
      "vue/multi-word-component-names": "error",
      "vue/component-name-in-template-casing": ["error", "PascalCase"],
      "vue/no-unused-refs": "error",
      "vue/no-unused-vars": "error",
    },
  },
  prettier,

  // Prettier preserves these blank lines. ESLint inserts them when they are missing.
  {
    files: ["**/*.{ts,vue,mjs}"],
    plugins: { "@stylistic": stylistic },
    rules: {
      "one-var": ["error", "never"],
      "@stylistic/padding-line-between-statements": [
        "error",
        { blankLine: "always", prev: "import", next: "*" },
        { blankLine: "any", prev: "import", next: "import" },
        { blankLine: "always", prev: "*", next: separatedStatements },
        { blankLine: "always", prev: separatedStatements, next: "*" },
      ],
    },
  },

  {
    files: ["**/*.vue"],
    rules: {
      "vue/padding-line-between-blocks": ["error", "always"],
      "vue/padding-line-between-tags": ["error", [{ blankLine: "always", prev: "*:multi-line", next: "*:multi-line" }]],
    },
  },
);
