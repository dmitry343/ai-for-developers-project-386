<script setup lang="ts">
// PROTOTYPE: the Owner's list of meeting types, oldest first (as in the Guest catalog).
defineProps<{ types: ProtoMeetingType[]; highlight?: string | null }>()
</script>

<template>
  <ul class="divide-y divide-default rounded-lg border border-default">
    <li
      v-for="t in types"
      :key="t.id"
      class="grid gap-1 p-4 transition-colors"
      :class="t.id === highlight ? 'bg-success/10' : ''"
    >
      <div class="flex flex-wrap items-baseline justify-between gap-2">
        <p class="font-semibold">{{ t.name }}</p>
        <span class="text-sm text-muted">{{ fmtDuration(t.durationMinutes) }}</span>
      </div>
      <NuxtLink :to="`/book/${t.id}`" class="w-fit font-mono text-sm text-muted hover:underline"
        >/book/{{ t.id }}</NuxtLink
      >
      <p v-if="t.description" class="text-sm whitespace-pre-line text-muted">
        {{ t.description }}
      </p>
    </li>
  </ul>
</template>
