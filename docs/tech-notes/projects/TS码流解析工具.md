---
title: TS 码流解析工具
description: 从一个 188 字节的传输包出发，逐步拆开包头、分段和节目表。
date: 2025-12-14T14:43:16+08:00
tags: [DVB, TS, 项目实战]
---

# TS 码流解析工具

## 项目需求 {#项目需求}

打开一份 TS 文件，怎么才能看到每个频道正在播什么、下一档节目几点开始？这个项目用 C 解析码流，用 Qt 展示结果。先读包头，再拼出节目表，最终组装电子节目单（EPG）。

## 实现顺序

先确认每个包的起点和 PID，再拼接分段、校验完整性。拿到 PAT、PMT 等表以后，就能按业务编号把台名和事件时间连起来。

## 逐字节查看 TS 包 {#lab}

先点包头的第二和第三个字节，看看它们如何共同表示 PID。再换成「适配与载荷」，观察偏移 4 的长度字段。这里多了 1 个长度字节和 3 个适配字段字节，所以载荷从偏移 8 开始。

<script setup>
import PacketLab from '../../.vitepress/theme/labs/systems/PacketLab.vue'
</script>

<PacketLab />

这里按 [ITU-T H.222.0](https://www.itu.int/rec/T-REC-H.222.0/en) 的传输包结构拆分。想看实际读取顺序，也可以对照 [FFmpeg 的 MPEG-TS 解析实现](https://github.com/FFmpeg/FFmpeg/blob/master/libavformat/mpegts.c)。
