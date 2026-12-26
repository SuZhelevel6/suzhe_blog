---
title: Flutter 核心概念与架构
description: 沿框架、引擎和平台嵌入层理解 Widget 与渲染对象。
date: 2025-12-14T17:13:02+08:00
book: /tech-notes/cross-platform/flutter/Flutter笔记
chapter: 2
---

# Flutter 核心概念与架构 {#二、核心概念与架构}

## 2.1 Flutter 分层架构

Flutter 是一个**可扩展的分层系统**，可被视为各个独立组件的集合。上层组件依赖下层，但上层无法越界访问更下层的组件，框架内各部分是可选可替代的。

从上到下分为三层：**框架层（Framework）**、**引擎层（Engine）**、**嵌入层（Embedder）**
![Flutter 框架、引擎与平台嵌入层的职责](../assets/17636005482003.jpg)


```
┌─────────────────────────────────────────────┐
│            框架层 (Framework)                │
│  Material / Cupertino (UI组件库)            │
│  Widgets (组合抽象层)                        │
│  Rendering (渲染层)                          │
│  Animation / Painting / Gestures (基础层)   │
│  (使用 Dart 语言编写)                        │
├─────────────────────────────────────────────┤
│            引擎层 (Engine)                   │
│  Skia 图形引擎、Text 文本布局                │
│  Dart Runtime (Dart 运行时)                 │
│  (使用 C++ 编写)                             │
├─────────────────────────────────────────────┤
│          嵌入层 (Embedder)                   │
│  Android / iOS / Windows / Web / ...        │
│  (平台特化，使用各平台原生语言)               │
└─────────────────────────────────────────────┘
```

### 2.1.1 嵌入层（Embedder）- 平台特化

**作用：** 提供程序入口，使 Flutter 应用可以与底层操作系统进行协调。

**职责：**
- 访问底层操作系统服务（文件系统、摄像头、传感器等）
- 管理事件循环队列（触摸事件、绘制事件等）
- 提供平台特定的 API

**实现方式：**
- Android 平台：使用 Java/Kotlin
- iOS 平台：使用 Objective-C/Swift
- Windows 平台：使用 C++
- Web 平台：使用 JavaScript

**集成方式：**
- Flutter 代码可以作为**整个应用的主体**（纯 Flutter 应用）
- 也可以作为**模块集成到现有应用**中（混合开发）

### 2.1.2 引擎层（Engine）

**作用：** 提供 Flutter 应用所需的底层原语（Primitives）。

**职责：**
- **图形渲染**：当需要绘制新一帧内容时，引擎负责对需要合成的场景进行栅格化
- **文本布局**：提供文本排版和渲染能力
- **Dart 运行时**：提供 Dart VM，负责 Dart 代码的运行

**实现语言：** 主要使用 **C++** 编写

**对外接口：**
- 引擎将底层 C++ 代码包装成 Dart 代码
- 通过 `dart:ui` 库暴露给 Flutter 框架层
- `dart:ui` 暴露最底层的原语，包括用于驱动输入、图形、文本等子系统的类

### 2.1.3 框架层（Framework）

**作用：** 开发者通过框架层与 Flutter 交互，提供以 Dart 语言编写的现代响应式框架。

**从下到上的子层：**

```
┌──────────────────────────────────────┐
│  Material / Cupertino                │  ← UI 组件库
├──────────────────────────────────────┤
│  Widgets                             │  ← 组合抽象层
├──────────────────────────────────────┤
│  Rendering                           │  ← 渲染层
├──────────────────────────────────────┤
│  Animation / Painting / Gestures     │  ← 基础层
│  Foundation (基础类)                  │
└──────────────────────────────────────┘
```

**各子层说明：**

1. **基础层（Foundation / Animation / Painting / Gestures）**
   - `Foundation`：基础类（如 Key、ValueNotifier 等）
   - `Animation`：动画系统
   - `Painting`：绘画抽象
   - `Gestures`：手势识别

2. **渲染层（Rendering）**
   - 提供操作布局的抽象
   - 可以构建一棵**可渲染对象的树**（RenderObject Tree）
   - 支持动态更新这棵树

