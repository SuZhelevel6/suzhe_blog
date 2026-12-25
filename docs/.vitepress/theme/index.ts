import BlogTheme from '@sugarat/theme'
import type { Theme } from 'vitepress'
import Layout from './Layout.vue'
import './style.scss'

export default { extends: BlogTheme, Layout } satisfies Theme
