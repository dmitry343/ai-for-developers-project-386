// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  // PROTOTYPE: Nuxt UI wired in only on the prototype branch.
  modules: ['@nuxt/ui'],
  ui: { fonts: false },
  colorMode: { preference: 'system' },
  css: ['~/assets/css/main.css'],
  runtimeConfig: {
    public: {
      // Laravel backend origin; override with NUXT_PUBLIC_API_BASE.
      apiBase: 'http://localhost:8000',
    },
  },
})
