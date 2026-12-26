---
title: 深入理解 BuildContext
description: 从组件树的位置解释上下文查找和常见陷阱。
date: 2025-12-14T17:13:02+08:00
book: /tech-notes/cross-platform/flutter/Flutter笔记
chapter: 12
---

# 深入理解 BuildContext {#十二、buildcontext-深入理解}

> BuildContext 是 Flutter 中最常见却最容易被误解的概念之一。每个 `build` 方法都有它，每次获取主题、导航、状态都要用它，但它到底是什么？本章将揭开 BuildContext 的神秘面纱。

## 12.1 BuildContext 本质

### 12.1.1 BuildContext 是什么？

**一句话定义**：BuildContext 是 **Element 的抽象接口**。

```dart
// Flutter 源码中的定义
abstract class Element implements BuildContext {
  // Element 实现了 BuildContext 接口
  // 所以每个 Element 都是一个 BuildContext
}
```

回顾第二章的三层架构：

```
┌──────────────────────────────────────────────┐
│             Widget (配置层)                   │
│  - 不可变的配置信息                            │
└──────────────────────────────────────────────┘
                    ↓ createElement()
┌──────────────────────────────────────────────┐
│            Element (桥梁层)                   │
│  - Widget 的实例化对象                        │
│  - 实现了 BuildContext 接口  ← 就是这里！      │
└──────────────────────────────────────────────┘
                    ↓ createRenderObject()
┌──────────────────────────────────────────────┐
│         RenderObject (渲染层)                 │
│  - 负责实际的布局和绘制                        │
└──────────────────────────────────────────────┘
```

**当你在 `build` 方法中使用 `context` 时，实际上是在使用当前 Widget 对应的 Element 对象。**

### 12.1.2 为什么不直接暴露 Element？

既然 BuildContext 就是 Element，为什么 Flutter 要设计一个接口来"包装"它？

```
┌─────────────────────────────────────────────────────────────┐
│                    设计考量                                  │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  1. 封装性（Encapsulation）                                 │
│     Element 有很多内部方法（mount、unmount、rebuild...）     │
│     这些不应该暴露给普通开发者                                │
│                                                             │
│  2. 最小权限原则（Least Privilege）                          │
│     开发者只需要"查找祖先"、"获取依赖"等能力                  │
│     不需要直接操作 Element 的生命周期                        │
│                                                             │
│  3. 接口隔离（Interface Segregation）                       │
│     BuildContext 只暴露"上下文查询"相关的方法                 │
│     Element 的其他职责被隐藏                                 │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

**简单理解**：BuildContext 是 Element 的"对外名片"，只展示你需要知道的信息。

### 12.1.3 BuildContext 接口定义

```dart
// BuildContext 的核心方法（简化版）
abstract class BuildContext {
  /// 当前 Widget
  Widget get widget;

  /// 是否已挂载到树中
  bool get mounted;

  /// 查找祖先 Widget
  T? findAncestorWidgetOfExactType<T extends Widget>();

  /// 查找祖先 State
  T? findAncestorStateOfType<T extends State>();

  /// 获取 InheritedWidget（注册依赖）
  T? dependOnInheritedWidgetOfExactType<T extends InheritedWidget>();

  /// 获取 InheritedWidget（不注册依赖）
  T? getInheritedWidgetOfExactType<T extends InheritedWidget>();

  /// 查找 RenderObject
  RenderObject? findRenderObject();

  /// 获取 Widget 的尺寸
  Size? get size;

  /// 遍历子 Element
  void visitChildElements(ElementVisitor visitor);
}
```

---

## 12.2 BuildContext 在 Widget 树中的位置

### 12.2.1 每个 Widget 都有自己的 BuildContext

```dart
class MyApp extends StatelessWidget {
  @override
  Widget build(BuildContext context) {  // context A
    return MaterialApp(
      home: Scaffold(
        body: Builder(
          builder: (BuildContext context) {  // context B
            return Text('Hello');
          },
        ),
      ),
    );
  }
}
```

上面的代码中：
- `context A` 是 `MyApp` 对应的 Element
- `context B` 是 `Builder` 对应的 Element
- **它们是不同的对象，代表树中不同的位置**

### 12.2.2 Context 是 Widget 在树中的"身份证"

```
Widget 树                    Element 树 (每个都是 BuildContext)
──────────                   ─────────────────────────────────

  MyApp                        Element A (context A)
    │                              │
 MaterialApp                   Element
    │                              │
  Scaffold                     Element
    │                              │
  Builder                      Element B (context B)
    │                              │
   Text                        Element
