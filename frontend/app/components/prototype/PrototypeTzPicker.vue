<script setup lang="ts">
// PROTOTYPE: three takes on the Viewing time zone switcher.
//  full    — one flat searchable list of all ~418 IANA zones sorted by offset (Cal.com style)
//  grouped — searchable list grouped: device / Owner / popular / all
//  inline  — a sentence with a link that opens a modal with search
const props = defineProps<{ mode: 'full' | 'grouped' | 'inline'; ownerTz: string }>()
const { tz, browserTz, reset, isChosen, suspicious } = useViewingTz()
const all = allTimeZones()
const label = (z: string) => `${z.replaceAll('_', ' ')} ${tzOffsetLabel(z)}`

const groupedItems = computed(() => [
  [
    { type: 'label' as const, label: 'Ваше устройство' },
    { value: browserTz.value, label: label(browserTz.value) },
  ],
  [
    { type: 'label' as const, label: 'Часовой пояс Владельца' },
    { value: props.ownerTz, label: label(props.ownerTz) },
  ],
  [
    { type: 'label' as const, label: 'Популярные' },
    ...popularTimeZones.map((z) => ({ value: z, label: label(z) })),
  ],
  [{ type: 'label' as const, label: 'Все пояса' }, ...all],
])

const modalOpen = ref(false)
const query = ref('')
const filtered = computed(() => {
  const q = query.value.trim().toLowerCase().replaceAll(' ', '_')
  return q
    ? all.filter((z) => z.value.toLowerCase().includes(q) || z.label.toLowerCase().includes(q))
    : all
})
function pick(z: string) {
  tz.value = z
  modalOpen.value = false
}
</script>

<template>
  <div class="text-sm">
    <template v-if="mode === 'full'">
      <UFormField label="Часовой пояс">
        <USelectMenu
          v-model="tz"
          :items="all"
          value-key="value"
          class="w-full"
          icon="i-lucide-globe"
          :search-input="{ placeholder: 'Город или регион, латиницей' }"
          virtualize
        />
      </UFormField>
    </template>

    <template v-else-if="mode === 'grouped'">
      <USelectMenu
        v-model="tz"
        :items="groupedItems"
        value-key="value"
        class="w-full"
        icon="i-lucide-globe"
        :search-input="{ placeholder: 'Поиск пояса' }"
      />
      <p v-if="isChosen" class="mt-1 text-muted">
        Выбрано вручную ·
        <button class="underline" @click="reset">вернуть пояс устройства</button>
      </p>
    </template>

    <template v-else>
      <p class="text-muted">
        <UIcon name="i-lucide-globe" class="align-[-2px]" />
        Время показано для <strong class="text-highlighted">{{ label(tz) }}</strong> ·
        <button class="underline" @click="modalOpen = true">изменить</button>
      </p>
      <UAlert
        v-if="suspicious"
        class="mt-2"
        color="warning"
        variant="subtle"
        icon="i-lucide-triangle-alert"
        title="Похоже, браузер скрывает ваш часовой пояс"
        description="Проверьте пояс, иначе время встречи может отличаться от ожидаемого."
        :actions="[{ label: 'Выбрать пояс', onClick: () => (modalOpen = true) }]"
      />
      <UModal v-model:open="modalOpen" title="Часовой пояс просмотра">
        <template #body>
          <div class="grid gap-2">
            <div class="flex flex-wrap gap-2">
              <UButton size="xs" variant="soft" @click="pick(browserTz)"
                >Пояс устройства: {{ browserTz }}</UButton
              >
              <UButton size="xs" variant="soft" @click="pick(ownerTz)"
                >Пояс Владельца: {{ ownerTz }}</UButton
              >
            </div>
            <UInput
              v-model="query"
              placeholder="Поиск, например Moscow"
              icon="i-lucide-search"
              autofocus
            />
            <ul class="max-h-80 overflow-auto">
              <li v-for="z in filtered.slice(0, 200)" :key="z.value">
                <button
                  class="w-full rounded px-2 py-1 text-left hover:bg-elevated"
                  :class="{ 'font-semibold': z.value === tz }"
                  @click="pick(z.value)"
                >
                  {{ z.label }}
                </button>
              </li>
            </ul>
          </div>
        </template>
      </UModal>
    </template>
  </div>
</template>
