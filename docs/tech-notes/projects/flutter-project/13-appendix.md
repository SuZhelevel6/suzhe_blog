---
title: Flutter 项目命令与资料索引
description: 查阅常用命令、参考文档和示例项目。
date: 2025-12-14T14:43:16+08:00
book: /tech-notes/projects/Flutter项目搭建指南
chapter: 13
---

# Flutter 项目命令与资料索引 {#附录}

## A. 常见问题

### Q1：如何添加新的依赖？

```bash
# 添加运行时依赖
flutter pub add package_name

# 添加开发依赖
flutter pub add --dev package_name

# 示例
flutter pub add dio
flutter pub add --dev build_runner
```

---

### Q2：如何生成代码（JSON/Retrofit）？

```bash
# 生成代码
flutter pub run build_runner build

# 生成代码（删除冲突）
flutter pub run build_runner build --delete-conflicting-outputs

# 监听文件变化自动生成
flutter pub run build_runner watch
```

---

### Q3：如何运行特定平台？

```bash
# macOS
flutter run -d macos

# Chrome
flutter run -d chrome

# Android 模拟器
flutter run -d emulator-5554

# 查看所有设备
flutter devices
```

---

### Q4：如何调试网络请求？

1. 查看 Dio 日志（已配置 PrettyDioLogger）
2. 使用 Talker 日志查看器：
   ```dart
   // 在设置页面添加按钮
   ElevatedButton(
     onPressed: () {
       TalkerConfig.showLogs(context);
     },
     child: const Text('查看日志'),
   );
   ```

---

## B. 最佳实践

### B.1 代码组织

✅ **推荐**:
- 按功能模块垂直切分（feature-first）
- 每个模块遵循 Clean Architecture
- Core 层存放通用基础设施

❌ **不推荐**:
- 按文件类型分层（models/、views/、controllers/）
- 所有功能代码放在一个目录

---

### B.2 状态管理

✅ **推荐**:
- 简单状态使用 StatefulWidget
- 复杂状态使用 BLoC/Cubit
- 全局状态使用 Provider/BlocProvider

❌ **不推荐**:
- 所有状态都用 BLoC（过度设计）
- 到处使用 setState（难以维护）

---

### B.3 错误处理

✅ **推荐**:
- 使用 Result 模式强制错误处理
- 在 Data 层转换异常为 Failure
- Presentation 层展示友好错误提示

❌ **不推荐**:
- 抛出未捕获的异常
- 吞掉错误不处理
- 直接展示技术错误信息给用户

---

## C. 性能优化建议

### C.1 列表性能

```dart
// ✅ 使用 ListView.builder（懒加载）
ListView.builder(
  itemCount: items.length,
  itemBuilder: (context, index) => ItemWidget(items[index]),
)

// ❌ 使用 ListView(children: [...])（一次性构建所有）
ListView(
  children: items.map((item) => ItemWidget(item)).toList(),
)
```

---

### C.2 Widget 重建优化

```dart
// ✅ 使用 const 构造函数
const Text('Hello')

// ✅ 提取不变的 Widget 为常量
class MyWidget extends StatelessWidget {
  static const _title = Text('Title');  // ✅

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        _title,  // 不会重建
        Text(dynamicContent),  // 动态内容
      ],
    );
  }
}
```

---

### C.3 图片优化

```dart
// ✅ 使用缓存网络图片
import 'package:cached_network_image/cached_network_image.dart';

CachedNetworkImage(
  imageUrl: url,
  placeholder: (context, url) => CircularProgressIndicator(),
  errorWidget: (context, url, error) => Icon(Icons.error),
)

// ✅ 指定图片大小（避免解码大图）
Image.network(
  url,
  width: 100,
  height: 100,
  fit: BoxFit.cover,
)
```

---

## D. 参考资源

### 官方文档
- [Flutter 官方文档](https://flutter.dev/docs)
- [Dart 语言指南](https://dart.dev/guides)
- [Effective Dart](https://dart.dev/guides/language/effective-dart)

### 架构设计
- [Clean Architecture (Uncle Bob)](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html)
- [Flutter Clean Architecture (Reso Coder)](https://resocoder.com/flutter-clean-architecture-tdd/)

### 状态管理
- [flutter_bloc 文档](https://bloclibrary.dev/)
- [Provider 文档](https://pub.dev/packages/provider)

### 网络请求
- [Dio 文档](https://pub.dev/packages/dio)
- [Retrofit 文档](https://pub.dev/packages/retrofit)

### 代码生成
- [json_serializable](https://pub.dev/packages/json_serializable)
- [freezed](https://pub.dev/packages/freezed)

---

## E. 致谢

本项目参考了以下优秀开源项目：
- [FlutterUnit](https://github.com/toly1994328/FlutterUnit) - FxStarter 框架
- [wanandroid_flutter](https://github.com/qq326646683/flutter_wanandroid) - API 数据源
- [Flutter 官方示例](https://github.com/flutter/samples)
