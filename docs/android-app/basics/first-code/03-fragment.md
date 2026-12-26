---
title: Fragment 与界面复用
description: 同一组内容如何适应不同尺寸的屏幕？
date: 2025-12-14T14:43:16+08:00
book: /android-app/basics/第一行代码Android笔记
chapter: 3
---

# Fragment 与界面复用 {#第三章-碎片}

![Fragment 创建、动态添加与生命周期](../第一行代码Android笔记.assets/image-20240925163710434.png)

平板电脑和手机最大的区别就在于屏幕的大小，一般手机屏幕的大小会在 3 英寸到 6 英寸之间，而一般平板电脑屏幕的大小会在 7 英寸到 10 英寸之间。

屏幕大小差距过大有可能会让同样的界面在视觉效果上有较大的差异，比如一些界面在手机上看起来非常美观，但在平板电脑上看起来就可能会有控件被过分拉长、元素之间空隙过大等情况。作为一名专业的 Android 开发人员，能够同时兼顾手机和平板的开发是我们必须做到的事情。**Android 自 3.0 版本开始引入了碎片的概念，它可以让界面在平板上更好地展示。**

## 1. 碎片的概念

碎片（Fragment）是一种可以嵌入在活动当中的 UI 片段，它能让程序更加合理和充分地利用大屏幕的空间，因而在平板上应用得非常广泛。

它和活动实在是太像了，同样都能包含布局，同样都有自己的生命周期。你甚至可以将碎片理解成一个迷你型的活动，虽然这个迷你型的活动有可能和普通的活动是一样大的。

以新闻应用为例，`RecyclerView` 显示标题，点击标题后阅读正文。在手机上，可以把标题列表和详情放在两个活动中。平板的屏幕更宽，如果仍让标题列表占满屏幕，短标题右侧就会留下大片空白。

可以把列表和详情各放进一个碎片，在平板上让两个碎片共用一个活动。点击左侧标题时，只更新右侧正文。

```text
手机   [标题列表] → [新闻详情]
平板   [标题列表 | 新闻详情]
```

## 2. 碎片的使用方式

碎片通常都是在平板开发中使用的，新建一个 FragmentTest 项目，创建一个平板模拟器，开始我们的碎片探索之旅吧。

新建一个 FragmentTest 项目，创建一个平板模拟器。

1. 新建一个左侧碎片布局 `left_fragment.xml`，还有一个右侧布局这里略

```xml
<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:orientation="vertical"
    android:layout_width="match_parent"
    android:layout_height="match_parent">
    <Button
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:id="@+id/button"
        android:layout_gravity="center_horizontal"
        android:text="Button"/>
</LinearLayout>
```

1. 编写一下 LeftFragment 和 RightFragment 类中的代码

```java
public class LeftFragment extends Fragment {
    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        View view = inflater.inflate(R.layout.left_fragment,container,false);
        return view;
    }
}
```

这里仅仅是重写了 Fragment 的 `onCreateView()` 方法，然后在这个方法中通过 LayoutInflater 的 `inflate()` 方法将刚才定义的 left_fragment 布局动态加载进来，整个方法简单明了。

1. 在 `activity_main.xml` 中添加两个碎片布局

```xml
<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:orientation="horizontal"
    android:layout_width="match_parent"
    android:layout_height="match_parent">
    <fragment
        android:id="@+id/left_fragment"
        android:name="com.example.fragmenttest.LeftFragment"
        android:layout_width="0dp"
        android:layout_height="match_parent"
        android:layout_weight="1"/>
    <fragment
        android:id="@+id/right_fragment"
        android:name="com.example.fragmenttest.RightFragment"
        android:layout_width="0dp"
        android:layout_height="match_parent"
        android:layout_weight="1"/>
</LinearLayout>
```

用了 `<fragment>` 标签在布局中添加碎片，其中**还需要通过 android:name 属性来显式指明要添加的碎片类名，注意一定要将类的包名也加上**。

这样最简单的碎片示例就已经写好了

## 3. 动态添加碎片

