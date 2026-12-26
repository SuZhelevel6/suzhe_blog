---
title: 后台服务与线程
description: 从线程切换和服务生命周期理解后台工作的执行方式。
date: 2025-12-14T14:43:16+08:00
book: /android-app/basics/第一行代码Android笔记
chapter: 8
---

# 后台服务与线程 {#第九章-服务}

> 服务（Service）是Android中实现程序后台运行的解决方案，它非常适合去执行那些**不需要和用户交互**而且还要求**长期运行**的任务。服务的运行不依赖于任何用户界面，即使程序被切换到后台，或者用户打开了另外一个应用程序，服务仍然能够保持正常运行。

需要注意的是，服务并不是运行在一个独立的进程当中的，而是依赖于创建服务时所在的应用程序进程。当某个应用程序进程被杀掉时，所有依赖于该进程的服务也会停止运行。

**服务可以与应用的生命周期良好集成，可以在应用进入后台或被销毁后继续运行。子进程通常会随着应用的关闭而终止，不适合长期后台运行。所以不能用子进程代替服务**

另外，也不要被服务的后台概念所迷惑，实际上服务并不会自动开启线程，所有的代码都是默认运行在主线程当中的。也就是说，我们需要在服务的内部手动创建子线程，并在这里执行具体的任务，否则就有可能出现主线程被阻塞住的情况。

![Service 的生命周期和后台任务](../第一行代码Android笔记.assets/image-20240925163905495.png)

## 1. 多线程编程

当我们需要执行一些耗时操作，比如说发起一条网络请求时，考虑到网速等其他原因，服务器未必会立刻响应我们的请求，如果不将这类操作放在子线程里去运行，就会导致主线程被阻塞住，从而影响用户对软件的正常使用。

Android 多线程编程其实并不比 Java 多线程编程特殊，基本都是使用相同的语法。

### 1.1 在子线程中更新 UI {#_1-1-在子线程中更新ui}

和许多其他的 GUI 库一样，Android 的 UI 也是线程不安全的。也就是说，如果想要更新应用程序里的 UI 元素，则必须在主线程中进行，否则就会出现异常。**Android 是不允许在子线程中进行 UI 操作的**。但是有些时候，我们必须在子线程里去执行一些耗时任务，然后根据任务的执行结果来更新相应的 UI 控件，对于这种情况，Android 提供了一套**异步消息处理机制，完美地解决了在子线程中进行 UI 操作的问题**。

MainActivity 中的代码

```java
public class MainActivity extends AppCompatActivity implements View.OnClickListener {
    public static final int UPDATE_TEXT =1;
    private TextView text;
    private Handler handler = new Handler() {
        public void handleMessage(Message msg) {
            switch (msg.what) {
                case UPDATE_TEXT:
                    //这里可以进行UI操作
                    text.setText("Nice to meet you!");
                    break;
                default:
                    break;
            }
        }
    };
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);
        text = (TextView) findViewById(R.id.text);
        Button changeText = (Button) findViewById(R.id.change_text);
        changeText.setOnClickListener(this);
    }

    @Override
    public void onClick(View view) {
        switch (view.getId()) {
            case R.id.change_text:
                new Thread(new Runnable() {
                    @Override
                    public void run() {
                        Message message = new Message();
                        message.what = UPDATE_TEXT;
                        handler.sendMessage(message);//将Message对象发送出去
                    }
                }).start();
                break;
            default:
                break;
        }
    }
}
```

- 我们先是定义了一个整型常量 UPDATE_TEXT，用于表示更新 TextView 这个动作。然后新增一个 Handler 对象，并重写父类的 `handleMessage()` 方法，在这里对具体的 Message 进行处理。如果发现 Message 的 what 字段的值等于 UPDATE_TEXT，就将 TextView 显示的内容改成 Nice to meet you。
- 下面再来看一下 Change Text 按钮的点击事件中的代码。可以看到，这次我们并没有在子线程里直接进行 UI 操作，而是创建了一个 Message（android.os.Message）对象，并将它的 what 字段的值指定为 UPDATE_TEXT，然后调用 Handler 的 `sendMessage()` 方法将这条 Message 发送出去。
- Handler 就会收到这条 Message，并在 `handleMessage()` 方法中对它进行处理。注意此时 `handleMessage()` 方法中的代码就是在主线程当中运行的了，所以我们可以放心地在这里进行 UI 操作。接下来对 Message 携带的 what 字段的值进行判断，如果等于 UPDATE_TEXT，就将 TextView 显示的内容改成 Nice to meet you。

