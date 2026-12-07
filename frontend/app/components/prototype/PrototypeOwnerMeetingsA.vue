<script setup lang="ts">
// PROTOTYPE variant A «Повестка по дням»: page header with the tz switcher on the right,
// days as sticky headings, one row per meeting (time | type + guest | comment).
const { tz } = useViewingTz()
const meetings = protoUpcomingMeetings()
const days = computed(() => groupMeetingsByDay(meetings, tz.value))
</script>

<template>
  <div>
    <div class="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="text-2xl! font-bold">Предстоящие встречи</h1>
        <p v-if="meetings.length" class="text-muted">Всего: {{ meetings.length }}</p>
      </div>
      <div class="w-full sm:w-80">
        <PrototypeTzPicker mode="grouped" :owner-tz="PROTO_OWNER_TZ" />
      </div>
    </div>

    <PrototypeOwnerEmpty v-if="!meetings.length" />

    <section v-for="d in days" :key="d.key" class="mb-8">
      <h2
        class="sticky top-16 z-[1] mb-2 border-b border-default bg-default/90 py-2 text-base! font-semibold backdrop-blur"
      >
        <span v-if="relativeDay(d.key, tz)">{{ relativeDay(d.key, tz) }} · </span>
        <span class="first-letter:uppercase">{{ fmtDay(d.key) }}</span>
        <span class="ml-2 text-sm font-normal text-muted">{{ d.meetings.length }}</span>
      </h2>
      <ul class="divide-y divide-default">
        <li
          v-for="m in d.meetings"
          :key="m.id"
          class="grid gap-x-6 gap-y-1 py-3 sm:grid-cols-[120px_1fr_1fr]"
        >
          <div class="font-medium tabular-nums">
            {{ fmtTime(Date.parse(m.start), tz) }}–{{ fmtTime(Date.parse(m.end), tz) }}
            <UBadge v-if="isNow(m)" color="success" variant="subtle" size="sm" class="mt-1"
              >Идёт сейчас</UBadge
            >
          </div>
          <div class="min-w-0">
            <p class="font-medium">{{ m.guestName }}</p>
            <a
              :href="`mailto:${m.guestEmail}`"
              class="block truncate text-sm text-muted hover:underline"
              >{{ m.guestEmail }}</a
            >
            <p class="text-sm text-muted">{{ m.meetingType.name }}</p>
          </div>
          <p class="text-sm whitespace-pre-line text-muted">
            {{ m.guestComment ?? '' }}
          </p>
        </li>
      </ul>
    </section>
  </div>
</template>