```

**关键理解**：
- Context 代表的是**位置**，不是内容
- 同一个 Widget 类在不同位置会有不同的 Context
- Context 能"看到"的祖先取决于它在树中的位置

### 12.2.3 Context 的层级关系

```dart
// 通过 context 可以向上查找祖先
Widget build(BuildContext context) {
  // context 能找到的祖先，取决于它在树中的位置

  // ✅ 能找到：在 context 上方的祖先
  final scaffold = Scaffold.of(context);

  // ❌ 找不到：在 context 同级或下方的 Widget
  // 因为 context 只能"向上看"
}
```

```
┌─────────────────────────────────────────────────────────────┐
│                    Context 的可见范围                        │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│      MaterialApp                                            │
│          │                                                  │
│       Scaffold  ←──────┐                                    │
│          │             │                                    │
│        Body            │  context 能"看到"的范围             │
│          │             │  （向上查找祖先）                    │
│       Column           │                                    │
│        ┌─┴─┐           │                                    │
│     Text  Button ──────┘  ← 当前 context 的位置              │
│                                                             │
│     Button 的 context 可以找到:                              │
│     - Column (父)                                           │
│     - Body (祖父)                                           │
│     - Scaffold (曾祖)                                       │
│     - MaterialApp (更高)                                    │
│                                                             │
│     Button 的 context 不能直接访问:                          │
│     - Text (兄弟节点)                                        │
│     - Button 内部的子 Widget                                 │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## 12.3 常见使用场景速查

BuildContext 最常见的用途是**获取祖先提供的数据或能力**。以下是日常开发中的典型场景：

```dart
// ═══════════════════════════════════════════════════════════
//                    BuildContext 使用场景速查表
// ═══════════════════════════════════════════════════════════

// 📍 导航
Navigator.of(context).push(...);
Navigator.of(context).pop();

// 🎨 主题
Theme.of(context).colorScheme.primary;
Theme.of(context).textTheme.titleLarge;

// 📐 媒体查询（屏幕尺寸、安全区域等）
MediaQuery.of(context).size.width;
MediaQuery.of(context).padding.top;
MediaQuery.of(context).platformBrightness;

// 🌍 国际化
Localizations.of<AppLocalizations>(context, AppLocalizations);
Localizations.localeOf(context);

// 💬 弹窗 / 对话框
showDialog(context: context, builder: ...);
showModalBottomSheet(context: context, builder: ...);
showSnackBar:  ScaffoldMessenger.of(context).showSnackBar(...);

// 📦 状态管理 (Provider)
Provider.of<MyModel>(context);
context.read<MyModel>();    // 读取，不监听
context.watch<MyModel>();   // 读取并监听

// 🏗️ Scaffold 相关
Scaffold.of(context).openDrawer();
ScaffoldMessenger.of(context).showSnackBar(...);

// 🎯 焦点管理
FocusScope.of(context).requestFocus(...);
FocusScope.of(context).unfocus();

// 📝 表单
Form.of(context)?.validate();
Form.of(context)?.save();

// 🖼️ Overlay（悬浮层）
Overlay.of(context).insert(...);

// 📏 获取 Widget 尺寸（需在布局完成后）
(context.findRenderObject() as RenderBox).size;
```

---

## 12.4 BuildContext 的核心 API

### 12.4.1 向上查找祖先

**查找祖先 Widget**

```dart
// 查找最近的指定类型的祖先 Widget
T? findAncestorWidgetOfExactType<T extends Widget>();

// 示例：查找祖先中的 Scaffold
final scaffold = context.findAncestorWidgetOfExactType<Scaffold>();
if (scaffold != null) {
  print('找到 Scaffold: ${scaffold.backgroundColor}');
}
```

**查找祖先 State**

```dart
// 查找最近的指定类型的祖先 State
T? findAncestorStateOfType<T extends State>();

// 示例：查找祖先的 ScrollableState
final scrollable = context.findAncestorStateOfType<ScrollableState>();
scrollable?.position.jumpTo(0);  // 滚动到顶部
```

**查找 RenderObject**

