---
title: Android Dev Lessons - Android 开发经验复用与回归验证
description: 结合阅读器重构，介绍 Cursor 与 Codex 如何共用本地开发记录，按项目和操作检索业务约定，并通过 Gradle 单元测试定位朗读中断问题。
date: 2026-12-28T22:00:00+08:00
tags: [AI, Android, Cursor, Codex, Agent Skills, 开源]
top: 1
---

# Android Dev Lessons - Android 开发经验复用与回归验证 {#我在-cursor-里纠正过的事-能让-codex-也记住吗}

<script setup>
import LessonLab from '../.vitepress/theme/labs/LessonLab.vue'
import LessonHandoff from '../.vitepress/theme/labs/lessons/LessonHandoff.vue'
import LessonArchitecture from '../.vitepress/theme/labs/lessons/LessonArchitecture.vue'
</script>

[[toc]]

## 一、开发背景 {#audit}

我平时交替使用 Cursor 和 Codex 做 Android 开发。在维护已有功能时，经常需要向 AI 补充一些之前已经确认过的业务逻辑。上一次修复缺陷时，这些细节都写在验收条件里。到了下一次重构，需求里往往只剩下一句「保持原有功能不变」。

举个例子，阅读器支持语音朗读，收起控制面板后可以继续听书，列表里另外提供了停止朗读的入口。假设这次准备把控制面板从 XML 迁移到 Compose，原来的播放逻辑能不能保留，很大程度上取决于重构时怎么处理面板的关闭回调。即使新旧两个面板在截图上完全一致，用户收起面板时也可能发现声音断了。

