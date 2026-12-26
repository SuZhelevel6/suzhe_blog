---
title: Flutter 自定义绘制
description: 用 Canvas、Paint 与 Path 画出图形，理解局部重绘。
date: 2025-12-14T17:13:02+08:00
book: /tech-notes/cross-platform/flutter/Flutter笔记
chapter: 14
---

# Flutter 自定义绘制 {#十四、绑制系统}

绘制阶段把布局结果转换成画面。下面从 `CustomPainter` 入手，看一条路径怎样画到 `Canvas` 上，再判断什么时候需要重绘。

## 1. 绘制系统概述 {#_1-绑制系统概述}

### 1.1 Flutter 渲染管线

Flutter 的渲染过程可以分为以下几个阶段：

```
用户交互/状态变化
       ↓
   Widget 重建
       ↓
  Element 更新
       ↓
 RenderObject 布局（Layout）
       ↓
 RenderObject 绘制（Paint）
       ↓
   Layer 合成（Compositing）
       ↓
   光栅化（Rasterization）
       ↓
     屏幕显示
```

**各阶段说明：**

| 阶段 | 职责 | 关键类 |
|-----|------|-------|
| Widget | 声明式 UI 描述，不可变配置 | Widget, StatelessWidget, StatefulWidget |
| Element | Widget 的实例化，管理生命周期 | Element, ComponentElement, RenderObjectElement |
| RenderObject | 布局计算和绘制逻辑 | RenderObject, RenderBox, RenderSliver |
| Layer | 绘制结果的缓存和合成 | Layer, ContainerLayer, PictureLayer |

### 1.2 三棵树的关系

```
Widget 树              Element 树             RenderObject 树
(配置描述)             (实例管理)              (布局绘制)

Container ─────────► ComponentElement
    │                      │
    ▼                      ▼
  Center ──────────► SingleChildRenderObjectElement ──► RenderPositionedBox
    │                      │                                    │
    ▼                      ▼                                    ▼
CustomPaint ───────► SingleChildRenderObjectElement ──► RenderCustomPaint
                                                              │
                                                              ▼
                                                     调用 CustomPainter.paint()
```

**为什么需要三棵树？**

1. **Widget 树**：轻量级，频繁重建开销小
2. **Element 树**：复用机制，避免不必要的重建
3. **RenderObject 树**：重量级，只在必要时更新布局和绘制

### 1.3 Layer 层级与合成

Flutter 使用 Layer 树来管理绘制结果：

```
Layer 树结构：

         TransformLayer (根层)
              │
     ┌────────┼────────┐
     ▼        ▼        ▼
 OffsetLayer  ClipRectLayer  OpacityLayer
     │             │              │
     ▼             ▼              ▼
PictureLayer PictureLayer   PictureLayer
(背景绘制)    (内容绘制)     (前景绘制)
```

**Layer 的作用：**

- **PictureLayer**：存储实际的绘制命令（Picture）
- **ContainerLayer**：组织子 Layer 的层级关系
- **OffsetLayer**：应用偏移变换
- **ClipRectLayer**：应用矩形裁剪
- **OpacityLayer**：应用透明度
- **TransformLayer**：应用矩阵变换

### 1.4 RepaintBoundary 与 Layer 的关系

当使用 `RepaintBoundary` 时，Flutter 会创建一个新的 Layer：

```dart
// RepaintBoundary 的核心作用
RepaintBoundary
      ↓
创建独立的 OffsetLayer
      ↓
子树绘制结果缓存到这个 Layer
      ↓
父树重绘时，可以复用这个 Layer 的缓存
```

这就是为什么 `RepaintBoundary` 能够隔离重绘——它让子树拥有独立的绘制缓存。

### 1.5 立即模式 vs 保留模式

**立即模式（Immediate Mode）** - Flutter/Skia 采用：

```dart
// 每帧都需要重新执行所有绘制命令
void paint(Canvas canvas, Size size) {
  canvas.drawRect(...);   // 绘制矩形
  canvas.drawCircle(...); // 绘制圆形
  canvas.drawPath(...);   // 绘制路径
  // 绘制完成后，这些命令不会被保留
}
```

**保留模式（Retained Mode）** - 如 HTML DOM：

```javascript
// 创建节点后，修改属性即可更新
const rect = document.createElement('div');
rect.style.width = '100px';  // 只需修改属性
rect.style.background = 'red';
// 浏览器自动处理重绘
```

**立即模式的影响：**

| 特点 | 影响 |
|-----|------|
| 每帧重新绘制 | 需要 `shouldRepaint` 优化 |
| 不保留绘制状态 | 需要 `RepaintBoundary` 缓存 |
| 绘制顺序决定层级 | 后绘制的覆盖先绘制的 |
| 完全控制绘制过程 | 灵活但需要手动优化 |

### 1.6 绘制流程详解 {#_1-6-绑制流程详解}

一个 CustomPaint 的完整绘制流程：

```
1. markNeedsPaint() 被调用
        ↓
2. 将 RenderObject 标记为"需要重绘"
        ↓
3. 找到最近的 RepaintBoundary（重绘边界）
        ↓
4. 将该边界加入"脏节点列表"
        ↓
5. 下一帧开始时，遍历脏节点列表
        ↓
6. 调用 RenderObject.paint() 方法
        ↓
7. paint() 内部调用 CustomPainter.paint()
        ↓
8. 绘制命令被记录到 PictureRecorder
        ↓
9. 生成 Picture，存入 PictureLayer
        ↓
10. Layer 树合成，发送到 GPU 光栅化
```

## 2. CustomPainter

### 2.1 什么是 CustomPainter

CustomPainter 是 Flutter 提供的自定义绘制器抽象类，允许你直接操作 Canvas 进行 2D 图形绘制。它是 Flutter 绘图系统的核心，适用于：

- 绘制自定义图形（线条、形状、路径）
- 实现复杂动画效果
- 绘制图表、波形、手写签名
- 任何 Widget 无法直接实现的视觉效果

### 2.2 基本结构

```dart
class MyPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    // 在这里进行绘制操作
  }

  @override
  bool shouldRepaint(covariant MyPainter oldDelegate) {
    // 决定是否需要重绘
    return false;
  }
}
```

**两个核心方法：**

| 方法 | 作用 | 调用时机 |
|-----|------|---------|
| `paint()` | 执行实际绘制逻辑 | 每次需要绘制时 |
| `shouldRepaint()` | 判断是否需要重绘 | 新 Painter 实例替换旧实例时 |

**注意**：当 `shouldRepaint` 返回 true 时，`paint()` 方法会被完整执行一次，遍历并重绘所有内容：

```dart
@override
void paint(Canvas canvas, Size size) {
  // 每次重绘都会遍历整个列表
  for (final stroke in strokes) {
    _drawStroke(canvas, stroke);  // 100条笔迹就绘制100次
  }
}
```

**为什么不能只绘制"变化的部分"？**

因为 Canvas 是立即模式（Immediate Mode）绘图：
- 每次 `paint()` 调用时，画布是空白的
- 之前绘制的内容不会保留
- 必须重新绘制所有内容

因此才需要**分层渲染**来减轻这个问题。

### 2.3 项目实战：StrokePainter 实现

```dart
// stroke_painter.dart
class StrokePainter extends CustomPainter {
  /// 已完成的笔迹列表
  final List<Stroke> strokes;

  StrokePainter({required this.strokes});

  @override
  void paint(Canvas canvas, Size size) {
    // 遍历所有笔迹并绘制
    for (final stroke in strokes) {
      _drawStroke(canvas, stroke);
    }
  }

  void _drawStroke(Canvas canvas, Stroke stroke) {
    if (stroke.points.isEmpty) return;

    // 1. 创建画笔 Paint
    final paint = Paint()
      ..color = stroke.color           // 颜色
      ..strokeWidth = stroke.strokeWidth // 线条粗细
      ..strokeCap = StrokeCap.round    // 线条端点样式：圆形
      ..strokeJoin = StrokeJoin.round  // 线条连接处样式：圆形
      ..style = PaintingStyle.stroke   // 绘制模式：描边
      ..isAntiAlias = true;            // 抗锯齿

    // 2. 单点情况：画圆点
    if (stroke.points.length == 1) {
      canvas.drawCircle(
        stroke.points.first,
        stroke.strokeWidth / 2,
        paint..style = PaintingStyle.fill,
      );
      return;
    }

    // 3. 多点情况：使用贝塞尔曲线平滑绘制
    final path = StrokeSmoother.smoothPath(stroke.points);
    canvas.drawPath(path, paint);
  }

  @override
  bool shouldRepaint(StrokePainter oldDelegate) {
    // 使用 identical 快速比较引用
    return !identical(strokes, oldDelegate.strokes);
  }
}
```

