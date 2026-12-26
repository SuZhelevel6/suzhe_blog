---
title: Flutter 常用基础组件
description: 用文本、图片、按钮和输入控件搭建界面。
date: 2025-12-14T17:13:02+08:00
book: /tech-notes/cross-platform/flutter/Flutter笔记
chapter: 7
---

# Flutter 常用基础组件 {#七、常用基础组件}

> Flutter 提供了丰富的内置组件，本章介绍日常开发最常用的基础组件。

## 7.0 Widget 分类体系

在学习具体组件之前，先理解 Flutter Widget 的分类体系，有助于更好地理解各组件的本质。

### 7.0.1 从继承关系分类

```
Widget (抽象基类)
│
├── StatelessWidget          # 无状态组件
│
├── StatefulWidget           # 有状态组件
│
├── ProxyWidget              # 代理组件（不直接渲染）
│   ├── InheritedWidget      # 数据共享
│   └── ParentDataWidget     # 向父级传递布局信息
│
└── RenderObjectWidget       # 渲染组件（创建 RenderObject）
    ├── LeafRenderObjectWidget         # 叶子节点（无子节点）
    ├── SingleChildRenderObjectWidget  # 单子节点
    └── MultiChildRenderObjectWidget   # 多子节点
```

**核心区分：只有 `RenderObjectWidget` 及其子类才会创建 RenderObject。**

### 7.0.2 各类型详解

**1. StatelessWidget（无状态组件）**

特点：配置不变，build 方法的输出只依赖于构造参数。

```dart
class MyLabel extends StatelessWidget {
  final String text;
  const MyLabel({required this.text});

  @override
  Widget build(BuildContext context) {
    return Text(text);  // 组合其他 Widget
  }
}
```

常见例子：Icon、Container、自定义的展示组件

**2. StatefulWidget（有状态组件）**

特点：有可变状态，状态变化时调用 `setState()` 触发重建。

```dart
class Counter extends StatefulWidget {
  @override
  State<Counter> createState() => _CounterState();
}

class _CounterState extends State<Counter> {
  int count = 0;  // 可变状态

  @override
  Widget build(BuildContext context) {
    return TextButton(
      onPressed: () => setState(() => count++),
      child: Text('$count'),
    );
  }
}
```

常见例子：Checkbox、TextField、AnimatedContainer

> **注意**：StatelessWidget 和 StatefulWidget 本身都不创建 RenderObject，它们是"组合型"Widget，通过 build() 方法组合其他 Widget，真正的渲染工作由它们 build 出的 RenderObjectWidget 完成。

**3. ProxyWidget（代理组件）**

不渲染任何内容，只是"代理"传递信息。

**InheritedWidget（数据共享）**：跨层级共享数据，子孙节点可直接访问。

```dart
class ThemeData extends InheritedWidget {
  final Color primaryColor;

  @override
  bool updateShouldNotify(ThemeData oldWidget) {
    return primaryColor != oldWidget.primaryColor;
  }
}

// 子孙节点获取数据
final theme = context.dependOnInheritedWidgetOfExactType<ThemeData>();
```

常见例子：Theme、MediaQuery、Provider（底层基于此）

**ParentDataWidget（布局信息传递）**：子组件向父级 RenderObject 传递布局参数。

```dart
// Positioned 就是 ParentDataWidget
Stack(
  children: [
    Positioned(    // 告诉 Stack 如何定位这个子组件
      left: 10,
      top: 20,
      child: Text('Hello'),
    ),
  ],
)

// Flexible/Expanded 也是
Row(
  children: [
    Expanded(      // 告诉 Row 这个子组件应该扩展
      flex: 2,
      child: Container(),
    ),
  ],
)
```

> **注意**：ParentDataWidget 不创建 RenderObject，但会修改子节点的 parentData。这就是为什么 Positioned 只能用在 Stack 中，Expanded 只能用在 Flex 中。

**4. RenderObjectWidget（渲染组件）**

**这是唯一会创建 RenderObject 的 Widget 类型！**