### 1.2 异步消息处理机制

Android 中的异步消息处理主要由 4 个部分组成：Message、Handler、MessageQueue 和 Looper。其中 Message 和 Handler 在上一小节中我们已经接触过了，而 MessageQueue 和 Looper 对于你来说还是全新的概念，下面我就对这 4 个部分进行一下简要的介绍。

1. Message

Message 是在线程之间传递的消息，它可以在内部携带少量的信息，用于在不同线程之间交换数据。上一小节中我们使用到了 Message 的 what 字段，除此之外还可以使用 arg1 和 arg2 字段来携带一些整型数据，使用 obj 字段携带一个 Object 对象。

1. Handler

Handler 顾名思义也就是处理者的意思，它主要是用于发送和处理消息的。发送消息一般是使用 Handler 的 `sendMessage()` 方法，而发出的消息经过一系列地辗转处理后，最终会传递到 Handler 的 `handleMessage()` 方法中。

1. MessageQueue

MessageQueue 是消息队列的意思，它主要用于存放所有通过 Handler 发送的消息。这部分消息会一直存在于消息队列中，等待被处理。每个线程中只会有一个 MessageQueue 对象。

1. Looper

Looper 是每个线程中的 MessageQueue 的管家，调用 Looper 的 `loop()` 方法后，就会进入到一个无限循环当中，然后每当发现 MessageQueue 中存在一条消息，就会将它取出，并传递到 Handler 的 `handleMessage()` 方法中。每个线程中也只会有一个 Looper 对象。

了解了 Message、Handler、MessageQueue 以及 Looper 的基本概念后，我们再来把异步消息处理的整个流程梳理一遍。

- 首先，需要在主线程当中创建一个 Handler 对象，并重写 `handleMessage()` 方法。
- 然后，当子线程中需要进行 UI 操作时，就创建一个 Message 对象，并通过 Handler 将这条消息发送出去。
- 之后，这条消息会被添加到 MessageQueue 的队列中等待被处理，而 Looper 则会一直尝试从 MessageQueue 中取出待处理消息。
- 最后分发回 Handler 的 `handleMessage()` 方法中。

由于 Handler 是在主线程中创建的，下面的 `handleMessage()` 会在主线程运行，可以在这里更新 UI。消息的传递过程可以简写成：

```text
子线程   Handler.sendMessage() → 主线程的 MessageQueue
主线程   Looper 取出消息 → Handler.dispatchMessage() → handleMessage() → 更新 UI
```

一条 Message 经过这样一个流程的辗转调用后，也就从子线程进入到了主线程，从不能更新 UI 变成了可以更新 UI，整个异步消息处理的核心思想也就是如此。

而我们在 9.2.1 小节中使用到的 `runOnUiThread()` 方法：

```java
...
private void showResponse(final String response) {
        runOnUiThread(new Runnable() {
            @Overridepublic void run() {
                //在这里进行Ui操作，将结果显示到界面
                responseText.setText(response);
            }
        });
    }
```

其实就是一个异步消息处理机制的接口封装，它虽然表面上看起来用法更为简单，但其实背后的实现原理和上图的描述是一模一样的。

### 1.3 AsyncTask 在子线程中对 UI 进行操作 {#_1-3-asynctask在子线程中对ui进行操作}

为了更加方便我们在子线程中对 UI 进行操作，Android 还提供了另外一些好用的工具，比如 **AsyncTask**。

