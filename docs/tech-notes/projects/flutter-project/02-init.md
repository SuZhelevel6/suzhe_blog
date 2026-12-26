---
title: 初始化 Flutter 项目
description: 从工程创建、依赖管理到环境配置。
date: 2025-12-14T14:43:16+08:00
book: /tech-notes/projects/Flutter项目搭建指南
chapter: 2
---

# 初始化 Flutter 项目 {#第二章-项目初始化}

> **对应提交**:
> - `a264210` chore：初始化 Flutter 项目
> - `4cf7411` chore：配置 pubspec.yaml 基础推荐配置
> - `aaa072f` chore：配置全平台 Icon
> - `64bb547` chore：更新所有依赖到最新版本

## 2.1 创建 Flutter 项目

### 2.1.1 使用 Flutter CLI 创建项目

```bash
# 创建项目
flutter create flutter_run --platforms=android,ios,macos,web

# 进入项目目录
cd flutter_run

# 检查 Flutter 环境
flutter doctor

# 运行项目（验证）
flutter run
```

**生成的目录结构**:
```
flutter_run/
├── android/          # Android 平台代码
├── ios/              # iOS 平台代码
├── macos/            # macOS 平台代码
├── web/              # Web 平台代码
├── lib/              # Dart 代码主目录
│   └── main.dart     # 应用入口
├── test/             # 测试代码
├── pubspec.yaml      # 项目配置文件
└── README.md         # 项目说明
```

---

## 2.2 配置 pubspec.yaml

`pubspec.yaml` 是 Flutter 项目的配置文件，定义项目信息、依赖、资源等。

### 2.2.1 基础配置

```yaml
name: flutter_run
description: "A new Flutter project."
publish_to: 'none'  # 不发布到 pub.dev
version: 1.0.0+1    # 版本号+构建号

environment:
  sdk: ^3.9.0       # Dart SDK 版本约束
```

**版本号说明**:
- `1.0.0`: 语义化版本号（主版本.次版本.修订号）
- `+1`: 构建号（每次发布递增）

---

### 2.2.2 依赖管理策略

本项目采用**分类注释**方式组织依赖，提高可维护性：

```yaml
# ==================== 核心依赖 ====================
dependencies:
  flutter:
    sdk: flutter
  flutter_localizations:  # 国际化支持
    sdk: flutter
  intl: any               # 国际化工具

  # ==================== UI 组件 ====================
  cupertino_icons: ^1.0.8          # iOS 风格图标
  window_manager: ^0.5.1           # 桌面窗口管理
  url_launcher: ^6.3.1             # URL 启动器

  # ==================== 网络请求 ====================
  dio: ^5.9.0                      # HTTP 客户端
  pretty_dio_logger: ^1.4.0        # Dio 日志（开发环境）
  json_annotation: ^4.9.0          # JSON 注解

  # ==================== 状态管理 ====================
  flutter_bloc: ^8.1.6             # BLoC 状态管理
  equatable: ^2.0.5                # 相等性比较（用于 State）

  # ==================== 路由管理 ====================
  go_router: ^17.0.0               # 声明式路由

  # ==================== 应用启动 ====================
  fx_boot_starter: ^0.1.1          # 启动框架

  # ==================== 本地存储 ====================
  shared_preferences: ^2.3.3       # 键值对存储

  # ==================== 日志管理 ====================
  talker: ^4.6.2                   # 日志核心
  talker_flutter: ^4.6.2           # Flutter 集成
  talker_dio_logger: ^4.5.0        # Dio 日志拦截
  talker_bloc_logger: ^4.4.1       # BLoC 日志拦截

# ==================== 开发依赖 ====================
dev_dependencies:
  flutter_test:
    sdk: flutter

  flutter_lints: ^6.0.0            # Lint 规则
  flutter_launcher_icons: ^0.14.4  # 图标生成工具
  flutter_native_splash: ^2.3.7    # 启动屏生成工具
  build_runner: ^2.4.9             # 代码生成器
  json_serializable: ^6.9.0        # JSON 序列化代码生成
```

