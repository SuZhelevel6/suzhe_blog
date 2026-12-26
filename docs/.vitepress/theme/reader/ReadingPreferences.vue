<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import {
  preferenceKey,
  defaults,
  readPreferences,
  applyPreferences,
  type Preferences,
} from './preferences'
const dialog = ref<HTMLDialogElement>()
const prefs = ref({ ...defaults })
const fonts = [
  { key: 'system', title: '系统' },
  { key: 'maple', title: '等宽' },
  { key: 'serif', title: '宋体' },
]
function update(changes: Partial<Preferences>) {
  prefs.value = { ...prefs.value, ...changes }
  applyPreferences(prefs.value)
  try {
    localStorage.setItem(preferenceKey, JSON.stringify(prefs.value))
  } catch {
    /* private browsing */
  }
}
onMounted(() => {
  prefs.value = readPreferences()
  applyPreferences(prefs.value)
})
onBeforeUnmount(() => dialog.value?.close())
defineExpose({ open: () => dialog.value?.showModal() })
</script>

<template>
  <dialog
    class="typography-dialog"
    ref="dialog"
    aria-labelledby="type-heading"
    @click.self="dialog?.close()"
    data-pagefind-ignore="all"
  >
    <div class="type-controls">
      <div class="type-title">
        <h2 id="type-heading">阅读设置</h2>
        <button type="button" @click="dialog?.close()" aria-label="关闭阅读设置">×</button>
      </div>
      <p class="type-sample">从系统启动到一次点击，拆解 Android。</p>
      <div role="group" aria-label="正文字体" class="type-faces">
        <button
          v-for="item of fonts"
          :key="item.key"
          type="button"
          :aria-pressed="prefs.font === item.key"
          @click="update({ font: item.key })"
        >
          {{ item.title }}
        </button>
      </div>
      <label
        >字号
        <input
          type="range"
          min="15"
          max="22"
          step="1"
          :value="prefs.size"
          @input="update({ size: Number(($event.target as HTMLInputElement).value) })"
        /><output>{{ prefs.size }}</output></label
      >
      <label
        >行高
        <input
          type="range"
          min="1.6"
          max="2.2"
          step="0.01"
          :value="prefs.leading"
          @input="update({ leading: Number(($event.target as HTMLInputElement).value) })"
        /><output>{{ prefs.leading.toFixed(2) }}</output></label
      >
      <div class="type-footer">
        <button type="button" @click="update(defaults)">恢复默认</button
        ><button type="button" @click="dialog?.close()">完成</button>
      </div>
    </div>
  </dialog>
</template>
