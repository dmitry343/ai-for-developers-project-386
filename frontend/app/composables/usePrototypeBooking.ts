// PROTOTYPE (guest booking flow, ticket «Поток бронирования Гостя: экраны и поведение»).
// In-memory stub of the API: no backend, no persistence. Throw away after the decision.

export interface ProtoMeetingType {
  id: string
  name: string
  description: string | null
  durationMinutes: number
}

export const PROTO_OWNER_TZ = 'Europe/Moscow'
const OWNER_OFFSET = '+03:00'
const STEP_MIN = 30
const WORK_START = 9 * 60
const WORK_END = 18 * 60

export const protoMeetingTypes: ProtoMeetingType[] = [
  {
    id: 'intro',
    name: 'Знакомство',
    description: 'Короткий звонок, чтобы познакомиться и обсудить задачу.',
    durationMinutes: 30,
  },
  {
    id: 'consultation',
    name: 'Консультация',
    description: 'Разбор вашего вопроса с конкретными рекомендациями.',
    durationMinutes: 60,
  },
  {
    id: 'workshop',
    name: 'Воркшоп',
    description: null,
    durationMinutes: 240,
  },
]

// Prototype controls, shared with the floating bar.
export const useProtoControls = () =>
  useState('proto-controls', () => ({
    conflictNext: false, // next booking answers 409 slot_unavailable
    serverError: false, // next booking answers 503
    noSlots: false, // slots answer is an empty list
    spoofedTz: false, // pretend the browser reports Atlantic/Reykjavik
    loadingMs: 400,
  }))

const pad = (n: number) => String(n).padStart(2, '0')

// Owner-tz calendar date (YYYY-MM-DD) of an instant; Moscow has no DST.
const ownerDate = (ms: number) => new Date(ms + 3 * 3600_000).toISOString().slice(0, 10)

const iso = (date: string, minutes: number) =>
  `${date}T${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}:00${OWNER_OFFSET}`

const addDays = (date: string, days: number) => {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

// Deterministic "other guests' meetings": busy intervals per owner day.
const busy = new Map<string, Array<[number, number]>>()
function busyFor(date: string): Array<[number, number]> {
  if (!busy.has(date)) {
    const seed = [...date].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7)
    const list: Array<[number, number]> = []
    if (seed % 5 === 0) list.push([WORK_START, WORK_END]) // fully booked day
    else {
      list.push([WORK_START + (seed % 4) * 60, WORK_START + (seed % 4) * 60 + 60])
      list.push([13 * 60 + (seed % 3) * 30, 14 * 60 + (seed % 3) * 30])
      if (seed % 2) list.push([16 * 60, 17 * 60 + 30])
    }
    busy.set(date, list)
  }
  return busy.get(date)!
}

export function bookIntoStub(start: string, durationMinutes: number) {
  const ms = Date.parse(start)
  const date = ownerDate(ms)
  const m = new Date(ms + 3 * 3600_000)
  const min = m.getUTCHours() * 60 + m.getUTCMinutes()
  busyFor(date).push([min, min + durationMinutes])
}

export function protoSlots(type: ProtoMeetingType) {
  const controls = useProtoControls()
  const now = Date.now()
  const today = ownerDate(now)
  const windowStart = iso(today, 0)
  const windowEnd = iso(addDays(today, 14), 0)
  const slots: string[] = []
  if (!controls.value.noSlots) {
    for (let i = 0; i < 14; i++) {
      const date = addDays(today, i)
      const dow = new Date(`${date}T00:00:00Z`).getUTCDay()
      if (dow === 0 || dow === 6) continue
      for (let s = WORK_START; s + type.durationMinutes <= WORK_END; s += STEP_MIN) {
        const e = s + type.durationMinutes
        if (busyFor(date).some(([bs, be]) => s < be && bs < e)) continue
        const at = iso(date, s)
        if (Date.parse(at) <= now) continue
        slots.push(at)
      }
    }
  }
  return {
    slots,
    bookingWindow: { start: windowStart, end: windowEnd },
    ownerTimeZone: PROTO_OWNER_TZ,
  }
}

// --- Viewing time zone helpers -------------------------------------------------

export const dayKey = (ms: number, tz: string) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(ms)

export const fmtTime = (ms: number, tz: string) =>
  new Intl.DateTimeFormat('ru', { timeZone: tz, hour: '2-digit', minute: '2-digit' }).format(ms)

export const fmtDay = (
  key: string,
  opts: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' },
) =>
  new Intl.DateTimeFormat('ru', { ...opts, timeZone: 'UTC' }).format(new Date(`${key}T12:00:00Z`))

