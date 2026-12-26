---
title: 用 StateFlow 排查页面返回时的重复加载
description: 把页面收集、上游订阅和数据刷新分开计数，用虚拟时间验证 WhileSubscribed 的停止与重启。
date: 2026-12-25T13:01:57+08:00
tags: [Android, Kotlin, Flow, StateFlow, 离线阅读清单]
---

# 用 StateFlow 排查页面返回时的重复加载

打开收藏页，标题显示「已收藏 3 篇」。点进详情再返回，标题又绘制了一次。第一反应很容易是“接口又请求了一遍”。可是，光看这两次绘制，能断定网络请求也跑了两次吗？

在这个离线阅读清单里，我会分别记录**页面开始收集、数据源开始工作、真正发出请求**的次数。哪个计数多了，决定了该改哪一层。

## 先做一次不用网络的实验

用 `flow { }` 模拟一个一直观察收藏数的数据源。每次开始收集，它都交出同一个数字，然后等待取消。这里刻意不做去重，也没有网络请求。

```kotlin
fun observeCount(): Flow<Int> = flow {
    Log.d("Reading", "启动上游")
    try {
        emit(3)
        awaitCancellation()
    } finally {
        Log.d("Reading", "停止上游")
    }
}
```

把标题和底部角标各接上一次 `observeCount().collect { … }`，就会看到两行「启动上游」。即使先把返回值放进同一个 `val`，两个收集者也会各自执行一次 `flow` 里的代码。这里的冷流像一份操作说明，每次收集都会照着做一遍。

如果把 `emit(3)` 换成 `emit(api.loadBookmarks().size)`，网络请求也会重复。换成数据库观察流，重复的可能只是本地查询。排查时可以在发请求的地方单独记一次数，避免把缓存回放算成请求。

## 让两个控件共享同一个上游

把共享点设在 [ViewModel](./ViewModel.md) 的属性上。这里传入 `observeCount()`，后面可以换成 Room DAO 返回的 `Flow<Int>`。

```kotlin
class ReadingViewModel(counts: Flow<Int>) : ViewModel() {
    val count: StateFlow<Int?> = counts.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(
            stopTimeoutMillis = 5_000
        ),
        initialValue = null
    )
}
```

- `null` 表示还没收到第一次结果。`0` 表示已经查过，确实没有收藏。把两者混用会让空页面在加载时闪一下。
- `stateIn` 在这个 ViewModel 内共享一次上游收集。若把它写在每次调用都重新创建对象的 getter 里，两个控件仍然可能拿到两个共享点。
- `5_000` 是这次实验选择的等待时间，默认值为 0。计时从**最后一个收集者离开**开始。只要角标还在收集，页面离开多久都不会触发这个倒计时。

在 Fragment 的 `onViewCreated` 中调用下面的扩展函数。每个视图实例绑定一次即可。示例基于 Lifecycle 2.8.7，使用 `androidx.lifecycle` 的 `lifecycleScope`、`viewModelScope` 和 `repeatOnLifecycle`。

```kotlin
fun Fragment.bindCount(vm: ReadingViewModel, label: TextView) {
    val owner = viewLifecycleOwner
    owner.lifecycleScope.launch {
        owner.repeatOnLifecycle(Lifecycle.State.STARTED) {
            Log.d("Reading", "页面开始收集")
            vm.count.collect { count ->
                label.text = count?.let { "已收藏 ${it} 篇" } ?: "正在加载"
            }
        }
    }
}
```

如果想直接跑一个只有标题的页面，可以用下面的 Fragment。工厂只在需要创建 ViewModel 时取得数据源，视图重建后依旧从同一份状态读取标题。

```kotlin
class ReadingFragment : Fragment() {
    private val vm by viewModels<ReadingViewModel> {
        viewModelFactory {
            initializer { ReadingViewModel(observeCount()) }
        }
    }

    override fun onCreateView(
        inflater: LayoutInflater, container: ViewGroup?, savedInstanceState: Bundle?
    ): View = TextView(requireContext())

    override fun onViewCreated(view: View, savedInstanceState: Bundle?) {
        bindCount(vm, view as TextView)
    }
}
```

`viewModels` 来自 `androidx.fragment.app`，`viewModelFactory` 和 `initializer` 来自 `androidx.lifecycle.viewmodel`。

上例使用 Fragment 自己的 ViewModel。如果标题与角标分属两个 Fragment，需要让双方使用同一个 ViewModel 所有者，例如共同的父页面或宿主 Activity。

[视图生命周期](./Lifecycle.md) 低于 `STARTED` 时，当前收集协程会被取消。再次进入 `STARTED` 时，代码块会重新执行。只要是同一个 ViewModel，新的收集者就能读到 `StateFlow` 当前的值，哪怕上游从未重启。和 [LiveData.observe](./LiveData.md) 一样，更新界面时要认准视图的生命周期。

