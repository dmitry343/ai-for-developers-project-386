<script setup lang="ts">
const { serviceName } = useAppConfig()

// Pages set only their own part of the title; the home page sets none and gets the bare service name.
useHead({
  htmlAttrs: { lang: 'ru' },
  titleTemplate: (title) => (title ? `${title} — ${serviceName}` : serviceName),
})
</script>

<template>
  <NuxtRouteAnnouncer />
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
