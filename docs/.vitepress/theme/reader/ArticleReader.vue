<script setup lang="ts">
import SiteFrame from '../home/SiteFrame.vue'
import ReaderPost from './ReaderPost.vue'
</script>

<template>
  <SiteFrame reader v-slot="{ pages }">
    <ReaderPost :pages="pages" />
  </SiteFrame>
</template>

<style lang="scss" src="./reader.scss"></style>
