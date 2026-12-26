---
title: Platform Channel 平台通信
description: 从 Dart 调用原生能力，比较消息、方法和事件通道。
date: 2025-12-14T17:13:02+08:00
book: /tech-notes/cross-platform/flutter/Flutter笔记
chapter: 13
---

# Platform Channel 平台通信 {#十三、platform-channel-平台通道}

> Flutter 使用 Dart 语言构建 UI，但很多平台能力（如传感器、蓝牙、相机）需要调用原生 API。Platform Channel 就是 Flutter 与原生平台通信的桥梁，对于 Android 开发者来说，这是复用现有原生能力的关键技术。

## 13.1 Channel 概述

### 13.1.1 为什么需要 Platform Channel？

Flutter 的能力边界：

```
┌─────────────────────────────────────────────────────────────┐
│                    Flutter 能做的                            │
├─────────────────────────────────────────────────────────────┤
│  ✅ UI 渲染（Widget、动画、手势）                             │
│  ✅ 业务逻辑（Dart 代码）                                     │
│  ✅ 网络请求（http、dio）                                     │
│  ✅ 本地存储（shared_preferences、sqflite）                  │
│  ✅ 路由导航                                                 │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                  Flutter 做不了的（需要原生）                  │
├─────────────────────────────────────────────────────────────┤
│  ❌ 硬件访问（相机、蓝牙、NFC、指纹）                          │
│  ❌ 系统 API（通知、电池、WiFi、传感器）                       │
│  ❌ 平台特定功能（Android Service、Broadcast）                │
│  ❌ 第三方原生 SDK（地图、支付、推送）                         │
│  ❌ 后台任务、前台服务                                        │
└─────────────────────────────────────────────────────────────┘
```

**Platform Channel 的作用**：让 Flutter（Dart）和原生平台（Android/iOS）能够相互调用。

### 13.1.2 通信模型

Platform Channel 采用**异步消息传递**机制：

```
┌──────────────────────────────────────────────────────────────┐
│                     通信模型示意图                             │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│   Flutter (Dart)              Platform (Android/Kotlin)     │
│   ──────────────              ─────────────────────────     │
│                                                              │
│   ┌──────────┐                    ┌──────────┐              │
│   │  Dart    │   ── 消息编码 ──→   │  Kotlin  │              │
│   │  代码    │                    │  代码    │              │
│   │          │   ←── 消息解码 ──   │          │              │
│   └──────────┘                    └──────────┘              │
│        │                               │                    │
│        └───────── Channel ─────────────┘                    │
│              (异步、二进制消息)                               │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

**核心特点**：
- **异步通信**：调用不阻塞 UI 线程
- **二进制消息**：通过 Codec 编解码
- **双向通信**：Flutter 可以调用原生，原生也可以调用 Flutter

### 13.1.3 三种 Channel 类型

| Channel 类型 | 通信模式 | 适用场景 | 类比 |
|-------------|---------|---------|------|
| **MethodChannel** | 请求-响应 | 一次性方法调用 | HTTP 请求 |
| **EventChannel** | 事件流 | 持续数据推送 | WebSocket / SSE |
| **BasicMessageChannel** | 双向消息 | 自定义编解码 | 原始 TCP |

```
┌─────────────────────────────────────────────────────────────┐
│                    选择哪种 Channel？                         │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  需要调用原生方法，获取返回值？                                │
│     └── MethodChannel                                       │
│                                                             │
│  需要持续接收原生事件流？（传感器、广播、推送）                  │
│     └── EventChannel                                        │
│                                                             │
│  需要自定义消息格式或双向主动通信？                            │
│     └── BasicMessageChannel                                 │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## 13.2 MethodChannel（方法调用）

### 13.2.1 适用场景

- 获取设备信息（电池电量、设备型号）
- 调用原生 SDK（打开相机、分享）
- 执行一次性操作（保存文件、打开设置）

### 13.2.2 基本原理

```
Flutter 端                              Android 端
──────────                              ──────────

invokeMethod('getBattery')
        │
        ├──── 方法名 + 参数 ────→  MethodCallHandler
        │                              │
        │                         执行原生代码
        │                              │
        ←──── Result ──────────────────┘
        │
返回 Future<T>
```

### 13.2.3 完整示例：获取电池电量

**Flutter 端（Dart）**