对这类改动，我希望在动手前就能查到原来的业务约定，改完后再根据这条约定找到对应的测试用例。考虑到两个客户端经常换着使用，我把这部分工作整理成了一个开源的本地 Agent Skill，取名为 [Android Dev Lessons](https://github.com/SuZhelevel6/android-dev-lessons)。

下面结合一个专门编写的阅读器工程，介绍这套工具在开发过程中如何记录、检索和验证一条业务约定。

## 二、开发经验的整理与分类 {#memory}

### 2.1 历史开发记录分析

在写这个工具之前，我先整理了一批使用 Cursor 和 Codex 的历史会话。平时我经常在 AI 完成修改后，要求它再看一遍 `git diff`，精简多余的代码，检查有没有影响原来的功能。我想了解这类要求通常是在任务的哪个阶段提出来的。

统计时有个细节。一个会话可以从中间分叉，两份记录开头的几十条消息可能完全相同。如果直接按文件统计，同一段对话会重复计数。如果对全部输入做全文去重，又会漏掉在不同任务中确实重复提过的要求。所以我先去掉能够识别的共同开头，再按会话统计。

| 统计范围 | 会话数 |
| --- | ---: |
| 整理后保留的会话 | 522 |
| 我的输入中出现过「精简」「不冗余」「无冗余」「暗病」或 `git diff` | 97 |
| 其中，首次出现上述内容是在第二次或更晚的请求中 | 82 |
| 其中，至少有两次请求出现上述内容 | 27 |

最后两项有交集。在这 97 段会话中，也有主动发起的代码审查、转贴的评审意见以及查询历史提交的记录。仅凭关键词无法判断当时的代码是否有问题。

::: details 样本筛选与统计方法
本次统计排除了能识别的子任务、自动续写提示和相邻重复输入。分叉会话连续 3 条相同，或者共同开头超过 70 个非空白字符时，去掉后出现的共同段。筛选长请求时只取前 2,000 个字符。两款工具覆盖的时间和任务类型不同，数据仅用于分析我自己的开发习惯。统计在项目开发前单独完成，Skill 本身不读取历史聊天记录。
:::

我又挑了 36 组能找到原始要求、修改结果及后续纠正的案例，逐一对照当时的上下文。每组按主要原因归入一类，表中的业务场景统一换成了阅读器的例子。

| 重复修改的主要原因 | 案例数 | 对应的阅读器示例 |
| --- | ---: | --- |
| 改动超出了需求范围 | 13 | 移动进度条的位置时，一并修改了拖动行为 |
| 验收遗漏了原有功能 | 11 | 面板正常收起，朗读也随之停止 |
| 需求、技术选择或外部条件发生变化 | 12 | 原来切到后台就停播，后来增加了锁屏听书的需求 |

对于前两类问题，可以在修改前列出需要保留的行为，修改后逐项验证。第三类还涉及验收标准的变更。以锁屏听书为例，继续按原有的后台停播逻辑做回归检查，反而会把新需求当成缺陷。因此，记录一条经验时还得考虑它的适用范围，以及需求调整后怎么处理旧记录。

这 36 组案例是按返工线索选取的，不能据此推算全部任务的返工率。我还尝试过估算耗时，其中 5 组起止时间比较明确的记录共有 53 次助手响应，合计约 3 小时 16 分钟。这个数字包含正常排查和构建等待，却没有计算我拿设备复现、核对需求的时间。后续做效果验证时，我优先检查已有约定能否找回、对应问题能否被测试发现。

### 2.2 项目约定与通用经验 {#scope}

整理这些记录时，我最初打算分成个人习惯、项目规范和 Android 通用经验三类。实际往里填的时候，「我在这个项目里无权修改发布签名配置」这一条就不太好归类。换一个仓库，我可能有修改权限。同一个仓库里，负责发布的同事也需要维护这部分配置。

后来我把适用人员和适用项目拆开处理。

| 适用人员 | 当前项目 | 多个 Android 项目 |
| --- | --- | --- |
| 个人 | 我在当前项目不能修改发布签名配置 | 我习惯先查找项目中已有的弹窗组件 |
| 与开发者无关 | 阅读器收起控制面板后继续朗读 | 重构共享任务时，先核对各个入口是否有权结束任务 |

其中，最容易混淆的是最后一行。长篇阅读器的播放任务可以独立于控制面板存在。换成一个单词发音练习器，试听功能只在当前面板中使用，面板关闭后就应该停止播放。

下面的例子可以分别切换项目和操作。先固定「收起面板」切换两个项目，再回到阅读器，选择「按下停止」，对比检索结果。

<LessonLab />

所以，我会把「收起后继续播放」保留在阅读器项目里。以后在其他项目做类似重构时，值得参考的是当时的检查方法，先找出播放任务由哪个对象持有，再沿着各个入口检查停止调用。入口比较多的模块，可以先通过 [Repo Behavior Map](./repo-behavior-map.md) 梳理各个分支。

### 2.3 长期约定与临时要求 {#我愿意把记忆交给-ai-管到什么程度}

一次排查中经常混着几种不同性质的信息。比如我确认了收起面板应该继续播放，怀疑问题出在页面销毁时取消了朗读任务，同时要求这次暂时不要修改平板布局。

这三句话里，第一句可以作为后续开发的依据。第二句还需要查代码和日志，暂时保留为候选。第三句只限制本次改动，下次专门处理平板布局时就不再适用。

在当前项目启用本地记录后，AI 负责结合上下文做上述区分。用户明确给出、范围清楚的长期约定可以直接记录。由 AI 推断的原因先作为候选保存。从具体项目中提炼出的通用方法，还需要补充适用条件、反例和检查方法，经开发者确认后再跨项目使用。

我之前做的 [Aether](./aether.md) 也会记录排查过程。对于同一项任务，中途切换客户端时，保留已经排除的方向很有用。过一段时间再重构朗读模块，我更希望输入「调整朗读面板」就能找到相关的产品约定，无须先去翻当时的任务编号。两种使用场景对记录粒度的要求差别比较大。

## 三、本地存储与经验检索 {#architecture}

### 3.1 Cursor 与 Codex 的接入方式 {#助手负责读懂一句话-脚本负责守住边界}

最初考虑过给两个客户端各保存一份数据，再处理两边的同步。由于我平时在同一台电脑上开发，两个客户端可以直接调用同一份 Python 脚本，也就省去了同步和合并的工作。

在具体实现上，`SKILL.md` 说明开发过程中何时检索（Recall）、如何处理新的纠正（Learn）以及交付前需要核对哪些内容（Verify）。Python 脚本负责识别工程、读写记录、匹配适用条件和比较工作区差异。下图切换开发阶段后，可以看到不同命令访问的数据。

<LessonArchitecture />

安装目录里只有技能说明、脚本和参考资料，个人记录默认保存在本机的 `~/.local/share/android-dev-lessons/` 下。更新 Skill 时不需要迁移工程中的业务约定。核心工具只依赖 Python 标准库和 Git，检索过程也无须启动后台服务。

项目身份由本机绑定关系确定。比如在同一个 Git 仓库中，我用两个 worktree 分别开发需求和修复缺陷，如果它们对应同一个构建根，就可以共用一份记录。一个仓库包含多个独立构建时，还要区分构建根的相对路径。单独克隆的另一份工程默认隔离，需要开发者确认后再关联。

### 3.2 一条业务约定的数据结构 {#纠正发生的那一刻-先把眼前的问题解决}

以收起朗读面板为例，下面是提交给 `record` 命令的输入。日期及来源编号使用示例值。

```json
{
  "kind": "behavior",
  "scope": { "person": "any", "range": "project" },
  "topic": "reading.playback",
  "when": { "action": ["dismiss"] },
  "decision": "keep_playing",
  "summary": "收起朗读面板后继续播放。",
  "basis": {
    "source": "user",
    "ref": "example-01",
    "date": "2026-01-08"
  },
  "check": "收起后仍在朗读，再点列表里的停止，确认声音结束。"
}
```

`topic` 将朗读相关的约定归到同一主题下，`when` 进一步限定触发条件。这样「收起面板」和「点击停止」可以有各自的处理结果。后续只调整其中一个入口时，还能用另一个入口做回归验证。

`person: any` 表示这条业务规则与具体由谁开发无关。记录仍然保存在个人目录中。输入里也没有让 AI 填写项目编号，脚本会从当前工作目录对应的绑定关系里取得。

这里参考了 [pskoett-ai-skills 的反馈处理方式](https://github.com/pskoett/pskoett-ai-skills/blob/e7a90d99bf728bd500468830aeab3940259c9399/README.md#L15-L23)和 [ECC 的持续学习模块](https://github.com/affaan-m/ECC/blob/7959e91ab49718f7e82f63915193404b93ea316a/skills/continuous-learning-v2/SKILL.md#L14-L48)。我习惯先把当前问题解决，等验收条件明确后，再把后续还会用到的部分独立整理出来。完整的排查对话和工具输出没有必要跟着每条记录一起保存。

### 3.3 检索条件与排序策略 {#第一步-先看改动可能碰到谁}

使用过程中，我遇到过两次比较典型的漏查。

第一次，助手把「收起」翻译成了 `collapse`，实际记录里使用的动作标识是 `dismiss`。如果第一次查询就把 `collapse` 作为过滤条件，原有记录会被直接排除。现在我一般先按「朗读面板」「收起」查一次，拿到候选记录后，再结合点击回调确定动作标识。

第二次，同一个详情页文件关联了 7 条经验，其中只有一条涉及朗读。单独搜索「朗读」时可以找到这条记录，带上文件路径以后反而排到了前三名之外。原因是把文件名拆分后参与了关键词匹配，其他几条不涉及朗读的记录也获得了较高的分数。

针对这个问题，我在 [recall.py](https://github.com/SuZhelevel6/android-dev-lessons/blob/main/scripts/lessons_core/recall.py) 中将检索词和文件路径分开计分。下面是 `score()` 中计算最终得分的两行代码。

```python
contextual = int(prefix) * 10 + int(module) * 4 + min(4, len(words & path_tokens))
return (full + partial) * 20 + contextual
```

`full` 统计完整命中的主题、别名和符号，每项记 6 分。`partial` 统计共同的词，每个记 1 分。中文按相邻两个字拆分，例如「朗读面板」会得到「朗读」「读面」「面板」三个词。两项相加后再乘以 20。

路径前缀匹配加 10 分，所属模块匹配加 4 分，文件路径中的词最多再加 4 分。三项全部命中共 18 分，仍然低于多匹配一个查询词的 20 分。这样，同一文件下的多条记录可以借助路径信息调整顺序，同时能优先保留与用户操作直接相关的结果。

普通主题默认返回相关性最高的 3 组，可能涉及的禁改项单独检查。对于同义词较多的业务，还可以给记录补充别名，或者直接按主题检索。

### 3.4 版本条件与局部例外 {#什么时候才值得把人叫回来}

以文件删除为例，假设原来所有设备在删除文件时都需要二次确认。后续产品只调整了平板的交互，从版本码 300 开始取消确认弹窗。这个时候如果直接覆盖原来的记录，手机和旧版本平板的行为就都变了。

我保留了原有规则，另外增加一条例外，要求设备类型为平板，且版本码大于等于 300。下方可以分别切换设备类型与版本码，查看条件缺失时的处理结果。

<LessonLab deletion />

设备类型未知、版本码为 299 时，单凭版本号就能排除例外。把版本码调整到 300，此时手机和平板的处理结果不同，才需要继续确认设备类型。

对应到匹配逻辑，任一必要条件不满足即可排除该条记录，全部满足时采用该记录，其余情况返回 `unknown`，同时列出缺失的条件。对于手机和平板共用的组件，回归验证还要分别覆盖这两个分支。

### 3.5 记录更新与并发写入 {#旧规则什么时候退出}

每条记录存放在独立的 Markdown 文件中，文件头使用 JSON 保存结构化字段。这里有两个容易混用的字段，分别是记录编号 `id` 和修订号 `rev`。

举个例子，Cursor 和 Codex 同时读到了第 4 版记录。我在 Cursor 中撤销了该记录，随后 Codex 跑完测试，准备给第 4 版补充验证结果。写入前先比较修订号，就能发现记录已经发生变化，避免后一次写入覆盖撤销操作。

<div id="一个决定可以改主意-旧项目也得继续维护" aria-hidden="true"></div>

再看前面的平板例外。如果将例外绑定到父规则的修订号，仅仅给父规则补一份测试报告，也会导致原来的例外需要重新确认。这里我选择让例外引用父规则的编号。补充验证结果只递增修订号，真正改变业务含义时才创建一条新的决定。

记录本身有候选（`candidate`）、有效（`active`）、已替代（`superseded`）和已撤销（`revoked`）四种状态。验证结果还要单独核对源码版本和构建变体。上个版本的测试通过后，业务约定可以继续有效，测试结果却未必能代表当前代码。

这部分设计参考了 [Engram 的主题管理](https://github.com/Gentleman-Programming/engram/blob/0308b9c1afc108d96a429ab6b1d4d5b5eb014f2d/README.md#L298-L305)和 [OpenSpec 的增量规格](https://github.com/Fission-AI/OpenSpec/blob/a3a5b0425e0499d126e8bd320d6cbca0e59a645b/docs/concepts.md#L348-L402)。对于长期维护的项目，区分新增、局部调整和完整替代，可以少做很多无关的复核。

## 四、Android 多模块工程的回归验证 {#workflow}

### 4.1 确定受影响的模块 {#第二步-给这次修改留一个起点}

示例工程 [PocketReader](https://github.com/SuZhelevel6/android-dev-lessons/tree/main/evals/sample) 包含两个 Android Library 模块。`engine` 使用 Java 实现了一个简单的朗读状态模型，`reader` 依赖 `engine`，里面放了 Kotlin、Compose 和传统 XML 的界面示例，并配置了 `demo`、`full` 两个渠道。

假设这次调整的是 `engine` 中的 `ReadingSession.java`，我会先确认工作区里已经有哪些修改。平时让 AI 接着写代码时，我自己可能已经改过一部分文件，单看最后的 `git diff` 很难分清本轮改动。工具提供了以下几个命令。

| 命令 | 在这个例子中的用途 |
| --- | --- |
| `snapshot` | 编辑前记录工作区文件路径、内容指纹及 Git 暂存状态 |
| `inspect` | 根据 Gradle 配置查找文件所属模块、依赖它的模块及测试源集 |
| `verify` | 对照指定快照，检查新增、暂存、未暂存的变更及受限路径 |

如果某个文件在操作前就有未提交的修改，工具会单独提示，具体到哪几行仍然需要看差异。对于动态生成的 Gradle 任务，也要以工程实际提供的任务列表为准。

这次需要分别检查朗读状态的变化，以及依赖该模块的两个界面变体能否正常构建。`inspect` 只提供模块和测试源集的线索，具体检查了哪些行为还要阅读测试代码。示例使用 JDK 17、Gradle 8.11.1、Android SDK 34 和 Build Tools 35。配置好 `ANDROID_HOME` 后，进入仓库下的 `evals/sample/` 目录执行以下任务。

```sh
gradle :engine:testDebugUnitTest :reader:assembleDemoDebug :reader:assembleFullDebug
```

### 4.2 朗读面板的单元测试 {#第三步-给原本正常的地方也留一个断言}

在 [ReadingSessionTest.java](https://github.com/SuZhelevel6/android-dev-lessons/blob/main/evals/sample/engine/src/test/java/dev/example/engine/ReadingSessionTest.java) 中，我为收起面板和主动停止分别写了一条测试。

```java
@Test public void dismissPreservesNarration() {
    ReadingSession session = new ReadingSession();
    session.dismissPanel();
    assertFalse(session.isPanelVisible());
    assertTrue(session.isPlaying());
}

@Test public void explicitStopStillWorks() {
    ReadingSession session = new ReadingSession();
    session.dismissPanel();
    session.stopNarration();
    assertFalse(session.isPlaying());
}
```

两条测试都调用了 `dismissPanel()`，差别在于检查播放状态的时机。第一次检查紧跟在面板收起之后，第二次检查放在主动停止之后。

为了验证这两条用例，我在临时工程里给 `dismissPanel()` 增加了一行 `stopNarration()`，模拟重构时误将停止播放放到了关闭回调中的情况。分别执行原始代码、修改后的代码及恢复后的代码，结果如下。

| 被测版本 | 收起后继续朗读 | 主动停止后结束朗读 |
| --- | --- | --- |
| 原始实现 | 通过 | 通过 |
| 在收起时额外调用停止方法 | 失败 | 通过 |
| 移除额外调用 | 通过 | 通过 |

如果想复现这三轮测试，可以在 Android Dev Lessons 仓库根目录执行以下命令，将最后一个参数替换为本机 Gradle 的实际路径。脚本仅修改示例工程的临时副本。

```sh
python3 evals/android_check.py --gradle /absolute/path/to/gradle
```

![误加停止调用后的 Gradle 测试报告。只有 dismissPreservesNarration 用例失败。](./android-dev-lessons.assets/test-red.png)

::: details 原始实现的测试报告
![原始实现中两项 JVM 测试均通过。](./android-dev-lessons.assets/test-green.png)
:::

第二条用例在三个版本中都能通过。原始版和恢复版在主动停止后才结束朗读，引入错误的版本在收起面板时就已经停播。单看最终状态，甚至无法判断最后一次 `stopNarration()` 有没有起作用。对于这种先后顺序有明确要求的操作，我更倾向于在每个关键动作之后立即检查对应的状态。

在 [Now in Android 的收藏页测试](https://github.com/android/nowinandroid/blob/2982e63cb691ad49cd009aab43dc206fee6699c2/feature/bookmarks/impl/src/androidTest/kotlin/com/google/samples/apps/nowinandroid/feature/bookmarks/impl/BookmarksScreenTest.kt#L176-L200)中也可以看到类似的划分。页面测试检查收到 `ON_STOP` 后是否触发清理回调，另一份 [ViewModel 测试](https://github.com/android/nowinandroid/blob/2982e63cb691ad49cd009aab43dc206fee6699c2/feature/bookmarks/impl/src/test/kotlin/com/google/samples/apps/nowinandroid/feature/bookmarks/impl/BookmarksViewModelTest.kt#L115-L137)则检查撤销移除后，收藏内容是否恢复。两者分别覆盖不同层次的行为。

### 4.3 历史问题再次出现时的处理 {#已经记过一遍的错误-为什么还会发生}

如果之前已经修过收起面板导致停播的问题，我一般会先查这次实际执行了哪些测试。只构建 `reader` 模块时，即便界面编译通过，也看不到 `engine` 中的断言结果。此时应该补上触发单元测试的条件。

如果两条测试都通过，真机上却仍然停播，就要接着检查页面的关闭事件、生命周期回调和播放引擎之间的调用关系。示例中的 `isPlaying()` 只读取 Java 对象的一个布尔值，工程里没有真正的音频引擎。这也是为什么在实际开发中，我会把单元测试结果和设备验证结果分开记录。

这个处理顺序借鉴了 [Compound Engineering 的经验复核方法](https://github.com/EveryInc/compound-engineering-plugin/blob/968d5ad445a5f8d4844f3174a0834606cf334373/skills/ce-compound/references/form.md#L10-L38)和 [Superpowers 的调试流程](https://github.com/obra/superpowers/blob/522986dabe61efd8bee711a6ffe30df679cf6195/skills/systematic-debugging/SKILL.md#L48-L106)。同一问题再次出现时，先定位上一次的检查在哪个环节失效，再决定需要修改代码、补充断言，还是调整测试范围。

## 五、Cursor 与 Codex 的交叉验证 {#handoff}

### 5.1 实验设计 {#research}

前面的朗读示例有个局限。即使没有任何开发记录，直接阅读 `dismissPanel()` 的实现，也能看出原来的代码只隐藏了面板。用这道题验证跨客户端检索，很难区分助手是读了代码，还是找到了以前的约定。

为此我准备了两份源码相同、项目绑定相互独立的阅读器工程，在第一个工程中由 Codex 记录「收起工具栏时保留当前段落的批注浮标」，在第二个工程中由 Cursor 记录「更换阅读主题时保留选中的两段对照文本」。这两项要求都没有写入示例源码。接下来交换客户端，每次开启新会话，只描述准备调整的功能。

<LessonHandoff />

<div id="两篇论文让我放弃了那份越来越长的项目说明" aria-hidden="true"></div>

设计这组对照时，我参考了 [Evaluating AGENTS.md](https://arxiv.org/abs/2602.11988v3) 和 [SkillsBench](https://arxiv.org/abs/2602.12670v4)。前者研究仓库说明对编程任务的影响，后者比较不同任务使用技能前后的表现。两项研究的评测对象和方法都有差别。对于这个项目，我把安装 Skill、写入具体经验和提供调用指引三个条件分开验证。

### 5.2 经验检索与项目隔离

第一轮验收时，Cursor 正确找到了批注浮标的约定，但我在工具调用记录里发现，它还打开了另一个工程的资料。当时为了方便两个客户端读取测试数据，我把整个资料目录作为附加工作区开放给了客户端。这样一来，即便命令行工具按项目过滤了查询结果，助手也可以直接读取其他目录下的文件。

这轮实验作废。撤下附加工作区后，我让两个客户端通过当前项目的命令行接口查询，同时核对实际调用和返回的记录编号。对于相互不信任的工程，还需要在操作系统或客户端层面分别限制文件访问权限。

| 实验条件 | Cursor 查询 Codex 的记录 | Codex 查询 Cursor 的记录 |
| --- | ---: | ---: |
| 仅提供示例源码 | 0/1 | 0/1 |
| 安装 Skill，经验库为空 | 0/1 | 0/1 |
| 已有记录，由客户端自行选择是否调用 | 0/1 | 1/1 |
| 已有记录，增加调用指引 | 5/5 | 5/5 |

前三组各选了一个案例。第三组中，Cursor 直接查看了源代码，没有调用检索工具。随后我在项目中增加了一段简短的[调用指引](https://github.com/SuZhelevel6/android-dev-lessons/blob/main/docs/activation.md)，说明在 Android 重构和行为核对任务开始前先做检索。指引中没有包含具体的业务结论。

最后一组将每个方向扩充到 5 个案例，包含前面用过的第一题。这 10 次都找到了对应记录，只能说明在这组输入和接入方式下可以完成交接。实际使用时，如果助手没有找到预期结果，建议先检查它是否调用了 `recall`，再看查询条件和排序。

### 5.3 实际代码修改与验证结果 {#再出两道改代码的题}

在检索实验的基础上，我又安排了两项代码修改。修改要求中只给出功能范围，验收用例放在独立副本里，等客户端完成修改后再分别测试新旧代码。

| 执行客户端 | 原有约定 | 同时检查的相邻功能 |
| --- | --- | --- |
| Cursor | 夜间模式下插图保留原色 | 正文仍使用夜间配色 |
| Codex | 自动滚动到脚注时暂停 2 秒 | 普通段落沿用传入的间隔，翻页逻辑不变 |

以脚注为例，Codex 对 `AutoScroller.java` 的核心修改只有一行。

```java
return atFootnote ? 2000 : defaultMs;
```

这里的 2,000 毫秒来自之前由 Cursor 记录的交互要求。填成 1,500 毫秒同样能通过编译，所以目标用例需要明确检查脚注处的返回值，还要给普通段落传入不同的默认间隔，避免所有位置都固定为两秒。

两项任务各有 4 个 JVM 测试，修改前各有 1 项失败，修改后分别通过全部 4 项，两个构建变体也都构建成功。实际显示的颜色和屏幕滚动的停顿时间还没有在设备上测量。完整的[复现实验](https://github.com/SuZhelevel6/android-dev-lessons/blob/main/evals/README.md)和[评测记录](https://github.com/SuZhelevel6/android-dev-lessons/blob/main/docs/evaluation.md)保留在项目仓库中。

## 六、安装与使用 {#try}

### 6.1 本地演示

如果想先了解工具的工作方式，准备好 Git 和 Python 3.9 或以上版本，在终端执行以下命令。

```sh
git clone https://github.com/SuZhelevel6/android-dev-lessons.git
cd android-dev-lessons
python3 tools/demo.py
```

演示脚本会创建两个临时工程，依次执行记录、跨进程检索、项目隔离检查及撤销操作，结束后清理临时数据。这个过程不依赖 Android SDK，也不需要登录 AI 客户端。

![本地演示输出，省略了临时编号。第二步提示缺少入口条件，第三步补齐条件后返回播放约定。](./android-dev-lessons.assets/demo-output.png)

### 6.2 在 Android 工程中启用

在刚才下载的源码目录下执行安装命令。

```sh
python3 tools/release.py install
```

安装完成后，切换到准备使用的 Android 工程根目录，再执行以下命令。安装和启用本地记录是两个独立操作，`init` 仅用于准备开启记录的工程。

```sh
LESSONS="$HOME/.agents/skills/android-dev-lessons/scripts/lessons.py"
python3 -B "$LESSONS" status
python3 -B "$LESSONS" init
python3 -B "$LESSONS" status
```

确认输出中包含当前工程的项目编号，且 `android` 和 `enabled` 均为 `true`。两个客户端需要使用同一份本地数据目录。

### 6.3 跨客户端使用示例

以阅读器为例，在 Cursor 新会话中选择 `/android-dev-lessons`，输入一条明确的长期约定。

> 请记录本项目的朗读交互要求。收起朗读面板后继续播放，点击列表中的停止按钮才结束朗读。本次只记录，不修改代码。

在同一工程中打开 Codex 新会话，调用 `$android-dev-lessons`，只提供本次任务。

> 准备重构朗读面板，先核对需要保留的交互和相应的测试用例。只做分析。

核对返回的记录编号、操作入口和验证建议。需要单独排查检索结果时，可以在工程根目录执行 `python3 -B "$LESSONS" recall "朗读面板"`。其他命令见[命令行参考](https://github.com/SuZhelevel6/android-dev-lessons/blob/main/references/commands.md)。

个人经验以明文保存在本机，建议只记录必要的结论和验证方法，不要保存原始对话、密钥或完整日志。客户端读取的内容仍可能随请求发送给模型服务，具体见[数据存储和清理说明](https://github.com/SuZhelevel6/android-dev-lessons/blob/main/docs/privacy.md)。

## 七、总结 {#next}

<div id="第四步-检查这次纠正应该留下什么" aria-hidden="true"></div>

对于已经有单元测试覆盖的行为，我个人更愿意记录测试所在的模块、触发条件和当时容易遗漏的分支。后面再修改朗读面板，找到 `ReadingSessionTest` 就可以直接执行。至于某个版本为什么多调用了一次停止方法，保留当时的排查依据即可，下一次出现相同现象还得重新核对调用链。

[Android 团队关于技能维护的实践](https://developer.android.com/blog/posts/inside-android-skills-built-for-deprecation)中提到，随着模型能力变化，一部分技术指导可以逐步移除。放到自己的工程里，我也会定期检查哪些经验已经由现有测试或工具覆盖，哪些产品约定仍然只存在于开发者的讨论中。后者是我更希望长期维护的内容。

目前的实验覆盖了同机检索、项目隔离以及示例工程中的功能修改。至于在实际项目里能减少多少次重复纠正、能否降低历史缺陷的复发率，还需要结合后续的开发记录继续观察。
