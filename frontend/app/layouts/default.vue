<script setup lang="ts">
const { serviceName } = useAppConfig()
</script>

<template>
  <div class="page">
    <header class="header">
      <div class="container header-inner">
        <NuxtLink to="/" class="logo">
          <span class="logo-mark" aria-hidden="true">
            <CalendarIcon>
              <path d="M8 14h.01M12 14h.01M16 14h.01M8 17.5h.01M12 17.5h.01" />
            </CalendarIcon>
          </span>
          {{ serviceName }}
        </NuxtLink>
        <!-- PROTOTYPE: entry to the Owner section, per «Как Владелец попадает в свой раздел». -->
        <UButton
          to="/owner"
          variant="ghost"
          color="neutral"
          class="ml-auto"
          icon="i-lucide-user-round-cog"
        >
          Для владельца
        </UButton>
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
  /* Rounds the keyboard focus ring around the logo. */
  border-radius: var(--radius-sm);
}

.logo-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: var(--radius-sm);
  background: var(--color-brand);
  color: var(--color-brand-text);
  transition: background-color var(--transition-fast);
}

.logo:hover .logo-mark {
  background: var(--color-brand-hover);
}

.content {
  flex: 1;
  padding-top: 32px;
  padding-bottom: 64px;
}

@media (min-width: 768px) {
  .content {
    padding-top: 48px;
    padding-bottom: 80px;
  }
}
</style>
