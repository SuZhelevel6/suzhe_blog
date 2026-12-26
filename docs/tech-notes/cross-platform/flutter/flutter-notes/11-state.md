---
title: Flutter 状态管理
description: 比较局部状态、InheritedWidget 与 Provider 的数据传递方式。
date: 2025-12-14T17:13:02+08:00
book: /tech-notes/cross-platform/flutter/Flutter笔记
chapter: 11
---

# Flutter 状态管理 {#十一、状态管理}

> 状态管理是 Flutter 开发的核心话题。随着应用复杂度增加，如何优雅地管理和共享状态，直接影响代码的可维护性和性能。

## 11.1 状态分类与框架总览

### 11.1.1 状态的分类

Flutter 中的状态按作用范围可分为两类：

```
┌─────────────────────────────────────────────────────────────┐
│                       状态分类                               │
├────────────────────────┬────────────────────────────────────┤
│      短暂状态           │           应用状态                  │
│   (Ephemeral State)    │        (App State)                 │
├────────────────────────┼────────────────────────────────────┤
│ • 单个 Widget 内部使用   │ • 多个 Widget 共享                  │
│ • 生命周期短暂          │ • 需要跨页面/组件传递                │
│ • 不需要持久化          │ • 可能需要持久化                     │
├────────────────────────┼────────────────────────────────────┤
│ 例子：                  │ 例子：                              │
│ • 当前 Tab 索引         │ • 用户登录信息                       │
│ • 动画进度              │ • 购物车数据                         │
│ • 表单输入状态          │ • 全局主题设置                       │
│ • PageView 当前页       │ • 消息通知列表                       │
├────────────────────────┼────────────────────────────────────┤
│ 推荐方案：              │ 推荐方案：                           │
│ setState()             │ Provider / Bloc / Riverpod 等       │
└────────────────────────┴────────────────────────────────────┘
```

### 11.1.2 状态管理方案演进

```
Flutter 状态管理发展历程：

2018      2019        2020        2021        2022+
  │         │           │           │           │
  ▼         ▼           ▼           ▼           ▼
setState  Provider    Riverpod    Provider2   多元化
    ↓     (官方推荐)   (Provider    (空安全)    选择
InheritedWidget        作者新作)
    ↓
ScopedModel
    ↓
BLoC
    ↓
Redux
```

### 11.1.3 主流框架对比总览

| 框架 | 类型 | 学习曲线 | 模板代码 | 适用场景 | 核心思想 |
|-----|------|---------|---------|---------|---------|
| **setState** | 内置 | ⭐ | 无 | 简单局部状态 | 直接修改，触发重建 |
| **InheritedWidget** | 内置 | ⭐⭐⭐ | 多 | 理解原理 | 数据向下传递 |
| **Provider** | 官方推荐 | ⭐⭐ | 少 | 中小型项目 | InheritedWidget 封装 |
| **Riverpod** | 社区主流 | ⭐⭐⭐ | 中 | 中大型项目 | 编译时安全，无 Context |
| **Bloc** | 社区主流 | ⭐⭐⭐ | 多 | 大型项目 | 事件驱动，单向数据流 |
| **GetX** | 社区流行 | ⭐ | 少 | 快速开发 | 响应式，全家桶 |
| **Redux** | 社区 | ⭐⭐⭐⭐ | 很多 | 超大型项目 | 单一数据源，纯函数 |
| **MobX** | 社区 | ⭐⭐ | 中（需代码生成） | 中型项目 | 响应式，自动追踪 |

### 11.1.4 框架选型速查

