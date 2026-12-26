---
title: StatelessWidget 与 StatefulWidget
description: 对照生命周期与状态变化，判断数据应该放在哪里。
date: 2025-12-14T17:13:02+08:00
book: /tech-notes/cross-platform/flutter/Flutter笔记
chapter: 6
---

# StatelessWidget 与 StatefulWidget {#六、statelesswidget-与-statefulwidget}

> 这是 Flutter 开发的核心基础，理解这两种 Widget 的区别和使用场景至关重要。

## 6.1 StatelessWidget 详解

### 6.1.1 什么是 StatelessWidget

**定义：** StatelessWidget 是**不可变的**（immutable）Widget，一旦创建就不会改变。

**核心特点：**
- 没有内部状态（State）
- build 方法只会在以下情况被调用：
  1. Widget 第一次插入到树中
  2. 父 Widget 改变导致子 Widget 重建
  3. 依赖的 InheritedWidget 改变
- 所有成员变量必须是 `final`

**类比 Android：**
- 类似于 Android 中的纯展示型 View（如固定的 TextView、ImageView）
- 但不同的是，StatelessWidget 会在父组件变化时重建

### 6.1.2 StatelessWidget 结构

```dart
class MyWidget extends StatelessWidget {
  // 所有成员变量必须是 final
  final String title;
  final int count;

  // 构造函数
  const MyWidget({
    super.key,  // 传递 key 给父类
    required this.title,
    this.count = 0,
  });

  // build 方法：描述 UI 应该长什么样
  @override
  Widget build(BuildContext context) {
    return Text('$title: $count');
  }
}
```

**关键点：**
1. **继承 StatelessWidget**
2. **所有字段都是 final** - 保证不可变性
3. **实现 build 方法** - 返回 Widget 树
4. **构造函数使用 const** - 提升性能（编译时常量）

### 6.1.3 实际示例：MyApp（参考 flutter_play）

```dart
class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Flutter TV Demo',
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: ColorScheme.fromSeed(seedColor: Colors.deepPurple),
      ),
      home: Scaffold(
        body: Row(
          children: const [
            TVSideBar(),  // 侧边栏组件
            Expanded(
              child: Center(
                child: Text(
                  '主内容区域',
                  style: TextStyle(fontSize: 24),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
```

**分析：**
- `MyApp` 作为应用的根 Widget，不需要状态变化
- 配置信息（theme、title）是固定的
- 子组件（TVSideBar）虽然有状态，但不影响 MyApp 本身

### 6.1.4 使用场景

**适合使用 StatelessWidget 的情况：**
- ✅ 纯展示型组件（如静态文本、图标、图片）
- ✅ 配置型组件（如 MaterialApp、Theme）
- ✅ 布局容器（如 Container、Row、Column）
- ✅ 只依赖父组件传入参数的组件

**示例：**
```dart
// ✅ 好的示例：纯展示组件
class UserAvatar extends StatelessWidget {
  final String imageUrl;
  final double size;

  const UserAvatar({
    super.key,
    required this.imageUrl,
    this.size = 50,
  });

  @override
  Widget build(BuildContext context) {
    return CircleAvatar(
      radius: size / 2,
      backgroundImage: NetworkImage(imageUrl),
    );
  }
}
```

### 6.1.5 生命周期

StatelessWidget 的生命周期非常简单：

```
创建 Widget 实例
    ↓
调用 build() 方法
    ↓
Widget 树插入到屏幕
    ↓
（父组件更新时）重新调用 build()
    ↓
Widget 从树中移除
```

**注意：** StatelessWidget 没有 `initState`、`dispose` 等方法，因为它没有状态需要管理。

---

## 6.2 StatefulWidget 详解

### 6.2.1 什么是 StatefulWidget

**定义：** StatefulWidget 是**可变的** Widget，拥有可以改变的内部状态（State）。

**核心特点：**
- 有内部状态（State）
- State 对象跨帧保存（Widget 重建时 State 不变）
- 通过 `setState()` 触发 UI 更新
- Widget 本身仍然是 immutable，变化的是 State

**类比 Android：**
- 类似于 Android 中的 Activity 或 Fragment
- 有自己的生命周期（onCreate、onResume、onPause、onDestroy）
- 可以保存和更新状态

