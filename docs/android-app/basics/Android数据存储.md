---
title: Android 数据存储怎么选？从一条收藏记录说起
description: 用收藏、离线正文、缩略图和导出文档划分 DataStore、Room、应用目录与系统文件选择器的职责。
date: 2026-12-25T13:01:57+08:00
tags: [Android, 数据存储, DataStore, Room, 离线阅读清单]
---

# Android 数据存储怎么选？从一条收藏记录说起

读者收藏文章 42，然后点了「下载正文」。地铁里打开飞行模式，收藏列表还在，点进去却是一片空白。你会先查数据库，还是先查文件？

我会先把「已收藏」和「可以离线阅读」拆成两件事。收藏是用户做过的选择。离线可读还需要一份能打开的正文。**删掉下载可以释放空间，不能让用户的收藏一起消失。** 这个约定比“数据大于多少就该换数据库”更能决定存储结构。

## 先列一张丢失清单

假设这是单机、单进程的阅读器，文章有稳定的数字 ID。先不考虑多设备同步。

| 要保存什么 | 丢失后会怎样 | 建议放在哪里 |
| --- | --- | --- |
| 字号、排序、仅看未读 | 下次打开恢复成默认偏好 | Preferences DataStore |
| 文章 ID、标题、收藏时间、已读标记 | 用户找不到自己的收藏 | Room 的 `bookmarks` 表 |
| 明确点过下载的正文 | 断网时打不开文章 | `filesDir` 中的独立文件 |
| 可重新获取的缩略图 | 重新加载一张图 | `cacheDir` 或图片库的磁盘缓存 |
| 用户导出的清单 | 卸载应用后仍希望在别处使用 | 系统文件选择器指定的文档 |