### 2.4 shouldRepaint 优化策略

`shouldRepaint` 是性能优化的关键，返回 `false` 可以避免不必要的重绘：

```dart
// 方式1：始终重绘（性能差）
@override
bool shouldRepaint(MyPainter oldDelegate) => true;

// 方式2：永不重绘（静态内容）
@override
bool shouldRepaint(MyPainter oldDelegate) => false;

// 方式3：引用比较（推荐）
@override
bool shouldRepaint(StrokePainter oldDelegate) {
  return !identical(strokes, oldDelegate.strokes);
}

// 方式4：深度比较（列表内容变化时）
@override
bool shouldRepaint(MyPainter oldDelegate) {
  return strokes.length != oldDelegate.strokes.length;
}
```

**选择策略：**

| 场景 | 推荐方式 | 说明 |
|-----|---------|------|
| 静态内容 | 永不重绘 | 如背景网格 |
| 不可变数据 | 引用比较 | 使用 `identical()` |
| 复杂数据 | 深度比较 | 比较关键属性 |
| 动画/高频更新 | 始终重绘 | 配合 RepaintBoundary |

### 2.5 配合 CustomPaint Widget 使用

```dart
CustomPaint(
  painter: StrokePainter(strokes: strokes),  // 背景绘制器
  foregroundPainter: null,                    // 前景绘制器（可选）
  size: Size.infinite,                        // 尺寸
  child: null,                                // 子 Widget（可选）
)
```

**painter vs foregroundPainter 层级关系：**

```
┌─────────────────────┐
│   foregroundPainter │  ← 最上层
├─────────────────────┤
│       child         │  ← 中间层
├─────────────────────┤
│      painter        │  ← 最下层
└─────────────────────┘
```

### 2.6 项目实战：分层绘制设计 {#_2-6-项目实战-分层绑制设计}

项目采用多个 CustomPainter 分层绘制：

```dart
// whiteboard_canvas.dart
Stack(
  children: [
    // 第1层：背景（网格）
    RepaintBoundary(
      child: CustomPaint(painter: _BackgroundPainter()),
    ),

    // 第2层：已完成的笔迹
    RepaintBoundary(
      child: CustomPaint(painter: StrokePainter(strokes: strokes)),
    ),

    // 第3层：已完成的形状
    RepaintBoundary(
      child: CustomPaint(painter: ShapePainter(shapes: shapes)),
    ),

    // 第4层：正在绘制的笔迹（预览）
    CustomPaint(painter: PreviewStrokePainter(stroke: currentStroke)),

    // 第5层：正在绘制的形状（预览）
    CustomPaint(painter: PreviewShapePainter(shape: currentShape)),

    // 第6层：橡皮擦轨迹
    CustomPaint(painter: EraserPainter(eraserPath: path, eraserSize: size)),
  ],
)
```

**分层策略：**

| 层 | 更新频率 | 优化方式 |
|---|---------|---------|
| 背景层 | 几乎不变 | RepaintBoundary 隔离 |
| 笔迹层 | 笔迹完成时 | RepaintBoundary + identical 比较 |
| 形状层 | 形状完成时 | RepaintBoundary + identical 比较 |
| 预览层 | 手指移动时（高频） | 独立重绘，不影响其他层 |
| 橡皮擦层 | 擦除时 | 独立重绘 |

### 2.7 简单示例：绘制一个圆 {#_2-7-简单示例-绑制一个圆}

```dart
import 'package:flutter/material.dart';

class CirclePainter extends CustomPainter {
  final Color color;
  final double radius;

  CirclePainter({required this.color, required this.radius});

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = color
      ..style = PaintingStyle.fill;

    // 在画布中心绘制圆
    final center = Offset(size.width / 2, size.height / 2);
    canvas.drawCircle(center, radius, paint);
  }

  @override
  bool shouldRepaint(CirclePainter oldDelegate) {
    return color != oldDelegate.color || radius != oldDelegate.radius;
  }
}

// 使用
CustomPaint(
  size: Size(200, 200),
  painter: CirclePainter(color: Colors.blue, radius: 50),
)
```

## 3. RepaintBoundary

### 3.1 什么是 RepaintBoundary

RepaintBoundary 是 Flutter 提供的一个特殊 Widget，它会创建一个独立的绘制层（Layer），将子树的重绘与父树隔离开来。

### 3.2 为什么需要它

**没有 RepaintBoundary 的情况：**

```
Widget 树结构：
    App
     │
   Stack
   ┌─┴─┬─────┬─────┐
背景层 笔迹层 形状层 预览层

当预览层频繁更新时（手指移动）：
    App        ← 重绘
     │
   Stack       ← 重绘
   ┌─┴─┬─────┬─────┐
背景层 笔迹层 形状层 预览层
  ↑      ↑      ↑      ↑
 重绘   重绘   重绘   重绘   ← 全部重绘！性能浪费
```

**有 RepaintBoundary 的情况：**

```
Widget 树结构：
         App
          │
        Stack
   ┌──────┼──────┬──────┐
   │      │      │      │
  RPB    RPB    RPB   预览层
   │      │      │
背景层  笔迹层  形状层

当预览层频繁更新时：
         App
          │
        Stack
   ┌──────┼──────┬──────┐
   │      │      │      │
  RPB    RPB    RPB   预览层
   │      │      │      ↑
背景层  笔迹层  形状层  只有这里重绘！
  ✓      ✓      ✓
 不重绘  不重绘  不重绘

（RPB = RepaintBoundary）
```

### 3.3 项目实战：白板分层隔离

```dart
// whiteboard_canvas.dart
Stack(
  children: [
    // 背景层 - 使用 RepaintBoundary 隔离
    const RepaintBoundary(        // ← 创建独立绘制层
      child: _BackgroundLayer(),   // 网格几乎不变，隔离后不会被其他层影响
    ),

    // 笔迹层 - 使用 RepaintBoundary 隔离
    BlocSelector<WhiteboardCubit, WhiteboardState, List<Stroke>>(
      selector: (state) => state.strokes,
      builder: (context, strokes) {
        return RepaintBoundary(   // ← 创建独立绘制层
          child: CustomPaint(
            painter: StrokePainter(strokes: strokes),
            size: Size.infinite,
          ),
        );
      },
    ),

    // 形状层 - 使用 RepaintBoundary 隔离
    BlocSelector<WhiteboardCubit, WhiteboardState, List<Shape>>(
      selector: (state) => state.shapes,
      builder: (context, shapes) {
        return RepaintBoundary(   // ← 创建独立绘制层
          child: CustomPaint(
            painter: ShapePainter(shapes: shapes),
            size: Size.infinite,
          ),
        );
      },
    ),

    // 预览层 - 不需要 RepaintBoundary（本身就是频繁更新的）
    BlocSelector<WhiteboardCubit, WhiteboardState, Stroke?>(
      selector: (state) => state.currentStroke,
      builder: (context, currentStroke) {
        if (currentStroke == null) return const SizedBox.shrink();
        return CustomPaint(       // ← 没有 RepaintBoundary
          painter: PreviewStrokePainter(stroke: currentStroke),
          size: Size.infinite,
        );
      },
    ),
  ],
)
```

### 3.4 RepaintBoundary 的代价

| 优点 | 缺点 |
|-----|------|
| 隔离重绘，提升性能 | 额外的内存开销（每层都有独立缓存） |
| 减少不必要的绘制 | 过多的层会增加合成开销 |
| 适合更新频率不同的组件 | 不适合频繁变化的内容 |

### 3.5 使用原则

**✓ 适合使用 RepaintBoundary：**
- 静态内容（背景、网格）
- 更新频率低的内容（已完成的笔迹）
- 与高频更新内容相邻的组件