借助 AsyncTask，即使你对异步消息处理机制完全不了解，也可以十分简单地从子线程切换到主线程。当然，AsyncTask 背后的实现原理也是基于异步消息处理机制的，只是 Android 帮我们做了很好的封装而已。

首先来看一下 AsyncTask 的基本用法，由于 AsyncTask 是一个抽象类，所以如果我们想使用它，就必须要创建一个子类去继承它。在继承时我们可以为 AsyncTask 类指定 3 个泛型参数，这 3 个参数的用途如下：

❑ Params。在执行 AsyncTask 时需要传入的参数，可用于在后台任务中使用。

❑ Progress。后台任务执行时，如果需要在界面上显示当前的进度，则使用这里指定的泛型作为进度单位。

❑ Result。当任务执行完毕后，如果需要对结果进行返回，则使用这里指定的泛型作为返回值类型。

因此，一个最简单的自定义 AsyncTask 就可以写成如下方式：

```java
class DownloadTask extends AsyncTask<Void,Integer,Boolean> {
    ...
}
```

这里我们把 AsyncTask 的第一个泛型参数指定为 Void，表示在执行 AsyncTask 的时候不需要传入参数给后台任务。第二个泛型参数指定为 Integer，表示使用整型数据来作为进度显示单位。第三个泛型参数指定为 Boolean，则表示使用布尔型数据来反馈执行结果。

当然，目前我们自定义的 DownloadTask 还是一个空任务，并不能进行任何实际的操作，我们还需要去重写 AsyncTask 中的几个方法才能完成对任务的定制。经常需要去重写的方法有以下 4 个。

1. onPreExecute()

这个方法会在后台任务开始执行之前调用，用于进行一些界面上的初始化操作，比如显示一个进度条对话框等。

1. doInBackground(Params...)

这个方法中的所有代码都会在子线程中运行，我们应该在这里去处理所有的耗时任务。任务一旦完成就可以通过 return 语句来将任务的执行结果返回，如果 AsyncTask 的第三个泛型参数指定的是 Void，就可以不返回任务执行结果。

这个方法在后台运行。需要反馈进度时，可以调用 `publishProgress(Progress...)`，把数值交给界面更新逻辑。

1. onProgressUpdate(Progress...)

在 `onProgressUpdate(Progress...)` 中接收进度值，更新进度条等界面元素。

1. onPostExecute(Result)

当后台任务执行完毕并通过 return 语句进行返回时，这个方法就很快会被调用。返回的数据会作为参数传递到此方法中，可以利用返回的数据来进行一些 UI 操作，比如说提醒任务执行的结果，以及关闭掉进度条对话框等。

因此，一个比较完整的自定义 AsyncTask 就可以写成如下方式：

```java
class DownloadTask extends AsyncTask <Void,Integer,Boolean>{
    @Override
    protected void onPreExecute() {
        progressDialog.show();//显示进度对话框
    }
    @Override
    protected Boolean doInBackground(Void...params) {
        try {
            while (true) {
                int downloadPercent = doDownload();//这是一个虚构的方法
                publishProgress(downloadPercent);
                if (downloadPercent >= 100) {
                    break;
                }
            }
        } catch (Exception e) {
            return false;
        }
        return true;
    }

    @Override
    protected void onProgressUpdate(Integer...values) {
        //在这里更新下载进度
        progressDialog.setMessage("Downloaded " + values[0] + "%");
    }
    @Override
    protected void onPostExecute(Boolean result) {
        progressDialog.dismiss();//关闭进度对话框
        //这里显示下载结果
        if (result) {
            Toast.makeText(context,"Download succeded",Toast.LENGTH_SHORT).show();
        } else {
            Toast.makeText(context,"Download failed",Toast.LENGTH_SHORT).show();
        }
    }
}
```

