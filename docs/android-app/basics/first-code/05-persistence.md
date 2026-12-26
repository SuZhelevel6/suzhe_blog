---
title: 数据持久化
description: 从文件、偏好设置到数据库，区分不同的存储需求。
date: 2025-12-14T14:43:16+08:00
book: /android-app/basics/第一行代码Android笔记
chapter: 5
---

# 数据持久化 {#第五章-持久化}

瞬时数据就是指那些存储在内存当中，有可能会因为程序关闭或其他原因导致内存被回收而丢失的数据。这对于一些关键性的数据信息来说是绝对不能容忍的，谁都不希望自己刚发出去的一条微博，刷新一下就没了吧。那么怎样才能保证一些关键性的数据不会丢失呢？这就需要用到**数据持久化技术**了。

## 1. 持久化技术简介

数据持久化就是指将那些内存中的瞬时数据保存到存储设备中，保证即使在手机或电脑关机的情况下，这些数据仍然不会丢失。保存在内存中的数据是处于瞬时状态的，而保存在存储设备中的数据是处于持久状态的，**持久化技术则提供了一种机制可以让数据在瞬时状态和持久状态之间进行转换。**

这章比较三种常见的本地存储方式。文件适合保存连续内容，`SharedPreferences` 用于少量偏好设置，数据库适合按条件查询和更新记录。现在做项目时，还可以对照[离线阅读清单的存储选型](../Android数据存储.md)。

## 2. 文件存储

**文件存储**是 Android 中最基本的一种数据存储方式，它不对存储的内容进行任何的格式化处理，所有数据都是原封不动地保存到文件当中的，因而它比较适合用于存储一些简单的文本数据或二进制数据。如果你想使用文件存储的方式来保存一些较为复杂的文本数据，就需要定义一套自己的格式规范，这样可以方便之后将数据从文件中重新解析出来。

### 2.1 将数据存储到文件中

Context 类中提供了一个 `openFileOutput()` 方法，可以用于将数据存储到指定的文件中。

- 第一个参数是文件名，在文件创建的时候使用的就是这个名称，注意这里指定的文件名不可以包含路径，因为所有的文件都是默认存储到/data/data//files/目录下的。
- 第二个参数是文件的操作模式，主要有两种模式可选，MODE_PRIVATE 和 MODE_APPEND。其中 MODE_PRIVATE 是默认的操作模式，表示当指定同样文件名的时候，所写入的内容将会覆盖原文件中的内容，而 MODE_APPEND 则表示如果该文件已存在，就往文件里面追加内容，不存在就创建新文件。

其实文件的操作模式本来还有另外两种：MODE_WORLD_READABLE 和 MODE_WORLD_WRITEABLE，这两种模式表示允许其他的应用程序对我们程序中的文件进行读写操作，不过由于这两种模式过于危险，很容易引起应用的安全性漏洞，已在 Android 4.2 版本中被废弃。

`openFileOutput()` 方法返回的是一个 FileOutputStream 对象，得到了这个对象之后就可以使用 Java 流的方式将数据写入到文件中了。

1. 首先写一个界面搞一个输入框

```xml
<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:orientation="vertical"
    android:layout_width="match_parent"
    android:layout_height="match_parent">
    <EditText
        android:id="@+id/edit"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:hint="Type something here"/>
</LinearLayout>
```

1. 改写逻辑修改 MainActivity 中的代码

```java
public class MainActivity extends AppCompatActivity {
    private EditText edit;
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);
        edit = (EditText) findViewById(R.id.edit);
    }
    @Override
    protected void onDestroy() {
        super.onDestroy();
        String inputText = edit.getText().toString();
        save(inputText);
    }
    public void save(String inputText) {
        FileOutputStream out = null;
        BufferedWriter writer = null;
        try {
            out = openFileOutput("data",Context.MODE_PRIVATE);
            writer = new BufferedWriter(new OutputStreamWriter(out));
            writer.write(inputText);
        } catch (IOException e) {
            e.printStackTrace();
        } finally {
            try {
                if (writer !=null) {
                    writer.close();
                }
            } catch (IOException e) {
                e.printStackTrace();
            }
        }
    }
}
```

- 首先在 `onCreate()` 方法中获取了 EditText 的实例
- 然后重写了 `onDestroy()` 方法，这样就可以保证在活动销毁之前一定会调用这个方法。在 `onDestroy()` 方法中我们获取了 EditText 中输入的内容，并调用 `save()` 方法把输入的内容存储到文件中，文件命名为 data。

在 Android Studio 的 **Device File Explorer** 中选择运行示例的设备，展开 `/data/data/com.example.filepersistencetest/files/`。如果保存成功，目录里会出现名为 `data` 的文件。右键选择 **Save As** 即可导出到电脑核对输入内容。

### 2.2 从文件中读取数据

类似于将数据存储到文件中，Context 类中还提供了一个 `openFileInput()` 方法，用于从文件中读取数据。这个方法要比 `openFileOutput()` 简单一些，它只接收一个参数，即要读取的文件名，然后系统会自动到/data/data//files/目录下去加载这个文件，并返回一个 FileInputStream 对象，得到了这个对象之后再通过 Java 流的方式就可以将数据读取出来了。