| 子类 | 特点 | 典型例子 |
|-----|------|---------|
| LeafRenderObjectWidget | 无子节点，自己完成所有渲染 | RichText, RawImage |
| SingleChildRenderObjectWidget | 有且仅有一个 child | SizedBox, Padding, Opacity |
| MultiChildRenderObjectWidget | 有多个 children | Row, Column, Stack |

```dart
// SizedBox 的实现（简化）
class SizedBox extends SingleChildRenderObjectWidget {
  final double? width;
  final double? height;

  @override
  RenderConstrainedBox createRenderObject(BuildContext context) {
    return RenderConstrainedBox(
      additionalConstraints: BoxConstraints.tightFor(
        width: width,
        height: height,
      ),
    );
  }
}
```

### 7.0.3 按功能用途分类

| 分类 | 典型组件 | 说明 |
|-----|---------|------|
| 📦 布局类 | Container, SizedBox, Row, Column, Stack, Padding | 控制子组件的位置和大小 |
| 🎨 绘制类 | DecoratedBox, CustomPaint, ClipRect, Opacity, Transform | 绑制装饰、裁剪、变换 |
| 📝 文本类 | Text, RichText, TextField | 文本显示和输入 |
| 🖼️ 图片类 | Image, Icon | 图片和图标显示 |
| 👆 交互类 | GestureDetector, InkWell, Listener | 手势和点击处理 |
| 📊 数据传递类 | InheritedWidget, Provider | 跨层级数据共享 |

### 7.0.4 组合型 Widget 示例：Container

Container 是一个典型的**组合型 Widget**，它本身不是 RenderObjectWidget：

```dart
// Container 的 build 方法（简化版）
@override
Widget build(BuildContext context) {
  Widget current = child;

  if (padding != null)
    current = Padding(padding: padding!, child: current);      // 渲染型

  if (decoration != null)
    current = DecoratedBox(decoration: decoration!, child: current);  // 渲染型

  if (constraints != null)
    current = ConstrainedBox(constraints: constraints!, child: current);  // 渲染型

  if (transform != null)
    current = Transform(transform: transform!, child: current);  // 渲染型

  return current;
}
```

> **性能提示**：一个 Container 可能产生多个 RenderObject（Padding + DecoratedBox + ...）。性能敏感时建议直接用 SizedBox、Padding 等单一功能 Widget。

### 7.0.5 分类总结表

| 分类 | 是否创建 RenderObject | 典型例子 | 职责 |
|------|----------------------|---------|------|
| StatelessWidget | ❌ | Icon，自定义组件 | 组合其他 Widget |
| StatefulWidget | ❌ | Checkbox, TextField | 组合 + 状态管理 |
| InheritedWidget | ❌ | Theme, MediaQuery | 跨层级数据共享 |
| ParentDataWidget | ❌ | Positioned, Expanded | 传递布局参数给父级 |
| LeafRenderObjectWidget | ✅ | RichText, RawImage | 叶子节点渲染 |
| SingleChildRenderObjectWidget | ✅ | SizedBox, Padding | 单子节点布局/绘制 |
| MultiChildRenderObjectWidget | ✅ | Row, Column, Stack | 多子节点布局 |

---

## 7.1 文本组件

### 7.1.1 Text - 文本显示

**基本用法：**
```dart
Text('Hello, Flutter!')
```

**常用属性：**
```dart
Text(
  '这是一段文本',
  style: TextStyle(
    fontSize: 24.0,           // 字体大小
    fontWeight: FontWeight.bold,  // 字体粗细
    color: Colors.blue,       // 文本颜色
    letterSpacing: 2.0,       // 字符间距
    height: 1.5,              // 行高（倍数）
    decoration: TextDecoration.underline,  // 下划线
    decorationColor: Colors.red,           // 下划线颜色
  ),
  textAlign: TextAlign.center,  // 文本对齐方式
  maxLines: 2,                  // 最大行数
  overflow: TextOverflow.ellipsis,  // 溢出处理（省略号）
)
```

**TextStyle 详解：**

