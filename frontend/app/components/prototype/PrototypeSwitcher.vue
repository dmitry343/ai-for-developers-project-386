<script setup lang="ts">
// PROTOTYPE: floating variant switcher + stub controls. Never ships (hidden in production).
const props = defineProps<{ variants: Array<{ key: string; name: string }> }>()
const route = useRoute()
const router = useRouter()
const controls = useProtoControls()
const open = ref(false)
const isDev = import.meta.dev

const current = computed(() => {
  const v = String(route.query.variant ?? props.variants[0]!.key)
  return props.variants.find((x) => x.key === v) ?? props.variants[0]!
})

function go(delta: number) {
  const i = props.variants.findIndex((x) => x.key === current.value.key)
  const next = props.variants[(i + delta + props.variants.length) % props.variants.length]!
  router.replace({ query: { ...route.query, variant: next.key } })
}

function onKey(e: KeyboardEvent) {
  const t = e.target as HTMLElement | null
  if (t && (t.closest('input, textarea, [contenteditable]') || t.isContentEditable)) return
  if (e.key === 'ArrowLeft') go(-1)
  if (e.key === 'ArrowRight') go(1)
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <div
    v-if="isDev && !route.query.bare"
    class="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-2xl bg-fuchsia-700 px-3 py-2 text-sm text-white shadow-2xl"
  >
    <div class="flex items-center gap-2">
      <button
        class="rounded px-2 hover:bg-white/20"
        aria-label="Предыдущий вариант"
        @click="go(-1)"
      >
        ←
      </button>
      <span class="font-semibold">PROTOTYPE {{ current.key }} ({{ current.name }})</span>
      <button class="rounded px-2 hover:bg-white/20" aria-label="Следующий вариант" @click="go(1)">
        →
      </button>
      <button class="ml-2 rounded px-2 underline hover:bg-white/20" @click="open = !open">
        {{ open ? 'скрыть' : 'сценарии' }}
      </button>
    </div>
    <div v-if="open" class="mt-2 grid gap-1 border-t border-white/30 pt-2">
      <slot>
        <label
          ><input v-model="controls.conflictNext" type="checkbox" /> следующее Бронирование → 409
          (время заняли)</label
        >
        <label
          ><input v-model="controls.serverError" type="checkbox" /> следующее Бронирование →
          503</label
        >
        <label
          ><input v-model="controls.noSlots" type="checkbox" /> нет ни одного Свободного
          слота</label
        >
        <label
          ><input v-model="controls.spoofedTz" type="checkbox" /> браузер сообщает
          Atlantic/Reykjavik (Tor)</label
        >
        <NuxtLink class="underline" :to="{ path: '/book/unknown-type', query: route.query }"
          >открыть неизвестный Тип встречи (404)</NuxtLink
        >
      </slot>
    </div>
  </div>
</template>