export function tzOffsetLabel(tz: string, at = Date.now()) {
  const part = new Intl.DateTimeFormat('en', { timeZone: tz, timeZoneName: 'shortOffset' })
    .formatToParts(at)
    .find((p) => p.type === 'timeZoneName')?.value
  return part === 'GMT' ? 'GMT+0' : (part ?? '')
}

export function tzOffsetMinutes(tz: string, at = Date.now()) {
  const m = tzOffsetLabel(tz, at).match(/GMT([+-])(\d+)(?::(\d+))?/)
  if (!m) return 0
  return (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3] ?? 0))
}

export const allTimeZones = () =>
  Intl.supportedValuesOf('timeZone')
    .map((tz) => ({ tz, offset: tzOffsetMinutes(tz) }))
    .toSorted((a, b) => a.offset - b.offset || a.tz.localeCompare(b.tz))
    .map(({ tz }) => ({ value: tz, label: `${tz.replaceAll('_', ' ')} ${tzOffsetLabel(tz)}` }))

export const popularTimeZones = [
  'Europe/Kaliningrad',
  'Europe/Moscow',
  'Europe/Samara',
  'Asia/Yekaterinburg',
  'Asia/Omsk',
  'Asia/Novosibirsk',
  'Asia/Krasnoyarsk',
  'Asia/Irkutsk',
  'Asia/Yakutsk',
  'Asia/Vladivostok',
  'Asia/Magadan',
  'Asia/Kamchatka',
  'Europe/Minsk',
  'Asia/Almaty',
  'Asia/Tbilisi',
  'Europe/Berlin',
  'Europe/London',
]

// Viewing tz: browser by default, overridable, choice shared across pages on the device.
export function useViewingTz() {
  const controls = useProtoControls()
  const stored = useState<string | null>('proto-tz-choice', () => null)
  const browserTz = computed(() =>
    controls.value.spoofedTz
      ? 'Atlantic/Reykjavik'
      : Intl.DateTimeFormat().resolvedOptions().timeZone,
  )
  if (import.meta.client && stored.value === null) {
    try {
      stored.value = localStorage.getItem('proto.viewingTimeZone')
    } catch {}
  }
  const tz = computed({
    get: () => stored.value ?? browserTz.value,
    set: (v: string) => {
      stored.value = v
      try {
        localStorage.setItem('proto.viewingTimeZone', v)
      } catch {}
    },
  })
  const reset = () => {
    stored.value = null
    try {
      localStorage.removeItem('proto.viewingTimeZone')
    } catch {}
  }
  const isChosen = computed(() => stored.value !== null)
  // Suspicious browser value: UTC, Reykjavik (Tor / resistFingerprinting) or raw offsets.
  const suspicious = computed(
    () => !isChosen.value && /^(UTC|Etc\/|Atlantic\/Reykjavik|[+-])/.test(browserTz.value),
  )
  return { tz, browserTz, reset, isChosen, suspicious }
}

// Days of the booking window in the viewing tz, with their slots.
export function groupByViewingDay(data: ReturnType<typeof protoSlots>, tz: string) {
  const start = Date.parse(data.bookingWindow.start)
  const end = Date.parse(data.bookingWindow.end)
  const keys: string[] = []
  for (let t = start; t < end; t += 3600_000) {
    const k = dayKey(t, tz)
    if (!keys.includes(k)) keys.push(k)
  }
  const lastK = dayKey(end - 1, tz)
  if (!keys.includes(lastK)) keys.push(lastK)
  // A viewing day is partial when the window cuts it (window edges are owner-tz midnights).
  const days = keys.map((key) => ({
    key,
    partial: dayKey(start - 1, tz) === key || dayKey(end, tz) === key,
    slots: [] as number[],
  }))
  for (const s of data.slots) {
    const ms = Date.parse(s)
    days.find((d) => d.key === dayKey(ms, tz))?.slots.push(ms)
  }
  return days
}

// Fake booking POST with the prototype's controllable failures.
export async function protoBook(type: ProtoMeetingType, start: number) {
  const controls = useProtoControls()
  await new Promise((r) => setTimeout(r, controls.value.loadingMs))
  if (controls.value.serverError) {
    controls.value.serverError = false
    return { ok: false as const, status: 503, code: 'service_unavailable' }
  }
  const startIso = new Date(start).toISOString()
  if (controls.value.conflictNext) {
    controls.value.conflictNext = false
    bookIntoStub(startIso, type.durationMinutes) // someone else took it
    return { ok: false as const, status: 409, code: 'slot_unavailable' }
  }
  bookIntoStub(startIso, type.durationMinutes)
  return { ok: true as const, start, end: start + type.durationMinutes * 60_000 }
}