| 属性 | 类型 | 说明 | 示例 |
|-----|------|-----|------|
| `fontSize` | double | 字体大小 | `fontSize: 24` |
| `fontWeight` | FontWeight | 字体粗细 | `FontWeight.bold` |
| `color` | Color | 文本颜色 | `Colors.red` |
| `fontFamily` | String | 字体 | `fontFamily: 'Roboto'` |
| `letterSpacing` | double | 字符间距 | `letterSpacing: 2.0` |
| `wordSpacing` | double | 单词间距 | `wordSpacing: 5.0` |
| `height` | double | 行高（倍数） | `height: 1.5` |
| `decoration` | TextDecoration | 文本装饰 | `TextDecoration.underline` |
| `decorationStyle` | TextDecorationStyle | 装饰样式 | `TextDecorationStyle.dashed` |

**对齐方式：**
```dart
textAlign: TextAlign.left     // 左对齐
textAlign: TextAlign.center   // 居中
textAlign: TextAlign.right    // 右对齐
textAlign: TextAlign.justify  // 两端对齐
```

**溢出处理：**
```dart
overflow: TextOverflow.clip      // 剪切
overflow: TextOverflow.fade      // 渐隐
overflow: TextOverflow.ellipsis  // 省略号（...）
overflow: TextOverflow.visible   // 不处理（可能溢出）
```

**实际示例：**
```dart
// 标题文本
Text(
  '欢迎使用 Flutter',
  style: TextStyle(
    fontSize: 28,
    fontWeight: FontWeight.bold,
    color: Colors.black87,
  ),
)

// 带省略号的长文本
Text(
  '这是一段很长很长很长很长的文本，可能会超出显示范围',
  maxLines: 1,
  overflow: TextOverflow.ellipsis,
)

// 使用主题样式
Text(
  '使用主题样式',
  style: Theme.of(context).textTheme.headlineMedium,
)
```

### 7.1.2 RichText - 富文本

用于在一段文本中显示多种样式。

**基本用法：**
```dart
RichText(
  text: TextSpan(
    text: '普通文本 ',
    style: TextStyle(color: Colors.black, fontSize: 16),
    children: <TextSpan>[
      TextSpan(
        text: '加粗文本 ',
        style: TextStyle(fontWeight: FontWeight.bold),
      ),
      TextSpan(
        text: '红色文本',
        style: TextStyle(color: Colors.red),
      ),
    ],
  ),
)
```

**实际示例：点击跳转的文本**
```dart
RichText(
  text: TextSpan(
    text: '已阅读并同意 ',
    style: TextStyle(color: Colors.black, fontSize: 14),
    children: [
      TextSpan(
        text: '《用户协议》',
        style: TextStyle(color: Colors.blue),
        recognizer: TapGestureRecognizer()
          ..onTap = () {
            print('点击了用户协议');
          },
      ),
      TextSpan(text: ' 和 '),
      TextSpan(
        text: '《隐私政策》',
        style: TextStyle(color: Colors.blue),
        recognizer: TapGestureRecognizer()
          ..onTap = () {
            print('点击了隐私政策');
          },
      ),
    ],
  ),
)
```

### 7.1.3 TextField - 文本输入

用于接收用户输入。

**基本用法：**
```dart
TextField(
  decoration: InputDecoration(
    labelText: '请输入用户名',
    hintText: '用户名',
    prefixIcon: Icon(Icons.person),
  ),
)
```

**常用属性：**
```dart
TextField(
  controller: _controller,         // 控制器（管理输入内容）
  focusNode: _focusNode,           // 焦点节点
  decoration: InputDecoration(
    labelText: '用户名',            // 标签文本
    hintText: '请输入用户名',        // 提示文本
    prefixIcon: Icon(Icons.person), // 前缀图标
    suffixIcon: Icon(Icons.clear),  // 后缀图标
    border: OutlineInputBorder(),   // 边框
  ),
  keyboardType: TextInputType.text,  // 键盘类型
  obscureText: false,                 // 是否隐藏文本（密码）
  maxLines: 1,                        // 最大行数
  maxLength: 20,                      // 最大字符数
  onChanged: (value) {                // 文本变化回调
    print('输入: $value');
  },
  onSubmitted: (value) {              // 提交回调（按回车）
    print('提交: $value');
  },
)
```

