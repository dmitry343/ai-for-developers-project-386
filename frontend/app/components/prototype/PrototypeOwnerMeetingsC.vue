<script setup lang="ts">
// PROTOTYPE variant C «Дни сбоку + карточки»: sticky left column with the tz switcher and
// a jump list of days; meetings as cards on the right.
const { tz } = useViewingTz()
const meetings = protoUpcomingMeetings()
const days = computed(() => groupMeetingsByDay(meetings, tz.value))
const toast = useToast()
async function copy(email: string) {
  await navigator.clipboard?.writeText(email)
  toast.add({ title: 'Email скопирован', description: email })
}
</script>

<template>
  <div class="grid gap-8 lg:grid-cols-[260px_1fr]">
    <aside class="grid content-start gap-4 lg:sticky lg:top-20 lg:self-start">
      <h1 class="text-2xl! font-bold">Предстоящие встречи</h1>
      <PrototypeTzPicker mode="grouped" :owner-tz="PROTO_OWNER_TZ" />
      <nav v-if="days.length" class="grid gap-1 text-sm">
        <a
          v-for="d in days"
          :key="d.key"
          :href="`#day-${d.key}`"
          class="flex justify-between rounded px-2 py-1 hover:bg-elevated"
        >
          <span class="first-letter:uppercase">{{
            relativeDay(d.key, tz) ??
            fmtDay(d.key, { weekday: 'short', day: 'numeric', month: 'short' })
          }}</span>
          <span class="text-muted">{{ d.meetings.length }}</span>
        </a>
      </nav>
    </aside>

    <div>
      <PrototypeOwnerEmpty v-if="!meetings.length" />
      <section v-for="d in days" :id="`day-${d.key}`" :key="d.key" class="mb-8 scroll-mt-20">
        <h2 class="mb-3 text-lg! font-semibold first-letter:uppercase">
          {{ fmtDay(d.key) }}
        </h2>
        <div class="grid gap-3 md:grid-cols-2">
          <UCard v-for="m in d.meetings" :key="m.id" :class="isNow(m) ? 'ring-2 ring-success' : ''">
            <div class="flex items-start justify-between gap-2">
              <p class="text-lg font-semibold tabular-nums">
                {{ fmtTime(Date.parse(m.start), tz) }}–{{ fmtTime(Date.parse(m.end), tz) }}
              </p>
              <UBadge v-if="isNow(m)" color="success" variant="subtle">Идёт сейчас</UBadge>
              <UBadge v-else variant="outline" color="neutral">{{ m.meetingType.name }}</UBadge>
            </div>
            <p class="mt-2 font-medium">{{ m.guestName }}</p>
            <p class="flex items-center gap-1 text-sm text-muted">
              <a :href="`mailto:${m.guestEmail}`" class="truncate hover:underline">{{
                m.guestEmail
              }}</a>
              <UButton
                size="xs"
                variant="ghost"
                color="neutral"
                icon="i-lucide-copy"
                aria-label="Скопировать email"
                @click="copy(m.guestEmail)"
              />
            </p>
            <blockquote
              v-if="m.guestComment"
              class="mt-3 border-l-2 border-default pl-3 text-sm whitespace-pre-line text-muted"
            >
              {{ m.guestComment }}
            </blockquote>
          </UCard>
        </div>
      </section>
    </div>
  </div>
</template>