```
┌─────────────────────────────────────────────────────────────┐
│                    如何选择状态管理框架？                      │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  项目规模？                                                  │
│     │                                                       │
│     ├── 小型/学习 ──→ setState + Provider                   │
│     │                                                       │
│     ├── 中型 ──→ Provider 或 Riverpod                       │
│     │                                                       │
│     └── 大型/团队 ──→ Bloc 或 Riverpod                      │
│                                                             │
│  团队背景？                                                  │
│     │                                                       │
│     ├── React/Redux 背景 ──→ Redux 或 Bloc                  │
│     │                                                       │
│     ├── 响应式编程背景 ──→ MobX 或 GetX                      │
│     │                                                       │
│     └── Flutter 新手 ──→ Provider（官方推荐）                │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## 11.2 InheritedWidget 原理

> InheritedWidget 是 Flutter 状态管理的基石，几乎所有状态管理框架都基于它。理解它的原理，才能真正理解状态管理。

### 11.2.1 InheritedWidget 是什么？

**核心能力**：让子孙节点能够高效地访问祖先节点的数据。

```
普通 Widget 传递数据（层层传递，繁琐）：
┌─────────────────────────────────────────┐
│  GrandParent (data)                     │
│       ↓ 传参                            │
│    Parent (data)  ← 只是传递，不使用      │
│       ↓ 传参                            │
│     Child (data)  ← 真正需要数据         │
└─────────────────────────────────────────┘

InheritedWidget 传递数据（跨层级访问）：
┌─────────────────────────────────────────┐
│  InheritedWidget (data)                 │
│       │                                 │
│    Parent        ← 不需要知道 data       │
│       │                                 │
│     Child ───────→ 直接获取 data         │
└─────────────────────────────────────────┘
```

### 11.2.2 基本实现

```dart
// 1. 定义 InheritedWidget
class CounterProvider extends InheritedWidget {
  final int count;
  final VoidCallback increment;

  const CounterProvider({
    super.key,
    required this.count,
    required this.increment,
    required super.child,
  });

  // 2. 提供静态方法，方便子孙获取数据
  static CounterProvider of(BuildContext context) {
    return context.dependOnInheritedWidgetOfExactType<CounterProvider>()!;
  }

  // 3. 决定是否通知依赖者更新
  @override
  bool updateShouldNotify(CounterProvider oldWidget) {
    return count != oldWidget.count;  // count 变化时通知
  }
}

// 4. 使用（需配合 StatefulWidget 管理状态）
class CounterApp extends StatefulWidget {
  @override
  State<CounterApp> createState() => _CounterAppState();
}

class _CounterAppState extends State<CounterApp> {
  int _count = 0;

  void _increment() {
    setState(() => _count++);
  }

  @override
  Widget build(BuildContext context) {
    return CounterProvider(
      count: _count,
      increment: _increment,
      child: const CounterDisplay(),
    );
  }
}

// 5. 子孙节点获取数据
class CounterDisplay extends StatelessWidget {
  const CounterDisplay({super.key});

  @override
  Widget build(BuildContext context) {
    // 获取祖先的数据
    final provider = CounterProvider.of(context);
    return Text('Count: ${provider.count}');
  }
}
```

### 11.2.3 依赖注册机制

**关键方法对比**：

```dart
// 方法1：注册依赖（会在数据变化时重建）
context.dependOnInheritedWidgetOfExactType<CounterProvider>();
// → 当 updateShouldNotify 返回 true 时，这个 Widget 会重建

// 方法2：不注册依赖（只获取数据，不监听变化）
context.getInheritedWidgetOfExactType<CounterProvider>();
// → 即使数据变化，这个 Widget 也不会重建
```

**依赖注册的工作原理**：

```
┌─────────────────────────────────────────────────────────────┐
│                    依赖注册流程                              │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  1. Child 调用 dependOnInheritedWidgetOfExactType          │
│                      ↓                                      │
│  2. Framework 记录：Child 依赖于 InheritedWidget             │
│                      ↓                                      │
│  3. InheritedWidget 数据变化                                │
│                      ↓                                      │
│  4. updateShouldNotify() 返回 true                         │
│                      ↓                                      │
│  5. Framework 找到所有依赖者                                 │
│                      ↓                                      │
│  6. 标记依赖者需要重建（调用其 didChangeDependencies）        │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 11.2.4 InheritedWidget 的局限性