### 6.2.2 StatefulWidget 结构

StatefulWidget 由**两个类**组成：

1. **StatefulWidget 类** - 不可变的配置信息
2. **State 类** - 可变的状态和逻辑

```dart
// 1. StatefulWidget 类
class CounterWidget extends StatefulWidget {
  final String title;  // 配置信息（不可变）

  const CounterWidget({
    super.key,
    required this.title,
  });

  // 创建 State 对象
  @override
  State<CounterWidget> createState() => _CounterWidgetState();
}

// 2. State 类（私有类）
class _CounterWidgetState extends State<CounterWidget> {
  int _counter = 0;  // 状态（可变）

  void _incrementCounter() {
    setState(() {
      _counter++;  // 修改状态
    });
  }

  @override
  Widget build(BuildContext context) {
    // 通过 widget.title 访问 StatefulWidget 的属性
    return Column(
      children: [
        Text(widget.title),
        Text('Count: $_counter'),
        ElevatedButton(
          onPressed: _incrementCounter,
          child: Text('Increment'),
        ),
      ],
    );
  }
}
```

**关键点：**
1. **StatefulWidget** 只负责创建 State 对象
2. **State** 持有可变状态和业务逻辑
3. **widget** 属性用于访问 StatefulWidget 的配置
4. **setState()** 通知 Flutter 重新调用 `build()`

### 6.2.3 实际示例：TVSideBar（参考 flutter_play）

```dart
class TVSideBar extends StatefulWidget {
  const TVSideBar({super.key});

  @override
  State<TVSideBar> createState() => _TVSideBarState();
}

class _TVSideBarState extends State<TVSideBar> {
  // 状态变量
  int _selectedIndex = 0;      // 当前选中的菜单项
  bool _isExpanded = false;    // 侧边栏是否展开
  bool _hasFocusInside = false;  // 侧边栏是否有焦点

  final List<SideBarItem> _items = const [
    SideBarItem(Icons.home, '首页', Colors.blue),
    SideBarItem(Icons.explore, '发现', Colors.green),
    SideBarItem(Icons.video_library, '视频', Colors.orange),
    SideBarItem(Icons.settings, '设置', Colors.purple),
    SideBarItem(Icons.person, '我的', Colors.red),
  ];

  @override
  Widget build(BuildContext context) {
    return FocusScope(
      onFocusChange: (hasFocus) {
        // 焦点变化时更新状态
        setState(() {
          _hasFocusInside = hasFocus;
          _isExpanded = hasFocus;
        });
      },
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 250),
        width: _isExpanded ? 240 : 80,  // 根据状态动态改变宽度
        // ...其他代码
      ),
    );
  }
}
```

**分析：**
- `_selectedIndex`、`_isExpanded` 等状态会随用户交互改变
- 通过 `setState()` 触发 UI 更新（宽度变化、选中状态变化）
- State 对象跨帧保存，即使 Widget 重建，状态也不会丢失

### 6.2.4 State 生命周期

StatefulWidget 的生命周期比 StatelessWidget 复杂得多：

```
┌──────────────────────────────────────┐
│  createState()                       │  ← StatefulWidget 创建 State 对象
└──────────────────────────────────────┘
                ↓
┌──────────────────────────────────────┐
│  initState()                         │  ← State 初始化（只调用一次）
└──────────────────────────────────────┘
                ↓
┌──────────────────────────────────────┐
│  didChangeDependencies()             │  ← 依赖的 InheritedWidget 改变
└──────────────────────────────────────┘
                ↓
┌──────────────────────────────────────┐
│  build()                             │  ← 构建 UI
└──────────────────────────────────────┘
                ↓
        ┌───────────────┐
        │  setState()   │  ← 触发重建
        └───────────────┘
                ↓
┌──────────────────────────────────────┐
│  didUpdateWidget()                   │  ← 父 Widget 重建导致配置改变
└──────────────────────────────────────┘
                ↓
┌──────────────────────────────────────┐
│  deactivate()                        │  ← Widget 从树中移除
└──────────────────────────────────────┘
                ↓
┌──────────────────────────────────────┐
│  dispose()                           │  ← State 对象销毁（只调用一次）
└──────────────────────────────────────┘
```

**详细说明：**