**✗ 不适合使用 RepaintBoundary：**
- 频繁更新的内容（预览层、动画）
- 很小的组件
- 嵌套过深的位置

### 3.6 截图功能：toImage

RepaintBoundary 还有一个实用工能——将子树渲染为图片：

```dart
class _ScreenshotWidgetState extends State<ScreenshotWidget> {
  final GlobalKey _boundaryKey = GlobalKey();

  Future<Uint8List?> captureImage() async {
    final boundary = _boundaryKey.currentContext?.findRenderObject()
        as RenderRepaintBoundary?;
    if (boundary == null) return null;

    // 将绘制内容转换为图片
    final image = await boundary.toImage(pixelRatio: 3.0);
    final byteData = await image.toByteData(format: ImageByteFormat.png);
    return byteData?.buffer.asUint8List();
  }

  @override
  Widget build(BuildContext context) {
    return RepaintBoundary(
      key: _boundaryKey,
      child: YourWidget(),
    );
  }
}
```

## 4. Paint 画笔详解

Paint 是画笔配置对象，决定绘制的样式。所有 Canvas 绘制方法都需要一个 Paint 对象。

### 4.1 基本属性

```dart
final paint = Paint()
  ..color = Colors.black          // 颜色
  ..strokeWidth = 4.0             // 线条宽度
  ..strokeCap = StrokeCap.round   // 端点样式
  ..strokeJoin = StrokeJoin.round // 连接样式
  ..style = PaintingStyle.stroke  // 绘制样式
  ..isAntiAlias = true;           // 抗锯齿
```

### 4.2 strokeCap 端点样式

线条端点的形状：

```
StrokeCap.butt   ──────    平头（默认），线条在端点处平切
StrokeCap.round  ●─────●   圆头，线条端点为半圆
StrokeCap.square ■─────■   方头，线条端点延伸半个线宽的方形
```

```dart
// 示例：对比三种端点样式
void paint(Canvas canvas, Size size) {
  final y = size.height / 2;

  // butt - 平头
  canvas.drawLine(
    Offset(50, y - 40), Offset(150, y - 40),
    Paint()..strokeWidth = 20..strokeCap = StrokeCap.butt..color = Colors.red,
  );

  // round - 圆头
  canvas.drawLine(
    Offset(50, y), Offset(150, y),
    Paint()..strokeWidth = 20..strokeCap = StrokeCap.round..color = Colors.green,
  );

  // square - 方头
  canvas.drawLine(
    Offset(50, y + 40), Offset(150, y + 40),
    Paint()..strokeWidth = 20..strokeCap = StrokeCap.square..color = Colors.blue,
  );
}
```

### 4.3 strokeJoin 连接样式

多段线条连接处的形状：

```
StrokeJoin.miter  /\    尖角（默认），连接处为尖角
StrokeJoin.round  ⌒    圆角，连接处为圆弧
StrokeJoin.bevel  ╱╲    斜角，连接处为斜切
```

```dart
// 示例：绘制折线对比连接样式
void paint(Canvas canvas, Size size) {
  final path = Path()
    ..moveTo(50, 100)
    ..lineTo(100, 50)
    ..lineTo(150, 100);

  // miter - 尖角
  canvas.drawPath(path, Paint()
    ..style = PaintingStyle.stroke
    ..strokeWidth = 20
    ..strokeJoin = StrokeJoin.miter
    ..color = Colors.red);
}
```

### 4.4 style 绘制样式 {#_4-4-style-绑制样式}

```
PaintingStyle.stroke  ○    只绘制边框（描边）
PaintingStyle.fill    ●    填充内部（默认）
```

```dart
// 示例：描边 vs 填充
void paint(Canvas canvas, Size size) {
  final rect = Rect.fromLTWH(50, 50, 100, 80);

  // 描边
  canvas.drawRect(rect, Paint()
    ..style = PaintingStyle.stroke
    ..strokeWidth = 4
    ..color = Colors.blue);

  // 填充
  canvas.drawRect(rect.translate(150, 0), Paint()
    ..style = PaintingStyle.fill
    ..color = Colors.blue);
}
```

### 4.5 高级属性

```dart
final paint = Paint()
  // 着色器（渐变、图片填充）
  ..shader = LinearGradient(
    colors: [Colors.red, Colors.blue],
  ).createShader(rect)

  // 颜色滤镜
  ..colorFilter = ColorFilter.mode(Colors.red, BlendMode.multiply)

  // 遮罩滤镜（模糊效果）
  ..maskFilter = MaskFilter.blur(BlurStyle.normal, 5.0)

  // 图像滤镜
  ..imageFilter = ImageFilter.blur(sigmaX: 2.0, sigmaY: 2.0)

  // 混合模式
  ..blendMode = BlendMode.srcOver

  // 反转颜色
  ..invertColors = false

  // 抖动（用于减少色带）
  ..filterQuality = FilterQuality.high;
```

### 4.6 渐变填充示例

```dart
void paint(Canvas canvas, Size size) {
  final rect = Rect.fromLTWH(50, 50, 200, 150);

  // 线性渐变
  final linearGradient = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [Colors.red, Colors.yellow, Colors.green],
  );

  canvas.drawRect(rect, Paint()
    ..shader = linearGradient.createShader(rect));

  // 径向渐变
  final radialGradient = RadialGradient(
    center: Alignment.center,
    radius: 0.8,
    colors: [Colors.white, Colors.blue],
  );

  canvas.drawOval(rect.translate(0, 180), Paint()
    ..shader = radialGradient.createShader(rect.translate(0, 180)));
}
```

## 5. Canvas 基础 API

Canvas 是 Flutter 绘制系统的核心，提供了丰富的 2D 绘制方法。

### 5.1 坐标系统

Flutter Canvas 使用**左上角为原点**的坐标系：

```
(0,0) ─────────────────► X 轴
  │
  │
  │
  │
  ▼
Y 轴
```

- X 轴：向右为正
- Y 轴：向下为正
- 单位：逻辑像素（logical pixels）

### 5.2 基础图形绘制 {#_5-2-基础图形绑制}

**绘制点：**

```dart
// 绘制单个点
canvas.drawCircle(Offset(100, 100), 3, paint);

// 绘制多个点
canvas.drawPoints(
  PointMode.points,  // points: 独立点, lines: 两点一线, polygon: 连续线
  [Offset(10, 10), Offset(50, 50), Offset(100, 30)],
  paint,
);
```

**绘制线段：**

```dart
canvas.drawLine(
  Offset(0, 0),      // 起点
  Offset(100, 100),  // 终点
  paint,
);
```

**绘制矩形：**

```dart
// 方式1：使用 Rect
final rect = Rect.fromLTWH(50, 50, 100, 80);  // left, top, width, height
canvas.drawRect(rect, paint);

// 方式2：圆角矩形
final rrect = RRect.fromRectAndRadius(rect, Radius.circular(10));
canvas.drawRRect(rrect, paint);

// 方式3：差异圆角矩形（内外圆角不同）
canvas.drawDRRect(outerRRect, innerRRect, paint);
```

**Rect 的多种构造方式：**

```dart
// 从左上角和宽高
Rect.fromLTWH(left, top, width, height)

// 从左上角和右下角
Rect.fromLTRB(left, top, right, bottom)

// 从中心点和宽高
Rect.fromCenter(center: Offset, width: double, height: double)

// 从两个点
Rect.fromPoints(Offset a, Offset b)

// 从圆心和半径
Rect.fromCircle(center: Offset, radius: double)
```

**绘制圆和椭圆：**

```dart
// 绘制圆
canvas.drawCircle(
  Offset(100, 100),  // 圆心
  50,                // 半径
  paint,
);

// 绘制椭圆（在矩形内绘制）
canvas.drawOval(
  Rect.fromLTWH(50, 50, 150, 100),
  paint,
);
```

**绘制圆弧：**

```dart
canvas.drawArc(
  Rect.fromLTWH(50, 50, 100, 100),  // 外接矩形
  0,                                 // 起始角度（弧度）
  math.pi * 1.5,                     // 扫过角度（弧度）
  true,                              // 是否连接圆心（true=扇形，false=圆弧）
  paint,
);
```

