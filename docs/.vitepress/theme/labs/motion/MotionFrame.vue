<script setup lang="ts">
import LabFrame from '../LabFrame.vue'
defineProps<{ title: string; note: string; task: string; busy?: boolean }>()
defineEmits<{ reset: [] }>()
</script>
<template>
  <LabFrame class="motion-lab" :title="title" :note="note">
    <template #actions
      ><button type="button" :disabled="busy" @click="$emit('reset')">恢复初始值</button></template
    >
    <div class="motion-task">{{ task }}</div>
    <slot />
  </LabFrame>
</template>
<style lang="scss" src="./motion.scss"></style>
