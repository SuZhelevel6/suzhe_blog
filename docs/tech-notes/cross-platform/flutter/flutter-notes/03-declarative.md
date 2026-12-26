---
title: 从命令式到声明式界面
description: 同一个界面变化，在 Android 和 Flutter 中怎样表达？
date: 2025-12-14T17:13:02+08:00
book: /tech-notes/cross-platform/flutter/Flutter笔记
chapter: 3
---

# 从命令式到声明式界面 {#三、编程范式转变}

## 3.1 声明式 vs 命令式 UI

Flutter 和 Android 采用两种不同的编程风格来完成 UI 编程：

| 编程范式 | 代表框架 | 核心思想 | 形象比喻 |
|---------|---------|---------|---------|
| **命令式** | Android 原生开发 | 主动设置控件属性 | 你让 TA 动 |
| **声明式** | Flutter、Jetpack Compose、SwiftUI | 配置状态和界面关系，自动更新 | TA 自己动 |

### 3.1.1 命令式编程（Android）

**流程：**
1. 在 XML 中定义布局
2. 通过 `findViewById` 获取控件对象
3. 调用控件方法设置属性（如 `setText()`）
4. 数据变化时，手动调用方法更新控件

**示例：**

```xml
<!-- XML 布局 -->
<TextView
    android:id="@+id/textView"
    android:layout_width="wrap_content"
    android:layout_height="wrap_content" />
```

```kotlin
// Kotlin 代码
val textView = findViewById<TextView>(R.id.textView)
textView.text = data.title  // 手动设置

// 数据变化时,需要手动更新
data.title = "新标题"
textView.text = data.title  // 再次手动设置
```

**特点：**
- 需要**持有控件引用**
- 需要**主动调用方法**更新 UI
- UI 更新逻辑分散在代码各处

### 3.1.2 声明式编程（Flutter）

**流程：**
1. 用代码声明 UI 结构
2. 配置数据和界面的关系
3. 数据变化时，**框架自动更新 UI**

**示例：**

```dart
// Flutter 代码
class MyWidget extends StatelessWidget {
  final Data data;

  MyWidget({required this.data});

  @override
  Widget build(BuildContext context) {
    // 直接用数据构建 UI
    return Text(data.title);
  }
}
```

**数据变化时：**

```dart
// StatefulWidget 中
setState(() {
  data.title = "新标题";  // 只需修改数据
});
// Flutter 会自动调用 build() 重新构建 UI
```

**特点：**
- **不需要持有控件引用**
- **不需要手动调用方法**更新 UI
- 只需要**配置数据和 UI 的关系**
- UI 更新逻辑集中在 `build()` 方法中

### 3.1.3 与 DataBinding 的区别

**很多人会问：** "这不就是 MVVM 下的 DataBinding 吗？"

**答：** 不完全一样，声明式 UI 是一种**更强的数据绑定**。

**DataBinding 的局限：**

```xml
<!-- DataBinding 只能绑定属性值 -->
<TextView
    android:text="@{data.title}"
    android:visibility="@{data.isVisible ? View.VISIBLE : View.GONE}" />
```

- 控件本身仍然存在，只是改变了属性
- 不能控制控件是否存在

**声明式 UI 的能力：**

```dart
// Flutter 可以控制控件是否存在
Widget build(BuildContext context) {
  return Column(
    children: [
      Text("固定标题"),
      if (show) Text("条件显示"),  // show 为 false 时,这个 Text 根本不存在
    ],
  );
}
```

**关键区别：**

当 `show` 从 `true` 变成 `false` 时：
- **DataBinding**：`setVisibility(GONE)`，控件还在，只是不可见
- **声明式 UI**：`Text()` 在界面代码中**直接消失**，就像界面关闭又重启了一样

**性能保证：**
- Flutter 并不是真的把界面重启
- 它只会刷新那些**需要刷新的部分**
- 自动更新的效率跟手动更新一样高效

## 3.2 响应式编程思维

### 3.2.1 核心思想

