<script setup lang="ts">
// PROTOTYPE: /owner → /owner/meetings (decided in «Как Владелец попадает в свой раздел»).
await navigateTo({ path: '/owner/meetings', query: useRoute().query }, { replace: true })
</script>

<template><div /></template>
