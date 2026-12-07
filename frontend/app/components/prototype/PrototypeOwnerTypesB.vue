<script setup lang="ts">
// PROTOTYPE variant B «Список + модальное окно»: button in the page header opens a modal;
// identifier follows the name; success → modal closes, toast with a link to the Guest page.
const types = ref([...protoMeetingTypes])
const highlight = ref<string | null>(null)
const open = ref(false)
const toast = useToast()
function onCreated(t: ProtoMeetingType) {
  types.value = [...protoMeetingTypes]
  highlight.value = t.id
  open.value = false
  toast.add({
    title: 'Тип встречи создан',
    description: t.name,
    color: 'success',
    actions: [{ label: 'Страница для Гостей', to: `/book/${t.id}` }],
  })
}
</script>

<template>
  <div>
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h1 class="text-2xl! font-bold">Типы встреч</h1>
      <UButton icon="i-lucide-plus" @click="open = true">Создать тип встречи</UButton>
    </div>
    <PrototypeTypeList :types="types" :highlight="highlight" />
    <UModal v-model:open="open" title="Новый тип встречи" :dismissible="false">
      <template #body>
        <PrototypeTypeForm auto-id cancelable @created="onCreated" @cancel="open = false" />
      </template>
    </UModal>
  </div>
</template>
