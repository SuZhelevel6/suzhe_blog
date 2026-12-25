<script lang="ts">
import { defineComponent, nextTick, onMounted } from 'vue'
import { data as stats } from '../../../stats.data'

// 格式化字数
function formatWordCount(count: number): string {
  if (count >= 10000) {
    return (count / 10000).toFixed(1) + ' 万'
  }
  return count.toLocaleString()
}

export default defineComponent({
  setup() {
    onMounted(() => {
      // 主题在首帧重新计算周更新，等 Vue 写回后再替换为总字数。
      requestAnimationFrame(async () => {
        await nextTick()
        const items = document.querySelectorAll('.VPHome .overview-data .overview-item')
        const count = items[2]?.querySelector('.count')
        const label = items[2]?.querySelector('.label')
        if (count && label?.textContent === '周更新') {
          count.textContent = formatWordCount(stats.totalWords)
          label.textContent = '总字数'
        }
      })
    })

    return () => null
  },
})
</script>
