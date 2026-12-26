---
title: 创建第一个 Flutter 工程
description: 认清项目目录、依赖清单和常用构建命令。
date: 2025-12-14T17:13:02+08:00
book: /tech-notes/cross-platform/flutter/Flutter笔记
chapter: 5
---

# 创建第一个 Flutter 工程 {#五、flutter-基础内容}

## 5.1 项目结构

### 5.1.1 目录结构介绍

![Flutter 工程中的平台目录、资源和 Dart 源码](../assets/17636007469595.jpg)

以 `flutter_play` 项目为例，一个标准的 Flutter 项目结构如下：

```
flutter_play/
├── .dart_tool/           # Dart 工具配置，自动生成，不需要修改
├── .idea/                # IDE 配置（Android Studio/IntelliJ）
├── android/              # Android 原生项目文件夹
├── ios/                  # iOS 原生项目文件夹
├── macos/                # macOS 平台相关代码
├── web/                  # Web 平台相关代码
├── lib/                  # ⭐ Flutter 源代码目录（主要开发位置）
│   ├── main.dart         # ⭐ 应用程序入口文件
│   ├── model/            # 数据模型
│   ├── network/          # 网络请求
│   ├── screen/           # 页面
│   └── route/            # 路由
├── assets/               # 资源文件
│   └── images/           # 图片资源（PaiMon.png 等）
├── test/                 # 测试文件目录
├── build/                # 构建产物目录，自动生成
├── .metadata             # Flutter 元数据，报错时可删除重新生成
├── analysis_options.yaml # 代码分析配置
├── pubspec.yaml          # ⭐ 项目配置文件（依赖、资源声明）
├── pubspec.lock          # 依赖版本锁定文件
├── flutter_play.iml      # IntelliJ 项目文件
└── README.md             # 项目说明
```

**重点目录说明：**

| 目录/文件 | 作用 | 类比 Android |
|----------|------|-------------|
| `lib/` | 存放 Flutter/Dart 源代码 | `app/src/main/java/` |
| `lib/main.dart` | 应用入口文件 | `MainActivity` |
| `pubspec.yaml` | 项目配置、依赖管理 | `build.gradle` |
| `android/` | Android 平台特定代码 | 整个 Android 项目 |
| `assets/` | 静态资源文件 | `res/` |
| `test/` | 单元测试和 Widget 测试 | `test/` |

### 5.1.2 入口文件与入口方法

每个 Flutter 项目的 `lib/` 目录下都有一个 `main.dart` 文件，这是 Flutter 应用的入口文件。

```dart
// 标准写法
void main() {
  runApp(MyApp());
}

// 简写（箭头函数）
void main() => runApp(MyApp());
```

**说明：**
- `main()` 是 Dart 的程序入口方法
- `runApp()` 是 Flutter 的应用入口方法，接收一个 Widget 作为应用的根组件
- `MyApp` 是自定义的根组件（通常是 MaterialApp）

## 5.2 Widget 基础

### 5.2.1 自定义组件

在 Flutter 中，自定义组件就是一个类，需要继承 `StatelessWidget` 或 `StatefulWidget`。

```dart
// 无状态组件
class MyWidget extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Text("Hello");
  }
}

// 有状态组件
class MyStatefulWidget extends StatefulWidget {
  @override
  _MyStatefulWidgetState createState() => _MyStatefulWidgetState();
}

class _MyStatefulWidgetState extends State<MyStatefulWidget> {
  @override
  Widget build(BuildContext context) {
    return Text("Hello");
  }
}
```

**选择标准：**
- `StatelessWidget`：无状态组件，状态不可变（如纯展示的文本、图标）
- `StatefulWidget`：有状态组件，持有的状态可能在 widget 生命周期内改变（如计数器、表单）

**私有类命名：**
- 类名前的下划线 `_` 表示私有类，不能在其他文件中访问
- 如 `_MyStatefulWidgetState` 只能在当前文件中使用

### 5.2.2 MaterialApp 和 Scaffold

#### MaterialApp

`MaterialApp` 是 Material Design 应用的根组件，封装了实现 Material Design 所需的基础组件，一般作为最顶层 Widget 使用。

```dart
MaterialApp(
  title: 'My App',           // 应用标题
  home: HomePage(),          // 主页
  theme: ThemeData(          // 主题
    primarySwatch: Colors.blue,
  ),
  routes: {                  // 路由表
    '/detail': (context) => DetailPage(),
  },
  debugShowCheckedModeBanner: false,  // 隐藏 debug 标签
)
```

**常用属性：**
- `home`：应用的主页 Widget
- `title`：应用标题（显示在任务管理器中）
- `theme`：应用主题（颜色、字体等）
- `routes`：路由表（页面导航）
- `darkTheme`：暗色主题
- `locale`：语言设置

