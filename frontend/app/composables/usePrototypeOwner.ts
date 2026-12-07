// PROTOTYPE (ticket «Экраны раздела Владельца: список Встреч и создание Типа встречи»).
// In-memory stub of the Owner API: no backend, no persistence. Throw away after the decision.

export interface ProtoMeeting {
  id: string
  meetingType: { id: string; name: string }
  start: string
  end: string
  guestName: string
  guestEmail: string
  guestComment: string | null
}

export const useOwnerControls = () =>
  useState('proto-owner-controls', () => ({
    empty: false, // no upcoming meetings
    createError: false, // next create answers 503
    skipClientValidation: false, // send the form as is: see server 422 per field
  }))

const H = 3600_000
const M = 60_000

// Meetings on the Owner's next working days (Moscow, 09:00–18:00), plus one in progress now.
const moscowDate = (ms: number) => new Date(ms + 3 * H).toISOString().slice(0, 10)
function nextWorkdays(n: number) {
  const out: string[] = []
  for (let i = 0; out.length < n; i++) {
    const d = moscowDate(Date.now() + i * 24 * H)
    const dow = new Date(`${d}T00:00:00Z`).getUTCDay()
    if (dow !== 0 && dow !== 6 && !out.includes(d)) out.push(d)
  }
  return out
}

const guests = [
  [
    'Анна Смирнова',
    'anna.smirnova@example.com',
    'Хочу обсудить внедрение календаря в команде из 12 человек.',
  ],
  ['Илья Петров', 'ilya@example.org', null],
  ['Мария Кузнецова', 'maria.k@example.com', 'Перенесла с прошлой недели, буду с коллегой.'],
  ['John Smith', 'john.smith@example.co.uk', null],
  [
    'Дмитрий Орлов',
    'd.orlov@example.ru',
    'Нужна консультация по интеграции. Пришлю вопросы заранее, если удобно — ответьте, пожалуйста, на почту.\nСпасибо!',
  ],
  ['Елена Волкова', 'volkova@example.com', null],
  ['Сергей Иванов', 'sergey.ivanov.long.address@subdomain.example.com', 'Коротко.'],
  ['Ольга Новикова', 'olga@example.com', null],
] as const

const at = (d: string, hm: string) => Date.parse(`${d}T${hm}:00+03:00`)

export function protoUpcomingMeetings(): ProtoMeeting[] {
  if (useOwnerControls().value.empty) return []
  const days = nextWorkdays(6)
  // [workday index, Moscow start "HH:MM", type]
  const plan: Array<[number, string, 'intro' | 'consultation' | 'workshop']> = [
    [0, '10:00', 'intro'],
    [0, '10:30', 'intro'],
    [0, '15:00', 'consultation'],
    [1, '09:00', 'workshop'],
    [1, '14:00', 'intro'],
    [2, '11:00', 'consultation'],
    [3, '09:30', 'intro'],
    [3, '12:00', 'consultation'],
    [5, '17:30', 'intro'],
  ]
  const now = Date.now()
  const list = plan
    .map(([i, hm, typeId]) => ({ start: at(days[i]!, hm), typeId }))
    .filter((x) => x.start > now)
  // One meeting in progress right now (started 20 minutes ago).
  list.unshift({
    start: now - (now % (5 * M)) - 20 * M,
    typeId: 'consultation',
  })
  return list.map(({ start, typeId }, i) => {
    const type = protoMeetingTypes.find((t) => t.id === typeId)!
    const [guestName, guestEmail, guestComment] = guests[i % guests.length]!
    return {
      id: `01JF${String(i).padStart(22, '0')}`,
      meetingType: { id: type.id, name: type.name },
      start: new Date(start).toISOString(),
      end: new Date(start + type.durationMinutes * M).toISOString(),
      guestName,
      guestEmail,
      guestComment,
    }
  })
}

// Days of meetings in the viewing tz.
export function groupMeetingsByDay(list: ProtoMeeting[], tz: string) {
  const days: Array<{ key: string; meetings: ProtoMeeting[] }> = []
  for (const m of list) {
    const key = dayKey(Date.parse(m.start), tz)
    let d = days.find((x) => x.key === key)
    if (!d) days.push((d = { key, meetings: [] }))
    d.meetings.push(m)
  }
  return days
}

