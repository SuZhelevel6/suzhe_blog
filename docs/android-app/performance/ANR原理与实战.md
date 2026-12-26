---
title: 点击收藏后界面无响应，怎样从 ANR 找到持锁线程？
description: 从输入分发超时出发，对照线程栈、持锁关系和 Perfetto 时间线，复现并修复后台读盘拖住主线程的问题。
date: 2026-12-25T13:01:57+08:00
tags: [Android, ANR, 性能优化, Perfetto, 离线阅读清单]
---

# 点击收藏后界面无响应，怎样从 ANR 找到持锁线程？

阅读器启动时，后台线程从磁盘恢复收藏索引。读者恰好在这时点了星标，整个界面不动了。检查点击事件，只有一次集合查询，读盘也确实放到了后台。问题还能出在哪里？

先画出这条等待关系。

**主线程要读收藏状态 → 等待索引锁 → 后台线程持有这把锁 → 后台线程正在等磁盘。**

这是一份为排查练习构造的案例。下面的线程名、栈和相对时间均为示意，最后用一个不依赖设备速度的实验验证这条关系。

## 点击后要等多久？ {#lab}

<script setup>
import AnrTimeline from '../../.vitepress/theme/reader/AnrTimeline.vue'
</script>

<AnrTimeline />

## 先确认超时的是谁

ANR 是系统判断应用未能及时响应的结果。掉了几帧、一次长耗时和系统最终记录 ANR 是三件不同的事。先看报告的原因字段，再选要追的线程。

| 报告线索 | 先查哪里 |
| --- | --- |
| `Input dispatching timed out` | 前台窗口是否就绪，主线程能否及时处理输入 |
| 广播接收超时 | `onReceive` 所在线程、异步任务有没有完成 |
| 执行服务超时 | 启动服务前主线程在做什么，生命周期回调何时返回 |

