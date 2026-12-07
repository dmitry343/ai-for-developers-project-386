<script setup lang="ts">
// Placeholder until the meeting type catalog and slot selection are designed.
useHead({ title: 'Бронирование' })
</script>

<template>
  <UCard
    as="section"
    class="mx-auto mt-6 max-w-xl text-center md:mt-12"
    :ui="{ body: 'flex flex-col items-center px-6 py-10 sm:px-12 sm:py-14' }"
  >
    <span
      class="mb-6 inline-flex size-14 items-center justify-center rounded-lg border border-default bg-muted text-highlighted"
      aria-hidden="true"
    >
      <UIcon name="i-lucide-calendar-clock" class="size-7" />
    </span>
    <h1 class="mb-4 text-3xl font-bold tracking-tight text-highlighted md:text-4xl">
      Бронирование
    </h1>
    <p class="mb-7 max-w-[28em] text-lg text-muted">
      Скоро здесь можно будет выбрать тип встречи и время.
    </p>
    <UButton to="/" variant="outline" color="neutral" size="lg">На главную</UButton>
  </UCard>
</template>