1. 新建一个 public String load 方法

```java
    public String load () {
        FileInputStream in = null;
        BufferedReader reader = null;
        StringBuilder content = new StringBuilder();
        try {
            in = openFileInput("data");
            reader = new BufferedReader(new InputStreamReader(in));
            String line = "";
            while ((line = reader.readLine())!=null) {
                content.append(line);
            }
        }catch (IOException e) {
            e.printStackTrace();
        }finally {
            if (reader != null) {
                try {
                    reader.close();
                } catch (IOException e) {
                    e.printStackTrace();
                }
            }
        }
        return content.toString();
    }
```

- 在这段代码中，首先通过 `openFileInput()` 方法获取到了一个 FileInputStream 对象
- 然后借助它又构建出了一个 InputStreamReader 对象
- 接着再使用 InputStreamReader 构建出一个 BufferedReader 对象
- 这样我们就可以通过 BufferedReader 进行一行行地读取，把文件中所有的文本内容全部读取出来，并存放在一个 StringBuilder 对象中，最后将读取到的内容返回就可以了。

1. 在 `onCreate()` 方法中调用 `load()` 方法

```java
protected void onCreate(Bundle savedInstanceState) {
    super.onCreate(savedInstanceState);
    setContentView(R.layout.activity_main);
    edit = (EditText) findViewById(R.id.edit);
    String inputText = load();
    if (!TextUtils.isEmpty(inputText)) {
        edit.setText(inputText);
        //将输入光标移动到文本的末尾位置以便于继续输入
        edit.setSelection(inputText.length());
        Toast.makeText(this,"Restoring succeeded", Toast.LENGTH_SHORT).show();
    }
}
```

- 在 `onCreate()` 方法中调用 `load()` 方法来读取文件中存储的文本内容，如果读到的内容不为 null，就调用 EditText 的 `setText()` 方法将内容填充到 EditText 里，并调用 `setSelection()` 方法将输入光标移动到文本的末尾位置以便于继续输入，然后弹出一句还原成功的提示。
- 注意，上述代码在对字符串进行非空判断的时候使用了 `TextUtils.isEmpty()` 方法，这是一个非常好用的方法，它可以一次性进行两种空值的判断。当传入的字符串等于 null 或者等于空字符串的时候，这个方法都会返回 true，从而使得我们不需要先单独判断这两种空值再使用逻辑运算符连接起来了。

现在重新运行一下程序，刚才保存的 Content 字符串肯定会被填充到 EditText 中

文件存储方面的知识，其实所用到的核心技术就是 Context 类中提供的 `openFileInput()` 和 `openFileOutput()` 方法，之后就是利用 Java 的各种流来进行读写操作。

文件存储的方式并不适合用于保存一些较为复杂的文本数据，下面学习一下 Android 中另一种数据持久化的方式，它比文件存储更加简单易用，而且可以很方便地对某一指定的数据进行读写操作。

## 3. SharedPreferences 存储 {#_3-sharedpreferences存储}

不同于文件的存储方式，SharedPreferences 是使用**键值对**的方式来存储数据的。

也就是说，当保存一条数据的时候，需要给这条数据提供一个对应的键，这样在读取数据的时候就可以通过这个键把相应的值取出来。而且 **SharedPreferences 还支持多种不同的数据类型存储**，如果存储的数据类型是整型，那么读取出来的数据也是整型的；如果存储的数据是一个字符串，那么读取出来的数据仍然是字符串。

这样你应该就能明显地感觉到，使用 SharedPreferences 来进行数据持久化要比使用文件方便很多。

### 3.1 将数据存储到 SharedPreferences 中 {#_3-1-将数据存储到sharedpreferences中}

#### 3.1.1 获取到 SharedPreferences 对象 {#_3-1-1-获取到sharedpreferences对象}

要想使用 SharedPreferences 来存储数据，首先需要获取到 SharedPreferences 对象。Android 中主要提供了 3 种方法用于得到 SharedPreferences 对象。

1. **Context 类中的 `getSharedPreferences()` 方法**

- 此方法接收两个参数，第一个参数用于指定 SharedPreferences 文件的名称，如果指定的文件不存在则会创建一个，SharedPreferences 文件都是存放在/data/data//shared_prefs/目录下的。
- 第二个参数用于指定操作模式，目前只有 MODE_PRIVATE 这一种模式可选，它是默认的操作模式，和直接传入 0 效果是相同的，表示只有当前的应用程序才可以对这个 SharedPreferences 文件进行读写。
- 其他几种操作模式均已被废弃，MODE_WORLD_READABLE 和 MODE_WORLD_WRITEABLE 这两种模式是在 Android 4.2 版本中被废弃的，MODE_MULTI_PROCESS 模式是在 Android6.0 版本中被废弃的。

1. **Activity 类中的 `getPreferences()` 方法**

