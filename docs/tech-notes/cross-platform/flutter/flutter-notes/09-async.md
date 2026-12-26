---
title: Dart 异步编程
description: 比较 Future、Stream 和 Isolate 的使用场景。
date: 2025-12-14T17:13:02+08:00
book: /tech-notes/cross-platform/flutter/Flutter笔记
chapter: 9
---

# Dart 异步编程 {#九、异步编程}

> Dart 的异步编程模型基于 Future 和 Stream，与 Android 的协程、RxJava 有相似之处，但语法更简洁。

## 9.1 为什么需要异步编程

### 9.1.1 单线程模型

**Dart 是单线程执行的**，类似于 JavaScript 的事件循环机制。

**执行模型：**
```
┌─────────────────────────────────┐
│      Main Isolate (主线程)       │
├─────────────────────────────────┤
│  Event Queue (事件队列)          │
│  ├─ UI事件                       │
│  ├─ I/O回调                      │
│  └─ Timer回调                    │
├─────────────────────────────────┤
│  Microtask Queue (微任务队列)    │
│  └─ Future.microtask()          │
└─────────────────────────────────┘
```

**执行顺序：**
1. 执行主代码（同步代码）
2. 执行 Microtask Queue（微任务队列）
3. 执行 Event Queue（事件队列）
4. 重复 2-3

**类比 Android：**
- Dart 的 Main Isolate ≈ Android 的 UI 线程（Main Thread）
- Dart 的 Event Queue ≈ Android 的 Handler 消息队列
- Dart 的 Isolate ≈ Android 的多线程

### 9.1.2 异步编程的应用场景

| 场景 | Android 方案 | Dart/Flutter 方案 |
|------|-------------|------------------|
| **网络请求** | Retrofit + Coroutines | dio + async/await |
| **文件读写** | Coroutines / RxJava | dart:io + async/await |
| **数据库操作** | Room + LiveData | sqflite + Future |
| **延时任务** | Handler.postDelayed() | Future.delayed() |
| **事件流** | LiveData / Flow | Stream |
| **计算密集型任务** | WorkManager / Thread | Isolate |

---

## 9.2 Future 详解

### 9.2.1 什么是 Future

**定义：** Future 代表一个**异步任务**，它会在未来某个时刻完成并返回结果。

**核心概念：**
- Future 是一个泛型类：`Future<T>`
- Future 有三种状态：
  - **Uncompleted**（未完成）- 等待异步操作
  - **Completed with a value**（成功完成）- 返回结果
  - **Completed with an error**（失败）- 返回异常

**类比 Android：**
```
Dart Future          ≈  Kotlin Deferred<T>
Future<String>       ≈  suspend fun(): String
async/await          ≈  Kotlin 协程的 launch/async + await()
Future.then()        ≈  RxJava 的 map/flatMap
```

### 9.2.2 创建 Future

**方式一：`Future.delayed()`** - 延时执行
```dart
// 延时 2 秒后返回结果
Future<String> fetchData() {
  return Future.delayed(
    Duration(seconds: 2),
    () => '数据加载完成',
  );
}

// 使用
fetchData().then((result) {
  print(result);  // 2秒后输出：数据加载完成
});
```

**类比 Android：**
```kotlin
// Kotlin 协程
suspend fun fetchData(): String {
    delay(2000)
    return "数据加载完成"
}
```

**方式二：`Future.value()`** - 立即返回成功结果
```dart
Future<int> getNumber() {
  return Future.value(42);
}
```

**方式三：`Future.error()`** - 立即返回错误
```dart
Future<String> getError() {
  return Future.error('发生错误');
}
```

**方式四：使用 async 函数** - 最常用 ⭐
```dart
Future<String> fetchUserData() async {
  // 模拟网络请求
  await Future.delayed(Duration(seconds: 1));
  return '用户数据';
}
```

### 9.2.3 async 和 await 关键字

**async：** 声明这是一个异步函数，返回值自动包装为 Future

**await：** 等待 Future 完成，获取结果（只能在 async 函数内使用）