```dart
import 'package:flutter/services.dart';

class BatteryService {
  // 1. 创建 MethodChannel，名称必须与原生端一致
  static const _channel = MethodChannel('com.example.app/battery');

  // 2. 调用原生方法
  static Future<int> getBatteryLevel() async {
    try {
      // invokeMethod 返回 Future，参数可选
      final int level = await _channel.invokeMethod('getBatteryLevel');
      return level;
    } on PlatformException catch (e) {
      // 处理原生端抛出的异常
      print('获取电池电量失败: ${e.message}');
      return -1;
    }
  }

  // 带参数的调用
  static Future<bool> setBatteryAlarm(int threshold) async {
    final result = await _channel.invokeMethod('setBatteryAlarm', {
      'threshold': threshold,
    });
    return result as bool;
  }
}

// 使用
class BatteryPage extends StatefulWidget {
  @override
  State<BatteryPage> createState() => _BatteryPageState();
}

class _BatteryPageState extends State<BatteryPage> {
  int _batteryLevel = 0;

  Future<void> _getBattery() async {
    final level = await BatteryService.getBatteryLevel();
    setState(() {
      _batteryLevel = level;
    });
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Text('电池电量: $_batteryLevel%'),
        ElevatedButton(
          onPressed: _getBattery,
          child: Text('获取电量'),
        ),
      ],
    );
  }
}
```

**Android 端（Kotlin）**

```kotlin
// MainActivity.kt
package com.example.app

import android.content.Context
import android.content.ContextWrapper
import android.content.Intent
import android.content.IntentFilter
import android.os.BatteryManager
import android.os.Build
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

class MainActivity : FlutterActivity() {
    // 1. Channel 名称必须与 Flutter 端一致
    private val CHANNEL = "com.example.app/battery"

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)

        // 2. 注册 MethodChannel
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, CHANNEL)
            .setMethodCallHandler { call, result ->
                // 3. 根据方法名分发处理
                when (call.method) {
                    "getBatteryLevel" -> {
                        val batteryLevel = getBatteryLevel()
                        if (batteryLevel != -1) {
                            result.success(batteryLevel)  // 返回成功结果
                        } else {
                            result.error("UNAVAILABLE", "电池信息不可用", null)
                        }
                    }
                    "setBatteryAlarm" -> {
                        // 获取参数
                        val threshold = call.argument<Int>("threshold") ?: 20
                        // 执行业务逻辑...
                        result.success(true)
                    }
                    else -> {
                        result.notImplemented()  // 方法未实现
                    }
                }
            }
    }

    // 获取电池电量
    private fun getBatteryLevel(): Int {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            val batteryManager = getSystemService(Context.BATTERY_SERVICE) as BatteryManager
            batteryManager.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY)
        } else {
            val intent = ContextWrapper(applicationContext).registerReceiver(
                null, IntentFilter(Intent.ACTION_BATTERY_CHANGED)
            )
            intent?.getIntExtra(BatteryManager.EXTRA_LEVEL, -1) ?: -1
        }
    }
}
```

### 13.2.4 原生端调用 Flutter

原生端也可以主动调用 Flutter 端的方法：

**Flutter 端（接收调用）**

```dart
class FlutterHandler {
  static const _channel = MethodChannel('com.example.app/native_to_flutter');

  static void init() {
    // 设置接收原生调用的处理器
    _channel.setMethodCallHandler((call) async {
      switch (call.method) {
        case 'onPushReceived':
          final message = call.arguments as String;
          print('收到推送: $message');
          return 'Flutter 已处理';
        default:
          throw PlatformException(code: 'NOT_IMPLEMENTED');
      }
    });
  }
}
```

**Android 端（发起调用）**

```kotlin
// 保存 channel 引用
private lateinit var channel: MethodChannel

override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
    super.configureFlutterEngine(flutterEngine)

    channel = MethodChannel(flutterEngine.dartExecutor.binaryMessenger,
                           "com.example.app/native_to_flutter")
}

// 在需要的地方调用 Flutter
fun notifyFlutter(message: String) {
    // 必须在主线程调用
    runOnUiThread {
        channel.invokeMethod("onPushReceived", message, object : MethodChannel.Result {
            override fun success(result: Any?) {
                Log.d("Channel", "Flutter 返回: $result")
            }
            override fun error(code: String, msg: String?, details: Any?) {
                Log.e("Channel", "调用失败: $msg")
            }
            override fun notImplemented() {
                Log.w("Channel", "Flutter 未实现此方法")
            }
        })
    }
}
```

---

## 13.3 EventChannel（事件流）

### 13.3.1 适用场景