**完整示例：登录表单**
```dart
class LoginForm extends StatefulWidget {
  const LoginForm({super.key});

  @override
  State<LoginForm> createState() => _LoginFormState();
}

class _LoginFormState extends State<LoginForm> {
  late TextEditingController _usernameController;
  late TextEditingController _passwordController;

  @override
  void initState() {
    super.initState();
    _usernameController = TextEditingController();
    _passwordController = TextEditingController();
  }

  @override
  void dispose() {
    _usernameController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        // 用户名输入框
        TextField(
          controller: _usernameController,
          decoration: InputDecoration(
            labelText: '用户名',
            hintText: '请输入用户名',
            prefixIcon: Icon(Icons.person),
            border: OutlineInputBorder(),
          ),
        ),
        SizedBox(height: 16),
        // 密码输入框
        TextField(
          controller: _passwordController,
          obscureText: true,  // 隐藏密码
          decoration: InputDecoration(
            labelText: '密码',
            hintText: '请输入密码',
            prefixIcon: Icon(Icons.lock),
            border: OutlineInputBorder(),
          ),
        ),
        SizedBox(height: 24),
        // 登录按钮
        ElevatedButton(
          onPressed: () {
            print('用户名: ${_usernameController.text}');
            print('密码: ${_passwordController.text}');
          },
          child: Text('登录'),
        ),
      ],
    );
  }
}
```

**键盘类型：**
```dart
keyboardType: TextInputType.text          // 普通文本
keyboardType: TextInputType.number        // 数字
keyboardType: TextInputType.phone         // 电话
keyboardType: TextInputType.emailAddress  // 邮箱
keyboardType: TextInputType.url           // URL
keyboardType: TextInputType.multiline     // 多行文本
```

---

## 7.2 按钮组件

Flutter 3.0 后推荐使用新的按钮组件。

### 7.2.1 ElevatedButton - 凸起按钮

**基本用法：**
```dart
ElevatedButton(
  onPressed: () {
    print('按钮被点击');
  },
  child: Text('凸起按钮'),
)
```

**自定义样式：**
```dart
ElevatedButton(
  onPressed: () {},
  style: ElevatedButton.styleFrom(
    foregroundColor: Colors.white,     // 文字颜色
    backgroundColor: Colors.blue,      // 背景颜色
    padding: EdgeInsets.symmetric(horizontal: 32, vertical: 16),
    shape: RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(8),  // 圆角
    ),
    elevation: 5,  // 阴影高度
  ),
  child: Text('自定义按钮'),
)
```

**带图标的按钮：**
```dart
ElevatedButton.icon(
  onPressed: () {},
  icon: Icon(Icons.add),
  label: Text('添加'),
)
```

### 7.2.2 TextButton - 文本按钮

扁平化按钮，没有背景和边框。

```dart
TextButton(
  onPressed: () {},
  child: Text('文本按钮'),
)

// 自定义样式
TextButton(
  onPressed: () {},
  style: TextButton.styleFrom(
    foregroundColor: Colors.blue,
    padding: EdgeInsets.all(16),
  ),
  child: Text('自定义文本按钮'),
)

// 带图标
TextButton.icon(
  onPressed: () {},
  icon: Icon(Icons.edit),
  label: Text('编辑'),
)
```

### 7.2.3 OutlinedButton - 边框按钮

带边框的扁平按钮。

```dart
OutlinedButton(
  onPressed: () {},
  child: Text('边框按钮'),
)

// 自定义样式
OutlinedButton(
  onPressed: () {},
  style: OutlinedButton.styleFrom(
    foregroundColor: Colors.blue,
    side: BorderSide(color: Colors.blue, width: 2),  // 边框
    padding: EdgeInsets.all(16),
    shape: RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(8),
    ),
  ),
  child: Text('自定义边框按钮'),
)

// 带图标
OutlinedButton.icon(
  onPressed: () {},
  icon: Icon(Icons.share),
  label: Text('分享'),
)
```

