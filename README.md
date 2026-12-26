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

### AI Native 实战和互动实验

六篇正文在 `docs/ai/native/`。每篇主实验的标题使用固定的 `{#lab}` 锚点。专栏的实验入口和文章共用 `docs/.vitepress/theme/labs/` 下的 Vue 组件。调整阅读顺序时，同步检查 `aiNative.items` 和 `LabGallery.vue` 的入口顺序。

演示只使用合成数据，浏览器不调用模型。配套源码放在 `docs/public/ai-native/`。用 Python 3.10 或更新版本可以复现大部分实验。可选的 SDK 回放和 Kotlin 示例的环境见第 1、5 篇。

```sh
python3 -B docs/public/ai-native/model.py
python3 -B docs/public/ai-native/retrieval.py bm25 337
python3 -B docs/public/ai-native/workflow.py
python3 -B docs/public/ai-native/ticket.py
python3 -B docs/public/ai-native/evaluation.py
```

更新检索样本或排名算法后，运行 `python3 -B docs/public/ai-native/retrieval.py --export > docs/.vitepress/theme/labs/library.json`。核对第 2 篇 Q1 在 BM25 下的 336、337、523 字节三个输入。工具回放和评测面板共用 `workflow.ts`，变更后对照脚本核算八项任务的办结数、调用次数和预算。

### Aether 项目手记

- 互动导览由 `docs/ai/aether-guide.md` 引入，分章内容、Three.js 模型、动画与图解在 `docs/.vitepress/theme/aether/`。站点只加载这一页需要的交互代码，不依赖外部服务或 Aether 私有仓库。
- ANR 实战正文在 `docs/ai/aether.md`，交接实验复用 `theme/labs` 的控件。页面回放合成数据，私有 GitHub 链接仅供获授权的读者访问。
- 改动后建议从 AI 专栏进入导览，走一遍交接演示，切到实战文章再返回。检查明暗主题、章节定位、站内搜索和浏览器返回后的播放状态。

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

## 首页和专栏

- 首页精选和 Android 分层导览的文章在 `docs/.vitepress/theme/home/picks.ts` 中指定。只有文章索引里可见的条目才会显示。
- 在系统专栏里选择「应用」「框架」或「内核」，可复制当前地址分享选中的层级。下方完整目录仍支持主题筛选和搜索。
- 首页签名加载前使用由同一渲染器生成的静态 WebP。无 WebGL 时仍可点亮笔画，开启减少动态效果时只改变亮度。

### 首屏加载

- 首页与 Android 系统专栏在构建时内联样式。其他页面共用可缓存的 CSS。Pagefind 索引由 `pnpm build` 生成，搜索引擎在第一次打开搜索时加载。
- 系统专栏在 HTML 里预先生成三组推荐。首屏根据 `?layer=app`、`?layer=framework` 或 `?layer=kernel` 直接显示对应芯片与文章，未指定或无效值默认显示应用。Vue 接管前的点击也会保存到网址。
- 验证首屏时可在浏览器中拦截外部 JS 请求，直接打开 `/suzhe_blog/android-system/?layer=framework`，确认「框架」、中层芯片、Binder 和启动流程文章同时出现。再切到内核并解除拦截，确认选中状态没有回退。

### 字体

全站优先使用本机的 Maple Mono Normal NF CN。未安装时使用随站点发布的 SuZhe Text，这是基于该字体 7.900 版本、按本站字符裁剪并重命名的 WOFF2 子集。界面和文章标题用字优先加载，正文中的其他字由 SuZhe Extra 按需补齐。字体版权和许可证见 [OFL.txt](docs/public/fonts/OFL.txt)。

普通构建不依赖字体工具。未收录的新字会由系统字体补齐。需要更新子集时，准备原始的 `MapleMonoNormal-NF-CN-Regular.ttf` 和 `MapleMonoNormal-NF-CN-Bold.ttf`，在装有 `fonttools` 和 `brotli` 的 Python 环境执行下列命令并提交生成的四个 WOFF2 文件和 `docs/.vitepress/theme/_interface-font.scss`。

```sh
python3 scripts/subset-fonts.py ~/Library/Fonts
```

## GitHub Pages

站点基路径为 `/suzhe_blog/`。使用 VitePress 的 `withBase` 生成站内链接。[部署工作流](.github/workflows/deploy.yml) 在推送到 `main` 后构建并发布站点。
