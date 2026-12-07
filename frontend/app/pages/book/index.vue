<script setup lang="ts">
// PROTOTYPE: Three variants of the guest catalog, switchable via ?variant=, on /book.
useHead({ title: 'Типы встреч' })
const route = useRoute()
const variant = computed(() => String(route.query.variant ?? 'A'))
const types = protoMeetingTypes
const dur = (m: number) =>
  m % 60 === 0 ? `${m / 60} ч` : m > 60 ? `${Math.floor(m / 60)} ч ${m % 60} мин` : `${m} мин`
const to = (id: string) => ({ path: `/book/${id}`, query: { variant: variant.value } })
</script>

<template>
  <div class="mx-auto max-w-3xl py-6">
    <!-- A: card grid -->
    <template v-if="variant === 'A'">
      <h1 class="mb-2 text-3xl! font-bold">Выберите тип встречи</h1>
      <p class="mb-6 text-muted">Затем выберите удобные дату и время.</p>
      <div class="grid gap-4 sm:grid-cols-2">
        <NuxtLink v-for="t in types" :key="t.id" :to="to(t.id)" class="block">
          <UCard class="h-full transition hover:ring-2 hover:ring-inverted">
            <div class="flex items-start justify-between gap-2">
              <h2 class="text-lg font-semibold">{{ t.name }}</h2>
              <UBadge variant="subtle" color="neutral" icon="i-lucide-clock">{{
                dur(t.durationMinutes)
              }}</UBadge>
            </div>
            <p v-if="t.description" class="mt-2 text-muted">{{ t.description }}</p>
          </UCard>
        </NuxtLink>
      </div>
    </template>

    <!-- B: stacked rows with chevron -->
    <template v-else-if="variant === 'B'">
      <h1 class="mb-6 text-2xl! font-bold">Запись на встречу</h1>
      <ul class="divide-y divide-default rounded-xl border border-default">
        <li v-for="t in types" :key="t.id">
          <NuxtLink :to="to(t.id)" class="flex items-center gap-4 p-4 hover:bg-elevated/50">
            <div class="min-w-0 flex-1">
              <p class="font-semibold">{{ t.name }}</p>
              <p v-if="t.description" class="truncate text-sm text-muted">{{ t.description }}</p>
            </div>
            <span class="text-sm text-muted">{{ dur(t.durationMinutes) }}</span>
            <UIcon name="i-lucide-chevron-right" class="text-muted" />
          </NuxtLink>
        </li>
      </ul>
    </template>

    <!-- C: compact table, explicit CTA per row -->
    <template v-else>
      <h1 class="mb-4 text-2xl! font-bold">Типы встреч</h1>
      <table class="w-full text-left">
        <thead class="text-sm text-muted">
          <tr>
            <th class="py-2">Тип встречи</th>
            <th class="py-2">Длительность</th>
            <th />
          </tr>
        </thead>
        <tbody class="divide-y divide-default">
          <tr v-for="t in types" :key="t.id">
            <td class="py-3 pr-4">
              <p class="font-medium">{{ t.name }}</p>
              <p v-if="t.description" class="text-sm text-muted">{{ t.description }}</p>
            </td>
            <td class="py-3 pr-4 whitespace-nowrap">{{ dur(t.durationMinutes) }}</td>
            <td class="py-3 text-right">
              <UButton :to="to(t.id)" size="sm">Выбрать время</UButton>
            </td>
          </tr>
        </tbody>
      </table>
    </template>

    <PrototypeSwitcher
      :variants="[
        { key: 'A', name: 'Одна страница' },
        { key: 'B', name: 'Мастер по шагам' },
        { key: 'C', name: 'Лента дней' },
      ]"
    />
  </div>
</template>