```dart
// 查找最近的 RenderObject 祖先
RenderObject? findAncestorRenderObjectOfType<T extends RenderObject>();

// 示例：获取祖先的 RenderBox
final renderBox = context.findAncestorRenderObjectOfType<RenderBox>();
```

### 12.4.2 依赖获取（InheritedWidget 相关）

这是 BuildContext 最重要的能力，也是状态管理的基础。

```dart
// 方法1：获取并注册依赖（会在数据变化时重建）
T? dependOnInheritedWidgetOfExactType<T extends InheritedWidget>();

// 方法2：仅获取，不注册依赖（数据变化时不会重建）
T? getInheritedWidgetOfExactType<T extends InheritedWidget>();
```

**两者的区别**：

```
┌─────────────────────────────────────────────────────────────┐
│          dependOn... vs getInherited... 对比                │
├────────────────────────────┬────────────────────────────────┤
│   dependOnInherited...     │     getInherited...            │
├────────────────────────────┼────────────────────────────────┤
│ 注册依赖关系                │ 不注册依赖                      │
│ 数据变化时会重建            │ 数据变化时不重建                 │
│ 用于需要响应变化的场景       │ 用于只需要读取一次的场景         │
├────────────────────────────┼────────────────────────────────┤
│ 例：显示当前主题颜色        │ 例：initState 中读取配置        │
│ Theme.of(context)          │ 某些一次性初始化场景             │
└────────────────────────────┴────────────────────────────────┘
```

```dart
// 大多数 of(context) 方法内部使用的是 dependOn...
// 例如 Theme.of(context) 的简化实现：
static ThemeData of(BuildContext context) {
  return context.dependOnInheritedWidgetOfExactType<_InheritedTheme>()!.theme.data;
}
```

### 12.4.3 获取当前 Widget 信息

```dart
// 获取当前 Widget
Widget get widget;

// 获取 Widget 的尺寸（需在布局完成后调用）
Size? get size;

// 判断是否已挂载
bool get mounted;
```

```dart
Widget build(BuildContext context) {
  // 获取当前 Widget
  print(context.widget);  // 输出当前 StatelessWidget 或 StatefulWidget

  // ⚠️ size 在 build 方法中通常为 null，因为布局还未完成
  // 需要在 LayoutBuilder 或 addPostFrameCallback 中获取
  WidgetsBinding.instance.addPostFrameCallback((_) {
    print(context.size);  // 布局完成后才有值
  });
}
```

### 12.4.4 遍历子树

```dart
// 遍历直接子 Element
void visitChildElements(ElementVisitor visitor);

// 示例：打印所有直接子 Widget
context.visitChildElements((element) {
  print(element.widget);
});
```

### 12.4.5 API 使用场景对比

| 方法 | 用途 | 典型场景 |
|-----|------|---------|
| `findAncestorWidgetOfExactType` | 查找祖先 Widget | 获取祖先的配置信息 |
| `findAncestorStateOfType` | 查找祖先 State | 调用祖先的方法 |
| `dependOnInheritedWidgetOfExactType` | 获取共享数据（响应式） | Theme、MediaQuery |
| `getInheritedWidgetOfExactType` | 获取共享数据（非响应式） | 一次性读取 |
| `findRenderObject` | 获取渲染对象 | 获取尺寸、位置 |
| `visitChildElements` | 遍历子树 | 调试、特殊场景 |

---

## 12.5 常见陷阱与最佳实践

### 12.5.1 陷阱 1：在 initState 中使用 context 获取依赖 {#_12-5-1-陷阱1-在-initstate-中使用-context-获取依赖}

**问题**：`initState` 中使用 `dependOnInheritedWidgetOfExactType` 会报错。

```dart
class MyWidget extends StatefulWidget {
  @override
  State<MyWidget> createState() => _MyWidgetState();
}

class _MyWidgetState extends State<MyWidget> {
  late String theme;

  @override
  void initState() {
    super.initState();
    // ❌ 错误：会抛出异常
    // "dependOnInheritedWidgetOfExactType<...> was called before initState() completed"
    theme = Theme.of(context).brightness.toString();
  }
}
```

**原因**：`initState` 时 Element 还未完全挂载到树中，依赖关系无法建立。

**解决方案**：

