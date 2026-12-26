---
title: Dart 语法基础
description: 从变量、函数和类入手，熟悉 Dart 与常见异步写法。
date: 2025-12-14T17:13:02+08:00
book: /tech-notes/cross-platform/flutter/Flutter笔记
chapter: 4
---

# Dart 语法基础 {#四、dart-语法基础}

> Dart 是 Flutter 的开发语言，对于 Java/Kotlin 开发者来说，Dart 的语法非常容易上手。本节重点介绍 Dart 与 Java/Kotlin 的差异点。

## 4.1 Dart 语言特点

**Dart 与 Java/Kotlin 的相似之处：**
- 面向对象，单继承
- 强类型语言（支持类型推导）
- 支持泛型
- 支持接口（抽象类）
- 支持 mixins（类似 Kotlin 的接口默认实现）

**Dart 的独特之处：**
- **单线程模型**：Dart 采用事件循环机制，类似 JavaScript
- **AOT 和 JIT 双模式**：开发时 JIT 支持热重载，发布时 AOT 编译为机器码
- **一切皆对象**：包括数字、函数、null 都是对象
- **支持顶层函数**：函数可以不属于任何类

## 4.2 变量声明

### 4.2.1 类型推导

```dart
// 使用 var 声明，类型自动推导
var name = "张三";        // 推导为 String
var age = 18;             // 推导为 int
var height = 1.75;        // 推导为 double

// 显式声明类型
String name = "张三";
int age = 18;
double height = 1.75;

// 使用 dynamic 声明动态类型（类似 Object，但可以调用任何方法）
dynamic value = "hello";
value = 123;              // 可以重新赋值为其他类型
```

### 4.2.2 final 和 const

```dart
// final：运行时常量，只能赋值一次
final String name = "张三";
final now = DateTime.now();  // ✅ 可以是运行时计算的值

// const：编译时常量，值必须在编译时确定
const double pi = 3.14159;
const now = DateTime.now();  // ❌ 错误！DateTime.now() 是运行时值

// const 构造函数
const widget = Text("Hello");  // 创建编译时常量对象
```

**对比 Java/Kotlin：**

| Dart | Java | Kotlin | 说明 |
|------|------|--------|------|
| `final` | `final` | `val` | 运行时常量 |
| `const` | `static final` | `const val` | 编译时常量 |

### 4.2.3 空安全（Null Safety）

Dart 2.12 引入了空安全，与 Kotlin 类似：

```dart
// 非空类型（默认）
String name = "张三";     // 不能为 null
name = null;              // ❌ 编译错误

// 可空类型
String? name = "张三";    // 可以为 null
name = null;              // ✅ 正确

// 空值断言（类似 Kotlin 的 !!）
String? name = getName();
print(name!.length);      // 断言 name 不为空

// 空值判断运算符
String? name = getName();
print(name?.length);      // 如果 name 为空，返回 null
print(name ?? "默认值");   // 如果 name 为空，返回默认值

// 空值赋值运算符
String? name;
name ??= "默认值";        // 如果 name 为空，才赋值
```

### 4.2.4 late 延迟初始化

```dart
// late 关键字：延迟初始化非空变量
late String name;

void init() {
  name = "张三";  // 稍后初始化
}

void printName() {
  print(name);    // 使用前必须已初始化，否则运行时错误
}

// 常用场景：在 StatefulWidget 的 initState 中初始化
class _MyWidgetState extends State<MyWidget> {
  late TextEditingController _controller;

  @override
  void initState() {
    super.initState();
    _controller = TextEditingController();
  }
}
```

## 4.3 函数

### 4.3.1 函数声明

```dart
// 标准函数声明
int add(int a, int b) {
  return a + b;
}

// 箭头函数（单表达式函数）
int add(int a, int b) => a + b;

// 顶层函数（不属于任何类）
void main() {
  print("Hello, Dart!");
}

// 类型可以省略（不推荐）
add(a, b) => a + b;
```

### 4.3.2 参数类型

