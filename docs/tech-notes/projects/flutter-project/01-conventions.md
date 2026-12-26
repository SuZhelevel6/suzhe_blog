---
title: Flutter 团队开发规范
description: 统一提交记录、命名和目录结构。
date: 2025-12-14T14:43:16+08:00
book: /tech-notes/projects/Flutter项目搭建指南
chapter: 1
---

# Flutter 团队开发规范 {#第一章-开发规范}

## 1.1 Git 提交规范（Conventional Commits）

采用 [Conventional Commits](https://www.conventionalcommits.org/) 规范，确保提交历史清晰可追溯。

### 提交消息格式

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Type 类型

| Type | 说明 | 示例 |
|------|------|------|
| `feat` | 新功能 | `feat(blog): 实现博客文章列表` |
| `fix` | Bug 修复 | `fix(router): 修复路由跳转闪烁问题` |
| `docs` | 文档变更 | `docs: 更新 README 安装说明` |
| `style` | 代码格式 | `style: 格式化代码` |
| `refactor` | 重构 | `refactor(network): 抽取通用错误处理` |
| `perf` | 性能优化 | `perf(list): 优化列表滚动性能` |
| `test` | 测试 | `test(blog): 添加 BLoC 单元测试` |
| `chore` | 构建/工具 | `chore: 更新依赖到最新版本` |
| `revert` | 回退 | `revert: 回退 feat(xxx)` |

### 提交示例

```bash
# 提交格式示例
git commit -m "feat(blog): 实现博客文章界面及 macOS 网络权限配置

- 添加 BlogBloc 状态管理
- 实现文章列表 UI
- 配置 macOS 网络权限
- 集成 Dio 网络请求"

# 本项目实际提交记录
git log --oneline --reverse
# a264210 chore: 初始化 Flutter 项目
# 4cf7411 chore: 配置 pubspec.yaml 基础推荐配置
# cf99495 feat: 实现 Clean Architecture 核心基础设施
# d4f599b feat: 实现 go_router 路由管理和页面框架
# ...
```

---

## 1.2 代码注释规范（Effective Dart）

遵循 [Effective Dart: Documentation](https://dart.dev/guides/language/effective-dart/documentation) 规范。

### 1.2.1 文档注释（Doc Comments）

使用 `///` 为公共 API 编写文档注释：

```dart
/// 博客文章数据仓库接口。
///
/// 定义博客模块的数据操作契约，遵循 Clean Architecture 的依赖倒置原则。
/// Presentation 层依赖此接口，而非具体实现。
///
/// 职责:
/// - 获取轮播图数据
/// - 获取文章列表（支持分页）
/// - 处理网络异常并返回统一的 [Result] 类型
///
/// 设计原则:
/// - 所有方法返回 [Result<T>] 封装成功/失败状态
/// - 不抛出异常，所有错误通过 [Failure] 返回
/// - 实现类位于 data 层，负责数据源切换（远程/本地/Mock）
abstract class BlogRepository {
  /// 获取首页轮播图。
  ///
  /// 返回 [Result<List<BannerModel>>]:
  /// - [Success]: 包含轮播图列表（可能为空）
  /// - [Failure]: 包含具体错误信息（网络/业务/未知）
  ///
  /// 示例:
  /// ```dart
  /// final result = await repository.getBanners();
  /// result.when(
  ///   success: (banners) => print('获取到 ${banners.length} 个轮播图'),
  ///   failure: (error) => print('失败: ${error.message}'),
  /// );
  /// ```
  Future<Result<List<BannerModel>>> getBanners();

  /// 获取文章列表（分页）。
  ///
  /// [page] 页码，从 0 开始
  /// 返回 [Result<List<ArticleModel>>]
  Future<Result<List<ArticleModel>>> getArticles(int page);
}
```

### 1.2.2 实现注释（Implementation Comments）

使用 `//` 为复杂逻辑添加说明：

```dart
class BlogRepositoryImpl implements BlogRepository {
  final BlogRemoteDataSource _remoteDataSource;

  const BlogRepositoryImpl(this._remoteDataSource);

  @override
  Future<Result<List<BannerModel>>> getBanners() async {
    try {
      // 步骤1: 调用远程数据源获取数据
      final response = await _remoteDataSource.getBanners();

      // 步骤2: 检查业务逻辑是否成功（errorCode == 0）
      if (response.errorCode == 0) {
        // 成功: 返回数据（data 可能为 null）
        return Success(response.data ?? []);
      } else {
        // 业务失败: 转换为 ApiFailure
        return Failure(ApiFailure(response.errorMsg ?? '未知错误'));
      }
    } on DioException catch (e) {
      // 网络异常: 转换为 NetworkFailure
      return Failure(NetworkFailure(e.message ?? '网络错误'));
    } catch (e) {
      // 未知异常: 转换为 UnknownFailure
      return Failure(UnknownFailure(e.toString()));
    }
  }
}
```

### 1.2.3 注释原则

**✅ 应该写的注释**:
- 解释"为什么"而非"是什么"
- 复杂算法的思路和时间复杂度
- 非显而易见的业务规则
- 副作用和注意事项

**❌ 不应该写的注释**:
- 重复代码内容（`i++  // i 加 1`）
- 显而易见的注释
- 注释掉的代码（使用 Git 管理历史）
- 过时的注释

---

## 1.3 命名规范

遵循 [Effective Dart: Style](https://dart.dev/guides/language/effective-dart/style) 规范。

| 类型 | 命名方式 | 示例 |
|------|---------|------|
| **类/枚举/类型** | UpperCamelCase | `BlogRepository`, `ThemeMode`, `ApiResponse<T>` |
| **文件/目录** | snake_case | `blog_repository.dart`, `core/network/` |
| **变量/函数/参数** | lowerCamelCase | `userName`, `fetchData()`, `pageSize` |
| **常量** | lowerCamelCase | `defaultTimeout`, `maxRetryCount` |
| **私有成员** | _lowerCamelCase | `_apiClient`, `_loadData()` |

**示例**:

```dart
// ✅ 正确命名
class BlogRepository {}                    // 类名: UpperCamelCase
abstract class ApiClient {}               // 抽象类: UpperCamelCase
enum ThemeMode { light, dark, system }    // 枚举: UpperCamelCase

// 文件名: snake_case
// lib/features/blog/domain/repositories/blog_repository.dart
// lib/core/network/api_client.dart

// 变量和函数: lowerCamelCase
int currentPage = 0;
String userName = 'Flutter';
Future<void> loadArticles() async {}

// 常量: lowerCamelCase
const int defaultPageSize = 20;
const Duration defaultTimeout = Duration(seconds: 10);

// 私有成员: _lowerCamelCase
final ApiClient _apiClient;
void _handleError(Failure failure) {}

// ❌ 错误命名
class blog_repository {}          // 错误: 应使用 UpperCamelCase
const int DEFAULT_PAGE_SIZE = 20; // 错误: 应使用 lowerCamelCase
int UserName = '';                // 错误: 变量应使用 lowerCamelCase
```
