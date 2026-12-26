---
title: 广播机制
description: 练习注册接收器、发送消息与处理系统事件。
date: 2025-12-14T14:43:16+08:00
book: /android-app/basics/第一行代码Android笔记
chapter: 4
---

# 广播机制 {#第四章-广播}

广播这部分主要是用于组件之间的通信，虽然我们已经有 Intent 来做这个事情了，但是 Intent 是一种点对点通信方式，而广播可以一对多的通信。

并且由于广播是一种松散耦合的方式，发送者不需要知道接收者的具体信息，只需要发送广播事件，然后感兴趣的组件可以注册并响应这些事件。这降低了组件之间的依赖性，使得系统更具灵活性和可扩展性。

而且二者在使用范围上也不一样。

- Intent：通常用于应用内部组件之间的通信，虽然也可以用于系统级别的通信（应用程序之间进行的通信），但这样做需要明确知道目标组件的包名和类名，不够通用。
- 广播：Android 系统广泛使用广播来实现系统级通知和事件传递。例如，当设备处于飞行模式时，系统会发送一个广播事件，所有注册了相应权限的应用都能接收到通知。

![广播接收、注册与发送方式](../第一行代码Android笔记.assets/image-20240925163752793.png)

## 1. 广播机制简介

**Android 中的广播特性：**

1. 注册和接收自己感兴趣的广播

Android 中的每个应用程序都可以对自己感兴趣的广播进行注册，这样该程序就只会接收到自己所关心的广播内容，这些广播可能是来自于系统的，也可能是来自于其他应用程序的。

1. 完整 API

Android 提供了一套完整的 API，允许应用程序自由地发送和接收广播。

1. 发送/接收广播的方法

发送广播的方法，就是借助之前稍微提到过学过的 Intent。而接收广播的方法则需要引入一个新的概念——广播接收器（Broadcast Receiver）。

Android 中常见的两种广播投递方式是**标准广播**和**有序广播**。

- 标准广播（Normal broadcasts）是一种完全异步执行的广播，在广播发出之后，所有的广播接收器几乎都会在同一时刻接收到这条广播消息，因此它们之间没有任何先后顺序可言。这种广播的效率会比较高，但同时也意味着它是无法被截断的。
- 标准广播（Normal broadcasts）是一种完全异步执行的广播，在广播发出之后，所有的广播接收器几乎都会在同一时刻接收到这条广播消息，因此它们之间没有任何先后顺序可言。这种广播的效率会比较高，但同时也意味着它是无法被截断的。

## 2. 动态注册监听网络变化

> 广播接收器可以自由地对自己感兴趣的广播进行注册，这样当有相应的广播发出时，广播接收器就能够收到该广播，并在内部处理相应的逻辑。
>
> 注册广播的方式一般有两种，在代码中注册和在AndroidManifest.xml中注册，其中前者也被称为动态注册，后者也被称为静态注册。

1. 新建一个类，让它继承自 BroadcastReceiver，并重写父类的 `onReceive()` 方法。修改 MainActivity 中的代码

```java
public class MainActivity extends AppCompatActivity {
    private IntentFilter intentFilter;
    private NetWorkChangeReceiver netWorkChangeReceiver;
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);
        intentFilter = new IntentFilter();
        intentFilter.addAction("android.net.conn.CONNECTIVITY_CHANGE");
        netWorkChangeReceiver = new NetWorkChangeReceiver();
        registerReceiver(netWorkChangeReceiver,intentFilter);
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        unregisterReceiver(netWorkChangeReceiver);
    }

    class NetWorkChangeReceiver extends BroadcastReceiver {
        @Override
        public void onReceive(Context context, Intent intent) {
            Toast.makeText(context,"network changes",Toast.LENGTH_SHORT).show();
        }
    }
}
```

