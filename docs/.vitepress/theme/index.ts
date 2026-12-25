import BlogTheme from '@sugarat/theme'
import type { Theme } from 'vitepress'
import BlogStats from './components/BlogStats.vue'
import './style.scss'

export default {
  extends: BlogTheme,
  enhanceApp({ app }) {
    app.component('BlogStats', BlogStats)
  },
} satisfies Theme