| 问题 | 说明 |
|-----|------|
| **模板代码多** | 需要写 InheritedWidget + StatefulWidget 配合 |
| **无法细粒度控制** | 数据变化会通知所有依赖者，无法选择性更新 |
| **状态和 UI 耦合** | 状态必须放在 Widget 树中 |
| **不支持异步** | 没有内置的异步状态处理 |

> 这些局限性正是 Provider、Bloc 等框架要解决的问题。

---

## 11.3 Provider 详解

> Provider 是 Flutter 官方推荐的状态管理方案，本质是对 InheritedWidget 的封装，大大简化了使用方式。

### 11.3.1 Provider 解决了什么问题？

```
InheritedWidget 的痛点          Provider 的解决方案
─────────────────────          ────────────────────
模板代码多                  →   简洁的 API
需配合 StatefulWidget       →   ChangeNotifier 自动管理
无法细粒度更新              →   Selector / Consumer
类型不安全                  →   编译时类型检查
```

### 11.3.2 核心概念

```
┌─────────────────────────────────────────────────────────────┐
│                    Provider 核心组件                         │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ChangeNotifier          数据模型，变化时通知监听者            │
│       ↓                                                     │
│  ChangeNotifierProvider  将 ChangeNotifier 注入 Widget 树   │
│       ↓                                                     │
│  Consumer / Selector     监听变化，按需重建 UI                │
│       ↓                                                     │
│  context.read / watch    读取数据 / 监听数据                  │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 11.3.3 基本用法

**步骤 1：创建数据模型（ChangeNotifier）**

```dart
class CounterModel extends ChangeNotifier {
  int _count = 0;

  int get count => _count;

  void increment() {
    _count++;
    notifyListeners();  // 通知所有监听者
  }

  void decrement() {
    _count--;
    notifyListeners();
  }
}
```

**步骤 2：注入 Provider**

```dart
void main() {
  runApp(
    // 在 Widget 树顶部注入
    ChangeNotifierProvider(
      create: (context) => CounterModel(),
      child: const MyApp(),
    ),
  );
}

// 多个 Provider
void main() {
  runApp(
    MultiProvider(
      providers: [
        ChangeNotifierProvider(create: (_) => CounterModel()),
        ChangeNotifierProvider(create: (_) => UserModel()),
        Provider(create: (_) => ApiService()),  // 不需要通知的对象
      ],
      child: const MyApp(),
    ),
  );
}
```

**步骤 3：使用数据**

```dart
class CounterPage extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        // 方式1：context.watch（监听变化，会重建）
        Text('Count: ${context.watch<CounterModel>().count}'),

        // 方式2：Consumer（更细粒度控制）
        Consumer<CounterModel>(
          builder: (context, counter, child) {
            return Text('Count: ${counter.count}');
          },
        ),

        // 方式3：Selector（只监听部分属性）
        Selector<CounterModel, int>(
          selector: (_, model) => model.count,
          builder: (_, count, __) {
            return Text('Count: $count');
          },
        ),

        // 触发操作（不监听，只读取）
        ElevatedButton(
          onPressed: () => context.read<CounterModel>().increment(),
          child: const Text('Increment'),
        ),
      ],
    );
  }
}
```

### 11.3.4 read vs watch vs select

| 方法 | 是否监听 | 重建范围 | 使用场景 |
|-----|---------|---------|---------|
| `context.read<T>()` | ❌ 不监听 | 不重建 | 事件处理（如按钮点击） |
| `context.watch<T>()` | ✅ 监听 | 整个 Widget | 需要响应所有变化 |
| `context.select<T, R>()` | ✅ 监听 | 仅属性变化时 | 只关心部分属性 |

```dart
// ❌ 错误：在事件处理中使用 watch
onPressed: () {
  context.watch<CounterModel>().increment();  // 会报错！
}

// ✅ 正确：在事件处理中使用 read
onPressed: () {
  context.read<CounterModel>().increment();
}