- 在 MainActivity 中定义了一个内部类 NetworkChangeReceiver。这个类是继承自 BroadcastReceiver 的，并重写了父类的 `onReceive()` 方法。这样每当网络状态发生变化时，`onReceive()` 方法就会得到执行，这里只是简单地使用 Toast 提示了一段文本信息。
- `onCreate()` 方法，首先创建了一个 IntentFilter 的实例，并给它添加了一个值为 `android.net``.conn.CONNECTIVITY_CHANGE` 的 action。为什么要添加这个值呢？因为当网络状态发生变化时，系统发出的正是一条值为 `android.net``.conn.CONNECTIVITY_CHANGE` 的广播，也就是说我们的广播接收器想要监听什么广播，就在这里添加相应的 action。
- 创建了一个 NetworkChangeReceiver 的实例，然后调用 `registerReceiver()` 方法进行注册，将 NetworkChangeReceiver 的实例和 IntentFilter 的实例都传了进去。这样 NetworkChangeReceiver 就会收到所有值为 android.net.conn.CONNECTIVITY_CHANGE 的广播，也就实现了监听网络变化的功能。
- 动态注册的广播接收器一定都要取消注册才行。这里我们是在 `onDestroy()` 方法中通过调用 `unregisterReceiver()` 方法来实现的。

然后按下 Home 键回到主界面（注意不能按 Back 键，否则 `onDestroy()` 方法会执行），接着打开 Settings 程序→Data usage 进入到数据使用详情界面，然后尝试着开关 Cellular data 按钮来启动和禁用网络，你就会看到有 Toast 提醒你网络发生了变化。

1. 进一步修改，让网络变化时提醒用户当前是有网络还是没有网络

```java
class NetWorkChangeReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        ConnectivityManager connectivityManager = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
        //下面一行会爆红，点击红色小灯泡第一行就行。意思是在AndroidManifest.xml文件中添加：
        //<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
        NetworkInfo networkInfo = connectivityManager.getActiveNetworkInfo();
        if (networkInfo != null && networkInfo.isAvailable()){
            Toast.makeText(context,"network is available",Toast.LENGTH_SHORT).show();
        }else {
            Toast.makeText(context,"network is unavailable",Toast.LENGTH_SHORT).show();
        }
    }
}
```

- 在 `onReceive()` 方法中，首先通过 `getSystemService()` 方法得到了 ConnectivityManager 的实例，这是一个系统服务类，专门用于管理网络连接的。然后调用它的 `getActiveNetworkInfo()` 方法可以得到 NetworkInfo 的实例，接着调用 NetworkInfo 的 `isAvailable()` 方法，就可以判断出当前是否有网络了，最后我们还是通过 Toast 的方式对用户进行提示。
- 另外，这里有非常重要的一点需要说明，Android 系统为了保护用户设备的安全和隐私，做了严格的规定：如果程序需要进行一些对用户来说比较敏感的操作，就必须在配置文件中声明权限才可以，否则程序将会直接崩溃。比如这里访问系统的网络状态就是需要声明权限的。打开 `AndroidManifest.xml` 文件，在里面加入如下权限就可以访问系统网络状态了：（就是上面代码中爆红的位置的说明）

## 3. 静态注册实现开机启动

动态注册的广播接收器可以自由地控制注册与注销，在灵活性方面有很大的优势，但是它也存在着一个缺点，即必须要在程序启动之后才能接收到广播，因为注册的逻辑是写在 `onCreate()` 方法中的。如果想让程序在未启动的情况下就能接收到广播就需要使用静态注册的方式了。

1. 在项目的应用包下选择 **New → Other → Broadcast Receiver**，打开广播接收器创建窗口。

这里将广播接收器命名为 BootCompleteReceiver, Exported 属性表示是否允许这个广播接收器接收本程序以外的广播，Enabled 属性表示是否启用这个广播接收器。勾选这两个属性，点击 Finish 完成创建。

1. 修改 BootCompleteReceiver 中的代码

```java
public class BootCompleteReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        // TODO: This method is called when the BroadcastReceiver is receiving
        // an Intent broadcast.
        //throw new UnsupportedOperationException("Not yet implemented");
        Toast.makeText(context,"Boot Complete",Toast.LENGTH_LONG).show();
    }
}
```

1. 静态的广播接收器一定要在 `AndroidManifest.xml` 文件中注册才可以使用，不过由于我们是使用 Android Studio 的快捷方式创建的广播接收器，因此注册这一步已经被自动完成了。但是我们还是需要对 `AndroidManifest.xml` 文件稍作修改。

```xml
<receiverandroid:name=".BootCompleteReceiver"android:enabled="true"android:exported="true">
   <intent-filter>
      <action android:name="android.intent.action.BOOT_COMPLETED"/>
   </intent-filter>
</receiver>
```

现在重新运行程序后，程序就已经可以接收开机广播了。将模拟器关闭并重新启动，在启动完成之后就会收到开机广播（启动程序，再将模拟器关闭，是（手机）长按关机键，唤出关机按钮，关机。

