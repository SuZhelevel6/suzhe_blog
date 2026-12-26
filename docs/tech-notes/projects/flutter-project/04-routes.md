---
title: 路由系统与页面框架
description: 组织页面入口、导航状态与公共布局。
date: 2025-12-14T14:43:16+08:00
book: /tech-notes/projects/Flutter项目搭建指南
chapter: 4
---

# 路由系统与页面框架 {#第四章-路由系统和页面框架}

> **对应提交**: `d4f599b` feat：实现 go_router 路由管理和页面框架
>
> **本章目标**：使用 go_router 实现声明式路由管理，搭建多标签页面框架。

## 4.1 架构设计概述

路由系统是应用导航的核心基础设施，负责管理页面跳转、URL 解析、导航栏状态、深度链接等功能。

**核心组件**

**1. go_router（路由引擎）**
- **职责**：提供声明式路由配置，管理路由栈、URL 解析、页面跳转等核心功能
- **实现方式**：使用 `GoRouter` 类定义路由表，通过 `GoRoute` 配置路径和页面映射，支持 `ShellRoute` 实现嵌套导航
- **核心功能**:
  - 路径匹配：支持静态路径（/blog）和动态参数（/user/:id）
  - 路由守卫：通过 redirect 实现权限检查和条件跳转
  - Deep Link：自动解析 URL，支持 Web 和移动端深度链接
  - 错误处理：内置 errorBuilder 处理 404 和路由错误

**2. AppRouter（路由配置）**
- **职责**：封装 GoRouter 配置，定义应用的路由表，管理 Splash 和主应用路由的分离
- **实现方式**：静态类提供 `createRouter()` 方法创建 GoRouter 实例，使用 `ShellRoute` 包裹主功能页面实现导航栏外壳
- **设计特点**:
  - Splash 独立路由：启动页不在 ShellRoute 内，避免显示导航栏
  - 平台适配：桌面端使用 ShellRoute 显示侧边导航，移动端直接展示页面
  - 嵌套路由：Settings 页面的子路由通过 routes 参数配置

**3. ShellRoute（导航外壳）**
- **职责**：为子路由提供持久化的外壳界面，实现导航栏在页面切换时保持不变
- **实现方式**：包裹所有主功能路由，builder 返回带导航栏的布局组件，child 参数是当前路由的页面
- **使用场景**:
  - 桌面端：AppDeskNavigation（侧边导航栏 + 内容区）
  - 移动端：直接展示页面，不使用 ShellRoute

**4. AppDeskNavigation（桌面导航）**
- **职责**：桌面端的侧边导航栏组件，提供导航菜单、路由跳转、当前页高亮等功能
- **实现方式**：接收 content 作为内容区，使用 Row 布局实现侧边栏 + 内容的分栏结构
- **导航逻辑**：监听当前路由路径，高亮对应菜单项，点击菜单使用 `context.go()` 跳转

**5. AppTab（导航模型）**
- **职责**：定义应用的主导航标签数据模型，包含路径、图标、标题等信息
- **实现方式**：使用枚举定义所有标签，每个标签包含 path、icon、title、国际化 key 等属性
- **使用位置**：AppDeskNavigation 读取 AppTab 列表渲染导航菜单

**路由流转**

```
[应用启动]
   ↓
[GoRouter.initialLocation = '/'] → Splash 页面
   ↓ 启动完成后
[context.go('/widget')] → 跳转到首页
   ↓
[GoRouter 匹配路由] /widget
   ↓
[判断平台] 是否桌面端?
   ├─ 是 → ShellRoute
   │         ↓
   │      AppDeskNavigation(侧边导航 + WidgetPage)
   │
   └─ 否 → 直接渲染 WidgetPage

[用户点击导航菜单]
   ↓
[context.go('/blog')] → 触发路由跳转
   ↓
[GoRouter 匹配路由] /blog
   ↓
[ShellRoute.builder] 保持 AppDeskNavigation 不变
   ↓
[ShellRoute.child] 更新为 BlogPage
   ↓
[UI 重建] 导航栏保持,内容区更新为 BlogPage
```

**设计优势**
1. **声明式配置**：所有路由在一处定义，结构清晰，易于维护
2. **平台适配**：通过 PlatformAdapter 自动适配桌面端和移动端的导航方式
3. **持久化导航**：ShellRoute 确保导航栏在页面切换时不重建，提升性能
4. **类型安全**：路径使用字符串常量，编译期可检查
5. **Deep Link 支持**：自动解析 URL，支持 Web 分享和移动端唤起
6. **错误处理**：统一的 404 页面，提供返回首页功能

**路由结构**

