---
title: 桌面端适配与窗口控制
description: 按桌面平台的尺寸和交互方式调整窗口。
date: 2025-12-14T14:43:16+08:00
book: /tech-notes/projects/Flutter项目搭建指南
chapter: 5
---

# 桌面端适配与窗口控制 {#第五章-桌面端适配和窗口控制}

> **对应提交**:
> - `e7472c4` feat：优化桌面端 UI - 修复导航栏溢出并美化窗口控制按钮
> - `e961e5c` feat：隐藏 macOS 原生窗口控制按钮
>
> **本章目标**：实现桌面端的响应式布局、自定义窗口控制按钮、隐藏原生标题栏。

## 5.1 桌面端 UI 设计

### 5.1.1 AppDeskNavigation（桌面导航外壳）

`lib/core/navigation/view/desktop/app_desk_navigation.dart`

```dart
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../model/app_tab.dart';
import 'desk_navigation_rail.dart';
import 'window_buttons.dart';

/// 桌面端导航外壳
///
/// 左侧：NavigationRail（垂直导航栏）
/// 右侧：内容区域
/// 顶部：自定义窗口控制按钮
class AppDeskNavigation extends StatelessWidget {
  final Widget content;

  const AppDeskNavigation({
    super.key,
    required this.content,
  });

  @override
  Widget build(BuildContext context) {
    // 获取当前路由路径
    final location = GoRouterState.of(context).uri.path;
    final currentTab = AppTab.fromPath(location);

    return Scaffold(
      body: Row(
        children: [
          // 左侧：NavigationRail
          DeskNavigationRail(
            selectedTab: currentTab ?? AppTab.widget,
            onTabSelected: (tab) {
              context.go(tab.path);
            },
          ),

          // 分割线
          const VerticalDivider(width: 1, thickness: 1),

          // 右侧：内容区域
          Expanded(
            child: Column(
              children: [
                // 顶部：自定义窗口控制按钮（macOS）
                const WindowButtons(),

                // 内容
                Expanded(child: content),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
```

**布局示例**:
```
┌────────┬─────────────────────────────┐
│  Nav   │ Window Buttons (macOS)      │
│  Rail  ├─────────────────────────────┤
│        │                             │
│ Widget │                             │
│  Blog  │        Content              │
│  ...   │       (child)               │
│        │                             │
└────────┴─────────────────────────────┘
```

---

### 5.1.2 DeskNavigationRail（导航栏）

`lib/core/navigation/view/desktop/desk_navigation_rail.dart`

```dart
import 'package:flutter/material.dart';
import '../../model/app_tab.dart';

/// 桌面端导航栏（垂直）
class DeskNavigationRail extends StatelessWidget {
  final AppTab selectedTab;
  final ValueChanged<AppTab> onTabSelected;

  const DeskNavigationRail({
    super.key,
    required this.selectedTab,
    required this.onTabSelected,
  });

  @override
  Widget build(BuildContext context) {
    return NavigationRail(
      selectedIndex: selectedTab.index,
      onDestinationSelected: (index) {
        onTabSelected(AppTab.values[index]);
      },
      labelType: NavigationRailLabelType.all,  // 显示标签文字
      destinations: AppTab.values.map((tab) {
        return NavigationRailDestination(
          icon: Icon(tab.icon),
          selectedIcon: Icon(tab.activeIcon),
          label: Text(tab.label),
        );
      }).toList(),
    );
  }
}
```

**设计要点**:
- ✅ 使用 Flutter 内置的 NavigationRail 组件
- ✅ 自动显示图标和标签
- ✅ 根据 AppTab 枚举生成

---

## 5.2 自定义窗口控制按钮

### 5.2.1 为什么需要自定义窗口按钮？

**问题**：macOS 原生窗口控制按钮（红/黄/绿）占据顶部空间，与应用 UI 不协调。

**解决方案**：隐藏原生按钮，自定义实现窗口控制。

### 5.2.2 WindowButtons 实现

`lib/core/navigation/view/desktop/window_buttons.dart`