```dart
// 必需参数
void greet(String name) {
  print("Hello, $name!");
}

// 可选位置参数（用 [] 包裹）
void greet(String name, [String? title]) {
  print("Hello, ${title ?? ''} $name!");
}
greet("张三");           // Hello,  张三!
greet("张三", "Mr.");    // Hello, Mr. 张三!

// 可选命名参数（用 {} 包裹）⭐ Flutter 中最常用
void greet({required String name, String? title}) {
  print("Hello, ${title ?? ''} $name!");
}
greet(name: "张三");                    // Hello,  张三!
greet(name: "张三", title: "Mr.");      // Hello, Mr. 张三!

// 默认参数值
void greet({String name = "Guest", String title = ""}) {
  print("Hello, $title $name!");
}
```

**对比：**
- Java 没有命名参数，Flutter 的 Widget 构造函数大量使用命名参数
- Kotlin 有命名参数，语法与 Dart 类似

### 4.3.3 函数作为一等公民

```dart
// 函数可以赋值给变量
var add = (int a, int b) => a + b;
print(add(1, 2));  // 3

// 函数可以作为参数传递
void execute(Function callback) {
  callback();
}
execute(() => print("回调执行"));

// 函数可以作为返回值
Function makeAdder(int addBy) {
  return (int i) => addBy + i;
}
var add2 = makeAdder(2);
print(add2(3));  // 5
```

## 4.4 类与对象

### 4.4.1 类的定义

```dart
class Person {
  // 实例变量
  String name;
  int age;

  // 构造函数（简化写法）
  Person(this.name, this.age);

  // 命名构造函数
  Person.guest() : name = "Guest", age = 0;

  // 实例方法
  void introduce() {
    print("I'm $name, $age years old.");
  }

  // Getter
  bool get isAdult => age >= 18;

  // Setter
  set newAge(int value) {
    if (value >= 0) age = value;
  }
}

// 使用
var person = Person("张三", 25);
var guest = Person.guest();
print(person.isAdult);  // true
```

### 4.4.2 构造函数

```dart
class Point {
  double x;
  double y;

  // 标准构造函数（简化写法）
  Point(this.x, this.y);

  // 命名构造函数
  Point.origin() : x = 0, y = 0;

  // 初始化列表
  Point.fromJson(Map<String, double> json)
      : x = json['x']!,
        y = json['y']! {
    print('Point created');
  }

  // 重定向构造函数
  Point.alongXAxis(double x) : this(x, 0);

  // const 构造函数（用于创建编译时常量）
  const Point.constant(this.x, this.y);
}

// const 构造函数使用
const p1 = Point.constant(1, 2);
const p2 = Point.constant(1, 2);
print(identical(p1, p2));  // true，同一个对象
```

### 4.4.3 继承与接口

```dart
// 继承
class Animal {
  void eat() => print("Eating...");
}

class Dog extends Animal {
  @override
  void eat() {
    super.eat();
    print("Dog is eating");
  }

  void bark() => print("Woof!");
}

// 抽象类（可作为接口使用）
abstract class Flyable {
  void fly();  // 抽象方法
}

class Bird extends Animal implements Flyable {
  @override
  void fly() => print("Flying...");
}

// Mixin（代码复用）
mixin Swimming {
  void swim() => print("Swimming...");
}

class Duck extends Bird with Swimming {
  // Duck 同时拥有 fly() 和 swim()
}
```

### 4.4.4 密封类（Sealed Class）

Dart 3.0 引入了 `sealed` 关键字。密封类的直接子类型需要定义在同一个库中，编译器可以据此检查分支是否覆盖了所有情况。

**核心特性：**
- 密封类自动是抽象类，不能直接实例化
- 所有子类必须在同一文件中定义
- 编译器可以进行**穷尽性检查**（exhaustiveness checking）
- 非常适合实现**代数数据类型**（ADT）和**状态模式**