这个方法和 Context 中的 `getSharedPreferences()` 方法很相似，不过它只接收一个操作模式参数，因为使用这个方法时会自动将当前活动的类名作为 SharedPreferences 的文件名。

1. **PreferenceManager 类中的 `getDefaultSharedPreferences()` 方法**

这是一个静态方法，它接收一个 Context 参数，并自动使用当前应用程序的包名作为前缀来命名 SharedPreferences 文件。

范例：**`getSharedPreferences()` 方法实现**

```java
protected void onCreate(Bundle savedInstanceState) {
    super.onCreate(savedInstanceState);
    setContentView(R.layout.activity_main);
    Button saveData = (Button) findViewById(R.id.save_data);
    saveData.setOnClickListener(new View.OnClickListener() {
        @Override
        public void onClick(View view) {
            SharedPreferences.Editor editor = getSharedPreferences("data",MODE_PRIVATE).edit();
            editor.putString("theme","system");
            editor.putInt("fontSize",16);
            editor.putBoolean("showTips",true);
            editor.apply();
        }
    });
}
```

- 这里首先给按钮注册了一个点击事件，然后在点击事件中通过 `getSharedPreferences()` 方法指定 SharedPreferences 的文件名为 data，并得到了 SharedPreferences.Editor 对象。
- 接着向这个对象中添加了 3 条不同类型的数据，最后调用 `apply()` 方法进行提交，从而完成了数据存储的操作。
- 进入程序的主界面后，点击一下 Save data 按钮。这时的数据应该已经保存成功了，证实一下，进入/data/data/com.example.sharedpreferencestest/shared_prefs/目录下，可以看到生成了一个 `data.xml` 文件。

打开 `data.xml`，可以看到 `theme`、`fontSize`、`showTips` 三个键，分别对应字符串、整数和布尔值。

#### 3.1.2 向 SharedPreferences 文件中存储数据 {#_3-1-2-向sharedpreferences文件中存储数据}

得到了 SharedPreferences 对象之后，就可以开始向 SharedPreferences 文件中存储数据了，主要可以分为 3 步实现。

（1）调用 SharedPreferences 对象的 `edit()` 方法来获取一个 SharedPreferences.Editor 对象。

（2）向 SharedPreferences.Editor 对象中添加数据，比如添加一个布尔型数据就使用 `putBoolean()` 方法，添加一个字符串则使用 `putString()` 方法，以此类推。

（3）调用 `apply()` 方法将添加的数据提交，从而完成数据存储操作。

范例：

SharedPreferences 对象中提供了一系列的 get 方法，用于对存储的数据进行读取，每种 get 方法都对应了 SharedPreferences.Editor 中的一种 put 方法，比如读取一个布尔型数据就使用 `getBoolean()` 方法，读取一个字符串就使用 `getString()` 方法。

这些 get 方法都接收两个参数，第一个参数是键，传入存储数据时使用的键就可以得到相应的值了；第二个参数是默认值，即表示当传入的键找不到对应的值时会以什么样的默认值进行返回。

1. 在 SharedPreferencesTest 项目的基础上继续开发，修改 `activity_main.xml` 中的代码，如下所示：

```xml
<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:orientation="vertical"
    android:layout_width="match_parent"
    android:layout_height="match_parent">
    <Button
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:id="@+id/save_data"
        android:text="Save data"/>
    <Button
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:id="@+id/restore_data"
        android:text="Restore data"/>
</LinearLayout>
```

增加了一个还原数据的按钮，通过点击这个按钮来从 SharedPreferences 文件中读取数据。

1. 修改 MainActivity 中的代码，如下所示增加以下代码：

```java
Button restoreData = (Button) findViewById(R.id.restore_data);
restoreData.setOnClickListener(new View.OnClickListener() {
    @Override
    public void onClick(View view) {
        SharedPreferences pref = getSharedPreferences("data",MODE_PRIVATE);
        String theme = pref.getString("theme","system");
        int fontSize = pref.getInt("fontSize",16);
        boolean showTips = pref.getBoolean("showTips",false);
        Log.d("MainActivity","theme is " + theme);
        Log.d("MainActivity","fontSize is " + fontSize);
        Log.d("MainActivity","showTips is " + showTips);
    }
});
```

点击还原数据按钮后，先用 `getSharedPreferences()` 打开同一个文件，再用 `getString()`、`getInt()` 和 `getBoolean()` 分别读取主题、字号和提示开关。若某个键不存在，读取方法会返回传入的默认值。最后通过 Logcat 核对这三项设置。

## 4. 使用 SQLite 数据库 {#_4-使用sqlite数据库}

SQLite 是一款 Android Studio 内置的轻量级的关系型数据库，它的运算速度非常快，占用资源很少，通常只需要几百 KB 的内存就足够了，因而特别适合在移动设备上使用。SQLite 不仅支持标准的 SQL 语法，还遵循了数据库的 ACID 事务。而 **SQLite 又比一般的数据库要简单得多，它甚至不用设置用户名和密码就可以使用**。Android 正是把这个功能极为强大的数据库**嵌入到了系统当**中，使得本地持久化的功能有了一次质的飞跃。

