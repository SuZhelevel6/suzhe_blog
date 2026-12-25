# SuZhe Blog · 苏柘的知识库

[博客首页](https://suzhelevel6.github.io/suzhe_blog/) · [AI 专栏](https://suzhelevel6.github.io/suzhe_blog/ai/)

博客使用 VitePress、Vue 和 [@sugarat/theme](https://theme.sugarat.top/)。页面和交互源码在 `docs/.vitepress/theme/` 下。

## 发布一篇文章

在对应目录下新建 Markdown 文件，文件名会成为文章地址。各目录的 `index.md` 用于栏目首页。

| 栏目 | 写作目录 |
| --- | --- |
| Android 系统 | `docs/android-system/` |
| Android 应用 | `docs/android-app/` |
| AI 专栏 | `docs/ai/` |
| 技术杂谈 | `docs/tech-notes/` |
| 资源收藏 | `docs/resources/` |

例如在 `docs/ai/` 新建 `coding-agents.md`，按实际内容填写标题、标签和正文。

```md
---
title: 我的 AI 编程工作流
tags: [AI, 编程工具]
---

# 我的 AI 编程工作流

## 开始之前
```

- 首页、栏目和搜索会自动收录。可选用 `date` 指定发布日期，或用 `top` 置顶，数字越小越靠前。
- 两篇旧 AI 文章保留在 `docs/resources/ai/`，在 AI 专栏中展示，原链接继续有效。
- 栏目内手工编排的阅读顺序和摘要在 `docs/.vitepress/theme/collection/readingOrder.ts`。新文章可以先发布，之后再调整分组或顺序。

## 本地开发与验证

使用 Node.js 24 和 pnpm 11，与 CI 保持一致。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

开发时搜索标题和标签即可预览。验证全文搜索时先构建 Pagefind 索引，再启动生产预览。

```sh
pnpm build
pnpm preview
```

## GitHub Pages

站点基路径为 `/suzhe_blog/`。使用 VitePress 的 `withBase` 生成站内链接。[部署工作流](.github/workflows/deploy.yml) 在推送到 `main` 后构建并发布站点。
