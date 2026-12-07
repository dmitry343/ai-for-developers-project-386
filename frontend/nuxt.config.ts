// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  modules: ['@nuxt/ui'],
  css: ['~/assets/css/main.css'],
  // Neither the build nor the running app may reach external services (docs/adr/0003-nuxt-ui-for-frontend.md).
  ui: {
    // System font: @nuxt/fonts would download web fonts during the build.
    fonts: false,
  },
  icon: {
    // Lucide icons come from the local @iconify-json/lucide package and are bundled into the client:
    // no server endpoint (it would sit under /api, which belongs to Laravel) and no Iconify API.
    // Only icon names written literally in the code or app.config.ts are found by the scan.
    provider: 'none',
    serverBundle: false,
    clientBundle: { scan: true },
    fallbackToApi: false,
  },
  // Dark theme follows the system setting only; there is no switch.
  colorMode: { preference: 'system', fallback: 'light' },
  runtimeConfig: {
    public: {
      // Laravel backend origin; override with NUXT_PUBLIC_API_BASE.
      apiBase: 'http://localhost:8000',
    },
  },
})