然后再重新启动，启动之后，马上按 Home 键，就是得赶上没有完全开机之前，进入到桌面。然后就是等待完全开机，就会跳出 Toast：“Boot Complete”)

**需要注意的是，不要在 `onReceive()` 方法中添加过多的逻辑或者进行任何的耗时操作，因为在广播接收器中是不允许开启线程的，当 `onReceive()` 方法运行了较长时间而没有结束时，程序就会报错。因此广播接收器更多的是扮演一种打开程序其他组件的角色，比如创建一条状态栏通知，或者启动一个服务等**

## 4. 发送自定义广播

我们前面都是接收广播，现在开始发送广播。发送广播是通过 Intent 实现的。广播主要分为两种类型：标准广播和有序广播。

### 4.1 发送标准广播

1. 在发送广播之前，还是需要先定义一个广播接收器来准备接收此广播才行，不然发出去也是白发。因此新建一个 MyBroadcastReceiver，代码如下所示：

```java
public class MyBroadcastReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        // TODO: This method is called when the BroadcastReceiver is receiving
        // an Intent broadcast.
        //throw new UnsupportedOperationException("Not yet implemented");
        Toast.makeText(context,"received in MyBroadcastReceiver",Toast.LENGTH_SHORT).show();
    }
}
```

1. 然后在 `AndroidManifest.xml` 中对这个广播接收器进行修改，指定它收的是哪种广播：

```xml
<receiverandroid:name=".MyBroadcastReceiver"android:enabled="true"android:exported="true">
    <intent-filter>
        <action android:name="com.example.broadcasttest.MY_BROADCAST"/>
    </intent-filter>
</receiver>
```

1. 发送一条这样的广播，在布局文件中定义一个按钮，用于作为发送广播的触发点

```java
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);
        Button button = (Button) findViewById(R.id.button);
        button.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View view) {
                Intent intent = new Intent("com.example.broadcasttest.MY_BROADCAST");
                //书中缺少：intent.setComponent("广播接收器的包的路径名","广播接收器的类路径名")
                intent.setComponent(new ComponentName("com.example.broadcasttest","com.example.broadcasttest.MyBroadcastReceiver"));
                sendBroadcast(intent);
            }
        });
        intentFilter = new IntentFilter();
        intentFilter.addAction("android.net.conn.CONNECTIVITY_CHANGE");
        netWorkChangeReceiver = new NetWorkChangeReceiver();
        registerReceiver(netWorkChangeReceiver,intentFilter);
    }
```

另外，由于广播是使用 Intent 进行传递的，因此还可以在 Intent 中携带一些数据传递给广播接收器。

### 4.2 发送有序广播

提示：广播是一种可以跨进程的通信方式，这一点从前面接收系统广播的时候就可以看出来了。因此在我们应用程序内发出的广播，其他的应用程序应该也是可以收到的。

我们再新建一个 BroadcastTest2 项目，新建 AnotherBroadcastReceiver 发现同样可以接受到上一节我们按下按钮获得的广播。

1. 将 `sendBroadcast()` 方法改成 send-OrderedBroadcast() 方法。`sendOrderedBroadcast()` 方法接收两个参数，第一个参数仍然是 Intent，第二个参数是一个与权限相关的字符串，这里传入 null 就行了。

```java
 //sendBroadcast(intent);
sendOrderedBroadcast(intent,null);
```

1. 在注册的时候进行设定广播接收器的接受顺序（优先级），修改 `AndroidManifest.xml` 中的代码

```xml
<receiver android:name=".MyBroadcastReceiver"android:enabled="true"android:exported="true">
      <!-- 通过android:priority属性给广播接收器设置了优先级，优先级比较高的广播接收器就可以先收到广播。 -->
      <intent-filter android:priority="100">
          <action android:name="com.example.broadcasttest.MY_BROADCAST"/>
      </intent-filter>
 </receiver>
```

1. 拦截广播

`abortBroadcast()` 方法已经在 Android 7.0（API 级别 24）中被弃用，并且在 Android 9.0（API 级别 28）中被移除。

因此，在较新版本的 Android 上，`abortBroadcast()` 方法将不再起作用，无法用于拦截广播。现在可以采用其他方式，我目前还没找到合适的方式。

请注意，广播拦截应该谨慎使用，因为滥用广播拦截功能可能会导致应用程序行为不一致，降低应用程序的稳定性。

## 5. 发送本地广播

