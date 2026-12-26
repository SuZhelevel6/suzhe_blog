---
title: Flutter 布局系统
description: 跟踪约束和尺寸传递，组合常用布局容器。
date: 2025-12-14T17:13:02+08:00
book: /tech-notes/cross-platform/flutter/Flutter笔记
chapter: 8
---

# Flutter 布局系统 {#八、布局系统}

> Flutter 的布局系统基于约束（Constraints），理解约束传递机制是掌握 Flutter 布局的关键。

## 8.1 布局原则

### 8.1.1 核心原则

**Flutter 布局的黄金法则：**
> Constraints go down. Sizes go up. Parent sets position.

翻译：
1. **约束向下传递** - 父组件告诉子组件"你的尺寸限制是什么"
2. **尺寸向上返回** - 子组件告诉父组件"我选择的尺寸是多少"
3. **父组件设置位置** - 父组件决定子组件放在哪里

**图示：**
```
父组件
  ↓ 传递约束（最小/最大宽高）
子组件
  ↓ 返回尺寸（实际宽高）
父组件
  → 设置位置（x, y）
```

### 8.1.2 约束类型

**严格约束（Tight Constraints）：**
- 最小尺寸 = 最大尺寸
- 子组件必须使用这个尺寸
- 例如：`SizedBox(width: 100, height: 100)`

**松散约束（Loose Constraints）：**
- 最小尺寸 = 0
- 最大尺寸 = 某个值
- 子组件可以选择尺寸（在范围内）
- 例如：`Center`

**无界约束（Unbounded Constraints）：**
- 最大尺寸 = 无限大
- 需要子组件自己决定尺寸
- 例如：`ListView`、`SingleChildScrollView`

**示例：**
```dart
// 严格约束
SizedBox(
  width: 100,
  height: 100,
  child: Container(color: Colors.blue),  // 必须是 100x100
)

// 松散约束
Center(
  child: Container(
    width: 50,
    height: 50,
    color: Colors.blue,  // 可以选择 50x50（在约束范围内）
  ),
)

// 无界约束（会报错）
Row(
  children: [
    Container(width: 100, color: Colors.blue),  // ✅ 有明确宽度
    Container(color: Colors.red),               // ❌ 宽度无限大，报错！
  ],
)
```

---

## 8.2 线性布局

### 8.2.1 Row - 水平布局

**基本用法：**
```dart
Row(
  children: [
    Text('左'),
    Text('中'),
    Text('右'),
  ],
)
```

**主轴对齐（MainAxisAlignment）：**
```dart
Row(
  mainAxisAlignment: MainAxisAlignment.start,        // 左对齐（默认）
  mainAxisAlignment: MainAxisAlignment.center,       // 居中
  mainAxisAlignment: MainAxisAlignment.end,          // 右对齐
  mainAxisAlignment: MainAxisAlignment.spaceBetween, // 两端对齐
  mainAxisAlignment: MainAxisAlignment.spaceAround,  // 周围留空
  mainAxisAlignment: MainAxisAlignment.spaceEvenly,  // 均匀分布
  children: [...],
)
```

**交叉轴对齐（CrossAxisAlignment）：**
```dart
Row(
  crossAxisAlignment: CrossAxisAlignment.start,   // 顶部对齐
  crossAxisAlignment: CrossAxisAlignment.center,  // 居中对齐（默认）
  crossAxisAlignment: CrossAxisAlignment.end,     // 底部对齐
  crossAxisAlignment: CrossAxisAlignment.stretch, // 拉伸填充
  children: [...],
)
```

**完整示例：**
```dart
Row(
  mainAxisAlignment: MainAxisAlignment.spaceBetween,
  crossAxisAlignment: CrossAxisAlignment.center,
  children: [
    Container(width: 50, height: 50, color: Colors.red),
    Container(width: 50, height: 100, color: Colors.green),  // 高度不同
    Container(width: 50, height: 75, color: Colors.blue),
  ],
)
```

### 8.2.2 Column - 垂直布局

用法与 Row 完全相同，只是方向垂直。

```dart
Column(
  mainAxisAlignment: MainAxisAlignment.center,
  crossAxisAlignment: CrossAxisAlignment.start,
  children: [
    Text('第一行'),
    Text('第二行'),
    Text('第三行'),
  ],
)
```

**注意：** Column 的主轴是垂直的，交叉轴是水平的（与 Row 相反）。

### 8.2.3 对齐方式对比