**角度说明：**

```
        -π/2 (270°)
           │
           │
  π (180°) ┼───────── 0 (0°)
           │
           │
        π/2 (90°)

注意：Flutter 使用弧度制，角度转弧度：radians = degrees * π / 180
```

### 5.3 图片绘制 {#_5-3-图片绑制}

```dart
// 绘制图片
canvas.drawImage(
  image,           // ui.Image 对象
  Offset(0, 0),    // 左上角位置
  paint,
);

// 绘制图片的一部分到指定区域
canvas.drawImageRect(
  image,
  Rect.fromLTWH(0, 0, 50, 50),      // 源图片区域
  Rect.fromLTWH(100, 100, 100, 100), // 目标区域
  paint,
);

// 九宫格绘制（用于可拉伸图片）
canvas.drawImageNine(
  image,
  Rect.fromLTWH(10, 10, 30, 30),    // 中心不拉伸区域
  Rect.fromLTWH(0, 0, 200, 200),    // 目标区域
  paint,
);
```

**加载图片示例：**

```dart
Future<ui.Image> loadImage(String assetPath) async {
  final data = await rootBundle.load(assetPath);
  final codec = await ui.instantiateImageCodec(data.buffer.asUint8List());
  final frame = await codec.getNextFrame();
  return frame.image;
}
```

### 5.4 文字绘制 {#_5-4-文字绑制}

```dart
void paint(Canvas canvas, Size size) {
  // 创建文字段落
  final paragraphBuilder = ui.ParagraphBuilder(
    ui.ParagraphStyle(
      textAlign: TextAlign.left,
      fontSize: 24,
      fontWeight: FontWeight.bold,
    ),
  )
    ..pushStyle(ui.TextStyle(color: Colors.black))
    ..addText('Hello, Flutter!');

  final paragraph = paragraphBuilder.build()
    ..layout(ui.ParagraphConstraints(width: size.width));

  // 绘制文字
  canvas.drawParagraph(paragraph, Offset(50, 50));
}
```

**使用 TextPainter（更常用）：**

```dart
void paint(Canvas canvas, Size size) {
  final textPainter = TextPainter(
    text: TextSpan(
      text: 'Hello, Flutter!',
      style: TextStyle(
        color: Colors.black,
        fontSize: 24,
        fontWeight: FontWeight.bold,
      ),
    ),
    textDirection: TextDirection.ltr,
  )..layout(maxWidth: size.width);

  textPainter.paint(canvas, Offset(50, 50));
}
```

### 5.5 阴影绘制

```dart
void paint(Canvas canvas, Size size) {
  final rect = Rect.fromLTWH(50, 50, 100, 80);

  // 绘制阴影
  canvas.drawShadow(
    Path()..addRect(rect),
    Colors.black,
    10.0,   // elevation
    true,   // transparentOccluder
  );

  // 绘制主体
  canvas.drawRect(rect, Paint()..color = Colors.white);
}
```

### 5.6 综合示例：绘制仪表盘

```dart
class GaugePainter extends CustomPainter {
  final double value; // 0.0 ~ 1.0

  GaugePainter({required this.value});

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    final radius = math.min(size.width, size.height) / 2 - 20;

    // 1. 绘制背景圆弧
    final bgPaint = Paint()
      ..color = Colors.grey.shade300
      ..style = PaintingStyle.stroke
      ..strokeWidth = 20
      ..strokeCap = StrokeCap.round;

    canvas.drawArc(
      Rect.fromCircle(center: center, radius: radius),
      math.pi * 0.75,      // 从左下角开始
      math.pi * 1.5,       // 扫过 270°
      false,
      bgPaint,
    );

    // 2. 绘制进度圆弧
    final progressPaint = Paint()
      ..shader = SweepGradient(
        startAngle: math.pi * 0.75,
        endAngle: math.pi * 2.25,
        colors: [Colors.green, Colors.yellow, Colors.red],
      ).createShader(Rect.fromCircle(center: center, radius: radius))
      ..style = PaintingStyle.stroke
      ..strokeWidth = 20
      ..strokeCap = StrokeCap.round;

    canvas.drawArc(
      Rect.fromCircle(center: center, radius: radius),
      math.pi * 0.75,
      math.pi * 1.5 * value,  // 根据值绘制进度
      false,
      progressPaint,
    );

    // 3. 绘制中心文字
    final textPainter = TextPainter(
      text: TextSpan(
        text: '${(value * 100).toInt()}%',
        style: TextStyle(
          fontSize: 32,
          fontWeight: FontWeight.bold,
          color: Colors.black87,
        ),
      ),
      textDirection: TextDirection.ltr,
    )..layout();

    textPainter.paint(
      canvas,
      center - Offset(textPainter.width / 2, textPainter.height / 2),
    );
  }

  @override
  bool shouldRepaint(GaugePainter oldDelegate) => value != oldDelegate.value;
}
```

## 6. Canvas 高级绘制 {#_6-canvas-高级绑制}

### 6.1 坐标变换

Canvas 提供了一系列变换方法，用于改变绘制坐标系：

**平移（translate）：**

```dart
void paint(Canvas canvas, Size size) {
  final paint = Paint()..color = Colors.blue;

  // 原始位置绘制
  canvas.drawRect(Rect.fromLTWH(0, 0, 50, 50), paint);

  // 平移后绘制
  canvas.translate(100, 50);  // 向右移动100，向下移动50
  canvas.drawRect(Rect.fromLTWH(0, 0, 50, 50), paint..color = Colors.red);
}
```

**旋转（rotate）：**

```dart
void paint(Canvas canvas, Size size) {
  final center = Offset(size.width / 2, size.height / 2);
  final paint = Paint()..color = Colors.blue;

  // 先平移到中心点，再旋转，这样旋转中心就是矩形中心
  canvas.translate(center.dx, center.dy);
  canvas.rotate(math.pi / 4);  // 旋转 45°

  // 绘制矩形（以原点为中心）
  canvas.drawRect(
    Rect.fromCenter(center: Offset.zero, width: 100, height: 60),
    paint,
  );
}
```

**缩放（scale）：**

```dart
void paint(Canvas canvas, Size size) {
  final paint = Paint()..color = Colors.blue..style = PaintingStyle.stroke;

  canvas.drawRect(Rect.fromLTWH(50, 50, 100, 80), paint);

  // 缩放 2 倍
  canvas.scale(2.0);  // 或 canvas.scale(2.0, 1.5) 分别设置 x, y 缩放

  canvas.drawRect(Rect.fromLTWH(50, 50, 100, 80), paint..color = Colors.red);
}
```

**倾斜（skew）：**

```dart
void paint(Canvas canvas, Size size) {
  final paint = Paint()..color = Colors.blue;

  canvas.translate(100, 100);
  canvas.skew(0.3, 0);  // X 方向倾斜

  canvas.drawRect(Rect.fromLTWH(0, 0, 100, 80), paint);
}
```

**矩阵变换（transform）：**

```dart
void paint(Canvas canvas, Size size) {
  // 使用 4x4 矩阵进行复杂变换
  final matrix = Matrix4.identity()
    ..translate(100.0, 100.0)
    ..rotateZ(math.pi / 6)
    ..scale(1.5);

  canvas.transform(matrix.storage);
  canvas.drawRect(Rect.fromLTWH(0, 0, 80, 60), Paint()..color = Colors.blue);
}
```

### 6.2 保存与恢复状态

`save()` 和 `restore()` 用于保存和恢复 Canvas 状态（包括变换矩阵和裁剪区域）：

```dart
void paint(Canvas canvas, Size size) {
  final paint = Paint()..color = Colors.blue;

  // 绘制原始矩形
  canvas.drawRect(Rect.fromLTWH(50, 50, 60, 40), paint);

  // 保存当前状态
  canvas.save();

  // 进行变换
  canvas.translate(150, 0);
  canvas.rotate(math.pi / 4);
  canvas.drawRect(Rect.fromLTWH(0, 50, 60, 40), paint..color = Colors.red);

  // 恢复到保存的状态
  canvas.restore();

  // 此时变换已重置，再绘制的图形回到原始坐标系
  canvas.drawRect(Rect.fromLTWH(50, 150, 60, 40), paint..color = Colors.green);
}
```

