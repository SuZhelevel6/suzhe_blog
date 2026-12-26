---
title: Room 收藏表加一列，旧数据怎样保住？
description: 给收藏表增加已读标记，区分 Kotlin 与 SQL 默认值，用历史 schema 和真实旧行验证升级结果。
date: 2026-12-25T13:01:57+08:00
tags: [Android, Jetpack, Room, 数据库迁移, 离线阅读清单]
---

# Room 收藏表加一列，旧数据怎样保住？

第一版的收藏表只存文章编号、标题和收藏时间。第二版想加个「仅看未读」开关。新安装的应用一切正常，装过旧版的手机却可能在第一次打开列表时就崩溃。

这次改动有两条验收条件。**旧收藏一条都不能少，过去没记录过阅读状态的文章一律按未读处理。** 先把这两条写进测试，比看到数据库成功打开更有说服力。

## 第一步，留下升级前的证据

实验使用 Room 2.7.2、Kotlin 2.0.21 和 KSP。以已启用 KSP 的 Android 模块为例，Gradle Kotlin DSL 的相关配置如下。

```kotlin
dependencies {
    val room = "2.7.2"
    implementation("androidx.room:room-runtime:$room")
    implementation("androidx.room:room-ktx:$room")
    ksp("androidx.room:room-compiler:$room")
    androidTestImplementation("androidx.room:room-testing:$room")
    androidTestImplementation("androidx.test.ext:junit:1.2.1")
    androidTestImplementation("androidx.test:runner:1.6.2")
}

ksp {
    arg("room.schemaLocation", "$projectDir/schemas")
}

android {
    defaultConfig {
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }
    sourceSets.getByName("androidTest").assets.srcDir("$projectDir/schemas")
}
```

在版本 1 上开启 `exportSchema = true`，构建一次，保留 `schemas/数据库完整类名/1.json`。改完版本 2 以后再生成 `2.json`。

这两份文件都应该随源码保存，方便测试还原旧结构。若项目已经在用 Room Gradle 插件配置 schema 目录，沿用原来的配置即可。

假设版本 1 的表结构如下。它是迁移的起点，正常启动应用时不需要再手动建这张表。

```sql
CREATE TABLE bookmarks (
    id INTEGER NOT NULL PRIMARY KEY,
    title TEXT NOT NULL,
    saved_at INTEGER NOT NULL
);
```

## 第二步，给已有行一个确定的值

版本 2 的实体增加 `isRead`。这里有两个看起来重复的默认值。

```kotlin
@Entity(tableName = "bookmarks")
data class Bookmark(
    @PrimaryKey val id: Long,
    val title: String,
    @ColumnInfo(name = "saved_at") val savedAt: Long,
    @ColumnInfo(name = "is_read", defaultValue = "0")
    val isRead: Boolean = false
)
```

| 写法 | 什么时候起作用 |
| --- | --- |
| `isRead: Boolean = false` | Kotlin 构造对象时省略了这个参数 |
| `@ColumnInfo(defaultValue = "0")` | 描述数据库列的默认值，影响新建表和结构校验 |
| `NOT NULL DEFAULT 0` | 旧表加列时给历史行提供值，也用于省略该列的 SQL 插入 |

