---
title: 启动页实现
description: 把初始化任务和第一屏的显示时机串起来。
date: 2025-12-14T14:43:16+08:00
book: /tech-notes/projects/Flutter项目搭建指南
chapter: 7
---

# 启动页实现 {#第七章-启动页实现}

> **对应提交**: `05837e4` feat(splash): 实现路由方式的 Splash 启动页及淡入动画
>
> **本章目标**：实现带动画的 Splash 页面，监听启动状态并自动跳转到首页。

## 7.1 Splash 设计方案

**需求**:
1. 显示应用 Logo 和名称
2. 显示启动动画（淡入效果）
3. 监听启动状态
4. 启动成功后自动跳转到首页

**设计方案**：使用 FxStarter 的 `AppStartListener`

---

## 7.2 实现 FlutterRunSplash

`lib/core/app/splash/splash_page.dart`

```dart
import 'package:flutter/material.dart';
import 'package:fx_boot_starter/fx_boot_starter.dart';
import 'package:go_router/go_router.dart';
import '../app_config.dart';
import '../../logging/app_logger.dart';

/// Flutter Run Splash 页面
///
/// 使用 FxStarter 的 AppStartListener 监听启动状态
class FlutterRunSplash extends StatelessWidget {
  const FlutterRunSplash({super.key});

  @override
  Widget build(BuildContext context) {
    return AppStartListener<AppConfig>(
      onStartSuccess: (context, config) {
        AppLogger.info('Splash 监听到启动成功，准备跳转到首页');

        // 延迟 500ms 后跳转（让动画完成）
        Future.delayed(const Duration(milliseconds: 500), () {
          if (context.mounted) {
            context.go('/widget');  // 跳转到首页
          }
        });
      },
      builder: (context) {
        return const Scaffold(
          body: Center(
            child: _SplashContent(),
          ),
        );
      },
    );
  }
}

/// Splash 内容（Logo + 动画）
class _SplashContent extends StatefulWidget {
  const _SplashContent();

  @override
  State<_SplashContent> createState() => _SplashContentState();
}

class _SplashContentState extends State<_SplashContent>
    with SingleTickerProviderStateMixin {
  late AnimationController _controller;
  late Animation<double> _fadeAnimation;

  @override
  void initState() {
    super.initState();

    // 创建动画控制器
    _controller = AnimationController(
      duration: const Duration(milliseconds: 800),
      vsync: this,
    );

    // 淡入动画
    _fadeAnimation = Tween<double>(begin: 0.0, end: 1.0).animate(
      CurvedAnimation(
        parent: _controller,
        curve: Curves.easeIn,
      ),
    );

    // 启动动画
    _controller.forward();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return FadeTransition(
      opacity: _fadeAnimation,
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          // Logo
          Icon(
            Icons.flutter_dash,
            size: 120,
            color: Theme.of(context).colorScheme.primary,
          ),
          const SizedBox(height: 24),

          // 应用名称
          Text(
            'Flutter Run',
            style: Theme.of(context).textTheme.headlineLarge?.copyWith(
                  fontWeight: FontWeight.bold,
                  color: Theme.of(context).colorScheme.primary,
                ),
          ),
          const SizedBox(height: 16),

          // 加载指示器
          SizedBox(
            width: 200,
            child: LinearProgressIndicator(
              backgroundColor: Colors.grey[200],
              valueColor: AlwaysStoppedAnimation<Color>(
                Theme.of(context).colorScheme.primary,
              ),
            ),
          ),
          const SizedBox(height: 16),

          // 提示文字
          Text(
            '正在加载...',
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                  color: Colors.grey,
                ),
          ),
        ],
      ),
    );
  }
}
```

**设计要点**:
1. **AppStartListener**：监听启动状态变化
2. **FadeTransition**：淡入动画效果
3. **自动跳转**：启动成功后自动导航到首页
4. **延迟跳转**：确保动画完成后再跳转

---

## 7.3 AppStartListener 原理

**工作流程**:
```
FxApplication.run()
  ↓
创建 AppStartNotifier（状态通知器）
  ↓
执行 repository.initApp()
  ↓
更新 AppStartNotifier 状态
  ↓
AppStartListener 监听到状态变化
  ↓
触发 onStartSuccess 回调
  ↓
执行跳转逻辑
```

**状态类型**:
```dart
enum AppStartState {
  loading,   // 加载中
  success,   // 成功
  error,     // 失败
}
```

---

## 7.4 路由集成

### 7.4.1 将 Splash 设为初始路由

`lib/core/router/app_router.dart`（已实现）

```dart
static GoRouter createRouter() {
  return GoRouter(
    initialLocation: '/',  // ✅ 初始路由为 Splash
    routes: <RouteBase>[
      // Splash 路由（独立，不在 ShellRoute 内）
      GoRoute(
        path: '/',
        builder: (context, state) => const FlutterRunSplash(),
      ),
      // ... 其他路由
    ],
  );
}
```

**为什么 Splash 独立？**
- ❌ 如果放在 ShellRoute 内，会显示导航栏（不符合预期）
- ✅ 独立路由确保 Splash 全屏显示

---

## 7.5 小结

本章完成了启动页实现：

| 组件 | 职责 | 文件 |
|------|------|------|
| **FlutterRunSplash** | Splash 页面 | `core/app/splash/splash_page.dart` |
| **AppStartListener** | 启动状态监听器 | FxStarter 提供 |
| **FadeTransition** | 淡入动画 | Flutter 内置 |
| **自动跳转** | 启动成功后导航 | context.go('/widget') |