```dart
// 定义密封类：表示 API 请求的结果状态
sealed class ApiResult<T> {}

// 成功状态
class Success<T> extends ApiResult<T> {
  final T data;
  Success(this.data);
}

// 失败状态
class Error<T> extends ApiResult<T> {
  final String message;
  final int? code;
  Error(this.message, {this.code});
}

// 加载中状态
class Loading<T> extends ApiResult<T> {}

// 使用 sealed class 进行模式匹配
String handleResult(ApiResult<String> result) {
  // 编译器会检查是否处理了所有子类
  return switch (result) {
    Success(data: var data) => 'Success: $data',
    Error(message: var msg) => 'Error: $msg',
    Loading() => 'Loading...',
    // 如果漏掉任何一个子类，编译器会报错！
  };
}

// 使用示例
void main() {
  ApiResult<String> result = Success("数据加载完成");
  print(handleResult(result)); // Success: 数据加载完成

  result = Error("网络错误", code: 404);
  print(handleResult(result)); // Error: 网络错误

  result = Loading();
  print(handleResult(result)); // Loading...
}
```

**与 Kotlin sealed class 对比：**

| 特性 | Dart Sealed Class | Kotlin Sealed Class |
|------|-------------------|---------------------|
| 关键字 | `sealed class` | `sealed class` / `sealed interface` |
| 子类范围 | 必须在同一个文件 | 必须在同一个包（Kotlin 1.5+） |
| 穷尽检查 | ✅ switch 表达式 | ✅ when 表达式 |
| 模式匹配 | ✅ Dart 3.0+ | ✅ 解构声明 |

**实际应用场景：**

1. **UI 状态管理**
```dart
// 定义页面状态
sealed class PageState {}

class Initial extends PageState {}
class Loading extends PageState {}
class Success extends PageState {
  final List<String> items;
  Success(this.items);
}
class Empty extends PageState {}
class Error extends PageState {
  final String message;
  Error(this.message);
}

// 在 Widget 中使用
Widget build(BuildContext context) {
  return switch (pageState) {
    Initial() => Placeholder(),
    Loading() => CircularProgressIndicator(),
    Success(items: var data) => ListView.builder(
      itemCount: data.length,
      itemBuilder: (context, index) => Text(data[index]),
    ),
    Empty() => Text('暂无数据'),
    Error(message: var msg) => Text('错误: $msg'),
  };
}
```

2. **领域模型建模**
```dart
// 支付方式建模
sealed class PaymentMethod {}

class CreditCard extends PaymentMethod {
  final String cardNumber;
  final String cvv;
  CreditCard(this.cardNumber, this.cvv);
}

class Alipay extends PaymentMethod {
  final String account;
  Alipay(this.account);
}

class WechatPay extends PaymentMethod {
  final String openId;
  WechatPay(this.openId);
}

// 处理支付逻辑
void processPayment(PaymentMethod method) {
  switch (method) {
    case CreditCard(cardNumber: var number, cvv: var cvv):
      print('信用卡支付: $number');
    case Alipay(account: var acc):
      print('支付宝支付: $acc');
    case WechatPay(openId: var id):
      print('微信支付: $id');
  }
}
```

3. **事件处理**
```dart
// 用户交互事件
sealed class UserEvent {}

class LoginEvent extends UserEvent {
  final String username;
  final String password;
  LoginEvent(this.username, this.password);
}

class LogoutEvent extends UserEvent {}

class RefreshEvent extends UserEvent {}

// 事件处理器
void handleEvent(UserEvent event) {
  switch (event) {
    case LoginEvent(username: var user, password: var pass):
      // 处理登录
      authenticate(user, pass);
    case LogoutEvent():
      // 处理登出
      clearSession();
    case RefreshEvent():
      // 处理刷新
      refreshData();
  }
}
```

**最佳实践：**

1. **优先使用 sealed class 而非普通继承**，当你有一组固定的子类型时
2. **结合 switch 表达式**使用，充分利用编译器的穷尽性检查
3. **为状态类添加数据**，使用构造函数参数携带状态相关数据
4. **避免在 sealed class 中添加过多逻辑**，保持类的简洁性

**注意事项：**
- Dart 3.0 之前的版本不支持 sealed class
- 在使用 `switch` 时，必须处理所有子类，否则编译错误
- 如果需要添加默认处理，可以使用 `_ => defaultHandler()`