**MainAxisAlignment（主轴）：**
```
start:        [A][B][C]___________
center:       ______[A][B][C]_____
end:          ___________[A][B][C]
spaceBetween: [A]______[B]______[C]
spaceAround:  __[A]____[B]____[C]__
spaceEvenly:  ___[A]___[B]___[C]___
```

**CrossAxisAlignment（交叉轴）：**
```
start:
┌─────┐
│ A   │
│ B   │
│ C   │
└─────┘

center:
┌─────┐
│  A  │
│  B  │
│  C  │
└─────┘

end:
┌─────┐
│   A │
│   B │
│   C │
└─────┘

stretch:
┌─────┐
│AAAAA│
│BBBBB│
│CCCCC│
└─────┘
```

### 8.2.4 与 Android LinearLayout 对比

| Flutter Row/Column | Android LinearLayout |
|-------------------|---------------------|
| `mainAxisAlignment` | `gravity` |
| `crossAxisAlignment` | `layout_gravity` |
| `Expanded` | `layout_weight` |
| `mainAxisSize: MainAxisSize.min` | `wrap_content` |
| `mainAxisSize: MainAxisSize.max` | `match_parent` |

**示例对比：**
```dart
// Flutter
Row(
  mainAxisAlignment: MainAxisAlignment.center,
  children: [
    Text('A'),
    Expanded(child: Text('B')),  // 占据剩余空间
    Text('C'),
  ],
)
```

```xml
<!-- Android -->
<LinearLayout
    android:layout_width="match_parent"
    android:layout_height="wrap_content"
    android:gravity="center"
    android:orientation="horizontal">

    <TextView android:text="A" />
    <TextView
        android:text="B"
        android:layout_weight="1" />  <!-- 占据剩余空间 -->
    <TextView android:text="C" />
</LinearLayout>
```

---

## 8.3 层叠布局

### 8.3.1 Stack - 堆叠布局

类似 Android 的 FrameLayout，子元素可以重叠。

**基本用法：**
```dart
Stack(
  children: [
    Container(width: 200, height: 200, color: Colors.red),
    Container(width: 150, height: 150, color: Colors.green),
    Container(width: 100, height: 100, color: Colors.blue),
  ],
)
```

**对齐方式：**
```dart
Stack(
  alignment: Alignment.center,  // 所有子元素居中对齐
  children: [
    Container(width: 200, height: 200, color: Colors.red),
    Container(width: 100, height: 100, color: Colors.blue),
  ],
)
```

### 8.3.2 Positioned - 绝对定位

在 Stack 中使用 Positioned 进行精确定位。

```dart
Stack(
  children: [
    // 背景
    Container(width: 300, height: 300, color: Colors.grey[300]),

    // 左上角
    Positioned(
      left: 10,
      top: 10,
      child: Container(width: 50, height: 50, color: Colors.red),
    ),

    // 右下角
    Positioned(
      right: 10,
      bottom: 10,
      child: Container(width: 50, height: 50, color: Colors.blue),
    ),

    // 占满整个 Stack
    Positioned.fill(
      child: Center(child: Text('居中文本')),
    ),

    // 占满宽度，高度50
    Positioned(
      left: 0,
      right: 0,
      bottom: 0,
      child: Container(
        height: 50,
        color: Colors.black54,
        child: Center(child: Text('底部栏')),
      ),
    ),
  ],
)
```

**实际示例：卡片上的角标**
```dart
Stack(
  children: [
    // 卡片
    Container(
      width: 200,
      height: 200,
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(8),
        boxShadow: [
          BoxShadow(
            color: Colors.grey.withOpacity(0.3),
            blurRadius: 5,
            offset: Offset(0, 2),
          ),
        ],
      ),
      child: Center(child: Text('商品卡片')),
    ),

    // 右上角的"新品"角标
    Positioned(
      right: 0,
      top: 0,
      child: Container(
        padding: EdgeInsets.symmetric(horizontal: 8, vertical: 4),
        decoration: BoxDecoration(
          color: Colors.red,
          borderRadius: BorderRadius.only(
            topRight: Radius.circular(8),
            bottomLeft: Radius.circular(8),
          ),
        ),
        child: Text(
          '新品',
          style: TextStyle(color: Colors.white, fontSize: 12),
        ),
      ),
    ),
  ],
)
```

### 8.3.3 IndexedStack

Stack 的变体，一次只显示一个子元素。