- 传感器数据（加速度计、陀螺仪）
- 网络状态变化
- 蓝牙设备扫描结果
- 下载/上传进度
- 原生广播事件

### 13.3.2 基本原理

```
Flutter 端                              Android 端
──────────                              ──────────

receiveBroadcastStream()
        │
        ├──── 订阅 ────────→  StreamHandler.onListen()
        │                              │
        │                         开始发送事件
        │                              │
        ←──── Event 1 ─────────────────┤
        ←──── Event 2 ─────────────────┤
        ←──── Event 3 ─────────────────┤
        │                              │
        ├──── 取消订阅 ────→  StreamHandler.onCancel()
        │
Stream 关闭
```

### 13.3.3 完整示例：监听网络状态

**Flutter 端（Dart）**

```dart
import 'package:flutter/services.dart';

class NetworkService {
  static const _eventChannel = EventChannel('com.example.app/network_status');

  // 获取网络状态流
  static Stream<String> get networkStatusStream {
    return _eventChannel
        .receiveBroadcastStream()
        .map((event) => event as String);
  }
}

// 使用
class NetworkPage extends StatefulWidget {
  @override
  State<NetworkPage> createState() => _NetworkPageState();
}

class _NetworkPageState extends State<NetworkPage> {
  String _networkStatus = '未知';
  StreamSubscription<String>? _subscription;

  @override
  void initState() {
    super.initState();
    // 订阅网络状态流
    _subscription = NetworkService.networkStatusStream.listen(
      (status) {
        setState(() {
          _networkStatus = status;
        });
      },
      onError: (error) {
        print('网络状态监听错误: $error');
      },
    );
  }

  @override
  void dispose() {
    // 取消订阅，释放资源
    _subscription?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Text('网络状态: $_networkStatus');
  }
}
```

**Android 端（Kotlin）**

```kotlin
// MainActivity.kt
package com.example.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.os.Build
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.EventChannel

class MainActivity : FlutterActivity() {
    private val CHANNEL = "com.example.app/network_status"
    private var networkCallback: ConnectivityManager.NetworkCallback? = null

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)

        EventChannel(flutterEngine.dartExecutor.binaryMessenger, CHANNEL)
            .setStreamHandler(object : EventChannel.StreamHandler {

                // Flutter 订阅时调用
                override fun onListen(arguments: Any?, events: EventChannel.EventSink?) {
                    registerNetworkCallback(events)
                }

                // Flutter 取消订阅时调用
                override fun onCancel(arguments: Any?) {
                    unregisterNetworkCallback()
                }
            })
    }

    private fun registerNetworkCallback(events: EventChannel.EventSink?) {
        val connectivityManager = getSystemService(Context.CONNECTIVITY_SERVICE)
            as ConnectivityManager

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            networkCallback = object : ConnectivityManager.NetworkCallback() {
                override fun onAvailable(network: Network) {
                    runOnUiThread {
                        events?.success(getNetworkType())
                    }
                }

                override fun onLost(network: Network) {
                    runOnUiThread {
                        events?.success("disconnected")
                    }
                }

                override fun onCapabilitiesChanged(
                    network: Network,
                    capabilities: NetworkCapabilities
                ) {
                    runOnUiThread {
                        events?.success(getNetworkType())
                    }
                }
            }
            connectivityManager.registerDefaultNetworkCallback(networkCallback!!)
        }

        // 发送初始状态
        events?.success(getNetworkType())
    }

    private fun unregisterNetworkCallback() {
        networkCallback?.let {
            val connectivityManager = getSystemService(Context.CONNECTIVITY_SERVICE)
                as ConnectivityManager
            connectivityManager.unregisterNetworkCallback(it)
            networkCallback = null
        }
    }

    private fun getNetworkType(): String {
        val connectivityManager = getSystemService(Context.CONNECTIVITY_SERVICE)
            as ConnectivityManager

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            val network = connectivityManager.activeNetwork ?: return "disconnected"
            val capabilities = connectivityManager.getNetworkCapabilities(network)
                ?: return "disconnected"

            return when {
                capabilities.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) -> "wifi"
                capabilities.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) -> "mobile"
                capabilities.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET) -> "ethernet"
                else -> "other"
            }
        }
        return "unknown"
    }
}
```

### 13.3.4 EventSink 的方法

```kotlin
events?.success(data)   // 发送成功事件
events?.error(code, message, details)  // 发送错误事件
events?.endOfStream()   // 结束流（关闭 Stream）
```

