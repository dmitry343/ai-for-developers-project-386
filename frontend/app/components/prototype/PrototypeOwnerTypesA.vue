<script setup lang="ts">
// PROTOTYPE variant A «Список + форма рядом»: list on the left, the create form always visible
// on the right; manual identifier; success → toast, form cleared, new row highlighted.
const types = ref([...protoMeetingTypes])
const highlight = ref<string | null>(null)
const toast = useToast()
function onCreated(t: ProtoMeetingType) {
  types.value = [...protoMeetingTypes]
  highlight.value = t.id
  toast.add({
    title: 'Тип встречи создан',
    description: t.name,
    color: 'success',
  })
}
</script>

<template>
  <div class="grid gap-8 lg:grid-cols-[1fr_400px]">
    <div>
      <h1 class="mb-4 text-2xl! font-bold">Типы встреч</h1>
      <PrototypeTypeList :types="types" :highlight="highlight" />
    </div>
    <UCard class="lg:sticky lg:top-20 lg:self-start">
      <template #header><h2 class="text-base! font-semibold">Новый тип встречи</h2></template>
      <PrototypeTypeForm :auto-id="false" @created="onCreated" />
    </UCard>
  </div>
</template>