// ✅ 正确：在 build 中使用 watch
Widget build(BuildContext context) {
  final count = context.watch<CounterModel>().count;
  return Text('$count');
}
```

### 11.3.5 Provider 类型总览

| Provider 类型 | 用途 | 示例 |
|--------------|------|------|
| `Provider` | 提供不变的对象 | 服务类、配置 |
| `ChangeNotifierProvider` | 提供可变对象（最常用） | 状态模型 |
| `FutureProvider` | 提供异步数据 | 网络请求结果 |
| `StreamProvider` | 提供流数据 | 实时数据 |
| `ProxyProvider` | 依赖其他 Provider | 组合多个状态 |

```dart
// FutureProvider 示例
FutureProvider<User>(
  create: (_) => fetchUser(),
  initialData: null,
  child: const UserPage(),
)

// StreamProvider 示例
StreamProvider<int>(
  create: (_) => Stream.periodic(Duration(seconds: 1), (i) => i),
  initialData: 0,
  child: const TimerPage(),
)

// ProxyProvider 示例（依赖其他 Provider）
ProxyProvider<ApiService, UserRepository>(
  update: (_, api, __) => UserRepository(api),
  child: const MyApp(),
)
```

### 11.3.6 Provider 的内部原理

```
Provider 本质：InheritedWidget + InheritedNotifier

┌─────────────────────────────────────────────────────────────┐
│  ChangeNotifierProvider                                     │
│       │                                                     │
│       ├── 创建 InheritedProvider（继承自 InheritedWidget）   │
│       │                                                     │
│       ├── 监听 ChangeNotifier.notifyListeners()             │
│       │                                                     │
│       └── 触发 updateShouldNotify → 依赖者重建              │
└─────────────────────────────────────────────────────────────┘
```

---

## 11.4 其他状态管理框架简介

### 11.4.1 Bloc（Business Logic Component）

**核心思想**：事件驱动 + 单向数据流

```
┌─────────────────────────────────────────────────────────────┐
│                      Bloc 架构                              │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│   UI ──→ Event ──→ Bloc ──→ State ──→ UI                   │
│                      │                                      │
│                   业务逻辑                                   │
│                                                             │
│  用户点击    发送事件   处理事件    产生新状态   UI 更新       │
│  按钮       Increment   count++    count: 1    显示 "1"    │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

**基本用法**：

```dart
// 1. 定义 Event
abstract class CounterEvent {}
class IncrementEvent extends CounterEvent {}
class DecrementEvent extends CounterEvent {}

// 2. 定义 State
class CounterState {
  final int count;
  const CounterState(this.count);
}

// 3. 定义 Bloc
class CounterBloc extends Bloc<CounterEvent, CounterState> {
  CounterBloc() : super(const CounterState(0)) {
    on<IncrementEvent>((event, emit) {
      emit(CounterState(state.count + 1));
    });
    on<DecrementEvent>((event, emit) {
      emit(CounterState(state.count - 1));
    });
  }
}

// 4. 使用
BlocProvider(
  create: (_) => CounterBloc(),
  child: BlocBuilder<CounterBloc, CounterState>(
    builder: (context, state) {
      return Text('${state.count}');
    },
  ),
)

// 5. 发送事件
context.read<CounterBloc>().add(IncrementEvent());
```

**为什么 Bloc 可以让 StatefulWidget 变成 StatelessWidget？**