| 生命周期方法 | 调用时机 | 用途 | 对应 Android |
|------------|---------|------|-------------|
| `createState()` | StatefulWidget 创建时 | 创建 State 对象 | - |
| `initState()` | State 对象插入树时（只调用一次） | 初始化状态、订阅 Stream、添加监听器 | `onCreate()` |
| `didChangeDependencies()` | initState 后、依赖变化时 | 响应依赖的 InheritedWidget 变化 | - |
| `build()` | State 插入树后、setState 后、父 Widget 重建后 | 构建 UI | `onDraw()` |
| `didUpdateWidget()` | 父 Widget 重建导致配置改变 | 比较新旧配置，必要时更新状态 | `onConfigurationChanged()` |
| `setState()` | 开发者手动调用 | 通知 Flutter 状态已改变，触发 build() | `invalidate()` |
| `deactivate()` | Widget 从树中移除时 | 清理工作 | - |
| `dispose()` | State 对象销毁时（只调用一次） | 释放资源、取消订阅、移除监听器 | `onDestroy()` |

### 6.2.5 生命周期示例

```dart
class LifecycleDemo extends StatefulWidget {
  final String title;

  const LifecycleDemo({super.key, required this.title});

  @override
  State<LifecycleDemo> createState() {
    print('1. createState()');
    return _LifecycleDemoState();
  }
}

class _LifecycleDemoState extends State<LifecycleDemo> {
  int _counter = 0;

  @override
  void initState() {
    super.initState();
    print('2. initState() - 初始化状态');
    // ✅ 适合做的事情：
    // - 初始化状态变量
    // - 订阅 Stream
    // - 添加监听器
    // ❌ 不能做的事情：
    // - 使用 BuildContext（此时还没有）
    // - 调用 setState()
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    print('3. didChangeDependencies() - 依赖改变');
    // ✅ 适合做的事情：
    // - 访问 InheritedWidget
    // - 根据依赖初始化数据
  }

  @override
  Widget build(BuildContext context) {
    print('4. build() - 构建 UI');
    return Column(
      children: [
        Text(widget.title),  // 访问 StatefulWidget 的属性
        Text('Count: $_counter'),
        ElevatedButton(
          onPressed: () {
            setState(() {
              print('5. setState() - 触发重建');
              _counter++;
            });
          },
          child: Text('Increment'),
        ),
      ],
    );
  }

  @override
  void didUpdateWidget(LifecycleDemo oldWidget) {
    super.didUpdateWidget(oldWidget);
    print('6. didUpdateWidget() - 配置改变');
    // 比较新旧配置
    if (widget.title != oldWidget.title) {
      print('   标题改变：${oldWidget.title} -> ${widget.title}');
    }
  }

  @override
  void deactivate() {
    print('7. deactivate() - Widget 从树中移除');
    super.deactivate();
  }

  @override
  void dispose() {
    print('8. dispose() - State 对象销毁');
    // ✅ 适合做的事情：
    // - 取消订阅 Stream
    // - 移除监听器
    // - 释放资源（如 TextEditingController）
    super.dispose();
  }
}
```

**运行输出：**
```
1. createState()
2. initState()
3. didChangeDependencies()
4. build()
[用户点击按钮]
5. setState()
4. build()
[父 Widget 重建导致配置改变]
6. didUpdateWidget()
4. build()
[Widget 从树中移除]
7. deactivate()
8. dispose()
```

### 6.2.6 setState() 的工作原理

**核心作用：** 通知 Flutter 框架状态已经改变，需要重新调用 `build()` 方法。

**正确使用：**
```dart
void _incrementCounter() {
  setState(() {
    _counter++;  // 在回调中修改状态
  });
}
```

**错误使用：**
```dart
// ❌ 错误：在 setState 外部修改状态
void _incrementCounter() {
  _counter++;  // 状态改变了，但 UI 不会更新
  setState(() {
    // 回调中没有修改状态
  });
}

// ❌ 错误：在 build 中调用 setState
@override
Widget build(BuildContext context) {
  setState(() {  // 会导致无限循环
    _counter++;
  });
  return Text('$_counter');
}

// ❌ 错误：在 initState 中调用 setState
@override
void initState() {
  super.initState();
  setState(() {  // 此时还没有 build，没必要调用
    _counter = 10;
  });
}
```