**基础用法：**
```dart
Future<void> loadData() async {
  print('开始加载');

  // await 会暂停当前函数，等待 Future 完成
  String result = await fetchData();

  print('加载完成: $result');
}

// 执行顺序：
// 1. 打印 "开始加载"
// 2. 等待 fetchData() 完成（2秒）
// 3. 打印 "加载完成: 数据加载完成"
```

**对比：不使用 await**
```dart
void loadData() {
  print('开始加载');

  // 不使用 await，Future 异步执行
  fetchData().then((result) {
    print('加载完成: $result');
  });

  print('继续执行');  // 这行会先执行！
}

// 执行顺序：
// 1. 打印 "开始加载"
// 2. 打印 "继续执行"
// 3. 2秒后打印 "加载完成: 数据加载完成"
```

**类比 Android：**
```kotlin
// Kotlin 协程
suspend fun loadData() {
    println("开始加载")
    val result = fetchData()  // 自动等待，类似 await
    println("加载完成: $result")
}
// Java 回调的例子
public void loadData(Callback callback) {
    fetchData(new Callback() {
        // 需要在回调里面执行异步操作的后续操作，大量代码
        @Override
        public void onSuccess(String result) {
            System.out.println("加载完成: " + result);
            callback.onSuccess(result);
        }

        @Override
        public void onError(Exception e) {
            callback.onError(e);
        }
    });
}
```



### 9.2.4 顺序执行 vs 并行执行

#### 一、异步函数与同步代码的执行关系

**核心问题**：调用一个异步函数后，后面的代码是立即执行，还是等待异步函数完成？

**Dart 的默认行为：不等待，立即继续执行**

```dart
void main() async {
  print('1. 开始');

  // 不加 await：立即继续执行，不等待结果
  fetchFromNetwork();  // 返回 Future，但不等待
  print('2. 这行立即执行');

  // 加 await：等待完成后才继续
  await fetchFromNetwork();
  print('3. 这行等待完成后才执行');
}

Future<String> fetchFromNetwork() async {
  await Future.delayed(Duration(seconds: 2));
  print('网络请求完成');
  return 'data';
}

// 输出顺序：
// 1. 开始
// 2. 这行立即执行
// 网络请求完成（第一次调用）
// 网络请求完成（第二次调用）
// 3. 这行等待完成后才执行
```

**验证：证明 Dart 默认不等待**

```dart
void main() async {
  print('1');
  Future.delayed(Duration(seconds: 1), () => print('2'));
  print('3');
}
// 输出：1, 3, 2（不是 1, 2, 3）
```

**与 Kotlin 协程对比** ⭐

| 特性 | Dart | Kotlin |
|-----|------|--------|
| 默认行为 | **不等待**，立即继续 | **等待**，顺序执行 |
| 显式等待 | `await fetchData()` | 直接调用 `fetchData()` (suspend fun) |
| 显式并发 | 直接调用 `fetchData()` | `launch { fetchData() }` |

```kotlin
// Kotlin：suspend 函数默认等待
suspend fun main() {
    println("1")
    delay(1000)  // suspend fun，会等待
    println("2")
    println("3")
}
// 输出：1, (等1秒), 2, 3

// Kotlin：使用 launch 实现不等待
fun main() = runBlocking {
    println("1")
    launch {
        delay(1000)
        println("2")
    }
    println("3")
}
// 输出：1, 3, (等1秒), 2
```

**对照表：实现相同效果的写法**

```
┌─────────────────────────────────────────────────────────────┐
│                    实现相同效果的对照                         │
├──────────────────────┬──────────────────────────────────────┤
│       Dart           │           Kotlin                     │
├──────────────────────┼──────────────────────────────────────┤
│ fetchData()          │ launch { fetchData() }               │
│ → 不等待，立即继续     │ → 不等待，立即继续                    │
├──────────────────────┼──────────────────────────────────────┤
│ await fetchData()    │ fetchData()  (suspend fun)           │
│ → 等待完成再继续       │ → 等待完成再继续                      │
└──────────────────────┴──────────────────────────────────────┘
```

