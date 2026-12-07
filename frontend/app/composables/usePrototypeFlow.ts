// PROTOTYPE: flow state shared by the three variant components (the behaviour is fixed by
// «Формат ошибок API и сообщение Гостю при конфликте»; only the presentation differs).
export function usePrototypeFlow(type: ProtoMeetingType) {
  const { tz } = useViewingTz()
  const version = ref(0)
  const loadingSlots = ref(false)
  const data = ref(protoSlots(type))
  const days = computed(() => groupByViewingDay(data.value, tz.value))
  const selectedDay = ref<string | null>(null)
  const selectedStart = ref<number | null>(null)
  const form = ref({ guestName: '', guestEmail: '', guestComment: '' })
  const error = ref<string | null>(null)
  const submitting = ref(false)
  const done = ref<{ start: number; end: number } | null>(null)

  async function refetch() {
    loadingSlots.value = true
    await new Promise((r) => setTimeout(r, 300))
    data.value = protoSlots(type)
    version.value++
    loadingSlots.value = false
  }
  const controls = useProtoControls()
  watch(() => controls.value.noSlots, refetch)

  // Viewing tz change regroups days; keep the selected moment, re-derive the day.
  watch(tz, () => {
    if (selectedStart.value) selectedDay.value = dayKey(selectedStart.value, tz.value)
    else if (selectedDay.value && !days.value.some((d) => d.key === selectedDay.value))
      selectedDay.value = null
  })

  async function book(): Promise<'ok' | 'conflict' | 'error'> {
    if (!selectedStart.value) return 'error'
    submitting.value = true
    error.value = null
    const res = await protoBook(type, selectedStart.value)
    submitting.value = false
    if (res.ok) {
      done.value = { start: res.start, end: res.end }
      return 'ok'
    }
    if (res.code === 'slot_unavailable') {
      error.value = 'Это время уже недоступно. Выберите другое время.'
      selectedStart.value = null
      await refetch()
      return 'conflict'
    }
    error.value = 'Не удалось выполнить запрос. Попробуйте ещё раз.'
    return 'error'
  }

  const fmtRange = (start: number, durationMinutes = type.durationMinutes) =>
    `${fmtTime(start, tz.value)}–${fmtTime(start + durationMinutes * 60_000, tz.value)}`

  return {
    tz,
    data,
    days,
    selectedDay,
    selectedStart,
    form,
    error,
    submitting,
    done,
    loadingSlots,
    book,
    refetch,
    fmtRange,
  }
}

export const fmtDuration = (m: number) =>
  m % 60 === 0 ? `${m / 60} ч` : m > 60 ? `${Math.floor(m / 60)} ч ${m % 60} мин` : `${m} мин`