```dart
class TabView extends StatefulWidget {
  @override
  State<TabView> createState() => _TabViewState();
}

class _TabViewState extends State<TabView> {
  int _currentIndex = 0;

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        // 底部导航栏
        BottomNavigationBar(
          currentIndex: _currentIndex,
          onTap: (index) => setState(() => _currentIndex = index),
          items: [
            BottomNavigationBarItem(icon: Icon(Icons.home), label: '首页'),
            BottomNavigationBarItem(icon: Icon(Icons.explore), label: '发现'),
            BottomNavigationBarItem(icon: Icon(Icons.person), label: '我的'),
          ],
        ),

        // 内容区域（使用 IndexedStack 保持状态）
        Expanded(
          child: IndexedStack(
            index: _currentIndex,
            children: [
              HomePage(),     // index 0
              ExplorePage(),  // index 1
              ProfilePage(),  // index 2
            ],
          ),
        ),
      ],
    );
  }
}
```

**IndexedStack vs PageView：**
- `IndexedStack`：切换时**保持状态**，不会重建页面
- `PageView`：切换时**可能重建**页面，但支持滑动手势

---

## 8.4 弹性布局

### 8.4.1 Expanded - 填充剩余空间

在 Row/Column 中使用，占据剩余空间。

```dart
Row(
  children: [
    Container(width: 100, color: Colors.red),    // 固定宽度
    Expanded(
      child: Container(color: Colors.green),     // 占据剩余空间
    ),
    Container(width: 50, color: Colors.blue),    // 固定宽度
  ],
)
```

**flex 属性（按比例分配）：**
```dart
Row(
  children: [
    Expanded(
      flex: 1,  // 占 1 份
      child: Container(color: Colors.red, height: 50),
    ),
    Expanded(
      flex: 2,  // 占 2 份（是第一个的 2 倍宽）
      child: Container(color: Colors.green, height: 50),
    ),
    Expanded(
      flex: 1,  // 占 1 份
      child: Container(color: Colors.blue, height: 50),
    ),
  ],
)
// 结果：红色占 25%，绿色占 50%，蓝色占 25%
```

### 8.4.2 Flexible - 灵活布局

与 Expanded 类似，但子元素可以小于分配的空间。

```dart
Row(
  children: [
    Flexible(
      flex: 1,
      child: Container(
        width: 50,  // 实际宽度可以小于分配的空间
        color: Colors.red,
        height: 50,
      ),
    ),
    Flexible(
      flex: 2,
      child: Container(color: Colors.green, height: 50),
    ),
  ],
)
```

**Expanded vs Flexible：**

| 特性 | Expanded | Flexible |
|-----|----------|----------|
| **是否必须填满** | 是 | 否（可以小于分配空间） |
| **fit 属性** | `FlexFit.tight`（默认） | `FlexFit.loose`（默认） |
| **使用场景** | 需要填满剩余空间 | 需要弹性伸缩 |

**示例：**
```dart
Row(
  children: [
    // Expanded 会强制填满
    Expanded(
      child: Container(
        width: 10,  // 这个宽度会被忽略
        color: Colors.red,
        height: 50,
      ),
    ),

    // Flexible 可以小于分配空间
    Flexible(
      child: Container(
        width: 10,  // 这个宽度会被采用
        color: Colors.blue,
        height: 50,
      ),
    ),
  ],
)
```

### 8.4.3 Spacer - 间隔

Spacer 是 Expanded 的简化版，用于创建空白间隔。

```dart
Row(
  children: [
    Text('左'),
    Spacer(),  // 占据所有剩余空间
    Text('右'),
  ],
)

// 等价于
Row(
  children: [
    Text('左'),
    Expanded(child: SizedBox()),  // Spacer 的本质
    Text('右'),
  ],
)
```

**flex 参数：**
```dart
Row(
  children: [
    Text('A'),
    Spacer(flex: 1),  // 占 1 份
    Text('B'),
    Spacer(flex: 2),  // 占 2 份
    Text('C'),
  ],
)
```

---

## 8.5 约束布局

### 8.5.1 ConstrainedBox - 添加约束

为子组件添加额外的约束。

```dart
ConstrainedBox(
  constraints: BoxConstraints(
    minWidth: 100,   // 最小宽度
    maxWidth: 200,   // 最大宽度
    minHeight: 50,   // 最小高度
    maxHeight: 100,  // 最大高度
  ),
  child: Container(color: Colors.blue),
)
```

**常用约束：**
```dart
// 设置最小宽高
BoxConstraints(minWidth: 100, minHeight: 100)

// 设置最大宽高
BoxConstraints(maxWidth: 200, maxHeight: 200)

// 设置严格约束
BoxConstraints.tight(Size(100, 100))  // 必须是 100x100

// 设置松散约束
BoxConstraints.loose(Size(100, 100))  // 最大是 100x100

// 设置宽度约束
BoxConstraints.tightForFinite(width: 100)
```