**saveLayer 创建独立图层：**

```dart
void paint(Canvas canvas, Size size) {
  final rect = Rect.fromLTWH(50, 50, 200, 150);

  // 创建新图层，可以应用透明度等效果
  canvas.saveLayer(
    rect,
    Paint()..color = Colors.white.withOpacity(0.5),
  );

  // 在新图层上绘制
  canvas.drawRect(rect, Paint()..color = Colors.blue);
  canvas.drawCircle(Offset(150, 125), 50, Paint()..color = Colors.red);

  // 合并图层（应用 saveLayer 中的 Paint 效果）
  canvas.restore();
}
```

### 6.3 裁剪

**矩形裁剪：**

```dart
void paint(Canvas canvas, Size size) {
  // 设置裁剪区域
  canvas.clipRect(Rect.fromLTWH(50, 50, 150, 100));

  // 只有在裁剪区域内的部分会被绘制
  canvas.drawCircle(
    Offset(125, 100),
    80,
    Paint()..color = Colors.blue,
  );
}
```

**圆角矩形裁剪：**

```dart
void paint(Canvas canvas, Size size) {
  final rrect = RRect.fromRectAndRadius(
    Rect.fromLTWH(50, 50, 150, 100),
    Radius.circular(20),
  );

  canvas.clipRRect(rrect);
  canvas.drawColor(Colors.blue, BlendMode.src);
}
```

**路径裁剪：**

```dart
void paint(Canvas canvas, Size size) {
  // 创建星形路径
  final path = Path();
  final center = Offset(size.width / 2, size.height / 2);
  final radius = 80.0;

  for (int i = 0; i < 5; i++) {
    final angle = (i * 4 * math.pi / 5) - math.pi / 2;
    final point = Offset(
      center.dx + radius * math.cos(angle),
      center.dy + radius * math.sin(angle),
    );
    if (i == 0) {
      path.moveTo(point.dx, point.dy);
    } else {
      path.lineTo(point.dx, point.dy);
    }
  }
  path.close();

  // 使用路径裁剪
  canvas.clipPath(path);

  // 绘制渐变背景（只显示星形区域）
  canvas.drawPaint(Paint()
    ..shader = RadialGradient(
      colors: [Colors.yellow, Colors.orange, Colors.red],
    ).createShader(Rect.fromCircle(center: center, radius: radius)));
}
```

### 6.4 混合模式（BlendMode）

BlendMode 决定新绘制内容如何与已有内容混合：

```dart
void paint(Canvas canvas, Size size) {
  // 先绘制目标图形（蓝色圆）
  canvas.drawCircle(
    Offset(100, 100),
    60,
    Paint()..color = Colors.blue,
  );

  // 使用不同混合模式绘制源图形（红色圆）
  canvas.drawCircle(
    Offset(140, 100),
    60,
    Paint()
      ..color = Colors.red
      ..blendMode = BlendMode.multiply,  // 正片叠底
  );
}
```

**常用 BlendMode：**

| BlendMode | 效果 | 用途 |
|-----------|------|------|
| `srcOver` | 源覆盖目标（默认） | 普通绘制 |
| `dstOver` | 目标覆盖源 | 绘制到底层 |
| `clear` | 清除 | 橡皮擦效果 |
| `src` | 只显示源 | 替换内容 |
| `dst` | 只显示目标 | 保留原内容 |
| `srcIn` | 源与目标交集，显示源 | 遮罩效果 |
| `dstIn` | 源与目标交集，显示目标 | 遮罩效果 |
| `srcOut` | 源减去交集 | 反遮罩 |
| `dstOut` | 目标减去交集 | 挖空效果 |
| `multiply` | 正片叠底 | 颜色混合 |
| `screen` | 滤色 | 变亮效果 |
| `overlay` | 叠加 | 增强对比 |

**橡皮擦效果示例：**

```dart
void paint(Canvas canvas, Size size) {
  // 需要在 saveLayer 中使用 clear 混合模式
  canvas.saveLayer(Offset.zero & size, Paint());

  // 绘制背景
  canvas.drawRect(
    Rect.fromLTWH(50, 50, 200, 150),
    Paint()..color = Colors.blue,
  );

  // 使用 clear 模式"擦除"一部分
  canvas.drawCircle(
    Offset(150, 125),
    40,
    Paint()..blendMode = BlendMode.clear,
  );

  canvas.restore();
}
```

### 6.5 综合示例：旋转的加载动画

```dart
class LoadingPainter extends CustomPainter {
  final double progress; // 0.0 ~ 1.0，用于旋转动画

  LoadingPainter({required this.progress});

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    final radius = math.min(size.width, size.height) / 2 - 10;

    // 保存状态
    canvas.save();

    // 移动到中心并旋转
    canvas.translate(center.dx, center.dy);
    canvas.rotate(progress * 2 * math.pi);

    // 绘制多个渐变透明度的圆点
    final dotCount = 12;
    final dotRadius = 6.0;

    for (int i = 0; i < dotCount; i++) {
      final angle = (i / dotCount) * 2 * math.pi;
      final opacity = (i / dotCount);

      final x = (radius - dotRadius) * math.cos(angle);
      final y = (radius - dotRadius) * math.sin(angle);

      canvas.drawCircle(
        Offset(x, y),
        dotRadius,
        Paint()..color = Colors.blue.withOpacity(opacity),
      );
    }

    // 恢复状态
    canvas.restore();
  }

  @override
  bool shouldRepaint(LoadingPainter oldDelegate) {
    return progress != oldDelegate.progress;
  }
}
```

## 7. Path 路径绘制 {#_7-path-路径绑制}

Path 是 Flutter 绘制系统中最灵活的工具，可以绘制任意复杂的图形。

### 7.1 Path 基本操作

**移动和绘制直线：**

```dart
final path = Path()
  ..moveTo(50, 50)      // 移动到起点（不绘制）
  ..lineTo(150, 50)     // 绘制直线到点
  ..lineTo(150, 150)    // 继续绘制直线
  ..lineTo(50, 150)     // 绘制直线
  ..close();            // 闭合路径（连接到起点）

canvas.drawPath(path, paint);
```

**相对位置操作：**

```dart
final path = Path()
  ..moveTo(50, 50)
  ..relativeLineTo(100, 0)   // 相对当前点向右移动100
  ..relativeLineTo(0, 100)   // 相对当前点向下移动100
  ..relativeLineTo(-100, 0)  // 相对当前点向左移动100
  ..close();
```

### 7.2 添加基础图形

```dart
final path = Path()
  // 添加矩形
  ..addRect(Rect.fromLTWH(50, 50, 100, 80))

  // 添加圆角矩形
  ..addRRect(RRect.fromRectAndRadius(
    Rect.fromLTWH(200, 50, 100, 80),
    Radius.circular(15),
  ))

  // 添加椭圆
  ..addOval(Rect.fromLTWH(50, 150, 100, 60))

  // 添加圆
  ..addOval(Rect.fromCircle(center: Offset(250, 180), radius: 40))

  // 添加圆弧
  ..addArc(
    Rect.fromLTWH(50, 250, 100, 100),
    0,           // 起始角度
    math.pi,     // 扫过角度
  )

  // 添加多边形
  ..addPolygon([
    Offset(200, 250),
    Offset(280, 280),
    Offset(250, 350),
    Offset(150, 320),
  ], true);  // true = 闭合
```

### 7.3 贝塞尔曲线

贝塞尔曲线是绘制平滑曲线的核心工具。

**二次贝塞尔曲线（1 个控制点）：**

```dart
// quadraticBezierTo(控制点x, 控制点y, 终点x, 终点y)
final path = Path()
  ..moveTo(50, 150)
  ..quadraticBezierTo(
    150, 50,   // 控制点：决定曲线的弯曲方向
    250, 150,  // 终点
  );

canvas.drawPath(path, paint);

// 可视化控制点
canvas.drawCircle(Offset(150, 50), 5, Paint()..color = Colors.red);
```

```
二次贝塞尔曲线示意：

控制点 ●
      ╱ ╲
     ╱   ╲
    ╱     ╲
起点●───────●终点
   (曲线在两点之间平滑弯曲)
```

**三次贝塞尔曲线（2 个控制点）：**