**`setState()` 的工作流程：**
```
1. 开发者调用 setState()
    ↓
2. setState() 标记当前 State 为"脏"（dirty）
    ↓
3. Flutter 调度下一帧的重建
    ↓
4. Flutter 调用 build() 方法
    ↓
5. 对比新旧 Widget 树（Diff 算法）
    ↓
6. 只更新变化的部分到屏幕
```

**性能优化提示：**
```dart
// ✅ 只在 setState 回调中修改状态
setState(() {
  _counter++;  // 最小化回调中的代码
});

// ❌ 避免在 setState 回调中执行耗时操作
setState(() {
  _counter++;
  _loadData();  // ❌ 耗时操作应该放在外面
  _processData();  // ❌
});

// ✅ 正确做法
_loadData();
_processData();
setState(() {
  _counter++;  // 只修改状态
});
```

### 6.2.7 使用场景

**适合使用 StatefulWidget 的情况：**
- ✅ 需要响应用户交互（如按钮点击、输入框输入）
- ✅ 需要随时间变化（如动画、倒计时）
- ✅ 需要监听数据变化（如 Stream、Future）
- ✅ 需要管理表单状态
- ✅ 需要保存滚动位置、选中状态等

**示例：**
```dart
// ✅ 好的示例：需要保存选中状态
class CheckboxListItem extends StatefulWidget {
  final String title;
  final ValueChanged<bool>? onChanged;

  const CheckboxListItem({
    super.key,
    required this.title,
    this.onChanged,
  });

  @override
  State<CheckboxListItem> createState() => _CheckboxListItemState();
}

class _CheckboxListItemState extends State<CheckboxListItem> {
  bool _isChecked = false;  // 保存选中状态

  @override
  Widget build(BuildContext context) {
    return CheckboxListTile(
      title: Text(widget.title),
      value: _isChecked,
      onChanged: (value) {
        setState(() {
          _isChecked = value ?? false;
        });
        widget.onChanged?.call(_isChecked);
      },
    );
  }
}
```

---

## 6.3 选择标准

如何判断使用 StatelessWidget 还是 StatefulWidget？

### 6.3.1 决策树

```
是否需要保存状态？
    ├─ 否 → StatelessWidget
    └─ 是 → 状态会改变吗？
            ├─ 否 → StatelessWidget（使用 final 字段）
            └─ 是 → StatefulWidget
```

### 6.3.2 具体判断标准

| 判断标准 | StatelessWidget | StatefulWidget |
|---------|-----------------|----------------|
| **是否有状态** | 无状态 | 有状态 |
| **状态是否改变** | 不改变（或不需要改变） | 需要改变 |
| **是否响应用户交互** | 不响应（或仅触发回调） | 响应并更新 UI |
| **是否依赖时间** | 不依赖 | 依赖（如动画、倒计时） |
| **是否需要生命周期** | 不需要 | 需要（如初始化、清理） |
| **性能** | 更高（无 State 对象） | 稍低（有 State 对象） |

### 6.3.3 实际案例对比

**案例 1：显示用户信息**
```dart
// ✅ 使用 StatelessWidget（数据不变）
class UserInfo extends StatelessWidget {
  final String name;
  final String email;

  const UserInfo({
    super.key,
    required this.name,
    required this.email,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Text('Name: $name'),
        Text('Email: $email'),
      ],
    );
  }
}
```

**案例 2：点赞按钮**
```dart
// ✅ 使用 StatefulWidget（点赞状态会变）
class LikeButton extends StatefulWidget {
  const LikeButton({super.key});

  @override
  State<LikeButton> createState() => _LikeButtonState();
}

class _LikeButtonState extends State<LikeButton> {
  bool _isLiked = false;  // 状态：是否已点赞
  int _likeCount = 0;     // 状态：点赞数

  void _toggleLike() {
    setState(() {
      _isLiked = !_isLiked;
      _likeCount += _isLiked ? 1 : -1;
    });
  }

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        IconButton(
          icon: Icon(
            _isLiked ? Icons.favorite : Icons.favorite_border,
            color: _isLiked ? Colors.red : Colors.grey,
          ),
          onPressed: _toggleLike,
        ),
        Text('$_likeCount'),
      ],
    );
  }
}
```

