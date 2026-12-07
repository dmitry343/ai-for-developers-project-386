<script setup lang="ts">
import { parseDate, type DateValue } from '@internationalized/date'
import { getMeetingType, listSlots, type MeetingType, type Slots } from '~/api/generated'

const route = useRoute()
const meetingTypeId = computed(() => String(route.params.id))

type PageData = { found: false } | { found: true; meetingType: MeetingType; slots: Slots }

// A 404 of the API is not an error of the page: it shows «Тип встречи не найден».
const loadPage = async (): Promise<PageData> => {
  const path = { meetingTypeId: meetingTypeId.value }
  const [meetingType, slots] = await Promise.all([getMeetingType({ path }), listSlots({ path })])
  if (meetingType.response?.status === 404 || slots.response?.status === 404) {
    return { found: false }
  }
  if (!meetingType.data || !slots.data) throw new Error('Failed to load the meeting type page')
  return { found: true, meetingType: meetingType.data, slots: slots.data }
}

const {
  data: page,
  status,
  refresh,
} = useLazyAsyncData(() => `meeting-type-page-${meetingTypeId.value}`, loadPage)
const data = computed(() => (page.value?.found ? page.value : undefined))
const notFound = computed(() => page.value?.found === false)

useHead({
  title: () =>
    data.value?.meetingType.name ?? (notFound.value ? 'Тип встречи не найден' : 'Тип встречи'),
})

const { timeZone } = useViewingTimeZone(() => data.value?.slots.ownerTimeZone)

const days = computed(() =>
  data.value
    ? groupSlotsByDay(data.value.slots.slots, data.value.slots.bookingWindow, timeZone.value)
    : [],
)
const dayByKey = computed(() => new Map(days.value.map((day) => [day.key, day])))
const hasAnySlots = computed(() => days.value.some((day) => day.slots.length > 0))

const selectedDayKey = ref<string | null>(null)
const selectedStart = ref<number | null>(null)

// By default the first day with free slots; a selected day stays while it is still in the window
// (another viewing time zone regroups the days).
watch(
  days,
  (current) => {
    if (selectedDayKey.value && dayByKey.value.has(selectedDayKey.value)) return
    selectedDayKey.value = current.find((day) => day.slots.length > 0)?.key ?? null
  },
  { immediate: true },
)
watch(timeZone, () => {
  if (selectedStart.value !== null)
    selectedDayKey.value = dayKeyOf(selectedStart.value, timeZone.value)
})

const selectedDay = computed(() =>
  selectedDayKey.value ? dayByKey.value.get(selectedDayKey.value) : undefined,
)

const calendarValue = computed({
  get: () => (selectedDayKey.value ? parseDate(selectedDayKey.value) : undefined),
  // A second click on the selected day would clear the calendar's value; the day stays selected.
  set: (value: DateValue | undefined) => {
    if (value) selectedDayKey.value = value.toString()
  },
})
const firstDay = computed(() => (days.value[0] ? parseDate(days.value[0].key) : undefined))
const lastDay = computed(() => {
  const last = days.value.at(-1)
  return last ? parseDate(last.key) : undefined
})
// Struck through: days of the window without free slots. Days outside the window are only disabled
// (min/max), so the strike-through keeps its one meaning.
const isDayWithoutSlots = (date: DateValue) =>
  dayByKey.value.get(date.toString())?.slots.length === 0
</script>