```
┌─────────────────────────────────────────────────────────────┐
│          StatefulWidget 的状态管理方式                       │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  class CounterPage extends StatefulWidget {                 │
│    State createState() => _CounterPageState();              │
│  }                                                          │
│                                                             │
│  class _CounterPageState extends State<CounterPage> {       │
│    int _count = 0;  // ← 状态在 Widget 内部                  │
│                                                             │
│    void _increment() {                                      │
│      setState(() => _count++);  // ← 手动触发重建            │
│    }                                                        │
│                                                             │
│    Widget build(context) {                                  │
│      return Text('$_count');                                │
│    }                                                        │
│  }                                                          │
│                                                             │
│  问题：状态、业务逻辑、UI 全部耦合在一起                       │
│                                                             │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│              Bloc 的状态管理方式                             │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  // 状态和逻辑在 Bloc 中（与 UI 分离）                        │
│  class CounterBloc extends Bloc<Event, State> { ... }       │
│                                                             │
│  // UI 是纯净的 StatelessWidget                              │
│  class CounterPage extends StatelessWidget {                │
│    Widget build(context) {                                  │
│      return BlocBuilder<CounterBloc, CounterState>(         │
│        builder: (context, state) {                          │
│          return Text('${state.count}');                     │
│        },                                                   │
│      );                                                     │
│    }                                                        │
│  }                                                          │
│                                                             │
│  原理：                                                      │
│  • 状态存储在 Bloc 中，不在 Widget 中                         │
│  • BlocBuilder 内部使用 StreamBuilder 监听状态变化            │
│  • 状态变化时，BlocBuilder 触发 builder 重建                  │
│  • Widget 本身不持有状态，所以可以是 StatelessWidget          │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

**核心原理**：

```dart
// BlocBuilder 的简化实现
class BlocBuilder<B extends Bloc, S> extends StatefulWidget {
  final Widget Function(BuildContext, S) builder;

  @override
  State createState() => _BlocBuilderState<B, S>();
}

class _BlocBuilderState<B extends Bloc, S> extends State<BlocBuilder<B, S>> {
  late S _state;
  StreamSubscription? _subscription;

  @override
  void initState() {
    super.initState();
    final bloc = context.read<B>();
    _state = bloc.state;

    // 监听 Bloc 的状态流
    _subscription = bloc.stream.listen((state) {
      setState(() => _state = state);  // 状态变化时触发重建
    });
  }

  @override
  Widget build(BuildContext context) {
    return widget.builder(context, _state);  // 调用外部的 builder
  }
}
```

**本质**：BlocBuilder 是一个 StatefulWidget，它内部监听 Bloc 的状态流，代替你管理 setState。你写的 Widget 是 StatelessWidget，但 BlocBuilder 帮你处理了状态更新。

### 11.4.2 Riverpod

**核心思想**：Provider 的进化版，解决 Provider 的痛点

```dart
// Provider 的问题
context.read<CounterModel>();  // 需要 context，不能在 initState 中用
                                // 运行时才能发现类型错误

// Riverpod 的解决方案
final counterProvider = StateNotifierProvider<CounterNotifier, int>((ref) {
  return CounterNotifier();
});

// 使用：无需 context
class CounterPage extends ConsumerWidget {
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final count = ref.watch(counterProvider);
    return Text('$count');
  }
}
```

**Riverpod vs Provider**：

| 特性 | Provider | Riverpod |
|-----|----------|----------|
| 依赖 Context | ✅ 需要 | ❌ 不需要 |
| 类型安全 | 运行时检查 | 编译时检查 |
| Provider 组合 | ProxyProvider（复杂） | ref.watch（简单） |
| 测试便利性 | 一般 | 很好（可 override） |
| 学习曲线 | 低 | 中 |

**使用方式**:
① 创建一个 全局 final 的 Provider 实例 来存储 状态/数据，传入一个 初始化状态的方法。
② 使用 ProviderScope 包裹 MyApp 实例。
③ 需要用到状态的 Widget 继承 ConsumerWidget，它的 `build()` 会提供一个 WidgetRef 类型的参数。
④ 需要 读取状态值，调用 ref.watch(xxxProvider) 来获取，状态值改变，会触发 UI 更新。
⑤ 需要 修改状态值，调用 ref.read(xxxProvider.notifier).state = xxx

### 11.4.3 GetX

**核心思想**：简单、响应式、全家桶

```dart
// 1. 定义 Controller
class CounterController extends GetxController {
  var count = 0.obs;  // .obs 使其响应式

  void increment() => count++;
}

// 2. 使用（无需 Provider 包裹）
class CounterPage extends StatelessWidget {
  final controller = Get.put(CounterController());

  @override
  Widget build(BuildContext context) {
    return Obx(() => Text('${controller.count}'));
  }
}

