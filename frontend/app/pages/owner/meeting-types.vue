<script setup lang="ts">
// PROTOTYPE: Three variants of the Owner's meeting types page with the create form,
// switchable via ?variant=, on /owner/meeting-types.
useHead({ title: 'Типы встреч' })
const route = useRoute()
const variant = computed(() => String(route.query.variant ?? 'A'))
const controls = useOwnerControls()
</script>

<template>
  <div>
    <PrototypeOwnerTabs />
    <ClientOnly>
      <PrototypeOwnerTypesA v-if="variant === 'A'" />
      <PrototypeOwnerTypesB v-else-if="variant === 'B'" />
      <PrototypeOwnerTypesC v-else />
      <template #fallback><p class="text-muted">Загрузка…</p></template>
    </ClientOnly>
    <PrototypeSwitcher
      :variants="[
        { key: 'A', name: 'Список + форма рядом' },
        { key: 'B', name: 'Список + модальное окно' },
        { key: 'C', name: 'Форма раскрывается над списком' },
      ]"
    >
      <label
        ><input v-model="controls.skipClientValidation" type="checkbox" /> без проверки в браузере
        (видно 422 от сервера)</label
      >
      <label
        ><input v-model="controls.createError" type="checkbox" /> следующее создание → 503</label
      >
      <p class="opacity-80">Занятые идентификаторы: intro, consultation, workshop</p>
      <NuxtLink class="underline" :to="{ path: '/owner/meetings', query: route.query }"
        >→ Встречи</NuxtLink
      >
    </PrototypeSwitcher>
  </div>
</template>
