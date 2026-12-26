---
title: Activity 与页面跳转
description: 跟随一个页面从创建到退出，观察启动模式与任务栈。
date: 2025-12-14T14:43:16+08:00
book: /android-app/basics/第一行代码Android笔记
chapter: 1
---

# Activity 与页面跳转 {#第一章-活动}

注意点：

1. 第一次运行 Gradle 构建时需要下载依赖。如果构建失败，先检查同步日志和仓库配置。
2. 示例使用 Java 和 XML 布局。创建工程时选择基于 Views 的模板，或者先建空项目，再添加 Activity。

![Activity 用法、跳转方式和生命周期的知识图谱](../第一行代码Android笔记.assets/image-20240925163605736.png)

## 1. 活动的基本用法 {#_1-活动的基本用法🎯}

### 1.1 创建活动

1. 在创建新的活动的时候会遇到几个选项：

- 勾选 Generate Layout File 表示会自动为 FirstActivity 创建一个对应的布局文件
- 勾选 Launcher Activity 表示会自动将 FirstActivity 设置为当前项目的主活动

1. 创建的.xml 的 layout 布局文件在右上角可以有几种模式选择

- Code Mode（代码模式）：这个模式允许您直接编辑布局文件的 XML 代码。您可以在这里手动编写 XML 代码来定义布局结构、属性和样式。这是最灵活的方式，适用于对 XML 布局代码熟悉的开发者。
- Split Mode（分割模式）：这个模式将布局文件分为两个窗格，上半部分显示布局的设计预览，下半部分显示布局的 XML 代码。这允许您同时查看设计和代码，方便调整布局时的实时预览以及在代码中进行必要的修改。
- Design Mode（设计模式）：这个模式提供了一个可视化的界面，允许您通过拖放组件、设置属性和布局，以图形方式创建和编辑布局。在这个模式下，您可以快速预览 UI 的外观，而不需要直接编辑代码。

### 1.2 活动注册

**所有的活动都要在 `AndroidManifest.xml` 中进行注册才能生效**，一般编辑器会帮我们自动注册。

1. intent-filter 用于指定主活动，即点击桌面应用程序图标时首先打开的就是这个活动。

```xml
<intent-filter>
        <action android:name="android.intent.action.MAIN" />
        <category android:name="android.intent.category.LAUNCHER" />
</intent-filter>
```

1. android:label 指定活动中标题栏的内容

```xml
android:label="This is FirstActivity"
```

### 1.3 提醒小弹窗 Toast {#_1-3-提醒小弹窗toast}

Toast 是 Android 系统提供的一种非常好的提醒方式，在程序中可以使用它将一些短小的信息通知给用户，这些信息会在一段时间后自动消失，并且不会占用任何屏幕空间。

下面这段代码我们一般放在点击事件里面

```java
Toast.makeText(FirstActivity.this,"You clicked Button 1",Toast.LENGTH_SHORT).show();
```

`makeText()` 方法需要传入 3 个参数。

- 第一个参数是 Context，是 Toast 要求的上下文，由于活动本身就是一个 Context 对象，因此这里直接传入 FirstActivity.this 即可。
- 第二个参数是 Toast 显示的文本内容。
- 第三个参数是 Toast 显示的时长，有两个内置常量可以选择 Toast.LENGTH_SHORT 和 Toast.LENGTH_LONG。

### 1.4 顶部小菜单 Menu {#_1-4-顶部小菜单menu}

效果是在标题栏的右侧多了一个三点的符号，这个就是菜单按钮。点击之后会显示多个我们定义好的菜单按键，使用方式如下：

1. 新建菜单文件：文件夹→New→Menu resource file
2. 编写菜单按钮：在 `main.xml` 中添加代码

```xml
<?xml version="1.0" encoding="utf-8"?>
<menu xmlns:android="http://schemas.android.com/apk/res/android">
    <itemandroid:id="@+id/add_item"android:title="Add"/>
    <itemandroid:id="@+id/remove_item"android:title="Remove"/>
</menu>
```

上面的代码建了两个菜单项，其中 `<item>` 标签就是用来创建具体的某一个菜单项，然后通过 android:id 给这个菜单项指定一个唯一的标识符，通过 android:title 给这个菜单项指定一个名称。