```
/ (Splash)                        ← 独立路由
│
└─ ShellRoute (桌面端)            ← 导航外壳
    ├─ /widget                    ← 组件库页面
    ├─ /blog                      ← 博客页面
    ├─ /painter                   ← 画板页面
    ├─ /knowledge                 ← 知识库页面
    ├─ /tools                     ← 工具页面
    ├─ /account                   ← 账号页面
    └─ /settings                  ← 设置页面
        ├─ /settings/theme_mode   ← 主题模式设置
        ├─ /settings/theme_color  ← 主题色设置
        ├─ /settings/font         ← 字体设置
        ├─ /settings/language     ← 语言设置
        ├─ /settings/version      ← 版本信息
        └─ /settings/logs         ← 日志查看器
```

**使用场景**
- **应用启动**：从 Splash 自动跳转到首页
- **页面跳转**：点击导航菜单切换页面
- **嵌套导航**：Settings 页面内的子页面跳转
- **Deep Link**：通过 URL 直接访问特定页面
- **错误处理**：访问不存在的路径显示 404 页面

---

## 4.2 为什么选择 go_router？

**传统路由的问题**:
```dart
// ❌ 命令式路由：代码冗长，类型不安全
Navigator.push(
  context,
  MaterialPageRoute(builder: (context) => BlogPage()),
);

// ❌ 不支持 Deep Link
// ❌ 不支持路由守卫
// ❌ 嵌套路由复杂
```

**go_router 的优势**:
- ✅ 声明式路由配置
- ✅ 支持 Deep Link 和 Web URL
- ✅ 类型安全的路由导航
- ✅ 支持 ShellRoute（嵌套导航）
- ✅ 内置错误页面处理
- ✅ 路由重定向和守卫

---

## 4.3 路由配置

### 4.3.1 AppRouter 设计

`lib/core/router/app_router.dart`

```dart
import 'package:go_router/go_router.dart';
import '../platform/platform_adapter.dart';
import '../navigation/view/desktop/app_desk_navigation.dart';
import '../app/splash/splash_page.dart';
// ...导入各页面

/// AppRouter: 应用路由配置
///
/// 使用 ShellRoute 实现导航栏外壳
class AppRouter {
  /// 创建 GoRouter 实例
  static GoRouter createRouter() {
    // Splash 路由（独立，不在 ShellRoute 内）
    final splashRoute = GoRoute(
      path: '/',
      builder: (context, state) => const FlutterRunSplash(),
    );

    // 主功能路由（除去 Splash）
    final mainRoutes = [
      GoRoute(
        path: '/widget',
        builder: (context, state) => const WidgetPage(),
      ),
      GoRoute(
        path: '/blog',
        builder: (context, state) => const BlogPage(),
      ),
      GoRoute(
        path: '/settings',
        builder: (context, state) => const SettingsPage(),
        routes: [
          // 子路由：设置页面的各个子页面
          GoRoute(
            path: 'theme_mode',  // 完整路径: /settings/theme_mode
            builder: (context, state) => const ThemeModePage(),
          ),
          GoRoute(
            path: 'theme_color',
            builder: (context, state) => const ThemeColorPage(),
          ),
          GoRoute(
            path: 'language',
            builder: (context, state) => const LanguageSettingPage(),
          ),
        ],
      ),
    ];

    return GoRouter(
      initialLocation: '/', // 初始路由为 Splash
      routes: <RouteBase>[
        // Splash 路由（独立）
        splashRoute,

        // 主体路由 - 根据平台判断是否使用 ShellRoute
        if (PlatformAdapter.isDesktopUI)
          ShellRoute(
            // 桌面端：使用 ShellRoute 包裹导航栏
            builder: (context, state, Widget child) =>
                AppDeskNavigation(content: child),
            routes: mainRoutes,
          ),
        if (!PlatformAdapter.isDesktopUI)
          // 移动端：直接使用路由
          ...mainRoutes,
      ],
      // 错误页面
      errorBuilder: (context, state) => Scaffold(
        body: Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.error_outline, size: 64, color: Colors.red),
              const SizedBox(height: 16),
              Text('页面不存在: ${state.uri}'),
              ElevatedButton(
                onPressed: () => context.go('/widget'),
                child: const Text('返回首页'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
```

**设计要点**:
1. **Splash 独立路由**：不在导航栏外壳内，避免显示导航栏
2. **ShellRoute 条件使用**：桌面端使用外壳，移动端不使用
3. **子路由配置**：使用 `routes` 参数定义嵌套路由
4. **错误处理**：提供友好的 404 页面

---

### 4.2.2 ShellRoute 原理

**ShellRoute 的作用**：为一组路由提供共同的外壳（如导航栏）