> **设计哲学差异**：Dart 偏向"显式等待"，Kotlin 偏向"显式并发"。在 Dart 中忘记 `await` 是常见 bug（异步操作被忽略），而 Kotlin 中忘记 `launch` 只是少了并发（代码仍能正确执行）。

---

#### 二、多个异步函数之间的执行关系

**核心问题**：需要调用多个异步函数时，是一个接一个等待（串行），还是同时发起（并行）？

**顺序执行（串行）**- 一个接一个

```dart
Future<void> sequential() async {
  print('开始: ${DateTime.now()}');

  // 等待第一个任务完成（2秒）
  String data1 = await fetchData1();  // 2秒
  print('data1: $data1');

  // 等待第二个任务完成（2秒）
  String data2 = await fetchData2();  // 2秒
  print('data2: $data2');

  print('结束: ${DateTime.now()}');
  // 总耗时：4秒（2+2）
}
```

**并行执行（同时进行）** ⭐ 重要优化

```dart
Future<void> parallel() async {
  print('开始: ${DateTime.now()}');

  // 先创建 Future，不等待（利用 Dart 默认不等待的特性）
  Future<String> future1 = fetchData1();  // 立即返回 Future
  Future<String> future2 = fetchData2();  // 立即返回 Future
  // 此时两个网络请求已经同时发起！

  // 再等待结果
  String data1 = await future1;
  String data2 = await future2;

  print('data1: $data1, data2: $data2');
  print('结束: ${DateTime.now()}');
  // 总耗时：2秒（并行执行，取最长的）
}
```

**使用 `Future.wait()` 更简洁** ⭐

```dart
Future<void> parallelWithWait() async {
  print('开始: ${DateTime.now()}');

  // Future.wait() 等待多个 Future 同时完成
  List<String> results = await Future.wait([
    fetchData1(),  // 2秒
    fetchData2(),  // 2秒
    fetchData3(),  // 2秒
  ]);

  print('结果: $results');
  print('结束: ${DateTime.now()}');
  // 总耗时：2秒（取决于最慢的那个任务）
}
```

**类比 Kotlin 协程：**

```kotlin
// Kotlin 协程串行执行（默认行为）
suspend fun sequential() {
    val data1 = fetchData1()  // 等待完成
    val data2 = fetchData2()  // 等待完成
    // 总耗时：4秒
}

// Kotlin 协程并行执行（需要显式使用 async）
suspend fun parallel() = coroutineScope {
    val deferred1 = async { fetchData1() }  // 立即返回 Deferred
    val deferred2 = async { fetchData2() }  // 立即返回 Deferred
    println("结果: ${deferred1.await()}, ${deferred2.await()}")
    // 总耗时：2秒
}
```

**执行方式对比总结：**

| 场景 | Dart 写法 | Kotlin 写法 | 耗时 |
|-----|----------|------------|------|
| 串行 | `await a(); await b();` | `a(); b();` | A + B |
| 并行 | `Future.wait([a(), b()])` | `async{a()}; async{b()}` | max(A, B) |

> **性能提示**：当多个异步操作之间没有依赖关系时，应该使用并行执行来优化性能。这是实际开发中非常常见的优化点。

### 9.2.5 Future 的链式调用

**`then()` - 处理成功结果**
```dart
fetchData()
  .then((result) {
    print('成功: $result');
    return result.length;  // 可以返回新值
  })
  .then((length) {
    print('长度: $length');
  });
```

**`catchError()` - 处理错误**
```dart
fetchData()
  .then((result) {
    print('成功: $result');
  })
  .catchError((error) {
    print('错误: $error');
  });
```

**`whenComplete()` - 无论成功失败都执行**
```dart
fetchData()
  .then((result) => print('成功: $result'))
  .catchError((error) => print('错误: $error'))
  .whenComplete(() => print('完成'));
```

**链式转换**
```dart
Future<int> getDataLength() {
  return fetchData()
    .then((data) => data.length)
    .then((length) => length * 2);
}

// 等价于 async/await 写法（推荐）
Future<int> getDataLength() async {
  String data = await fetchData();
  int length = data.length;
  return length * 2;
}
```

### 9.2.6 Future 高级 API

