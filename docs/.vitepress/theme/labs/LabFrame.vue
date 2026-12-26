<script setup lang="ts">
defineProps<{ title: string; note: string }>()
</script>

<template>
  <figure class="ai-lab" :aria-label="title" data-pagefind-ignore="all">
    <figcaption>
      <div class="lab-title">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M8 3h8m-6 0v6L4 19a1.5 1.5 0 0 0 1.3 2.2h13.4A1.5 1.5 0 0 0 20 19L14 9V3M7 14c5 3 6-2 10 0"
          />
        </svg>
        <b>{{ title }}</b>
      </div>
      <slot name="actions" />
    </figcaption>
    <slot />
    <div class="lab-note">{{ note }}</div>
  </figure>
</template>

<style lang="scss" src="./lab.scss"></style>
