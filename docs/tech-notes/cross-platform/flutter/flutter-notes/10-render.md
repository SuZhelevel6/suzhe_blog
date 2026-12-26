---
title: Flutter 渲染原理
description: 从三棵树到一帧画面，梳理构建、布局和绘制的关系。
date: 2025-12-14T17:13:02+08:00
book: /tech-notes/cross-platform/flutter/Flutter笔记
chapter: 10
---

# Flutter 渲染原理 {#十、flutter-渲染原理}

> 理解 Flutter 的渲染原理，是深入掌握性能优化、自定义组件的基础。本章从架构、三棵树、渲染流程、帧调度四个维度，帮你建立完整的心智模型。

## 10.1 渲染架构概述

Flutter 采用分层架构设计，从上到下分为三层：

```
┌─────────────────────────────────────────────────────────────┐
│                    Framework 层（Dart）                      │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  Material / Cupertino（设计风格组件）                  │   │
│  ├─────────────────────────────────────────────────────┤   │
│  │  Widgets（基础组件：Text, Row, Column...）            │   │
│  ├─────────────────────────────────────────────────────┤   │
│  │  Rendering（渲染层：布局、绘制）                       │   │
│  ├─────────────────────────────────────────────────────┤   │
│  │  Foundation（基础工具：动画、手势）                    │   │
│  └─────────────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────────────┤
│                    Engine 层（C++）                          │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │  Skia    │  │  Dart VM │  │  文本布局  │  │  dart:ui │   │
│  │ (2D渲染) │  │ (运行时)  │  │          │  │  (桥接)   │   │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘   │
├─────────────────────────────────────────────────────────────┤
│                   Embedder 层（平台相关）                     │
│  ┌──────────────────┐  ┌──────────────────────────────┐    │
│  │  Surface 创建     │  │  平台插件、输入事件、生命周期   │    │
│  │  线程管理         │  │  (Android/iOS/Web/Desktop)    │    │
│  └──────────────────┘  └──────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
```

### 各层职责

| 层级 | 语言 | 职责 | 关键组件 |
|-----|------|------|---------|
| **Framework** | Dart | 提供开发者使用的 Widget、动画、手势等 API | Widget、Element、RenderObject |
| **Engine** | C++ | 核心渲染引擎，处理绑制、文本、图片 | Skia、Dart VM、dart:ui |
| **Embedder** | 平台语言 | 平台适配，提供渲染表面和系统服务 | FlutterActivity、FlutterViewController |

### 核心优势：为什么 Flutter 能做到高性能跨平台？

```
传统跨平台方案（WebView / RN）：
  App → JS Bridge → 原生框架 → Skia → GPU
                    ↑
               多了一层转换

Flutter 方案：
  App → dart:ui → Skia → GPU
              ↑
         直接调用，无中间层
```

**关键点**：
1. **自绑自渲染**：不依赖平台 UI 组件，直接通过 Skia 绘制
2. **编译到原生**：Dart AOT 编译成机器码，运行效率高
3. **统一渲染**：所有平台使用同一套渲染逻辑，UI 一致性好

---

## 10.2 三棵树详解

Flutter 渲染系统的核心是**三棵树**：Widget 树、Element 树、RenderObject 树。

### 10.2.1 三棵树的定位

```
┌─────────────────────────────────────────────────────────────┐
│                        开发者编写                            │
│                           ↓                                 │
│  ┌─────────────────────────────────────────────────────┐   │
│  │              Widget 树（配置/蓝图）                    │   │
│  │         不可变，每次 build 都会重建                    │   │
│  │              描述"UI 应该长什么样"                     │   │
│  └─────────────────────────────────────────────────────┘   │
│                           ↓ createElement()                 │
│  ┌─────────────────────────────────────────────────────┐   │
│  │              Element 树（管理者）                      │   │
│  │         可复用，管理 Widget 和 RenderObject            │   │
│  │              负责"生命周期和更新调度"                   │   │
│  └─────────────────────────────────────────────────────┘   │
│                           ↓ createRenderObject()            │
│  ┌─────────────────────────────────────────────────────┐   │
│  │            RenderObject 树（工作者）                   │   │
│  │         实际执行布局和绘制                             │   │
│  │              负责"怎么画到屏幕上"                      │   │
│  └─────────────────────────────────────────────────────┘   │
│                           ↓                                 │
│                      屏幕像素输出                            │
└─────────────────────────────────────────────────────────────┘
```

### 10.2.2 三棵树详细对比

