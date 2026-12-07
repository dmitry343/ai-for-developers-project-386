<script setup lang="ts">
// PROTOTYPE variant C «Форма раскрывается над списком»: a «+ Новый тип встречи» bar expands
// into the form in place; identifier follows the name; success → form collapses, an alert with
// a link to the Guest page stays above the list.
const types = ref([...protoMeetingTypes])
const highlight = ref<string | null>(null)
const expanded = ref(false)
const created = ref<ProtoMeetingType | null>(null)
function onCreated(t: ProtoMeetingType) {
  types.value = [...protoMeetingTypes]
  highlight.value = t.id
  created.value = t
  expanded.value = false
}
</script>

<template>
  <div class="mx-auto max-w-3xl">
    <h1 class="mb-4 text-2xl! font-bold">Типы встреч</h1>

    <UAlert
      v-if="created && !expanded"
      class="mb-4"
      color="success"
      variant="subtle"
      icon="i-lucide-circle-check"
      :title="`Тип встречи «${created.name}» создан`"
      :description="`Гости уже видят его в каталоге и по адресу /book/${created.id}.`"
      :actions="[{ label: 'Открыть', to: `/book/${created.id}`, variant: 'outline' }]"
      close
      @update:open="created = null"
    />

    <div class="mb-6 rounded-lg border border-dashed border-default">
      <button
        v-if="!expanded"
        class="flex w-full items-center gap-2 p-4 text-left font-medium hover:bg-elevated"
        @click="((expanded = true), (created = null))"
      >
        <UIcon name="i-lucide-plus" /> Новый тип встречи
      </button>
      <div v-else class="p-4">
        <h2 class="mb-3 text-base! font-semibold">Новый тип встречи</h2>
        <PrototypeTypeForm auto-id cancelable @created="onCreated" @cancel="expanded = false" />
      </div>
    </div>

    <PrototypeTypeList :types="types" :highlight="highlight" />
  </div>
</template>
