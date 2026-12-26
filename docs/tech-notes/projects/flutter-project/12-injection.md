---
title: 用 GetIt 管理依赖
description: 注册项目服务，跟踪依赖的创建和获取顺序。
date: 2025-12-14T14:43:16+08:00
book: /tech-notes/projects/Flutter项目搭建指南
chapter: 12
---

# 用 GetIt 管理依赖 {#第十二章-依赖注入-getit}

> **本章目标**：理解依赖注入的概念和作用，掌握 GetIt 的使用方法，学会在项目中正确配置和使用依赖注入。

## 12.1 架构设计概述

### 12.1.1 什么是依赖注入

**依赖注入（Dependency Injection, DI）** 是一种设计模式，用于实现控制反转（Inversion of Control, IoC）。核心思想是：**对象不自己创建依赖，而是由外部注入**。

**不使用依赖注入**:

```dart
class BlogBloc {
  // ❌ 直接在类内部创建依赖
  final BlogRepository _repository = BlogRepositoryImpl(
    BlogRemoteDataSourceImpl(ApiClient()),
  );
}
```

**使用依赖注入**:

```dart
class BlogBloc {
  // ✅ 依赖通过构造函数注入
  final BlogRepository _repository;

  BlogBloc(this._repository);
}
```

### 12.1.2 为什么需要依赖注入

| 问题 | 不使用 DI | 使用 DI |
|------|----------|---------|
| **耦合度** | 高度耦合，类直接依赖具体实现 | 松耦合，只依赖抽象接口 |
| **可测试性** | 难以测试，无法替换为 Mock | 易于测试，可注入 Mock 实现 |
| **可维护性** | 修改实现需要改动多处代码 | 只需修改配置，调用方无感知 |
| **复用性** | 依赖写死，难以复用 | 灵活配置，易于复用 |

### 12.1.3 依赖注入与 Clean Architecture

在 Clean Architecture 中，依赖注入是实现**依赖倒置原则（DIP）** 的关键手段：

```
┌─────────────────────────────────────────────────────────────┐
│                    Presentation Layer                        │
│  ┌─────────────┐                                            │
│  │   BlogBloc  │ ◄──── 依赖 BlogRepository (接口)           │
│  └─────────────┘                                            │
└─────────────────────────────────────────────────────────────┘
                              │
                              │ GetIt 注入具体实现
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      Domain Layer                            │
│  ┌─────────────────────┐                                    │
│  │  BlogRepository     │ ◄──── 抽象接口 (定义在 Domain 层)  │
│  │  (abstract class)   │                                    │
│  └─────────────────────┘                                    │
└─────────────────────────────────────────────────────────────┘
                              ▲
                              │ 实现
┌─────────────────────────────────────────────────────────────┐
│                       Data Layer                             │
│  ┌─────────────────────┐    ┌──────────────────────────┐   │
│  │ BlogRepositoryImpl  │───►│ BlogRemoteDataSourceImpl │   │
│  └─────────────────────┘    └──────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

**依赖方向**：高层模块不依赖低层模块，两者都依赖抽象（接口）。

---

## 12.2 依赖注入方案对比

Flutter 生态中有多种依赖注入方案，以下是主流方案对比：

### 12.2.1 方案对比表

| 特性 | GetIt | Provider | Riverpod | Injectable |
|------|-------|----------|----------|------------|
| **类型** | Service Locator | DI + 状态管理 | DI + 状态管理 | 代码生成 DI |
| **学习曲线** | ⭐ 简单 | ⭐⭐ 中等 | ⭐⭐⭐ 较陡 | ⭐⭐ 中等 |
| **与 Widget 树耦合** | ❌ 无关 | ✅ 强耦合 | ✅ 强耦合 | ❌ 无关 |
| **编译时安全** | ❌ 运行时检查 | ❌ 运行时检查 | ✅ 编译时检查 | ✅ 编译时检查 |
| **代码生成** | ❌ 不需要 | ❌ 不需要 | ❌ 不需要 | ✅ 需要 |
| **异步初始化** | ✅ 支持 | ⚠️ 需配合 FutureProvider | ✅ 支持 | ✅ 支持 |
| **作用域管理** | ✅ 支持 | ✅ 支持 | ✅ 支持 | ✅ 支持 |
| **适用场景** | 服务层 DI | 状态 + UI 交互 | 复杂状态管理 | 大型项目 |
| **与 BLoC 配合** | ⭐⭐⭐ 完美 | ⭐⭐ 一般 | ⭐⭐ 一般 | ⭐⭐⭐ 完美 |

### 12.2.2 各方案简介

**1. GetIt (Service Locator)**

```dart
// 注册
getIt.registerLazySingleton<ApiClient>(() => ApiClient());