- 在这个 DownloadTask 中，我们在 `doInBackground()` 方法里去执行具体的下载任务。这个方法里的代码都是在子线程中运行的，因而不会影响到主线程的运行。
- 注意，这里虚构了一个 `doDownload()` 方法，这个方法用于计算当前的下载进度并返回，我们假设这个方法已经存在了。在得到了当前的下载进度后，下面就该考虑如何把它显示到界面上了，由于 `doInBackground()` 方法是在子线程中运行的，在这里肯定不能进行 UI 操作，所以我们可以调用 `publishProgress()` 方法并将当前的下载进度传进来，这样 `onProgressUpdate()` 方法就会很快被调用，在这里就可以进行 UI 操作了。
- 当下载完成后，`doInBackground()` 方法会返回一个布尔型变量，这样 `onPostExecute()` 方法就会很快被调用，这个方法也是在主线程中运行的。然后在这里我们会根据下载的结果来弹出相应的 Toast 提示，从而完成整个 DownloadTask 任务。
- 简单来说，使用 AsyncTask 的诀窍就是，在 `doInBackground()` 方法中执行具体的耗时任务，在 `onProgressUpdate()` 方法中进行 UI 操作，在 `onPostExecute()` 方法中执行一些任务的收尾工作。
- 如果想要启动这个任务，只需编写以下代码即可：

```java
new DownloadTask().execute();
```

以上就是 AsyncTask 的基本用法，我们并不需要去考虑什么异步消息处理机制，也不需要专门使用一个 Handler 来发送和接收消息，只需要调用一下 `publishProgress()` 方法，就可以轻松地从子线程切换到 UI 线程了。

## 2. 服务的基本用法

1. 定义一个服务。

新建一个 ServiceTest 项目，然后右击 com.example. servicetest → New → Service → Service → MyService，并重写 Service 中的一些方法

```java
public class MyService extends Service {
    public MyService() {
    }

    @Override
    public IBinder onBind(Intent intent) {
        // TODO: Return the communication channel to the service.
        throw new UnsupportedOperationException("Not yet implemented");
    }

    @Override
    public void onCreate() {
        super.onCreate();
        Log.d("MyService","onCreate executed");
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        Log.d("MyService","onStartCommand executed");
        return super.onStartCommand(intent, flags, startId);
    }

    @Override
    public void onDestroy() {
        Log.d("MyService","on Destroy executed");
        super.onDestroy();
    }
}
```

MyService 是继承自 Service 类的，说明这是一个服务。

- `onBind()` 方法是 Service 中唯一的一个抽象方法，所以必须要在子类里实现。
- `onCreate()` 方法会在服务创建的时候调用。
- `onStartCommand()` 方法会在每次服务启动的时候调用。
- `onDestroy()` 方法会在服务销毁的时候调用。

通常情况下，如果希望服务一旦启动就立刻去执行某个动作，就可以将逻辑写在 `onStartCommand()` 方法里。而当服务销毁时，又应该在 `onDestroy()` 方法中去回收那些不再使用的资源。

另外需要注意，每一个服务都需要在 `AndroidManifest.xml` 文件中进行注册才能生效，这是 Android 四大组件共有的特点。

智能的 Android Studio 早已自动帮我们将这一步完成了。

1. 启动和停止服务

定义好了服务之后，接下来就应该考虑如何去启动以及停止这个服务。主要是借助 Intent 来实现的，下面就让我们在 ServiceTest 项目中尝试去启动以及停止 MyService 这个服务。首先修改 `activity_main.xml` 中的代码增加按钮，如下所示：

```xml
<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:orientation="vertical"
    android:layout_width="match_parent"
    android:layout_height="match_parent">

    <Button
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:id="@+id/start_service"
        android:text="Start Service"/>
    <Button
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:id="@+id/stop_service"
        android:text="Stop Service"/>

</LinearLayout>
```

加入了两个按钮，分别是用于启动服务和停止服务的。

1. 为按钮添加事件