```dart
import 'package:flutter/material.dart';
import 'package:window_manager/window_manager.dart';
import '../../../platform/os.dart';

/// 自定义窗口控制按钮（仅 macOS）
class WindowButtons extends StatelessWidget {
  const WindowButtons({super.key});

  @override
  Widget build(BuildContext context) {
    // 仅在 macOS 上显示
    if (OS.current != OS.macos) {
      return const SizedBox.shrink();
    }

    return Container(
      height: 48,  // macOS 标题栏高度
      decoration: BoxDecoration(
        color: Theme.of(context).colorScheme.surface,
        border: Border(
          bottom: BorderSide(
            color: Theme.of(context).dividerColor,
            width: 1,
          ),
        ),
      ),
      child: Row(
        children: [
          const SizedBox(width: 16),

          // 关闭按钮
          _WindowButton(
            color: const Color(0xFFFF5F57),
            onTap: () => windowManager.close(),
            icon: Icons.close,
          ),
          const SizedBox(width: 8),

          // 最小化按钮
          _WindowButton(
            color: const Color(0xFFFFBD2E),
            onTap: () => windowManager.minimize(),
            icon: Icons.remove,
          ),
          const SizedBox(width: 8),

          // 最大化/恢复按钮
          FutureBuilder<bool>(
            future: windowManager.isMaximized(),
            builder: (context, snapshot) {
              final isMaximized = snapshot.data ?? false;
              return _WindowButton(
                color: const Color(0xFF28C940),
                onTap: () async {
                  if (isMaximized) {
                    await windowManager.unmaximize();
                  } else {
                    await windowManager.maximize();
                  }
                  // 触发重建
                  (context as Element).markNeedsBuild();
                },
                icon: isMaximized ? Icons.fullscreen_exit : Icons.fullscreen,
              );
            },
          ),

          const Spacer(),

          // 标题（可选）
          Text(
            'Flutter Run',
            style: Theme.of(context).textTheme.titleSmall,
          ),

          const Spacer(),
          const SizedBox(width: 80),  // 右侧留白
        ],
      ),
    );
  }
}

/// 单个窗口按钮
class _WindowButton extends StatefulWidget {
  final Color color;
  final VoidCallback onTap;
  final IconData icon;

  const _WindowButton({
    required this.color,
    required this.onTap,
    required this.icon,
  });

  @override
  State<_WindowButton> createState() => _WindowButtonState();
}

class _WindowButtonState extends State<_WindowButton> {
  bool _isHovered = false;

  @override
  Widget build(BuildContext context) {
    return MouseRegion(
      onEnter: (_) => setState(() => _isHovered = true),
      onExit: (_) => setState(() => _isHovered = false),
      child: GestureDetector(
        onTap: widget.onTap,
        child: Container(
          width: 12,
          height: 12,
          decoration: BoxDecoration(
            color: widget.color,
            shape: BoxShape.circle,
          ),
          child: _isHovered
              ? Icon(
                  widget.icon,
                  size: 8,
                  color: Colors.black54,
                )
              : null,
        ),
      ),
    );
  }
}
```

**设计要点**:
1. **macOS 风格**：红/黄/绿三色圆形按钮
2. **悬停显示图标**：鼠标悬停时显示功能图标
3. **动态状态**：最大化按钮根据窗口状态变化

---

## 5.3 隐藏原生窗口控制按钮

### 5.3.1 配置 window_manager

`lib/main.dart`（初始化部分）

```dart
import 'package:window_manager/window_manager.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // 初始化 window_manager（仅桌面端）
  if (PlatformAdapter.isDesktop) {
    await windowManager.ensureInitialized();

    // 配置窗口属性
    WindowOptions windowOptions = const WindowOptions(
      size: Size(1200, 800),           // 初始大小
      minimumSize: Size(800, 600),     // 最小大小
      center: true,                    // 居中显示
      backgroundColor: Colors.transparent,
      skipTaskbar: false,
      titleBarStyle: TitleBarStyle.hidden,  // ✅ 隐藏原生标题栏
    );

    windowManager.waitUntilReadyToShow(windowOptions, () async {
      await windowManager.show();
      await windowManager.focus();
    });
  }

  // 启动应用
  runApp(const MyApp());
}
```

**关键配置**:
- `titleBarStyle: TitleBarStyle.hidden`: 隐藏原生标题栏
- `size`: 设置初始窗口大小
- `minimumSize`: 限制最小窗口大小
- `center: true`: 启动时居中显示

---

## 5.4 响应式布局

### 5.4.1 PlatformAdapter 增强

`lib/core/platform/platform_adapter.dart`（续）

```dart
class PlatformAdapter {
  /// 是否为桌面端 UI（包括 Web 大屏）
  static bool get isDesktopUI {
    return OS.current.isDesktop;
  }

  /// 是否为移动端 UI
  static bool get isMobileUI {
    return OS.current.isMobile;
  }

  /// 获取内容区域最大宽度
  static double getMaxContentWidth(BuildContext context) {
    if (isDesktopUI) {
      return 1200.0;  // 桌面端限制最大宽度
    }
    return MediaQuery.of(context).size.width;  // 移动端全宽
  }

  /// 获取导航栏宽度
  static double getNavigationRailWidth() {
    return isDesktopUI ? 72.0 : 0.0;
  }
}
```

**使用示例**:

```dart
// 页面中使用
Widget build(BuildContext context) {
  return Center(
    child: ConstrainedBox(
      constraints: BoxConstraints(
        maxWidth: PlatformAdapter.getMaxContentWidth(context),
      ),
      child: content,
    ),
  );
}
```

---

## 5.5 小结

本章完成了桌面端的 UI 适配：

| 组件 | 职责 | 平台 |
|------|------|------|
| **AppDeskNavigation** | 桌面导航外壳 | Desktop |
| **DeskNavigationRail** | 垂直导航栏 | Desktop |
| **WindowButtons** | 自定义窗口按钮 | macOS |
| **TitleBarStyle.hidden** | 隐藏原生标题栏 | Desktop |
| **PlatformAdapter** | 平台差异适配 | All |

**下一章**：使用 FxStarter 框架管理应用启动生命周期。