**1. `Future.any()` - 返回第一个完成的结果**
```dart
Future<String> fastest = Future.any([
  fetchFromServer1(),  // 2秒
  fetchFromServer2(),  // 1秒
  fetchFromServer3(),  // 3秒
]);

String result = await fastest;  // 1秒后返回 server2 的结果
```

**应用场景：** 多服务器负载均衡，返回最快响应的服务器结果

**2. `Future.forEach()` - 遍历执行异步任务**
```dart
List<String> urls = ['url1', 'url2', 'url3'];

await Future.forEach(urls, (String url) async {
  var data = await fetchUrl(url);
  print('Downloaded: $data');
});

// 注意：这是顺序执行，不是并行！
```

**3. `Future.doWhile()` - 循环执行异步任务**
```dart
int count = 0;
await Future.doWhile(() async {
  count++;
  print('执行第 $count 次');
  await Future.delayed(Duration(seconds: 1));
  return count < 5;  // 返回 true 继续，false 停止
});
```

**应用场景：** 轮询接口，检查任务状态

**4. `Future.timeout()` - 超时控制**
```dart
try {
  String result = await fetchData().timeout(
    Duration(seconds: 3),
    onTimeout: () => '请求超时',
  );
  print(result);
} catch (e) {
  print('错误: $e');
}
```

**类比 Android：**
```kotlin
// Kotlin 协程超时
withTimeout(3000) {
    fetchData()
}
```

### 9.2.7 异步错误处理

**方式一：try-catch（推荐）**
```dart
Future<void> loadData() async {
  try {
    String data = await fetchData();
    print('成功: $data');
  } catch (e) {
    print('错误: $e');
  } finally {
    print('清理资源');
  }
}
```

**方式二：`catchError()`**
```dart
fetchData()
  .then((data) => print('成功: $data'))
  .catchError((e) => print('错误: $e'))
  .whenComplete(() => print('完成'));
```

**捕获特定类型的异常**
```dart
try {
  await fetchData();
} on TimeoutException {
  print('请求超时');
} on HttpException catch (e) {
  print('网络错误: ${e.message}');
} catch (e) {
  print('未知错误: $e');
}
```

### 9.2.8 实战案例：网络请求

**场景：使用 dio 进行网络请求**

```dart
import 'package:dio/dio.dart';

class ApiService {
  final Dio _dio = Dio();

  // 获取用户信息
  Future<Map<String, dynamic>> getUserInfo(int userId) async {
    try {
      Response response = await _dio.get('/user/$userId');
      return response.data;
    } catch (e) {
      print('请求失败: $e');
      rethrow;  // 重新抛出异常
    }
  }

  // 并行请求多个接口
  Future<Map<String, dynamic>> loadHomePage() async {
    try {
      // 同时请求三个接口
      var results = await Future.wait([
        _dio.get('/banners'),
        _dio.get('/recommend'),
        _dio.get('/hot'),
      ]);

      return {
        'banners': results[0].data,
        'recommend': results[1].data,
        'hot': results[2].data,
      };
    } catch (e) {
      print('加载首页失败: $e');
      return {};
    }
  }

  // 带超时的请求
  Future<String> fetchWithTimeout() async {
    try {
      Response response = await _dio.get('/data').timeout(
        Duration(seconds: 5),
      );
      return response.data;
    } on TimeoutException {
      return '请求超时，请稍后重试';
    } catch (e) {
      return '请求失败';
    }
  }
}
```

**在 Widget 中使用：**
```dart
class UserProfileScreen extends StatefulWidget {
  @override
  State<UserProfileScreen> createState() => _UserProfileScreenState();
}

class _UserProfileScreenState extends State<UserProfileScreen> {
  final ApiService _apiService = ApiService();
  Map<String, dynamic>? _userInfo;
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _loadUserInfo();
  }

  Future<void> _loadUserInfo() async {
    setState(() => _isLoading = true);

    try {
      var data = await _apiService.getUserInfo(123);
      setState(() {
        _userInfo = data;
        _isLoading = false;
      });
    } catch (e) {
      setState(() => _isLoading = false);
      // 显示错误提示
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('加载失败: $e')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return Center(child: CircularProgressIndicator());
    }

    return ListView(
      children: [
        Text('姓名: ${_userInfo?['name']}'),
        Text('邮箱: ${_userInfo?['email']}'),
      ],
    );
  }
}
```