---

## 13.4 BasicMessageChannel（基础消息）

### 13.4.1 适用场景

- 需要自定义消息编解码格式
- 双向主动发送消息（不是请求-响应模式）
- 传输复杂的自定义数据结构

### 13.4.2 与 MethodChannel 的区别

| 特性 | MethodChannel | BasicMessageChannel |
|-----|---------------|---------------------|
| 通信模式 | 方法调用（有方法名） | 纯消息（无方法名） |
| 消息格式 | 固定（方法名+参数） | 自由定义 |
| Codec | StandardMethodCodec | 可自定义 |
| 典型场景 | 调用原生 API | 传输自定义数据 |

### 13.4.3 简单示例

**Flutter 端**

```dart
import 'package:flutter/services.dart';

class MessageService {
  static const _channel = BasicMessageChannel<String>(
    'com.example.app/message',
    StringCodec(),  // 使用字符串编解码
  );

  // 发送消息
  static Future<String?> sendMessage(String message) async {
    return await _channel.send(message);
  }

  // 接收消息
  static void init() {
    _channel.setMessageHandler((message) async {
      print('收到原生消息: $message');
      return '已收到';  // 返回回复
    });
  }
}
```

**Android 端**

```kotlin
import io.flutter.plugin.common.BasicMessageChannel
import io.flutter.plugin.common.StringCodec

class MainActivity : FlutterActivity() {
    private lateinit var messageChannel: BasicMessageChannel<String>

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)

        messageChannel = BasicMessageChannel(
            flutterEngine.dartExecutor.binaryMessenger,
            "com.example.app/message",
            StringCodec.INSTANCE
        )

        // 接收 Flutter 消息
        messageChannel.setMessageHandler { message, reply ->
            Log.d("Channel", "收到 Flutter 消息: $message")
            reply.reply("Android 已收到")
        }
    }

    // 主动发送消息给 Flutter
    fun sendToFlutter(message: String) {
        messageChannel.send(message) { reply ->
            Log.d("Channel", "Flutter 回复: $reply")
        }
    }
}
```

---

## 13.5 消息编解码（Codec）

### 13.5.1 StandardMessageCodec

这是 MethodChannel 和 EventChannel 默认使用的编解码器，支持以下数据类型：

```
┌─────────────────────────────────────────────────────────────┐
│              Dart ↔ Android 数据类型对照表                    │
├────────────────────────┬────────────────────────────────────┤
│         Dart           │             Android                │
├────────────────────────┼────────────────────────────────────┤
│         null           │              null                  │
│         bool           │         java.lang.Boolean          │
│         int            │         java.lang.Integer          │
│                        │   (超出32位时为 java.lang.Long)     │
│        double          │         java.lang.Double           │
│        String          │         java.lang.String           │
│      Uint8List         │             byte[]                 │
│       Int32List        │             int[]                  │
│       Int64List        │            long[]                  │
│      Float64List       │           double[]                 │
│         List           │       java.util.ArrayList          │
│          Map           │        java.util.HashMap           │
└────────────────────────┴────────────────────────────────────┘
```

### 13.5.2 使用示例

```dart
// Flutter 端发送复杂数据
await channel.invokeMethod('saveUser', {
  'name': '张三',           // String → String
  'age': 25,               // int → Integer
  'scores': [95.5, 88.0],  // List<double> → ArrayList<Double>
  'metadata': {            // Map → HashMap
    'level': 'VIP',
    'points': 1000,
  },
});
```

```kotlin
// Android 端接收
val name = call.argument<String>("name")
val age = call.argument<Int>("age")
val scores = call.argument<List<Double>>("scores")
val metadata = call.argument<Map<String, Any>>("metadata")
```

### 13.5.3 自定义对象传输

StandardCodec 不支持直接传输自定义对象，需要转换为 Map：

```dart
// Flutter 端
class User {
  final String name;
  final int age;

  User(this.name, this.age);

  Map<String, dynamic> toMap() => {'name': name, 'age': age};

  factory User.fromMap(Map<String, dynamic> map) {
    return User(map['name'], map['age']);
  }
}

// 发送
await channel.invokeMethod('saveUser', user.toMap());

// 接收
final map = await channel.invokeMethod('getUser');
final user = User.fromMap(Map<String, dynamic>.from(map));
```

---

## 13.6 Pigeon：类型安全的代码生成

### 13.6.1 为什么需要 Pigeon？

手写 Channel 的痛点：

