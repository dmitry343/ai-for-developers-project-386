<script setup lang="ts">
// PROTOTYPE: Owner section tabs «Встречи» / «Типы встреч» (decided); keeps ?variant= per page off.
const route = useRoute()
const items = [
  { label: 'Встречи', icon: 'i-lucide-calendar-days', to: '/owner/meetings' },
  {
    label: 'Типы встреч',
    icon: 'i-lucide-layout-list',
    to: '/owner/meeting-types',
  },
]
</script>

<template>
  <div class="mb-6 border-b border-default">
    <p class="mb-2 text-sm text-muted">Раздел владельца</p>
    <UNavigationMenu :items="items" highlight class="-mb-px" :key="route.path" />
  </div>
</template>
