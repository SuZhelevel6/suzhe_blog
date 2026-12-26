<script setup lang="ts">
import { withBase } from 'vitepress'

defineProps<{ file: string }>()
</script>

<template>
  <a :href="withBase('/ai-native/' + file)" :download="file">{{ file }}</a>
</template>
