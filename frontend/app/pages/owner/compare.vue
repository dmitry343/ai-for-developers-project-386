<script setup lang="ts">
// PROTOTYPE: all Owner screen variants side by side, each in its own iframe (?bare hides the bar).
useHead({ title: 'Сравнение вариантов' })
const pages = [
  {
    title: 'Предстоящие встречи',
    path: '/owner/meetings',
    variants: [
      ['A', 'Повестка по дням'],
      ['B', 'Таблица'],
      ['C', 'Дни сбоку + карточки'],
    ],
  },
  {
    title: 'Типы встреч',
    path: '/owner/meeting-types',
    variants: [
      ['A', 'Список + форма рядом'],
      ['B', 'Список + модальное окно'],
      ['C', 'Форма раскрывается над списком'],
    ],
  },
]
</script>

<template>
  <div class="grid gap-10">
    <section v-for="p in pages" :key="p.path">
      <h1 class="mb-3 text-2xl! font-bold">{{ p.title }}</h1>
      <div class="grid gap-4 xl:grid-cols-3">
        <figure v-for="[key, name] in p.variants" :key="key" class="grid gap-2">
          <figcaption class="flex items-center justify-between text-sm">
            <span class="font-semibold">{{ key }} · {{ name }}</span>
            <NuxtLink :to="`${p.path}?variant=${key}`" class="text-muted underline"
              >открыть</NuxtLink
            >
          </figcaption>
          <iframe
            :src="`${p.path}?variant=${key}&bare=1`"
            class="h-[720px] w-full rounded-lg border border-default"
            loading="lazy"
          />
        </figure>
      </div>
    </section>
  </div>
</template>