## 4.5 集合类型

### 4.5.1 List（类似 Java 的 ArrayList）

```dart
// 创建 List
var list = [1, 2, 3];
var list2 = <int>[1, 2, 3];  // 显式指定类型
var list3 = List<int>.filled(3, 0);  // [0, 0, 0]

// 常用操作
list.add(4);
list.addAll([5, 6]);
list.remove(1);
list.removeAt(0);
list.insert(0, 0);
list.contains(2);  // true
list.indexOf(2);   // 索引

// 遍历
for (var item in list) {
  print(item);
}

list.forEach((item) => print(item));

// 函数式操作
var doubled = list.map((e) => e * 2).toList();
var evens = list.where((e) => e % 2 == 0).toList();
var sum = list.reduce((a, b) => a + b);

// 展开操作符
var combined = [...list, ...list2];

// 集合 if 和 for
var items = [
  'Item 1',
  if (showSecond) 'Item 2',
  for (var i in list) 'List $i',
];
```

### 4.5.2 Map（类似 Java 的 HashMap）

```dart
// 创建 Map
var map = {'name': '张三', 'age': 25};
var map2 = <String, dynamic>{'name': '张三', 'age': 25};
var map3 = Map<String, int>();

// 常用操作
map['name'] = '李四';        // 添加/修改
map.remove('age');           // 删除
map.containsKey('name');     // 是否包含 key
map.containsValue('张三');    // 是否包含 value

// 遍历
map.forEach((key, value) {
  print('$key: $value');
});

for (var entry in map.entries) {
  print('${entry.key}: ${entry.value}');
}

// 展开操作符
var combined = {...map, ...map2};
```

### 4.5.3 Set（不重复的集合）

```dart
var set = {1, 2, 3};
var set2 = <int>{};
var set3 = Set<int>();

set.add(4);
set.addAll([5, 6]);
set.remove(1);
set.contains(2);

// 集合运算
var union = set.union(set2);        // 并集
var inter = set.intersection(set2); // 交集
var diff = set.difference(set2);    // 差集
```

## 4.6 异步编程

### 4.6.1 Future（类似 Java 的 CompletableFuture）

```dart
// 创建 Future
Future<String> fetchData() {
  return Future.delayed(Duration(seconds: 2), () => "数据");
}

// 使用 then
fetchData().then((data) {
  print(data);
}).catchError((error) {
  print(error);
});

// 使用 async/await（推荐）
Future<void> loadData() async {
  try {
    String data = await fetchData();
    print(data);
  } catch (e) {
    print(e);
  }
}

// 并行执行多个 Future
Future<void> loadAll() async {
  var results = await Future.wait([
    fetchData(),
    fetchData(),
  ]);
  print(results);
}
```

### 4.6.2 Stream（数据流）

```dart
// 创建 Stream
Stream<int> countStream(int max) async* {
  for (int i = 0; i < max; i++) {
    await Future.delayed(Duration(seconds: 1));
    yield i;
  }
}

// 监听 Stream
countStream(5).listen((data) {
  print(data);
});

// 使用 await for
Future<void> printStream() async {
  await for (var value in countStream(5)) {
    print(value);
  }
}
```

## 4.7 Dart 特殊语法

### 4.7.1 级联操作符（..）

```dart
// 级联操作符允许对同一对象连续调用多个方法
var paint = Paint()
  ..color = Colors.blue
  ..strokeWidth = 2.0
  ..style = PaintingStyle.stroke;

// 等价于
var paint = Paint();
paint.color = Colors.blue;
paint.strokeWidth = 2.0;
paint.style = PaintingStyle.stroke;

// 在 Flutter 中的典型应用
Column(
  children: []
    ..add(Text("Item 1"))
    ..add(Text("Item 2"))
    ..addAll([Text("Item 3"), Text("Item 4")]),
)
```

### 4.7.2 扩展方法（Extension）