**案例 3：文本输入框**
```dart
// ✅ 使用 StatefulWidget（需要管理输入状态和焦点）
class CustomTextField extends StatefulWidget {
  final String? hint;
  final ValueChanged<String>? onChanged;

  const CustomTextField({
    super.key,
    this.hint,
    this.onChanged,
  });

  @override
  State<CustomTextField> createState() => _CustomTextFieldState();
}

class _CustomTextFieldState extends State<CustomTextField> {
  late TextEditingController _controller;  // 需要在 dispose 中释放
  late FocusNode _focusNode;               // 需要在 dispose 中释放

  @override
  void initState() {
    super.initState();
    _controller = TextEditingController();
    _focusNode = FocusNode();

    // 监听文本变化
    _controller.addListener(() {
      widget.onChanged?.call(_controller.text);
    });
  }

  @override
  void dispose() {
    _controller.dispose();  // 释放资源
    _focusNode.dispose();   // 释放资源
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return TextField(
      controller: _controller,
      focusNode: _focusNode,
      decoration: InputDecoration(hintText: widget.hint),
    );
  }
}
```

### 6.3.4 常见误区

**误区 1：认为有数据就要用 StatefulWidget**
```dart
// ❌ 错误：数据不变，不需要 StatefulWidget
class UserProfile extends StatefulWidget {
  final User user;
  const UserProfile({super.key, required this.user});

  @override
  State<UserProfile> createState() => _UserProfileState();
}

class _UserProfileState extends State<UserProfile> {
  @override
  Widget build(BuildContext context) {
    return Text(widget.user.name);  // 只显示，不修改
  }
}

// ✅ 正确：使用 StatelessWidget
class UserProfile extends StatelessWidget {
  final User user;
  const UserProfile({super.key, required this.user});

  @override
  Widget build(BuildContext context) {
    return Text(user.name);
  }
}
```

**误区 2：过度使用 StatefulWidget**
```dart
// ❌ 错误：只是触发回调，不需要保存状态
class SubmitButton extends StatefulWidget {
  final VoidCallback onPressed;
  const SubmitButton({super.key, required this.onPressed});

  @override
  State<SubmitButton> createState() => _SubmitButtonState();
}

class _SubmitButtonState extends State<SubmitButton> {
  @override
  Widget build(BuildContext context) {
    return ElevatedButton(
      onPressed: widget.onPressed,  // 只是传递回调
      child: Text('Submit'),
    );
  }
}

// ✅ 正确：使用 StatelessWidget
class SubmitButton extends StatelessWidget {
  final VoidCallback onPressed;
  const SubmitButton({super.key, required this.onPressed});

  @override
  Widget build(BuildContext context) {
    return ElevatedButton(
      onPressed: onPressed,
      child: Text('Submit'),
    );
  }
}
```

**误区 3：在 StatefulWidget 中不使用 late 和 dispose**
```dart
// ❌ 错误：没有释放资源
class _MyWidgetState extends State<MyWidget> {
  TextEditingController controller = TextEditingController();  // 内存泄漏

  @override
  Widget build(BuildContext context) {
    return TextField(controller: controller);
  }
}

// ✅ 正确：使用 late 并在 dispose 中释放
class _MyWidgetState extends State<MyWidget> {
  late TextEditingController _controller;

  @override
  void initState() {
    super.initState();
    _controller = TextEditingController();
  }

  @override
  void dispose() {
    _controller.dispose();  // 释放资源
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return TextField(controller: _controller);
  }
}
```

---

## 6.4 实战：计数器示例深度解析

让我们通过 Flutter 默认生成的计数器示例，深入理解 StatefulWidget 的工作原理。

### 6.4.1 完整代码