```dart
class _MyWidgetState extends State<MyWidget> {
  late String theme;

  @override
  void initState() {
    super.initState();
    // ✅ 方案1：延迟到下一帧
    WidgetsBinding.instance.addPostFrameCallback((_) {
      setState(() {
        theme = Theme.of(context).brightness.toString();
      });
    });
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    // ✅ 方案2：在 didChangeDependencies 中获取（推荐）
    theme = Theme.of(context).brightness.toString();
  }

  // ✅ 方案3：直接在 build 中使用（如果不需要缓存）
  @override
  Widget build(BuildContext context) {
    final brightness = Theme.of(context).brightness;
    return Text('$brightness');
  }
}
```

### 12.5.2 陷阱 2：在错误的层级调用 of(context) {#_12-5-2-陷阱2-在错误的层级调用-of-context}

**经典问题**：`Scaffold.of(context)` 找不到 Scaffold

```dart
class MyPage extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: ElevatedButton(
          onPressed: () {
            // ❌ 错误：这个 context 是 MyPage 的，Scaffold 在它下面
            Scaffold.of(context).openDrawer();
          },
          child: Text('Open Drawer'),
        ),
      ),
    );
  }
}
```

**图解问题所在**：

```
Widget 树                     context 能看到的范围
──────────                    ───────────────────

  MyPage  ←── context          ↑ 向上查找
    │                          │
  Scaffold  ← 在 context 下方   │ 找不到！
    │
   Body
    │
  Button
```

**解决方案**：

```dart
// ✅ 方案1：使用 Builder 获取新的 context
class MyPage extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Builder(
        builder: (BuildContext scaffoldContext) {
          // scaffoldContext 在 Scaffold 下方，可以找到 Scaffold
          return Center(
            child: ElevatedButton(
              onPressed: () {
                Scaffold.of(scaffoldContext).openDrawer();
              },
              child: Text('Open Drawer'),
            ),
          );
        },
      ),
    );
  }
}

// ✅ 方案2：使用 GlobalKey（不推荐，但可行）
final scaffoldKey = GlobalKey<ScaffoldState>();

Scaffold(
  key: scaffoldKey,
  body: ElevatedButton(
    onPressed: () {
      scaffoldKey.currentState?.openDrawer();
    },
    child: Text('Open Drawer'),
  ),
)

// ✅ 方案3：使用 ScaffoldMessenger（显示 SnackBar 的推荐方式）
ScaffoldMessenger.of(context).showSnackBar(...);
```

### 12.5.3 陷阱 3：异步回调中 context 已失效 {#_12-5-3-陷阱3-异步回调中-context-已失效}

**问题**：异步操作完成后，Widget 可能已经被销毁。

```dart
class _MyWidgetState extends State<MyWidget> {
  Future<void> loadData() async {
    final data = await fetchFromNetwork();

    // ❌ 危险：此时 Widget 可能已经被销毁
    // 使用已失效的 context 会导致异常
    Navigator.of(context).pop(data);
  }
}
```

**解决方案**：

```dart
class _MyWidgetState extends State<MyWidget> {
  Future<void> loadData() async {
    final data = await fetchFromNetwork();

    // ✅ 检查 mounted 状态
    if (!mounted) return;

    Navigator.of(context).pop(data);
  }
}

// 或者使用更安全的方式
class _MyWidgetState extends State<MyWidget> {
  Future<void> loadData() async {
    final data = await fetchFromNetwork();

    // ✅ 使用 context.mounted (Flutter 3.7+)
    if (!context.mounted) return;

    Navigator.of(context).pop(data);
  }
}
```

### 12.5.4 陷阱 4：不理解 Builder 的作用 {#_12-5-4-陷阱4-不理解-builder-的作用}

**Builder 的核心价值**：创建一个新的 BuildContext。

```dart
// Builder 的简化实现
class Builder extends StatelessWidget {
  final WidgetBuilder builder;

  @override
  Widget build(BuildContext context) {
    return builder(context);  // 传入的是 Builder 自己的 context
  }
}
```

**使用场景**：

```dart
Scaffold(
  appBar: AppBar(title: Text('Demo')),
  body: Builder(
    // 这里的 context 是 Builder 的，在 Scaffold 下方
    builder: (context) {
      return ElevatedButton(
        onPressed: () {
          // ✅ 可以正确找到 Scaffold
          Scaffold.of(context).openEndDrawer();
        },
        child: Text('Open'),
      );
    },
  ),
)
```

