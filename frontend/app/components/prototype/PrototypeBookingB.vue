<script setup lang="ts">
// PROTOTYPE variant B «Мастер по шагам»: Дата → Время → Данные, one decision per screen.
// Days are a 14-tile strip with slot counts; unavailable days are shown but disabled.
const props = defineProps<{ type: ProtoMeetingType }>()
const f = usePrototypeFlow(props.type)
const { tz, days, selectedDay, selectedStart, form, error, submitting, done, loadingSlots, data } =
  f
const step = ref(0)
const steps = [
  { title: 'Дата', icon: 'i-lucide-calendar' },
  { title: 'Время', icon: 'i-lucide-clock' },
  { title: 'Ваши данные', icon: 'i-lucide-user' },
]
const anySlots = computed(() => days.value.some((d) => d.slots.length))
const day = computed(() => days.value.find((d) => d.key === selectedDay.value))

const parts = computed(() => {
  const groups = [
    { label: 'Утро', items: [] as number[] },
    { label: 'День', items: [] as number[] },
    { label: 'Вечер', items: [] as number[] },
  ]
  for (const s of day.value?.slots ?? []) {
    const h = Number(fmtTime(s, tz.value).slice(0, 2))
    groups[h < 12 ? 0 : h < 17 ? 1 : 2]!.items.push(s)
  }
  return groups.filter((g) => g.items.length)
})

function pickDay(k: string) {
  selectedDay.value = k
  selectedStart.value = null
  step.value = 1
}
async function submit() {
  const r = await f.book()
  if (r === 'conflict') step.value = 1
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
  <div v-else class="mx-auto max-w-3xl">
    <div class="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <NuxtLink to="/book?variant=B" class="text-sm text-muted hover:underline"
          >← Все типы встреч</NuxtLink
        >
        <h1 class="text-2xl! font-bold">
          {{ type.name }} · {{ fmtDuration(type.durationMinutes) }}
        </h1>
      </div>
      <PrototypeTzPicker mode="grouped" :owner-tz="data.ownerTimeZone" class="w-72" />
    </div>

    <UStepper v-model="step" :items="steps" class="mb-8" disabled />

    <UAlert
      v-if="error && step !== 2"
      class="mb-4"
      color="error"
      variant="subtle"
      icon="i-lucide-circle-alert"
      :title="error"
    />

    <!-- Step 1: day tiles -->
    <section v-if="step === 0">
      <UEmpty
        v-if="!anySlots"
        icon="i-lucide-calendar-off"
        title="Свободного времени нет"
        description="В ближайшие 14 дней всё занято. Загляните позже."
      />
      <div v-else class="grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-7">
        <button
          v-for="d in days"
          :key="d.key"
          :disabled="!d.slots.length"
          class="rounded-lg border p-2 text-center transition disabled:cursor-not-allowed disabled:border-dashed disabled:opacity-50"
          :class="
            d.key === selectedDay
              ? 'border-inverted bg-inverted text-inverted'
              : 'border-default hover:border-inverted'
          "
          @click="pickDay(d.key)"
        >
          <span class="block text-xs uppercase">{{ fmtDay(d.key, { weekday: 'short' }) }}</span>
          <span class="block text-xl font-semibold">{{ fmtDay(d.key, { day: 'numeric' }) }}</span>
          <span class="block text-xs">{{ fmtDay(d.key, { month: 'short' }) }}</span>
          <span class="mt-1 block text-xs">{{
            d.slots.length ? `${d.slots.length} вар.` : 'нет времени'
          }}</span>
        </button>
      </div>
    </section>

    <!-- Step 2: times grouped by part of day -->
    <section v-else-if="step === 1 && day">
      <div class="mb-4 flex items-center justify-between">
        <p class="text-lg font-semibold first-letter:uppercase">{{ fmtDay(day.key) }}</p>
        <UButton variant="ghost" icon="i-lucide-arrow-left" @click="step = 0">Другая дата</UButton>
      </div>
      <USkeleton v-if="loadingSlots" class="h-32 w-full" />
      <p v-else-if="!day.slots.length" class="text-muted">
        В этот день свободного времени больше нет. Выберите другую дату.
      </p>
      <div v-for="g in parts" v-else :key="g.label" class="mb-4">
        <p class="mb-2 text-sm text-muted">{{ g.label }}</p>
        <div class="flex flex-wrap gap-2">
          <UButton
            v-for="s in g.items"
            :key="s"
            :variant="s === selectedStart ? 'solid' : 'outline'"
            @click="((selectedStart = s), (step = 2))"
          >
            {{ fmtTime(s, tz) }}
          </UButton>
        </div>
      </div>
    </section>

    <!-- Step 3: form with summary -->
    <section v-else-if="step === 2 && selectedStart" class="grid gap-6 md:grid-cols-[1fr_260px]">
      <PrototypeGuestForm v-model="form" :error="error" :loading="submitting" @submit="submit" />
      <aside class="h-fit rounded-xl border border-default p-4 text-sm">
        <p class="font-semibold">{{ type.name }}</p>
        <p class="first-letter:uppercase">{{ fmtDay(dayKey(selectedStart, tz)) }}</p>
        <p>{{ f.fmtRange(selectedStart) }}</p>
        <UButton class="mt-2 px-0" variant="link" @click="step = 1">Изменить время</UButton>
      </aside>
    </section>
  </div>
</template>