前面所学的文件存储和 SharedPreferences 存储毕竟只适用于保存一些简单的数据和键值对，当需要存储大量复杂的关系型数据的时候，你就会发现以上两种存储方式很难应付得了。

比如我们手机的短信程序中可能会有很多个会话，每个会话中又包含了很多条信息内容，并且大部分会话还可能各自对应了电话簿中的某个联系人。很难想象如何用文件或者 SharedPreferences 来存储这些数据量大、结构性复杂的数据吧？但是使用数据库就可以做得到。

### 4.1 创建数据库

Android 为了让我们能够更加方便地管理数据库，专门提供了一个 **SQLiteOpenHelper 帮助类**，借助这个类就可以非常简单地对数据库进行创建和升级。

1. SQLiteOpenHelper 是一个抽象类，这意味着如果想要使用它的话，就需要创建一个自己的帮助类去继承它。

- SQLiteOpenHelper 中有两个抽象方法，分别是 `onCreate()` 和 `onUpgrade()`，必须在自己的帮助类里面重写这两个方法，然后分别在这两个方法中去实现创建、升级数据库的逻辑。
- SQLiteOpenHelper 中还有两个非常重要的实例方法：`getReadableDatabase()` 和 get-WritableDatabase()。
  - 这两个方法都可以创建或打开一个现有的数据库（如果数据库已存在则直接打开，否则创建一个新的数据库），并返回一个可对数据库进行读写操作的对象。
  - 不同的是，当数据库不可写入的时候（如磁盘空间已满）,`getReadableDatabase()` 方法返回的对象将以只读的方式去打开数据库，而 `getWritableDatabase()` 方法则将出现异常。
- SQLiteOpenHelper 中有两个构造方法可供重写，一般使用参数少一点的那个构造方法即可。
  - 这个构造方法中接收 4 个参数，第一个参数是 Context，必须要有它才能对数据库进行操作。
  - 第二个参数是数据库名，创建数据库时使用的就是这里指定的名称。
  - 第三个参数允许我们在查询数据的时候返回一个自定义的 Cursor，一般都是传入 null。
  - 第四个参数表示当前数据库的版本号，可用于对数据库进行升级操作。

1. 构建出 SQLiteOpenHelper 的实例之后，再调用它的 `getReadableDatabase()` 或 `getWritableDatabase()` 方法就能够创建数据库了，数据库文件会存放在/data/data/databases/目录下。此时，重写的 `onCreate()` 方法也会得到执行，所以通常会在这里去处理一些创建表的逻辑。

示例：

1. 首先新建一个 DatabaseTest 项目。这里我们希望创建一个名为 BookStore.db 的数据库，然后在这个数据库中新建一张 Book 表，表中有 id（主键）、作者、价格、页数和书名等列，Book 表的建表语句如下所示：

```java
create table Book (
    id integer primary key autoincrement,
    author text,
    price real,
    pages integer,
    name text)
```

SQLite 不像其他的数据库拥有众多繁杂的数据类型，它的数据类型很简单，integer 表示整型，real 表示浮点型，text 表示文本类型，blob 表示二进制类型。

另外，上述建表语句中我们还使用了 primary key 将 id 列设为主键，并用 autoincrement 关键字表示 id 列是自增长的。

1. 然后需要在代码中去执行这条 SQL 语句，才能完成创建表的操作。新建 MyDatabaseHelper 类继承自 SQLiteOpenHelper，代码如下所示：

```java
public class MyDatabaseHelper extends SQLiteOpenHelper {
    public static final String CREATE_BOOK = "create table Book ("
            + "id integer primary key autoincrement, "
            + "author text, "
            + "price real, "
            + "pages integer, "
            + "name text)";
    private Context mContext;
    public MyDatabaseHelper(@Nullable Context context, @Nullable String name, @Nullable SQLiteDatabase.CursorFactory factory, int version) {
        super(context, name, factory, version);
        mContext = context;
    }

    @Override
    public void onCreate(SQLiteDatabase sqLiteDatabase) {
        sqLiteDatabase.execSQL(CREATE_BOOK);
        Toast.makeText(mContext,"Create succeeded",Toast.LENGTH_SHORT).show();
    }

    @Override
    public void onUpgrade(SQLiteDatabase sqLiteDatabase, int oldVersion, int newVersion) {
    }
}
```

可以看到，我们把建表语句定义成了一个字符串常量，然后在 `onCreate()` 方法中又调用了 SQLiteDatabase 的 `execSQL()` 方法去执行这条建表语句，并弹出一个 Toast 提示创建成功，这样就可以保证在数据库创建完成的同时还能成功创建 Book 表。

1. 在布局文件中创建一个按钮用于创建数据库，修改 `activity_main.xml` 中的代码

```xml
<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"android:orientation="vertical"android:layout_width="match_parent"android:layout_height="match_parent">
    <Buttonandroid:layout_width="match_parent"android:layout_height="wrap_content"android:id="@+id/create_database"android:text="Create database"/>
</LinearLayout>
```