export const isNow = (m: ProtoMeeting) =>
  Date.parse(m.start) <= Date.now() && Date.now() < Date.parse(m.end)

export function relativeDay(key: string, tz: string) {
  const today = dayKey(Date.now(), tz)
  const tomorrow = dayKey(Date.now() + 24 * H, tz)
  if (key === today) return 'Сегодня'
  if (key === tomorrow) return 'Завтра'
  return null
}

// ---- Meeting types ------------------------------------------------------------

export interface ProtoTypeForm {
  id: string
  name: string
  description: string
  durationMinutes: number | undefined
}

export const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

// Field rules from «Атрибуты и правила Типа встречи»; the same texts the server would send.
export function validateType(f: ProtoTypeForm) {
  const errors: Array<{ name: keyof ProtoTypeForm; message: string }> = []
  const id = f.id.trim()
  if (!id) errors.push({ name: 'id', message: 'Укажите идентификатор.' })
  else if (id.length < 3 || id.length > 64)
    errors.push({
      name: 'id',
      message: 'Идентификатор — от 3 до 64 символов.',
    })
  else if (!ID_RE.test(id))
    errors.push({
      name: 'id',
      message:
        'Только строчные латинские буквы, цифры и дефис; дефис не в начале, не в конце и не два подряд.',
    })
  const name = f.name.trim()
  if (!name) errors.push({ name: 'name', message: 'Укажите название.' })
  else if (name.length > 100)
    errors.push({
      name: 'name',
      message: 'Название — не длиннее 100 символов.',
    })
  if (f.description.length > 1000)
    errors.push({
      name: 'description',
      message: 'Описание — не длиннее 1000 символов.',
    })
  const d = f.durationMinutes
  if (d === undefined || d === null || Number.isNaN(d))
    errors.push({ name: 'durationMinutes', message: 'Укажите длительность.' })
  else if (!Number.isInteger(d) || d < 5 || d > 720)
    errors.push({
      name: 'durationMinutes',
      message: 'Длительность — целое число минут от 5 до 720.',
    })
  return errors
}

// Fake POST /api/meeting-types.
export async function protoCreateType(f: ProtoTypeForm) {
  const controls = useOwnerControls()
  await new Promise((r) => setTimeout(r, 400))
  if (controls.value.createError) {
    controls.value.createError = false
    return {
      ok: false as const,
      status: 503,
      message: 'Сервис временно недоступен. Повторите попытку.',
    }
  }
  const errors = validateType(f)
  if (!errors.some((e) => e.name === 'id') && protoMeetingTypes.some((t) => t.id === f.id.trim()))
    errors.push({
      name: 'id',
      message: 'Этот идентификатор уже занят. Выберите другой.',
    })
  if (errors.length) return { ok: false as const, status: 422, errors }
  const created: ProtoMeetingType = {
    id: f.id.trim(),
    name: f.name.trim(),
    description: f.description.trim() || null,
    durationMinutes: f.durationMinutes!,
  }
  protoMeetingTypes.push(created)
  return { ok: true as const, type: created }
}

// Suggest an identifier from the name: Russian transliteration, lowercase, hyphens.
const TR: Record<string, string> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  е: 'e',
  ё: 'e',
  ж: 'zh',
  з: 'z',
  и: 'i',
  й: 'y',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'kh',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'shch',
  ъ: '',
  ы: 'y',
  ь: '',
  э: 'e',
  ю: 'yu',
  я: 'ya',
}
export const slugify = (s: string) =>
  [...s.toLowerCase()]
    .map((c) => TR[c] ?? c)
    .join('')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
    .replace(/-+$/g, '')

export const fmtDuration = (min: number) => {
  const h = Math.floor(min / 60)
  const m = min % 60
  return [h ? `${h} ч` : '', m ? `${m} мин` : ''].filter(Boolean).join(' ')
}
