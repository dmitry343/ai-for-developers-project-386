<script setup lang="ts">
// PROTOTYPE variant B «Таблица»: dense table, day separator rows, the tz switcher in a
// toolbar above; long comments are clamped and expand on click.
const { tz } = useViewingTz()
const meetings = protoUpcomingMeetings()
const days = computed(() => groupMeetingsByDay(meetings, tz.value))
const expanded = ref(new Set<string>())
const toggle = (id: string) => {
  const s = new Set(expanded.value)
  if (s.has(id)) s.delete(id)
  else s.add(id)
  expanded.value = s
}
</script>

<template>
  <div>
    <h1 class="mb-4 text-2xl! font-bold">Предстоящие встречи</h1>
    <div
      class="mb-3 flex flex-wrap items-center gap-3 rounded-lg border border-default bg-elevated/50 px-3 py-2 text-sm"
    >
      <span class="text-muted">Время показано в поясе</span>
      <div class="w-72">
        <PrototypeTzPicker mode="grouped" :owner-tz="PROTO_OWNER_TZ" />
      </div>
      <span v-if="meetings.length" class="ml-auto text-muted">{{ meetings.length }} встреч</span>
    </div>

    <PrototypeOwnerEmpty v-if="!meetings.length" />

    <div v-else class="overflow-x-auto rounded-lg border border-default">
      <table class="w-full min-w-[720px] text-sm">
        <thead class="bg-elevated text-left text-muted">
          <tr>
            <th class="px-3 py-2 font-medium">Время</th>
            <th class="px-3 py-2 font-medium">Тип встречи</th>
            <th class="px-3 py-2 font-medium">Гость</th>
            <th class="px-3 py-2 font-medium">Email</th>
            <th class="px-3 py-2 font-medium">Комментарий</th>
          </tr>
        </thead>
        <tbody>
          <template v-for="d in days" :key="d.key">
            <tr class="border-t border-default bg-muted/40">
              <td colspan="5" class="px-3 py-1.5 font-semibold">
                <span v-if="relativeDay(d.key, tz)">{{ relativeDay(d.key, tz) }}, </span
                >{{ fmtDay(d.key) }}
              </td>
            </tr>
            <tr v-for="m in d.meetings" :key="m.id" class="border-t border-default align-top">
              <td class="px-3 py-2 whitespace-nowrap tabular-nums">
                {{ fmtTime(Date.parse(m.start), tz) }}–{{ fmtTime(Date.parse(m.end), tz) }}
                <UBadge v-if="isNow(m)" color="success" variant="subtle" size="sm" class="ml-1"
                  >сейчас</UBadge
                >
              </td>
              <td class="px-3 py-2">{{ m.meetingType.name }}</td>
              <td class="px-3 py-2 font-medium">{{ m.guestName }}</td>
              <td class="px-3 py-2">
                <a :href="`mailto:${m.guestEmail}`" class="hover:underline">{{ m.guestEmail }}</a>
              </td>
              <td class="max-w-72 px-3 py-2 text-muted">
                <button
                  v-if="m.guestComment"
                  class="text-left whitespace-pre-line"
                  :class="expanded.has(m.id) ? '' : 'line-clamp-1'"
                  @click="toggle(m.id)"
                >
                  {{ m.guestComment }}
                </button>
                <span v-else>—</span>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>
  </div>
</template>