## 离开 2 秒和 8 秒有什么区别？

假定数据源持续运行，ViewModel 没有销毁。先让标题单独收集，再试试让另一个角标一直订阅同一个 `StateFlow`。

<SubscriptionTimeline />

在 Robolectric 的 API 34 环境里，让同一个 Fragment 随宿主停止、恢复两次。第一次离开 2 秒，返回时上游累计启动 1 次。第二次离开 8 秒，返回后累计启动 2 次。两次返回，标题都显示「已收藏 3 篇」。

有个容易误读的细节。默认情况下，上游停止后，`stateIn` 仍然保留最后一个值。离开 8 秒后再回来，旧值 3 可能已经显示出来，新一轮查询才刚开始。如果查询结果仍然是 3，`StateFlow` 会按相等性合并更新，标题端甚至看不到第二次数据变化。

如果产品明确要求停止后清空旧结果，可在 `WhileSubscribed` 中另设 `replayExpirationMillis = 0`。它从上游停止时起生效，`stateIn` 随后回到初始值。不要把它和停止前的等待时间混为一谈。[Kotlin 对两个计时参数的说明](https://kotlinlang.org/api/kotlinx.coroutines/kotlinx-coroutines-core/kotlinx.coroutines.flow/-sharing-started/-companion/-while-subscribed.html)给出了完整语义。

## 用虚拟时间验证订阅次数

下面的测试可以放进 `src/test`。使用 JUnit 4 和与项目协程版本一致的 `kotlinx-coroutines-test`。实验用 1.9.0，时间由 `runTest` 推进，不必真的等 8 秒。

```kotlin
@OptIn(ExperimentalCoroutinesApi::class)
@Test
fun onlyRestartAfterTimeout() = runTest {
    var starts = 0
    val count = flow {
        starts++
        emit(3)
        awaitCancellation()
    }.stateIn(backgroundScope, SharingStarted.WhileSubscribed(5_000), 0)

    fun enter() = backgroundScope.launch { count.collect {} }

    val first = enter()
    runCurrent()
    assertEquals(1, starts)

    first.cancel()
    runCurrent()
    advanceTimeBy(2_000)
    val second = enter()
    runCurrent()
    assertEquals(1, starts)

    second.cancel()
    runCurrent()
    advanceTimeBy(8_000)
    assertEquals(3, count.value)  // 上游已停，缓存仍在
    enter()
    runCurrent()
    assertEquals(2, starts)
}
```

只读 `count.value` 并不构成订阅。删掉 `enter()`，`WhileSubscribed` 就没有启动上游的理由。`runCurrent()` 让当前时刻排队的订阅或取消先执行，再推进虚拟时间。[Android 的 Flow 测试指南](https://developer.android.com/kotlin/flow/test)也特别提醒了这个条件。

## 收藏成功的提示也要回放吗？

收藏数是状态，任何新打开的页面都应该能看到它。提示条则要单独决定交付规则。

| 需求 | 可选做法 | 要验证的边界 |
| --- | --- | --- |
| 返回页面仍显示正确数量 | `StateFlow` 持有当前值 | 相同数字不会反复发出 |
| 只有当下可见时才提示 | `MutableSharedFlow<String>(replay = 0)` 分发给活跃收集者 | 无人订阅时发出的提示会丢失 |
| 用户必须确认同步失败 | 把待确认的错误纳入界面状态，确认后清除 | 若还要跨进程重建保留，需另做持久化 |

[SharedFlow 的额外缓冲](https://kotlinlang.org/api/kotlinx.coroutines/kotlinx-coroutines-core/kotlinx.coroutines.flow/-shared-flow/)能帮助慢订阅者，无法替没有订阅者的时段保存所有消息。另一个常见错误是直接在页面恢复时调用 `refresh()`。哪怕数据流已共享，这个显式调用依旧会执行，最后还得回到开头那三个计数。

::: details 自测 · 如果详情页也在收集同一份状态，10 秒后回来会重启吗？
只要切换期间没有连续 5 秒无人订阅，上游就不会因为这次切换重启。若详情页拿到的是另一个 ViewModel，即使它也显示收藏数，原来的共享点仍然可能停止。
:::

想补齐协程基础，可以先读 [Kotlin 协程](../../tech-notes/programming/kotlin/kotlin协程.md) 和 [Android 的 StateFlow 收集示例](https://developer.android.com/kotlin/flow/stateflow-and-sharedflow)。

离线阅读清单 · 第 1 篇　下一篇 [阅读偏好、收藏记录和离线文件分别放哪里](../basics/Android数据存储.md)

<script setup>
import SubscriptionTimeline from './Flow与StateFlow.assets/SubscriptionTimeline.vue'
</script>
