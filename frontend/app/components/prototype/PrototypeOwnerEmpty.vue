<script setup lang="ts">
// PROTOTYPE: empty state of the upcoming meetings list (same in all variants).
</script>

<template>
  <div class="mx-auto max-w-md py-16 text-center">
    <UIcon name="i-lucide-calendar-check" class="size-10 text-muted" />
    <h2 class="mt-4 text-xl! font-semibold">Предстоящих встреч нет</h2>
    <p class="mt-2 text-muted">Когда Гость забронирует время, Встреча появится здесь.</p>
    <UButton class="mt-6" variant="soft" to="/book" icon="i-lucide-external-link"
      >Каталог для Гостей</UButton
    >
  </div>
</template>
