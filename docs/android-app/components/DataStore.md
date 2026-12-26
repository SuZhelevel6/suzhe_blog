---
title: 从 SharedPreferences 迁移到 DataStore，旧设置能保住吗？
description: 用字号、排序和未读筛选演示按键迁移、首次读取、旧键清理和幂等性测试。
date: 2026-12-25T13:01:57+08:00
tags: [Android, Jetpack, DataStore, 离线阅读清单]
---

# 从 SharedPreferences 迁移到 DataStore，旧设置能保住吗？

阅读器升级后，字号从 22 跳回 16。重装再试却一切正常。遇到这样的反馈，我会先找一份**升级前写入过设置的数据**。全新安装只验证了默认值，根本没走到老用户的迁移路径。

这次从一个名叫 `reader_legacy` 的 SharedPreferences 文件中迁移三项设置。旧文件还有个引导页标记，由另一个功能维护。迁移之后，它也必须留在原处。

## 先对齐键名和类型

| 旧键 | 存入方式 | 新设置的缺省值 |
| --- | --- | --- |
| `font_sp` | `putInt` | 16 |
| `sort_by` | `putString` | `recent`，按收藏时间 |
| `unread_only` | `putBoolean` | `false`，展示全部 |
| `guide_seen` | `putBoolean` | 不迁移 |

下面使用 Preferences DataStore，实验依赖为 `androidx.datastore:datastore-preferences:1.1.4`。

这些键无需改名或转换类型，因此可以直接使用现成的偏好迁移函数。若旧版本用字符串保存字号，先设计转换和非法值处理，不能只把新键声明成 `Int`。

## 让迁移发生在第一次读取之前

```kotlin
import android.content.Context
import androidx.datastore.preferences.SharedPreferencesMigration
import androidx.datastore.preferences.core.*
import androidx.datastore.preferences.preferencesDataStore

private val fontKey = intPreferencesKey("font_sp")
private val sortKey = stringPreferencesKey("sort_by")
private val unreadKey = booleanPreferencesKey("unread_only")

fun migrateReaderPrefs(context: Context) = SharedPreferencesMigration(
    context = context,
    sharedPreferencesName = "reader_legacy",
    keysToMigrate = setOf(fontKey.name, sortKey.name, unreadKey.name)
)

val Context.readingStore by preferencesDataStore(
    name = "reading_settings",
    produceMigrations = { context -> listOf(migrateReaderPrefs(context)) }
)
```

几个细节值得单独确认。

1. `sharedPreferencesName` 填旧代码传给 `getSharedPreferences` 的名字，不带 `.xml`。`name` 是新存储的名字，两者用途不同。
2. 这里导入的是 `androidx.datastore.preferences.SharedPreferencesMigration`。它已经知道怎样把原有类型映射为 Preferences，无需另写转换函数。
3. 委托定义在文件顶层。这个单进程例子中，所有入口共用同一实例。停止在旧文件里写这三个键，避免新旧两个入口各自保存一份设置。

