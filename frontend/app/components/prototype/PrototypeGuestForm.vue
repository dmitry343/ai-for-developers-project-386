<script setup lang="ts">
// PROTOTYPE: guest data form (fields fixed in «Данные Гостя при Бронировании»).
defineProps<{ error?: string | null; loading?: boolean; submitLabel?: string }>()
const emit = defineEmits<{ submit: [] }>()
const state = defineModel<{ guestName: string; guestEmail: string; guestComment: string }>({
  required: true,
})
const errors = ref<Record<string, string>>({})

function submit() {
  errors.value = {}
  if (!state.value.guestName.trim()) errors.value.guestName = 'Укажите имя.'
  if (!/^\S+@\S+\.\S+$/.test(state.value.guestEmail))
    errors.value.guestEmail = 'Укажите корректный email.'
  if (Object.keys(errors.value).length === 0) emit('submit')
}
</script>

<template>
  <form class="grid gap-4" novalidate @submit.prevent="submit">
    <UAlert
      v-if="error"
      color="error"
      variant="subtle"
      icon="i-lucide-circle-alert"
      :title="error"
    />
    <UFormField label="Имя" name="guestName" required :error="errors.guestName">
      <UInput v-model="state.guestName" class="w-full" autocomplete="name" maxlength="100" />
    </UFormField>
    <UFormField label="Email" name="guestEmail" required :error="errors.guestEmail">
      <UInput
        v-model="state.guestEmail"
        class="w-full"
        type="email"
        autocomplete="email"
        maxlength="254"
      />
    </UFormField>
    <UFormField label="Комментарий" name="guestComment" hint="Необязательно">
      <UTextarea v-model="state.guestComment" class="w-full" :rows="3" maxlength="1000" />
    </UFormField>
    <slot name="before-submit" />
    <UButton type="submit" size="lg" block :loading="loading">{{
      submitLabel ?? 'Забронировать'
    }}</UButton>
  </form>
</template>
