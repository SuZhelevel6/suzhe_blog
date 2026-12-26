---
title: Binder 如何完成跨进程通信
description: 跟随一次同步调用，观察请求和回复的内存映射、拷贝方向与线程状态。
date: 2026-12-26T11:19:19+08:00
tags: [Binder, IPC, 进程]
---

# Binder 如何完成跨进程通信 {#进程通信机制-——-binder}

进程 A 向另一个进程查询播放进度，请求只带一个编号。既然 A 不能直接读取 B 的内存，B 怎么拿到这个编号？经常听到的「一次拷贝」又是怎么算的？

## 基本概念

### 组成

客户端先拿到远端服务的代理。代理把方法编号和参数写入 `Parcel`，驱动再把事务送到服务端的 Binder 线程。服务的注册与发现通常会涉及 `ServiceManager`，实际请求无需每次绕回服务管理器。

## 跟一次请求走个来回 {#lab}

先看同步调用。试着把请求从 64 字节调到 256 字节，再切到单向调用。注意请求和回复分别由谁发出，以及每次拷贝的方向。

<script setup>
import BinderLab from '../../.vitepress/theme/labs/systems/BinderLab.vue'
</script>

<BinderLab />

### 内存映射（mmap）

接收进程通过 `mmap()` 建立 Binder 接收区域。驱动为事务分配缓冲区，把发送方的载荷拷贝到接收方能读取的内存页。

这里容易误解。A 和 B 各有自己的地址空间。发送方不能通过这条映射直接改写接收方的内存。数据传递由驱动完成。

### 一次拷贝

「一次」指的是一个方向上普通载荷从发送进程到接收缓冲区的拷贝。参数的序列化、对象转换以及服务端处理还有额外成本。同步调用如果要返回数据，回复会再走一次反方向的路径。

实际调用顺序可以对照 [AOSP 的 Binder 事务说明](https://source.android.com/docs/core/architecture/ipc/binder-overview)。

### 两次拷贝的通信方式

#### 数据流向

以经过内核中转缓冲区的普通读写为例，数据先从发送进程进入内核，再从内核拷贝到接收进程。具体传输方式还会受接口和实现影响。

#### 图解

![经过中转缓冲区时，数据先进入内核，再拷贝到接收方](进程通信机制Binder.assets/QQ_1735003039054.png)

### 一次拷贝的通信方式

#### 数据流向

驱动把载荷写入接收进程已经映射的缓冲区。接收方可以从映射区读取结果，省去从中转缓冲区再次复制整段载荷的步骤。

#### 图解

![Binder 将数据拷贝到接收进程映射的缓冲区](进程通信机制Binder.assets/QQ_1735003980617.png)

## Binder 驱动

Binder 驱动提供设备文件接口，例如 `/dev/binder`。这个节点用于进程通信，不对应一块物理外设。阅读代码时，可以先跟踪打开设备、建立映射和提交事务这三个动作。

- [Binder 驱动源码分析（上）](https://juejin.cn/post/7062654742329032740)
- [Binder 驱动源码分析（下）](https://juejin.cn/post/7069675794028560391)

### 提供的接口

下面是 `common/drivers/android/binder.c` 中的一组文件操作。

~~~c
const struct file_operations binder_fops = {
        .owner = THIS_MODULE,
        .poll = binder_poll,
        .unlocked_ioctl = binder_ioctl,
        .compat_ioctl = binder_ioctl,
        .mmap = binder_mmap,
        .open = binder_open,
        .flush = binder_flush,
        .release = binder_release,
};
~~~

读这段代码时，先看 `binder_open`、`binder_mmap` 和 `binder_ioctl`。它们分别对应前面提到的三个动作。
