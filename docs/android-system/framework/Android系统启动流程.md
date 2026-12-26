---
title: Android 系统启动流程
description: 从上电到 Launcher，沿 init、Zygote 和系统服务查看每个阶段，并试算启动耗时。
date: 2026-12-26T11:19:19+08:00
tags: [启动流程, Zygote, Framework]
---

# Android 系统启动流程 {#android系统启动}

## 从第一个进程说起 {#前言}

按下电源键到桌面出现，中间要经过哪些进程？如果开机慢了两秒，该去哪里找这两秒？

在 Android 中，`init` 是用户空间的第一个进程，进程号为 1。它负责启动属性服务，还会创建 Zygote（孵化器）。

如果你想跟着源码看，可以从 `system/core/init` 目录读起。想对照一台设备的启动顺序，可以打开[这份 Android 14 日志分析](../embedded-guide/03-android-system/ANDROID_BOOT_PROCESS.md)。

## 先估算一次启动耗时 {#lab}

先选一个阶段，再拖动滑块。细线保留了原来的耗时，最上方显示桌面第一帧提前或推迟了多少。这里把阶段串起来，方便看每一段的影响。分析真实设备时，还要对齐日志和跟踪记录，区分哪些工作可以同时进行。可对照 [Android 启动时间优化指南](https://source.android.com/docs/core/perf/boot-times)。

<script setup>
import BootLab from '../../.vitepress/theme/labs/systems/BootLab.vue'
</script>

<BootLab />

![Android 启动涉及的进程和方法总览](Android系统启动流程.assets/17271419171305.png)

## 1. init 进程启动过程 {#_1-init进程启动过程}

### 内核如何把控制权交给 init {#引入init进程}

下面以嵌入式设备为例。不同芯片的引导阶段和文件名有差异，我们沿控制权的移交顺序看。

#### 设备上电

芯片先执行固化在 ROM 里的引导代码，再把控制权交给后续的引导程序。

#### 运行引导程序（Bootloader）

引导程序按主板配置初始化硬件，准备内存并加载内核。以 U-Boot 为例，排查启动异常时可以先按问题分类。

- 内存或存储异常，检查 DDR 的类型、容量、频率，以及 eMMC 和分区配置。
- 按键或外设无响应，检查引脚复用、GPIO、遥控器电源键和设备树。
- 启动路径不符合预期，检查启动参数及设备选择正常启动或恢复模式的依据。

更详细的板级配置见 [Bootloader 与 U-Boot 开发指南](../embedded-guide/01-bootloader/BOOTLOADER_UBOOT_GUIDE.md)。

#### 启动 Linux 内核

内核完成内存管理、调度和设备初始化等工作。跟源码时，可以从 `start_kernel()` 追到 `rest_init()` 和 `kernel_init()`，再看内核怎样执行用户空间的初始化程序。

#### 启动 init 进程

在 Android 源码中，入口文件是 `system/core/init/main.cpp`。进入用户空间后，Android 的 `init` 会解析启动配置，并按相应条件启动服务。

### init 进程的入口函数 {#init进程的入口函数}

![init 根据程序名称和启动参数选择入口](Android系统启动流程.assets/17271419171291.png)

先看程序名和启动参数。它们决定了这次执行会走哪条分支。读到 `SecondStageMain()` 时，再转到 `init.cpp` 看第二阶段的初始化。

```C
#include "init.h"
```

沿着这条路径，可以把 `init` 的职责归为四组。

- **准备运行环境**。挂载运行时需要的文件系统，完成 SELinux 等初始化工作。
- **启动属性服务**。管理系统属性，响应属性变化触发的动作。
- **解析启动脚本**。读取 `init.rc` 和设备配置，根据声明启动 `servicemanager`、`adbd`、`zygote` 等服务。
- **管理子进程**。处理子进程退出通知，回收退出状态，并根据服务配置决定是否重启。

::: details 为什么要回收子进程？
子进程退出后，内核会保留进程号、退出状态等信息，等父进程读取。如果父进程一直没有回收，已经结束的进程仍会占用进程表中的位置，这就是僵尸进程。
:::

### 解析 init.rc {#解析init-rc}

这里注意，有的厂商会在其他地方定义自己的 `init.rc`，比如

```
device/amlogic/common/products/mbox/init.amlogic.system.rc
```

`init.rc` 是一个非常重要的配置文件，它是由 Android 初始化语言（Android Init Language）编写的脚本，系统的一些关键服务，就是通过解析它后，得到需要启动的关键服务（如 `zygote`、`servicemanager` 等）。

这种语言主要包含 5 种类型语句：Action、Command、Service、Option 和 Import。`init.rc` 的配置代码如下所示：

```Java
  # TODO(b/135984674): reset all necessary properties here.
  setprop sys.boot_completed ""
  setprop dev.bootcomplete ""
  setprop sys.init.updatable_crashing ""
  setprop sys.init.updatable_crashing_process_name ""
  setprop apexd.status ""
  setprop sys.user.0.ce_available ""
  setprop sys.shutdown.requested ""
  setprop service.bootanim.exit ""

# Default values.
on property:security.perf_harden=1
    write /proc/sys/kernel/perf_event_max_sample_rate 100000
    write /proc/sys/kernel/perf_cpu_time_max_percent 25
    write /proc/sys/kernel/perf_event_mlock_kb 516

service ueventd /system/bin/ueventd
    class core
    critical
    seclabel u:r:ueventd:s0
    shutdown critical

    
    chown system system /sys/devices/system/cpu/cpufreq/interactive/timer_rate
    chmod 0660 /sys/devices/system/cpu/cpufreq/interactive/timer_rate
    chown system system /sys/devices/system/cpu/cpufreq/interactive/timer_slack

on property:persist.vendor.bt_module=sprdbt_tty
    insmod /vendor/lib/modules/uwe5621_bsp_sdio.ko
    insmod /vendor/lib/modules/sprdbt_tty.ko
    insmod /vendor/lib/modules/sprdwl_ng.ko
```

可以看到它**输出了一些系统属性、配置了内核性能参数、启动了一些服务、给一些文件接口写了值、安装了 ko 模块**

语法规则等我这里不提，我说说这个文件可以进行的一些改动：

1. 给文件接口（Linux 中这些都是文件）赋予权限（在配置 LED 驱动的时候会用到）

```Java
    # allow system to read/write remote_led
    chown root system /sys/class/leds/remote_led/brightness
    chmod 0664 /sys/class/leds/remote_led/brightness
```

控制 LED 的硬件通常连接到特定的 GPIO 引脚，操作该文件（如写入亮度值）这些文件背后通过驱动程序与 GPIO 引脚进行交互。

1. 定义开机服务（在设置开机需要运行的脚本的时候会用到）

```Java
service storedate /vendor/bin/storedate.sh
    class main
    user root
    group root
    oneshot
    seclabel u:r:init:s0

service setdate /vendor/bin/setdate.sh
    class main
    user root
    group root
    oneshot
    seclabel u:r:init:s0
```

这里定义了两个服务，一个用来存储时间一个用来设置时间。

1. 安装 ko 模块（添加一些 Wi-Fi 蓝牙驱动改的时候会用到）

```Java
on property:persist.vendor.bt_module=sprdbt_tty
    insmod /vendor/lib/modules/uwe5621_bsp_sdio.ko
    insmod /vendor/lib/modules/sprdbt_tty.ko
    insmod /vendor/lib/modules/sprdwl_ng.ko
```

1. 设置一些开机的属性

```Java
    #80 means reserve 8% memory using for high water mark, 1GB DDR x 8% = 80MB
    write /proc/sys/vm/watermark_scale_factor 80
    write /proc/sys/vm/swappiness 100
```

这段代码的作用是通过调整内核参数来优化系统的内存管理策略：

- **保留部分物理内存**：通过设置 `watermark_scale_factor` 为 80，系统将预留大约 8% 的物理内存用于高水位标记（即高优先级保留），这有助于在内存紧张时保持系统的响应性和稳定性。
- **积极使用交换空间**：通过设置 `swappiness` 为 100，系统将最大程度地使用交换空间，以确保物理内存尽可能多地保持可用状态。这有助于在内存使用较高的情况下，避免物理内存耗尽，从而提升系统的稳定性。

### 解析 Service 类型语句 {#解析service类型语句}

`init.rc` 中的 Action 类型语句和 Service 类型语句都有相应的类来进行解析，Action 类型语句采用 ActionParser 来进行解析，Service 类型语句采用 ServiceParser 来进行解析，这里因为主要分析 Zygote，所以只介绍 ServiceParser。

ServiceParser 的实现代码在 `system/core/init/service.cpp` 中，具体内容略

### init 启动 Zygote {#init启动zygote}

上面提到 init 进程在解析 `init.rc` 时，会创建 zygote 进程，它是 Android 系统最重要的进程之一。后续 Android 中的应用进程都是由 zygote 进程 fork 出来的。

因此，zygote 是 Android 系统所有应用的父进程。zygote 进程的实际执行文件并不是 zygote，而是 `/system/bin/app_process`。

源码路径为： `Android/frameworks/base/cmds/app_process/`。　它会调用 `frameworks/base/core/jni/AndroidRuntime.cpp`　提供的接口启动 Java 层的代码　`frameworks/base/core/java/com/android/internal/os/ZygoteInit.java`。至此，我们就进入到了 Java 的世界。

zygote 的主要工作如下：

- 创建 Java 虚拟机 AndroidRuntime
- 通过 AndroidRuntime 启动 ZygoteInit 进入 Java 环境。

ZygoteInit　的主要工作如下：

- 创建 socket 服务，接受 ActivityManagerService 的应用启动请求。
- 加载 Android framework 中的 class、res（drawable、XML 信息、strings）到内存。Android 通过在 zygote 创建的时候加载资源，生成信息链接，再有应用启动，fork 子进程和父进程共享信息，不需要重新加载，同时也共享 VM。
- 启动 SystemServer。
- 监听 socket，当有启动应用请求到达，fork 生成 App 应用进程。

zygote 进程的出现是为了能更快的启动应用。因为在 Android 中，每个应用都有对应一个虚拟机实例（VM）为应用分配不同的内存地址。

如果 Android 系统为每一个应用启动不同的 VM 实例，就会消耗大量的内存以及时间。因此，更好的办法应当是通过创建一个虚拟机进程，由该 VM 进程预加载以及初始化核心库类，然后，由该 VM 进程 Fork 出其他虚拟机进程，这样就能达到代码共享、低内存占用以及最小的启动时间，而这个 VM 进程就是 zygote。

这几个文件仅有的几笔修改都是 amlogic 改动的，我们很少需要修改。

### prop 属性服务 {#prop属性服务}

Windows 平台上有一个注册表管理器，注册表的内容采用键值对的形式来记录用户、软件的一些使用信息。即使系统或者软件重启，其还是能够根据之前注册表中的记录，进行相应的初始化工作。

Android 也提供了一个类似的机制，叫作属性服务。init 进程启动时会启动属性服务，并为其分配内存，用来存储这些属性，如果需要这些属性直接读取就可以了。

```Java
 StartPropertyService(&property_fd);
```

这里启动了熟悉服务，这些属性我们可以在设备开机后使用 `get prop` 来读取到

系统属性分为两种类型：一种是普通属性；还有一种是控制属性，控制属性用来执行一些命令，比如开机的动画就使用了这种属性。因此，handle_property_set 函数分为了两个处理分支，一部分处理控制属性，另一部分用于处理普通属性，这里只分析处理普通属性。

- [属性服务实现分析](https://blog.csdn.net/weixin_45589713/article/details/128875608)

**属性的分类：**

1.ro 开头的系统属性

如果属性名称以“ro.”开头，那么这个属性被视为只读属性。一旦设置，属性值不能改变。重启不会失效，是永恒的固定值，不能修改值；只能刷机改变。

2.persist 开头的系统属性

如果属性名称以“persist.”开头，当设置这个属性时，其值也将写入/data/property。可以修改这种属性，重启后就是修改后的属性。

3.net 开头的系统属性

如果属性名称以“net.”开头，当设置这个属性时，“net.change”属性将会自动设置，以加入到最后修改的属性名。

4. 其他属性：都是临时的存在内存中，重启就失效了。

**属性定义的位置：**

prop 属性的设置有两个地方：一个是配置文件读取的，一个是系统动态获取的

1、在 Android 源码目录下的： `system/core/init/property_service.cpp`  文件中的函数

```Java
    if (!load_properties_from_file("/system/etc/prop.default", nullptr, &properties)) {
        // Try recovery path
        if (!load_properties_from_file("/prop.default", nullptr, &properties)) {
            // Try legacy path
            load_properties_from_file("/default.prop", nullptr, &properties);
        }
    }
```

这里会从 prop.default 里面读取基础属性

`./build/make/core/Makefile` +217

```Java
# prop.default

BUILDINFO_SH := build/make/tools/buildinfo.sh
BUILDINFO_COMMON_SH := build/make/tools/buildinfo_common.sh
POST_PROCESS_PROPS :=$= build/make/tools/post_process_props.py

# Generates a set of sysprops common to all partitions to a file.
# $(1): Partition name
# $(2): Output file name
define generate-common-build-props
        PRODUCT_BRAND="$(PRODUCT_BRAND)" \
        PRODUCT_DEVICE="$(TARGET_DEVICE)" \
        PRODUCT_MANUFACTURER="$(PRODUCT_MANUFACTURER)" \
        PRODUCT_MODEL="$(PRODUCT_MODEL)" \
        PRODUCT_NAME="$(TARGET_PRODUCT)" \
        $(call generate-common-build-props-with-product-vars-set,$(1),$(2))
endef
```

`build/make/tools/buildinfo.sh` 这里面设定了一些基础属性。

`frameworks/base/packages/SettingsProvider/res/values/defaults.xml ` 这里主要用于定义系统设置的默认值。这些默认设置在系统初始化时会被加载，并提供初始的系统配置，确保设备在第一次启动时有合理的设置值。

2. 在 MK 文件中添加

```
device/amlogic/ohm/vendor_prop.mk
PRODUCT_PROPERTY_OVERRIDES += \
    ro.build.software.version=demo_1.0.0 \
    ro.build.version.code.value=1.0.0

PRODUCT_PROPERTY_OVERRIDES += \
    ro.vendor.autoconnectbt.nameprefix=DEMO_REMOTE \
    ro.vendor.need.btsetup=true
```

### init 进程启动总结 {#init进程启动总结}

init 进程启动做了很多的工作，总的来说主要做了以下三件事：

（1）创建和挂载启动所需的文件目录。 

（2）初始化和启动属性服务。 

（3）解析 `init.rc` 配置文件并启动 Zygote 进程。

## 2. Zygote 进程启动过程 {#_2-zygote进程启动过程}

### Zygote 概述 {#zygote概述}

在 Android 系统中，DVM（Dalvik 虚拟机）和 ART、应用程序进程以及运行系统的关键服务的 SystemServer 进程都是由 Zygote 进程来创建的，我们也将它称为孵化器。

它通过 fock（复制进程）的形式来创建应用程序进程和 SystemServer 进程，由于 Zygote 进程在启动时会创建 DVM 或者 ART，因此通过 fock 而创建的应用程序进程和 SystemServer 进程可以在内部获取一个 DVM 或者 ART 的实例副本。

我们已经知道 Zygote 进程是在 init 进程启动时创建的，起初 Zygote 进程的名称并不是叫“zygote”，而是叫“app_process”，这个名称是在 Android.mk 中定义的，Zygote 进程启动后，Linux 系统下的 pctrl 系统会调用 app_process，将其名称换成了“zygote”。

### Zygote 启动脚本 {#zygote启动脚本}

Zygote 的启动也要区分对待，在 `init.rc` 文件中采用了 Import 类型语句来引入 Zygote 启动脚本，这些启动脚本都是由 Android 初始化语言（Android Init Language）来编写的：

```Kotlin
/system/core/rootdir/init.rc
import /init.${ro.zygote}.rc
```

可以看出 `init.rc` 不会直接引入一个固定的文件，而是根据属性 ro.zygote 的内容来引入不同的文件。

根据系统属性 ro.zygote 的具体值，加载不同的描述 Zygote 的 rc 脚本。譬如 firely rk3399 包含的文件：

```Bash
init.zygote32.rc
init.zygote32_64.rc
init.zygote64.rc
init.zygote64_32.rc
```

这些 Zygote 启动脚本都放在 `system/core/rootdir` 目录中

以 init.zygote64.rc 为例，相关脚本如下：

```Bash
service zygote /system/bin/app_process64 -Xzygote /system/bin --zygote --start-system-server
    class main
    priority -20
    user root
    group root readproc
    socket zygote stream 660 root system
    onrestart write /sys/android_power/request_state wake
    onrestart write /sys/power/state on
    onrestart restart audioserver
    onrestart restart cameraserver
    onrestart restart media
    onrestart restart netd
    onrestart restart wificond
    writepid /dev/cpuset/foreground/tasks
```

从路径来看，Zygote 所在的应用程序名称叫"app_process64",

- zygote 就是 service 的名称
- `/system/bin/app_process64`  应用程序路径，即 Zygote 所在的应用进程
- -Xzygote /system/bin --zygote --start-system-server 为传递给 app_process 的参数，后面的分析会看到参数--zygote 被 app_process 用来启动 Zygote 的选项， --start-system-server 会被作为参数传递给 Zygote 的 ZygoteInit.

可以简单地用下面这幅图描述 Zygote 的启动

![init 解析启动脚本并执行 Zygote](Android系统启动流程.assets/17271419171292.png)

### Zygote 启动时做了什么？ {#zygote启动时做了什么}

Zygote 启动主要经历了两部分：

- native 世界
- Java 世界

#### native 世界 {#native世界}

从 Zygote 的 rc 脚本我们知道，Zygote 是通过 app_process 启动，入口就是 app_process 的 main 函数

 frameworks/base/cmds/app_process/app_main.cpp

简单来说，Zygote 在 native 世界做的主要是以下几步：

- 启动 Android 虚拟机
- 注册 Android 的 JNI 函数
- 进入 Java 世界

```C
int main(int argc, char* const argv[])
{
    AppRuntime runtime(argv[0], computeArgBlockSize(argc, argv));

    // Parse runtime arguments.  Stop at first unrecognized option.
    bool zygote = false;
    bool startSystemServer = false;
    bool application = false;
    String8 niceName;
    String8 className;
   
    ++i;  // Skip unused "parent dir" argument.
    while (i < argc) {
        const char* arg = argv[i++];
        if (strcmp(arg, "--zygote") == 0) {
            zygote = true;
            niceName = ZYGOTE_NICE_NAME;
        } else if (strcmp(arg, "--start-system-server") == 0) {
            startSystemServer = true;
        } else if (strcmp(arg, "--application") == 0) {
            application = true;
        } else if (strncmp(arg, "--nice-name=", 12) == 0) {
            niceName.setTo(arg + 12);
        } else if (strncmp(arg, "--", 2) != 0) {
            className.setTo(arg);
            break;
        } else {
            --i;
            break;
        }
    }

    if (zygote) {
        runtime.start("com.android.internal.os.ZygoteInit", args, zygote);
    } else if (className) {
        runtime.start("com.android.internal.os.RuntimeInit", args, zygote);
    } else {
        
    }
    
```

这里有 3 点，

1. 创建了 AndroidRuntime 对象，这里面主要的动作就是**启动虚拟机**
2. 解析传进来的参数。这个场景中--zygote 指定了 app_process 接下来将启动"ZygoteInit",  并传入-start-system-server
3. 在虚拟机中运行 ZygoteInit，ZygoteInit 是 Java 写的，即这一步 **Zygote 就从 native 世界进入到了 Java 世界**

#### Java 世界 {#java世界}

为 ZygoteInit 的 main 方法是由 Java 语言编写的，当前的运行逻辑在 Native 中，这就需要通过 JNI 来调用 Java。这样 Zygote 就从 Native 层进入了 Java 框架层。

Zygote 的 Java 世界入口是 ZygoteInit 的 main 函数

`frameworks/base/core/java/com/android/internal/os/ZygoteInit.java`

```C
 public static void main(String argv[]) {
            zygoteServer.registerServerSocket(socketName);   
            // In some configurations, we avoid preloading resources and classes eagerly.
            // In such cases, we will preload things prior to our first fork.
            if (!enableLazyPreload) {
                preload(bootTimingsTraceLog);  //预加载各类资源
            } else {
                Zygote.resetNicePriority();
            }

           if (startSystemServer) {
                Runnable r = forkSystemServer(abiList, socketName, zygoteServer);

                // {@code r == null} in the parent (zygote) process, and {@code r != null} in the
                // child (system_server) process.
                if (r != null) {
                    r.run();
                    return;
                }
            }

            caller = zygoteServer.runSelectLoop(abiList);
}
```

ZygoteInit 的主函数主要完成几件事情：

- 注册一个 socket Zygote 作为孵化器，跟其他进程间的通讯不是通过 binder 而是通过 socket。一旦有新进程需要运行，系统（ ActivityManagerService 的应用启动请求）会通过这个 Socket（完整的名称为 ANDROID_SOCKET_zygote）跟 Zygote 通讯，由 zygote 完成进程孵化过程
- 预加载各类资源 函数 preload 用于加载虚拟机运行时所需的各类资源。加载 Android framework 中的 class、res（drawable、XML 信息、strings）到内存。Android 通过在 zygote 创建的时候加载资源，生成信息链接，再有应用启动，fork 子进程和父进程共享信息，不需要重新加载，同时也共享 VM。
- 启动 System Server，监听 socket，当有启动应用请求到达，fork 生成 App 应用进程。
- 进入 Loop 循环

#### 其他问题

**为何用 socket 而不是 binder**

Zygote 是通过 fork 来创建新进程的，而 binder 是多线程的，有可能造成死锁。

在 POSIX 标准中，fork 的行为是这样的：复制整个用户空间的数据（通常使用 copy-on-write 的策略，所以可以实现的速度很快）以及所有系统对象，然后仅复制当前线程到子进程。这里：所有父进程中别的线程，到了子进程中都是突然蒸发掉的。

假如父进程在获取到锁的情况下，fork 了一个子进程。子进程的内存中，这个锁的状态是上锁状态。子进程仅运行了 fork 所在的这个线程，其它线程没有运行，当它尝试获取锁时，就发生了死锁

**为何要通过 Zygote 来孵化程序，而不是由其他进程直接创建**

主要有两个好处：

- 缩短应用的启动时间 因为在 Android 中，每个应用都有对应一个虚拟机实例（VM）为应用分配不同的内存地址。如果 Android 系统为每一个应用启动不同的 VM 实例，就会消耗大量的内存以及时间。因此，更好的办法应当是通过创建一个虚拟机进程，由该 VM 进程预加载以及初始化核心库类，然后，由该 VM 进程 Fork 出其他虚拟机进程，这样就能达到代码共享、低内存占用以及最小的启动时间，而这个 VM 进程就是 zygote。
- 优化共享内存 所有虚拟机都是从 Zygote fork 出来的，所以特么能够享受到由内核实现的内存共享的优势。比如 Zygote 预加载的各类资源，比如 theme 主题图片，所有的进程都是共享的，在物理内存中只需要保存一份。

## 3. system_server 进程启动 {#_3-sysytem-server进程启动}

与 Zygote 进程一样，SystemServer 进程同样是 Android 系统中最重要的进程之一。

源码路径为： `Android/frameworks/base/services/java/com/android/server/SystemServer.java`。

在 Android 系统中大约有 80 个系统服务，都是由 `SystemServer` 进程来创建的。作为一个应用开发者来说，需要特别熟悉的大概有这么四个： `ActivityManagerService`、`WindowManagerService`、`PackageManagerService` 和 `InputManagerService`，也就是我们常说的 `AMS`、`WMS`、`PMS` 和 `IMS`。

系统服务启动后都会交给 `ServiceManager` 来管理，即像 `AMS`、`WMS`、`PMS` 等服务，是在 `System_Server` 进程里的（创建的），但是却交给了 `ServiceManager` 去管理。

SystemServer 进程被创建后，主要做了如下工作：

（1）启动 Binder 线程池，这样就可以与其他进程进行通信。

（2）创建 SystemServiceManager，其用于对系统的服务进行创建、启动和生命周期管理。

（3）启动各种系统服务

## 4. Launcher 启动过程 {#_4-launcher启动过程}

### Launcher 概述 {#launcher概述}

系统启动的最后一步是启动一个应用程序用来显示系统中已经安装的应用程序，这个应用程序就叫作 Launcher。Launcher 在启动过程中会请求 PackageManagerService 返回系统中已经安装的应用程序的信息，并将这些信息封装成一个快捷图标列表显示在系统屏幕上，这样用户可以通过点击这些快捷图标来启动相应的应用程序。

通俗来讲 Launcher 就是 Android 系统的桌面，它的作用主要有以下两点：

（1）作为 Android 系统的启动器，用于启动应用程序。

（2）作为 Android 系统的桌面，用于显示和管理应用程序的快捷图标或者其他桌面组件。

Launcher 的启动比较复杂，而且不同版本的 Android 系统启动逻辑可能也不太一样，所以这里就不具体讨论，后续再专门讨论。但我们可以大概说明一下启动的策略。

我们知道 `SystemServer` 进程再启动的过程中会启动 `PackageManagerService`，`PackageManagerService` 启动后会将系统中的应用程序安装完成。

`SystemServer` 启动完所有的服务后，会调用各服务的 `service.systemReady(…)`。`Launcher` 的启动逻辑就在 `ActivityManagerService.systemReady()` 中。

Launcher 的 AndroidManifest 文件中 intent-filter 会设置 `android.intent.category.HOME` 属性这个这个 app 的 Activity 就成为了主 Activity。

从而 AMS 的 startHomeActivityLocked 方法将 Launcher 放入 HomeStack 中，HomeStack 是在 ActivityStackSupervisor 中定义的用于存储 Launcher 的变量。

接着调用 startActivityLocked 方 法 来 启 动 Launcher，剩余的过程会和 Activity 的启动过程类似。

最终进入 Launcher 的 onCreate 方法中，到这里 Launcher 就完成了启动。

### Launcher 启动过程介绍 {#launcher启动过程介绍}

SystemServer 进程在启动过程中会启动 PackageManagerService，PackageManagerService 启动后会将系统中的应用程序安装完成。在此前已经启动的 AMS 会将 Launcher 启动起来。

![从系统就绪回调到桌面 Activity 的调用链](Android系统启动流程.assets/17271419171293.png)

在上图中关注➕“launcher 启动”部分即可。同时，下面的图是开机启动流程分析 持续迭代的效果

主要做了四件事

1.   PID->ProcessRecord
2.    thread->注册 app 记录
3.    thread 与 PID 绑定
4.    call mStackSupervisor.attachApplicationLocked->realStartActivityLocked

### Launcher 中应用图标显示过程 {#launcher中应用图标显示过程}

Launcher 完成启动后会做很多的工作，作为桌面它会显示应用程序图标，这与应用程序开发有所关联，应用程序图标是用户进入应用程序的入口，因此我们有必要了解 Launcher 是如何显示应用程序图标的。

这部分的逻辑尚未来得及研究

## 5. Android 系统启动流程 {#_5-android系统启动流程}

![Bootloader、内核、系统服务和桌面的分层关系](Android系统启动流程.assets/17271419171294.png)

1. 启动电源以及系统启动
当电源按下时引导芯片代码从预定义的地方（固化再 ROM）开始执行。加载引导程序 BootLoader 到 RAM 中，然后执行。
2. 引导程序 BootLoader
引导程序 BootLoader 是再 Android 操作系统开始运行前的一个小程序，它的主要作用是把系统 OS 拉起来并运行。
3. Linux 内核启动
当内核启动时，设置缓存、被保护存储器、计划列表、加载驱动。在内核完成系统设置后，它首先在系统文件中寻找 `init.rc` 文件，并启动 init 进程。
4. init 进程启动
init 进程做的工作比较多，主要用来初始化和启动属性服务，也用来启动 Zygote 进程。
5. Zygote 进程启动
创建 Java 虚拟机并为 Java 虚拟机注册 JNI 方法，创建服务器端 Socket，启动 SystemServer 进程。
6. SystemServer 进程启动
启动 Binder 线程池和 SystemServiceManager，并且启动各种服务。
7. Launcher 启动
被 SystemServer 进程启动的 AMS 会启动 Launcher，Launcher 启动后会将已安装应用的快捷图标显示到界面上。

Launcher 启动完成之后，开机动画会退出，这样给用户的体验就是开机后，就直接进入到桌面了。

## 6. 其他知识

### 比较 build 相关的文件变更 {#比较build-相关的文件变更}

由于有些情况下无法避免与 build 相关的文件变更，AOSP 添加了 build diff 工具 `target_files_diff.py`，可用于比较两个文件包。该工具会在两个 build 之间执行递归 diff，从而排除常见的 build 相关文件变更，例如：

- 构建输出中的预期变更（例如，由于版本号变更所导致）。
- 由于当前构建系统中的已知问题所导致的变更。

若要使用 build diff 工具，请运行以下命令：

### 使用 `target_files_diff.py` 比较目标文件包

`target_files_diff.py` 脚本用于比较两个提取的目标文件包（target-files.zip）。根据你的命令输出信息，需要先将这两个 ZIP 文件提取到目录中，然后再进行比较。以下是具体步骤：

1. 提取目标文件包

假设你有两个目标文件包：`origin-ota.zip` 和 `new-ota.zip`。你需要先将它们提取到两个不同的目录中。

```Bash
mkdir origin-ota
mkdir new-ota
unzip origin-ota.zip -d origin-ota
unzip new-ota.zip -d new-ota
```

1. 运行比较脚本

一旦文件包被提取，你可以运行 `target_files_diff.py` 进行比较，并指定输出目录。

```Bash
python ./build/make/tools/releasetools/target_files_diff.py \
    origin-ota \
    new-ota \
    --output chafen/
```