// 使用
final apiClient = getIt<ApiClient>();
```

**2. Provider**

```dart
// 注册（需要在 Widget 树中）
MultiProvider(
  providers: [
    Provider<ApiClient>(create: (_) => ApiClient()),
  ],
  child: MyApp(),
)

// 使用（必须在 Widget 树中）
final apiClient = context.read<ApiClient>();
```

**3. Riverpod**

```dart
// 定义（全局）
final apiClientProvider = Provider<ApiClient>((ref) => ApiClient());

// 使用
final apiClient = ref.watch(apiClientProvider);
```

**4. Injectable（基于 GetIt + 代码生成）**

```dart
// 使用注解
@singleton
class ApiClient {}

// 自动生成注册代码
await configureDependencies();
```

### 12.2.3 为什么选择 GetIt

本项目选择 GetIt 的理由：

| 理由 | 说明 |
|------|------|
| **简单直接** | 无需代码生成，API 简洁，5 分钟上手 |
| **与 Widget 树解耦** | 在任何地方都能获取依赖，不限于 Widget 中 |
| **与 BLoC 完美配合** | BLoC 已负责状态管理，GetIt 专注于 DI |
| **灵活的注册方式** | 支持单例、懒加载、工厂等多种模式 |
| **社区成熟** | 使用广泛，文档完善，问题容易解决 |

**关键决策**:

- 状态管理 → BLoC（已在第三章引入）
- 依赖注入 → GetIt（本章）

这样职责分明，避免一个库承担过多责任。

---

## 12.3 GetIt 实现详解

### 12.3.1 添加依赖

```yaml
# pubspec.yaml
dependencies:
  get_it: ^8.0.3
```

```bash
flutter pub get
```

### 12.3.2 创建注入配置文件

`lib/core/di/injection.dart`

```dart
import 'package:flutter/widgets.dart';
import 'package:get_it/get_it.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../network/api_client.dart';
import '../settings/settings_cubit.dart';
import '../../features/blog/data/datasources/blog_remote_datasource.dart';
import '../../features/blog/data/repositories/blog_repository_impl.dart';
import '../../features/blog/domain/repositories/blog_repository.dart';
import '../../features/blog/presentation/bloc/blog_bloc.dart';

/// 全局依赖注入容器实例
///
/// 使用方式:
/// ```dart
/// // 获取单例
/// final apiClient = getIt<ApiClient>();
///
/// // 获取工厂实例(每次调用创建新实例)
/// final blogBloc = getIt<BlogBloc>();
/// ```
final GetIt getIt = GetIt.instance;

/// 初始化依赖注入
///
/// 在应用启动时调用此方法初始化所有依赖
/// 必须在 runApp() 之前调用
Future<void> setupDependencies() async {
  // ==================== Flutter Binding ====================
  // 确保 Flutter binding 初始化 (SharedPreferences 需要)
  WidgetsFlutterBinding.ensureInitialized();

  // ==================== 外部依赖 ====================
  // SharedPreferences (异步初始化,需要 await)
  final sharedPreferences = await SharedPreferences.getInstance();
  getIt.registerSingleton<SharedPreferences>(sharedPreferences);

  // ==================== 核心服务 ====================
  // ApiClient - 网络请求客户端 (单例)
  getIt.registerLazySingleton<ApiClient>(() => ApiClient());

  // ==================== Blog 模块 ====================
  _setupBlogModule();

  // ==================== Settings 模块 ====================
  _setupSettingsModule();
}

/// 配置 Blog 模块依赖
void _setupBlogModule() {
  // DataSource - 数据源 (单例)
  getIt.registerLazySingleton<BlogRemoteDataSource>(
    () => BlogRemoteDataSourceImpl(getIt<ApiClient>()),
  );

  // Repository - 仓储 (单例)
  getIt.registerLazySingleton<BlogRepository>(
    () => BlogRepositoryImpl(getIt<BlogRemoteDataSource>()),
  );

  // Bloc - 业务逻辑组件 (工厂,每次创建新实例)
  // 使用 Factory 是因为每个页面需要独立的 Bloc 实例
  getIt.registerFactory<BlogBloc>(
    () => BlogBloc(getIt<BlogRepository>()),
  );
}

