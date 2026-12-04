<script setup lang="ts">
const steps = [
  'Выберите тип встречи.',
  'Выберите дату и время в ближайшие 14 дней.',
  'Подтвердите бронирование — регистрация не нужна.',
]
</script>

<template>
  <section class="hero">
    <p class="eyebrow">Бронирование встреч онлайн</p>
    <h1>Забронируйте встречу в удобное время</h1>
    <p class="lead">
      Выберите подходящий тип встречи и свободное время — без долгой переписки о том, когда всем
      удобно.
    </p>
    <NuxtLink to="/book" class="button button-lg">Записаться</NuxtLink>
  </section>

  <section class="how" aria-labelledby="how-it-works">
    <h2 id="how-it-works">Как это работает</h2>
    <!-- role="list" keeps list semantics in Safari, which drops them with list-style: none. -->
    <ol role="list" aria-labelledby="how-it-works" class="steps">
      <li v-for="(step, index) in steps" :key="step" class="step">
        <span class="step-number" aria-hidden="true">{{ index + 1 }}</span>
        <p class="step-text">{{ step }}</p>
      </li>
    </ol>
    <div class="how-cta">
      <NuxtLink to="/book" class="button button-lg">Записаться</NuxtLink>
    </div>
  </section>
</template>

<style scoped>
.hero {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  max-width: 760px;
  margin: 0 auto;
  padding: 32px 0 24px;
  text-align: center;
}

/* Soft glow behind the headline; decorative only. */
.hero::before {
  content: '';
  position: absolute;
  inset: -48px 0 auto;
  height: 320px;
  z-index: -1;
  background: radial-gradient(
    ellipse 60% 70% at 50% 0%,
    color-mix(in srgb, var(--color-text) 6%, transparent),
    transparent 70%
  );
  pointer-events: none;
}

.eyebrow {
  display: inline-flex;
  align-items: center;
  margin-bottom: 20px;
  padding: 4px 12px;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  background: var(--color-surface);
  color: var(--color-text-muted);
  font-size: 0.875rem;
  font-weight: 500;
}

.lead {
  max-width: 34em;
  margin-bottom: 32px;
  font-size: clamp(1.0625rem, 0.5vw + 1rem, 1.25rem);
  color: var(--color-text-muted);
  text-wrap: pretty;
}

.button-lg {
  min-height: 48px;
  padding: 12px 28px;
  font-size: 1.0625rem;
}

.how {
  margin-top: 48px;
  padding-top: 48px;
  border-top: 1px solid var(--color-border);
}

@media (min-width: 768px) {
  .how {
    margin-top: 80px;
    padding-top: 64px;
  }
}

.how h2 {
  margin-bottom: 32px;
  text-align: center;
}

.steps {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
  margin: 0;
  padding: 0;
  list-style: none;
}

@media (min-width: 768px) {
  .steps {
    grid-template-columns: repeat(3, 1fr);
    gap: 20px;
  }
}

.step {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 24px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
  transition:
    box-shadow 0.2s ease,
    border-color 0.2s ease;
}

.step:hover {
  border-color: var(--color-border-strong);
  box-shadow: var(--shadow-card-hover);
}

.step-number {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: var(--radius-sm);
  background: var(--color-bg-subtle);
  border: 1px solid var(--color-border);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.step-text {
  margin: 0;
  font-size: 1.0625rem;
  font-weight: 500;
  line-height: 1.45;
}

.how-cta {
  display: flex;
  justify-content: center;
  margin-top: 40px;
}
</style>