这里的「保留」只针对正常使用。应用专属目录随卸载清除，缓存还可能因设备空间不足提前被清理。要把一份文件真正交给读者，需要额外的导出动作。详见 [Android 应用专属存储](https://developer.android.com/training/data-storage/app-specific) 和[共享文档](https://developer.android.com/training/data-storage/shared/documents-files)。

## 同样是一个布尔值，为什么分开放？

`unread_only` 表示读者想不想过滤列表，全局只有一份。`is_read` 表示某一篇文章有没有读过，每篇文章各有一份。前者适合从 DataStore 读取，后者应该和文章放在同一行。

试着回答一个具体问题，**最近收藏的 20 篇未读文章是哪几篇？**

```sql
SELECT id, title, saved_at
FROM bookmarks
WHERE is_read = 0
ORDER BY saved_at DESC, id DESC
LIMIT 20;
```

如果所有收藏都序列化为一个偏好值，查询一次就要解析、过滤和排序整份列表。放进表后，数据库能按条件取出需要的行。这里再按 `id` 排序，是为了让同一毫秒内收藏的两篇文章也有确定的先后顺序。

反过来，只为字号建一张表也能工作，但读者改字号时并不需要关联查询。对于少量独立设置，Preferences DataStore 就够用。如果多项配置必须共享一份有明确字段和演进规则的结构，再考虑带类型和序列化器的 DataStore，例如 Proto。[DataStore 选型文档](https://developer.android.com/topic/libraries/architecture/datastore)也把局部更新和关联关系列为选择 Room 的依据。

## 为什么清掉缓存后，收藏不能变灰？

最初的做法可能是把正文下载到 `cacheDir`，再给数据库加一列 `downloaded = true`。当系统回收文件时，数据库仍然显示下载成功。这个标志只能说明过去发生过一次下载。

对固定大小以内的纯文本，可以把文章 ID 当文件名，放到 `filesDir`。应用只在写入完成后更新界面，点开文章时再按实际读取结果决定如何展示。下面的对象应由整个进程共享。

```kotlin
class ArticleFiles(context: Context) {
    private val app = context.applicationContext
    private val gate = Mutex()

    private fun body(id: Long) = AtomicFile(File(app.filesDir, "body-$id.txt"))

    suspend fun save(id: Long, text: String) = withContext(Dispatchers.IO) {
        gate.withLock {
            val file = body(id)
            val stream = file.startWrite()
            try {
                stream.write(text.toByteArray(Charsets.UTF_8))
                file.finishWrite(stream)
            } catch (failure: Throwable) {
                file.failWrite(stream)
                throw failure
            }
        }
    }

    suspend fun read(id: Long): String? = withContext(Dispatchers.IO) {
        gate.withLock {
            try {
                body(id).openRead().bufferedReader(Charsets.UTF_8).use { it.readText() }
            } catch (_: FileNotFoundException) {
                null
            }
        }
    }
}
```

这里用的是 `android.util.AtomicFile`，配合 `kotlinx.coroutines.sync.Mutex` 和 `withLock`。写新版本时先写入临时文件，成功后再替换原文件。`AtomicFile` 自身不负责互斥，所以读写共用一把锁。此例按顺序处理所有文章，适合小规模演示。并行下载时可以按 ID 分配锁，网络传输放在锁外。[AtomicFile API](https://developer.android.com/reference/android/util/AtomicFile) 说明了提交和回滚的配对要求。

读取返回 `null` 表示这次没能打开对应文件，可以引导用户重新下载。其他 I/O 异常仍要交给调用方处理，不能遇到任何读错误就删收藏。对图片包或大文件应采用流式处理，避免把整个内容读进内存。

## 数据库和文件不能一起提交怎么办？

在这个例子里，收藏和下载允许各自成功。可以把收藏记录作为列表的依据，正文文件作为离线内容的依据。

1. 点收藏时，先把文章元数据写入 Room。即使随后断网，收藏记录也已经存在。
2. 点下载时，先在锁外取得正文，再调用 `save`。下载失败后保留旧版正文和收藏记录。
3. 进程重启后，打开详情时尝试 `read`。列表里的离线标记可以预先检查，但最终以打开结果为准。
4. 删除下载时，只删对应的正文。若取消收藏也要删文件，应明确这个产品约定，并允许清理失败后重试。

Room 事务只覆盖数据库里的操作。哪怕把 `save` 写进事务代码块，SQLite 回滚也不会替你恢复文件。需要同时维护下载进度、版本和校验结果时，可以给下载任务单独建表，在启动时核对任务和文件。

## 什么时候需要 ContentProvider？

只在自己应用里读收藏表，直接使用 DAO 即可。若别的应用需要查询经过筛选的收藏记录，可以通过 [ContentProvider](../components/ContentProvider.md) 暴露特定 URI 和列，底层仍然可以用 Room。

如果需求只是「导出一份清单」，用 `ACTION_CREATE_DOCUMENT` 让读者自己选位置更直接。下面返回的是待启动的 Intent。拿到系统返回的 URI 后，通过 `ContentResolver` 打开输出流，用户取消时不写任何内容。

```kotlin
fun exportIntent() = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
    addCategory(Intent.CATEGORY_OPENABLE)
    type = "text/plain"
    putExtra(Intent.EXTRA_TITLE, "阅读清单.txt")
}
```

## 验收时试这四个动作

| 动作 | 预期结果 |
| --- | --- |
| 收藏成功后，下载中途断网 | 仍可从收藏列表进入详情，显示重新下载入口 |
| 清理缩略图缓存后打开飞行模式 | 已下载的正文仍然可读 |
| 把「仅看未读」打开再关闭 | 已读标记没变，隐藏的收藏重新出现 |
| 删除正文后再次进入详情 | 可以重下，收藏时间和顺序不变 |

::: details 自测 · 每篇文章的阅读进度，应该跟字号一起放吗？
先看它属于谁。全局字号是读者偏好，阅读进度却随文章 ID 变化。若列表要显示每篇的进度，可把进度放在文章记录或独立的阅读历史表里。后一种方式还可以让未收藏的文章保留进度。
:::

离线阅读清单 · 第 2 篇　[上一篇讲界面订阅](../components/Flow与StateFlow.md)。接下来可以按需要读 [DataStore 迁移阅读偏好](../components/DataStore.md) 或 [Room 升级收藏表](../components/Room.md)。
