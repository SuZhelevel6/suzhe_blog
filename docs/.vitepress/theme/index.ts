import { defineAsyncComponent } from 'vue'
import type { Theme } from 'vitepress'
import 'vitepress/dist/client/theme-default/styles/vars.css'
import 'vitepress/dist/client/theme-default/styles/base.css'
import 'vitepress/dist/client/theme-default/styles/icons.css'
import 'vitepress/dist/client/theme-default/styles/utils.css'
import 'vitepress/dist/client/theme-default/styles/components/custom-block.css'
import 'vitepress/dist/client/theme-default/styles/components/vp-code.css'
import 'vitepress/dist/client/theme-default/styles/components/vp-code-group.css'
import 'vitepress/dist/client/theme-default/styles/components/vp-doc.css'
import VPBadge from 'vitepress/dist/client/theme-default/components/VPBadge.vue'
import Layout from './Layout.vue'
import './style.scss'

// Sugar provides article metadata at build time. The custom layout only
// needs VitePress' Markdown styles and the components used in articles.
export default {
  Layout,
  enhanceApp({ app }) {
    app.component('Badge', VPBadge)
    app.component(
      'Mermaid',
      defineAsyncComponent(() => import('vitepress-plugin-mermaid/Mermaid.vue')),
    )
  },
} satisfies Theme