```java
public class MainActivity extends AppCompatActivity implements View.OnClickListener {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);
        Button startService = (Button) findViewById(R.id.start_service);
        Button stopService = (Button) findViewById(R.id.stop_service);
        startService.setOnClickListener(this);
        stopService.setOnClickListener(this);
    }

    @Override
    public void onClick(View view) {
        if (view.getId() == R.id.start_service) {
            Intent startIntent = new Intent(this, MyService.class);
            startService(startIntent); // 启动服务
            Log.d("MainActivity","start_service");
        } else if (view.getId() == R.id.stop_service) {
            Intent stopIntent = new Intent(this, MyService.class);
            stopService(stopIntent);
            Log.d("MainActivity","stop_service");
        }
    }
}
```

这里在 `onCreate()` 方法中分别获取到了 Start Service 按钮和 StopService 按钮的实例，并给它们注册了点击事件。

然后在 Start Service 按钮的点击事件里，我们构建出了一个 Intent 对象，并调用 `startService()` 方法来启动 MyService 这个服务。

在 Stop Serivce 按钮的点击事件里，我们同样构建出了一个 Intent 对象，并调用 `stopService()` 方法来停止 MyService 这个服务。

`startService()` 和 `stopService()` 方法都是定义在 Context 类中的，所以在活动里可以直接调用这两个方法。

注意，这里完全是由活动来决定服务何时停止的，如果没有点击 Stop Service 按钮，服务就会一直处于运行状态。那服务有没有什么办法让自己停止下来呢？当然可以，只需要在 MyService 的任何一个位置调用 `stopSelf()` 方法就能让这个服务停止下来了。

## 3. 活动和服务进行通信

现在我们希望活动和服务的关系更紧密一些呢？例如在活动中指挥服务去干什么，服务就去干什么。当然可以，这就需要借助我们刚刚忽略的 `onBind()` 方法了。

比如说，目前我们希望在 MyService 里提供一个下载功能，然后在活动中可以决定何时开始下载，以及随时查看下载进度。实现这个功能的思路是创建一个专门的 Binder 对象来对下载功能进行管理。

1. 修改 MyService 中的代码，如下所示：

```java
public class MyService extends Service {
    private DownloadBinder mBinder = new DownloadBinder();

    class DownloadBinder extends Binder {
        public void startDownload() {
            Log.d("MyService","startDownload executed");
        }
        public int getProgress() {
            Log.d("MyService","getProgress executed");
            return 0;
        }
    }

    public MyService() {
    }

    @Override
    public IBinder onBind(Intent intent) {
        // TODO: Return the communication channel to the service.
        //throw new UnsupportedOperationException("Not yet implemented");
        return mBinder;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        Log.d("MyService","onCreate executed");
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        Log.d("MyService","onStartCommand executed");
        return super.onStartCommand(intent, flags, startId);
    }

    @Override
    public void onDestroy() {
        Log.d("MyService","on Destroy executed");
        super.onDestroy();
    }

}
```

- 这里新建了一个 DownloadBinder 类，并让它继承自 Binder，然后在它的内部提供了开始下载以及查看下载进度的方法。当然这只是两个模拟方法，并没有实现真正的功能，我们在这两个方法中分别打印了一行日志。
- 接着，在 MyService 中创建了 DownloadBinder 的实例，然后在 `onBind()` 方法里返回了这个实例，这样 MyService 中的工作就全部完成了。

1. 增加按钮

```xml
<Button
    android:layout_width="match_parent"
    android:layout_height="wrap_content"
    android:id="@+id/bind_service"
    android:text="Bind Service"/>
<Button
    android:layout_width="match_parent"
    android:layout_height="wrap_content"
    android:id="@+id/unbind_service"
    android:text="Unbind Service"/>
```

这两个按钮分别是用于绑定服务和取消绑定服务的，那到底谁需要去和服务绑定呢？当然就是活动了。**当一个活动和服务绑定了之后，就可以调用该服务里的 Binder 提供的方法了**。

1. 修改 MainActivity 中的代码，绑定服务