```
┌─────────────────────────────────────┐
│   AppDeskNavigation (外壳)         │
│  ┌─────────────┬─────────────────┐ │
│  │ Navigation  │                 │ │
│  │   Rail      │     child       │ │  ← child 根据路由变化
│  │  (侧边栏)   │  (WidgetPage/   │ │
│  │             │   BlogPage/...) │ │
│  └─────────────┴─────────────────┘ │
└─────────────────────────────────────┘
```

**路由导航示例**:

```dart
// 在任意页面中导航
context.go('/blog');          // 跳转到博客页面
context.go('/settings/theme_mode');  // 跳转到主题设置
context.push('/settings');    // 压栈导航（可返回）
context.pop();                // 返回上一页
```

---

## 4.4 AppTab 导航模型

### 4.4.1 定义导航标签

`lib/core/navigation/model/app_tab.dart`

```dart
import 'package:flutter/material.dart';

/// 应用标签页枚举
///
/// 定义应用的所有主要功能模块
enum AppTab {
  widget('/widget', Icons.widgets_outlined),
  blog('/blog', Icons.article_outlined),
  painter('/painter', Icons.brush_outlined),
  knowledge('/knowledge', Icons.school_outlined),
  tools('/tools', Icons.build_outlined),
  account('/account', Icons.person_outlined);

  final String path;
  final IconData icon;

  const AppTab(this.path, this.icon);

  /// 获取国际化标签
  String label(BuildContext context) {
    final l10n = context.l10n;
    switch (this) {
      case AppTab.widget:
        return l10n.navWidget;
      case AppTab.blog:
        return l10n.navBlog;
      case AppTab.painter:
        return l10n.navPainter;
      case AppTab.knowledge:
        return l10n.navKnowledge;
      case AppTab.tools:
        return l10n.navTools;
      case AppTab.account:
        return l10n.navAccount;
    }
  }
}
```

**设计优势**:
- ✅ 集中管理所有标签页配置
- ✅ 类型安全的枚举
- ✅ 图标和路径关联
- ✅ 方便扩展新标签页

---

## 4.5 集成 MaterialApp

### 4.5.1 创建 RouterApp

`lib/core/router/app_router.dart`（续）

```dart
/// 创建 MaterialApp.router 实例
static Widget createRouterApp() {
  final router = createRouter();

  // 创建全局的 SettingsCubit 实例
  return BlocProvider(
    create: (context) => SettingsCubit()..init(),
    child: BlocBuilder<SettingsCubit, dynamic>(
      builder: (context, settingsState) {
        final settings = context.watch<SettingsCubit>().state;

        // 根据语言代码确定 Locale
        Locale? locale;
        if (settings.languageCode != null) {
          locale = Locale(settings.languageCode!);
        }

        return MaterialApp.router(
          title: 'Flutter Run',
          debugShowCheckedModeBanner: false,
          routerConfig: router,  // ✅ 使用 GoRouter

          // 国际化配置
          locale: locale,
          localizationsDelegates: const [
            AppLocalizationsDelegate(),
            GlobalMaterialLocalizations.delegate,
            GlobalWidgetsLocalizations.delegate,
            GlobalCupertinoLocalizations.delegate,
          ],
          supportedLocales: const [
            Locale('zh', 'CN'), // 简体中文
            Locale('en', 'US'), // 英文
          ],

          // 主题配置（根据设置动态切换）
          themeMode: settings.themeMode,
          theme: ThemeData(
            colorScheme: ColorScheme.fromSeed(
              seedColor: settings.themeColor,
            ),
            useMaterial3: true,
          ),
          darkTheme: ThemeData(
            colorScheme: ColorScheme.fromSeed(
              seedColor: settings.themeColor,
              brightness: Brightness.dark,
            ),
            useMaterial3: true,
          ),

          // 字体缩放
          builder: (context, child) {
            return MediaQuery(
              data: MediaQuery.of(context).copyWith(
                textScaler: TextScaler.linear(settings.fontScale),
              ),
              child: child!,
            );
          },
        );
      },
    ),
  );
}
```

**设计要点**:
1. **全局 SettingsCubit**：管理应用设置状态
2. **响应式主题**：根据设置动态切换主题色和模式
3. **国际化集成**：支持中英文切换
4. **字体缩放**：支持用户自定义字体大小

---

## 4.6 小结

本章完成了路由系统的搭建：

| 组件 | 职责 | 文件 |
|------|------|------|
| **AppRouter** | 路由配置和创建 | `core/router/app_router.dart` |
| **AppTab** | 导航标签模型 | `core/navigation/model/app_tab.dart` |
| **ShellRoute** | 桌面端导航外壳 | 条件使用 |
| **GoRouter** | 声明式路由管理 | go_router 包 |

**下一章**：实现桌面端的响应式布局和自定义窗口控制。