// 3. 跨页面获取
Get.find<CounterController>().increment();
```

**优点**：API 简洁，上手快，全家桶（路由、依赖注入、国际化）
**缺点**：过于魔法，隐藏了太多细节，大型项目可维护性存疑

### 11.4.4 Redux

**核心思想**：单一数据源 + 纯函数 + 不可变状态

```dart
// 1. State
class AppState {
  final int count;
  AppState(this.count);
}

// 2. Action
class IncrementAction {}

// 3. Reducer（纯函数）
AppState reducer(AppState state, dynamic action) {
  if (action is IncrementAction) {
    return AppState(state.count + 1);
  }
  return state;
}

// 4. Store
final store = Store<AppState>(reducer, initialState: AppState(0));

// 5. 使用
StoreProvider(
  store: store,
  child: StoreConnector<AppState, int>(
    converter: (store) => store.state.count,
    builder: (context, count) => Text('$count'),
  ),
)
```

**适用场景**：超大型应用，需要时间旅行调试、状态序列化

### 11.4.5 MobX

**核心思想**：响应式编程，自动追踪依赖

```dart
// 1. 定义 Store（需要代码生成）
part 'counter_store.g.dart';

class CounterStore = _CounterStore with _$CounterStore;

abstract class _CounterStore with Store {
  @observable
  int count = 0;

  @action
  void increment() => count++;
}

// 2. 使用
Observer(
  builder: (_) => Text('${store.count}'),
)
```

**特点**：自动追踪依赖，无需手动订阅，但需要代码生成

---

## 11.5 框架选型建议

### 11.5.1 决策树

```
┌─────────────────────────────────────────────────────────────┐
│                    状态管理选型决策树                         │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  是否只是单个 Widget 的局部状态？                             │
│     │                                                       │
│     ├── 是 ──→ setState（足够了）                            │
│     │                                                       │
│     └── 否 ──→ 需要跨组件共享吗？                             │
│                   │                                         │
│                   ├── 是 ──→ 项目规模？                      │
│                   │            │                            │
│                   │            ├── 小型 ──→ Provider        │
│                   │            │                            │
│                   │            ├── 中型 ──→ Provider/Riverpod│
│                   │            │                            │
│                   │            └── 大型 ──→ Bloc/Riverpod   │
│                   │                                         │
│                   └── 否 ──→ 考虑是否需要状态管理              │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 11.5.2 各框架最佳适用场景

| 框架 | 最佳场景 | 不推荐场景 |
|-----|---------|-----------|
| **setState** | 表单、动画、Tab 切换 | 跨页面状态 |
| **Provider** | 中小型应用、Flutter 入门 | 复杂异步流程 |
| **Bloc** | 大型应用、团队协作、复杂业务 | 简单应用（过度设计） |
| **Riverpod** | 需要测试、依赖注入场景 | 新手入门（概念多） |
| **GetX** | 快速原型、个人项目 | 大型团队项目 |
| **Redux** | 超大型应用、需要时间旅行 | 中小型应用 |

### 11.5.3 与 Android 状态管理对比

| Flutter | Android | 说明 |
|---------|---------|------|
| setState | 直接修改 View | 最简单，局部状态 |
| Provider | Hilt + ViewModel | 依赖注入 + 状态管理 |
| Bloc | MVI 架构 | 事件驱动，单向数据流 |
| Riverpod | Koin + StateFlow | 依赖注入 + 响应式 |
| GetX | - | Flutter 特有 |
| Redux | Redux on Android | 单一数据源 |

---

`★ Insight ─────────────────────────────────────`
1. **状态分类是选型的起点** - 短暂状态用 setState，应用状态用框架
2. **InheritedWidget 是基石** - 理解它才能理解所有状态管理框架的原理
3. **Provider 是官方推荐** - 简单场景首选，平衡了易用性和功能性
4. **Bloc 的核心价值是分离** - 状态和逻辑从 Widget 中抽离，Widget 变成纯 UI
5. **没有银弹** - 根据项目规模、团队背景、复杂度选择合适的框架
`─────────────────────────────────────────────────`