### 8.5.2 UnconstrainedBox - 移除约束

移除父组件的约束，让子组件使用自己的尺寸。

```dart
Container(
  width: 200,
  height: 200,
  color: Colors.grey,
  child: UnconstrainedBox(
    child: Container(
      width: 300,  // 超出父组件尺寸（会溢出）
      height: 100,
      color: Colors.red,
    ),
  ),
)
```

**使用场景：** 当需要子组件不受父组件约束限制时（但可能溢出）。

### 8.5.3 AspectRatio - 宽高比

保持子组件的宽高比。

```dart
AspectRatio(
  aspectRatio: 16 / 9,  // 宽高比 16:9
  child: Container(color: Colors.blue),
)
```

**实际示例：视频播放器占位**
```dart
Container(
  width: double.infinity,
  child: AspectRatio(
    aspectRatio: 16 / 9,
    child: Container(
      color: Colors.black,
      child: Center(
        child: Icon(Icons.play_circle_outline, size: 64, color: Colors.white),
      ),
    ),
  ),
)
```

### 8.5.4 FractionallySizedBox - 百分比尺寸

根据父组件的尺寸按百分比设置子组件尺寸。

```dart
FractionallySizedBox(
  widthFactor: 0.5,   // 宽度是父组件的 50%
  heightFactor: 0.3,  // 高度是父组件的 30%
  child: Container(color: Colors.blue),
)
```

---

## 8.6 常见布局问题与解决方案

### 8.6.1 溢出错误（Overflow）

**问题：**
```dart
// ❌ 错误：Row 中的内容太多，溢出
Row(
  children: [
    Container(width: 200, color: Colors.red),
    Container(width: 200, color: Colors.green),
    Container(width: 200, color: Colors.blue),
  ],
)
```

**解决方案 1：使用 Expanded**
```dart
Row(
  children: [
    Expanded(child: Container(color: Colors.red)),
    Expanded(child: Container(color: Colors.green)),
    Expanded(child: Container(color: Colors.blue)),
  ],
)
```

**解决方案 2：使用 SingleChildScrollView**
```dart
SingleChildScrollView(
  scrollDirection: Axis.horizontal,
  child: Row(
    children: [
      Container(width: 200, color: Colors.red),
      Container(width: 200, color: Colors.green),
      Container(width: 200, color: Colors.blue),
    ],
  ),
)
```

### 8.6.2 无限高度/宽度错误

**问题：**
```dart
// ❌ 错误：ListView 在 Column 中没有明确高度
Column(
  children: [
    Text('标题'),
    ListView(  // 错误！ListView 需要明确高度
      children: [...],
    ),
  ],
)
```

**解决方案 1：使用 Expanded**
```dart
Column(
  children: [
    Text('标题'),
    Expanded(
      child: ListView(children: [...]),
    ),
  ],
)
```

**解决方案 2：使用 SizedBox**
```dart
Column(
  children: [
    Text('标题'),
    SizedBox(
      height: 300,
      child: ListView(children: [...]),
    ),
  ],
)
```

**解决方案 3：使用 shrinkWrap**
```dart
Column(
  children: [
    Text('标题'),
    ListView(
      shrinkWrap: true,        // ListView 自适应高度
      physics: NeverScrollableScrollPhysics(),  // 禁用 ListView 滚动
      children: [...],
    ),
  ],
)
```

### 8.6.3 性能问题

**问题：嵌套过深**
```dart
// ❌ 性能不佳：过度嵌套
Container(
  child: Padding(
    padding: EdgeInsets.all(8),
    child: Center(
      child: Container(
        child: Align(
          alignment: Alignment.center,
          child: Text('过度嵌套'),
        ),
      ),
    ),
  ),
)
```

**解决方案：简化嵌套**
```dart
// ✅ 更好：减少嵌套
Container(
  padding: EdgeInsets.all(8),
  alignment: Alignment.center,
  child: Text('简化后'),
)
```

---

`★ Insight ─────────────────────────────────────`
1. **约束是核心** - 理解"约束向下，尺寸向上，父组件设置位置"是掌握 Flutter 布局的关键
2. **Expanded 和 Flexible 的区别** - Expanded 强制填满，Flexible 可以小于分配空间
3. **Stack 类似 FrameLayout** - 但 Positioned 提供了更强大的定位能力
4. **避免过度嵌套** - Container 已经集成了很多功能，不需要额外嵌套 Padding、Align 等
`─────────────────────────────────────────────────`