#### Scaffold

`Scaffold` 是 Material Design 布局结构的基本实现，提供了标准的应用界面框架。

```dart
Scaffold(
  appBar: AppBar(                    // 顶部应用栏
    title: Text("标题"),
  ),
  body: Center(                      // 主体内容
    child: Text("内容"),
  ),
  drawer: Drawer(                    // 左侧抽屉菜单
    child: ListView(...),
  ),
  floatingActionButton: FloatingActionButton(  // 悬浮按钮
    onPressed: () {},
    child: Icon(Icons.add),
  ),
  bottomNavigationBar: BottomNavigationBar(    // 底部导航栏
    items: [...],
  ),
)
```

**Scaffold 属性对照：**

| 属性 | 作用 | 类比 Android |
|-----|------|-------------|
| `appBar` | 顶部应用栏 | `Toolbar` |
| `body` | 主体内容区域 | `FrameLayout` |
| `drawer` | 左侧抽屉菜单 | `DrawerLayout` |
| `floatingActionButton` | 悬浮操作按钮 | `FloatingActionButton` |
| `bottomNavigationBar` | 底部导航栏 | `BottomNavigationView` |
| `bottomSheet` | 底部弹出面板 | `BottomSheet` |

#### 完整示例

```dart
import 'package:flutter/material.dart';

void main() {
  runApp(MaterialApp(
    home: Scaffold(
      appBar: AppBar(
        title: const Text("你好 Flutter"),
      ),
      body: const Center(
        child: Text(
          "我是一个文本",
          style: TextStyle(
            fontSize: 40.0,
            color: Color.fromRGBO(244, 233, 121, 0.5),
          ),
        ),
      ),
      floatingActionButton: FloatingActionButton(
        onPressed: () {
          print("按钮被点击");
        },
        child: const Icon(Icons.add),
      ),
    ),
  ));
}
```

## 5.3 项目创建与配置

> 本节以实际项目 `flutter_play` 为例，展示从项目创建到基本能跑需要经历的完整阶段。

### 5.3.1 项目初始化阶段

#### 阶段一：创建项目

**方式一：使用 IDE 创建**

![Android Studio 中新建 Flutter 项目的入口](../assets/17636009552909.jpg)

1. 打开 Android Studio，选择 "New Flutter Project"
2. 选择 Flutter SDK 路径
3. 填写项目名称（如 `flutter_play`）、位置、包名等信息
4. 点击 Create 创建项目

**方式二：使用命令行创建**

```bash
# 创建项目
flutter create flutter_play

# 创建项目并指定包名（推荐）
flutter create --org com.suzhe flutter_play

# 创建项目并指定平台
flutter create --platforms android,ios,macos,web flutter_play
```

**创建完成后的目录结构：**

```
flutter_play/
├── android/                  # Android 原生代码
├── ios/                      # iOS 原生代码
├── lib/
│   └── main.dart             # 入口文件（包含示例代码）
├── test/                     # 测试文件
├── pubspec.yaml              # 项目配置
└── ...
```

**注意事项：**
- Android Studio 中的 Gradle 按钮默认是没有的，需要单独打开 `android` 目录才会显示
- 不加载 Gradle 也能运行 Flutter 项目（Flutter 有自己的构建系统）

#### 阶段二：首次运行

创建完成后，可以直接运行默认的计数器示例：

```bash
# 运行项目
flutter run

# 或指定设备运行
flutter run -d chrome      # Web
flutter run -d macos       # macOS
flutter run -d <device_id> # 指定设备
```

**验证点：**
- 能够正常编译和运行
- 点击浮动按钮，计数器数字增加
- 热重载功能正常（修改代码后按 `r` 热重载）

### 5.3.2 基础配置阶段

#### 阶段三：配置 pubspec.yaml

`pubspec.yaml` 是项目的核心配置文件，类似 Android 的 `build.gradle`。

**基础配置示例（参考 flutter_play）：**

```yaml
name: flutter_play
description: "A new Flutter project."
publish_to: 'none'  # 私有项目不发布到 pub.dev

# 版本号配置
# 格式：版本名+版本号，如 1.0.0+1
# Android: versionName + versionCode
# iOS: CFBundleShortVersionString + CFBundleVersion
version: 1.0.0+1

environment:
  sdk: ^3.9.0  # Dart SDK 版本要求

# 运行时依赖
dependencies:
  flutter:
    sdk: flutter
  cupertino_icons: ^1.0.8  # iOS 风格图标

# 开发时依赖
dev_dependencies:
  flutter_test:
    sdk: flutter
  flutter_lints: ^5.0.0    # 代码规范检查

flutter:
  uses-material-design: true  # 启用 Material Design
```