/// 配置 Settings 模块依赖
void _setupSettingsModule() {
  // SettingsCubit - 设置状态管理 (单例)
  // 使用单例是因为设置是全局共享的
  getIt.registerLazySingleton<SettingsCubit>(
    () => SettingsCubit(),
  );
}

/// 重置依赖注入容器
///
/// 主要用于测试场景,重置所有已注册的依赖
Future<void> resetDependencies() async {
  await getIt.reset();
}
```

### 12.3.3 在 main.dart 中初始化

```dart
import 'core/di/injection.dart';

void main() async {
  // 初始化依赖注入容器
  // 必须在 runApp() 之前完成
  await setupDependencies();

  runApp(const MyApp());
}
```

### 12.3.4 在页面中使用

```dart
import '../../../../core/di/injection.dart';
import '../bloc/blog_bloc.dart';

class BlogPage extends StatelessWidget {
  const BlogPage({super.key});

  @override
  Widget build(BuildContext context) {
    return BlocProvider(
      // 通过 getIt 获取 BlogBloc 实例
      create: (context) => getIt<BlogBloc>()..add(const LoadBlogData()),
      child: const _BlogContent(),
    );
  }
}
```

---

## 12.4 注册方式详解

GetIt 提供三种主要的注册方式，适用于不同场景：

### 12.4.1 注册方式对比

| 注册方式 | 创建时机 | 实例数量 | 适用场景 |
|----------|----------|----------|----------|
| `registerSingleton` | 注册时立即创建 | 全局唯一 | 需要预加载的服务 |
| `registerLazySingleton` | 首次获取时创建 | 全局唯一 | 大多数服务层组件 |
| `registerFactory` | 每次获取都创建 | 每次新实例 | BLoC/Cubit、临时对象 |

### 12.4.2 registerSingleton - 立即单例

```dart
// 注册时立即创建实例
// 适用于：需要异步初始化、必须预加载的服务

final sharedPreferences = await SharedPreferences.getInstance();
getIt.registerSingleton<SharedPreferences>(sharedPreferences);

// 特点：
// - 注册时就创建实例（需要 await）
// - 全局唯一，所有调用返回同一实例
// - 适合需要提前初始化的外部依赖
```

### 12.4.3 registerLazySingleton - 懒加载单例

```dart
// 首次调用 getIt<T>() 时才创建实例
// 适用于：大多数服务层组件

getIt.registerLazySingleton<ApiClient>(() => ApiClient());
getIt.registerLazySingleton<BlogRepository>(
  () => BlogRepositoryImpl(getIt<BlogRemoteDataSource>()),
);

// 特点：
// - 延迟创建，节省启动时间
// - 全局唯一，所有调用返回同一实例
// - 适合无状态的服务类
```

### 12.4.4 registerFactory - 工厂模式

```dart
// 每次调用 getIt<T>() 都创建新实例
// 适用于：BLoC、有状态的临时对象

getIt.registerFactory<BlogBloc>(
  () => BlogBloc(getIt<BlogRepository>()),
);

// 特点：
// - 每次调用都创建新实例
// - 适合需要独立状态的组件
// - BLoC/Cubit 必须使用此方式（每个页面需要独立实例）
```

### 12.4.5 决策流程图

```
需要注册一个依赖
        │
        ▼
   需要异步初始化？
     ╱        ╲
   是          否
    │           │
    ▼           ▼
registerSingleton   需要多个实例？
                     ╱        ╲
                   是          否
                    │           │
                    ▼           ▼
              registerFactory  registerLazySingleton