1. 给当前活动创建菜单：回到 FirstActivity 中来重写 `onCreateOptionsMenu()` 方法，重写的内容里面通过 `getMenuInflater()` 方法能够得到 MenuInflater 对象再调用它的 `inflate()` 方法就可以给当前活动创建菜单。

```java
@Override
    public boolean onCreateOptionsMenu(Menu menu) {
        getMenuInflater().inflate(R.menu.main,menu);
        return true;
    }
```

1. 给菜单按钮编写逻辑处理：在 FirstActivity 中重写 `onOptionsItemSelected()` 方法，

```java
@Override
public boolean onOptionsItemSelected(@NonNull MenuItem item) {

    if(item.getItemId() == R.id.add_item)
        Toast.makeText(this,"You clicked Add",Toast.LENGTH_SHORT).show();
    if(item.getItemId() == R.id.remove_item)
        Toast.makeText(this,"You clicked Remove",Toast.LENGTH_SHORT).show();
    return true;
}
```

注意这里的代码和书上的不一样，因为现在好像不能使用 case R.id.add_item 了，必须是一个静态常量才行，所以我换成了 if 语句判断。这样写完后点击菜单按钮就会有不同的处理回应了。

### 1.5 销毁一个活动 finish()

销毁活动的方式有两种，一种是按一下 Back 键，另一种是通过代码 finish();

## 2. 活动之间的跳转 {#_2-活动之间的跳转🎯}

### 2.1 活动间的跳转 Intent {#_2-1-活动间的跳转intent}

> Intent是Android程序中各组件之间进行交互的一种重要方式，它不仅可以指明当前组件想要执行的动作，还可以在不同组件之间传递数据。Intent一般可被用于启动活动、启动服务以及发送广播等场景。

Intent 大致可以分为两种：**显式 Intent 和隐式 Intent**。

#### 2.1.1 显式使用

在 FirstActivity 的中按钮的点击事件中加入以下代码：

```java
Intent intent=new Intent(FirstActivity.this,SecondActivity.class);
startActivity(intent);
```

第一个参数是 FirstActivity.this 作为上下文

第二个参数是 SecondActivity 这个活动

这样就会在点击按钮时运行这段代码启动 SecondActivity 活动

#### 2.1.2 隐式使用

它并不明确指出我们想要启动哪一个活动，而是指定了一系列更为抽象的 action 和 category 等信息，然后交由系统去分析这个 Intent，并帮我们找出合适的活动去启动。

1. 在 `<activity>` 标签下配置 `<intent-filter>` 的内容，可以指定当前活动能够响应的 action 和 category

```xml
<intent-filter>
    <action android:name="com.example.activitytest.ACTION_START" />
    <category android:name="android.intent.category.DEFAULT" />
    <category android:name="com.example.activitytest.MY_CATEGORY" />
</intent-filter>
```

这时候的 FirstActivity 中按钮的点击事件中的 Intent 要这么写：

```java
Intent intent=new Intent("com.example.activitytest.ACTION_START");
startActivity(intent);
```

注意：

- 这里的 `<intent-filter>` 是在 SecondActivity 的 `<activity>` 标签里面哦，表示的是 SecondActivity 活动可以响应 Intent 中指定的 action 和 category 中的内容同时能够匹配上 `<action>` 和 `<category>` 标签里面的内容的 Intent。
- SecondActivity 的 category 可以指定多个，匹配上一个就行，FirstActivity 的 Intent 可以不指定 category，这时会默认给一个 DEFAULT 的 category，但是如果想换其他的 category 就需要指定。

```java
Intent intent=new Intent("com.example.activitytest.ACTION_START");
intent.addCategory("com.example.activitytest.MY_CATEGORY");
startActivity(intent);
```

#### 2.1.3 隐式 Intent 的更多用法-跳转网页、拨打电话... {#_2-1-3-隐式intent-的更多用法-跳转网页、拨打电话}

  隐式 Intent 除了用于 Activity 跳转，还可以用于拨打电话、发送短信、访问网页、调用音乐播放器、调用视频播放器、发送邮件和打开地图等。

拨打电话：

```java
//隐式Intent拨打电话
Intent intent=new Intent(Intent.ACTION_DIAL);
intent.setData(Uri.parse("tel:10086"));
startActivity(intent);
```