```
┌─────────────────────────────────────────────────────────────┐
│                   手写 Channel 的问题                         │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  1. 类型不安全                                               │
│     └── call.argument<String>("name") 可能返回 null         │
│     └── 类型错误只能在运行时发现                              │
│                                                             │
│  2. 方法名硬编码                                             │
│     └── "getBatteryLevel" 写错了编译器不会报错               │
│     └── Flutter 和原生两边要保持一致                          │
│                                                             │
│  3. 模板代码多                                               │
│     └── 每个方法都要写 when/switch 分发                      │
│     └── 参数解析代码重复                                     │
│                                                             │
│  4. 维护成本高                                               │
│     └── 接口变更时两边都要改                                  │
│     └── 容易遗漏导致运行时崩溃                                │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

**Pigeon 的解决方案**：通过定义接口文件，自动生成 Dart 和原生端的类型安全代码。

### 13.6.2 Pigeon 工作原理

```
                    ┌─────────────────┐
                    │  接口定义文件     │
                    │  (pigeons/*.dart)│
                    └────────┬────────┘
                             │
                      flutter pub run pigeon
                             │
            ┌────────────────┼────────────────┐
            ▼                ▼                ▼
    ┌──────────────┐  ┌──────────────┐  ┌──────────────┐
    │ Dart 生成代码 │  │ Kotlin 生成   │  │ Swift 生成   │
    │ (Flutter端)   │  │ (Android端)   │  │ (iOS端)      │
    └──────────────┘  └──────────────┘  └──────────────┘
```

### 13.6.3 完整示例：用户信息管理

**Step 1：添加依赖**

```yaml
# pubspec.yaml
dev_dependencies:
  pigeon: ^11.0.0
```

**Step 2：定义接口（pigeons/user_api.dart）**

```dart
import 'package:pigeon/pigeon.dart';

// 配置生成选项
@ConfigurePigeon(PigeonOptions(
  dartOut: 'lib/generated/user_api.g.dart',
  kotlinOut: 'android/app/src/main/kotlin/com/example/app/UserApi.g.kt',
  kotlinOptions: KotlinOptions(
    package: 'com.example.app',
  ),
))

// 定义数据类
class UserInfo {
  String? name;
  int? age;
  String? email;
}

class CreateUserResult {
  bool? success;
  String? userId;
  String? errorMessage;
}

// 定义 Flutter 调用原生的接口
@HostApi()
abstract class UserHostApi {
  /// 获取用户信息
  UserInfo getUser(String userId);

  /// 创建用户
  CreateUserResult createUser(UserInfo user);

  /// 删除用户
  bool deleteUser(String userId);

  /// 异步方法使用 @async 注解
  @async
  List<UserInfo> searchUsers(String keyword);
}

// 定义原生调用 Flutter 的接口
@FlutterApi()
abstract class UserFlutterApi {
  /// 用户信息更新通知
  void onUserUpdated(UserInfo user);
}
```

**Step 3：生成代码**

```bash
flutter pub run pigeon --input pigeons/user_api.dart
```

**Step 4：Flutter 端使用（自动生成的代码）**

```dart
import 'package:your_app/generated/user_api.g.dart';

class UserService {
  final _api = UserHostApi();

  Future<UserInfo> getUser(String userId) async {
    // 类型安全！返回值直接是 UserInfo 对象
    return _api.getUser(userId);
  }

  Future<CreateUserResult> createUser(String name, int age) async {
    final user = UserInfo()
      ..name = name
      ..age = age;
    return _api.createUser(user);
  }

  Future<List<UserInfo?>> searchUsers(String keyword) async {
    return _api.searchUsers(keyword);
  }
}

// 实现 Flutter 端接收原生调用的接口
class UserFlutterApiImpl implements UserFlutterApi {
  @override
  void onUserUpdated(UserInfo user) {
    print('用户更新: ${user.name}');
    // 处理用户更新通知
  }
}

// 注册 Flutter 端实现
void setupFlutterApi() {
  UserFlutterApi.setup(UserFlutterApiImpl());
}
```

**Step 5：Android 端实现（Kotlin）**

```kotlin
// MainActivity.kt
package com.example.app

import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine

class MainActivity : FlutterActivity() {
    private lateinit var flutterApi: UserFlutterApi

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)

        // 注册 Host API 实现
        UserHostApi.setUp(flutterEngine.dartExecutor.binaryMessenger, UserHostApiImpl())

        // 保存 Flutter API 引用，用于调用 Flutter
        flutterApi = UserFlutterApi(flutterEngine.dartExecutor.binaryMessenger)
    }

    // 示例：通知 Flutter 用户已更新
    fun notifyUserUpdated(user: UserInfo) {
        flutterApi.onUserUpdated(user) {}
    }
}

// 实现 Host API
class UserHostApiImpl : UserHostApi {
    private val userDatabase = mutableMapOf<String, UserInfo>()

    override fun getUser(userId: String): UserInfo {
        return userDatabase[userId] ?: throw FlutterError("NOT_FOUND", "用户不存在", null)
    }

    override fun createUser(user: UserInfo): CreateUserResult {
        val userId = "user_${System.currentTimeMillis()}"
        userDatabase[userId] = user

        return CreateUserResult().apply {
            success = true
            this.userId = userId
        }
    }

    override fun deleteUser(userId: String): Boolean {
        return userDatabase.remove(userId) != null
    }

    override fun searchUsers(keyword: String, callback: (Result<List<UserInfo?>>) -> Unit) {
        // 异步方法通过 callback 返回结果
        val results = userDatabase.values
            .filter { it.name?.contains(keyword) == true }
            .toList()
        callback(Result.success(results))
    }
}
```

### 13.6.4 Pigeon vs 手写 Channel

| 特性 | 手写 Channel | Pigeon |
|-----|-------------|--------|
| 类型安全 | ❌ 运行时检查 | ✅ 编译时检查 |
| 方法名 | 硬编码字符串 | 自动生成 |
| 数据类 | 手动 Map 转换 | 自动生成 |
| 代码量 | 多 | 少（自动生成） |
| 学习成本 | 低 | 中（需学习 Pigeon） |
| 灵活性 | 高 | 中（受限于生成规则） |
| 推荐场景 | 简单接口 | 复杂接口、团队协作 |

---

## 13.7 Flutter 插件开发

### 13.7.1 插件 vs 普通项目

```
┌─────────────────────────────────────────────────────────────┐
│              普通 Flutter 项目 vs 插件项目                     │
├────────────────────────────┬────────────────────────────────┤
│        普通项目             │           插件项目              │
├────────────────────────────┼────────────────────────────────┤
│ 构建完整应用                │ 提供可复用的功能模块             │
│ 原生代码在项目内            │ 原生代码可发布给他人使用         │
│ 不能被其他项目依赖           │ 可发布到 pub.dev               │
│ flutter create my_app      │ flutter create --template=plugin│
└────────────────────────────┴────────────────────────────────┘
```

### 13.7.2 创建插件项目

```bash
# 创建插件（默认支持所有平台）
flutter create --template=plugin --org com.example --platforms=android my_plugin

# 仅支持 Android
flutter create --template=plugin --org com.example --platforms=android my_plugin
```

### 13.7.3 插件项目结构

```
my_plugin/
├── lib/
│   ├── my_plugin.dart              # 插件的 Dart API
│   └── my_plugin_method_channel.dart
│   └── my_plugin_platform_interface.dart
│
├── android/
│   └── src/main/kotlin/com/example/my_plugin/
│       └── MyPluginPlugin.kt       # Android 原生实现
│
├── example/                        # 示例应用
│   └── lib/main.dart
│
├── test/                           # 单元测试
├── pubspec.yaml
└── README.md
```

### 13.7.4 实现插件：设备信息获取

**lib/my_plugin_platform_interface.dart（平台接口）**

```dart
import 'package:plugin_platform_interface/plugin_platform_interface.dart';
import 'my_plugin_method_channel.dart';

abstract class MyPluginPlatform extends PlatformInterface {
  MyPluginPlatform() : super(token: _token);
  static final Object _token = Object();
  static MyPluginPlatform _instance = MethodChannelMyPlugin();

  static MyPluginPlatform get instance => _instance;
  static set instance(MyPluginPlatform instance) {
    PlatformInterface.verifyToken(instance, _token);
    _instance = instance;
  }

  Future<String?> getDeviceModel();
  Future<int?> getSdkVersion();
}
```

**lib/my_plugin_method_channel.dart（MethodChannel 实现）**

```dart
import 'package:flutter/services.dart';
import 'my_plugin_platform_interface.dart';

class MethodChannelMyPlugin extends MyPluginPlatform {
  static const _channel = MethodChannel('com.example.my_plugin');

  @override
  Future<String?> getDeviceModel() async {
    return await _channel.invokeMethod<String>('getDeviceModel');
  }

  @override
  Future<int?> getSdkVersion() async {
    return await _channel.invokeMethod<int>('getSdkVersion');
  }
}
```

**lib/my_plugin.dart（对外 API）**

```dart
import 'my_plugin_platform_interface.dart';

class MyPlugin {
  static Future<String?> getDeviceModel() {
    return MyPluginPlatform.instance.getDeviceModel();
  }

  static Future<int?> getSdkVersion() {
    return MyPluginPlatform.instance.getSdkVersion();
  }
}
```

**android/.../MyPluginPlugin.kt（Android 实现）**

```kotlin
package com.example.my_plugin

import android.os.Build
import io.flutter.embedding.engine.plugins.FlutterPlugin
import io.flutter.plugin.common.MethodCall
import io.flutter.plugin.common.MethodChannel
import io.flutter.plugin.common.MethodChannel.MethodCallHandler
import io.flutter.plugin.common.MethodChannel.Result

class MyPluginPlugin : FlutterPlugin, MethodCallHandler {
    private lateinit var channel: MethodChannel

    override fun onAttachedToEngine(binding: FlutterPlugin.FlutterPluginBinding) {
        channel = MethodChannel(binding.binaryMessenger, "com.example.my_plugin")
        channel.setMethodCallHandler(this)
    }

    override fun onMethodCall(call: MethodCall, result: Result) {
        when (call.method) {
            "getDeviceModel" -> {
                result.success(Build.MODEL)
            }
            "getSdkVersion" -> {
                result.success(Build.VERSION.SDK_INT)
            }
            else -> {
                result.notImplemented()
            }
        }
    }

    override fun onDetachedFromEngine(binding: FlutterPlugin.FlutterPluginBinding) {
        channel.setMethodCallHandler(null)
    }
}
```

### 13.7.5 发布插件到 pub.dev

```bash
# 1. 检查 pubspec.yaml
#    - name, description, version, homepage
#    - 确保 LICENSE 文件存在

# 2. 检查发布内容
flutter pub publish --dry-run

# 3. 正式发布
flutter pub publish

# 4. 发布后可通过以下方式使用
# pubspec.yaml
dependencies:
  my_plugin: ^1.0.0
```

---

## 13.8 最佳实践与常见问题

### 13.8.1 Channel 命名规范

```dart
// ✅ 推荐：反向域名格式，清晰表达功能
const channel = MethodChannel('com.example.myapp/battery');
const channel = MethodChannel('com.example.myapp/user');

// ❌ 不推荐：过于简单，可能冲突
const channel = MethodChannel('battery');
const channel = MethodChannel('channel1');
```

### 13.8.2 线程注意事项

```kotlin
// ⚠️ Channel 回调默认在主线程
// 耗时操作需要切到后台线程

override fun onMethodCall(call: MethodCall, result: Result) {
    when (call.method) {
        "heavyTask" -> {
            // ❌ 错误：阻塞主线程
            val data = doHeavyWork()
            result.success(data)

            // ✅ 正确：切到后台线程
            CoroutineScope(Dispatchers.IO).launch {
                val data = doHeavyWork()
                withContext(Dispatchers.Main) {
                    result.success(data)  // 回到主线程返回结果
                }
            }
        }
    }
}
```

### 13.8.3 错误处理

**Flutter 端**

```dart
try {
  final result = await channel.invokeMethod('someMethod');
} on PlatformException catch (e) {
  // 原生端返回的错误
  print('错误码: ${e.code}');
  print('错误信息: ${e.message}');
  print('详情: ${e.details}');
} on MissingPluginException catch (e) {
  // Channel 未注册（常见于热重载后）
  print('插件未注册: $e');
}
```

**Android 端**

```kotlin
// 返回错误
result.error("ERROR_CODE", "错误描述", mapOf("detail" to "额外信息"))

// 返回未实现
result.notImplemented()
```

### 13.8.4 大数据传输性能

```
┌─────────────────────────────────────────────────────────────┐
│                    大数据传输建议                             │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  问题：Channel 传输大数据（如图片、文件）会有性能开销          │
│                                                             │
│  解决方案：                                                  │
│                                                             │
│  1. 传递文件路径而非文件内容                                  │
│     └── Flutter 和原生都可以读取同一个文件                    │
│                                                             │
│  2. 使用 Uint8List 传输二进制数据                            │
│     └── 比 List<int> 效率高                                 │
│                                                             │
│  3. 分块传输                                                │
│     └── 大数据拆分成多次小传输                               │
│                                                             │
│  4. 使用内存映射文件                                         │
│     └── 适合超大文件场景                                     │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 13.8.5 常见错误排查

| 错误 | 原因 | 解决方案 |
|-----|------|---------|
| MissingPluginException | Channel 未注册 | 检查原生端是否正确注册，尝试完全重启应用 |
| 方法返回 null | 原生端未调用 result | 确保每个分支都调用 result.success/error |
| 类型转换错误 | Dart/原生类型不匹配 | 检查类型对照表，使用正确的类型 |
| 主线程阻塞 | 原生端耗时操作 | 使用协程/线程池处理 |
| 热重载后失效 | Channel 状态丢失 | 完全重启应用（非热重载） |

---

## 13.9 类比 Android

### 13.9.1 Channel vs AIDL/Binder

```
┌─────────────────────────────────────────────────────────────┐
│              Platform Channel vs AIDL/Binder                 │
├────────────────────────────┬────────────────────────────────┤
│     Platform Channel       │        AIDL/Binder             │
├────────────────────────────┼────────────────────────────────┤
│ Flutter ↔ 原生通信          │ Android 进程间通信 (IPC)       │
│ 同一进程内                  │ 跨进程                         │
│ 异步消息传递                │ 同步/异步调用                   │
│ 二进制序列化                │ Parcel 序列化                  │
│ 简单易用                    │ 复杂，需要定义 AIDL 接口        │
├────────────────────────────┼────────────────────────────────┤
│ 学习成本：低                │ 学习成本：高                    │
└────────────────────────────┴────────────────────────────────┘
```

**相似之处**：
- 都需要定义通信接口
- 都涉及数据序列化/反序列化
- 都是异步的

**本质差异**：
- Channel 是 Flutter 引擎层的机制，不涉及 Linux Binder
- Channel 更轻量，没有 Binder 的复杂性

### 13.9.2 Channel vs BroadcastReceiver

| 特性 | EventChannel | BroadcastReceiver |
|-----|--------------|-------------------|
| 用途 | Flutter 接收原生事件流 | Android 组件间广播 |
| 范围 | 应用内（Flutter ↔ 原生） | 应用内或跨应用 |
| 注册方式 | Stream 订阅 | registerReceiver |
| 数据格式 | Dart 类型 | Intent/Bundle |
| 生命周期 | 随 Stream 订阅 | 随 Context 或静态注册 |

**典型场景对比**：

```dart
// Flutter EventChannel：监听网络状态
NetworkService.networkStatusStream.listen((status) {
  print('网络状态: $status');
});
```

```kotlin
// Android BroadcastReceiver：监听网络状态
val receiver = object : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        // 处理网络变化
    }
}
registerReceiver(receiver, IntentFilter(ConnectivityManager.CONNECTIVITY_ACTION))
```

### 13.9.3 为什么 Channel 更简单

```
┌─────────────────────────────────────────────────────────────┐
│                Channel 设计的简洁性                           │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  Android IPC 的复杂性：                                      │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  • AIDL 接口定义                                      │   │
│  │  • Binder 驱动                                       │   │
│  │  • Parcelable 序列化                                  │   │
│  │  • 服务绑定/解绑                                      │   │
│  │  • 线程池管理                                         │   │
│  │  • 死亡通知 (DeathRecipient)                          │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  Channel 的简洁性：                                          │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  • 一个 Channel 名称                                  │   │
│  │  • invokeMethod / setMethodCallHandler               │   │
│  │  • 自动序列化                                         │   │
│  │  • 完成！                                             │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  原因：                                                      │
│  • Flutter 和原生在同一进程，无需跨进程                        │
│  • Flutter 引擎处理了底层通信细节                             │
│  • 专注于 Flutter 场景，不需要通用 IPC 的复杂性               │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

`★ Insight ─────────────────────────────────────`
1. **Channel 是 Flutter 的能力扩展器** - 让 Flutter 能够调用任何原生能力
2. **三种 Channel 各有所长** - MethodChannel 一次性调用，EventChannel 事件流，BasicMessageChannel 自定义
3. **Pigeon 是团队协作利器** - 类型安全，减少沟通成本和运行时错误
4. **插件是 Channel 的最佳封装** - 将原生能力封装为可复用的 Dart API
5. **性能陷阱要注意** - 主线程阻塞、大数据传输、热重载后 Channel 失效
`─────────────────────────────────────────────────`