<template>
  <div>
    <UCard
      v-if="notFound"
      as="section"
      class="mx-auto mt-6 max-w-xl text-center md:mt-12"
      :ui="{ body: 'flex flex-col items-center px-6 py-10 sm:px-12 sm:py-14' }"
    >
      <span
        class="mb-6 inline-flex size-14 items-center justify-center rounded-lg border border-default bg-muted text-highlighted"
        aria-hidden="true"
      >
        <UIcon name="i-lucide-calendar-x" class="size-7" />
      </span>
      <h1 class="mb-4 text-3xl font-bold tracking-tight text-highlighted">Тип встречи не найден</h1>
      <p class="mb-7 max-w-[28em] text-lg text-muted">
        Возможно, ссылка устарела или в ней опечатка.
      </p>
      <UButton to="/book" size="lg">Все типы встреч</UButton>
    </UCard>

    <UAlert
      v-else-if="status === 'error'"
      color="error"
      variant="subtle"
      icon="i-lucide-circle-alert"
      title="Не удалось загрузить тип встречи"
      description="Проверьте подключение и попробуйте ещё раз."
      :actions="[
        {
          label: 'Повторить',
          color: 'neutral',
          variant: 'outline',
          icon: 'i-lucide-rotate-cw',
          onClick: () => refresh(),
        },
      ]"
    />

    <div
      v-else-if="!data"
      class="grid gap-6 rounded-xl border border-default p-6 lg:grid-cols-[280px_1fr]"
      aria-busy="true"
      aria-label="Загрузка типа встречи"
    >
      <div class="grid content-start gap-3">
        <USkeleton class="h-4 w-32" />
        <USkeleton class="h-8 w-3/4" />
        <USkeleton class="h-4 w-20" />
        <USkeleton class="h-16 w-full" />
      </div>
      <USkeleton class="h-72 w-full" />
    </div>

    <div
      v-else
      class="grid overflow-hidden rounded-xl border border-default lg:grid-cols-[300px_1fr]"
    >
      <aside
        class="grid min-w-0 content-start gap-3 border-b border-default p-6 lg:border-r lg:border-b-0"
      >
        <NuxtLink to="/book" class="w-fit text-sm text-muted hover:underline">
          ← Все типы встреч
        </NuxtLink>
        <h1 class="text-2xl font-bold tracking-tight text-highlighted">
          {{ data.meetingType.name }}
        </h1>
        <p class="flex items-center gap-1.5 text-muted">
          <UIcon name="i-lucide-clock" />
          {{ formatDuration(data.meetingType.durationMinutes) }}
        </p>
        <p v-if="data.meetingType.description" class="whitespace-pre-line text-muted">
          {{ data.meetingType.description }}
        </p>
        <div v-if="selectedStart !== null" class="rounded-lg bg-elevated p-3">
          <p class="font-medium first-letter:uppercase">
            {{ formatDayKey(dayKeyOf(selectedStart, timeZone)) }}
          </p>
          <p>{{ formatTimeRange(selectedStart, data.meetingType.durationMinutes, timeZone) }}</p>
        </div>
        <ViewingTimeZoneSelect :owner-time-zone="data.slots.ownerTimeZone" class="mt-2" />
      </aside>

      <section
        class="grid min-w-0 gap-6 p-4 sm:p-6 md:grid-cols-[auto_1fr]"
        aria-label="Выбор времени"
      >
        <UEmpty
          v-if="!hasAnySlots"
          class="md:col-span-2"
          icon="i-lucide-calendar-off"
          title="Свободного времени нет"
          description="В ближайшие 14 дней всё занято. Загляните позже."
        />
        <template v-else>
          <div class="min-w-0">
            <UCalendar
              v-model="calendarValue"
              :min-value="firstDay"
              :max-value="lastDay"
              :is-date-unavailable="isDayWithoutSlots"
              :week-starts-on="1"
              :fixed-weeks="false"
            />
            <p class="mt-2 text-xs text-muted">Зачёркнуты дни без свободного времени.</p>
          </div>
          <div class="min-w-0 md:min-w-48">
            <template v-if="selectedDay">
              <h2 class="mb-3 font-semibold text-highlighted first-letter:uppercase">
                {{
                  formatDayKey(selectedDay.key, { weekday: 'long', day: 'numeric', month: 'long' })
                }}
              </h2>
              <ul
                v-if="selectedDay.slots.length"
                class="grid max-h-96 grid-cols-2 gap-2 overflow-auto pr-1 md:grid-cols-1"
                aria-label="Свободное время"
              >
                <li v-for="slot in selectedDay.slots" :key="slot">
                  <UButton
                    :variant="slot === selectedStart ? 'solid' : 'outline'"
                    color="neutral"
                    block
                    :aria-pressed="slot === selectedStart"
                    @click="selectedStart = slot"
                  >
                    {{ formatTime(slot, timeZone) }}
                  </UButton>
                </li>
              </ul>
              <p v-else class="text-muted">В этот день свободного времени нет.</p>
            </template>
          </div>
        </template>
      </section>
    </div>
  </div>
</template>