```dart
import 'package:flutter/material.dart';

void main() {
  runApp(const MyApp());
}

// 根 Widget（StatelessWidget）
class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Flutter Demo',
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: Colors.deepPurple),
        useMaterial3: true,
      ),
      home: const MyHomePage(title: 'Flutter Demo Home Page'),
    );
  }
}

// 主页（StatefulWidget）
class MyHomePage extends StatefulWidget {
  const MyHomePage({super.key, required this.title});

  final String title;  // 配置信息（不可变）

  @override
  State<MyHomePage> createState() => _MyHomePageState();
}

class _MyHomePageState extends State<MyHomePage> {
  int _counter = 0;  // 状态（可变）

  void _incrementCounter() {
    setState(() {
      _counter++;  // 修改状态，触发重建
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        backgroundColor: Theme.of(context).colorScheme.inversePrimary,
        title: Text(widget.title),  // 访问 StatefulWidget 的配置
      ),
      body: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: <Widget>[
            const Text(
              'You have pushed the button this many times:',
            ),
            Text(
              '$_counter',  // 显示状态
              style: Theme.of(context).textTheme.headlineMedium,
            ),
          ],
        ),
      ),
      floatingActionButton: FloatingActionButton(
        onPressed: _incrementCounter,  // 点击触发状态更新
        tooltip: 'Increment',
        child: const Icon(Icons.add),
      ),
    );
  }
}
```

### 6.4.2 代码分析

**1. 为什么 MyApp 是 StatelessWidget？**
- MyApp 只负责配置应用（主题、标题）
- 这些配置在应用运行期间不会改变
- 不需要响应用户交互

**2. 为什么 MyHomePage 是 StatefulWidget？**
- 需要保存计数器的值（`_counter`）
- 计数器会随用户点击而改变
- 需要响应用户交互（按钮点击）

**3. Widget 与 State 的关系**
```
MyHomePage (StatefulWidget)
    ↓ createState()
_MyHomePageState (State)
    ↓ 持有
_counter (状态变量)
```

**4. 点击按钮后发生了什么？**
```
1. 用户点击 FloatingActionButton
    ↓
2. 触发 onPressed 回调 → _incrementCounter()
    ↓
3. 调用 setState(() { _counter++; })
    ↓
4. setState() 标记 State 为"脏"
    ↓
5. Flutter 调度重建
    ↓
6. 调用 build() 方法
    ↓
7. 创建新的 Widget 树（Text('$_counter')）
    ↓
8. Flutter Diff 算法对比新旧 Widget 树
    ↓
9. 只更新变化的部分（计数器文本）到屏幕
```

### 6.4.3 常见问题

**Q1：为什么 `_counter` 前面有下划线？**
- 下划线表示私有变量，只能在当前文件中访问
- 防止外部直接修改状态

**Q2：为什么要通过 `widget.title` 访问 title？**
- `title` 是 `StatefulWidget` 的属性，不是 `State` 的
- `State` 通过 `widget` 属性访问对应的 `StatefulWidget`

**Q3：为什么不直接 `_counter++`，而要用 `setState()`？**
```dart
// ❌ 错误：状态改变了，但 UI 不会更新
void _incrementCounter() {
  _counter++;  // Flutter 不知道状态变了
}

// ✅ 正确：通过 setState 通知 Flutter
void _incrementCounter() {
  setState(() {
    _counter++;  // Flutter 知道状态变了，会重新 build
  });
}
```

**Q4: `build()` 方法会被频繁调用吗？**
- 是的，每次 `setState()` 都会调用 `build()`
- 但不用担心性能问题，因为：
  1. Widget 是轻量级的配置信息
  2. Flutter 只会更新变化的部分（Diff 算法）
  3. 重建 Widget ≠ 重新渲染整个界面

**Q5：为什么不把 `_counter` 放在 `StatefulWidget` 中？**
```dart
// ❌ 错误：StatefulWidget 是不可变的
class MyHomePage extends StatefulWidget {
  int counter = 0;  // 编译错误！必须是 final

  @override
  State<MyHomePage> createState() => _MyHomePageState();
}

// ✅ 正确：状态放在 State 中
class _MyHomePageState extends State<MyHomePage> {
  int _counter = 0;  // 可变状态
}
```

---

## 6.5 最佳实践

### 6.5.1 性能优化

**1. 优先使用 StatelessWidget**
```dart
// ✅ 如果不需要状态，使用 StatelessWidget
class UserAvatar extends StatelessWidget {
  final String imageUrl;
  const UserAvatar({super.key, required this.imageUrl});

  @override
  Widget build(BuildContext context) {
    return CircleAvatar(backgroundImage: NetworkImage(imageUrl));
  }
}
```