```dart
// cubicTo(控制点1x, 控制点1y, 控制点2x, 控制点2y, 终点x, 终点y)
final path = Path()
  ..moveTo(50, 150)
  ..cubicTo(
    100, 50,   // 控制点1
    200, 250,  // 控制点2
    250, 150,  // 终点
  );

canvas.drawPath(path, paint);
```

```
三次贝塞尔曲线示意：

     控制点1 ●
            ╲
             ╲
起点 ●────────╲────● 终点
                ╲ ╱
                 ●
            控制点2
```

**相对坐标版本：**

```dart
path
  ..relativeQuadraticBezierTo(dx1, dy1, dx2, dy2)
  ..relativeCubicTo(dx1, dy1, dx2, dy2, dx3, dy3);
```

### 7.4 圆弧绘制

**arcTo - 从当前点绘制圆弧到指定点：**

```dart
final path = Path()
  ..moveTo(50, 100)
  ..arcTo(
    Rect.fromCircle(center: Offset(150, 100), radius: 50),  // 圆弧所在的椭圆
    math.pi,         // 起始角度
    math.pi / 2,     // 扫过角度
    false,           // forceMoveTo：是否移动到圆弧起点而不是绘制连接线
  );
```

**arcToPoint - 更直观的圆弧绘制：**

```dart
final path = Path()
  ..moveTo(50, 100)
  ..arcToPoint(
    Offset(150, 100),      // 终点
    radius: Radius.circular(50),  // 圆弧半径
    clockwise: true,       // 顺时针方向
    largeArc: false,       // 是否取大弧
  );
```

**conicTo - 圆锥曲线（更精确的圆弧）：**

```dart
final path = Path()
  ..moveTo(50, 100)
  ..conicTo(
    100, 50,    // 控制点
    150, 100,   // 终点
    0.707,      // 权重：< 1 椭圆弧，= 1 抛物线，> 1 双曲线
  );
```

### 7.5 项目实战：平滑手写路径

这是你项目中使用的贝塞尔曲线平滑算法：

```dart
class StrokeSmoother {
  /// 将点集转换为平滑的贝塞尔曲线路径
  static Path smoothPath(List<Offset> points) {
    if (points.isEmpty) return Path();
    if (points.length == 1) {
      return Path()..addOval(
        Rect.fromCircle(center: points.first, radius: 1),
      );
    }
    if (points.length == 2) {
      return Path()
        ..moveTo(points[0].dx, points[0].dy)
        ..lineTo(points[1].dx, points[1].dy);
    }

    final path = Path()..moveTo(points[0].dx, points[0].dy);

    for (int i = 1; i < points.length - 1; i++) {
      // 计算当前点和下一点的中点
      final midPoint = Offset(
        (points[i].dx + points[i + 1].dx) / 2,
        (points[i].dy + points[i + 1].dy) / 2,
      );

      // 使用二次贝塞尔曲线
      // 当前点作为控制点，中点作为终点
      path.quadraticBezierTo(
        points[i].dx,
        points[i].dy,
        midPoint.dx,
        midPoint.dy,
      );
    }

    // 连接到最后一个点
    final lastPoint = points.last;
    path.lineTo(lastPoint.dx, lastPoint.dy);

    return path;
  }
}
```

**算法原理：**

```
原始点集：●──●──●──●──●

传统直线连接：
●───●───●───●───●  (折线，有锯齿)

贝塞尔平滑：
     ●       ●       ●
    ╱ ╲     ╱ ╲     ╱ ╲
   ○   ○   ○   ○   ○   ○
  ╱     ╲ ╱     ╲ ╱     ╲
 ●       ●       ●       ●

○ = 中点（作为曲线终点）
● = 原始点（作为控制点）
```

### 7.6 Path 组合操作

**路径组合（Boolean 操作）：**

```dart
final path1 = Path()..addCircle(Offset(100, 100), 50);
final path2 = Path()..addCircle(Offset(140, 100), 50);

// 合并两个路径
final union = Path.combine(PathOperation.union, path1, path2);

// 交集
final intersect = Path.combine(PathOperation.intersect, path1, path2);

// 差集（path1 - path2）
final difference = Path.combine(PathOperation.difference, path1, path2);

// 异或（并集 - 交集）
final xor = Path.combine(PathOperation.xor, path1, path2);

// 反向差集（path2 - path1）
final reverseDiff = Path.combine(PathOperation.reverseDifference, path1, path2);
```

**添加另一个路径：**

```dart
final path1 = Path()..addRect(Rect.fromLTWH(50, 50, 100, 100));
final path2 = Path()..addCircle(Offset(200, 100), 50);

// 将 path2 添加到 path1
path1.addPath(path2, Offset.zero);

// 带偏移添加
path1.addPath(path2, Offset(50, 50));
```

### 7.7 PathMetrics 路径测量

PathMetrics 用于获取路径的长度、提取子路径等：

```dart
void paint(Canvas canvas, Size size) {
  final path = Path()
    ..moveTo(50, 100)
    ..cubicTo(100, 50, 200, 150, 250, 100);

  // 获取路径度量
  final metrics = path.computeMetrics().first;

  // 路径总长度
  final length = metrics.length;

  // 提取路径的一部分（用于路径动画）
  final extractedPath = metrics.extractPath(0, length * 0.5);
  canvas.drawPath(extractedPath, Paint()
    ..style = PaintingStyle.stroke
    ..strokeWidth = 3
    ..color = Colors.blue);

  // 获取路径上某点的位置和切线方向
  final tangent = metrics.getTangentForOffset(length * 0.5);
  if (tangent != null) {
    // 在路径中点绘制一个圆
    canvas.drawCircle(tangent.position, 8, Paint()..color = Colors.red);

    // 绘制切线方向
    final tangentEnd = tangent.position + tangent.vector * 30;
    canvas.drawLine(tangent.position, tangentEnd, Paint()
      ..strokeWidth = 2
      ..color = Colors.green);
  }
}
```

### 7.8 路径动画示例

```dart
class PathAnimationPainter extends CustomPainter {
  final double progress; // 0.0 ~ 1.0
  final Path fullPath;

  PathAnimationPainter({required this.progress, required this.fullPath});

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 4
      ..strokeCap = StrokeCap.round
      ..color = Colors.blue;

    // 计算当前应该绘制的路径长度
    for (final metric in fullPath.computeMetrics()) {
      final extractPath = metric.extractPath(0, metric.length * progress);
      canvas.drawPath(extractPath, paint);
    }
  }

  @override
  bool shouldRepaint(PathAnimationPainter oldDelegate) {
    return progress != oldDelegate.progress;
  }
}

// 使用示例
class PathAnimationDemo extends StatefulWidget {
  @override
  _PathAnimationDemoState createState() => _PathAnimationDemoState();
}

class _PathAnimationDemoState extends State<PathAnimationDemo>
    with SingleTickerProviderStateMixin {
  late AnimationController _controller;
  late Path _path;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      duration: Duration(seconds: 2),
      vsync: this,
    )..repeat();

    // 创建要绘制的路径
    _path = Path()
      ..moveTo(50, 150)
      ..cubicTo(100, 50, 200, 250, 300, 150)
      ..cubicTo(350, 100, 400, 200, 350, 250);
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _controller,
      builder: (context, child) {
        return CustomPaint(
          painter: PathAnimationPainter(
            progress: _controller.value,
            fullPath: _path,
          ),
          size: Size(400, 300),
        );
      },
    );
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }
}
```

### 7.9 其他 Path 属性和方法

```dart
final path = Path()..addRect(Rect.fromLTWH(50, 50, 100, 100));

// 获取路径边界
final bounds = path.getBounds();

// 判断点是否在路径内
final contains = path.contains(Offset(100, 100));

// 重置路径
path.reset();

// 设置填充规则
path.fillType = PathFillType.evenOdd;  // 奇偶规则
path.fillType = PathFillType.nonZero;  // 非零规则（默认）

// 移动整个路径
final shiftedPath = path.shift(Offset(100, 50));

// 变换路径
final matrix = Matrix4.identity()..rotateZ(math.pi / 4);
final transformedPath = path.transform(matrix.storage);
```

**fillType 填充规则说明：**

