<script setup lang="ts">
import { ref } from 'vue'

defineProps<{ question: string; choices: string[]; answers: string[]; correct: number }>()
const choice = ref(-1)
</script>

<template>
  <div class="self-test" role="group" :aria-label="question">
    <div class="question"><span>自测</span>{{ question }}</div>
    <button
      v-for="(text, i) in choices"
      type="button"
      :key="i"
      :aria-pressed="i === choice"
      @click="choice = i"
    >
      <span>{{ String.fromCharCode(65 + i) }}</span>{{ text }}
    </button>
    <div role="status">
      <template v-if="choice >= 0">
        <strong>{{ choice === correct ? '选对了。' : '再想一步。' }}</strong>{{ answers[choice] }}
      </template>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.self-test {
  font-size: 15px;
  margin: 1.6em 0;
  padding-block: 1.6em;
  border-block: 1px solid var(--rule);
  .question {
    font-size: 17px;
    font-weight: 650;
    margin-bottom: 12px;
    span {
      color: var(--blue);
      margin-right: 14px;
    }
  }
  button {
    width: 100%;
    display: grid;
    grid-template-columns: 26px 1fr;
    align-items: baseline;
    text-align: left;
    min-height: 44px;
    font: inherit;
    border-radius: 9px;
    padding: 8px 12px;
    background: transparent;
    span {
      font-weight: 620;
      color: var(--blue);
    }
    &:hover,
    &[aria-pressed='true'] {
      color: var(--blue);
      background: var(--wash);
    }
  }
  [role='status']:not(:empty) {
    margin-top: 14px;
    color: var(--dim);
  }
}
</style>