在上一节当中，你已经学会了在布局文件中添加碎片的方法，不过**碎片真正的强大之处在于，它可以在程序运行时动态地添加到活动当中**。根据具体情况来动态地添加碎片，你就可以将程序界面定制得更加多样化。

1. 新建碎片布局 `another_right_fragment.xml`

```xml
<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:orientation="vertical"
    android:background="#ffff00"
    android:layout_width="match_parent"
    android:layout_height="match_parent">
    <TextView
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:layout_gravity="center_horizontal"
        android:textSize="20sp"
        android:text="Another right fragment"/>
</LinearLayout>
```

1. 新建 AnotherRightFragment 类

```java
public class AnotherRightFragment extends Fragment {
    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        View view = inflater.inflate(R.layout.another_right_fragment,container,false);
        return view;
    }
}
```

1. 修改 `activity_main.xml` 执勤啊的右侧碎片部分

```xml
<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:orientation="horizontal"
    android:layout_width="match_parent"
    android:layout_height="match_parent">
    <fragment
        android:id="@+id/left_fragment"
        android:name="com.example.fragmenttest.LeftFragment"
        android:layout_width="0dp"
        android:layout_height="match_parent"
        android:layout_weight="1"/>
<!--    <fragment-->
<!--        android:id="@+id/right_fragment"-->
<!--        android:name="com.example.fragmenttest.RightFragment"-->
<!--        android:layout_width="0dp"-->
<!--        android:layout_height="match_parent"-->
<!--        android:layout_weight="1"/>-->
    <FrameLayout
        android:id="@+id/right_layout"
        android:layout_width="0dp"
        android:layout_height="match_parent"
        android:layout_weight="1"/>
</LinearLayout>
```

可以看到，现在将右侧碎片替换成了一个 FrameLayout 中，在上一章中学过，这是 Android 中最简单的一种布局，所有的控件默认都会摆放在布局的左上角。由于这里仅需要在布局里放入一个碎片，不需要任何定位，因此非常适合使用 FrameLayout。

1. 修改 MainActivity 中的代码，向 FrameLayout 里添加内容，从而实现动态添加碎片的功能。

```java
public class MainActivity extends AppCompatActivity implements View.OnClickListener {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);
        Button button = (Button) findViewById(R.id.button);
        button.setOnClickListener(this);
        replaceFragment(new RightFragment());
    }
    @Override
    public void onClick(View view) {
        switch (view.getId()){
            case R.id.button:
                replaceFragment(new AnotherRightFragment());
                break;
            default:
                break;
        }
    }
    private void replaceFragment(Fragment fragment) {
        FragmentManager fragmentManager = getSupportFragmentManager();
        FragmentTransaction transaction = fragmentManager.beginTransaction();
        transaction.replace(R.id.right_layout,fragment);
        transaction.commit();
    }
}
```

首先给左侧碎片中的按钮注册了一个点击事件，然后调用 `replaceFragment()` 方法动态添加了 RightFragment 这个碎片。当点击左侧碎片中的按钮时，又会调用 `replaceFragment()` 方法将右侧碎片替换成 AnotherRightFragment。

结合 `replaceFragment()` 方法中的代码可以看出，动态添加碎片主要分为 5 步。

1. 创建待添加的碎片实例。
2. 获取 FragmentManager，在活动中可以直接通过调用 `getSupportFragmentManager()` 方法得到。
3. 开启一个事务，通过调用 `beginTransaction()` 方法开启。
4. 向容器内添加或替换碎片，一般使用 `replace()` 方法实现，需要传入容器的 id 和待添加的碎片实例。
5. 提交事务，调用 `commit()` 方法来完成。

这样就完成了在活动中动态添加碎片的功能。

## 4. 碎片返回栈

成功实现了向活动中动态添加碎片的功能，不过尝试一下就会发现，通过点击按钮添加了一个碎片之后，这时按下 Back 键程序就会直接退出。

如果这里想模仿类似于返回栈的效果，按下 Back 键可以回到上一个碎片，该如何实现呢？