| 特性 | Widget | Element | RenderObject |
|-----|--------|---------|--------------|
| **本质** | 配置信息（蓝图） | 实例化的节点（管理者） | 渲染对象（执行者） |
| **可变性** | ❌ 不可变（immutable） | ✅ 可变，可复用 | ✅ 可变 |
| **生命周期** | 短暂，随时重建 | 持久，尽可能复用 | 持久，跟随 Element |
| **创建开销** | 低（轻量对象） | 中等 | 高（包含布局/绑制逻辑） |
| **数量关系** | 最多 | 与 Widget 1:1 | 较少（只有渲染节点） |

### 10.2.3 为什么需要三棵树？

**核心目的：性能优化**

```dart
// 假设只有 Widget 树，每次 setState 都要：
// 1. 销毁所有旧 Widget
// 2. 创建所有新 Widget
// 3. 重新布局、绘制
// → 性能极差！

// 三棵树的解决方案：
// 1. Widget 可以随便重建（开销小）
// 2. Element 对比新旧 Widget，决定是否复用
// 3. RenderObject 只更新变化的部分
// → 最小化重绘范围！
```

**Element 的复用判断逻辑**：

```dart
// Element.updateChild() 的核心逻辑
static bool canUpdate(Widget oldWidget, Widget newWidget) {
  return oldWidget.runtimeType == newWidget.runtimeType
      && oldWidget.key == newWidget.key;
}

// 类型相同且 key 相同 → 复用 Element，只更新属性
// 否则 → 销毁旧 Element，创建新的
```

### 10.2.4 三棵树的数量关系

**不是所有 Widget 都有 RenderObject！**

```
Widget 树              Element 树           RenderObject 树
────────────           ────────────         ────────────────

  Scaffold              Element              (无)
     │                     │
  Column                Element              (无)
   ┌─┴─┐               ┌──┴──┐
 Text  SizedBox      Elem   Elem        RenderParagraph  RenderConstrainedBox
          │                  │                                   │
       Image              Element                           RenderImage
```

| Widget 类型 | 是否创建 RenderObject | 例子 |
|------------|---------------------|------|
| StatelessWidget | ❌ | 自定义展示组件 |
| StatefulWidget | ❌ | Checkbox, TextField |
| InheritedWidget | ❌ | Theme, MediaQuery |
| RenderObjectWidget | ✅ | SizedBox, Row, Text（底层） |

> **记忆技巧**：只有继承自 `RenderObjectWidget` 的 Widget 才会创建 RenderObject。StatelessWidget 和 StatefulWidget 只是"组合者"，它们通过 `build()` 方法组合其他 Widget。

---

## 10.3 渲染流程四阶段

当调用 `setState()` 后，Flutter 的渲染流程分为四个阶段：

```
setState() 触发
      ↓
┌─────────────────────────────────────────────────────────────┐
│  1. 布局（Layout）                                           │
│     约束从上往下传，尺寸从下往上返回                            │
│     每个 RenderObject 计算自己的 size 和 position             │
└─────────────────────────────────────────────────────────────┘
      ↓
┌─────────────────────────────────────────────────────────────┐
│  2. 绘制（Paint）                                            │
│     遍历 RenderObject 树，调用 paint() 方法                   │
│     生成绑制指令，记录到 Layer 图层                            │
└─────────────────────────────────────────────────────────────┘
      ↓
┌─────────────────────────────────────────────────────────────┐
│  3. 合成（Composite）                                        │
│     遍历 Layer 树，将多个图层合并                              │
│     应用变换、裁剪、透明度等效果                               │
└─────────────────────────────────────────────────────────────┘
      ↓
┌─────────────────────────────────────────────────────────────┐
│  4. 光栅化（Rasterize）                                      │
│     Skia 引擎将矢量绘制指令转换为像素数据                      │
│     最终输出到屏幕                                            │
└─────────────────────────────────────────────────────────────┘
```

UI 线程生成 Layer Tree 之后就会把任务交给 GPU 会在 Raster 线程执行任务：
`Layer Tree → Skia 命令 → GPU 光栅化 → 像素 → 屏幕显示`

  Paint vs Raster 的区别

  | 阶段     | 线程     | 做什么                           | 耗时因素       |
  |--------|--------|-------------------------------|------------|
  | Paint  | UI 线程  | 记录绑制命令（drawPath, drawLine...） | 命令数量       |
  | Raster | GPU 线程 | 真正执行绘制，生成像素                   | 图形复杂度、像素数量 |

