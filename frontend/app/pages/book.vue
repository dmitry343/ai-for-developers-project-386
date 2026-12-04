<script setup lang="ts">
// Placeholder until the meeting type catalog and slot selection are designed.
useHead({ title: 'Бронирование' })
</script>

<template>
  <section class="stub">
    <span class="stub-icon" aria-hidden="true">
      <CalendarIcon :size="28" :stroke-width="1.75">
        <path d="M12 12.5v3l2 1.5" />
      </CalendarIcon>
    </span>
    <h1 class="stub-title">Бронирование</h1>
    <p class="stub-text">Скоро здесь можно будет выбрать тип встречи и время.</p>
    <NuxtLink to="/" class="button button-secondary">На главную</NuxtLink>
  </section>
</template>

<style scoped>
.stub {
  display: flex;
  flex-direction: column;
  align-items: center;
  max-width: 560px;
  margin: 24px auto 0;
  padding: 40px 24px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
  text-align: center;
}

@media (min-width: 768px) {
  .stub {
    margin-top: 48px;
    padding: 56px 48px;
  }
}

.stub-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  margin-bottom: 24px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-bg-subtle);
  color: var(--color-text);
}

.stub-title {
  font-size: clamp(1.75rem, 2vw + 1rem, 2.25rem);
}

.stub-text {
  max-width: 28em;
  margin-bottom: 28px;
  font-size: var(--text-lg);
  color: var(--color-text-muted);
}
</style>
