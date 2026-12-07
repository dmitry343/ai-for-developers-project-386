<script setup lang="ts">
// PROTOTYPE: success screen (no permanent link, per «Данные Гостя при Бронировании»).
const props = defineProps<{
  type: ProtoMeetingType
  start: number
  end: number
  tz: string
  guest: { guestName: string; guestEmail: string; guestComment: string }
}>()
const route = useRoute()
const when = computed(
  () =>
    `${fmtDay(dayKey(props.start, props.tz))}, ${fmtTime(props.start, props.tz)}–${fmtTime(props.end, props.tz)}`,
)
</script>

<template>
  <div class="mx-auto max-w-lg text-center">
    <UIcon name="i-lucide-circle-check" class="size-12 text-success" />
    <h1 class="mt-3 text-2xl! font-bold">Встреча забронирована</h1>
    <dl
      class="mt-6 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-xl border border-default p-4 text-left"
    >
      <dt class="text-muted">Тип встречи</dt>
      <dd>{{ type.name }}</dd>
      <dt class="text-muted">Когда</dt>
      <dd>
        {{ when }}<br /><span class="text-sm text-muted">{{ tz }} {{ tzOffsetLabel(tz) }}</span>
      </dd>
      <dt class="text-muted">Имя</dt>
      <dd>{{ guest.guestName }}</dd>
      <dt class="text-muted">Email</dt>
      <dd>{{ guest.guestEmail }}</dd>
      <template v-if="guest.guestComment"
        ><dt class="text-muted">Комментарий</dt>
        <dd class="whitespace-pre-line">{{ guest.guestComment }}</dd></template
      >
    </dl>
    <p class="mt-4 text-sm text-muted">Сохраните эти данные: отдельной ссылки на Встречу нет.</p>
    <UButton
      class="mt-6"
      variant="outline"
      :to="{ path: '/book', query: { variant: route.query.variant } }"
    >
      Забронировать другую встречу
    </UButton>
  </div>
</template>