1. 在主代码中实现按钮的逻辑，修改 MainActivity 中的代码

```java
public class MainActivity extends AppCompatActivity {
    private MyDatabaseHelper dbHelper;
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);
        dbHelper = new MyDatabaseHelper(this, "BookStore.db", null, 1);
        Button createDatabase = (Button) findViewById(R.id.create_database);
        createDatabase.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View view) {
                dbHelper.getWritableDatabase();
            }
        });
    }
}
```

这里我们在 `onCreate()` 方法中构建了一个 MyDatabaseHelper 对象，并且通过构造函数的参数将数据库名指定为 BookStore.db，版本号指定为 1，然后在 Create database 按钮的点击事件里调用了 `getWritableDatabase()` 方法。

这样当第一次点击 Create database 按钮时，就会检测到当前程序中并没有 BookStore.db 这个数据库，于是会创建该数据库并调用 MyDatabaseHelper 中的 `onCreate()` 方法，这样 Book 表也就得到了创建，然后会弹出一个 Toast 提示创建成功。

再次点击 Create database 按钮时，会发现此时已经存在 BookStore.db 数据库了，因此不会再创建一次。

### 4.2 查看数据库

File Explorer 可以确认 `databases/` 目录中是否生成了 `BookStore.db`，但看不到表结构。下面用 **adb shell** 和 SQLite 检查 `Book` 表。

`adb` 是 Android SDK 中的设备调试工具，位于 `platform-tools` 目录。在 Windows 中，可以将该目录添加到环境变量 `Path`，然后打开新的终端验证命令是否可用。

配置好了环境变量之后，你可能需要重启才能生效。然后就可以使用 adb 工具了。

先运行示例并创建数据库。对于可调试的 DatabaseTest 应用，可以在设备终端中用 `run-as` 切换到该应用的身份，进入它的数据库目录。

```sh
adb shell
run-as com.example.databasetest
cd databases
ls
```

目录中应有 `BookStore.db`，有时还会出现用于事务处理的 `BookStore.db-journal`。如果测试镜像提供了 `sqlite3`，在当前目录执行 `sqlite3 BookStore.db`，随后输入：

```text
.tables
.schema Book
.quit
```

`.tables` 列出表名，其中应有 `Book`，还可能有系统生成的 `android_metadata`。`.schema Book` 会显示建表语句，可以逐列对照 `MyDatabaseHelper` 中的定义。

`.quit` 退出 SQLite，继续输入 `exit` 即可逐层退出设备终端。

如果 `run-as` 提示应用不可调试，请检查安装的是否为自己的调试版本。带 Google Play 的模拟器可能不提供 `su`；在可调试应用上用 `run-as` 检查文件，无需切换到 root。

### 4.2 升级数据库

MyDatabaseHelper 中还有一个 `onUpgrade()` 方法是用于对数据库进行升级的，它在整个数据库的管理工作当中起着非常重要的作用。

这个功能可以用在你想增加一个表的时候，因为按照我们之前的逻辑结构当 **BookStore.db 数据库已经存在时，之后不管我们怎样点击 Create database 按钮，MyDatabaseHelper 中的 `onCreate()` 方法都不会再次执行，因此新添加的表也就无法得到创建了**。

1. 在 `onUpgrade()` 方法中删除旧表

```java
public class MyDatabaseHelper extends SQLiteOpenHelper {
    ...
    @Override
    public void onUpgrade(SQLiteDatabase sqLiteDatabase, int oldVersion, int newVersion) {
        sqLiteDatabase.execSQL("drop table if exists Book");
        sqLiteDatabase.execSQL("drop table if exists Category");
        onCreate(sqLiteDatabase);
    }
}
```

1. 在 MyDatabaseHelper 中插入新的表

```java
public class MyDatabaseHelper extends SQLiteOpenHelper {
    public static final String CREATE_BOOK = "create table Book ("
            + "id integer primary key autoincrement, "
            + "author text, "
            + "price real, "
            + "pages integer, "
            + "name text)";
    public static final String CREATE_CATEGORY = "create table Category ("
            + " id integer primary key autoincrement, "
            + " category_name text, "
            + " category_code integer)";
    private Context mContext;
    public MyDatabaseHelper(@Nullable Context context, @Nullable String name, @Nullable SQLiteDatabase.CursorFactory factory, int version) {
        super(context, name, factory, version);
        mContext = context;
    }

    @Override
    public void onCreate(SQLiteDatabase sqLiteDatabase) {
        sqLiteDatabase.execSQL(CREATE_BOOK);
        sqLiteDatabase.execSQL(CREATE_CATEGORY);
        Toast.makeText(mContext,"Create succeeded",Toast.LENGTH_SHORT).show();
    }

    @Override
    public void onUpgrade(SQLiteDatabase sqLiteDatabase, int oldVersion, int newVersion) {
    }
}
```

我们在 `onUpgrade()` 方法中执行了两条 DROP 语句，如果发现数据库中已经存在 Book 表或 Category 表了，就将这两张表删除掉，然后再调用 `onCreate()` 方法重新创建。

