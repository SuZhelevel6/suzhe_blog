# SuZhe Blog · 苏柘的知识库

[博客首页](https://suzhelevel6.github.io/suzhe_blog/) · [AI 专栏](https://suzhelevel6.github.io/suzhe_blog/ai/) · [互动实验室](https://suzhelevel6.github.io/suzhe_blog/labs/) · [RSS 订阅](https://suzhelevel6.github.io/suzhe_blog/feed.xml)

博客使用 VitePress、Vue 和 [@sugarat/theme](https://theme.sugarat.top/)。页面和交互源码在 `docs/.vitepress/theme/` 下。

## 发布一篇文章

撰写和修改技术博客前，请先读[苏柘的技术博客写作规范](AGENTS.md)。仓库的 AI 写作入口共用这份规范。标题写明技术对象，目录按实际问题组织，正文结合个人取舍、实现细节和验证结果展开。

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
description: 用一条报错演示怎样提供上下文、核对改动并验证结果。
date: 2026-12-26T12:00:00+08:00
tags: [AI, 编程工具]
---

# 我的 AI 编程工作流

[[toc]]

## 一、开发背景

## 二、异常定位与修复

### 2.1 复现条件
```

- 首页、栏目、搜索和 RSS 自动收录。建议明确填写 `date` 并带时区，避免日后修订改变发布时间。同日发布时按时间排序，`top` 只影响全部文章列表，数字越小越靠前。
- `description` 同时用于摘要、搜索引擎和分享卡片。改文章标题时一起改首行一级标题，原有的 `{#固定锚点}` 可以继续保留。
- 空文件、只有元数据的文件和标记为 `draft: true` 或 `publish: false` 的文件不进入生产构建。新增或切换草稿后重启开发服务器。未公开的素材不要放入 `public/`。
- 两篇旧 AI 文章保留在 `docs/resources/ai/`，在 AI 专栏中展示，原链接继续有效。
- 栏目内手工编排的阅读顺序和摘要在 `docs/.vitepress/theme/collection/readingOrder.ts`。新文章可以先发布，之后再调整分组或顺序。

### 排版、图片和长文

- `pnpm check:writing` 检查文章标题、章节编号及目录。本地默认检查三篇示范文章和工作区内新增、改动的文章，CI 按推送或拉取请求的差异检查。也可指定文章，如 `pnpm check:writing docs/ai/aether.md`。栏目首页、分卷章节、草稿与自定义布局沿用专用结构。选题、个人表达和事实依据仍需按规范逐项审读。
- 汉字与英文或阿拉伯数字之间保留半角空格。用反引号标识类名、方法、路径和命令。中文叙述使用全角标点，每段聚焦一件事，参考链接用能说明内容的名称。
- `pnpm check:prose` 检查 Markdown 正文，`pnpm format:prose` 修复间距和部分标点。也可以只处理指定文章，例如 `pnpm format:prose docs/ai/coding-agents.md`。检查器会跳过代码块、行内代码内容、图片地址、链接目标、原文引用和 Vue 组件，提交前请复查差异。
- 目录使用 `[[toc]]` 收集二级标题。侧栏跟随阅读位置展开，也可以手动展开。重要标题改名时保留原来的 ID，例如 `## 启动阶段 {#boot}`。
- 插图使用相对地址和描述性替代文字。独立插图显示图注。构建会读取宽高，给较大的本地图片生成 WebP 预览，放大时加载原图。
- 正文第一个二级标题之前的首个 `::: tip` 会配上苏柘的放大镜插图。单篇导读和分享图短标题可在 [articleFeatures.ts](docs/.vitepress/configs/articleFeatures.ts) 按原文路径配置。已有开篇提示时优先使用原文。分享图短标题只用于图片，页面标题、搜索和 RSS 仍用原题。
- 超长笔记保留总览页，各章单独建文件。章节 frontmatter 增加 `book` 和 `chapter`。例如 `book: /tech-notes/cross-platform/flutter/Flutter笔记` 和 `chapter: 4`。章节进入全文搜索和站点地图，文章统计与 RSS 只收录总览。生产构建在总览旁生成 `.chapters.json`，让拆分前的带锚点地址跳转到对应章节。
- 页面中的「阅读设置」可更换字体、字号和行高。阅读偏好和最近 80 个阅读位置仅保存在当前浏览器的本地存储中。文章的「清除阅读进度」按钮可以删除本篇记录。
- 跨栏目路线在 `docs/.vitepress/theme/collection/paths.ts` 中维护。技术随笔可以放在 `docs/tech-notes/writing/`。

### AI Native 实战和互动实验

《AI Native 实战》共 6 编、22 章、111 节，每章配有实验、独立的 Python 示例、术语索引和自测。可访问[全书图谱](https://suzhelevel6.github.io/suzhe_blog/ai/native/guide.html)、[章节目录](https://suzhelevel6.github.io/suzhe_blog/ai/native/guide.html#chapters)、[中英文术语](https://suzhelevel6.github.io/suzhe_blog/ai/native/guide.html#terms)和[全书实验](https://suzhelevel6.github.io/suzhe_blog/labs/?topic=AI+Native)。

- 总览在 `docs/ai/native/guide.md`，使用 `knowledgeMap: true`。在 `docs/.vitepress/theme/native/course.ts` 中维护章节路径、目标、目录、概念关系与直接先修章。后续章节由先修关系推导。
- 正文使用 `book: /ai/native/guide` 和 `chapter`。小节标题使用 `## 1.1 标题 {#section-1}` 的形式，主实验使用 `{#lab}`。`native/glossary.data.ts` 从各章「术语索引」到「自测」之间的三列表格读取词条和锚点。
- 在 `theme/labs/experiments.ts` 的 `bookExperiments` 中登记每章实验。第 1 章保留 `?lab=model-dependency`，第 2 至 22 章使用 `?lab=native-02` 到 `?lab=native-22`。文章和实验室弹窗共用实现。
- [全书示例代码](https://suzhelevel6.github.io/suzhe_blog/ai-native/ai-native-examples.zip)由 `.vitepress/configs/courseExamples.ts` 从 Python 代码块和 `docs/public/ai-native/` 下的项目源文件生成。开发服务器按需返回 ZIP，生产构建直接写入站点，不提交生成的压缩包。
- `node --test tests/native*.test.mjs` 校验章节、示例和关键计算。安装 Python 3.9 或以上版本即可运行离线练习。只有可选的 `local_model.py` 需另行配置本机 Ollama 和支持结构化输出的模型。

```sh
python3 docs/public/ai-native/workshop.py check
python3 docs/public/ai-native/workshop.py compare
python3 docs/public/ai-native/workshop.py prompt AN1
```

原六篇 ANR 诊断助手文章保留在 `docs/ai/native/` 的原地址。案例阅读顺序由 `theme/collection/readingOrder.ts` 中的 `anrCases.items` 管理。调整顺序时同步检查实验入口。

统一实验室入口位于 `docs/labs/index.md`。实验登记在 `theme/labs/experiments.ts`，按需加载各自的 Vue 组件，文章和弹窗共用同一份实现。分享时可用 `/suzhe_blog/labs/?lab=boot` 直接打开指定实验。Android、协程和 TS 包演示在 `theme/labs/systems/` 下，模拟数据只在本地计算。

AI Native 演示只使用合成数据，浏览器不调用模型。ANR 案例配套源码放在 `docs/public/ai-native/`。用 Python 3.10 或更新版本可以复现大部分实验。可选的 SDK 回放和 Kotlin 示例的环境见案例集第 1、5 篇。

```sh
python3 -B docs/public/ai-native/model.py
python3 -B docs/public/ai-native/retrieval.py bm25 337
python3 -B docs/public/ai-native/workflow.py
python3 -B docs/public/ai-native/ticket.py
python3 -B docs/public/ai-native/evaluation.py
```

更新检索样本或排名算法后，运行 `python3 -B docs/public/ai-native/retrieval.py --export > docs/.vitepress/theme/labs/library.json`。核对案例集第 2 篇 Q1 在 BM25 下的 336、337、523 字节三个输入。工具回放和评测面板共用 `workflow.ts`，变更后对照脚本核算八项任务的办结数、调用次数和预算。

### AI 视频创作

《差一点点》从 `docs/ai/vibe-motion.md` 进入。七章在 `docs/ai/video/` 下。总览页用 `chaptersAfterIntro: true` 将成片放在全书目录前。分章共用博客已有的导航、进度、检索和分享图生成逻辑。

- `theme/labs/motion/` 包含正文和弹窗共用的六个实验，以及起音图、调用关系、采样记录、快门对照和验收清单。独立入口的格式是 `/suzhe_blog/labs/?lab=motion-camera`。实验 ID 和章节锚点在 `theme/labs/experiments.ts`。浏览器录制是无声预览，支持的封装取决于浏览器。
- `Viewport.vue` 在可见且有 WebGL 2 时才加载 `renderer.ts`。静止时不循环绘制。禁用 WebGL 或上下文丢失时使用 Canvas 2D 示意。交付清单只在本地保存勾选状态。片尾配置通过 JSON 手动复制和导回。
- `docs/public/ai-video/first.py` 是正文直接引用的最小例程，在空目录用 Python、Pillow 和带 libx264 的 FFmpeg 运行。`mouse.webp` 可选。请勿把输出写回博客素材目录。
- `almost.mp4` 是去掉原配乐的拟音版，原配乐和私人参考图不入库。`score.json` 只含原曲的分析数值。四段历史对比将三版画面按相同帧号横向拼接，各栏 448 × 252。`shutter.*` 是固定终版动作后补渲的四组对照，和历史版本分开。
- `probe.bin` 是 16 帧 × 10 个采样 × 80 个小端 float32，帧序和 `slices.webp` 一一对应。每条保留相机头和编号 0、75、541 三份矩阵。更新资源时一并检查 `FrameProbe.vue`、`project.ts`、`tests/motion.test.mjs` 与正文的实测值。不要加入原始缓存或工程压缩包。

### Aether 项目手记

- 互动导览由 `docs/ai/aether-guide.md` 引入，分章内容、Three.js 模型、动画与图解在 `docs/.vitepress/theme/aether/`。站点只加载这一页需要的交互代码，无须启动 Aether 服务。
- ANR 实战正文在 `docs/ai/aether.md`，交接实验复用 `theme/labs` 的控件。页面回放合成数据，工作台源码及安装说明见 [Aether 仓库](https://github.com/SuZhelevel6/aether)。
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

提交前运行完整检查。首次运行浏览器测试前需安装 Chromium。

```sh
pnpm verify
pnpm exec playwright install --only-shell chromium
pnpm test:browser
```

`pnpm verify` 依次检查 Vue 和 TypeScript 类型、模型与排版单元测试、正文格式、生产构建及生成页面。最后一步会核对站内链接、锚点、插图、分享卡片、站点地图、RSS 和全文索引。浏览器测试还会启动本地预览并实际操作桌面与移动端页面。

## 首页和专栏

- 首页精选和 Android 分层导览的文章在 `docs/.vitepress/theme/home/picks.ts` 中指定。只有文章索引里可见的条目才会显示。
- 在系统专栏里选择「应用」「框架」或「内核」，可复制当前地址分享选中的层级。下方完整目录仍支持主题筛选和搜索。
- 首页签名加载前使用由同一渲染器生成的静态 WebP。无 WebGL 时仍可点亮笔画，开启减少动态效果时只改变亮度。

### 首屏加载

- 首页与 Android 系统专栏在构建时内联样式。其他页面共用可缓存的 CSS。Pagefind 索引由 `pnpm build` 生成，搜索引擎在第一次打开搜索时加载。
- 系统专栏在 HTML 里预先生成三组推荐。首屏根据 `?layer=app`、`?layer=framework` 或 `?layer=kernel` 直接显示对应芯片与文章，未指定或无效值默认显示应用。Vue 接管前的点击也会保存到网址。
- 验证首屏时可在浏览器中拦截外部 JS 请求，直接打开 `/suzhe_blog/android-system/?layer=framework`，确认「框架」、中层芯片、Binder 和启动流程文章同时出现。再切到内核并解除拦截，确认选中状态没有回退。

### 字体

正文默认使用系统字体，也可以切换为等宽字体或宋体。界面、标题和代码优先使用本机的 Maple Mono Normal NF CN。未安装时使用随站点发布的 SuZhe Text，这是基于该字体 7.900 版本、按本站字符裁剪并重命名的 WOFF2 子集。界面和文章标题用字优先加载，正文中的其他字由 SuZhe Extra 按需补齐。字体版权和许可证见 [OFL.txt](docs/public/fonts/OFL.txt)。

普通构建不依赖字体工具。未收录的新字在网页中会由系统字体补齐。分享卡片使用仓库内的字体，标题包含新字时请更新子集。需要更新子集时，准备原始的 `MapleMonoNormal-NF-CN-Regular.ttf` 和 `MapleMonoNormal-NF-CN-Bold.ttf`，在装有 `fonttools` 和 `brotli` 的 Python 环境执行下列命令并提交生成的四个 WOFF2 文件和 `docs/.vitepress/theme/_interface-font.scss`。

```sh
python3 scripts/subset-fonts.py ~/Library/Fonts
```

## GitHub Pages

站点基路径为 `/suzhe_blog/`。使用 VitePress 的 `withBase` 生成站内链接。[部署工作流](.github/workflows/deploy.yml) 在拉取请求中运行检查，推送到 `main` 后会把通过验证的 `docs/.vitepress/dist` 直接发布到 GitHub Pages。分享卡片、订阅源和站点地图在构建时生成，不需要提交产物。