Paint 阶段只是记录绘制命令到一个命令列表，非常快。Raster 阶段才是真正的绘制：
  - 贝塞尔曲线需要计算成像素点
  - 抗锯齿需要计算边缘混合
  - 复杂路径需要填充大量像素

如果图像很复杂会在 Raster 阶段耗费大量时间。

### 10.3.1 布局阶段（Layout）

**核心机制：约束传递**

```
父节点传递约束（Constraints）
         ↓
    ┌─────────┐
    │  Child  │ → 根据约束计算自己的尺寸（Size）
    └─────────┘
         ↓
子节点返回尺寸给父节点
```

```dart
// 约束（BoxConstraints）定义了尺寸的范围
BoxConstraints(
  minWidth: 0,
  maxWidth: 300,    // 最大宽度 300
  minHeight: 0,
  maxHeight: double.infinity,  // 高度不限
)

// RenderObject 的布局方法
@override
void performLayout() {
  // 1. 向子节点传递约束
  child.layout(constraints, parentUsesSize: true);

  // 2. 根据子节点尺寸确定自己的尺寸
  size = Size(
    constraints.constrainWidth(child.size.width + padding),
    constraints.constrainHeight(child.size.height + padding),
  );
}
```

**约束的传递口诀**：
> **Constraints go down, Sizes go up, Parent sets position.**
> （约束向下传，尺寸向上返，父节点定位置）

### 10.3.2 绘制阶段（Paint） {#_10-3-2-绑制阶段-paint}

布局完成后，遍历 RenderObject 树调用 `paint()` 方法：

```dart
@override
void paint(PaintingContext context, Offset offset) {
  final Canvas canvas = context.canvas;

  // 绑制背景
  canvas.drawRect(
    offset & size,
    Paint()..color = Colors.blue,
  );

  // 绘制子节点
  context.paintChild(child, offset);
}
```

**绑制结果保存到 Layer（图层）**：

```
Layer 树结构：
┌─────────────────────────┐
│    TransformLayer       │  ← 变换图层
│  ┌───────────────────┐  │
│  │   ClipRectLayer   │  │  ← 裁剪图层
│  │  ┌─────────────┐  │  │
│  │  │ PictureLayer│  │  │  ← 实际绑制内容
│  │  └─────────────┘  │  │
│  └───────────────────┘  │
└─────────────────────────┘
```

### 10.3.3 合成阶段（Composite）

将多个 Layer 合并，应用视觉效果：

- **TransformLayer**：应用矩阵变换（旋转、缩放、位移）
- **OpacityLayer**：应用透明度
- **ClipRectLayer**：矩形裁剪
- **BackdropFilterLayer**：背景模糊等滤镜效果

### 10.3.4 光栅化阶段（Rasterize）

**由 Skia 引擎在 GPU 线程完成**：

```
绘制指令（矢量）  →  Skia  →  像素数据（位图）  →  屏幕显示
   drawRect()                  RGB 像素点
   drawText()
   drawImage()
```

---

## 10.4 Vsync 与帧调度

### 10.4.1 什么是 Vsync？

**Vsync（垂直同步信号）**：屏幕每次刷新时发出的信号。

```
60Hz 屏幕：每秒刷新 60 次，约 16.67ms 一帧
120Hz 屏幕：每秒刷新 120 次，约 8.33ms 一帧
```

**为什么需要 Vsync？**

```
没有 Vsync 同步时：
┌──────────────────────────────────────────────────┐
│ GPU 输出: │ Frame1 │ Frame2   │ Frame3 │         │
│ 屏幕刷新: │   ↑    │    ↑     │   ↑    │         │
│          └────────┴──────────┴────────┘         │
│          GPU 和屏幕不同步，产生画面撕裂            │
└──────────────────────────────────────────────────┘

有 Vsync 同步时：
┌──────────────────────────────────────────────────┐
│ Vsync:    │  ↓     │    ↓     │   ↓    │         │
│ GPU 输出: │ Frame1 │ Frame2   │ Frame3 │         │
│ 屏幕刷新: │   ↑    │    ↑     │   ↑    │         │
│          └────────┴──────────┴────────┘         │
│          同步输出，画面流畅                        │
└──────────────────────────────────────────────────┘
```

### 10.4.2 双缓冲与三缓冲

**双缓冲（Double Buffer）**：

```
┌─────────────────────────────────────────────────┐
│  Buffer A（前台）──→ 屏幕显示                     │
│  Buffer B（后台）←── GPU 绑制                     │
│                                                 │
│  Vsync 到来时交换 A 和 B                          │
└─────────────────────────────────────────────────┘
问题：如果 GPU 绘制太慢，Vsync 到来时后台 Buffer 还没画完，就会掉帧
```