这里先将已经存在的表删除掉，因为如果在创建表时发现这张表已经存在了，就会直接报错。

1. 在 MainActivity 中让数据库升级

```java
public class MainActivity extends AppCompatActivity {
    private MyDatabaseHelper dbHelper;
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);
        dbHelper = new MyDatabaseHelper(this, "BookStore.db", null, 2);
        Button createDatabase = (Button) findViewById(R.id.create_database);
        createDatabase.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View view) {
                dbHelper.getWritableDatabase();
            }
        });
    }
}
```

还记得 SQLiteOpenHelper 的构造方法里接收的第四个参数吗？它表示当前数据库的版本号，之前我们传入的是 1，现在只要传入一个比 1 大的数，就可以让 `onUpgrade()` 方法得到执行了。

升级后再次运行 `.tables`，应能看到原来的 `Book` 和新增的 `Category`。输入 `.schema Category` 可以核对新增表的字段。

### 4.3 添加数据

我们可以对数据进行的操作无非有 4 种，即 CRUD。其中 C 代表添加（Create）, R 代表查询（Retrieve）, U 代表更新（Update）,D 代表删除（Delete）。

**调用 SQLiteOpenHelper 的 `getReadableDatabase()` 或 `getWritableDatabase()` 方法是可以用于创建和升级数据库的，不仅如此，这两个方法还都会返回一个 SQLiteDatabase 对象，借助这个对象就可以对数据进行 CRUD 操作了。**

SQLiteDatabase 中提供了一个 `insert()` 方法，这个方法就是专门用于添加数据的。它接收 3 个参数：

- 第一个参数是表名，我们希望向哪张表里添加数据。
- 第二个参数用于在未指定添加数据的情况下给某些可为空的列自动赋值 NULL，一般我们用不到这个功能，直接传入 null 即可。
- 第三个参数是一个 ContentValues 对象，它提供了一系列的 `put()` 方法重载，用于向 ContentValues 中添加数据，只需要将表中的每个列名以及相应的待添加数据传入即可。

1. 在布局文件中又新增了一个按钮，稍后就会在这个按钮的点击事件里编写添加数据的逻辑。

```xml
<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:orientation="vertical"
    android:layout_width="match_parent"
    android:layout_height="match_parent">
    <Button
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:id="@+id/create_database"
        android:text="Create database"/>
    <Button
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:id="@+id/add_data"
        android:text="Add data"/>
</LinearLayout>
```

1. 在按钮的点击事件中添加增加数据的逻辑，修改 MainActivity 中的代码，如下所示：

```java
public class MainActivity extends AppCompatActivity {
    private MyDatabaseHelper dbHelper;
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);
        dbHelper = new MyDatabaseHelper(this, "BookStore.db", null, 2);
        Button createDatabase = (Button) findViewById(R.id.create_database);
        createDatabase.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View view) {
                dbHelper.getWritableDatabase();
            }
        });
        Button addButton = (Button) findViewById(R.id.add_data);
        addButton.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View view) {
                SQLiteDatabase db = dbHelper.getWritableDatabase();
                ContentValues values = new ContentValues();
                //开始组装第一条数据
                values.put("name","The Da Vinci Code");
                values.put("author","Dan Brown");
                values.put("pages",454);
                values.put("price",16.96);
                db.insert("Book",null,values);//插入第一条数据
                values.clear();;
                //开始第二条数据
                values.put("name","The Lost Symbol");
                values.put("author","Dan Brown");
                values.put("pages",510);
                values.put("price",19.95);
                db.insert("Book",null,values);//插入第二条数据
            }
        });
    }
}
```

- 在添加数据按钮的点击事件里面，我们先获取到了 SQLiteDatabase 对象，然后使用 ContentValues 来对要添加的数据进行组装。
- 这里只对 Book 表里其中四列的数据进行了组装，id 那一列并没给它赋值。因为在前面创建表的时候，我们就将 id 列设置为自增长了，它的值会在入库的时候自动生成，所以不需要手动给它赋值了。
- 接下来调用了 `insert()` 方法将数据添加到表当中，注意这里我们实际上添加了两条数据，上述代码中使用 ContentValues 分别组装了两次不同的内容，并调用了两次 `insert()` 方法。

接下来重新运行一下程序再点击一下 Add data 按钮就可以查到我们的表了，**注意：这里你得先把版本号再加一，去重新删表建表更新一下，不然会崩溃。**

在 SQLite 中执行 `SELECT name, pages, price FROM Book;`，可以核对两条记录的书名、页数和价格。

### 4.4 更新数据

SQLiteDatabase 中也提供了一个非常好用的 `update()` 方法，用于对数据进行更新，这个方法接收 4 个参数：

- 第一个参数和 `insert()` 方法一样，也是表名，在这里指定去更新哪张表里的数据。
- 第二个参数是 ContentValues 对象，要把更新数据在这里组装进去。
- 第三、第四个参数用于约束更新某一行或某几行中的数据，不指定的话默认就是更新所有行。