按照 [Preferences 迁移 API](https://developer.android.com/reference/kotlin/androidx/datastore/preferences/package-summary) 的约定，DataStore 会在提供数据前先完成迁移。若新文件已有同名键，现成的迁移函数保留新值。成功后会清理所选旧键，只有旧文件变空时才尝试删除整个文件。这里还留着 `guide_seen`，所以不能手动删 XML。

## 区分没设置、读失败和写失败

读到一份空的 Preferences，说明暂时没有设置，可以使用缺省值。因为 I/O 错误根本没能读到 Preferences，则不能断言读者之前用了默认字号。

```kotlin
data class ReadingPrefs(
    val fontSp: Int = 16,
    val sortBy: String = "recent",
    val unreadOnly: Boolean = false
)

class ReadingSettings(private val store: DataStore<Preferences>) {
    val settings: Flow<ReadingPrefs> = store.data.map { prefs ->
        ReadingPrefs(
            fontSp = prefs[fontKey] ?: 16,
            sortBy = prefs[sortKey] ?: "recent",
            unreadOnly = prefs[unreadKey] ?: false
        )
    }.distinctUntilChanged()

    suspend fun toggleUnread() {
        store.edit { prefs ->
            prefs[unreadKey] = !(prefs[unreadKey] ?: false)
        }
    }
}
```

`DataStore` 来自 `androidx.datastore.core`，流相关扩展来自 `kotlinx.coroutines.flow`。

在应用中传入 `ReadingSettings(context.readingStore)` 即可。这里把开关的读和写放在同一个 `edit` 里。

如果先在外面读一次，再把取反后的值传进去，两个几乎同时到达的请求可能都读到 `false`，最后只翻转一次。

界面需要决定读取失败时如何展示。下面先提供一次重试，再把持续的 I/O 异常转成明确的错误状态。写入仍然由发起操作的一方单独处理。

```kotlin
sealed interface SettingsUi {
    data class Ready(val prefs: ReadingPrefs) : SettingsUi
    data object ReadFailed : SettingsUi
}

fun ReadingSettings.observeUi(): Flow<SettingsUi> = settings
    .retry(1) { it is IOException }
    .map<ReadingPrefs, SettingsUi> { SettingsUi.Ready(it) }
    .catch { error ->
        if (error !is IOException) throw error
        emit(SettingsUi.ReadFailed)
    }
```

`IOException` 指 `java.io.IOException`。发出 `ReadFailed` 后，这次收集结束。用户点击“重试”时需要重新收集，不能等一个已经结束的流自己恢复。保存操作失败时则保留上次成功的界面状态，并给出重试入口。读取、迁移或写入失败时都不要主动清空旧数据。

## 验证一次真实的旧文件迁移

下面是 Android 环境下的 JUnit 4 测试。它为测试使用独立的应用数据目录，不要拿日常使用的应用数据做实验。测试用 `PreferenceDataStoreFactory` 创建短生命周期实例，以便关闭后对同一文件再打开一次。生产代码仍然用前面的顶层委托。

```kotlin
@Test
fun preservesOldSettings() = runBlocking {
    val context = ApplicationProvider.getApplicationContext<Context>()
    val legacy = context.getSharedPreferences("reader_legacy", Context.MODE_PRIVATE)
    check(legacy.edit()
        .putInt("font_sp", 22)
        .putString("sort_by", "title")
        .putBoolean("unread_only", true)
        .putBoolean("guide_seen", true)
        .commit())

    val dir = Files.createTempDirectory(context.cacheDir.toPath(), "prefs-test").toFile()
    val file = File(dir, "reading.preferences_pb")

    suspend fun readOnce(): ReadingPrefs {
        val job = SupervisorJob()
        val store = PreferenceDataStoreFactory.create(
            migrations = listOf(migrateReaderPrefs(context)),
            scope = CoroutineScope(job + Dispatchers.IO),
            produceFile = { file }
        )
        return try {
            ReadingSettings(store).settings.first()
        } finally {
            job.cancelAndJoin()
        }
    }

    try {
        val expected = ReadingPrefs(22, "title", true)
        assertEquals(expected, readOnce())
        assertFalse(legacy.contains("font_sp"))
        assertTrue(legacy.getBoolean("guide_seen", false))
        assertEquals(expected, readOnce())
    } finally {
        dir.deleteRecursively()
    }
}
```

测试里的 `Files` 使用 `java.nio.file.Files`，需要 API 26 及以上。这里用 Robolectric 的 API 34 环境，`ApplicationProvider` 来自 AndroidX Test。

`commit()` 只用于同步准备测试数据。第一次 `readOnce()` 验证搬运，第二次验证数据确实来自新文件。两次之间要等前一个实例关闭，否则测到的就会变成实例冲突。

另外两组测试也能帮助定位问题。预先在新文件写入字号 20，旧文件保留 22，迁移后读到 20。换成连续两次抛出 `IOException` 的假数据源，界面收到 `ReadFailed`，这样就能区分读取失败和默认字号。相关约束见 [DataStore 读写契约](https://developer.android.com/reference/kotlin/androidx/datastore/core/DataStore)。

## 设置与收藏怎样会合？

读者打开「仅看未读」，只是改变列表过滤方式。每条收藏的阅读状态仍然由 Room 维护。可以在 ViewModel 中用 `combine` 合并偏好流和收藏流，任意一边变化都能重新生成显示列表。下一篇会把两者接起来。

::: details 自测 · 升级后旧文件还在，是不是迁移失败了？
先看目标键的值和旧文件里剩下的键。这个例子只迁移三个键，旧文件中还有引导页状态，保留文件符合预期。验证时要同时检查已迁移的值和不该动的值。
:::

离线阅读清单 · 第 3 篇　[回到存储选型](../basics/Android数据存储.md) · [继续升级 Room 收藏表](./Room.md)