**版本号说明：**
```yaml
version: 1.0.0+1
#        ↑↑↑↑↑ ↑
#        版本名  版本号
# 版本名：给用户看的（如 1.0.0）
# 版本号：给开发者看的（如 1），每次发版必须增加
```

#### 阶段四：创建资源目录

**1. 创建 assets 目录结构**

```bash
mkdir -p assets/images
```

推荐的资源目录结构：
```
assets/
├── images/           # 图片资源
│   ├── PaiMon.png           # 应用图标源图
│   └── PaiMon_Splash.png    # 启动页图片
├── fonts/            # 字体文件（可选）
└── json/             # JSON 数据文件（可选）
```

**2. 在 pubspec.yaml 中声明资源**

```yaml
flutter:
  uses-material-design: true

  # 声明资源文件
  assets:
    - assets/images/

  # 声明自定义字体（可选）
  # fonts:
  #   - family: MyFont
  #     fonts:
  #       - asset: assets/fonts/MyFont-Regular.ttf
```

#### 阶段五：更改应用图标

推荐使用 `flutter_launcher_icons` 插件自动处理所有平台的图标生成。

**1. 准备图标源图**

- 需要一张至少 **512x512 像素**的 PNG 图片
- 放置到 `assets/images/` 目录（如 `PaiMon.png`）

**2. 配置 pubspec.yaml**

```yaml
dev_dependencies:
  flutter_launcher_icons: ^0.13.1

# 图标配置（与 dependencies 同级）
flutter_launcher_icons:
  image_path: "assets/images/PaiMon.png"  # 默认图标路径
  android: true                            # 生成 Android 图标
  ios: true                                # 生成 iOS 图标
  # 也可以为不同平台指定不同图标
  # android:
  #   image_path: "assets/images/android_icon.png"
  # ios:
  #   image_path: "assets/images/ios_icon.png"
  #   remove_alpha: true  # iOS 要求移除透明通道
```

**3. 执行命令生成图标**

```bash
flutter pub get
flutter pub run flutter_launcher_icons
```

**生成结果：**
- Android：`android/app/src/main/res/mipmap-*/ic_launcher.png`（5 种分辨率）
- iOS：`ios/Runner/Assets.xcassets/AppIcon.appiconset/`（多种尺寸）

**4. 修改应用名称**

修改 `android/app/src/main/AndroidManifest.xml`：

```xml
<application
    android:label="派蒙助手"
    android:name="${applicationName}"
    android:icon="@mipmap/ic_launcher">
```

#### 阶段六：自定义启动页

使用 `flutter_native_splash` 插件更换应用启动页（Splash Screen）。

**1. 准备启动页图片**

- 建议尺寸：**384×384 像素**
- 放置到 `assets/images/`（如 `PaiMon_Splash.png`）

**2. 配置 pubspec.yaml**

```yaml
dev_dependencies:
  flutter_native_splash: ^2.3.7

# 启动页配置（与 dependencies 同级）
flutter_native_splash:
  color: "#42a5f5"                              # 背景色
  image: "assets/images/PaiMon_Splash.png"      # 居中图标
  android: true
  android_gravity: center                       # 图标位置
  ios: true
  web: false
```

**3. 生成启动屏配置**

```bash
flutter pub get
flutter pub run flutter_native_splash:create
```

**生成结果：**
- Android：修改 `android/app/src/main/res/` 下的启动相关资源
- iOS：修改 `ios/Runner/Assets.xcassets/LaunchImage.imageset/`

**注意：**
- TV 设备上可能无效
- 如果想要动效，建议在静态启动页后显示一个 SplashScreen Widget

### 5.3.3 功能开发阶段

#### 阶段七：添加常用依赖

根据项目需求，逐步添加依赖。以 `flutter_play` 为例：

**1. 网络请求（dio）**

```yaml
dependencies:
  dio: ^5.9.0                   # 网络请求库
  pretty_dio_logger: ^1.4.0     # 请求日志拦截器（开发用）
```

**2. JSON 序列化**

```yaml
dependencies:
  json_annotation: ^4.9.0       # JSON 注解

dev_dependencies:
  build_runner: ^2.4.9          # 代码生成器
  json_serializable: ^6.9.0     # JSON 序列化生成
```

使用方式：
```bash
# 生成序列化代码
flutter pub run build_runner build

# 监听文件变化自动生成
flutter pub run build_runner watch
```

**完整的 pubspec.yaml 示例：**