1. 首先在布局中新建一个更新数据的按钮

```xml
<Button
    android:layout_width="match_parent"
    android:layout_height="wrap_content"
    android:id="@+id/update_data"
    android:text="Update data"/>
```

1. 修改 MainActivity 中的代码为按钮增加功能

```java
Button updateData = (Button) findViewById(R.id.update_data);
updateData.setOnClickListener(new View.OnClickListener() {
    @Override
    public void onClick(View view) {
        SQLiteDatabase db = dbHelper.getWritableDatabase();
        ContentValues values = new ContentValues();
        values.put("price",99.9);
        db.update("Book",values,"name = ?",new String[]{
                "The Da Vinci Code"
        });
    }
});
```

- 这里在更新数据按钮的点击事件里面构建了一个 ContentValues 对象，并且只给它指定了一组数据，说明我们只是想把价格这一列的数据更新成 99.9。
- 然后调用了 SQLiteDatabase 的 `update()` 方法去执行具体的更新操作，可以看到，这里使用了第三、第四个参数来指定具体更新哪几行。第三个参数对应的是 SQL 语句的 where 部分，表示更新所有 name 等于？的行，而？是一个占位符，可以通过第四个参数提供的一个字符串数组为第三个参数中的每个占位符指定相应的内容。

现在重新运行一下程序，点击一下 Update data 按钮后，再次输入查询语句查看表中的数据情况，可以看到，The Da Vinci Code 这本书的价格已经被成功改为 99.9 了。

### 4.5 删除数据

SQLiteDatabase 中提供了一个 `delete()` 方法，专门用于删除数据，这个方法接收 3 个参数，第一个参数仍然是表名，这个已经没什么好说的了，第二、第三个参数又是用于约束删除某一行或某几行的数据，不指定的话默认就是删除所有行。

1. 在布局中新增删除按钮

```xml
<Button
    android:layout_width="match_parent"
    android:layout_height="wrap_content"
    android:id="@+id/delete_data"
    android:text="Delete data"/>
```

1. 在 MainActivity 中添加删除逻辑

```java
Button deleteButton = (Button) findViewById(R.id.delete_data);
deleteButton.setOnClickListener(new View.OnClickListener() {
    @Override
    public void onClick(View view) {
        SQLiteDatabase db = dbHelper.getWritableDatabase();
        db.delete("Book", "pages > ?", new String[]{"500"});
    }
});
```

我们在删除按钮的点击事件里指明去删除 Book 表中的数据，并且通过第二、第三个参数来指定仅删除那些页数超过 500 页的书。

### 4.6 查询数据

SQL 的全称是 Structured Query Language，翻译成中文就是结构化查询语言。它的大部功能都体现在“查”这个字上的，而“增删改”只是其中的一小部分功能。由于 SQL 查询涉及的内容实在是太多了，因此在这里我不准备对它展开来讲解，而是只会介绍 Android 上的查询功能。

SQLiteDatabase 中提供了一个 `query()` 方法用于对数据进行查询。这个方法的参数非常复杂，最短的一个方法重载也需要传入 7 个参数。

- 第一个参数不用说，当然还是表名，表示我们希望从哪张表中查询数据。
- 第二个参数用于指定去查询哪几列，如果不指定则默认查询所有列。
- 第三、第四个参数用于约束查询某一行或某几行的数据，不指定则默认查询所有行的数据。
- 第五个参数用于指定需要去 group by 的列，不指定则表示不对查询结果进行 group by 操作。
- 第六个参数用于对 group by 之后的数据进行进一步的过滤，不指定则表示不进行过滤。
- 第七个参数用于指定查询结果的排序方式，不指定则使用默认的排序方式。

按参数顺序写出来就是 `query(table, columns, selection, selectionArgs, groupBy, having, orderBy)`。

1. 还是先增加按钮

```java
@Override
public void onUpgrade(SQLiteDatabase sqLiteDatabase, int oldVersion, int newVersion) {
    sqLiteDatabase.execSQL("drop table if exists Book");
    sqLiteDatabase.execSQL("drop table if exists Category");
    onCreate(sqLiteDatabase);
}
```

1. 增加功能

```java
Button queryButton = (Button) findViewById(R.id.query_data);
queryButton.setOnClickListener(new View.OnClickListener() {
    @Override
    public void onClick(View view) {
        SQLiteDatabase db = dbHelper.getWritableDatabase();
        //查询Book表中的所有数据
        Cursor cursor = db.query("Book",null,null,null,null,null,null);
        if (cursor.moveToFirst()) {
            do {
                //遍历Cursor对象，取出数据并打印
                @SuppressLint("Range") String name = cursor.getString(cursor.getColumnIndex("name"));
                @SuppressLint("Range") String author = cursor.getString(cursor.getColumnIndex("author"));
                @SuppressLint("Range") int pages = cursor.getInt(cursor.getColumnIndex("pages"));
                @SuppressLint("Range") double price = cursor.getDouble(cursor.getColumnIndex("price"));
                Log.d("MainActivity","book name is " + name);
                Log.d("MainActivity","book author is " + author);
                Log.d("MainActivity","book pages is " + pages);
                Log.d("MainActivity","book price is " + price);
            } while (cursor.moveToNext());
        }
        cursor.close();
    }
});
```