```java
public class MainActivity extends AppCompatActivity implements View.OnClickListener {
    private MyService.DownloadBinder downloadBinder;
    private ServiceConnection connection = new ServiceConnection() {
        @Override
        public void onServiceConnected(ComponentName componentName, IBinder iBinder) {
            downloadBinder = (MyService.DownloadBinder) iBinder;
            downloadBinder.startDownload();
            downloadBinder.getProgress();
        }

        @Override
        public void onServiceDisconnected(ComponentName componentName) {

        }
    };
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);
        Button startService = (Button) findViewById(R.id.start_service);
        Button stopService = (Button) findViewById(R.id.stop_service);
        startService.setOnClickListener(this);
        stopService.setOnClickListener(this);

        Button bindService = (Button) findViewById(R.id.bind_service);
        Button unbindService = (Button) findViewById(R.id.unbind_service);
        bindService.setOnClickListener(this);
        unbindService.setOnClickListener(this);
    }

    @Override
    public void onClick(View view) {
        if (view.getId() == R.id.start_service) {
            Intent startIntent = new Intent(this, MyService.class);
            startService(startIntent);//启动服务
        } else if (view.getId() == R.id.stop_service) {
            Intent stopIntent = new Intent(this, MyService.class);
            stopService(stopIntent);
        } else if (view.getId() == R.id.bind_service) {
            Intent bindIntent = new Intent(this, MyService.class);
            bindService(bindIntent, connection, BIND_AUTO_CREATE);//绑定服务
        } else if (view.getId() == R.id.unbind_service) {
            unbindService(connection);//解绑服务
        } else {
            // 默认情况下的代码
        }

    }
}
```

- 这里首先创建了一个 ServiceConnection 的匿名类，在里面重写了 `onServiceConnected()` 方法和 `onServiceDisconnected()` 方法，这两个方法分别会在活动与服务成功绑定以及活动与服务的连接断开的时候调用。在 `onServiceConnected()` 方法中，又通过向下转型得到了 DownloadBinder 的实例，有了这个实例，活动和服务之间的关系就变得非常紧密了。
- 现在可以在活动中根据具体的场景来调用 DownloadBinder 中的任何 public 方法，即实现了指挥服务干什么服务就去干什么的功能。这里仍然只是做了个简单的测试，在 `onServiceConnected()` 方法中调用了 DownloadBinder 的 `startDownload()` 和 `getProgress()` 方法。
- 当然，现在活动和服务其实还没进行绑定呢，这个功能是在 Bind Service 按钮的点击事件里完成的。可以看到，这里我们仍然是构建出了一个 Intent 对象，然后调用 `bindService()` 方法将 MainActivity 和 MyService 进行绑定。
- `bindService()` 方法接收 3 个参数：
  - 第一个参数就是刚刚构建出的 Intent 对象；
  - 第二个参数是前面创建出的 ServiceConnection 的实例；
  - 第三个参数则是一个标志位；

（这里传入 BIND_AUTO_CREATE 表示在活动和服务进行绑定后自动创建服务。这会使得 MyService 中的 `onCreate()` 方法得到执行，但 `onStartCommand()` 方法不会执行。）

另外需要注意，任何一个服务在整个应用程序范围内都是通用的，即 MyService 不仅可以和 MainActivity 绑定，还可以和任何一个其他的活动进行绑定，而且在绑定完成后它们都可以获取到相同的 DownloadBinder 实例。

## 4. 服务的生命周期

服务也有自己的生命周期，前面我们使用到的 `onCreate()`、`onStartCommand()`、`onBind()` 和 `onDestroy()` 等方法都是在服务的生命周期内可能回调的方法。

一旦在项目的任何位置调用了 Context 的 `startService()` 方法，相应的服务就会启动起来，并回调 `onStartCommand()` 方法。

如果这个服务之前还没有创建过，`onCreate()` 方法会先于 `onStartCommand()` 方法执行。服务启动了之后会一直保持运行状态，直到 `stopService()` 或 `stopSelf()` 方法被调用。

**注意，虽然每调用一次 `startService()` 方法，`onStartCommand()` 就会执行一次，但实际上每个服务都只会存在一个实例。所以不管你调用了多少次 `startService()` 方法，只需调用一次 `stopService()` 或 `stopSelf()` 方法，服务就会停止下来了。**