3. **Widget 层**
   - 提供**组合的抽象**
   - 每个渲染层中的 RenderObject 在 Widget 层都有对应的类
   - 允许开发者自由组合需要复用的各种类
   - **引入响应式编程模型**

4. **Material 和 Cupertino**
   - 提供全面的 Widget 组合
   - Material：实现 Google Material Design 设计规范
   - Cupertino：实现 Apple iOS 设计规范

**其他高层级功能：**
被拆分到不同的软件包中，如：
- 网络请求
- 本地存储
- 多媒体
- 等等

## 2.2 渲染机制三层架构 ⭐

这是理解 Flutter 最核心的概念！Flutter 的视图渲染由三个层次构成：

```
┌──────────────────────────────────────────────┐
│             Widget (配置层)                   │
│  - 不可变的配置信息                            │
│  - 描述 UI 应该长什么样                        │
│  - 轻量级,可频繁重建                           │
└──────────────────────────────────────────────┘
                    ↓
┌──────────────────────────────────────────────┐
│            Element (桥梁层)                   │
│  - Widget 的实例化对象                        │
│  - 持有 Widget 和 RenderObject                │
│  - 承载视图构建的上下文数据                    │
│  - 跨帧保存 State                             │
└──────────────────────────────────────────────┘
                    ↓
┌──────────────────────────────────────────────┐
│         RenderObject (渲染层)                 │
│  - 负责实际的布局计算                          │
│  - 负责实际的绘制                              │
│  - 真正"干活"的对象                           │
└──────────────────────────────────────────────┘
```

### 2.2.1 Widget 层 - 配置信息

**Widget 是什么？**
- Widget 是对视图的**结构化描述**
- 存储视图渲染相关的**配置信息**：布局、渲染属性、事件响应等
- **Widget 不是真正的 View**，更像是**配置文件**

**核心特性：不可变（Immutable）**

```dart
/// 编译器会警告: This class is marked as '@immutable'
/// but one or more of its instance fields are not final
class TestWidget extends StatelessWidget {
  final String title;  // ✅ 必须是 final
  int count;           // ❌ 不能是可变的

  TestWidget({this.title, this.count});

  @override
  Widget build(BuildContext context) {
    return Container(
      child: Text("$title $count"),
    );
  }
}
```

**为什么 Widget 必须是 immutable？**
- Widget 是配置信息，每次状态更新都会被**重新构建**
- Widget 的固定状态代表了**一帧静止的画面**
- 当画面发生改变时，对应的 Widget 一定会变化（重新创建新的 Widget 对象）

**Widget 可以复用？**

是的！因为 Widget 只是配置文件，同一个 Widget 实例可以在多个地方使用：

```dart
final testWidget = Text("复用的文本");

Widget build(BuildContext context) {
  return Column(
    children: [
      testWidget,  // 第一次使用
      testWidget,  // 第二次使用
      testWidget,  // 第三次使用
    ],
  );
}
```

这在原生 Android 中是不可能的（一个 View 不能同时加载到多个父容器中），但在 Flutter 中完全没问题，因为 Widget 只是配置，真正的渲染对象会根据这个配置创建多个实例。

### 2.2.2 Element 层 - 桥梁

**Element 是什么？**
- Widget 的**实例化对象**
- 承载视图构建的**上下文数据**
- 连接 Widget 到最终渲染的**桥梁**

**Element 的职责：**
1. **持有 Widget 和 RenderObject**
   - Element 持有对应的 Widget（配置信息）
   - Element 持有对应的 RenderObject（渲染对象）
   - 当 Widget 变化时，Element 负责更新 RenderObject

2. **跨帧保存状态**
   - State 对象被 Element 持有
   - 即使 Widget 被重建，Element 和 State 仍然存在
   - 这就是为什么 StatefulWidget 可以保存状态的原因

3. **管理生命周期**
   - Element 管理 Widget 和 RenderObject 的生命周期
   - 负责在合适的时机创建、更新、销毁它们

### 2.2.3 RenderObject 层 - 真正干活

**RenderObject 是什么？**
- 负责实现视图渲染的对象
- 真正执行**布局计算**和**绘制**的地方