发送短信：

```java
//隐式发送短信
Intent intent = new Intent(Intent.ACTION_VIEW);
intent.putExtra("这里填写短信收信人", "这里填写短信内容");
intent.setType("vnd.android-dir/mms-sms");
startActivity(intent);
```

访问网页：

```java
//隐式Intent访问网页
Intent intent=new Intent(Intent.ACTION_VIEW);
intent.setData(Uri.parse("http://www.baidu.com"));
startActivity(intent);
```

调用音乐播放器：

```java
//调用音乐播放器
Intent intent = new Intent(Intent.ACTION_VIEW);
Uri uri = Uri.parse("file://sdcard/demo.mp3");
intent.setDataAndType(uri, "audio/mp3");
startActivity(intent);
```

调用视频播放器：

```java
//调用视频播放器
Intent intent = new Intent(Intent.ACTION_VIEW);
Uri uri = Uri.parse("file://sdcard/demo.mp4");
intent.setDataAndType(uri, "video/mp4");
startActivity(intent);
```

发送邮件：

```java
//发送邮件
Intent intent = new Intent(Intent.ACTION_SENDTO);
intent.setData(Uri.parse("mailto:reader@example.com"));
intent.putExtra(Intent.EXTRA_SUBJECT, "这是标题");
intent.putExtra(Intent.EXTRA_TEXT, "这是内容");
startActivity(intent);
```

打开地图：

```java
//打开地图查看某经纬度的地点（如：天安门）
Intent intent = new Intent(Intent.ACTION_VIEW);
intent.setData(Uri.parse("geo:39.9073,116.3912"));
startActivity(intent);
```

### 2.2 向下一个活动传递数据 intent.putExtra

Intent 中提供了一系列 `putExtra()` 方法的重载，可以把想要传递的数据暂存在 Intent 中，启动了另一个活动后，只需要把这些数据再从 Intent 中取出就可以了。

比如在 FirstActivity 中：

```java
button1.setOnClickListener(new View.OnClickListener() {
    @Override
    public void onClick(View view) {
        String data="Hello SecondActivity";
        Intent intent= new Intent(FirstActivity.this,SecondActivity.class);
        intent.putExtra("extra data",data);
        startActivity(intent);
    }
});
```

使用显式 Intent 的方式来启动 SecondActivity，并通过 `putExtra()` 方法传递了一个字符串。注意这里 `putExtra()` 方法接收两个参数，第一个参数是键，用于后面从 Intent 中取值，第二个参数才是真正要传递的数据。

然后在 SecondActivity 中将传递的数据取出，并打印出来，代码如下所示：

```java
public class SecondActivity extends AppCompatActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.second_layout);
        Intent intent = getIntent();
        String data = intent.getStringExtra("extra data");
        Log.d("SecondActivity",data);
    }
```

注意：

- 如果传递的是整型数据，则使用 `getIntExtra()` 方法；如果传递的是布尔型数据，则使用 `getBooleanExtra()` 方法，以此类推。

### 2.3 返回数据给上一个活动 `ActivityResultLauncher` 实例 {#_2-3-返回数据给上一个活动-activityresultlauncher-实例}

这一部分的内容需要注意，书上给的例子是使用 `startActivityForResult()` 但是在 Android 11（API 级别 30）及以后的版本中，方法 `startActivityForResult(Intent, int)` **已经被弃用**。尽管它仍然可以使用，但为了确保兼容性和未来的应用程序发展，建议使用新的替代方案。现在，可以使用 `ActivityResultLauncher` API 来替代 `startActivityForResult()`。这个新的 API 提供了更灵活和现代的方式来处理活动结果。

1. 声明 ActivityResultLauncher：

在 FirstActivity 中，声明一个 `ActivityResultLauncher` 对象。你需要指定你想使用的合同（例如，`ActivityResultContracts.StartActivityForResult()`）。

```java
ActivityResultLauncher<Intent> myLauncher = registerForActivityResult(
    new ActivityResultContracts.StartActivityForResult(),
    result -> {
        if (result.getResultCode() == RESULT_OK) {
            // 处理结果Intent data = result.getData();
            // ...
        }
    }
);
```

1. 启动活动：