**响应式编程（Reactive Programming）**也叫**声明式编程（Declarative Programming）**。

**核心思想：**
> 你不需要手动更新界面，只需要把界面通过代码"声明"好，然后把数据和界面的关系接好，数据更新了界面自然就更新了。

**从代码层面看：**
- **没有 XML 布局**：布局完全由代码完成，所见即所得
- **不操作界面对象**：不需要获取控件引用去赋值和更新
- **只配置关系**：只需配置数据和界面的关系

### 3.2.2 思维转变

**Android 开发者需要转变的思维：**

| ❌ 旧思维（Android） | ✅ 新思维（Flutter） |
|------------------|------------------|
| 获取控件对象 | 不需要控件对象 |
| 调用方法更新界面 | 改变数据触发重建 |
| 持有 View 引用 | 持有 Data 引用 |
| UI 在 XML 中 | UI 在代码中 |

**具体例子：**

```dart
// ❌ 错误思维：想要保存 Widget 引用
class _MyPageState extends State<MyPage> {
  Text myText;  // 错误！不要这样做

  void updateText() {
    myText = Text("新文本");  // 错误！这样没有意义
  }
}

// ✅ 正确思维：保存数据,让 Widget 自动重建
class _MyPageState extends State<MyPage> {
  String myData = "初始文本";  // 保存数据

  void updateText() {
    setState(() {
      myData = "新文本";  // 只改数据
    });
    // Flutter 会自动调用 build(),Text 会用新数据重建
  }

  @override
  Widget build(BuildContext context) {
    return Text(myData);  // 用数据构建 UI
  }
}
```

### 3.2.3 Widget 重建的高效性

**疑问：** "每次都重建 Widget，性能不会很差吗？"

**解答：**

1. **Widget 很轻量**
   - Widget 只是配置信息，创建成本极低
   - 重建 Widget 不等于重新渲染界面

2. **Element 和 RenderObject 会复用**
   - Flutter 会对比新旧 Widget
   - 如果类型相同，复用 Element 和 RenderObject
   - 只更新变化的部分

3. **类比原生 Android**
   ```kotlin
   // Android 中,你也经常这样做:
   textView.text = "文本1"  // 第一次设置
   textView.text = "文本2"  // 第二次设置
   // TextView 对象没有重建,只是更新了内容
   ```

   ```dart
   // Flutter 中:
   Text("文本1")  // 第一次构建
   Text("文本2")  // 第二次构建
   // Text Widget 重建了,但底层 RenderObject 复用了
   ```

### 3.2.4 放弃控件引用的思维

**核心要点：**
> 在 Flutter 中，持有一个 Widget 控件去修改，大部分时候是没意义的。

**原因：**
1. Widget 是 **immutable**（不可变）的
2. 你持有的 Widget 引用，在下一帧可能就失效了
3. 即使你修改了 Widget 的字段（违反 final 约定），也不会触发界面更新

**正确做法：**
- 持有**数据**（Data）
- 通过 `setState()` 触发重建
- 让 Flutter 用新数据创建新 Widget

**示例对比：**

```dart
// ❌ 错误：想要修改 Widget
Text text = Text("旧文本");
text = Text("新文本");  // 这样做没有意义,界面不会更新

// ✅ 正确：修改数据,触发重建
String data = "旧文本";
setState(() {
  data = "新文本";  // 修改数据
});
// build() 会被调用,创建新的 Text("新文本")
```

---

**总结：**

`★ Insight ─────────────────────────────────────`
1. **Widget 是配置不是对象** - 理解这一点是学习 Flutter 的关键，它解释了为什么 Widget 可以频繁重建、为什么嵌套不影响性能
2. **三层架构是核心** - Widget（配置）→ Element（桥梁）→ RenderObject（渲染），Element 持有 State 实现跨帧保存
3. **声明式思维转变** - 从"持有控件引用主动更新"转变为"持有数据引用自动更新"，这是最难也是最重要的思维转变
`─────────────────────────────────────────────────`
