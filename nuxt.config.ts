const siteUrl = process.env.NUXT_PUBLIC_SITE_URL;
const title = "CWRUded · Explore campus";

const description =
  "See how busy campus gets at Case Western Reserve University. Find quiet study spaces by floor, compare places and plan your day with simulated data.";

const imageUrl = (file: string) =>
  siteUrl ? new URL("/" + file, siteUrl).href : "https://raw.githubusercontent.com/jaa134/CWRUded/main/public/" + file;

const imageAlt =
  "CWRUded campus map with sample crowd levels at Kelvin Smith Library, Thwing Center and nearby buildings.";

export default defineNuxtConfig({
  compatibilityDate: "2025-12-01",
  telemetry: false,
  typescript: {
    tsConfig: {
      compilerOptions: { noUnusedLocals: true, noUnusedParameters: true },
    },
  },
  components: [{ path: "~/components", pathPrefix: false }],
  devtools: { enabled: false },
  postcss: { plugins: { "postcss-custom-media": {} } },
  css: ["@fontsource-variable/dm-sans", "@fontsource-variable/outfit", "~/assets/main.css"],
  hooks: {
    // Let students who only use the map skip the other tabs' JavaScript.
    "build:manifest"(manifest) {
      for (const chunk of Object.values(manifest)) {
        if (!chunk.isEntry && chunk.file.endsWith(".js")) chunk.prefetch = false;
      }
    },
    // Nuxt still supplies the old CSS option when preparing Vite's client and server.
    "vite:extendConfig"(config) {
      if (config.css?.devSourcemap === undefined) return;
      const css = config.css.devSourcemap;
      delete config.css.devSourcemap;
      const maps = config.dev?.sourcemap;
      if (typeof maps !== "boolean") Object.assign(config, { dev: { ...config.dev, sourcemap: { css, ...maps } } });
    },
  },
  app: {
    head: {
      title,
      script: [
        {
          innerHTML: `(() => {
          let theme
          try { theme = localStorage.getItem('cwruded-appearance') } catch {}
          document.documentElement.dataset.theme = theme === 'dark' || theme === 'light'
            ? theme : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
        })()`,
          tagPriority: "critical",
        },
      ],
      htmlAttrs: { lang: "en" },
      viewport: "width=device-width, initial-scale=1, viewport-fit=cover",
      meta: [
        { name: "description", content: description },
        { name: "application-name", content: "CWRUded" },
        { name: "theme-color", content: "#ffffff" },
        { name: "apple-mobile-web-app-title", content: "CWRUded" },
        { name: "apple-mobile-web-app-capable", content: "yes" },
        { name: "apple-mobile-web-app-status-bar-style", content: "default" },
        { name: "mobile-web-app-capable", content: "yes" },
        { property: "og:locale", content: "en_US" },
        { property: "og:type", content: "website" },
        { property: "og:site_name", content: "CWRUded" },
        ...(siteUrl ? [{ property: "og:url", content: siteUrl }] : []),
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:image", content: imageUrl("social-preview.png") },
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "630" },
        { property: "og:image:type", content: "image/png" },
        { property: "og:image:alt", content: imageAlt },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: imageUrl("social-wide.png") },
        {
          name: "twitter:image:alt",
          content:
            "Find a quiet floor. Simulated readings at Kelvin Smith Library show the third floor at 39% and the first floor at 80%.",
        },
      ],
      link: [
        ...(siteUrl ? [{ rel: "canonical" as const, href: siteUrl }] : []),
        { rel: "icon", href: "/favicon.ico", sizes: "16x16 32x32 48x48" },
        ...[16, 32, 48].map((size) => ({
          rel: "icon" as const,
          href: `/favicon-${size}x${size}.png`,
          type: "image/png",
          sizes: `${size}x${size}`,
        })),
        { rel: "icon", href: "/favicon.svg", type: "image/svg+xml", sizes: "any" },
        ...[120, 152, 167, 180].map((size) => ({
          rel: "apple-touch-icon" as const,
          href: size === 180 ? "/apple-touch-icon.png" : `/apple-touch-icon-${size}.png`,
          sizes: `${size}x${size}`,
        })),
        { rel: "mask-icon", href: "/safari-pinned-tab.svg", color: "#3159e9" },
        { rel: "manifest", href: "/site.webmanifest", type: "application/manifest+json" },
      ],
    },
  },
});
