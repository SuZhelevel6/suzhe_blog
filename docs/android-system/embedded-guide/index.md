---
sidebar: false
description: 在 Android 14 和 Amlogic S905X5M 平台上，按任务查找命令、驱动与系统配置。
title: 嵌入式 Android 开发指南
date: 2025-12-14
tags:
 - Android
 - 嵌入式
 - Amlogic
---

# 嵌入式 Android 开发指南 {#嵌入式-android-系统开发文档中心}

这组笔记以 Amlogic S905X5M（S7D）和 Android 14 为例。第一次接触系统开发，可以先读[分阶段的学习路线](EMBEDDED_ANDROID_LEARNING_GUIDE.md#_3-学习路线总览)。手头已有设备，直接按任务找资料。

## 按任务查找

<span id="快速入口"></span>

| 当前任务 | 阅读文档 |
|-----------|----------|
| 快速查命令 | [调试命令速查](00-quick-reference/01-COMMAND_CHEATSHEET.md) |
| 查找文件路径 | [常用路径速查](00-quick-reference/02-PATH_REFERENCE.md) |
| 解决常见问题 | [常见问题 FAQ](00-quick-reference/03-TROUBLESHOOTING_FAQ.md) |
| 了解整体架构 | [入门总览](EMBEDDED_ANDROID_LEARNING_GUIDE.md) |
| 编译系统或添加模块 | [编译系统指南](03-android-system/01-ANDROID_BUILD_SYSTEM_GUIDE.md) |
| 修改 U-Boot 启动参数 | [Bootloader 指南](01-bootloader/BOOTLOADER_UBOOT_GUIDE.md) |
| 写内核驱动 | [内核驱动指南](02-kernel/01-LINUX_KERNEL_DRIVER_GUIDE.md) |
| 修改设备树 | [设备树指南](02-kernel/02-DEVICE_TREE_GUIDE.md) |
| 添加开机服务 | [Init 系统指南](03-android-system/02-ANDROID_INIT_SYSTEM_GUIDE.md) |
| 开发 HAL | [HAL 开发指南](03-android-system/03-HAL_DEVELOPMENT_GUIDE.md) |
| 定制 Framework | [Framework 指南](03-android-system/04-ANDROID_FRAMEWORK_GUIDE.md) |
| 配置 ADB | [ADB 定制指南](03-android-system/05-ADB_CUSTOMIZATION.md) |
| OTA 升级调试 | [OTA 升级指南](03-android-system/06-OTA_UPGRADE_GUIDE.md) |
| 梳理权限与 SELinux | [权限与安全](03-android-system/07-PERMISSION_AND_SECURITY.md) |
| 配置预装应用和签名 | [编译实践指南](03-android-system/08-BUILD_PRACTICAL_GUIDE.md) |
| 理解启动流程 | [Android 启动流程](03-android-system/ANDROID_BOOT_PROCESS.md) |
| 启动性能优化 | [预加载类优化](03-android-system/PRELOAD_CLASS_OPTIMIZATION.md) |
| 调试显示问题 | [显示子系统](04-subsystems/01-DISPLAY_SUBSYSTEM_GUIDE.md) |
| 调试音频问题 | [音频子系统](04-subsystems/02-AUDIO_SUBSYSTEM_GUIDE.md) |
| 配置 Wi-Fi 或蓝牙 | [无线子系统](04-subsystems/03-WIRELESS_SUBSYSTEM_GUIDE.md) |
| 适配遥控器按键 | [输入设备指南](04-subsystems/04-INPUT_DEVICES_GUIDE.md) |
| 排查性能与温控问题 | [调试与优化](05-advanced/01-DEBUGGING_OPTIMIZATION_GUIDE.md) |
| 编写 SEPolicy | [SEPolicy 实践](05-advanced/03-SEPOLICY_PRACTICE.md) |
| 定制 Settings | [Settings 定制](06-applications/01-SETTINGS_CUSTOMIZATION.md) |
| 配置以太网 | [以太网配置](06-applications/02-ETHERNET_CONFIG.md) |
| DVB 应用开发 | [DVB 开发指南](06-applications/DVB_APP_DEVELOPMENT_GUIDE.md) |
| 查找电视应用文件 | [DVB 文件索引](06-applications/DVB_APP_KEY_FILES.md) |
| 做一项实战练习 | [嵌入式 Android 实战练习](05-advanced/02-PRACTICAL_PROJECTS_GUIDE.md) |

## 学习路线图

**从上电到桌面**　[引导程序](01-bootloader/BOOTLOADER_UBOOT_GUIDE.md) → [Linux 内核](02-kernel/01-LINUX_KERNEL_DRIVER_GUIDE.md) → [init 与属性服务](03-android-system/02-ANDROID_INIT_SYSTEM_GUIDE.md) → [对照开机日志](03-android-system/ANDROID_BOOT_PROCESS.md)

**从硬件到应用**　[设备树](02-kernel/02-DEVICE_TREE_GUIDE.md) → [驱动](02-kernel/01-LINUX_KERNEL_DRIVER_GUIDE.md) → [HAL](03-android-system/03-HAL_DEVELOPMENT_GUIDE.md) → [Framework](03-android-system/04-ANDROID_FRAMEWORK_GUIDE.md) → [设置页面](06-applications/01-SETTINGS_CUSTOMIZATION.md)

**从源码到升级包**　[读懂构建入口](03-android-system/01-ANDROID_BUILD_SYSTEM_GUIDE.md) → [预装应用](03-android-system/08-BUILD_PRACTICAL_GUIDE.md) → [检查 OTA 升级](03-android-system/06-OTA_UPGRADE_GUIDE.md)

## 文档清单

### 🚀 速查手册
| 文档 | 说明 |
|------|------|
| [Android 调试命令速查表](00-quick-reference/01-COMMAND_CHEATSHEET.md) | ADB/Shell/调试命令速查 |
| [常用路径速查手册](00-quick-reference/02-PATH_REFERENCE.md) | 常用文件路径速查 |
| [常见问题 FAQ](00-quick-reference/03-TROUBLESHOOTING_FAQ.md) | 常见问题与解决方案 |

### 📖 入门篇
| 文档 | 说明 |
|------|------|
| [嵌入式 Android 系统开发入门](EMBEDDED_ANDROID_LEARNING_GUIDE.md) | 零基础入门指南，学习路线总览 |

### ⚙️ Bootloader 篇
| 文档 | 说明 |
|------|------|
| [Bootloader 与 U-Boot 开发指南](01-bootloader/BOOTLOADER_UBOOT_GUIDE.md) | U-Boot 架构、代码结构、关键修改点 |

### 🐧 内核篇
| 文档 | 说明 |
|------|------|
| [Linux 内核驱动开发指南](02-kernel/01-LINUX_KERNEL_DRIVER_GUIDE.md) | 内核模块、字符设备、平台驱动开发 |
| [设备树（Device Tree）指南](02-kernel/02-DEVICE_TREE_GUIDE.md) | 设备树语法、常见修改、调试方法 |

### 🤖 Android 系统篇
| 文档 | 说明 |
|------|------|
| [Android 编译系统详解](03-android-system/01-ANDROID_BUILD_SYSTEM_GUIDE.md) | Soong/Blueprint、编译流程、模块添加 |
| [Android Init 系统与属性服务](03-android-system/02-ANDROID_INIT_SYSTEM_GUIDE.md) | init.rc 语法、属性系统、服务管理 |
| [HAL 硬件抽象层开发指南](03-android-system/03-HAL_DEVELOPMENT_GUIDE.md) | HIDL/AIDL、HAL 架构、开发实践 |
| [Android Framework 定制指南](03-android-system/04-ANDROID_FRAMEWORK_GUIDE.md) | 系统服务、Binder、Framework 定制 |
| [ADB 定制指南](03-android-system/05-ADB_CUSTOMIZATION.md) | ADB 开关、预安装密钥、串口调试 |
| [OTA 升级指南](03-android-system/06-OTA_UPGRADE_GUIDE.md) | A/B 升级、OTA 包制作、问题排查 |
| [权限与安全指南](03-android-system/07-PERMISSION_AND_SECURITY.md) | SELinux、权限授予、ROOT 配置 |
| [Android 构建实战指南](03-android-system/08-BUILD_PRACTICAL_GUIDE.md) | 预装应用、签名、编译实践 |
| [对照日志看 Android 14 如何启动](03-android-system/ANDROID_BOOT_PROCESS.md) | Android 完整启动流程分析 |
| [Zygote 预加载类的分段优化](03-android-system/PRELOAD_CLASS_OPTIMIZATION.md) | Zygote 预加载类优化 |

### 📺 子系统篇
| 文档 | 说明 |
|------|------|
| [显示子系统开发指南](04-subsystems/01-DISPLAY_SUBSYSTEM_GUIDE.md) | HDMI/VPU/OSD/SurfaceFlinger/开机画面 |
| [音频子系统详解](04-subsystems/02-AUDIO_SUBSYSTEM_GUIDE.md) | ALSA/AudioFlinger/Audio HAL/Dolby |
| [无线子系统指南](04-subsystems/03-WIRELESS_SUBSYSTEM_GUIDE.md) | WiFi/蓝牙配置与调试 |
| [输入设备指南](04-subsystems/04-INPUT_DEVICES_GUIDE.md) | 遥控器/键盘/触摸屏/按键映射 |

### 🔧 进阶篇
| 文档 | 说明 |
|------|------|
| [调试与性能优化指南](05-advanced/01-DEBUGGING_OPTIMIZATION_GUIDE.md) | 调试工具、性能分析、Thermal/DVFS |
| [嵌入式 Android 实战练习](05-advanced/02-PRACTICAL_PROJECTS_GUIDE.md) | 八项可验收的练习 |
| [SEPolicy 实践指南](05-advanced/03-SEPOLICY_PRACTICE.md) | SELinux 策略编写与调试 |

### 📱 应用开发篇
| 文档 | 说明 |
|------|------|
| [Settings 应用定制指南](06-applications/01-SETTINGS_CUSTOMIZATION.md) | Settings/TvSettings 定制与遥控器适配 |
| [以太网配置指南](06-applications/02-ETHERNET_CONFIG.md) | 以太网 IP 配置服务 |
| [DVB 应用开发指南](06-applications/DVB_APP_DEVELOPMENT_GUIDE.md) | DVB 应用开发指南 |
| [DVB 应用关键文件清单](06-applications/DVB_APP_KEY_FILES.md) | DVB 关键文件说明 |

## 文档目录结构

::: details 展开源码目录

```
docs/
├── index.md                          # 本文件 - 文档索引
├── EMBEDDED_ANDROID_LEARNING_GUIDE.md # 入门总览（学习路线图）
│
├── 00-quick-reference/                # 速查手册 (快速查阅)
│   ├── 01-COMMAND_CHEATSHEET.md       # 调试命令速查
│   ├── 02-PATH_REFERENCE.md           # 常用路径速查
│   └── 03-TROUBLESHOOTING_FAQ.md      # 常见问题 FAQ
│
├── 01-bootloader/                     # Bootloader 篇
│   └── BOOTLOADER_UBOOT_GUIDE.md      # U-Boot 开发指南
│
├── 02-kernel/                         # 内核篇
│   ├── 01-LINUX_KERNEL_DRIVER_GUIDE.md    # Linux 内核驱动开发
│   └── 02-DEVICE_TREE_GUIDE.md            # 设备树详解
│
├── 03-android-system/                 # Android 系统篇
│   ├── 01-ANDROID_BUILD_SYSTEM_GUIDE.md   # Android 编译系统
│   ├── 02-ANDROID_INIT_SYSTEM_GUIDE.md    # Init 系统与属性服务
│   ├── 03-HAL_DEVELOPMENT_GUIDE.md        # HAL 硬件抽象层
│   ├── 04-ANDROID_FRAMEWORK_GUIDE.md      # Framework 定制
│   ├── 05-ADB_CUSTOMIZATION.md            # ADB 定制指南
│   ├── 06-OTA_UPGRADE_GUIDE.md            # OTA 升级指南
│   ├── 07-PERMISSION_AND_SECURITY.md      # 权限与安全
│   ├── 08-BUILD_PRACTICAL_GUIDE.md        # 编译实践指南
│   ├── ANDROID_BOOT_PROCESS.md            # Android 启动流程
│   └── PRELOAD_CLASS_OPTIMIZATION.md      # 预加载类优化
│
├── 04-subsystems/                     # 子系统篇
│   ├── 01-DISPLAY_SUBSYSTEM_GUIDE.md      # 显示子系统
│   ├── 02-AUDIO_SUBSYSTEM_GUIDE.md        # 音频子系统
│   ├── 03-WIRELESS_SUBSYSTEM_GUIDE.md     # 无线子系统
│   └── 04-INPUT_DEVICES_GUIDE.md          # 输入设备指南
│
├── 05-advanced/                       # 进阶篇
│   ├── 01-DEBUGGING_OPTIMIZATION_GUIDE.md # 调试与性能优化
│   ├── 02-PRACTICAL_PROJECTS_GUIDE.md     # 实战练习
│   └── 03-SEPOLICY_PRACTICE.md            # SEPolicy 实践指南
│
└── 06-applications/                   # 应用开发篇
    ├── 01-SETTINGS_CUSTOMIZATION.md       # Settings 定制
    ├── 02-ETHERNET_CONFIG.md              # 以太网配置
    ├── DVB_APP_DEVELOPMENT_GUIDE.md       # DVB 应用开发
    └── DVB_APP_KEY_FILES.md               # DVB 关键文件
```
:::

## 文档编写进度

### 进度统计

本指南收录 28 篇文档。其中入门与速查 4 篇，引导程序与内核 3 篇，Android 系统 10 篇，硬件子系统 4 篇，调试与实践 3 篇，应用开发 4 篇。

## 知识来源说明

整理自 [Amlogic S905X 系列方案笔记](../customization/Amlogics905x方案合集.md)、平台文档、代码变更记录与调试笔记。移植到其他板卡时，请先核对芯片型号、内核版本和产品配置。
