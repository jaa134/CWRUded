export default {
  printWidth: 120,
  singleAttributePerLine: true,
  vueIndentScriptAndStyle: true,
  overrides: [
    {
      files: "*.vue",
      options: { htmlWhitespaceSensitivity: "ignore" },
    },
  ],
};
