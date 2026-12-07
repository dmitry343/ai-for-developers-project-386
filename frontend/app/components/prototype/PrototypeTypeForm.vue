<script setup lang="ts">
// PROTOTYPE: create-meeting-type form. Field rules from «Атрибуты и правила Типа встречи»;
// 422 errors from the (stub) server land on their fields, 503 above the buttons.
// autoId: the identifier follows the name (transliterated) until the Owner edits it.
const props = defineProps<{
  autoId: boolean
  submitLabel?: string
  cancelable?: boolean
}>()
const emit = defineEmits<{ created: [type: ProtoMeetingType]; cancel: [] }>()
const controls = useOwnerControls()

const empty = (): ProtoTypeForm => ({
  id: '',
  name: '',
  description: '',
  durationMinutes: 30,
})
const state = reactive(empty())
const idTouched = ref(false)
const formRef = useTemplateRef('formRef')
const serverError = ref<string | null>(null)
const submitting = ref(false)

watch(
  () => state.name,
  (n) => {
    if (props.autoId && !idTouched.value) state.id = slugify(n)
  },
)

const validate = (s: ProtoTypeForm) => (controls.value.skipClientValidation ? [] : validateType(s))

async function onSubmit() {
  serverError.value = null
  submitting.value = true
  const res = await protoCreateType({ ...state })
  submitting.value = false
  if (res.ok) {
    emit('created', res.type)
    Object.assign(state, empty())
    idTouched.value = false
    formRef.value?.clear()
    return
  }
  if ('errors' in res) formRef.value?.setErrors(res.errors)
  else serverError.value = res.message
}
</script>

<template>
  <UForm
    ref="formRef"
    :state="state"
    :validate="validate"
    :validate-on="['blur']"
    class="grid gap-4"
    @submit="onSubmit"
  >
    <UFormField label="Название" name="name" required help="До 100 символов. Его видят Гости.">
      <UInput v-model="state.name" class="w-full" placeholder="Например, Консультация" autofocus />
    </UFormField>

    <UFormField
      label="Идентификатор"
      name="id"
      required
      :help="
        autoId && !idTouched
          ? 'Подставлен из названия — можно изменить. После создания изменить нельзя.'
          : 'Строчные латинские буквы, цифры и дефис, 3–64 символа. После создания изменить нельзя.'
      "
    >
      <UInput
        v-model="state.id"
        class="w-full"
        placeholder="consultation"
        :ui="{ base: 'pl-14' }"
        @input="idTouched = true"
      >
        <template #leading><span class="text-sm text-muted">/book/</span></template>
      </UInput>
    </UFormField>

    <UFormField label="Длительность, минут" name="durationMinutes" required help="От 5 до 720.">
      <div class="flex flex-wrap items-center gap-2">
        <UInputNumber v-model="state.durationMinutes" :min="1" :step="5" class="w-36" />
        <UButton
          v-for="m in [15, 30, 45, 60, 90]"
          :key="m"
          size="xs"
          :variant="state.durationMinutes === m ? 'solid' : 'soft'"
          color="neutral"
          @click="state.durationMinutes = m"
          >{{ m }}</UButton
        >
      </div>
    </UFormField>

    <UFormField label="Описание" name="description" hint="Необязательно">
      <UTextarea v-model="state.description" class="w-full" :rows="3" autoresize />
      <template #help>
        <span :class="state.description.length > 1000 ? 'text-error' : ''"
          >{{ state.description.length }} / 1000</span
        >
      </template>
    </UFormField>

    <UAlert
      v-if="serverError"
      color="error"
      variant="subtle"
      icon="i-lucide-circle-alert"
      :title="serverError"
    />

    <div class="flex gap-2">
      <UButton type="submit" :loading="submitting">{{ submitLabel ?? 'Создать' }}</UButton>
      <UButton v-if="cancelable" variant="ghost" color="neutral" @click="emit('cancel')"
        >Отмена</UButton
      >
    </div>
  </UForm>
</template>
