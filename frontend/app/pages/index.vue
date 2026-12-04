<script setup lang="ts">
const steps = [
  'Выберите тип встречи.',
  'Выберите дату и время в ближайшие 14 дней.',
  'Подтвердите бронирование — регистрация не нужна.',
]
</script>

<template>
  <section class="hero">
    <h1>Забронируйте встречу в удобное время</h1>
    <p class="lead">
      Выберите подходящий тип встречи и свободное время — без долгой переписки о том, когда всем
      удобно.
    </p>
    <NuxtLink to="/book" class="button">Записаться</NuxtLink>
  </section>

  <section class="how">
    <h2 id="how-it-works">Как это работает</h2>
    <ol aria-labelledby="how-it-works" class="steps">
      <li v-for="step in steps" :key="step">{{ step }}</li>
    </ol>
    <NuxtLink to="/book" class="button">Записаться</NuxtLink>
  </section>
</template>

<style scoped>
h1 {
  font-size: clamp(1.75rem, 5vw, 2.5rem);
}

.lead {
  max-width: 40em;
  margin: 0 0 24px;
  font-size: 1.125rem;
  color: #4b5563;
}

.how {
  margin-top: 48px;
}

.steps {
  margin: 0 0 24px;
  padding-left: 1.5em;
}

.steps li + li {
  margin-top: 8px;
}

.button {
  display: inline-block;
  padding: 12px 24px;
  border-radius: 8px;
  background: #2563eb;
  color: #fff;
  font-weight: 600;
  text-decoration: none;
}

.button:hover {
  background: #1d4ed8;
}

.button:focus-visible {
  outline: 3px solid #93c5fd;
  outline-offset: 2px;
}
</style>