现在，不再使用 `startActivityForResult()`，而是在 `ActivityResultLauncher` 实例上调用 `launch()` 方法来启动活动。下面的例子中我通过 intent.putExtra 传入了参数。

```java
@Override
public void onClick(View view) {
    Intent intent = new Intent();
    intent.putExtra("data_return","Hello FirstActivity");
    setResult(RESULT_OK,intent);
    finish();
}
```

1. 处理结果：

现在我要在 FirstActivity 提取我们传来的参数，只需要修改声明 ActivityResultLauncher 时候的代码：

```java
private final ActivityResultLauncher<Intent> myLauncher = registerForActivityResult(
        new ActivityResultContracts.StartActivityForResult(),
        result -> {
            if (result.getResultCode() == RESULT_OK) {
                Intent data = result.getData();//拿取传过来的数据
                if (data != null) {
                    String returnedData = data.getStringExtra("data_return");
                    if (returnedData != null) {
                        // 弹出提示框
                        AlertDialog.Builder builder = new AlertDialog.Builder(this);
                        builder.setMessage(returnedData)
                                .setTitle("Returned Data")
                                .setPositiveButton("OK", null);
                        AlertDialog dialog = builder.create();
                        dialog.show();
                    }
                }
            }
        }
);
```

通过 String returnedData = data.getStringExtra("data_return")；拿到我们的数据再进行处理。

### 补充：如果通过按下 Back 键返回呢 {#补充-如果通过按下back键返回呢}

如果用户在 SecondActivity 中并不是通过点击按钮，而是通过按下 Back 键回到 FirstActivity，我们可以通过在 SecondActivity 中重写 `onBackPressed()` 方法来处理返回的数据。

```java
@Override
public void onBackPressed() {
    Intent intent = new Intent();
    intent.putExtra("data_return","Hello FirstActivity");
    setResult(RESULT_OK,intent);
    finish();
}
```

在用户点击 Back 键的时候就会调用这个函数，那么我们的 intent.putExtra 存进去的数据仍然可以传回去。

2.1 **活动的生命周期**

## 3. 活动的生命周期 {#_3-活动的生命周期🎯}

### 3.1 返回栈

1. Android 中的活动是可以层叠的。每启动一个新的活动，就会覆盖在原活动之上，然后点击 Back 键会销毁最上面的活动，下面的一个活动就会重新显示出来。
2. **Android 是使用任务（Task）来管理活动的**，一个任务就是一组存放在栈里的活动的集合，这个栈也被称作返回栈（Back Stack）。
3. **系统总是会显示处于栈顶的活动给用户。**

以默认启动模式为例，假设依次打开 A、B、C 三个活动，栈顶在右侧。按一次返回键会结束 C，再按一次会结束 B。

```text
打开 A    [A]
打开 B    [A, B]
打开 C    [A, B, C]
返回      [A, B]
返回      [A]
```

### 3.2 活动状态

每个活动在其生命周期中最多可能会有 4 种状态。

1. 运行状态

当一个活动位于返回栈的栈顶时，这时活动就处于运行状态。系统最不愿意回收的就是处于运行状态的活动，因为这会带来非常差的用户体验。

1. 暂停状态

当一个活动不再处于栈顶位置，但仍然可见时，这时活动就进入了暂停状态。处于暂停状态的活动仍然是完全存活着的，系统也不愿意去回收这种活动（因为它还是可见的，回收可见的东西都会在用户体验方面有不好的影响），只有在内存极低的情况下，系统才会去考虑回收这种活动。

1. 停止状态

当一个活动不再处于栈顶位置，并且完全不可见的时候，就进入了停止状态。系统仍然会为这种活动保存相应的状态和成员变量，但是这并不是完全可靠的，当其他地方需要内存时，处于停止状态的活动有可能会被系统回收。

1. 销毁状态

当一个活动从返回栈中移除后就变成了销毁状态。系统会最倾向于回收处于这种状态的活动，从而保证手机的内存充足。

### 3.3 活动的生存期

Activity 类中定义了 7 个回调方法，覆盖了活动生命周期的每一个环节，下面就来一一介绍这 7 个方法。

