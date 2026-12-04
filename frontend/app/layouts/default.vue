<script setup lang="ts">
const { serviceName } = useAppConfig()
</script>

<template>
  <div class="layout">
    <header class="header">
      <NuxtLink to="/" class="logo">{{ serviceName }}</NuxtLink>
    </header>
    <main class="content">
      <slot />
    </main>
  </div>
</template>

<style scoped>
.layout {
  max-width: 960px;
  margin: 0 auto;
  padding: 0 16px;
}

.header {
  padding: 16px 0;
  border-bottom: 1px solid #e5e7eb;
}

.logo {
  font-size: 1.125rem;
  font-weight: 600;
  color: inherit;
  text-decoration: none;
}

.content {
  padding: 32px 0 48px;
}
</style>
