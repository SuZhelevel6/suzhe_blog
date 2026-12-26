---
title: 组装电子节目单
description: 关联业务与事件，把表里的字段组合成节目列表。
date: 2025-12-14T14:43:16+08:00
book: /tech-notes/projects/TS码流解析工具
chapter: 13
---

# 组装电子节目单 {#第十三章-epg节目信息表❗}

## 13.1 EPG 表的概念 {#_13-1-epg表的概念}

EPG 是 Electronic Program Guide 的缩写，即电子节目指南。这部分的内容不是 PSI/SI 中存在的实际可以解析的表，而是我们在解析完上述表之后通过 EIT 等表综合得到的整体信息。 **EPG 基本功能** 七天 EPG 信息：一般以 time-event 的形式表示，提供一周的事件信息 当前/后续 event 信息，提供当前播放 event 的名称、简介；同时也提供将要播放的 event 的名称、简介 **EPG 可选功能** event 分类：按节目内容进行分类，如 `movie/sports/new` event 预定：预定时间到了，STB 自动播放到该 event 所在的节目 家长控制：按照 event content 分级，设置分级密码进行播放控制 EPG 主要需要包括以下内容：

- 频道名
- 节目名称
- 持续时间
- 使用语言
- 节目类型
- 节目描述

## 13.2 EIT 表的界面范例 {#_13-2-eit表的界面范例}

Scivo 码流分析仪的范例如下：

我的界面如下：

## 13.3 EIT 表的信息来源 {#_13-3-eit表的信息来源}

首先需要很多张表中得到信息，EPG 主要就是通过 SDT 和 EIT 信息的获取和重组实现的。

![通过业务编号关联频道和节目事件](../TS码流解析工具.assets/image-20240925164500563.png)

1. 从 SDT 表中可以得到有多少个 Service（唯一标识符 `service_id`），其中每一个 Service 中的 descriptor 中的 Service_descriptor 描述子中存着节目名 `event_name`。
2. EIT 表中也有节目 ID`service_id`
3. EIT 表中的 `events` 循环中的 `Start_time` 和 `Duration` 字段中记录着节目开始时间和节目长度。
4. EIT 表中的 `events` 循环中的 `shot_event_descriptor` 描述子里藏着节目名 `event_name` 和描述信息 `text`。`Parental rating descriptor` 描述子里藏着国家代码 `country code` 和年龄分级 `rating`。`Content descriptor` 描述子里藏着内容类别 `content nibble level 1`