1. `onCreate()`：它会在活动第一次被创建的时候调用。你应该在这个方法中完成活动的初始化操作，比如说加载布局、绑定事件等。
2. `onStart()`：在活动由不可见变为可见的时候调用。
3. `onResume()`：在活动准备好和用户进行交互的时候调用。此时的活动一定位于返回栈的栈顶，并且处于运行状态。
4. `onPause()`：在系统准备去启动或者恢复另一个活动的时候调用。我们通常会在这个方法中将一些消耗 CPU 的资源释放掉，以及保存一些关键数据，但这个方法的执行速度一定要快，不然会影响到新的栈顶活动的使用。
5. `onStop()`：在活动完全不可见的时候调用。它和 `onPause()` 方法的主要区别在于，如果启动的新活动是一个对话框式的活动，那么 `onPause()` 方法会得到执行，而 `onStop()` 方法并不会执行。
6. `onDestroy()`：在活动被销毁之前调用，之后活动的状态将变为销毁状态。
7. `onRestart()`：在活动由停止状态变为运行状态之前调用，也就是活动被重新启动了。

以上 7 个方法中除了 `onRestart()` 方法，其他都是两两相对的，从而又可以将活动分为 3 种生存期。

1. 完整生存期：活动在 `onCreate()` 方法和 `onDestroy()` 方法之间所经历的，就是完整生存期。一般情况下，一个活动会在 `onCreate()` 方法中完成各种初始化操作，而在 `onDestroy()` 方法中完成释放内存的操作。
2. 可见生存期：活动在 `onStart()` 方法和 `onStop()` 方法之间所经历的，就是可见生存期。在可见生存期内，活动对于用户总是可见的，即便有可能无法和用户进行交互。我们可以通过这两个方法，合理地管理那些对用户可见的资源。比如在 `onStart()` 方法中对资源进行加载，而在 `onStop()` 方法中对资源进行释放，从而保证处于停止状态的活动不会占用过多内存。
3. 前台生存期：活动在 `onResume()` 方法和 `onPause()` 方法之间所经历的就是前台生存期。在前台生存期内，活动总是处于运行状态的，此时的活动是可以和用户进行交互的，我们平时看到和接触最多的也就是这个状态下的活动。

### 3.4 活动回收后

想象以下场景：应用中有一个活动 A，用户在活动 A 的基础上启动了活动 B，活动 A 就进入了停止状态，这个时候由于系统内存不足，将活动 A 回收掉了，然后用户按下 Back 键返回活动 A，会出现什么情况呢？

**其实还是会正常显示活动 A 的，只不过这时并不会执行 `onRestart()` 方法，而是会执行活动 A 的 `onCreate()` 方法，因为活动 A 在这种情况下会被重新创建一次。这样看上去好像一切正常，可是别忽略了一个重要问题，活动 A 中是可能存在临时数据和状态的。**打个比方，MainActivity 中有一个文本输入框，现在你输入了一段文字，然后启动 NormalActivity，这时 MainActivity 由于系统内存不足被回收掉，过了一会你又点击了 Back 键回到 MainActivity，你会发现刚刚输入的文字全部都没了，因为 MainActivity 被重新创建了。因此，我们引入了可以在活动回收后保存数据的方法**onSaveInstanceState() 回调方法，这个方法可以保证在活动被回收之前一定会被调用，因此我们可以通过这个方法来解决活动被回收时临时数据得不到保存的问题。**

1. 重写 `onSaveInstanceState()` 方法

```java
@Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        String tempData = "Something you just typed";
        outState.putString("data_key",tempData);
    }
```

1. 在 `onCreate()` 方法中加入判断

```java
@Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Log.d(TAG,"onCreate");
        setContentView(R.layout.activity_main);
        if (savedInstanceState!=null) {
            String tempData = savedInstanceState.getString("data_key");
            Log.d(TAG,tempData);
        }
```

不过这里注意一点：

`onSaveInstanceState()` 方法，它不是生命周期方法，它不同于生命周期方法，它并不会一定会被触发，它只有具备以下条件的时候才会触发：

1. 当按下 HOME 键的时
2. 长按 HOME 键，选择运行程序的时
3. 按下电源（关闭屏幕显示）时
4. 从 Activity 中启动其他 Activity 时
5. 屏幕方向切换时（例如从竖屏切换到横屏时）

如果想实现以上效果请使用**屏幕方向切换（例如从竖屏切换到横屏时）**