普通的 `@Insert` 会写入实体中已有的字段值。即使数据库列有默认值，传入 `isRead = true` 依然会插入已读记录。[ColumnInfo 文档](https://developer.android.com/reference/androidx/room/ColumnInfo)特别区分了这两种行为。

接着写迁移，使用 `androidx.room.migration.Migration` 和 `androidx.sqlite.db.SupportSQLiteDatabase`。这里选用 Android 默认的 SQLite 支持接口。

```kotlin
val MIGRATION_1_2 = object : Migration(1, 2) {
    override fun migrate(db: SupportSQLiteDatabase) {
        db.execSQL(
            "ALTER TABLE bookmarks ADD COLUMN is_read INTEGER NOT NULL DEFAULT 0"
        )
    }
}
```

如果只改 Kotlin 默认值，老表里仍然没有这列。如果只在迁移 SQL 里加默认值，新装和升级后的建表定义又可能不同。把两条路径放在一起检查，就容易发现漏了哪里。

## 第三步，接入 DAO 和数据库构造器

```kotlin
@Dao
interface BookmarkDao {
    @Insert(onConflict = OnConflictStrategy.IGNORE)
    suspend fun save(item: Bookmark): Long

    @Query("UPDATE bookmarks SET is_read = 1 WHERE id = :id")
    suspend fun markRead(id: Long): Int

    @Query("SELECT * FROM bookmarks ORDER BY saved_at DESC, id DESC")
    fun observeAll(): Flow<List<Bookmark>>

    @Query("SELECT COUNT(*) FROM bookmarks")
    fun observeCount(): Flow<Int>
}

@Database(entities = [Bookmark::class], version = 2, exportSchema = true)
abstract class ReadingDb : RoomDatabase() {
    abstract fun bookmarks(): BookmarkDao
}

fun openReadingDb(context: Context): ReadingDb =
    Room.databaseBuilder(context.applicationContext, ReadingDb::class.java, "reading.db")
        .addMigrations(MIGRATION_1_2)
        .build()
```

在应用级容器里打开数据库并复用，数据库名称保持和版本 1 一致。改名后很可能打开的是一个全新的空库，导致“迁移通过，但收藏没了”。

这里故意用 `IGNORE`。同一篇文章已存在时，再点收藏不会用一个新对象覆盖旧的已读状态。要更新标题，可以单独写更新语句。对于需要保留的用户收藏，不要用 `fallbackToDestructiveMigration()` 掩盖迁移路径缺失的问题。

## 第四步，真的从版本 1 插入两行

下面的测试放在 `src/androidTest`，使用 AndroidX Test 的 `AndroidJUnit4`。`MigrationTestHelper` 会根据历史 schema 建旧库，并对升级后的结构做校验。数据是否符合产品约定，还得自己断言。

```kotlin
@RunWith(AndroidJUnit4::class)
class ReadingMigrationTest {
    @get:Rule
    val helper = MigrationTestHelper(
        InstrumentationRegistry.getInstrumentation(),
        ReadingDb::class.java
    )

    @Test
    fun oldBookmarksStartUnread() {
        val name = "migration-test.db"
        helper.createDatabase(name, 1).use { old ->
            old.execSQL("INSERT INTO bookmarks (id, title, saved_at) VALUES (42, '消息队列', 100)")
            old.execSQL("INSERT INTO bookmarks (id, title, saved_at) VALUES (57, '存储选型', 200)")
        }

        helper.runMigrationsAndValidate(name, 2, true, MIGRATION_1_2).use { db ->
            db.query("SELECT id, title, saved_at, is_read FROM bookmarks ORDER BY id")
                .use { rows ->
                    val actual = mutableListOf<Bookmark>()
                    while (rows.moveToNext()) {
                        actual += Bookmark(
                            rows.getLong(0), rows.getString(1),
                            rows.getLong(2), rows.getInt(3) != 0
                        )
                    }
                    assertEquals(
                        listOf(Bookmark(42, "消息队列", 100), Bookmark(57, "存储选型", 200)),
                        actual
                    )
                }
        }
    }
}
```

列表整体相等，同时检查了数量、每条记录的原始字段和新增字段。再用正式的数据库构造器打开一份旧库，就能检查有没有漏掉 `addMigrations`。如果旧版本已经发布却没保留 `1.json`，应从对应的历史版本重新导出。用新结构手改一份假旧表，容易让测试和迁移代码一起犯错。更多用法见 [Room 数据库迁移指南](https://developer.android.com/training/data-storage/room/migrating-db-versions)。

### 目录里有 2. json，为什么测试还说找不到？

这次在 Robolectric 上复跑时，第一次就遇到了这个问题。构建日志中，合并测试资源的任务先于 KSP 执行，打包进去的只有 `1.json`。KSP 随后虽然生成了 `2.json`，已经合并的资源里却没有它。测试在加载目标结构时就停了，迁移 SQL 还没得到完整验证。

先构建新版模块生成两份文件，确认它们都在版本管理里，再运行测试。还要核对资源目录和测试所在的源集。上面的设备测试使用 `androidTest`。换成 `src/test` 下的 Robolectric 测试时，要改为 `test` 的资源和依赖配置，并开启 Android 资源加载。

## 第五步，让筛选跟着设置走

[上一节](./DataStore.md)有一个 `ReadingSettings.settings` 流。把它与 DAO 返回的收藏列表组合，就可以在不重写数据库的情况下切换「仅看未读」。下面只处理适合一次放进内存的小清单。

```kotlin
fun visibleBookmarks(
    dao: BookmarkDao,
    settings: ReadingSettings
): Flow<List<Bookmark>> = combine(
    dao.observeAll(),
    settings.settings
) { items, prefs ->
    val visible = if (prefs.unreadOnly) items.filterNot { it.isRead } else items
    if (prefs.sortBy == "title") {
        visible.sortedWith(compareBy<Bookmark> { it.title }.thenBy { it.id })
    } else {
        visible
    }
}.distinctUntilChanged()
```

试着把文章 42 标成已读，再打开只看未读。列表只剩 57，`observeCount()` 仍然返回 2，因为它数的是全部收藏。如果标题要显示当前可见条数，就从 `visibleBookmarks` 的结果取 `size`。这也解释了为什么两个看似相同的计数有时会不同。

有两点需要注意。第一，`distinctUntilChanged` 可以减少相同结果引起的界面更新，但不能阻止观察表发生变化时的重新查询。第二，列表大到需要分页时，过滤、排序应下推到 SQL，避免每次偏好变化都在内存里处理全表。参见 [Room 可观察查询](https://developer.android.com/training/data-storage/room/async-queries)。

::: details 自测 · 如果有人在迁移末尾误删了所有行，结构检查能发现吗？
表、列和索引都可能仍然符合目标结构，所以只校验 schema 会漏掉数据丢失。上面的测试还比较了完整的收藏列表，少一行、改了时间或错填了已读状态都会失败。
:::

离线阅读清单 · 第 4 篇　[回顾界面如何收集数据](./Flow与StateFlow.md) · [下一篇排查点击收藏时的 ANR](../performance/ANR原理与实战.md)
