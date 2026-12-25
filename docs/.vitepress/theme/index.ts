import BlogTheme from '@sugarat/theme'
import type { Theme } from 'vitepress'
import { h } from 'vue'
import Fireworks from './components/Fireworks.vue'
import BlogStats from './components/BlogStats.vue'
import HomeWordCount from './components/HomeWordCount.vue'

// 自定义样式重载
import './style.scss'

export default {
    extends: BlogTheme,
    Layout: () => h(BlogTheme.Layout, undefined, {
        'layout-top': () => h(Fireworks),
        'home-hero-after': () => h(HomeWordCount),
    }),
    enhanceApp({ app }) {
        app.component('Fireworks', Fireworks)
        app.component('BlogStats', BlogStats)
    },
} satisfies Theme