**依赖选择原则**:
1. **核心依赖**：必须依赖（Flutter SDK、国际化）
2. **功能依赖**：按需选择（网络、状态管理、路由）
3. **开发依赖**：仅开发阶段使用（测试、代码生成、工具）

---

### 2.2.3 Flutter 配置

```yaml
flutter:
  uses-material-design: true  # 启用 Material Design
  generate: true              # 启用国际化代码生成

  assets:
    - assets/images/          # 图片资源目录
```

**资源管理**:
- `assets/images/`: 存放应用图片资源
- `generate: true`: 自动生成国际化代码（需配合 `l10n.yaml`）

---

## 2.3 配置全平台 Icon

使用 `flutter_launcher_icons` 插件自动生成全平台应用图标。

### 2.3.1 准备图标

1. 设计应用图标（推荐尺寸：1024x1024 px）
2. 保存为 `assets/images/app_icon.png`

### 2.3.2 配置 flutter_launcher_icons

在 `pubspec.yaml` 中添加配置：

```yaml
flutter_launcher_icons:
  android: true                              # 生成 Android 图标
  ios: true                                  # 生成 iOS 图标
  macos:
    generate: true                           # 生成 macOS 图标
    image_path: "assets/images/app_icon.png"
  web:
    generate: true                           # 生成 Web 图标
  image_path: "assets/images/app_icon.png"   # 图标路径
  adaptive_icon_background: "#FFFFFF"        # Android 自适应图标背景色
  adaptive_icon_foreground: "assets/images/app_icon.png"  # 前景图片
```

### 2.3.3 生成图标

```bash
# 安装依赖
flutter pub get

# 生成全平台图标
flutter pub run flutter_launcher_icons

# 输出示例:
# ✓ Creating Android launcher icons
# ✓ Creating iOS launcher icons
# ✓ Creating macOS launcher icons
# ✓ Creating Web launcher icons
```

**生成位置**:
- Android: `android/app/src/main/res/mipmap-*/`
- iOS: `ios/Runner/Assets.xcassets/AppIcon.appiconset/`
- macOS: `macos/Runner/Assets.xcassets/AppIcon.appiconset/`
- Web: `web/icons/`

---

## 2.4 依赖管理和版本更新

### 2.4.1 查看过期依赖

```bash
# 检查可更新的依赖
flutter pub outdated

# 输出示例:
# Package Name    Current  Upgradable  Resolvable  Latest
# dio             5.7.0    5.9.0       5.9.0       5.9.0
# go_router       14.0.0   17.0.0      17.0.0      17.0.0
```

### 2.4.2 更新依赖

```bash
# 更新所有依赖到最新兼容版本
flutter pub upgrade

# 或手动修改 pubspec.yaml 版本号后执行
flutter pub get
```

### 2.4.3 版本约束说明

```yaml
dependencies:
  # 固定版本（不推荐，除非有特殊需求）
  dio: 5.9.0

  # 兼容版本约束（推荐）
  dio: ^5.9.0        # >=5.9.0 <6.0.0
  go_router: ^17.0.0  # >=17.0.0 <18.0.0

  # 任意版本（不推荐用于生产环境）
  intl: any

  # 范围约束
  dio: ">=5.0.0 <6.0.0"
```

**推荐做法**:
- 使用 `^` 约束（自动获取小版本更新）
- 定期执行 `flutter pub upgrade` 更新依赖
- 更新后运行测试确保兼容性

---

## 2.5 初始化 Git 仓库

```bash
# 初始化 Git
git init

# 添加 .gitignore（Flutter 自动生成）
# 已包含：build/、.dart_tool/、*.g.dart 等

# 首次提交
git add .
git commit -m "chore: 初始化 Flutter 项目"

# 配置 pubspec.yaml
git add pubspec.yaml
git commit -m "chore: 配置 pubspec.yaml 基础推荐配置"

# 配置图标
git add .
git commit -m "chore: 配置全平台 Icon"
```
