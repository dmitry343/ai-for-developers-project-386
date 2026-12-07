<script setup lang="ts">
// PROTOTYPE: Three variants of the guest booking flow, switchable via ?variant=, on /book/[id].
const route = useRoute()
const variant = computed(() => String(route.query.variant ?? 'A'))
const type = computed(() => protoMeetingTypes.find((t) => t.id === route.params.id))
useHead({ title: () => type.value?.name ?? 'Тип встречи не найден' })
</script>

<template>
  <div class="py-6">
    <div v-if="!type" class="mx-auto max-w-md py-12 text-center">
      <UIcon name="i-lucide-calendar-x" class="size-10 text-muted" />
      <h1 class="mt-4 text-2xl! font-bold">Тип встречи не найден</h1>
      <p class="mt-2 text-muted">Возможно, ссылка устарела или в ней опечатка.</p>
      <UButton class="mt-6" :to="{ path: '/book', query: { variant } }">Все типы встреч</UButton>
    </div>
    <template v-else>
      <ClientOnly>
        <PrototypeBookingA v-if="variant === 'A'" :type="type" />
        <PrototypeBookingB v-else-if="variant === 'B'" :type="type" />
        <PrototypeBookingC v-else :type="type" />
        <template #fallback><p class="text-muted">Загрузка…</p></template>
      </ClientOnly>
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