### 12.5.5 最佳实践总结

| 场景 | 推荐做法 |
|-----|---------|
| 获取主题、媒体查询等 | 直接在 `build` 中使用 `Theme.of(context)` |
| 需要在 `initState` 获取依赖 | 使用 `didChangeDependencies` |
| 异步回调后使用 context | 先检查 `mounted` 状态 |
| `of(context)` 找不到祖先 | 使用 `Builder` 获取正确层级的 context |
| 显示 SnackBar | 使用 `ScaffoldMessenger.of(context)` |
| 获取 Widget 尺寸 | 在 `addPostFrameCallback` 中或使用 `LayoutBuilder` |

---

## 12.6 BuildContext 与状态管理

### 12.6.1 Provider 如何利用 BuildContext

Provider 的核心是对 `InheritedWidget` 的封装，而 `InheritedWidget` 正是通过 `BuildContext` 来工作的。

```dart
// Provider.of 的简化实现
static T of<T>(BuildContext context, {bool listen = true}) {
  if (listen) {
    // 注册依赖，数据变化时重建
    return context.dependOnInheritedWidgetOfExactType<InheritedProvider<T>>()!.value;
  } else {
    // 不注册依赖，只读取
    return context.getInheritedWidgetOfExactType<InheritedProvider<T>>()!.value;
  }
}
```

### 12.6.2 context.read vs context.watch

```dart
// Provider 为 BuildContext 添加的扩展方法
extension ReadContext on BuildContext {
  // 读取数据，不监听变化（内部使用 getInherited...）
  T read<T>() {
    return Provider.of<T>(this, listen: false);
  }
}

extension WatchContext on BuildContext {
  // 读取数据并监听变化（内部使用 dependOnInherited...）
  T watch<T>() {
    return Provider.of<T>(this, listen: true);
  }
}
```

**使用区别**：

```dart
Widget build(BuildContext context) {
  // ✅ watch：在 build 中使用，需要响应变化
  final count = context.watch<CounterModel>().count;

  return Column(
    children: [
      Text('Count: $count'),
      ElevatedButton(
        onPressed: () {
          // ✅ read：在回调中使用，不需要响应变化
          context.read<CounterModel>().increment();
        },
        child: Text('Add'),
      ),
    ],
  );
}
```

```
┌─────────────────────────────────────────────────────────────┐
│               context.read vs context.watch                 │
├────────────────────────────┬────────────────────────────────┤
│       context.watch        │        context.read            │
├────────────────────────────┼────────────────────────────────┤
│ 在 build 方法中使用         │ 在回调函数中使用                │
│ 会注册依赖                  │ 不注册依赖                     │
│ 数据变化时触发重建           │ 数据变化时不触发重建            │
│ 用于显示数据                │ 用于调用方法                   │
├────────────────────────────┼────────────────────────────────┤
│ 类比：LiveData.observe()   │ 类比：直接读取 ViewModel 属性   │
└────────────────────────────┴────────────────────────────────┘
```

### 12.6.3 为什么 Riverpod 要"摆脱" BuildContext

Riverpod 是 Provider 作者的新作，其设计理念之一是**减少对 BuildContext 的依赖**。

**Provider 的痛点**：

```dart
// Provider 必须依赖 BuildContext
class MyWidget extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    // 必须有 context 才能获取 Provider
    final model = context.watch<MyModel>();
    return Text('${model.value}');
  }
}

// 问题1：无法在没有 context 的地方使用（如 Service 类）
// 问题2：依赖关系在运行时确定，编译期无法检查
// 问题3：测试时需要构建完整的 Widget 树
```

**Riverpod 的解决方案**：

```dart
// Riverpod 使用 Ref 而非 BuildContext
final counterProvider = StateProvider<int>((ref) => 0);

// 在 Widget 中使用
class MyWidget extends ConsumerWidget {
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    // ref 替代了 context.watch
    final count = ref.watch(counterProvider);
    return Text('$count');
  }
}

// 在非 Widget 代码中也能使用
final otherProvider = Provider<String>((ref) {
  final count = ref.watch(counterProvider);  // 无需 BuildContext
  return 'Count is $count';
});
```

**Riverpod 的优势**：

