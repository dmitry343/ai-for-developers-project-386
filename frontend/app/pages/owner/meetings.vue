<script setup lang="ts">
// PROTOTYPE: Three variants of the Owner's upcoming meetings list, switchable via ?variant=,
// on /owner/meetings.
useHead({ title: 'Предстоящие встречи' })
const route = useRoute()
const variant = computed(() => String(route.query.variant ?? 'A'))
const controls = useOwnerControls()
</script>

<template>
  <div>
    <PrototypeOwnerTabs />
    <ClientOnly>
      <PrototypeOwnerMeetingsA v-if="variant === 'A'" :key="`A${controls.empty}`" />
      <PrototypeOwnerMeetingsB v-else-if="variant === 'B'" :key="`B${controls.empty}`" />
      <PrototypeOwnerMeetingsC v-else :key="`C${controls.empty}`" />
      <template #fallback><p class="text-muted">Загрузка…</p></template>
    </ClientOnly>
    <PrototypeSwitcher
      :variants="[
        { key: 'A', name: 'Повестка по дням' },
        { key: 'B', name: 'Таблица' },
        { key: 'C', name: 'Дни сбоку + карточки' },
      ]"
    >
      <label
        ><input v-model="controls.empty" type="checkbox" /> нет ни одной Предстоящей встречи</label
      >
      <NuxtLink class="underline" :to="{ path: '/owner/meeting-types', query: route.query }"
        >→ Типы встреч</NuxtLink
      >
    </PrototypeSwitcher>
  </div>
</template>