**三缓冲（Triple Buffer）**：

```
┌─────────────────────────────────────────────────┐
│  Buffer A（显示中）──→ 屏幕                       │
│  Buffer B（待显示）    等待下次 Vsync             │
│  Buffer C（绘制中）←── GPU                       │
│                                                 │
│  多一个缓冲，CPU/GPU 可以持续工作，减少等待        │
└─────────────────────────────────────────────────┘
```

### 10.4.3 Flutter 的帧调度机制

Flutter 通过 `SchedulerBinding` 管理帧调度：

```dart
// 帧回调的执行顺序
Vsync 信号到来
      ↓
1. Transient callbacks（临时回调）
   - 动画 Ticker 回调
   - 只执行一次

2. Persistent callbacks（持久回调）
   - build、layout、paint
   - 每帧都可能执行

3. Post-frame callbacks（帧后回调）
   - 帧渲染完成后执行
   - 如 addPostFrameCallback()
```

```dart
// 常用的帧回调 API
// 1. 下一帧执行（常用于获取渲染后的尺寸）
WidgetsBinding.instance.addPostFrameCallback((_) {
  final size = context.size;  // 此时可以获取到正确的尺寸
});

// 2. 动画驱动
Ticker ticker = Ticker((Duration elapsed) {
  // 每帧调用，elapsed 是动画开始后的时间
});
ticker.start();
```

**一帧的时间预算（60fps）**：

```
16.67ms 一帧
├── Build（构建 Widget）        ~2ms
├── Layout（布局计算）          ~2ms
├── Paint（绑制指令生成）        ~2ms
├── Composite（图层合成）       ~1ms
├── Rasterize（光栅化 by GPU）  ~5ms
└── 剩余时间                    ~4ms（余量）

如果总时间超过 16.67ms，就会掉帧（卡顿）
```

---

## 10.5 Flutter vs Android 渲染对比

### 10.5.1 渲染调用链对比

```
┌─────────────────────────────────────────────────────────────┐
│                    Android 原生渲染                          │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│   Java/Kotlin 代码                                          │
│        ↓                                                    │
│   Android View Framework（View、ViewGroup）                  │
│        ↓                                                    │
│   Canvas API                                                │
│        ↓                                                    │
│   Skia（2D 图形库）                                          │
│        ↓                                                    │
│   OpenGL ES / Vulkan                                        │
│        ↓                                                    │
│   GPU 渲染                                                   │
│                                                             │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                    Flutter 渲染                              │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│   Dart 代码                                                  │
│        ↓                                                    │
│   dart:ui（直接调用 Engine）                                 │
│        ↓                                                    │
│   Skia（2D 图形库）     ← 跳过了 Android 框架层！             │
│        ↓                                                    │
│   OpenGL ES / Vulkan                                        │
│        ↓                                                    │
│   GPU 渲染                                                   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

**关键区别**：Flutter **绕过了平台 UI 框架**，直接调用 Skia，减少了一层调用开销。

### 10.5.2 View 体系 vs Widget 体系

| 对比维度 | Android View | Flutter Widget |
|---------|--------------|----------------|
| **可变性** | 可变（mutable） | 不可变（immutable） |
| **更新方式** | 直接修改属性 `view.text = "xxx"` | 重建 Widget，框架 diff |
| **树结构** | 单棵 View 树 | 三棵树（Widget/Element/RenderObject） |
| **布局系统** | measure → layout → draw | constraints down, sizes up |
| **绑制方式** | `onDraw(Canvas)` | `paint(PaintingContext, Offset)` |
| **复用机制** | ViewHolder（RecyclerView） | Element 自动复用 |

**Android View 的更新方式**：

```kotlin
// Android：直接修改 View 属性
textView.text = "Hello"
textView.setBackgroundColor(Color.RED)
// View 是可变的，直接改属性即可
```

**Flutter Widget 的更新方式**：

```dart
// Flutter：重建整个 Widget，由框架 diff
setState(() {
  _text = "Hello";      // 修改状态
  _color = Colors.red;
});
// build() 会被调用，返回新的 Widget 树
// Element 对比新旧 Widget，只更新变化的部分
```

### 10.5.3 布局系统对比

**Android 布局流程**：

```
measure pass（测量）
    ↓
layout pass（布局）
    ↓
draw pass（绘制）

问题：measure 和 layout 可能多次遍历（如 RelativeLayout 嵌套）
```

**Flutter 布局流程**：

```
单次遍历：
  父节点传约束 → 子节点返回尺寸 → 父节点确定位置