---

## 9.3 Stream 详解

### 9.3.1 什么是 Stream

**定义：** Stream 代表一个**异步事件序列**，可以持续发送多个数据。

**核心区别：**
- **Future**：返回一个值（或错误）后就结束
- **Stream**：可以持续发送多个值

```
Future:   [发送一个值] → 完成
Stream:   [值1] → [值2] → [值3] → ... → 完成
```

**类比 Android：**
```
Stream               ≈  Kotlin Flow / RxJava Observable
Stream<int>          ≈  Flow<Int>
stream.listen()      ≈  flow.collect()
StreamController     ≈  MutableSharedFlow / Subject
```

### 9.3.2 Stream 类型

**1. 单订阅流（Single-subscription Stream）**
- 只能有一个监听器（listener）
- 监听器取消后无法重新监听
- 适用场景：文件读取、网络请求

```dart
Stream<int> countStream() async* {
  for (int i = 1; i <= 5; i++) {
    await Future.delayed(Duration(seconds: 1));
    yield i;  // 发送数据
  }
}

// 使用
var stream = countStream();
stream.listen((value) {
  print('收到: $value');  // 每秒输出 1, 2, 3, 4, 5
});

// ❌ 错误：不能重复监听
// stream.listen((value) => print(value));  // 会报错！
```

**2. 广播流（Broadcast Stream）**
- 可以有多个监听器
- 适用场景：事件总线、状态管理

```dart
var controller = StreamController<int>.broadcast();
var stream = controller.stream;

// 监听器1
stream.listen((value) => print('监听器1: $value'));

// 监听器2
stream.listen((value) => print('监听器2: $value'));

// 发送数据
controller.add(1);
controller.add(2);
// 输出：
// 监听器1: 1
// 监听器2: 1
// 监听器1: 2
// 监听器2: 2
```

### 9.3.3 创建 Stream

**方式一：使用 `async*` 和 yield** ⭐ 推荐
```dart
// async* 声明一个生成器函数（返回 Stream）
Stream<int> numberStream() async* {
  for (int i = 1; i <= 5; i++) {
    await Future.delayed(Duration(seconds: 1));
    yield i;  // 发送一个值
  }
}

// 使用
await for (int value in numberStream()) {
  print('收到: $value');  // 每秒输出一个数字
}
```

**方式二：StreamController**
```dart
// 创建控制器
var controller = StreamController<String>();

// 获取 Stream
Stream<String> stream = controller.stream;

// 监听 Stream
stream.listen((data) {
  print('收到: $data');
});

// 发送数据
controller.add('消息1');
controller.add('消息2');
controller.add('消息3');

// 关闭 Stream
controller.close();
```

**方式三：Stream 构造方法**
```dart
// Stream.fromIterable() - 从集合创建
Stream<int> stream1 = Stream.fromIterable([1, 2, 3, 4, 5]);

// Stream.periodic() - 定时发送
Stream<int> stream2 = Stream.periodic(
  Duration(seconds: 1),
  (count) => count,  // 发送计数值
);

// Stream.fromFuture() - 从 Future 创建
Stream<String> stream3 = Stream.fromFuture(fetchData());
```

### 9.3.4 监听 Stream

**方式一：`listen()` 方法**
```dart
var subscription = stream.listen(
  (data) {
    print('收到数据: $data');
  },
  onError: (error) {
    print('发生错误: $error');
  },
  onDone: () {
    print('Stream 完成');
  },
  cancelOnError: false,  // 发生错误后是否取消订阅
);

// 暂停监听
subscription.pause();

// 恢复监听
subscription.resume();

// 取消监听
subscription.cancel();
```

**方式二：await for 循环** ⭐ 推荐
```dart
Future<void> processStream() async {
  await for (var value in numberStream()) {
    print('处理: $value');

    if (value == 3) {
      break;  // 可以提前退出
    }
  }
}
```

### 9.3.5 Stream 转换操作

