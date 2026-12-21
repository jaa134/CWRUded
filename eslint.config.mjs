import { createConfigForNuxt } from "@nuxt/eslint-config/flat";
import prettier from "eslint-config-prettier/flat";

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
    },
  },
  prettier,
);
