<script setup lang="ts">
// PROTOTYPE variant A «Одна страница» (Cal.com-like): info | month calendar | times;
// choosing a time swaps calendar+times for the form on the same page.
import { CalendarDate, parseDate } from '@internationalized/date'

const props = defineProps<{ type: ProtoMeetingType }>()
const f = usePrototypeFlow(props.type)
const { tz, days, selectedDay, selectedStart, form, error, submitting, done, loadingSlots, data } =
  f
const phase = ref<'pick' | 'form'>('pick')

const firstKey = computed(() => days.value[0]?.key)
const lastKey = computed(() => days.value.at(-1)?.key)
const byKey = computed(() => new Map(days.value.map((d) => [d.key, d])))

// Default selected day: first day with slots.
watchEffect(() => {
  if (!selectedDay.value) selectedDay.value = days.value.find((d) => d.slots.length)?.key ?? null
})

const calValue = computed({
  get: () => (selectedDay.value ? parseDate(selectedDay.value) : undefined),
  set: (v: CalendarDate | undefined) => {
    selectedDay.value = v ? v.toString() : null
  },
})
const unavailable = (d: { toString(): string }) =>
  !(byKey.value.get(d.toString())?.slots.length ?? 0)
const dayInfo = computed(() => (selectedDay.value ? byKey.value.get(selectedDay.value) : undefined))

function pickTime(ms: number) {
  selectedStart.value = ms
  phase.value = 'form'
}
async function submit() {
  const r = await f.book()
  if (r === 'conflict') phase.value = 'pick'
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
  <div
    v-else
    class="grid overflow-hidden rounded-2xl border border-default lg:grid-cols-[280px_1fr]"
  >
    <!-- Left: type info + tz -->
    <aside class="grid content-start gap-3 border-b border-default p-6 lg:border-r lg:border-b-0">
      <NuxtLink to="/book?variant=A" class="text-sm text-muted hover:underline"
        >← Все типы встреч</NuxtLink
      >
      <h1 class="text-2xl! font-bold">{{ type.name }}</h1>
      <p class="flex items-center gap-1 text-muted">
        <UIcon name="i-lucide-clock" /> {{ fmtDuration(type.durationMinutes) }}
      </p>
      <p v-if="type.description" class="text-muted">{{ type.description }}</p>
      <div v-if="phase === 'form' && selectedStart" class="rounded-lg bg-elevated p-3">
        <p class="font-medium">{{ fmtDay(dayKey(selectedStart, tz)) }}</p>
        <p>{{ f.fmtRange(selectedStart) }}</p>
      </div>
      <PrototypeTzPicker mode="full" :owner-tz="data.ownerTimeZone" class="mt-2" />
    </aside>

    <!-- Right: picker or form -->
    <section v-if="phase === 'pick'" class="grid gap-6 p-6 md:grid-cols-[auto_1fr]">
      <UAlert
        v-if="error"
        class="md:col-span-2"
        color="error"
        variant="subtle"
        icon="i-lucide-circle-alert"
        :title="error"
      />
      <div>
        <UCalendar
          v-model="calValue"
          :min-value="firstKey ? parseDate(firstKey) : undefined"
          :max-value="lastKey ? parseDate(lastKey) : undefined"
          :is-date-unavailable="unavailable"
          :week-starts-on="1"
          :fixed-weeks="false"
        />
        <p class="mt-2 text-xs text-muted">Зачёркнуты дни без свободного времени.</p>
      </div>
      <div class="min-w-48">
        <template v-if="dayInfo">
          <p class="mb-3 font-semibold first-letter:uppercase">
            {{ fmtDay(dayInfo.key, { weekday: 'short', day: 'numeric', month: 'long' }) }}
          </p>
          <USkeleton v-if="loadingSlots" class="h-40 w-full" />
          <div v-else-if="dayInfo.slots.length" class="grid max-h-96 gap-2 overflow-auto pr-1">
            <UButton
              v-for="s in dayInfo.slots"
              :key="s"
              variant="outline"
              block
              @click="pickTime(s)"
            >
              {{ fmtTime(s, tz) }}
            </UButton>
          </div>
          <p v-else class="text-muted">В этот день свободного времени нет.</p>
        </template>
        <UEmpty
          v-else
          icon="i-lucide-calendar-off"
          title="Свободного времени нет"
          description="В ближайшие 14 дней всё занято. Загляните позже."
        />
      </div>
    </section>

    <section v-else class="max-w-md p-6">
      <UButton variant="link" class="mb-4 px-0" icon="i-lucide-arrow-left" @click="phase = 'pick'"
        >Изменить время</UButton
      >
      <PrototypeGuestForm v-model="form" :error="error" :loading="submitting" @submit="submit" />
    </section>
  </div>
</template>