**RenderObject 的职责：**
1. **布局（Layout）**：计算自身和子节点的大小和位置
2. **绘制（Paint）**：将内容绘制到 Canvas 上
3. **合成（Composite）**：将绘制结果合成到 Layer 上

**为什么要三层架构？**
- **性能优化**：Widget 可以频繁重建（因为轻量级），但 RenderObject 可以复用（因为重量级）
- **状态保存**：Element 跨帧存在，可以保存 State
- **设计简洁**：Widget 只关注配置，RenderObject 只关注渲染，职责清晰

**类比 Android：**

| Flutter | Android | 说明 |
|---------|---------|------|
| Widget | XML 布局文件 | 配置信息 |
| Element | LayoutInflater 的中间产物 | 连接配置和实例 |
| RenderObject | View 对象 | 真正的渲染对象 |

### 2.3.4 三者之间的关系

**问题 1：什么样的组件才有 RenderObject？**

只有 `RenderObjectWidget` 及其子类才会创建 `RenderObject`。

```
  Widget
  ├── StatelessWidget      ❌ 无 RenderObject
  ├── StatefulWidget       ❌ 无 RenderObject
  ├── InheritedWidget      ❌ 无 RenderObject
  ├── ProxyWidget          ❌ 无 RenderObject
  └── RenderObjectWidget   ✅ 有 RenderObject
      ├── SingleChildRenderObjectWidget  (Container, SizedBox, Padding...)
      ├── MultiChildRenderObjectWidget   (Row, Column, Stack...)
      └── LeafRenderObjectWidget         (RichText, RawImage...)
```
  具体分类

  | 类型         | 说明                    | 例子|
  |------------|-----------------------|-----------------------------------------|
  | 组合型 Widget | 只是组合其他 Widget，不直接参与渲染 | StatelessWidget,StatefulWidget          |
  | 代理型 Widget | 传递数据，不渲染              | InheritedWidget, Theme|
  | 渲染型 Widget | 真正创建 RenderObject     | SizedBox, Container, Text（底层是 RichText） |


- Text 看起来简单，但底层是 RichText（RenderObjectWidget）
- Container 是组合型 + 渲染型的混合体：它内部组合了 Padding、DecoratedBox 等
- 在 Inspector 里看到 SizedBox 有 RenderObject，正是因为它继承自
  SingleChildRenderObjectWidget


**问题 2：三者的结构关系（数量与持有关系）**

  持有关系图
```
  ┌─────────────────────────────────────────────────────────┐
  │                      Element                            │
  │  ┌─────────────────┐      ┌─────────────────────────┐  │
  │  │  widget (引用)   │      │  renderObject (可选)    │  │
  │  │  ───────────    │      │  ─────────────────────  │  │
  │  │  指向当前 Widget │      │  仅 RenderObjectElement │  │
  │  │                 │      │  才持有                  │  │
  │  └─────────────────┘      └─────────────────────────┘  │
  │                                                         │
  │           parent ↑                                      │
  │           children ↓ (可能多个)                          │
  └─────────────────────────────────────────────────────────┘
```
  数量关系

```
  Widget 树          Element 树           RenderObject 树
  ─────────────      ─────────────        ─────────────────

    Scaffold           Element              (无)
       │                  │
    Column             Element              (无)
     ┌─┴─┐             ┌─┴─┐
   Text  SizedBox    Elem  Elem           RenderParagraph  RenderConstrainedBox
            │              │                                    │
         Image          Element                            RenderImage
```

  关键点：

  | 关系                     | 说明                                    |
  |------------------------|---------------------------------------|
  | Widget : Element       | 1 : 1（但 Widget 可以在多处使用，创建多个 Element）|
  | Element : RenderObject | 1 : 0 或 1（只有 RenderObjectElement 才持有） |
  | Widget 树               | 最多（包含组合型）                             |
  | Element 树              | 与 Widget 树结构相同                        |
  | RenderObject 树         | 最少（只有渲染节点）                            |

  代码验证
```
  class SizedBox extends SingleChildRenderObjectWidget {
    @override
    RenderConstrainedBox createRenderObject(BuildContext context) {
      return RenderConstrainedBox(
        additionalConstraints: _additionalConstraints,
      );
    }
  }

  class StatelessWidget extends Widget {
    @override
    StatelessElement createElement() => StatelessElement(this);
    // 注意：没有 createRenderObject 方法！
  }
```