其实很简单，FragmentTransaction 中提供了一个 `addToBackStack()` 方法，可以用于将一个事务添加到返回栈中。

1. 修改 MainActivity 中的代码

```java
public class MainActivity extends AppCompatActivity implements View.OnClickListener {

    ...
    private void replaceFragment(Fragment fragment) {
        FragmentManager fragmentManager = getSupportFragmentManager();
        FragmentTransaction transaction = fragmentManager.beginTransaction();
        transaction.replace(R.id.right_layout,fragment);
        //在事务提交之前调用了FragmentTransaction的addToBackStack()方法，它可以接收一个名字用于描述返回栈的状态，一般传入null即可。
        transaction.addToBackStack(null);
        transaction.commit();
    }
}
```

现在重新运行程序，并点击按钮将 AnotherRightFragment 添加到活动中，然后按下 Back 键，会发现程序并没有退出，而是回到了 RightFragment 界面，继续按下 Back 键，RightFragment 界面也会消失，再次按下 Back 键，程序才会退出。

## 5. 碎片和活动之间进行通信

虽然碎片都是嵌入在活动中显示的，可是实际上它们的关系并没有那么亲密。

1. 碎片和活动都是各自存在于一个独立的类当中的，它们之间并没有那么明显的方式来直接进行通信。如果想要在活动中调用碎片里的方法，FragmentManager 提供了一个类似于 `findViewById()` 的方法，专门用于从布局文件中获取碎片的实例。

```java
RightFragment rightFragment = (RightFragment) getSupportFragmentManager().findFragmentById(R.id.right_fragment);
```

调用 FragmentManager 的 `findFragmentById()` 方法，可以在活动中得到相应碎片的实例，然后就能轻松地调用碎片里的方法了。

1. 掌握了如何在活动中调用碎片里的方法，那在碎片中又该怎样调用活动里的方法呢？其实这就更简单了，在每个碎片中都可以通过调用 `getActivity()` 方法来得到和当前碎片相关联的活动实例，代码如下所示：

```java
MainActivity activity = (MainActivity) getActivity();
```

有了活动实例之后，在碎片中调用活动里的方法就变得轻而易举了。另外当碎片中需要使用 Context 对象时，也可以使用 `getActivity()` 方法，因为获取到的活动本身就是一个 Context 对象。

这时不知道你心中会不会产生一个疑问：既然碎片和活动之间的通信问题已经解决了，那么碎片和碎片之间可不可以进行通信呢？

这个问题并没有看上去那么复杂，它的基本思路非常简单，首先在一个碎片中可以得到与它相关联的活动，然后再通过这个活动去获取另外一个碎片的实例，这样也就实现了不同碎片之间的通信功能，因此这里我们的答案是肯定的。

## 6. 碎片的生命周期

和活动一样，碎片也有自己的生命周期，并且它和活动的生命周期实在是太像了。

1. 运行状态

当一个碎片是可见的，并且它所关联的活动正处于运行状态时，该碎片也处于运行状态。

1. 暂停状态

当一个活动进入暂停状态时（由于另一个未占满屏幕的活动被添加到了栈顶），与它相关联的可见碎片就会进入到暂停状态。

1. 停止状态

当一个活动进入停止状态时，与它相关联的碎片就会进入到停止状态，或者通过调用 FragmentTransaction 的 `remove()`、`replace()` 方法将碎片从活动中移除，但如果在事务提交之前调用 `addToBackStack()` 方法，这时的碎片也会进入到停止状态。

总的来说，进入停止状态的碎片对用户来说是完全不可见的，有可能会被系统回收。

1. 销毁状态

碎片总是依附于活动而存在的，因此当活动被销毁时，与它相关联的碎片就会进入到销毁状态。或者通过调用 FragmentTransaction 的 `remove()`、`replace()` 方法将碎片从活动中移除，但在事务提交之前并没有调用 `addToBackStack()` 方法，这时的碎片也会进入到销毁状态。