```

---

## 12.5 判断哪些组件需要注入

### 12.5.1 需要注入的组件

| 组件类型 | 是否注入 | 注册方式 | 原因 |
|----------|----------|----------|------|
| **ApiClient** | ✅ | LazySingleton | 全局唯一，管理网络配置 |
| **DataSource** | ✅ | LazySingleton | 封装数据访问，便于替换 |
| **Repository** | ✅ | LazySingleton | 业务逻辑层，接口抽象 |
| **BLoC/Cubit** | ✅ | Factory | 每个页面需要独立状态 |
| **全局 Cubit** | ✅ | LazySingleton | 如 SettingsCubit，全局共享 |
| **外部 SDK** | ✅ | Singleton | 如 SharedPreferences |

### 12.5.2 不需要注入的组件

| 组件类型 | 是否注入 | 原因 |
|----------|----------|------|
| **Widget** | ❌ | Widget 由 Flutter 框架管理 |
| **Model/Entity** | ❌ | 纯数据类，无依赖 |
| **工具函数** | ❌ | 静态方法，无需实例化 |
| **常量配置** | ❌ | 直接使用静态常量 |
| **简单页面状态** | ❌ | 用 StatefulWidget 即可 |

### 12.5.3 判断原则

问自己以下问题：

1. **这个类有外部依赖吗？**
   - 是 → 考虑注入
   - 否 → 通常不需要注入

2. **这个类需要被测试时替换为 Mock 吗？**
   - 是 → 必须注入
   - 否 → 可以不注入

3. **这个类的实例需要全局共享吗？**
   - 是 → 注入为 Singleton
   - 否 → 考虑是否需要注入

4. **这个类是否跨越架构层边界？**
   - 是（如 Repository）→ 必须注入
   - 否 → 可以不注入

---

## 12.6 依赖链与自动解析

GetIt 会自动解析依赖链，按正确顺序创建实例：

### 12.6.1 依赖链示例

```dart
// 注册顺序可以任意，GetIt 会自动处理依赖关系
getIt.registerLazySingleton<ApiClient>(() => ApiClient());

getIt.registerLazySingleton<BlogRemoteDataSource>(
  () => BlogRemoteDataSourceImpl(getIt<ApiClient>()),  // 依赖 ApiClient
);

getIt.registerLazySingleton<BlogRepository>(
  () => BlogRepositoryImpl(getIt<BlogRemoteDataSource>()),  // 依赖 DataSource
);

getIt.registerFactory<BlogBloc>(
  () => BlogBloc(getIt<BlogRepository>()),  // 依赖 Repository
);
```

### 12.6.2 解析过程

当调用 `getIt<BlogBloc>()` 时：

```
1. getIt<BlogBloc>()
   │
   ├─► 需要 BlogRepository
   │   │
   │   ├─► 需要 BlogRemoteDataSource
   │   │   │
   │   │   ├─► 需要 ApiClient
   │   │   │   │
   │   │   │   └─► ApiClient 无依赖，创建并返回
   │   │   │
   │   │   └─► 使用 ApiClient 创建 BlogRemoteDataSourceImpl
   │   │
   │   └─► 使用 DataSource 创建 BlogRepositoryImpl
   │
   └─► 使用 Repository 创建 BlogBloc，返回新实例
```

---

## 12.7 模块化组织

当项目变大时，建议按模块组织依赖注入：

### 12.7.1 目录结构

```
lib/
  core/
    di/
      injection.dart           # 主入口，调用各模块配置
      modules/
        core_module.dart       # 核心服务（ApiClient, SharedPreferences）
        blog_module.dart       # Blog 模块依赖
        settings_module.dart   # Settings 模块依赖
```

### 12.7.2 模块化示例

`lib/core/di/modules/blog_module.dart`

```dart
import 'package:get_it/get_it.dart';
import '../../../features/blog/data/datasources/blog_remote_datasource.dart';
import '../../../features/blog/data/repositories/blog_repository_impl.dart';
import '../../../features/blog/domain/repositories/blog_repository.dart';
import '../../../features/blog/presentation/bloc/blog_bloc.dart';
import '../../network/api_client.dart';

/// 配置 Blog 模块依赖
void setupBlogModule(GetIt getIt) {
  getIt.registerLazySingleton<BlogRemoteDataSource>(
    () => BlogRemoteDataSourceImpl(getIt<ApiClient>()),
  );

  getIt.registerLazySingleton<BlogRepository>(
    () => BlogRepositoryImpl(getIt<BlogRemoteDataSource>()),
  );

  getIt.registerFactory<BlogBloc>(
    () => BlogBloc(getIt<BlogRepository>()),
  );
}
```

`lib/core/di/injection.dart`

```dart
import 'modules/core_module.dart';
import 'modules/blog_module.dart';
import 'modules/settings_module.dart';