- Element 是"粘合剂"：它持有 Widget（配置）和 RenderObject（渲染）
- RenderObject 树比 Element 树"扁平"：很多组合型节点被跳过
- 这就是为什么 Flutter 能高效渲染——真正参与布局/绘制的节点更少


  ---
  总结图示
```
                      ┌──────────────┐
                      │   Widget     │  (配置，不可变)
                      │   描述 UI    │
                      └──────┬───────┘
                             │ createElement()
                             ▼
                      ┌──────────────┐
                      │   Element    │  (管理者，可复用)
                      │  持有引用    │
                      │  widget ────────→ Widget
                      │  renderObject ──→ RenderObject (可选)
                      └──────┬───────┘
                             │ createRenderObject()
                             │ (仅 RenderObjectWidget)
                             ▼
                      ┌──────────────┐
                      │ RenderObject │  (渲染，负责布局/绘制)
                      │  实际工作者   │
                      └──────────────┘
```

## 2.3 Widget 嵌套不会带来性能问题

**常见误解：**
"Flutter 的嵌套很恶心，嵌套太深会影响性能。"

**真相：**
一般情况下，Widget 的嵌套**不会**带来严重的性能问题！

**原因：**
1. **Widget 不是真正的 View**
   - Widget 只是配置信息，创建成本很低
   - 嵌套的只是配置，不是真正的渲染对象

2. **RenderObject 可以复用**
   - 不是每个 Widget 都有对应的 RenderObject
   - 很多 Widget 只是组合其他 Widget，不创建新的 RenderObject
   - Flutter 能够以较低成本进行渲染节点的复用

3. **嵌套只是计算偏移**
   - 嵌套的 Padding、Align 这些控件，最后只是 Canvas 绘制时的"偏移计算"
   - 不会创建额外的渲染层

**示例：**

```dart
// 看起来嵌套很深
Container(
  padding: EdgeInsets.all(8),
  child: Center(
    child: Padding(
      padding: EdgeInsets.all(16),
      child: Text("嵌套"),
    ),
  ),
)
```

实际上：
- `Container`、`Center`、`Padding` 大多只是配置信息
- 最终可能只创建了少数几个 RenderObject
- 多个 Padding 最终只是累加偏移量

**参考 Container 的实现：**

`Container` 本身就是一个"嵌套"的组合 Widget：

```dart
// Container 的简化实现
Widget build(BuildContext context) {
  Widget current = child;

  if (alignment != null)
    current = Align(alignment: alignment, child: current);

  if (padding != null)
    current = Padding(padding: padding, child: current);

  if (decoration != null)
    current = DecoratedBox(decoration: decoration, child: current);

  // ...更多组合

  return current;
}
```

所以，**学会像 Container 一样组织代码**，是学习 Flutter 的第一步。

## 2.4 应用剖析

**Flutter 应用的运行流程：**

```
┌───────────────────────────────────────────────┐
│  Dart 应用 (Your Code)                        │
│  将 Widget 合成预期的 UI,实现业务逻辑          │
└───────────────────────────────────────────────┘
                    ↓
┌───────────────────────────────────────────────┐
│  框架 (Framework)                             │
│  提供 API 封装,将应用 Widget 树构建在 Scene 中 │
└───────────────────────────────────────────────┘
                    ↓
┌───────────────────────────────────────────────┐
│  引擎 (Engine)                                │
│  将合成的 Scene 进行栅格化                     │
│  封装 Skia,通过 dart:ui 暴露给框架            │
│  使用嵌入层 API 与平台整合                     │
└───────────────────────────────────────────────┘
                    ↓
┌───────────────────────────────────────────────┐
│  嵌入层 (Embedder)                            │
│  协调底层操作系统服务                          │
│  管理事件循环                                  │
│  暴露平台 API                                  │
└───────────────────────────────────────────────┘
                    ↓
┌───────────────────────────────────────────────┐
│  运行器 (Runner)                              │
│  将嵌入层 API 合成为目标平台可运行的应用包      │
└───────────────────────────────────────────────┘
```