```dart
// 为现有类添加方法
extension StringExtension on String {
  String get reversed => split('').reversed.join('');

  bool get isEmail => contains('@');
}

// 使用
print("hello".reversed);  // olleh
print("test@example.com".isEmail);  // true

// 为 int 添加方法
extension IntExtension on int {
  Duration get seconds => Duration(seconds: this);
  Duration get minutes => Duration(minutes: this);
}

// 使用
await Future.delayed(2.seconds);
```

### 4.7.3 typedef 类型别名

```dart
// 为函数类型定义别名
typedef IntCallback = void Function(int value);
typedef JsonMap = Map<String, dynamic>;

// 使用
void execute(IntCallback callback) {
  callback(42);
}

JsonMap toJson() {
  return {'name': '张三', 'age': 25};
}
```

### 4.7.4 with 关键字与 Mixin

Dart 是单继承语言，但通过 **Mixin**（混入）机制可以实现类似多继承的代码复用。`with` 关键字用于将 Mixin 混入到类中。

**什么是 Mixin：**
- Mixin 是一种在多个类层次结构中**复用代码**的方式
- 可以理解为"可插拔的功能模块"
- 解决了单继承的局限性，同时避免了多继承的复杂性（菱形继承问题）

**基本语法：**

```dart
// 定义 Mixin（使用 mixin 关键字）
mixin Flyable {
  void fly() {
    print("I can fly!");
  }
}

mixin Swimmable {
  void swim() {
    print("I can swim!");
  }
}

// 使用 with 关键字混入
class Duck extends Animal with Flyable, Swimmable {
  // Duck 同时拥有 fly() 和 swim() 方法
}

// 使用
var duck = Duck();
duck.fly();   // I can fly!
duck.swim();  // I can swim!
```

**Mixin 的约束（on 关键字）：**

```dart
// 限制 Mixin 只能被特定类型使用
mixin CanFly on Bird {
  void fly() {
    print("${super.name} is flying");  // 可以访问 Bird 的成员
  }
}

class Bird {
  String name = "Bird";
}

class Eagle extends Bird with CanFly {}  // ✅ 正确
class Dog with CanFly {}                  // ❌ 错误！Dog 没有继承 Bird
```

**对比 Java/Kotlin：**

| 特性 | Dart | Java | Kotlin |
|-----|------|------|--------|
| 代码复用机制 | `mixin` + `with` | `interface` + `default` | `interface` + 默认实现 |
| 状态（字段） | ✅ 支持 | ❌ 不支持 | ❌ 不支持（需委托） |
| 多个混入 | ✅ 支持 | ✅ 支持 | ✅ 支持 |

**Flutter 中的实际应用：**

```dart
// 1. SingleTickerProviderStateMixin - 提供动画 Ticker
class _MyPageState extends State<MyPage> with SingleTickerProviderStateMixin {
  late AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,  // this 就是 TickerProvider
      duration: Duration(seconds: 1),
    );
  }
}

// 2. AutomaticKeepAliveClientMixin - 保持页面状态
class _TabPageState extends State<TabPage> with AutomaticKeepAliveClientMixin {
  @override
  bool get wantKeepAlive => true;  // 必须实现

  @override
  Widget build(BuildContext context) {
    super.build(context);  // 必须调用
    return Text("Tab Content");
  }
}

// 3. WidgetsBindingObserver - 监听应用生命周期
class _AppState extends State<App> with WidgetsBindingObserver {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    // 处理前后台切换等生命周期事件
  }
}
```

**Mixin 的线性化（Linearization）：**

当多个 Mixin 有同名方法时，Dart 按照 `with` 的顺序从右到左覆盖：

```dart
mixin A {
  String greet() => "A";
}

mixin B {
  String greet() => "B";
}

class MyClass with A, B {}

void main() {
  print(MyClass().greet());  // 输出 "B"（B 在 A 后面，覆盖了 A）
}
```

**class vs mixin vs abstract class：**

| 类型 | 能否实例化 | 能否有构造函数 | 使用方式 |
|-----|----------|--------------|---------|
| `class` | ✅ | ✅ | `extends` / `implements` |
| `abstract class` | ❌ | ✅ | `extends` / `implements` |
| `mixin` | ❌ | ❌ | `with` |