**`map()` - 转换数据**
```dart
Stream<String> stringStream = numberStream()
  .map((number) => '数字: $number');

await for (var str in stringStream) {
  print(str);  // 输出: 数字: 1, 数字: 2, ...
}
```

**`where()` - 过滤数据**
```dart
Stream<int> evenStream = numberStream()
  .where((number) => number % 2 == 0);

await for (var num in evenStream) {
  print(num);  // 输出: 2, 4
}
```

**`take()` - 限制数量**
```dart
Stream<int> limited = numberStream().take(3);

await for (var num in limited) {
  print(num);  // 输出: 1, 2, 3（只取前3个）
}
```

**`asyncMap()` - 异步转换**
```dart
Stream<String> fetchedData = numberStream().asyncMap((number) async {
  // 模拟异步操作
  await Future.delayed(Duration(milliseconds: 500));
  return 'Fetched: $number';
});
```

**链式操作**
```dart
numberStream()
  .where((n) => n % 2 == 0)  // 过滤偶数
  .map((n) => n * 2)          // 乘以2
  .take(2)                    // 只取前2个
  .listen((result) {
    print(result);  // 输出: 4, 8
  });
```

### 9.3.6 StreamController 详解

**基础用法：**
```dart
class CounterBloc {
  final _counterController = StreamController<int>();

  // 对外暴露 Stream（只读）
  Stream<int> get counterStream => _counterController.stream;

  // 对外暴露 Sink（只写）
  Sink<int> get counterSink => _counterController.sink;

  int _counter = 0;

  void increment() {
    _counter++;
    _counterController.add(_counter);  // 发送新值
  }

  void dispose() {
    _counterController.close();  // 关闭时释放资源
  }
}

// 使用
var bloc = CounterBloc();

bloc.counterStream.listen((count) {
  print('计数: $count');
});

bloc.increment();  // 输出: 计数: 1
bloc.increment();  // 输出: 计数: 2

bloc.dispose();
```

**广播流控制器：**
```dart
var controller = StreamController<String>.broadcast();

// 多个监听器
controller.stream.listen((msg) => print('监听器1: $msg'));
controller.stream.listen((msg) => print('监听器2: $msg'));

controller.add('Hello');
// 输出:
// 监听器1: Hello
// 监听器2: Hello
```

### 9.3.7 实战案例：搜索功能

**场景：实时搜索，输入防抖**

```dart
import 'dart:async';
import 'package:flutter/material.dart';

class SearchScreen extends StatefulWidget {
  @override
  State<SearchScreen> createState() => _SearchScreenState();
}

class _SearchSearchState extends State<SearchScreen> {
  final _searchController = TextEditingController();
  final _searchStreamController = StreamController<String>();

  List<String> _searchResults = [];
  bool _isLoading = false;

  @override
  void initState() {
    super.initState();

    // 监听搜索输入，添加防抖
    _searchStreamController.stream
      .distinct()  // 去重
      .debounceTime(Duration(milliseconds: 500))  // 防抖500ms
      .listen((query) {
        _performSearch(query);
      });
  }

  // 执行搜索
  Future<void> _performSearch(String query) async {
    if (query.isEmpty) {
      setState(() => _searchResults = []);
      return;
    }

    setState(() => _isLoading = true);

    try {
      // 模拟网络请求
      await Future.delayed(Duration(seconds: 1));
      var results = await searchApi(query);

      setState(() {
        _searchResults = results;
        _isLoading = false;
      });
    } catch (e) {
      setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text('搜索')),
      body: Column(
        children: [
          // 搜索框
          TextField(
            controller: _searchController,
            decoration: InputDecoration(hintText: '输入关键词'),
            onChanged: (text) {
              // 将输入发送到 Stream
              _searchStreamController.add(text);
            },
          ),

          // 结果列表
          Expanded(
            child: _isLoading
              ? Center(child: CircularProgressIndicator())
              : ListView.builder(
                  itemCount: _searchResults.length,
                  itemBuilder: (context, index) {
                    return ListTile(
                      title: Text(_searchResults[index]),
                    );
                  },
                ),
          ),
        ],
      ),
    );
  }

  @override
  void dispose() {
    _searchController.dispose();
    _searchStreamController.close();
    super.dispose();
  }
}

// 注意：debounceTime 需要使用 rxdart 包
// dependencies:
//   rxdart: ^0.27.0
import 'package:rxdart/rxdart.dart';
```

