<script setup lang="ts">
import { getHealth } from '~/api/generated'

// throwOnError makes a failed request reject, so useAsyncData reports it in `error`.
const { data: health, error } = await useAsyncData('health', async () => {
  const { data } = await getHealth({ throwOnError: true })
  return data
})
</script>

<template>
  <div>
    <NuxtRouteAnnouncer />
    <p data-testid="backend-status">
      Backend: {{ error ? 'unavailable' : (health?.status ?? 'loading') }}
    </p>
  </div>
</template>