### 7.2.4 IconButton - 图标按钮

只有图标的按钮。

```dart
IconButton(
  icon: Icon(Icons.favorite),
  color: Colors.red,
  iconSize: 32,
  onPressed: () {
    print('收藏');
  },
)

// 带提示文字
IconButton(
  icon: Icon(Icons.settings),
  tooltip: '设置',  // 长按显示
  onPressed: () {},
)
```

### 7.2.5 FloatingActionButton - 浮动操作按钮

Material Design 风格的圆形浮动按钮。

```dart
FloatingActionButton(
  onPressed: () {},
  child: Icon(Icons.add),
)

// 扩展型（带文字）
FloatingActionButton.extended(
  onPressed: () {},
  icon: Icon(Icons.add),
  label: Text('添加'),
)

// 小尺寸
FloatingActionButton.small(
  onPressed: () {},
  child: Icon(Icons.edit),
)
```

### 7.2.6 按钮状态

**禁用按钮：**
```dart
ElevatedButton(
  onPressed: null,  // 设置为 null 即禁用
  child: Text('禁用按钮'),
)
```

**加载状态按钮：**
```dart
class LoadingButton extends StatefulWidget {
  @override
  State<LoadingButton> createState() => _LoadingButtonState();
}

class _LoadingButtonState extends State<LoadingButton> {
  bool _isLoading = false;

  Future<void> _handlePress() async {
    setState(() => _isLoading = true);
    await Future.delayed(Duration(seconds: 2));  // 模拟网络请求
    setState(() => _isLoading = false);
  }

  @override
  Widget build(BuildContext context) {
    return ElevatedButton(
      onPressed: _isLoading ? null : _handlePress,
      child: _isLoading
          ? SizedBox(
              width: 20,
              height: 20,
              child: CircularProgressIndicator(strokeWidth: 2),
            )
          : Text('提交'),
    );
  }
}
```

---

## 7.3 图片组件

### 7.3.1 Image.asset - 本地图片

**1. 添加图片到项目**

在 `pubspec.yaml` 中声明：
```yaml
flutter:
  assets:
    - assets/images/
```

**2. 使用本地图片**
```dart
Image.asset(
  'assets/images/PaiMon.png',
  width: 100,
  height: 100,
  fit: BoxFit.cover,
)
```

### 7.3.2 Image.network - 网络图片

```dart
Image.network(
  'https://example.com/image.jpg',
  width: 200,
  height: 200,
  fit: BoxFit.cover,
  loadingBuilder: (context, child, loadingProgress) {
    if (loadingProgress == null) return child;
    return Center(
      child: CircularProgressIndicator(
        value: loadingProgress.expectedTotalBytes != null
            ? loadingProgress.cumulativeBytesLoaded /
                loadingProgress.expectedTotalBytes!
            : null,
      ),
    );
  },
  errorBuilder: (context, error, stackTrace) {
    return Icon(Icons.error);
  },
)
```

### 7.3.3 BoxFit 属性

控制图片如何填充容器。

| BoxFit | 说明 | 类比 Android |
|--------|------|-------------|
| `fill` | 拉伸填充，可能变形 | `FIT_XY` |
| `contain` | 完整显示，可能有空白 | `FIT_CENTER` |
| `cover` | 填充容器，可能裁剪 | `CENTER_CROP` |
| `fitWidth` | 宽度填充 | - |
| `fitHeight` | 高度填充 | - |
| `none` | 原始尺寸 | - |
| `scaleDown` | 缩小以适应，不放大 | - |

**示例对比：**
```dart
// 填充（可能变形）
Image.asset('assets/images/PaiMon.png', fit: BoxFit.fill)

// 完整显示（可能有空白）
Image.asset('assets/images/PaiMon.png', fit: BoxFit.contain)

// 填充容器（可能裁剪）
Image.asset('assets/images/PaiMon.png', fit: BoxFit.cover)
```

### 7.3.4 圆形图片

