<script setup lang="ts">
// PROTOTYPE variant C «Лента дней»: every day of the window as an agenda row with time chips;
// no calendar, no steps. Picking a chip opens a side panel with the form.
const props = defineProps<{ type: ProtoMeetingType }>()
const f = usePrototypeFlow(props.type)
const { tz, days, selectedStart, form, error, submitting, done, loadingSlots, data } = f
const panelOpen = ref(false)
const showEmpty = ref(false)
const anySlots = computed(() => days.value.some((d) => d.slots.length))
const visibleDays = computed(() =>
  showEmpty.value ? days.value : days.value.filter((d) => d.slots.length),
)
const hiddenCount = computed(
  () => days.value.length - days.value.filter((d) => d.slots.length).length,
)

function pick(s: number) {
  selectedStart.value = s
  error.value = null
  panelOpen.value = true
}
async function submit() {
  const r = await f.book()
  if (r === 'conflict') panelOpen.value = false
  if (r === 'ok') panelOpen.value = false
}
</script>

<template>
  <PrototypeConfirmation
    v-if="done"
    :type="type"
    :start="done.start"
    :end="done.end"
    :tz="tz"
    :guest="form"
  />
  <div v-else class="mx-auto max-w-2xl">
    <NuxtLink to="/book?variant=C" class="text-sm text-muted hover:underline"
      >← Все типы встреч</NuxtLink
    >
    <h1 class="mt-1 text-2xl! font-bold">{{ type.name }}</h1>
    <p class="text-muted">
      {{ fmtDuration(type.durationMinutes)
      }}<template v-if="type.description"> · {{ type.description }}</template>
    </p>
    <PrototypeTzPicker mode="inline" :owner-tz="data.ownerTimeZone" class="mt-3" />

    <UAlert
      v-if="error && !panelOpen"
      class="mt-4"
      color="error"
      variant="subtle"
      icon="i-lucide-circle-alert"
      :title="error"
    />

    <UEmpty
      v-if="!anySlots"
      class="mt-8"
      icon="i-lucide-calendar-off"
      title="Свободного времени нет"
      description="В ближайшие 14 дней всё занято. Загляните позже."
    />
    <ol v-else class="mt-6 divide-y divide-default">
      <li v-for="d in visibleDays" :key="d.key" class="grid gap-2 py-4 sm:grid-cols-[150px_1fr]">
        <p class="font-medium first-letter:uppercase" :class="{ 'text-muted': !d.slots.length }">
          {{ fmtDay(d.key, { weekday: 'short', day: 'numeric', month: 'short' }) }}
        </p>
        <USkeleton v-if="loadingSlots" class="h-8 w-full" />
        <div v-else-if="d.slots.length" class="flex flex-wrap gap-2">
          <UButton
            v-for="s in d.slots"
            :key="s"
            size="sm"
            :variant="s === selectedStart ? 'solid' : 'outline'"
            @click="pick(s)"
          >
            {{ fmtTime(s, tz) }}
          </UButton>
        </div>
        <p v-else class="text-sm text-muted">Нет свободного времени</p>
      </li>
    </ol>
    <UButton
      v-if="anySlots && hiddenCount"
      variant="link"
      class="px-0"
      @click="showEmpty = !showEmpty"
    >
      {{
        showEmpty
          ? 'Скрыть дни без свободного времени'
          : `Показать дни без свободного времени (${hiddenCount})`
      }}
    </UButton>

    <USlideover
      v-model:open="panelOpen"
      :title="type.name"
      :description="
        selectedStart ? `${fmtDay(dayKey(selectedStart, tz))}, ${f.fmtRange(selectedStart)}` : ''
      "
    >
      <template #body>
        <PrototypeGuestForm v-model="form" :error="error" :loading="submitting" @submit="submit" />
      </template>
    </USlideover>
  </div>
</template>