**2. 最小化 setState 的影响范围**
```dart
// ❌ 错误：整个页面都会重建
class _MyPageState extends State<MyPage> {
  int _counter = 0;

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        LargeComplexWidget(),  // 不需要更新，但也会重建
        Text('$_counter'),     // 需要更新
        ElevatedButton(
          onPressed: () => setState(() => _counter++),
          child: Text('Increment'),
        ),
      ],
    );
  }
}

// ✅ 正确：把需要更新的部分提取成独立的 StatefulWidget
class _MyPageState extends State<MyPage> {
  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        LargeComplexWidget(),  // 不会重建
        CounterWidget(),        // 只有这个会重建
      ],
    );
  }
}

class CounterWidget extends StatefulWidget {
  @override
  State<CounterWidget> createState() => _CounterWidgetState();
}

class _CounterWidgetState extends State<CounterWidget> {
  int _counter = 0;

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Text('$_counter'),
        ElevatedButton(
          onPressed: () => setState(() => _counter++),
          child: Text('Increment'),
        ),
      ],
    );
  }
}
```

**3. 使用 const 构造函数**
```dart
// ✅ 使用 const 避免不必要的重建
class MyWidget extends StatelessWidget {
  const MyWidget({super.key});  // const 构造函数

  @override
  Widget build(BuildContext context) {
    return const Text('Hello');  // const Widget
  }
}
```

### 6.5.2 资源管理

**1. 及时释放资源**
```dart
class _MyWidgetState extends State<MyWidget> {
  late TextEditingController _controller;
  late StreamSubscription _subscription;

  @override
  void initState() {
    super.initState();
    _controller = TextEditingController();
    _subscription = myStream.listen((data) {
      // 处理数据
    });
  }

  @override
  void dispose() {
    _controller.dispose();      // 释放 Controller
    _subscription.cancel();     // 取消订阅
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return TextField(controller: _controller);
  }
}
```

**2. 常见需要释放的资源**
- `TextEditingController`
- `AnimationController`
- `ScrollController`
- `FocusNode`
- `StreamSubscription`
- `Timer`

### 6.5.3 代码组织

**1. 保持 build 方法简洁**
```dart
// ❌ 错误：build 方法太复杂
@override
Widget build(BuildContext context) {
  return Scaffold(
    appBar: AppBar(
      title: Text('Title'),
      actions: [
        IconButton(icon: Icon(Icons.search), onPressed: () {}),
        IconButton(icon: Icon(Icons.more_vert), onPressed: () {}),
      ],
    ),
    body: Column(
      children: [
        Container(
          padding: EdgeInsets.all(16),
          child: Row(
            children: [
              // ...大量嵌套代码
            ],
          ),
        ),
        // ...更多嵌套代码
      ],
    ),
  );
}

// ✅ 正确：提取成独立方法或 Widget
@override
Widget build(BuildContext context) {
  return Scaffold(
    appBar: _buildAppBar(),
    body: _buildBody(),
  );
}

Widget _buildAppBar() {
  return AppBar(
    title: Text('Title'),
    actions: [
      IconButton(icon: Icon(Icons.search), onPressed: _onSearch),
      IconButton(icon: Icon(Icons.more_vert), onPressed: _onMore),
    ],
  );
}

Widget _buildBody() {
  return Column(
    children: [
      HeaderSection(),  // 提取成独立 Widget
      ContentSection(), // 提取成独立 Widget
    ],
  );
}
```

**2. 合理使用私有方法**
```dart
class _MyWidgetState extends State<MyWidget> {
  // ✅ 以下划线开头表示私有
  int _counter = 0;

  void _incrementCounter() {
    setState(() => _counter++);
  }

  Widget _buildTitle() {
    return Text('Count: $_counter');
  }
}
```

---

`★ Insight ─────────────────────────────────────`
1. **Widget 是配置，State 是状态** - StatefulWidget 本身仍然是不可变的，变化的是其关联的 State 对象
2. **State 跨帧保存** - 即使 Widget 重建，State 对象仍然存在，这就是为什么能保存状态
3. **setState 是性能优化的关键** - 缩小 setState 的影响范围，只重建需要更新的部分
4. **生命周期对应资源管理** - initState 中初始化的资源，必须在 dispose 中释放
`─────────────────────────────────────────────────`
