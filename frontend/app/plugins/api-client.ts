import { client } from '~/api/generated/client.gen'

// Points the generated SDK at the backend from runtime config, so the URL is not baked in at generation time.
export default defineNuxtPlugin(() => {
  const config = useRuntimeConfig()
  client.setConfig({ baseUrl: config.public.apiBase })
})
