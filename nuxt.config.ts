const siteUrl = process.env.NUXT_PUBLIC_SITE_URL;
const title = "CWRUded · Explore campus";
const description =
  "See how busy campus gets at Case Western Reserve University. Find quiet study spaces by floor, compare places and plan your day with simulated data.";
const preview = siteUrl
  ? new URL("/social-preview.png", siteUrl).href
  : "https://raw.githubusercontent.com/jaa134/CWRUded/main/public/social-preview.png";
const imageAlt =
  "CWRUded campus map with sample crowd levels at Kelvin Smith Library, Thwing Center and nearby buildings.";

export default defineNuxtConfig({
  compatibilityDate: "2025-12-01",
  telemetry: false,
  devtools: { enabled: false },
  css: ["@fontsource-variable/dm-sans", "@fontsource-variable/outfit", "~/assets/main.css"],
  hooks: {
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
        { property: "og:type", content: "website" },
        { property: "og:site_name", content: "CWRUded" },
        ...(siteUrl ? [{ property: "og:url", content: siteUrl }] : []),
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:image", content: preview },
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "630" },
        { property: "og:image:type", content: "image/png" },
        { property: "og:image:alt", content: imageAlt },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: preview },
        { name: "twitter:image:alt", content: imageAlt },
      ],
      link: [
        ...(siteUrl ? [{ rel: "canonical" as const, href: siteUrl }] : []),
        { rel: "icon", href: "/favicon.ico", sizes: "16x16 32x32 48x48" },
        { rel: "icon", href: "/favicon-32x32.png", type: "image/png", sizes: "32x32" },
        { rel: "icon", href: "/favicon-16x16.png", type: "image/png", sizes: "16x16" },
        { rel: "icon", href: "/mark.svg", type: "image/svg+xml", sizes: "any" },
        { rel: "apple-touch-icon", href: "/apple-touch-icon.png", sizes: "180x180" },
        { rel: "apple-touch-icon", href: "/apple-touch-icon-167.png", sizes: "167x167" },
        { rel: "apple-touch-icon", href: "/apple-touch-icon-152.png", sizes: "152x152" },
        { rel: "mask-icon", href: "/safari-pinned-tab.svg", color: "#3159e9" },
        { rel: "manifest", href: "/site.webmanifest" },
      ],
    },
  },
});