另外，还可以调用 Context 的 `bindService()` 来获取一个服务的持久连接，这时就会回调服务中的 `onBind()` 方法。

类似地，如果这个服务之前还没有创建过，`onCreate()` 方法会先于 `onBind()` 方法执行。之后，调用方可以获取到 `onBind()` 方法里返回的 IBinder 对象的实例，这样就能自由地和服务进行通信了。只要调用方和服务之间的连接没有断开，服务就会一直保持运行状态。

当调用了 `startService()` 方法后，又去调用 `stopService()` 方法，这时服务中的 `onDestroy()` 方法就会执行，表示服务已经销毁了。

类似地，当调用了 `bindService()` 方法后，又去调用 `unbindService()` 方法，`onDestroy()` 方法也会执行，这两种情况都很好理解。

需要注意，我们是完全有可能对一个服务既调用了 `startService()` 方法，又调用了 `bindService()` 方法的，这种情况下该如何才能让服务销毁掉呢？**根据 Android 系统的机制，一个服务只要被启动或者被绑定了之后，就会一直处于运行状态，必须要让以上两种条件同时不满足，服务才能被销毁。所以，这种情况下要同时调用 `stopService()` 和 `unbindService()` 方法，`onDestroy()` 方法才会执行。**

## 5. 前台服务

服务几乎都是在后台运行的，一直以来它都是默默地做着辛苦的工作。但是，服务的系统优先级还是比较低的，当系统出现内存不足的情况时，就有可能会回收掉正在后台运行的服务。如果你希望服务可以一直保持运行状态，而不会由于系统内存不足的原因导致被回收，就可以考虑使用前台服务。

前台服务需要提供通知，让用户知道正在执行什么任务。比如天气应用可以用通知展示天气信息。是否需要持续运行，要结合任务的持续时间、用户感知和目标 Android 版本来判断。

1. 修改 MyService 中的代码中的 `onCreate()` 方法，这是创建通知的方法

```java
public void onCreate() {
    super.onCreate();
    Log.d("MyService","onCreate executed");
    Intent intent = new Intent(this,MainActivity.class);
    PendingIntent pi = PendingIntent.getActivity(this,0,intent,0);
    NotificationManager manager = (NotificationManager)getSystemService(NOTIFICATION_SERVICE);
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        String channelId = "default";
        String channelName = "默认通知";
        //new NotificationChannel(channelId, channelName, NotificationManager.IMPORTANCE_HIGH)
        manager.createNotificationChannel(new NotificationChannel(channelId, channelName, NotificationManager.IMPORTANCE_HIGH));
    }
    Notification notification = new NotificationCompat.Builder(MyService.this,"default")
            .setContentTitle("This is content title")
            .setContentText("This is content text")
            .setWhen(System.currentTimeMillis())
            .setSmallIcon(R.drawable.ic_launcher_foreground)
            .setLargeIcon(BitmapFactory.decodeResource(getResources(),
                    R.drawable.ic_launcher_background)).build();
    manager.notify(1,notification);

}
```

## 6. 使用 IntentService {#_6-使用intentservice}

在本章一开始的时候我们就已经知道，服务中的代码都是默认运行在主线程当中的，如果直接在服务里去处理一些耗时的逻辑，就很容易出现 ANR（Application Not Responding）的情况。

所以，这个时候就需要用到 Android 多线程编程的技术，我们应该在服务的每个具体的方法里开启一个子线程，然后在这里去处理那些耗时的逻辑。

但是，这种服务一旦启动之后，就会一直处于运行状态，必须调用 `stopService()` 或者 `stopSelf()` 方法才能让服务停止下来。

所以，如果想要实现让一个服务在执行完毕后自动停止的功能，就可以这样写：

```java
public class MyService extends Service {
    ...
    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {

        new Thread(new Runnable() {
            @Override
            public void run() {
                //处理具体逻辑
                stopSelf();
            }
        }).start();
        return super.onStartCommand(intent, flags, startId);
    }
...

}
```