```
非零规则 (nonZero)：
  所有重叠区域都填充

奇偶规则 (evenOdd)：
  奇数次重叠填充，偶数次不填充
  常用于创建"镂空"效果
```

```dart
// 使用 evenOdd 创建环形
void paint(Canvas canvas, Size size) {
  final center = size.center(Offset.zero);

  final path = Path()
    ..fillType = PathFillType.evenOdd
    ..addCircle(center, 80)      // 外圆
    ..addCircle(center, 40);     // 内圆（会被镂空）

  canvas.drawPath(path, Paint()..color = Colors.blue);
}
```

## 8. 绘制性能优化 {#_8-绑制性能优化}

### 8.1 性能优化原则

```
绘制性能优化的核心思路：

1. 减少重绘范围 → RepaintBoundary
2. 减少重绘次数 → shouldRepaint
3. 减少绘制复杂度 → 简化 Path、缓存 Picture
4. 减少内存开销 → 复用对象、及时释放
```

### 8.2 shouldRepaint 优化

**问题：shouldRepaint 返回 true 太频繁**

```dart
// ❌ 不好：每次都重绘
@override
bool shouldRepaint(MyPainter oldDelegate) => true;

// ❌ 不好：深度比较大列表很慢
@override
bool shouldRepaint(MyPainter oldDelegate) {
  return !listEquals(strokes, oldDelegate.strokes);
}

// ✅ 好：引用比较，O(1) 复杂度
@override
bool shouldRepaint(MyPainter oldDelegate) {
  return !identical(strokes, oldDelegate.strokes);
}

// ✅ 好：比较关键属性
@override
bool shouldRepaint(MyPainter oldDelegate) {
  return strokes.length != oldDelegate.strokes.length ||
         color != oldDelegate.color;
}
```

**配合不可变数据使用：**

```dart
// 状态管理中使用不可变列表
class WhiteboardState {
  final List<Stroke> strokes;

  WhiteboardState({required this.strokes});

  // 添加笔迹时创建新列表
  WhiteboardState addStroke(Stroke stroke) {
    return WhiteboardState(
      strokes: [...strokes, stroke],  // 新列表，新引用
    );
  }
}

// shouldRepaint 只需比较引用
@override
bool shouldRepaint(StrokePainter oldDelegate) {
  return !identical(strokes, oldDelegate.strokes);
}
```

### 8.3 RepaintBoundary 策略

**何时使用：**

```dart
// ✅ 静态内容
const RepaintBoundary(
  child: BackgroundGrid(),  // 网格几乎不变
)

// ✅ 更新频率低的内容
RepaintBoundary(
  child: CustomPaint(
    painter: CompletedStrokesPainter(strokes: completedStrokes),
  ),
)

// ❌ 不要用于高频更新内容
RepaintBoundary(  // 没用！反而增加开销
  child: CustomPaint(
    painter: PreviewPainter(currentStroke: stroke),  // 每帧都在变
  ),
)
```

**分层策略：**

```dart
Stack(
  children: [
    // 第1层：静态背景
    const RepaintBoundary(child: BackgroundLayer()),

    // 第2层：低频更新（已完成内容）
    RepaintBoundary(child: CompletedContentLayer()),

    // 第3层：高频更新（预览、动画）
    CurrentPreviewLayer(),  // 不需要 RepaintBoundary
  ],
)
```

### 8.4 Picture 录制与重放

对于复杂但不经常变化的内容，可以录制为 Picture 缓存：

```dart
class CachedPainter extends CustomPainter {
  final List<Stroke> strokes;
  ui.Picture? _cachedPicture;
  List<Stroke>? _cachedStrokes;

  CachedPainter({required this.strokes});

  @override
  void paint(Canvas canvas, Size size) {
    // 检查是否需要重新录制
    if (_cachedPicture == null || !identical(_cachedStrokes, strokes)) {
      _cachedPicture = _recordPicture(size);
      _cachedStrokes = strokes;
    }

    // 直接绘制缓存的 Picture
    canvas.drawPicture(_cachedPicture!);
  }

  ui.Picture _recordPicture(Size size) {
    final recorder = ui.PictureRecorder();
    final canvas = Canvas(recorder);

    // 执行实际绘制
    for (final stroke in strokes) {
      _drawStroke(canvas, stroke);
    }

    return recorder.endRecording();
  }

  void _drawStroke(Canvas canvas, Stroke stroke) {
    // 绘制逻辑...
  }

  @override
  bool shouldRepaint(CachedPainter oldDelegate) {
    return !identical(strokes, oldDelegate.strokes);
  }
}
```

**注意**：Picture 会占用内存，适合内容复杂但变化不频繁的场景。

### 8.5 对象复用

**复用 Paint 对象：**

```dart
class OptimizedPainter extends CustomPainter {
  // 预创建 Paint 对象
  static final Paint _strokePaint = Paint()
    ..style = PaintingStyle.stroke
    ..strokeCap = StrokeCap.round
    ..strokeJoin = StrokeJoin.round
    ..isAntiAlias = true;

  @override
  void paint(Canvas canvas, Size size) {
    for (final stroke in strokes) {
      // 只修改变化的属性
      _strokePaint
        ..color = stroke.color
        ..strokeWidth = stroke.strokeWidth;

      canvas.drawPath(stroke.path, _strokePaint);
    }
  }
}
```

**复用 Path 对象：**

```dart
class OptimizedPainter extends CustomPainter {
  // 复用 Path 对象
  final Path _reusablePath = Path();

  @override
  void paint(Canvas canvas, Size size) {
    for (final stroke in strokes) {
      _reusablePath.reset();  // 重置而不是创建新对象

      _reusablePath.moveTo(stroke.points.first.dx, stroke.points.first.dy);
      for (int i = 1; i < stroke.points.length; i++) {
        _reusablePath.lineTo(stroke.points[i].dx, stroke.points[i].dy);
      }

      canvas.drawPath(_reusablePath, paint);
    }
  }
}
```

### 8.6 简化 Path 复杂度

**点采样减少：**

```dart
/// 使用 Ramer-Douglas-Peucker 算法简化路径
List<Offset> simplifyPath(List<Offset> points, double epsilon) {
  if (points.length < 3) return points;

  // 找到距离最远的点
  double maxDistance = 0;
  int maxIndex = 0;

  final start = points.first;
  final end = points.last;

  for (int i = 1; i < points.length - 1; i++) {
    final distance = perpendicularDistance(points[i], start, end);
    if (distance > maxDistance) {
      maxDistance = distance;
      maxIndex = i;
    }
  }

  // 如果最大距离小于阈值，简化为首尾两点
  if (maxDistance <= epsilon) {
    return [start, end];
  }

  // 否则递归简化
  final left = simplifyPath(points.sublist(0, maxIndex + 1), epsilon);
  final right = simplifyPath(points.sublist(maxIndex), epsilon);

  return [...left.sublist(0, left.length - 1), ...right];
}

double perpendicularDistance(Offset point, Offset start, Offset end) {
  final dx = end.dx - start.dx;
  final dy = end.dy - start.dy;

  if (dx == 0 && dy == 0) {
    return (point - start).distance;
  }

  final t = ((point.dx - start.dx) * dx + (point.dy - start.dy) * dy) /
      (dx * dx + dy * dy);
  final nearest = Offset(start.dx + t * dx, start.dy + t * dy);
  return (point - nearest).distance;
}
```

### 8.7 使用 DevTools 分析绘制性能 {#_8-7-使用-devtools-分析绑制性能}

```dart
// 在 Debug 模式下查看重绘区域
// 在终端运行：flutter run --profile

// 或在代码中启用
import 'package:flutter/rendering.dart';

void main() {
  debugRepaintRainbowEnabled = true;  // 显示重绘区域（彩色边框）
  debugPaintLayerBordersEnabled = true;  // 显示 Layer 边界

  runApp(MyApp());
}
```

**使用 Flutter DevTools：**

1. 打开 DevTools → Performance
2. 录制一段操作
3. 查看 "Rendering" 时间线
4. 识别绘制耗时过长的帧

### 8.8 性能优化清单

