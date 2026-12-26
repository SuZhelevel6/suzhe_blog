---
title: Kotlin 协程
description: 对照线程和协程，在时间线上观察调度、挂起、恢复与取消。
date: 2025-12-14T14:43:16+08:00
tags: [Kotlin, 协程, 异步任务]
---

# Kotlin 协程 {#kotlin协程}

同一条线程上有两个任务。A 需要等网络返回，B 正准备更新界面。A 等待的这段时间，B 能运行吗？

## 协程的概念

协程可以在某处暂停，等条件满足后再继续执行。挂起时释放了正在使用的线程，这条线程就可以处理其他任务。一个协程也可能从头到尾都在同一条线程上执行。

## 等待、恢复与取消 {#lab}

在实验中，A 和 B 共用一条线程。把 `delay` 换成 `Thread.sleep`，看 B 第一次运行的时间。再切回挂起模式，试试等待时取消 A。

<script setup>
import CoroutineLab from '../../../.vitepress/theme/labs/systems/CoroutineLab.vue'
</script>

<CoroutineLab />

`delay()` 是可取消的挂起函数。等待结束后，协程需要等调度器安排才会继续执行。取消请求到达的时刻与清理工作执行完毕的时刻可能不同。详见 [Kotlin 的 delay 说明](https://kotlinlang.org/api/kotlinx.coroutines/kotlinx-coroutines-core/kotlinx.coroutines/delay.html)。

## 创建协程的三种方式

1. 用 `runBlocking` 连接阻塞代码和挂起代码。

```kotlin
runBlocking {
    ...
}
```

2. 用 `GlobalScope` 启动独立任务。

```kotlin
GlobalScope.launch {
    ...
}
```

3. 给任务选择有明确生命周期的 `CoroutineScope`。

```kotlin
val coroutineScope = CoroutineScope(context)
coroutineScope.launch {
    ...
}
```

第一种会阻塞调用线程，避免在 Android 主线程上使用。第二种返回的 `Job` 可以取消，但任务不会自动跟随页面销毁。业务代码一般使用第三种，把作用域交给合适的组件管理。

下面让子任务每隔半秒输出一次。运行 1.3 秒后请求取消，再等待子任务结束。

```kotlin
fun main() = runBlocking {
    val job = launch {
        repeat(1000) { i ->
            println("job: test $i ...")
            delay(500L)
        }
    }
    delay(1300L) // 延迟一段时间
    println("main: ready to cancel!")
    job.cancel() // 取消该作业
    job.join() // 等待作业执行结束
    println("main: Now cancel.")
}
```

如果任务有明确截止时间，可以用 `withTimeout` 限制等待时间。对于长时间的纯计算，还要主动检查取消状态。

### 常见的使用

页面范围内的工作可以放进 `lifecycleScope`。希望状态跨配置变更保留，可以把加载任务放进 `viewModelScope`。如果只希望页面可见时收集数据，可以继续读 [StateFlow 的订阅实验](../../../android-app/components/Flow与StateFlow.md)。

### 挂起函数

`suspend` 标示函数可以挂起。它不会自动把阻塞操作调度到后台。封装阻塞式文件读取时，由实现方选择合适的调度器，例如在 `withContext(Dispatchers.IO)` 中执行。

### 协程的挂起

`launch` 启动一个子协程并返回 `Job`。调用方需要等待它结束时，可以调用 `join()`。如果想等一段逻辑执行完成并取得结果，直接调用挂起函数或使用 `withContext` 即可。

### 避免内存泄漏 {#内存泄露}

假设网络请求捕获了页面的视图，而用户已经返回。任务继续持有视图时，旧页面可能无法及时释放。把依赖视图的工作放在视图的生命周期内，并确认底层操作能响应取消。

### 结构化并发

父作用域管理子任务的生命周期。页面退出时取消整组任务，通常比逐个保存请求句柄更可靠。

### 调优

如果两个请求彼此独立，最后一步才需要合并它们的结果，可以让两者并发等待。用 `async` 拿到两个 `Deferred`，再分别调用 `await()`。实际能节省多少时间，还要看调度器和下游资源的限制。

![在生命周期作用域内并发发起两个请求并等待结果](kotlin协程.assets/17272463792511.png)

延伸学习可看[这门 Kotlin 协程课](https://www.bilibili.com/video/BV1uo4y1y7ZF/)。