Intent 还可以结合 Bundle 一起用于传递数据，首先可以把需要传递的数据都保存在 Bundle 对象中，然后再将 Bundle 对象存放在 Intent 里。到了目标活动之后先从 Intent 中取出 Bundle，再从 Bundle 中一一取出数据。

## 4. 活动的启动模式 {#_4-活动的启动模式🎯}

> 活动的启动模式一共有4种，分别是standard、singleTop、singleTask和singleInstance，可以在AndroidManifest.xml中通过给`<activity>`标签指定android:launchMode属性来选择启动模式。

### 4.1 四种启动模式

1. Standard（标准模式）：
   1. 在这种模式下，每次启动活动时都会创建一个新的活动实例。
   2. 如果您多次启动同一活动，将会创建多个不同的实例，它们位于活动堆栈中的顶部。
   3. 这是默认的启动模式。
2. SingleTop（单顶模式）：
   1. 在这种模式下，如果新活动的实例已经位于栈的顶部，系统将重用该实例而不创建新的。
   2. 如果新活动不在栈的顶部，系统将创建新的实例并将其推入栈的顶部。
   3. 这允许在同一活动的不同任务之间共享实例，但在任务内仍然可以创建多个实例。
3. SingleTask（单任务模式）：
   1. 在这种模式下，对于同一个活动系统只允许一个活动实例存在于任务中。
   2. 如果新活动已经存在于任务中，系统将通过调用 `onNewIntent()` 方法来重新激活它，而不会创建新实例。
   3. 这通常用于定义应用的入口点，例如主界面。
4. SingleInstance（单实例模式）：
   1. 这是最特殊的启动模式，每个活动实例都会独立存在于自己的任务中。
   2. 即使是相同活动的不同实例也不会共享任务。
   3. 这通常用于具有独立性的组件，如电话应用中的来电界面。

每一个活动都可以单独设置启动模式，但是当有不同的启动模式的时候，会创建不同的返回栈，也可以叫做任务栈（Task Stack），此时活动退出时候的顺序和活动启动的顺序可能不一样。

- 当用户从一个活动退出时，优先返回到该活动所属返回栈的栈顶活动。
- 当该活动所属返回栈已经没有活动了时，会返回到还存在活动的返回栈，读取里面的活动

### 4.2 "任务"（Task）

在 Android 中，"任务"（Task）是一种管理应用活动（Activity）的方式。一个任务通常包含一个或多个活动，并用于组织和管理这些活动的生命周期。

1. 任务栈（Task Stack）：每个任务都有一个与之关联的活动栈，它是活动实例的有序堆栈。当您启动一个新的活动时，它将被推入栈的顶部。用户可以通过返回键按照栈的顺序导航回先前的活动。
2. 任务的启动：任务可以从应用的入口点（通常是主活动）开始，并随着用户与应用的互动而增长。您可以使用不同的启动模式来定义新活动如何与任务中的现有活动实例进行交互。
3. 任务之间的分离：不同任务的活动通常是相互分离的，它们不共享相同的任务栈。这意味着每个任务都有自己独立的活动堆栈。这在某些情况下很有用，例如使用 `singleInstance` 启动模式的活动。
4. 任务的生命周期：任务具有自己的生命周期，当任务中的最后一个活动关闭时，整个任务将被销毁。这可以在某些情况下用于应用的清理和管理。

## 5. 活动的最佳实践技巧 {#_5-活动的最佳实践技巧🎯}

### 5.1 知晓当前是在哪一个活动

1. 新建一个 BaseActivity 类，创建时选择一个普通的 Java 类，不需要在 `AndroidManifest.xml` 中注册。
2. 让 BaseActivity 继承自 AppCompatActivity，并重写 `onCreate()` 方法

```java
public class BaseActivity extends AppCompatActivity {
    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Log.d("BaseActivity",getClass().getSimpleName());
    }
```

1. 让 BaseActivity 成为 ActivityTest 项目中所有活动的父类

现在每当我们进入到一个活动的界面，该活动的类名就会被打印出来，这样我们就可以时时刻刻知晓当前界面对应的是哪一个活动了。

### 5.2 随时随地退出程序

用一个专门的集合类对所有的活动进行管理就可以随时随地都能退出程序，而不需要一个一个注销和退出。