**方法一：ClipOval**
```dart
ClipOval(
  child: Image.network(
    'https://example.com/avatar.jpg',
    width: 100,
    height: 100,
    fit: BoxFit.cover,
  ),
)
```

**方法二：CircleAvatar**
```dart
CircleAvatar(
  radius: 50,
  backgroundImage: NetworkImage('https://example.com/avatar.jpg'),
)

// 带边框
CircleAvatar(
  radius: 52,  // 外圈半径
  backgroundColor: Colors.blue,  // 边框颜色
  child: CircleAvatar(
    radius: 50,  // 内圈半径
    backgroundImage: NetworkImage('https://example.com/avatar.jpg'),
  ),
)
```

### 7.3.5 CachedNetworkImage - 图片缓存

使用 `cached_network_image` 插件实现图片缓存。

**添加依赖：**
```yaml
dependencies:
  cached_network_image: ^3.3.0
```

**使用：**
```dart
CachedNetworkImage(
  imageUrl: 'https://example.com/image.jpg',
  placeholder: (context, url) => CircularProgressIndicator(),
  errorWidget: (context, url, error) => Icon(Icons.error),
  width: 200,
  height: 200,
  fit: BoxFit.cover,
)
```

---

## 7.4 布局组件

### 7.4.1 Container - 容器

最常用的布局组件，类似 Android 的 LinearLayout + FrameLayout 的结合。

**常用属性：**
```dart
Container(
  width: 200,             // 宽度
  height: 100,            // 高度
  padding: EdgeInsets.all(16),        // 内边距
  margin: EdgeInsets.all(8),          // 外边距
  alignment: Alignment.center,        // 子元素对齐方式
  decoration: BoxDecoration(          // 装饰
    color: Colors.blue,               // 背景色
    borderRadius: BorderRadius.circular(8),  // 圆角
    border: Border.all(color: Colors.black, width: 2),  // 边框
    boxShadow: [                      // 阴影
      BoxShadow(
        color: Colors.grey,
        blurRadius: 5,
        offset: Offset(2, 2),
      ),
    ],
  ),
  child: Text('Container'),
)
```

**EdgeInsets 用法：**
```dart
EdgeInsets.all(8)                      // 所有方向 8
EdgeInsets.symmetric(horizontal: 16, vertical: 8)  // 水平 16，垂直 8
EdgeInsets.only(left: 8, top: 16)     // 指定某些方向
EdgeInsets.fromLTRB(8, 16, 8, 16)     // 左上右下
```

**Alignment 用法：**
```dart
Alignment.topLeft       // 左上
Alignment.topCenter     // 顶部居中
Alignment.topRight      // 右上
Alignment.centerLeft    // 左边居中
Alignment.center        // 中心
Alignment.centerRight   // 右边居中
Alignment.bottomLeft    // 左下
Alignment.bottomCenter  // 底部居中
Alignment.bottomRight   // 右下
```

### 7.4.2 Padding - 内边距

单纯添加内边距。

```dart
Padding(
  padding: EdgeInsets.all(16),
  child: Text('Padding'),
)
```

### 7.4.3 Center - 居中

将子元素居中。

```dart
Center(
  child: Text('居中文本'),
)
```

### 7.4.4 Align - 对齐

控制子元素的对齐方式。

```dart
Align(
  alignment: Alignment.bottomRight,
  child: Text('右下角'),
)
```

### 7.4.5 SizedBox - 固定尺寸盒子

**固定尺寸：**
```dart
SizedBox(
  width: 100,
  height: 100,
  child: Container(color: Colors.blue),
)
```

**作为间隔：**
```dart
Column(
  children: [
    Text('第一行'),
    SizedBox(height: 16),  // 垂直间隔
    Text('第二行'),
  ],
)

Row(
  children: [
    Text('左'),
    SizedBox(width: 16),  // 水平间隔
    Text('右'),
  ],
)
```

### 7.4.6 Expanded - 占据剩余空间

在 Row、Column 中占据剩余空间。