同样地，Fragment 类中也提供了一系列的回调方法，以覆盖碎片生命周期的每个环节。其中，活动中有的回调方法，碎片中几乎都有，不过碎片还提供了一些附加的回调方法，那我们就重点看一下这几个回调。

- `onAttach()`。当碎片和活动建立关联的时候调用。
- `onCreateView()`。为碎片创建视图（加载布局）时调用。
- `onActivityCreated()`。确保与碎片相关联的活动一定已经创建完毕的时候调用。
- `onDestroyView()`。当与碎片关联的视图被移除的时候调用。
- `onDetach()`。当碎片和活动解除关联的时候调用。

例如，从当前页面离开并销毁视图时会调用 `onDestroyView()`。如果碎片还在返回栈中，回到该页面时可以再次调用 `onCreateView()` 来创建视图。

**另外值得一提的是，在碎片中你也是可以通过 `onSaveInstanceState()` 方法来保存数据的，因为进入停止状态的碎片有可能在系统内存不足的时候被回收。保存下来的数据在 `onCreate()`、`onCreateView()` 和 `onActivityCreated()` 这 3 个方法中你都可以重新得到，它们都含有一个 Bundle 类型的 savedInstanceState 参数。**

## 7. 动态加载布局的技巧

虽然动态添加碎片的功能很强大，可以解决很多实际开发中的问题，但是它毕竟只是在一个布局文件中进行一些添加和替换操作。

如果程序能够根据设备的分辨率或屏幕大小在运行时来决定加载哪个布局，那我们可发挥的空间就更多了。因此本节我们就来探讨一下 Android 中动态加载布局的技巧。

### 7.1 使用限定符

现在很多的平板应用都采用的是双页模式（程序会在左侧的面板上显示一个包含子项的列表，在右侧的面板上显示内容），因为平板电脑的屏幕足够大，完全可以同时显示下两页的内容，但手机的屏幕一次就只能显示一页的内容，因此两个页面需要分开显示。

那么怎样才能在运行时判断程序应该是使用双页模式还是单页模式呢？这就需要借助限定符（Qualifiers）来实现了。下面我们通过一个例子来学习一下它的用法。

1. 创建一个 layout-large 文件夹，在这个文件夹下新建一个布局，也叫作 `activity_main.xml`
2. 可以看到，layout/activity_main 布局只包含了一个碎片，即单页模式，而 layout-large/activity_main 布局包含了两个碎片，即双页模式。其中 large 就是一个限定符，那些屏幕被认为是 large 的设备就会自动加载 layout-large 文件夹下的布局，而小屏幕的设备则还是会加载 layout 文件夹下的布局。

这样我们就实现了在程序运行时动态加载布局的功能。Android 中一些常见的限定符可以参考下表。

| 资源目录 | 适用情况 |
| --- | --- |
| `layout/` | 未匹配到更合适的布局时使用 |
| `layout-large/` | 屏幕尺寸类别达到 large |
| `layout-land/` | 横屏 |
| `layout-sw600dp/` | 最小宽度至少为 600dp |

### 7.2 使用最小宽度限定符

使用 large 限定符成功解决了单页双页的判断问题，不过很快又有一个新的问题出现了，large 到底是指多大呢？有的时候我们希望可以更加灵活地为不同设备加载布局，不管它们是不是被系统认定为 large，这时就可以使用最小宽度限定符（Smallest-width Qualifier）了。

最小宽度限定符允许我们对屏幕的宽度指定一个最小值（以 dp 为单位），然后以这个最小值为临界点，屏幕宽度大于这个值的设备就加载一个布局，屏幕宽度小于这个值的设备就加载另一个布局。

1. 在 res 目录下新建 layout-sw600dp 文件夹，然后在这个文件夹下新建 `activity_main.xml` 布局

这就意味着，当程序运行在屏幕宽度大于等于 600dp 的设备上时，会加载 layout-sw600dp/activity_main 布局，当程序运行在屏幕宽度小于 600dp 的设备上时，则仍然加载默认的 layout/activity_main 布局。