1. 新建一个 ActivityCollector 类作为活动管理器

```java
public class ActivityCollector {
    public static List<Activity> activities = new ArrayList<>();
    public static void addActivity(Activity activity){
        activities.add(activity);
    }
    public static void removeActivity(Activity activity){
        activities.remove(activity);
    }
    public static void finishAll(){
        for (Activity activity : activities) {
            if (!activity.isFinishing()){
                activity.finish();
            }
            activities.clear();
        }
    }
}
```

在活动管理器中，我们通过一个 List 来暂存活动，然后提供了一个 `addActivity()` 方法用于向 List 中添加一个活动，提供了一个 `removeActivity()` 方法用于从 List 中移除活动，最后提供了一个 `finishAll()` 方法用于将 List 中存储的活动全部销毁掉。

1. 修改 BaseActivity 中的代码

```java
public class BaseActivity extends AppCompatActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Log.d("BaseActivity",getClass().getSimpleName());
        ActivityCollector.addActivity(this);
    }
    @Override
    protected void onDestroy() {
        super.onDestroy();
        ActivityCollector.removeActivity(this);
    }
}
```

在 BaseActivity 的 `onCreate()` 方法中调用了 ActivityCollector 的 `addActivity()` 方法，表明将当前正在创建的活动添加到活动管理器里。

然后在 BaseActivity 中重写 `onDestroy()` 方法，并调用了 ActivityCollector 的 `removeActivity()` 方法，表明将一个马上要销毁的活动从活动管理器里移除。

从此以后，不管你想在什么地方退出程序，只需要调用 `ActivityCollector.finishAll()` 方法就可以了。例如在 ThirdActivity 界面想通过点击按钮直接退出程序：

```java
 Button button3 = (Button) findViewById(R.id.button_3);
        button3.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View view) {
                ActivityCollector.finishAll();
            }
        });
```

当然你还可以在销毁所有活动的代码后面再加上杀掉当前进程的代码，以保证程序完全退出，杀掉进程的代码如下所示：

```java
android.os.Process.killProcess(android.os.Process.myPid())
```

其中，`killProcess()` 方法用于杀掉一个进程，它接收一个进程 id 参数，我们可以通过 `myPid()` 方法来获得当前程序的进程 id。需要注意的是，`killProcess()` 方法只能用于杀掉当前程序的进程，我们不能使用这个方法去杀掉其他程序。

### 5.3 启动活动的最佳写法

当我们启动一个活动需要两个特别重要的参数时，可以使用以下办法

假设 SecondActivity 中需要用到两个非常重要的字符串参数，在启动 SecondActivity 的时候必须要传递过来，

```java
public class SecondActivity extends BaseActivity {
    public static void actionStart(Context context, String data1, String data2){
        Intent intent = new Intent (context,SecondActivity.class);
        intent.putExtra("param1",data1);
        intent.putExtra("param2",data2);
        context.startActivity(intent);
    }
    ......
}
```

在 SecondActivity 中添加了一个 `actionStart()` 方法，在这个方法中完成了 Intent 的构建，另外所有 SecondActivity 中需要的数据都是通过 `actionStart()` 方法的参数传递过来的，然后把它们存储到 Intent 中，最后调用 `startActivity()` 方法启动 SecondActivity。

这样写的好处就是 SecondActivity 所需要的数据在方法参数中全部体现出来了，这样即使不用阅读 SecondActivity 中的代码，不去询问负责编写 SecondActivity 的同事，你也可以非常清晰地知道启动 SecondActivity 需要传递哪些数据。

另外，这样写还简化了启动活动的代码，现在只需要一行代码就可以启动 SecondActivity，如下所示：

在 FirstActivity 中：

```java
protected void onCreate(Bundle savedInstanceState) {
    super.onCreate(savedInstanceState);
    Log.d("FirstActivity","Task id is "+getTaskId());
    setContentView(R.layout.first_layout);
    Button button1=(Button) findViewById(R.id.button_1);
    button1.setOnClickListener(new View.OnClickListener() {
        @Override
        public void onClick(View view) {
            //Intent intent = new Intent(FirstActivity.this,SecondActivity.class);
            //startActivity(intent);
            SecondActivity.actionStart(FirstActivity.this,"data1","data2");
        }
    });
}
```