Future<void> setupDependencies() async {
  await setupCoreModule(getIt);   // 核心服务（需要 await）
  setupBlogModule(getIt);         // Blog 模块
  setupSettingsModule(getIt);     // Settings 模块
}
```

---

## 12.8 测试中使用

依赖注入的主要优势之一是便于测试：

### 12.8.1 替换为 Mock

```dart
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';

// 创建 Mock 类
class MockBlogRepository extends Mock implements BlogRepository {}

void main() {
  late MockBlogRepository mockRepository;
  late BlogBloc bloc;

  setUp(() {
    // 重置 GetIt
    getIt.reset();

    // 注册 Mock
    mockRepository = MockBlogRepository();
    getIt.registerSingleton<BlogRepository>(mockRepository);

    // 创建被测对象
    bloc = BlogBloc(getIt<BlogRepository>());
  });

  test('should load banners', () async {
    // Arrange
    when(() => mockRepository.getBanners())
        .thenAnswer((_) async => Success([...]));

    // Act
    bloc.add(const LoadBlogData());

    // Assert
    await expectLater(
      bloc.stream,
      emits(isA<BlogLoaded>()),
    );
  });
}
```

### 12.8.2 测试配置文件

`test/core/di/test_injection.dart`

```dart
import 'package:get_it/get_it.dart';
import 'package:mocktail/mocktail.dart';

final getIt = GetIt.instance;

/// 配置测试环境的依赖
Future<void> setupTestDependencies() async {
  await getIt.reset();

  // 注册所有 Mock
  getIt.registerSingleton<BlogRepository>(MockBlogRepository());
  getIt.registerSingleton<ApiClient>(MockApiClient());
}
```

---

## 12.9 常见问题

### Q1: GetIt 和 Provider 可以一起用吗？

**可以**。常见模式：

- GetIt：管理服务层依赖（ApiClient, Repository）
- Provider/BlocProvider：管理 UI 层状态（BLoC, Cubit）

```dart
BlocProvider(
  // GetIt 创建 BLoC，BlocProvider 管理生命周期
  create: (context) => getIt<BlogBloc>(),
  child: BlogPage(),
)
```

### Q2：循环依赖怎么办？

GetIt 不支持循环依赖，会抛出异常。解决方案：

1. **重新设计架构**：循环依赖通常意味着设计问题
2. **引入中间层**：通过接口或事件解耦
3. **延迟注入**：使用 `getIt.getAsync()` 或回调

### Q3：如何处理多环境配置？

```dart
enum Environment { dev, staging, prod }

Future<void> setupDependencies(Environment env) async {
  switch (env) {
    case Environment.dev:
      getIt.registerSingleton<ApiClient>(ApiClient(baseUrl: 'dev.api.com'));
      break;
    case Environment.prod:
      getIt.registerSingleton<ApiClient>(ApiClient(baseUrl: 'api.com'));
      break;
  }
}
```

### Q4：如何调试依赖注入问题？

```dart
// 检查是否已注册
if (getIt.isRegistered<ApiClient>()) {
  print('ApiClient 已注册');
}

// 开启详细日志
GetIt.I.allowReassignment = true;  // 允许覆盖注册（仅调试用）
```

---

## 12.10 小结

本章介绍了依赖注入的概念和 GetIt 的使用方法：

| 主题 | 要点 |
|------|------|
| **核心概念** | 对象不自己创建依赖，而是由外部注入 |
| **方案选择** | GetIt 简单、与 BLoC 配合好、与 Widget 树解耦 |
| **注册方式** | Singleton（立即）、LazySingleton（延迟）、Factory（每次新建） |
| **判断原则** | 有外部依赖、需要 Mock、跨层边界 → 需要注入 |
| **组织方式** | 按模块拆分，主入口统一调用 |
| **测试支持** | 轻松替换为 Mock，便于单元测试 |

**项目文件结构**:

```
lib/core/di/
  injection.dart          # 依赖注入主入口
```

**最佳实践**:

1. ✅ 在 `main()` 中 `runApp()` 之前初始化
2. ✅ Repository/DataSource 用 LazySingleton
3. ✅ BLoC/Cubit 用 Factory（除非是全局共享的）
4. ✅ 依赖接口而非实现
5. ✅ 按模块组织注册代码
6. ❌ 不要在 Widget 中直接 new 依赖
7. ❌ 不要注册无依赖的简单工具类