```yaml
name: flutter_play
description: "A new Flutter project."
publish_to: 'none'
version: 1.0.0+1

environment:
  sdk: ^3.9.0

dependencies:
  flutter:
    sdk: flutter
  cupertino_icons: ^1.0.8
  dio: ^5.9.0                       # 网络请求
  pretty_dio_logger: ^1.4.0         # 请求日志
  json_annotation: ^4.9.0           # JSON 注解

dev_dependencies:
  flutter_test:
    sdk: flutter
  flutter_launcher_icons: ^0.13.1   # 图标生成
  flutter_native_splash: ^2.3.7     # 启动页生成
  build_runner: ^2.4.9              # 代码生成
  json_serializable: ^6.9.0         # JSON 序列化
  flutter_lints: ^5.0.0             # 代码规范

flutter_native_splash:
  color: "#42a5f5"
  image: "assets/images/PaiMon_Splash.png"
  android: true
  android_gravity: center
  web: false

flutter_launcher_icons:
  image_path: "assets/images/PaiMon.png"

flutter:
  uses-material-design: true
  assets:
    - assets/images/
```

#### 阶段八：组织代码结构

随着功能增加，建议按以下方式组织 `lib/` 目录：

```
lib/
├── main.dart              # 入口文件
├── model/                 # 数据模型
│   ├── banner_model.dart
│   └── banner_model.g.dart  # 生成的序列化代码
├── network/               # 网络请求
│   └── api_client.dart
├── screen/                # 页面
│   └── home_screen.dart
├── route/                 # 路由
│   └── app_routes.dart
└── widget/                # 公共组件
    └── custom_button.dart
```

### 5.3.4 项目配置检查清单

在项目能够正常运行前，确保完成以下配置：

| 阶段 | 任务 | 检查点 |
|------|------|--------|
| 1. 创建项目 | `flutter create` | 能够运行默认示例 |
| 2. 配置版本 | 修改 `version` | 版本号正确显示 |
| 3. 创建资源目录 | 创建 `assets/` | 资源文件能被加载 |
| 4. 更换图标 | `flutter_launcher_icons` | 图标正确显示 |
| 5. 配置启动页 | `flutter_native_splash` | 启动页正确显示 |
| 6. 添加依赖 | `flutter pub get` | 依赖正常安装 |
| 7. 修改应用名 | 修改 `AndroidManifest.xml` | 应用名正确显示 |

**常用命令速查：**

```bash
# 获取依赖
flutter pub get

# 生成图标
flutter pub run flutter_launcher_icons

# 生成启动页
flutter pub run flutter_native_splash:create

# 生成序列化代码
flutter pub run build_runner build

# 清理构建缓存
flutter clean

# 检查环境
flutter doctor
```

### 5.3.5 内置字体图标

Flutter 默认内置一套 Material Design 字体图标，可以在以下地址检索：
- [Flutter 内置图标](https://api.flutter.dev/flutter/material/Icons-class.html)
- [Material Symbols 图标库](https://fonts.google.com/icons)

**使用方式：**

```dart
Column(
  mainAxisAlignment: MainAxisAlignment.center,
  children: [
    // 方式一：通过 Icons 类引用
    Icon(Icons.home, size: 36, color: Colors.blue),
    Icon(Icons.settings, size: 36),
    Icon(Icons.person, size: 36),

    // 方式二：通过码点（Code Point）引用
    Text(
      '\ue8b6 \ue87d \ue885',
      style: TextStyle(
        fontFamily: "MaterialIcons",
        fontSize: 28.0,
        color: Colors.blue,
      ),
    ),
  ],
)
```

## 5.4 常用开源库/插件

以下是 Flutter 开发中常用的开源库：

| 插件名称 | 版本 | 用途 | 链接 |
|---------|------|------|------|
| `flutter_launcher_icons` | ^0.13.1 | 应用图标生成 | - |
| `flutter_native_splash` | ^2.3.7 | 启动页生成 | - |
| `dio` | ^5.9.0 | 网络请求 | [GitHub](https://github.com/cfug/dio/blob/main/dio/README-ZH.md) |
| `json_serializable` | ^6.9.0 | JSON 序列化代码生成 | - |
| `build_runner` | ^2.4.9 | 代码生成工具 | - |
| `event_bus` | ^2.0.1 | 事件总线 | [Pub](https://pub.dev/packages/event_bus) |
| `provider` | latest | 状态管理 | - |
| `shared_preferences` | latest | 本地存储（Key-Value） | - |
| `cached_network_image` | latest | 网络图片缓存 | - |
| `flutter_inappwebview` | latest | WebView | - |

**安装方式：**

```bash
# 方式一：命令行添加
flutter pub add dio
flutter pub add provider

# 方式二：手动添加到 pubspec.yaml
dependencies:
  dio: ^5.9.0
  provider: ^6.0.0

# 然后执行
flutter pub get
```