---

## 9.4 Isolate - Dart 的多线程

### 9.4.1 什么是 Isolate

**定义：** Isolate 是 Dart 中的独立执行单元，类似于独立的线程，但**不共享内存**。**Future 只是在同一个线程内的事件循环，想要主线程不卡顿就得切换到其他线程工作，可以使用 Isolate。**
特别是一些 CPU 密集型的任务，如果在主线程执行会导致主线程卡死。

**核心特点：**
- 每个 Isolate 有自己的内存堆
- Isolate 之间通过消息传递通信（不能直接访问对方的变量）
- 避免了锁竞争问题

**类比 Android：**
```
Isolate          ≈  Thread / Coroutine(Dispatchers.Default)
Main Isolate     ≈  Main Thread (UI Thread)
Isolate.spawn()  ≈  thread { } / async(Dispatchers.IO)
```

### 9.4.2 何时使用 Isolate

**需要使用 Isolate 的场景：**
- ✅ 大数据解析（如解析大型 JSON）
- ✅ 图像处理（压缩、滤镜）
- ✅ 加密解密
- ✅ 复杂计算（排序、搜索大量数据）

**不需要使用 Isolate 的场景：**
- ❌ 网络请求（本身就是异步的）
- ❌ 文件读写（使用 async/await 即可）
- ❌ 数据库操作（sqflite 已经优化）

### 9.4.3 Isolate 基础用法

**创建 Isolate：**
```dart
import 'dart:isolate';

// 耗时任务（在新 Isolate 中执行）
void heavyTask(SendPort sendPort) {
  // 模拟计算密集型任务
  int sum = 0;
  for (int i = 0; i < 1000000000; i++) {
    sum += i;
  }

  // 发送结果回主 Isolate
  sendPort.send(sum);
}

// 在主 Isolate 中调用
Future<void> runHeavyTask() async {
  // 创建接收端口
  ReceivePort receivePort = ReceivePort();

  // 启动新 Isolate
  await Isolate.spawn(heavyTask, receivePort.sendPort);

  // 等待结果
  var result = await receivePort.first;
  print('计算结果: $result');

  receivePort.close();
}
```

**使用 `compute()` 函数** ⭐ 更简单
```dart
import 'package:flutter/foundation.dart';

// 耗时任务
int heavyComputation(int max) {
  int sum = 0;
  for (int i = 0; i < max; i++) {
    sum += i;
  }
  return sum;
}

// 调用
Future<void> runComputation() async {
  // compute() 自动处理 Isolate 创建和通信
  int result = await compute(heavyComputation, 1000000000);
  print('结果: $result');
}
```

### 9.4.4 实战案例：大数据解析

```dart
import 'dart:convert';
import 'package:flutter/foundation.dart';

class User {
  final int id;
  final String name;
  final String email;

  User({required this.id, required this.name, required this.email});

  factory User.fromJson(Map<String, dynamic> json) {
    return User(
      id: json['id'],
      name: json['name'],
      email: json['email'],
    );
  }
}

// 在 Isolate 中解析大量数据
List<User> parseUsers(String jsonString) {
  final List<dynamic> jsonList = jsonDecode(jsonString);
  return jsonList.map((json) => User.fromJson(json)).toList();
}

// 在 Widget 中使用
class UserListScreen extends StatefulWidget {
  @override
  State<UserListScreen> createState() => _UserListScreenState();
}

class _UserListScreenState extends State<UserListScreen> {
  List<User> _users = [];
  bool _isLoading = false;

  Future<void> _loadUsers() async {
    setState(() => _isLoading = true);

    try {
      // 假设从网络获取大量 JSON 数据
      String jsonData = await fetchLargeJsonData();

      // 使用 compute 在后台解析
      List<User> users = await compute(parseUsers, jsonData);

      setState(() {
        _users = users;
        _isLoading = false;
      });
    } catch (e) {
      setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text('用户列表')),
      body: _isLoading
        ? Center(child: CircularProgressIndicator())
        : ListView.builder(
            itemCount: _users.length,
            itemBuilder: (context, index) {
              return ListTile(
                title: Text(_users[index].name),
                subtitle: Text(_users[index].email),
              );
            },
          ),
      floatingActionButton: FloatingActionButton(
        onPressed: _loadUsers,
        child: Icon(Icons.refresh),
      ),
    );
  }
}
```