| 问题 | 解决方案 |
|-----|---------|
| 整个页面频繁重绘 | 使用 RepaintBoundary 隔离 |
| shouldRepaint 比较耗时 | 使用 identical() 引用比较 |
| 绘制内容复杂 | 使用 Picture 缓存 |
| 创建大量对象 | 复用 Paint、Path 对象 |
| Path 点数过多 | 使用路径简化算法 |
| 绘制区域过大 | 使用裁剪只绘制可见区域 |
| 图片绘制慢 | 预加载、使用合适分辨率 |
| 文字绘制慢 | 缓存 TextPainter |

## 9. 其他绘制相关组件 {#_9-其他绑制相关组件}

### 9.1 ClipRect / ClipRRect / ClipPath

裁剪类 Widget，用于限制子组件的绘制区域：

```dart
// 矩形裁剪
ClipRect(
  child: Image.asset('image.png'),
)

// 圆角矩形裁剪
ClipRRect(
  borderRadius: BorderRadius.circular(20),
  child: Image.asset('image.png'),
)

// 圆形裁剪
ClipOval(
  child: Image.asset('avatar.png'),
)

// 自定义路径裁剪
ClipPath(
  clipper: StarClipper(),  // 自定义裁剪器
  child: Image.asset('image.png'),
)

// 自定义裁剪器
class StarClipper extends CustomClipper<Path> {
  @override
  Path getClip(Size size) {
    final path = Path();
    // 创建星形路径...
    return path;
  }

  @override
  bool shouldReclip(StarClipper oldClipper) => false;
}
```

### 9.2 BackdropFilter（毛玻璃效果）

```dart
Stack(
  children: [
    // 背景图片
    Image.asset('background.png'),

    // 毛玻璃效果
    BackdropFilter(
      filter: ImageFilter.blur(sigmaX: 10, sigmaY: 10),
      child: Container(
        color: Colors.white.withOpacity(0.3),
        child: Text('Frosted Glass'),
      ),
    ),
  ],
)
```

**注意**：BackdropFilter 性能开销较大，避免在滚动列表中使用。

### 9.3 ShaderMask

使用着色器遮罩子组件：

```dart
// 渐变文字
ShaderMask(
  shaderCallback: (bounds) => LinearGradient(
    colors: [Colors.red, Colors.blue],
  ).createShader(bounds),
  child: Text(
    'Gradient Text',
    style: TextStyle(
      fontSize: 48,
      fontWeight: FontWeight.bold,
      color: Colors.white,  // 必须设置为白色
    ),
  ),
)

// 渐变消失效果
ShaderMask(
  shaderCallback: (bounds) => LinearGradient(
    begin: Alignment.topCenter,
    end: Alignment.bottomCenter,
    colors: [Colors.white, Colors.transparent],
  ).createShader(bounds),
  blendMode: BlendMode.dstIn,
  child: ListView(...),
)
```

### 9.4 ColorFiltered

对子组件应用颜色滤镜：

```dart
// 灰度效果
ColorFiltered(
  colorFilter: ColorFilter.mode(
    Colors.grey,
    BlendMode.saturation,
  ),
  child: Image.asset('colorful.png'),
)

// 颜色叠加
ColorFiltered(
  colorFilter: ColorFilter.mode(
    Colors.red.withOpacity(0.3),
    BlendMode.srcATop,
  ),
  child: Image.asset('image.png'),
)

// 矩阵滤镜（反色）
ColorFiltered(
  colorFilter: const ColorFilter.matrix([
    -1, 0, 0, 0, 255,
    0, -1, 0, 0, 255,
    0, 0, -1, 0, 255,
    0, 0, 0, 1, 0,
  ]),
  child: Image.asset('image.png'),
)
```

### 9.5 DecoratedBox 与 BoxDecoration

```dart
DecoratedBox(
  decoration: BoxDecoration(
    // 渐变背景
    gradient: LinearGradient(
      colors: [Colors.blue, Colors.purple],
    ),

    // 圆角
    borderRadius: BorderRadius.circular(16),

    // 边框
    border: Border.all(color: Colors.white, width: 2),

    // 阴影
    boxShadow: [
      BoxShadow(
        color: Colors.black26,
        blurRadius: 10,
        offset: Offset(0, 5),
      ),
    ],

    // 图片
    image: DecorationImage(
      image: AssetImage('pattern.png'),
      fit: BoxFit.cover,
    ),
  ),
  child: Padding(
    padding: EdgeInsets.all(16),
    child: Text('Decorated Box'),
  ),
)
```

### 9.6 CustomSingleChildLayout

自定义单子组件布局：

```dart
CustomSingleChildLayout(
  delegate: CenterWithOffsetDelegate(offset: Offset(20, 30)),
  child: Container(width: 100, height: 100, color: Colors.blue),
)

class CenterWithOffsetDelegate extends SingleChildLayoutDelegate {
  final Offset offset;

  CenterWithOffsetDelegate({required this.offset});

  @override
  Offset getPositionForChild(Size size, Size childSize) {
    return Offset(
      (size.width - childSize.width) / 2 + offset.dx,
      (size.height - childSize.height) / 2 + offset.dy,
    );
  }

  @override
  bool shouldRelayout(CenterWithOffsetDelegate oldDelegate) {
    return offset != oldDelegate.offset;
  }
}
```

### 9.7 Flow（高性能多子组件布局）

```dart
Flow(
  delegate: CircleFlowDelegate(animation: _controller),
  children: List.generate(8, (index) {
    return Container(
      width: 40,
      height: 40,
      decoration: BoxDecoration(
        color: Colors.primaries[index % Colors.primaries.length],
        shape: BoxShape.circle,
      ),
    );
  }),
)

class CircleFlowDelegate extends FlowDelegate {
  final Animation<double> animation;

  CircleFlowDelegate({required this.animation}) : super(repaint: animation);

  @override
  void paintChildren(FlowPaintingContext context) {
    final center = Offset(
      context.size.width / 2,
      context.size.height / 2,
    );
    final radius = 80.0;

    for (int i = 0; i < context.childCount; i++) {
      final angle = (i / context.childCount) * 2 * math.pi +
          animation.value * 2 * math.pi;

      final childSize = context.getChildSize(i)!;
      final offset = Offset(
        center.dx + radius * math.cos(angle) - childSize.width / 2,
        center.dy + radius * math.sin(angle) - childSize.height / 2,
      );

      context.paintChild(i, transform: Matrix4.translationValues(
        offset.dx,
        offset.dy,
        0,
      ));
    }
  }

  @override
  bool shouldRepaint(CircleFlowDelegate oldDelegate) => true;
}
```

### 9.8 RenderObject 自定义（进阶）

当 CustomPainter 无法满足需求时，可以直接实现 RenderObject：

```dart
class MyRenderBox extends RenderBox {
  Color _color;

  MyRenderBox({required Color color}) : _color = color;

  set color(Color value) {
    if (_color != value) {
      _color = value;
      markNeedsPaint();  // 标记需要重绘
    }
  }

  @override
  void performLayout() {
    // 设置自己的尺寸
    size = constraints.biggest;
  }

  @override
  void paint(PaintingContext context, Offset offset) {
    final canvas = context.canvas;
    canvas.drawRect(
      offset & size,
      Paint()..color = _color,
    );
  }

  @override
  bool hitTestSelf(Offset position) => true;
}

// 对应的 Widget
class MyWidget extends LeafRenderObjectWidget {
  final Color color;

  const MyWidget({required this.color});

  @override
  RenderObject createRenderObject(BuildContext context) {
    return MyRenderBox(color: color);
  }

  @override
  void updateRenderObject(BuildContext context, MyRenderBox renderObject) {
    renderObject.color = color;
  }
}
```

---

`★ Insight ─────────────────────────────────────`
**绘制系统核心要点：**
1. **立即模式 vs 保留模式** — Flutter 使用立即模式，每帧重新绘制，因此需要 `shouldRepaint` 和 `RepaintBoundary` 优化
2. **分层渲染是关键** — 将不同更新频率的内容分离到不同层，避免"连带重绘"
3. **Path 是最灵活的工具** — 贝塞尔曲线、路径组合、路径测量能实现几乎任何图形
4. **性能优化三板斧** — 减少重绘范围、减少重绘次数、减少绘制复杂度
`─────────────────────────────────────────────────`
