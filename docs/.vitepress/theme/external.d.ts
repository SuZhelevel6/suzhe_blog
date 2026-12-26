declare module 'vitepress-plugin-mermaid/Mermaid.vue' {
  import type { DefineComponent } from 'vue'
  const Mermaid: DefineComponent<{ graph: string; id: string; class?: string }>
  export default Mermaid
}