优势：O(n) 复杂度，无重复测量
```

```dart
// Flutter 的约束模型
// 父节点："你最大只能这么大"
// 子节点："好的，那我要这么大"
// 父节点："行，你就放在这个位置"

@override
void performLayout() {
  // 1. 传递约束给子节点
  child.layout(
    BoxConstraints(maxWidth: 200, maxHeight: 100),
    parentUsesSize: true,
  );
  // 2. 子节点计算完毕，获取其尺寸
  final childSize = child.size;  // 比如 Size(150, 80)
  // 3. 确定子节点位置（通过 parentData）
}
```

### 10.5.4 为什么 Flutter 比 WebView/RN 快？

```
┌─────────────────────────────────────────────────────────────┐
│                       WebView                               │
├─────────────────────────────────────────────────────────────┤
│  JS 代码 → JS 引擎 → DOM → CSS → 浏览器渲染引擎 → GPU        │
│                      ↑                                      │
│                 多层解析和转换                               │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                    React Native                             │
├─────────────────────────────────────────────────────────────┤
│  JS 代码 → Bridge（序列化/反序列化）→ 原生 View → GPU        │
│                  ↑                                          │
│            JS Bridge 通信开销                                │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                       Flutter                               │
├─────────────────────────────────────────────────────────────┤
│  Dart 代码 → Skia → GPU                                     │
│           ↑                                                 │
│      无中间层，直接绘制                                       │
└─────────────────────────────────────────────────────────────┘
```

| 方案 | 性能瓶颈 | Flutter 优势 |
|-----|---------|-------------|
| WebView | DOM 解析、CSS 计算、JS 单线程 | 无 DOM，编译型语言 |
| React Native | JS Bridge 通信、原生 View 创建 | 无 Bridge，自绘引擎 |
| 原生开发 | 无 | 接近原生，跨平台一致 |

### 10.5.5 总结对比表

| 维度 | Flutter | Android 原生 | React Native |
|-----|---------|-------------|--------------|
| **渲染方式** | 自绘（Skia） | 系统 View | 原生 View（通过 Bridge） |
| **UI 一致性** | ✅ 完全一致 | - | ❌ 平台差异 |
| **性能** | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ |
| **包体积** | 较大（~5MB） | 最小 | 中等 |
| **热重载** | ✅ 支持 | ❌ 不支持 | ✅ 支持 |
| **学习曲线** | 中等（Dart） | 较陡（Java/Kotlin） | 较低（JS） |
| **平台 API 调用** | 需要插件 | 直接调用 | 需要 Bridge |

---

## 10.6 延伸学习

以下是 Flutter 渲染相关的进阶主题，供感兴趣时深入学习：

### 性能优化相关

| 主题 | 说明 | 关键词 |
|-----|------|-------|
| **RepaintBoundary** | 隔离重绘区域，减少重绘范围 | 性能优化 |
| **const Widget** | 编译时常量 Widget，避免重建 | 性能优化 |
| **shouldRepaint / shouldRebuild** | 自定义重绘/重建条件 | CustomPainter |
| **Layer 机制** | 图层分离与合成优化 | 合成优化 |

### 自定义渲染相关

| 主题 | 说明 | 关键词 |
|-----|------|-------|
| **CustomPainter** | 自定义绑制，实现复杂图形 | Canvas API |
| **自定义 RenderObject** | 完全控制布局和绘制 | 高级自定义 |
| **Sliver 协议** | 自定义滚动布局 | CustomScrollView |

### 源码分析相关

| 主题 | 说明 | 入口文件 |
|-----|------|---------|
| **渲染管线源码** | 从 `runApp()` 到首帧的完整流程 | `binding.dart` |
| **Element 更新机制** | `updateChild()` 的 diff 算法 | `framework.dart` |
| **布局算法** | `performLayout()` 的约束传递 | `box.dart` |

---

`★ Insight ─────────────────────────────────────`
1. **三棵树是性能优化的核心** - Widget 轻量可重建，Element 负责 diff 复用，RenderObject 执行实际渲染
2. **约束传递是布局的本质** - "Constraints down, Sizes up"，单次遍历完成布局
3. **Flutter 快在"少一层"** - 跳过平台 UI 框架，直接调用 Skia 绘制
4. **Vsync 保证流畅** - 同步 GPU 输出和屏幕刷新，避免撕裂和卡顿
5. **理解渲染原理是优化的前提** - 知道瓶颈在哪，才能针对性优化
`─────────────────────────────────────────────────`