| 特性 | Provider | Riverpod |
|-----|----------|----------|
| 依赖 BuildContext | 是 | 否（使用 Ref） |
| 编译时类型安全 | 部分 | 完全 |
| Provider 作用域 | Widget 树 | 全局或局部 |
| 测试便利性 | 需要 Widget 树 | 可独立测试 |
| Provider 覆盖 | 较复杂 | 简单直接 |

---

## 12.7 类比 Android

### 12.7.1 Flutter BuildContext vs Android Context

两个框架都有 "Context" 的概念，但含义完全不同：

```
┌─────────────────────────────────────────────────────────────┐
│           Flutter BuildContext vs Android Context           │
├────────────────────────────┬────────────────────────────────┤
│    Flutter BuildContext    │       Android Context          │
├────────────────────────────┼────────────────────────────────┤
│ Element 的接口              │ 应用环境的抽象                  │
│ 代表 Widget 在树中的位置     │ 代表应用程序的全局信息          │
│ 每个 Widget 都有自己的      │ Activity/Application 级别      │
│ 轻量级（只是接口）           │ 重量级（持有大量资源）          │
│ 用于向上查找祖先             │ 用于获取系统服务、资源等        │
├────────────────────────────┼────────────────────────────────┤
│ 生命周期短                  │ 生命周期长                     │
│ （跟随 Element）            │ （跟随 Activity/App）          │
└────────────────────────────┴────────────────────────────────┘
```

### 12.7.2 相似之处

```dart
// Flutter：通过 context 获取主题
final primaryColor = Theme.of(context).colorScheme.primary;

// Android：通过 context 获取主题
val primaryColor = context.getColor(R.color.primary)
```

```dart
// Flutter：通过 context 导航
Navigator.of(context).push(...);

// Android：通过 context 启动 Activity
context.startActivity(intent)
```

### 12.7.3 本质差异

| 维度 | Flutter BuildContext | Android Context |
|-----|---------------------|-----------------|
| **本质** | Element 的接口 | 应用环境的封装 |
| **作用范围** | 单个 Widget | 整个应用/Activity |
| **获取方式** | build 方法参数 | this / getContext() |
| **主要用途** | 查找 Widget 树中的祖先 | 获取系统服务、资源 |
| **内存占用** | 极小 | 较大 |
| **生命周期问题** | 需检查 mounted | 需注意内存泄漏 |

### 12.7.4 为什么 Flutter 的 Context 更"轻量"

```
Android Context 的职责（重量级）：
┌─────────────────────────────────────────────────────────────┐
│  • 启动 Activity / Service / BroadcastReceiver             │
│  • 获取系统服务（LocationManager、NotificationManager...）  │
│  • 访问资源（getString、getDrawable...）                    │
│  • 获取文件目录（getFilesDir、getCacheDir...）              │
│  • 获取包信息（PackageManager）                             │
│  • 访问数据库（SQLite）                                     │
│  • 发送广播                                                 │
│  • 权限检查                                                 │
│  • ... 几乎所有系统能力                                     │
└─────────────────────────────────────────────────────────────┘

Flutter BuildContext 的职责（轻量级）：
┌─────────────────────────────────────────────────────────────┐
│  • 查找祖先 Widget / State                                  │
│  • 获取 InheritedWidget 数据                                │
│  • 获取 RenderObject                                        │
│  • 遍历子树                                                 │
│  • 仅此而已                                                 │
└─────────────────────────────────────────────────────────────┘
```

**Flutter 把 Android Context 的职责拆分了**：

| Android Context 功能 | Flutter 对应方案 |
|---------------------|-----------------|
| 获取系统服务 | Platform Channel / 插件 |
| 访问资源 | AssetBundle、rootBundle |
| 导航 | Navigator.of(context) |
| 主题 | Theme.of(context) |
| 国际化 | Localizations.of(context) |
| 文件访问 | path_provider 插件 |

---

`★ Insight ─────────────────────────────────────`
1. **BuildContext 就是 Element** - 理解这一点是理解 Flutter 架构的关键
2. **Context 代表位置，不是内容** - 同一个 Widget 类在不同位置有不同的 Context
3. **向上查找是核心能力** - Theme.of、Navigator.of 等都是向上查找祖先
4. **注意生命周期** - 异步回调中使用 context 前要检查 mounted
5. **Builder 是救星** - 当 of(context) 找不到时，用 Builder 创建新的 context
`─────────────────────────────────────────────────`