前面我们发送和接收的广播全部属于系统全局广播，即发出的广播可以被其他任何应用程序接收到，并且我们也可以接收来自于其他任何应用程序的广播。

这样就很容易引起安全性的问题，比如说我们发送的一些携带关键性数据的广播有可能被其他的应用程序截获，或者其他的程序不停地向我们的广播接收器里发送各种垃圾广播。

**为了能够简单地解决广播的安全性问题，Android 引入了一套本地广播机制，使用这个机制发出的广播只能够在应用程序的内部进行传递，并且广播接收器也只能接收来自本应用程序发出的广播，这样所有的安全性问题就都不存在了。**

本地广播的用法并不复杂，主要就是使用了一个 LocalBroadcastManager 来对广播进行管理，并提供了发送广播和注册广播接收器的方法。

注意：本地广播是无法通过静态注册的方式来接收的。其实这也完全可以理解，因为静态注册主要就是为了让程序在未启动的情况下也能收到广播，而发送本地广播时，我们的程序肯定是已经启动了，因此也完全不需要使用静态注册的功能。

盘点一下使用本地广播的几点优势：

❑ 可以明确地知道正在发送的广播不会离开我们的程序，因此不必担心机密数据泄漏。

❑ 其他的程序无法将广播发送到我们程序的内部，因此不需要担心会有安全漏洞的隐患。

❑ 发送本地广播比发送系统全局广播将会更加高效。

1. 修改 MainActivity 中的代码

```java
public class MainActivity extends AppCompatActivity {
    private IntentFilter intentFilter;
    private LocalReceiver localReceiver;
    private LocalBroadcastManager localBroadcastManager;
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);
        localBroadcastManager = LocalBroadcastManager.getInstance(this);//获取实例
        Button button = (Button) findViewById(R.id.button);
        button.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View view) {
                Intent intent = new Intent("com.example.broadcasttest.LOCAL_BROADCAST");
                localBroadcastManager.sendBroadcast(intent);//发送本地广播
            }
        });
        intentFilter = new IntentFilter();
        intentFilter.addAction("com.example.broadcasttest.LOCAL_BROADCAST");
        localReceiver = new LocalReceiver();
        localBroadcastManager.registerReceiver(localReceiver,intentFilter);//注册本地广播监听器
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        localBroadcastManager.unregisterReceiver(localReceiver);
    }
    class LocalReceiver extends BroadcastReceiver {
        @Override
        public void onReceive(Context context, Intent intent) {
            Toast.makeText(context,"received local broadcast",Toast.LENGTH_SHORT).show();
        }
    }
}
```

实这基本上就和前面所学的动态注册广播接收器以及发送广播的代码是一样的。只不过现在首先是通过 LocalBroadcastManager 的 `getInstance()` 方法得到了它的一个实例，然后在注册广播接收器的时候调用的是 LocalBroadcastManager 的 `registerReceiver()` 方法，在发送广播的时候调用的是 LocalBroadcastManager 的 `sendBroadcast()` 方法，仅此而已。

## 6. 强制下线功能实践

1. 我们通过一个按钮去发出强制下线的广播，在按钮的点击事件里面发送了一条广播，广播的值为 com.example.broadcastbestpractice.FORCE_OFFLINE，这条广播就是用于通知程序强制用户下线的。

也就是说强制用户下线的逻辑并不是写在 MainActivity 里的，**而是应该写在接收这条广播的广播接收器里面**，这样强制下线的功能就不会依附于任何的界面，不管是在程序的任何地方，只需要发出这样一条广播，就可以完成强制下线的操作了。

1. 那么广播接收器应该在哪里创建呢？

由于广播接收器里面需要弹出一个对话框来阻塞用户的正常操作，但如果创建的是一个静态注册的广播接收器，是没有办法在 `onReceive()` 方法里弹出对话框这样的 UI 控件的，而我们显然也不可能在每个活动中都去注册一个动态的广播接收器。

因此我们需要有一个 BaseActivity，然后让所有的活动都去继承 BaseActivity，这样我们只需要在 BaseActivity 中动态注册一个广播接收器就可以了。

1. 取消非栈顶活动的广播接收器

我们需要保证只有处于栈顶的活动才能接收到这条强制下线广播，非栈顶的活动不应该也没有必要去接收这条广播，因此我们要在 `onResume()` 和 `onPause()` 方法里使得当一个活动失去栈顶位置时就会自动取消广播接收器的注册。
