<script setup lang="ts">
const { serviceName } = useAppConfig()
</script>

<template>
  <div class="page">
    <header class="header">
      <div class="container header-inner">
        <NuxtLink to="/" class="logo">
          <span class="logo-mark" aria-hidden="true" />
          {{ serviceName }}
        </NuxtLink>
      </div>
    </header>
    <main class="container content">
      <slot />
    </main>
  </div>
</template>

<style scoped>
.page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.container {
  width: 100%;
  max-width: var(--container);
  margin: 0 auto;
  padding: 0 16px;
}

@media (min-width: 640px) {
  .container {
    padding: 0 24px;
  }
}

.header {
  position: sticky;
  top: 0;
  z-index: 10;
  border-bottom: 1px solid var(--color-border);
  background: color-mix(in srgb, var(--color-bg) 85%, transparent);
  backdrop-filter: saturate(180%) blur(8px);
}

.header-inner {
  display: flex;
  align-items: center;
  min-height: 64px;
}

.logo {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-size: 1rem;
  font-weight: 700;
  letter-spacing: -0.01em;
  text-decoration: none;
}

.logo-mark {
  width: 22px;
  height: 22px;
  border-radius: 6px;
  background: var(--color-brand);
}

.content {
  flex: 1;
  padding-top: 48px;
  padding-bottom: 80px;
}
</style>