```dart
Row(
  children: [
    Text('左侧固定'),
    Expanded(
      child: Container(
        color: Colors.blue,
        child: Text('占据剩余空间'),
      ),
    ),
    Text('右侧固定'),
  ],
)
```

**多个 Expanded（按比例分配）：**
```dart
Row(
  children: [
    Expanded(
      flex: 1,  // 占 1 份
      child: Container(color: Colors.red, height: 50),
    ),
    Expanded(
      flex: 2,  // 占 2 份
      child: Container(color: Colors.blue, height: 50),
    ),
  ],
)
```

### 7.4.7 Flexible - 弹性布局

与 Expanded 类似，但子元素可以小于分配的空间。

```dart
Row(
  children: [
    Flexible(
      flex: 1,
      child: Container(
        color: Colors.red,
        child: Text('可以小于分配空间'),
      ),
    ),
    Flexible(
      flex: 2,
      child: Container(
        color: Colors.blue,
        child: Text('弹性布局'),
      ),
    ),
  ],
)
```

---

## 7.5 列表组件

### 7.5.1 ListView - 列表

**基本用法：**
```dart
ListView(
  children: [
    ListTile(title: Text('Item 1')),
    ListTile(title: Text('Item 2')),
    ListTile(title: Text('Item 3')),
  ],
)
```

**ListView.builder（推荐，性能更好）：**
```dart
ListView.builder(
  itemCount: 100,
  itemBuilder: (context, index) {
    return ListTile(
      leading: CircleAvatar(child: Text('$index')),
      title: Text('Item $index'),
      subtitle: Text('Subtitle $index'),
      trailing: Icon(Icons.arrow_forward_ios),
      onTap: () {
        print('点击了 Item $index');
      },
    );
  },
)
```

**ListView.separated（带分隔线）：**
```dart
ListView.separated(
  itemCount: 20,
  itemBuilder: (context, index) {
    return ListTile(title: Text('Item $index'));
  },
  separatorBuilder: (context, index) {
    return Divider();  // 分隔线
  },
)
```

**水平列表：**
```dart
ListView.builder(
  scrollDirection: Axis.horizontal,  // 水平滚动
  itemCount: 10,
  itemBuilder: (context, index) {
    return Container(
      width: 100,
      margin: EdgeInsets.all(8),
      color: Colors.blue,
      child: Center(child: Text('$index')),
    );
  },
)
```

### 7.5.2 GridView - 网格

**固定列数：**
```dart
GridView.count(
  crossAxisCount: 2,  // 列数
  children: List.generate(20, (index) {
    return Container(
      color: Colors.blue,
      margin: EdgeInsets.all(8),
      child: Center(child: Text('Item $index')),
    );
  }),
)
```

**动态构建：**
```dart
GridView.builder(
  gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
    crossAxisCount: 3,           // 列数
    mainAxisSpacing: 8,          // 主轴间距
    crossAxisSpacing: 8,         // 交叉轴间距
    childAspectRatio: 1.0,       // 宽高比
  ),
  itemCount: 30,
  itemBuilder: (context, index) {
    return Container(
      color: Colors.primaries[index % Colors.primaries.length],
      child: Center(child: Text('$index')),
    );
  },
)
```

### 7.5.3 性能优化

**使用 builder 而不是直接创建列表：**
```dart
// ❌ 错误：一次性创建所有子元素
ListView(
  children: List.generate(1000, (index) => ListTile(title: Text('$index'))),
)

// ✅ 正确：按需创建
ListView.builder(
  itemCount: 1000,
  itemBuilder: (context, index) => ListTile(title: Text('$index')),
)
```

---

`★ Insight ─────────────────────────────────────`
1. **Text 是最基础的组件** - 但通过 TextStyle 可以实现丰富的样式，RichText 可以实现富文本
2. **新按钮组件更规范** - ElevatedButton、TextButton、OutlinedButton 替代了旧的 RaisedButton、FlatButton
3. **Container 是万能容器** - 集合了 padding、margin、decoration、alignment 等功能
4. **ListView.builder 是性能关键** - 懒加载机制，只创建可见的 Item
`─────────────────────────────────────────────────`