**虽说这种写法并不复杂，但是总会有一些程序员忘记开启线程，或者忘记调用 `stopSelf()` 方法。为了可以简单地创建一个异步的、会自动停止的服务，Android 专门提供了一个 IntentService 类，这个类就很好地解决了前面所提到的两种尴尬。**

1.  新建一个 MyIntentService 类继承自 IntentService，

```java
public class MyIntentService extends IntentService {
    //下面是无参构造哦~，是super()中再调用父类的有参构造函数。不然在AndroidManifest.xml里面注册的时候会爆红。并且在运行后点击测试按钮，程序会闪退，报错：“has no zero argument constructor”
    public MyIntentService() {
        super("MyIntentService");//调用父类的有参构造函数
    }

    @Override
    protected void onHandleIntent(@Nullable Intent intent) {
        //打印当前线程的id
        Log.d("MyIntentService","This id is " + Thread.currentThread().getId());
    }

    @Override
    public void onDestroy() {
        super.onDestroy();
        Log.d("MyIntentService","onDestroy executed");
    }
}
```

- 这里首先要提供一个无参的构造函数，并且必须在其内部调用父类的有参构造函数。
- 然后要在子类中去实现 `onHandleIntent()` 这个抽象方法，在这个方法中可以去处理一些具体的逻辑，而且不用担心 ANR 的问题，因为这个方法已经是在子线程中运行的了。
- 这里为了证实一下，我们在 `onHandleIntent()` 方法中打印了当前线程的 id。
- 另外根据 IntentService 的特性，这个服务在运行结束后应该是会自动停止的，所以我们又重写了 `onDestroy()` 方法，在这里也打印了一行日志，以证实服务是不是停止掉了。

1. 新增按钮

```xml
<Button
    android:layout_width="match_parent"
    android:layout_height="wrap_content"
    android:id="@+id/start_intent_service"
    android:text="Start IntentService"/>
```

1. 修改 MainActivity 中的代码，

```java
@Override
protected void onCreate(Bundle savedInstanceState) {
    super.onCreate(savedInstanceState);
    setContentView(R.layout.activity_main);
    Button startService = (Button) findViewById(R.id.start_service);
    Button stopService = (Button) findViewById(R.id.stop_service);
    startService.setOnClickListener(this);
    stopService.setOnClickListener(this);

    Button bindService = (Button) findViewById(R.id.bind_service);
    Button unbindService = (Button) findViewById(R.id.unbind_service);
    bindService.setOnClickListener(this);
    unbindService.setOnClickListener(this);

    Button startIntentService = (Button) findViewById(R.id.start_intent_service);
    startIntentService.setOnClickListener(this);
}

@Override
public void onClick(View view) {
    if (view.getId() == R.id.start_service) {
        Intent startIntent = new Intent(this, MyService.class);
        startService(startIntent);//启动服务
    } else if (view.getId() == R.id.stop_service) {
        Intent stopIntent = new Intent(this, MyService.class);
        stopService(stopIntent);
    } else if (view.getId() == R.id.bind_service) {
        Intent bindIntent = new Intent(this, MyService.class);
        bindService(bindIntent, connection, BIND_AUTO_CREATE);//绑定服务
    } else if (view.getId() == R.id.unbind_service) {
        unbindService(connection);//解绑服务
    } else if (view.getId() == R.id.start_intent_service) {
        // 打印主线程的id
        Log.d("MainActivity","Thread id is " + Thread.currentThread().getId());
        Intent intentService = new Intent(this,MyIntentService.class);
        startService(intentService);
    }

}
```

可以看到，我们在 Start IntentService 按钮的点击事件里面去启动 MyIntentService 这个服务，并在这里打印了一下主线程的 id，稍后用于和 IntentService 进行比对。你会发现，其实 IntentService 的用法和普通的服务没什么两样。

1. 最后不要忘记，服务都是需要在 `AndroidManifest.xml` 里注册的

```xml
 <service android:name=".MyIntentService"/>
```

## 7. 完整版的下载示例

略