---

## 9.5 异步编程最佳实践

### 9.5.1 选择合适的异步方案

| 场景 | 推荐方案 | 原因 |
|------|---------|------|
| **单次异步操作** | Future + async/await | 简单直观 |
| **多次异步操作** | Stream + await for | 处理事件流 |
| **并行请求** | Future.wait() | 提升性能 |
| **计算密集型** | Isolate / compute() | 避免卡顿 |
| **状态管理** | StreamController | 响应式编程 |

### 9.5.2 常见错误与解决方案

**错误 1：忘记 await 导致顺序错误**
```dart
// ❌ 错误：没有 await，顺序不确定
void loadData() async {
  var data = fetchData();  // 缺少 await！
  print(data);  // 输出: Instance of 'Future<String>'
}

// ✅ 正确
Future<void> loadData() async {
  var data = await fetchData();
  print(data);  // 输出: 实际数据
}
```

**错误 2：在 initState 中使用 await**
```dart
// ❌ 错误：initState 不能是 async
@override
void initState() async {  // 错误！
  super.initState();
  await loadData();
}

// ✅ 正确方式1：不加 await
@override
void initState() {
  super.initState();
  loadData();  // 异步执行
}

// ✅ 正确方式2：创建独立方法
@override
void initState() {
  super.initState();
  _init();
}

Future<void> _init() async {
  await loadData();
}
```

**错误 3：忘记关闭 StreamController**
```dart
// ❌ 错误：内存泄漏
class MyWidget extends StatefulWidget {
  final controller = StreamController<int>();
  // 没有 dispose！
}

// ✅ 正确
class MyWidgetState extends State<MyWidget> {
  final controller = StreamController<int>();

  @override
  void dispose() {
    controller.close();  // 释放资源
    super.dispose();
  }
}
```

**错误 4：串行执行应该并行的任务**
```dart
// ❌ 性能差：串行执行（4秒）
Future<void> loadData() async {
  var data1 = await fetchData1();  // 2秒
  var data2 = await fetchData2();  // 2秒
}

// ✅ 性能好：并行执行（2秒）
Future<void> loadData() async {
  var results = await Future.wait([
    fetchData1(),
    fetchData2(),
  ]);
}
```

### 9.5.3 与 Android 协程对比

| Dart | Kotlin Coroutines | 说明 |
|------|-------------------|------|
| `Future<T>` | `Deferred<T>` | 异步结果 |
| `async` | `suspend` | 声明异步函数 |
| `await` | 自动等待 | 等待异步结果 |
| `Stream<T>` | `Flow<T>` | 异步流 |
| `stream.listen()` | `flow.collect()` | 订阅流 |
| `Future.wait()` | `awaitAll()` | 并行等待 |
| `Isolate` | `Dispatchers.Default` | 计算密集型 |
| `compute()` | `withContext(Dispatchers.IO)` | 后台任务 |

---

`★ Insight ─────────────────────────────────────`
1. **async/await 是语法糖** - 本质是将代码转换为 Future 的回调形式，但看起来像同步代码
2. **并行优于串行** - 使用 `Future.wait()` 可以显著提升多个独立异步任务的执行效率
3. **Stream 适合事件流** - 如果需要持续接收数据（搜索、聊天、传感器），用 Stream 而不是 Future
4. **`compute()` 防止卡顿** - 大数据处理务必使用 Isolate，否则会阻塞 UI 线程导致卡顿
5. **资源及时释放** - StreamController 和 StreamSubscription 必须在 dispose 中关闭
`─────────────────────────────────────────────────`