在本例中，窗口已经显示，前台应用在处理输入时失去响应。AOSP 和 Pixel 的输入分发默认超时为 5 秒，厂商和场景可能不同。这个数字不适用于所有 ANR，更不能当作主线程允许执行 5 秒阻塞代码的预算。分类依据见 [Android ANR 诊断指南](https://developer.android.com/topic/performance/anrs/diagnose-and-fix-anrs)。

## 从等待者找到持有者

在同一次线程转储中，先找 `main`，再沿着锁对象标识和持有者线程编号往下追。为了突出关系，这里只留下四行关键信息。

```text
"main" tid=1 Blocked
  at BookmarkIndex.contains  — waiting to lock <A> held by thread 12
"restore" tid=12 Native
  at readFile ← BookmarkIndex.refresh  — locked <A>
```

两条栈用同一个 `<A>` 连了起来。`contains` 还没拿到锁，集合查找甚至没有开始。此时去把集合换成更快的实现，几乎不会改变等待时间。

这里还有三个容易混淆的信号。

- **Blocked** 提示线程在等 Java 监视器。看到它后要找锁归谁，而非只看栈顶方法。
- **Runnable** 需要结合调度轨迹看。线程可能在跑，也可能已经就绪却迟迟没分到 CPU。
- **nativePollOnce** 常出现在 [Looper 等待下一条消息](../../android-system/framework/线程通信机制Handler.md) 时。抓栈可能晚于故障现场。广播还可能交给了其他线程处理，不能据此断言整个应用当时空闲。

一次栈快照能说明采样瞬间的关系，不能告诉你这把锁究竟占用了多久。接下来需要时间线。

## 为什么移到后台还会卡住？

把代码缩成一个索引类。`refresh` 在线程池里执行，`contains` 由点击事件调用。注意 `loadIds()` 和 `synchronized` 的位置。

```kotlin
class BlockingIndex {
    private val gate = Any()
    private var ids: Set<Long> = emptySet()

    fun refresh(loadIds: () -> Set<Long>) {
        synchronized(gate) {
            ids = loadIds().toSet()
        }
    }

    fun contains(id: Long): Boolean = synchronized(gate) {
        id in ids
    }
}
```

假设后台先拿到锁，主线程 100 毫秒后进入 `contains`。后台哪怕一直没占 CPU，锁也不会自动释放。等待读盘的时间就这样传到了点击路径。

| 示例时间 | 后台恢复线程 | 主线程 |
| --- | --- | --- |
| 0 ms | 拿锁，开始读盘 | 正常处理界面 |
| 100 ms | 等待读取结果，仍持锁 | 进入点击回调，尝试拿锁 |
| 1,200 ms | 收到结果，更新索引并释放锁 | 获得锁，执行查询 |
| 1,201 ms | 空闲 | 点击回调结束 |

这段示意中，主线程大约等了 1.1 秒。它足以解释一次明显卡顿，单凭这段时间还不足以证明发生了输入超时。面对真实报告，必须把等待区间与系统记录的超时窗口对齐。

## 用 Perfetto 核对时间

在调试包里给同步代码加两个短标记。`reading.contains` 包住整个查询，包含拿锁前的等待。`reading.load` 放在后台线程的临界区里，只包住实际读取。下面的辅助函数用于同一线程内的同步调用。

```kotlin
inline fun <T> traced(name: String, block: () -> T): T {
    Trace.beginSection(name)
    return try {
        block()
    } finally {
        Trace.endSection()
    }
}
```

例如，主线程可以写 `traced("reading.contains") { index.contains(42L) }`。后台写 `index.refresh { traced("reading.load") { readIds() } }`。用的是 `android.os.Trace`，开始和结束要在同一线程配对，不能把普通区段直接跨过会切线程的挂起点。标记名用固定词，避免夹带文章标题或用户数据。

1. 在测试设备上开启[系统跟踪](https://developer.android.com/topic/performance/tracing/on-device)，确认采集了调度信息和目标应用的跟踪事件。先开始记录，再触发恢复和点击。
2. 在 Perfetto 里定位 `reading.contains`，框出该区间。看主线程是长时间运行、等待调度，还是大部分时间处于睡眠或阻塞状态。
3. 移到后台线程，看 `reading.load` 是否与等待重叠，它结束后主线程是否随即恢复。再用同一次复现的锁信息确认双方依赖的是同一把锁。
4. 如果主线程在这段时间持续运行，先查它自己的计算与布局。如果后台读取早已结束，就继续找别的持锁者或同步调用。时间上重叠本身不能证明因果。

更多采集入口见[系统调试指南](../../android-system/embedded-guide/05-advanced/01-DEBUGGING_OPTIMIZATION_GUIDE.md)和 [Trace API](https://developer.android.com/reference/android/os/Trace)。

## 修复时让点击不再等待磁盘

如果收藏列表已经由 [Room 的观察查询](../components/Room.md) 驱动，最简单的修复是从当前界面状态读取星标，取消额外的同步索引。下面讨论确实需要保留索引的情形，例如多个页面都要快速判断某篇文章是否已收藏。

```kotlin
class BookmarkIndex {
    private val reload = Mutex()
    private val snapshot = MutableStateFlow<Set<Long>?>(null)
    val ids = snapshot.asStateFlow()

    suspend fun refresh(loadIds: () -> Set<Long>) {
        reload.withLock {
            val next = withContext(Dispatchers.IO) {
                loadIds().toSet()
            }
            snapshot.value = next
        }
    }

    fun contains(id: Long): Boolean? = snapshot.value?.contains(id)
}
```

这里只允许 `refresh` 更新整份索引。`Mutex` 负责让多次刷新按顺序执行，读取方只看最近一次完成的快照，不再申请这把锁。把原来的监视器换成 `Mutex` 却仍然让点击等同一个慢任务，读者依然会觉得按钮没响应。

首次加载时，`null` 表示还不知道。界面可以显示加载状态，等首份快照到达再允许切换。后续刷新期间可以继续展示旧值。实际写入应以数据库为准，避免根据过期快照反复取反。刷新失败时需要保留错误和重试入口，不能把读取失败解释成「没有收藏」。

## 回归测试不靠慢手机

用两个 `CountDownLatch` 代替磁盘。一道门通知测试“已经开始读取”，另一道门控制何时返回结果。把等待放在测试工作线程上，并设超时保护，不用真的把界面卡到弹窗。

| 实验步骤 | 原实现 | 新实现 |
| --- | --- | --- |
| 先载入仅含 42 的初始集合 | 查询 42 为真 | 查询 42 为真 |
| 开始第二次读取，停在第二道门 | 仍在锁内 | 旧快照可读 |
| 在放行前另起线程查询 42 | 读线程等待锁 | 读线程返回真 |
| 放行，第二次读取交回仅含 57 的集合 | 等待结束 | 查询 42 为假，57 为真 |

可以把关键断言写成一个本地 JUnit 4 测试。查询放在独立线程里，测试线程使用有超时的 `get`。这样即使有人改回了读写共用一把锁，测试也能失败退出。

```kotlin
@Test
fun readWhileRefreshing() = runBlocking {
    val index = BookmarkIndex()
    index.refresh { setOf(42L) }
    val started = CountDownLatch(1)
    val release = CountDownLatch(1)
    val update = launch(Dispatchers.Default) {
        index.refresh {
            started.countDown()
            check(release.await(5, TimeUnit.SECONDS))
            setOf(57L)
        }
    }

    try {
        assertTrue(started.await(2, TimeUnit.SECONDS))
        val result = FutureTask { index.contains(42L) }
        Thread(result).start()
        assertEquals(true, result.get(2, TimeUnit.SECONDS))
    } finally {
        release.countDown()
    }

    update.join()
    assertEquals(false, index.contains(42L))
    assertEquals(true, index.contains(57L))
}
```

这组实验验证的是**刷新期间能否读取旧快照**。它不依赖手机磁盘速度，也不会伪造一份系统 ANR 报告。上线前还要在同样的交互下复查跟踪，确认点击区间不再跟着后台 I/O 一起拉长。

::: details 自测 · 如果点击必须拿到最新结果，还能用旧快照吗？
先把界面切到等待确认状态，让刷新任务异步完成，再用最新结果决定下一步。要求数据新鲜不等于要求 UI 线程同步等待。测试也应改为检查进度、取消和失败后的恢复。
:::

离线阅读清单 · 第 5 篇　[上一篇讲 Room 迁移](../components/Room.md) · [从页面订阅重新读起](../components/Flow与StateFlow.md)