- 首先在查询按钮的点击事件里面调用了 SQLiteDatabase 的 `query()` 方法去查询数据。这里的 `query()` 方法非常简单，只是使用了第一个参数指明去查询 Book 表，后面的参数全部为 null。这就表示希望查询这张表中的所有数据，虽然这张表中目前只剩下一条数据了。
- 查询完之后就得到了一个 Cursor 对象，接着我们调用它的 `moveToFirst()` 方法将数据的指针移动到第一行的位置，然后进入了一个循环当中，去遍历查询到的每一行数据。在这个循环中可以通过 Cursor 的 `getColumnIndex()` 方法获取到某一列在表中对应的位置索引，然后将这个索引传入到相应的取值方法中，就可以得到从数据库中读取到的数据了。
- 接着我们使用 Log 的方式将取出的数据打印出来，借此来检查一下读取工作有没有成功完成。
- 最后别忘了调用 `close()` 方法来关闭 Cursor。

如果从空表开始依次执行上面的添加、更新和删除操作，再点击 **Query data**，Logcat 中应只剩下 The Da Vinci Code 这本书，页数为 454，价格为 99.9。

这个例子只是对查询数据的用法进行了最简单的示范，在真正的项目中你可能会遇到比这要复杂得多的查询功能，更多高级的用法还需要你自己去慢慢摸索，毕竟 `query()` 方法中还有那么多的参数我们都还没用到呢。

## 5. 使用 litePal 操作数据库 {#_5-使用litepal操作数据库}

现在开源的热潮让所有 Android 开发者都大大受益，**GitHub 上面有成百上千的优秀 Android 开源项目，很多之前我们要写很久才能实现的功能，使用开源库可能短短几分钟就能实现了**。

除此之外，公司里的代码非常强调稳定性，而我们自己写出的代码往往越复杂就越容易出问题。相反，开源项目的代码都是经过时间验证的，通常比我们自己的代码要稳定得多。**因此，现在有很多公司为了追求开发效率以及项目稳定性，都会选择使用开源库**。本书中我们将会学习多个开源库的使用方法，而现在你将正式开始接触第一个开源库——LitePal。

**LitePal** 是一款开源的 Android 数据库框架，它采用了对象关系映射（ORM）的模式，并将我们平时开发最常用到的一些数据库功能进行了封装，使得不用编写一行 SQL 语句就可以完成各种建表和增删改查的操作。LitePal 的项目主页上也有详细的使用文档，地址是：[LitePal 项目文档](https://github.com/LitePalFramework/LitePal)。

### 5.1 配置 LitePal-这里我没成功 {#_5-1-配置litepal-这里我没成功}

1. LitePal 的第一步，就是编辑 app/build.gradle 文件，在 dependencies 闭包中添加如下内容：

```gradle
dependencies {
    implementation 'org.litepal.guolindev:core:3.2.3'
}
```

1. 接下来需要配置 `litepal.xml` 文件。右击 `app/src/main` 目录→New→Directory，创建一个 assets 目录，然后在 assets 目录右击→New→File 再新建一个 `litepal.xml` 文件（.xml 后缀要保留），接着编辑 `litepal.xml` 文件中的内容，如下所示：

```xml
<?xml version="1.0" encoding="utf-8"?>
<litepal>
    <!--
            Define the database name of your application.
            By default each database name should be end with .db.
            If you didn't name your database end with .db,
            LitePal would plus the suffix automatically for you.
            For example:
            <dbname value="demo" />
    -->
    <dbname value="BookStore" />

    <!--
            Define the version of your database. Each time you want
            to upgrade your database, the version tag would helps.
            Modify the models you defined in the mapping tag, and just
            make the version value plus one, the upgrade of database
            will be processed automatically without concern.
                        For example:
            <version value="1" />
    -->
    <version value="1" />

    <!--
            Define your models in the list with mapping tag, LitePal will
            create tables for each mapping class. The supported fields
            defined in models will be mapped into columns.
            For example:
            <list>
                    <mapping class="com.test.model.Reader" />
                    <mapping class="com.test.model.Magazine" />
            </list>
    -->
    <list>
    </list>

    <!--
        Define where the .db file should be. "internal" means the .db file
        will be stored in the database folder of internal storage which no
        one can access. "external" means the .db file will be stored in the
        path to the directory on the primary external storage device where
        the application can place persistent files it owns which everyone
        can access. "internal" will act as default.
        For example:
        <storage value="external" />
    -->

</litepal>
```

其中，`<dbname>` 标签用于指定数据库名，`<version>` 标签用于指定数据库版本号，`<list>` 标签用于指定所有的映射模型，稍后就会用到。

1. 最后，还需要再配置一下 LitePalApplication，修改 `AndroidManifest.xml` 中的代码，如下所示：
