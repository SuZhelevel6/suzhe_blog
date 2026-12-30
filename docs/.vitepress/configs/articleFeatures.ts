// Optional editorial copy, keyed by the original Markdown path. The short
// cover headline never replaces the title used by the page, search or RSS.
interface ArticleFeatures {
  note?: { title: string; text: string }
  cover?: { section: string; lines: string[]; tags: string[] }
}

export const articleFeatures: Record<string, ArticleFeatures> = {
  'android-app/performance/ANR原理与实战.md': {
    note: {
      title: '先看谁拿着锁',
      text: '找到 main 正在等的锁，再顺着同一把锁找持有它的线程。',
    },
    cover: {
      section: 'Android 性能',
      lines: ['点击收藏后，', '主线程在等谁？'],
      tags: ['ANR', '锁等待', 'Perfetto'],
    },
  },
}
