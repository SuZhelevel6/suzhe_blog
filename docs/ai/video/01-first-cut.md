---
title: 先让句号跑起来，两个文件做出第一个 MP4
description: 用 Python 画出 60 帧，交给 FFmpeg 编码，再用 Dance 检查接缝。附能独立运行的完整代码和透明素材。
date: 2026-12-26T23:16:05+08:00
book: /ai/vibe-motion
chapter: 1
tags: [AI, AI 视频创作, Vibe Motion, Python, FFmpeg]
---

# 先让句号跑起来，两个文件做出第一个 MP4

<script setup>
import { withBase } from 'vitepress'
</script>

这章有个地方可能跟想象中不太一样。先不用 AI。

我让 AI 帮忙改 Android 代码，有个好处。我大致知道这个需求要改哪儿，能自己编译，编完能在手机上点几下。轮到做视频，第一步得先把这点本事找回来。

拿片尾的红色句号做个缩小版。等一会儿，跑一段弧线，停在字后面。把最难的那只老鼠先拿掉，看程序还能不能跑。

![教学样片从左到右是第 9、24、39、59 帧。红点出发、走到弧线中间、到达、停住](./assets/first.webp)

这张图是下面的程序真的跑完后，用 Dance 的脚本从 MP4 里抽出来的。目标是 **960 × 540，30 fps，2 秒，无声**。正片里的句点从右边飞来，这里特意从左边起步，方便观察从 0 到 1 的进度。

## 搭一个能重跑的目录 {#first-run}

准备 Python、FFmpeg 和一个空目录。FFmpeg 的发行包里要有 `ffprobe` 和 `libx264`。我用的是 macOS、Python 3.9.6、Pillow 11.3.0、NumPy 2.0.2、FFmpeg 9.0.2。下面把依赖固定下来，建议新装环境选 Python 3.11 或 3.12。NumPy 留给下一章分析音乐，画这个片尾只用 Pillow。

没有装好的话，从 [Python](https://www.python.org/downloads/)、[FFmpeg](https://ffmpeg.org/download.html) 和 [Git](https://git-scm.com/downloads) 取适合自己系统的版本。Git 到取 Dance 那一步才需要。下面是 macOS 或 Linux 终端命令。

```bash
mkdir almost-lab
cd almost-lab
python3 --version
ffmpeg -version
ffprobe -version
ffmpeg -hide_banner -encoders | grep libx264

python3 -m venv .venv
source .venv/bin/activate
python -m pip install "Pillow==11.3.0" "numpy==2.0.2"
python -c "import PIL, numpy; print(PIL.__version__, numpy.__version__)"
```

最后一行应当打印 `11.3.0 2.0.2`。关了终端再来，回到这个目录，重新执行 `source .venv/bin/activate`。

Windows 用 PowerShell 时，建环境可用 `py -3.12 -m venv .venv`。后面的 `python` 换成 `.\.venv\Scripts\python.exe`，这样可以跳过激活脚本。查编码器用 `ffmpeg -hide_banner -encoders | Select-String libx264`。本文实跑的是上面的 macOS 路径。

把 <a :href="withBase('/ai-video/first.py')" download="first.py">first.py</a> 放在 `almost-lab` 里，执行下面这句就能出片。

```bash
python first.py
```

打开当前目录的 `first.mp4`。应该看到米色的字和一个小红点。把成品改名为 `plain.mp4`，再下载 <a :href="withBase('/ai-video/mouse.webp')" download="mouse.webp">mouse.webp</a> 放在脚本旁边，原样再执行一次。现在右边多了一只老鼠。这是用本片模型给教程另渲染的透明图，下载时保留原文件名。

特意分两次的好处是，第一次失败就只查画布和编码器。第一次成功，第二次老鼠没出来，再查文件和透明通道。不要一上来就把整套三维工程装进电脑。

## 写一个随便从哪一帧都能开始的函数 {#draw}

这里是下载文件的完整内容。可以直接复制保存为 `first.py`。

<<< ../../public/ai-video/first.py

拿 `draw(24)` 算一遍。帧号从 0 开始，`24 / 30 = 0.8` 秒。我们规定第 9 帧开始动，第 39 帧到达。所以这会儿它只走了 `(24 − 9) / (39 − 9) = 0.5`。

程序里有三种很容易写混的数。

| 表达式 | 第 24 帧 | 换一个需求时改哪里 |
| --- | --- | --- |
| `f / FPS` | 0.8 秒 | 片子现在放到哪儿 |
| `t` | 0.5 | 在这次动作里走了多久，由 9 和 39 决定 |
| `3 * t**2 - 2 * t**3` | 0.5 | 横向距离走了多少，由运动曲线决定 |

巧了，最后两个数一样。再试第 15 帧。时间走了 20%，横向距离才走了 10.4%。起步慢，到中间快一点。纵坐标单独用 `4t(1−t)`，起点和终点是 0，中间恰好是 1。Pillow 画布原点在左上，`y` 加 56，红点就从字底下绕过去了。

终点为什么专门调了一次 `textlength()`？把 `Almost` 改成 `Hi` 就知道了。文字变短，句号应该跟着它回来。源码里量的是排字前进距离，斜体最右边的笔画可能伸出去。到真正做片尾的时候，这个差别还真得管。

这几行也解释了素材怎么加进画面。先画背景，把带透明度的图贴上去，画字，最后画点。`image.paste(toy, (513, 148), toy)` 的第三个参数拿素材自己的透明通道当遮罩。去掉它试一下透明区域。当前示例的默认英文字体未必有中文字形，想换中文可以在旁边放一份自己有权使用的字体，改用 `ImageFont.truetype("your-font.ttf", 106)`。

现在即使没算前 23 帧，也能直接看第 24 帧。

```bash
python -c "from first import draw; draw(24).save('f24.png')"
```

这点比播放起来更重要。想改一个镜头，改完能马上看到那一帧。后来我们做 4K 片子，靠的还是这个办法。

## 怎么变成能播放的文件 {#pipe}

`draw` 返回的是一张 RGB 图片。`tobytes()` 把它按行排成字节，`960 × 540 × 3 = 1,555,200` 字节正好一帧。`Popen` 开一个 FFmpeg 子进程，Python 朝它的标准输入写 60 份。退出 `with` 时代码关管道、等编码器收尾。

这一串字节里，既没写「我有多宽」，也没写「上一帧结束了」。所以 [rawvideo 输入](https://ffmpeg.org/ffmpeg-formats.html#rawvideo)前面要讲清楚尺寸、像素格式、帧率。把 `rgb24` 换成 `rgba` 却不改画布，FFmpeg 就会按每像素 4 字节去找下一帧的开头。花屏的时候先想这件事。

`libx264` 把画面编码成 H.264，`yuv420p` 是这里选的输出像素格式，MP4 负责把编码后的数据、时序和索引装起来。`+faststart` 把索引等元数据移到文件前部，适合网页渐进播放。`-n` 拒绝覆盖已有文件。

用 [ffprobe](https://ffmpeg.org/ffprobe.html) 复查，别只看播放器上显示的整数秒。

```bash
ffprobe -v error -select_streams v:0 -count_frames -show_entries stream=codec_name,width,height,pix_fmt,r_frame_rate,nb_read_frames,duration -of default=nw=1 first.mp4
```

在这次实跑结果里，`codec_name=h264`，`pix_fmt=yuv420p`，`r_frame_rate=30/1`，`nb_read_frames=60`，`duration=2.000000`。最后一帧是 F59，它从第 1.967 秒左右一直展示到第 2 秒。

## 现在把 Dance 请进来 {#install-dance}

[这个版本的 Dance](https://github.com/vibe-motion/dance/tree/11986f6fd1e746648b86e226799c5c121062b3d6) 可以不做全局安装。我们只需要其中的说明、参考文档和脚本。还在 `almost-lab` 下执行，下面这组命令使用 Git 的稀疏检出，工作区不带默认音乐。

```bash
git clone --depth 1 --filter=blob:none --no-checkout https://github.com/vibe-motion/dance.git
cd dance
git sparse-checkout init --cone
git sparse-checkout set scripts references agents
git fetch --depth 1 --filter=blob:none origin 11986f6fd1e746648b86e226799c5c121062b3d6
git checkout --detach 11986f6fd1e746648b86e226799c5c121062b3d6
git rev-parse HEAD
cd ..
```

最后核对提交号。进 `dance` 看文件，`SKILL.md` 是流程，`references/direction.md` 和 `references/effects.md` 讨论编排和效果，`agents/` 放智能体相关配置。实际能从命令行调用的脚本在 `scripts/`。`default_bgm.py` 处理默认音乐，本次没用。

这里没有要启动的网页服务。编程助手能读这个目录，就可以让它先读 `dance/SKILL.md`，把你要做的画幅、配乐来源和交付物单独写清楚。有些默认值跟我们的需求不同，比如这里我们要横屏。没有智能体也没关系，两个检查命令自己敲就行。

```bash
python dance/scripts/seams.py first.mp4 9 24 39 59 --board -o result.png
python dance/scripts/seams.py first.mp4 39 -o pair.png
```

第一张就是开头的四格图。第二张有三格。打开 [seams.py 的 `sheet()`](https://github.com/vibe-motion/dance/blob/11986f6fd1e746648b86e226799c5c121062b3d6/scripts/seams.py)，左边是 F38，右边是 F39，中间把两张按 50% 叠起来。句点快停住了，重影应该很轻。把 39 改成 24，再对比一次。

`--board` 回答整段画面变化够不够，去掉它回答接缝两边有没有跳。这是写教程时补跑的练习。做正片时另外写了检查脚本，[第 6 章](./06-review.md#measure)能看到两种办法各自漏掉了什么。

## 让自己的版本故意出一次错 {#first-error}

把 `FPS` 改为 60，先别动 9 和 39。输出还是两秒，红点却在 0.65 秒就到了。总帧数随帧率翻倍，动作里的两个常量没跟着变。

想让它继续从 0.3 秒走到 1.3 秒，可以把写死的区间换成下面三行，放在 `draw` 里替换原来的 `t = ...`。

```python
start = round(0.3 * FPS)
end_frame = round(1.3 * FPS)
t = min(1, max(0, (f - start) / (end_frame - start)))
```

还有几个我会按顺序查的地方。

- 找不到 `ffmpeg`，在**运行脚本的同一个终端**试 `ffmpeg -version`。Python 的虚拟环境不会顺便装好它。
- 提示 `Unknown encoder 'libx264'`，先核对前面的编码器列表。只有解码器也能看 H.264，但做不出这个文件。
- 提示输出已存在，先给旧版改名。过两天做对照会很庆幸当时留着。
- 播放器里时间对，实际读不满 60 帧，跑 `ffmpeg -v error -xerror -i first.mp4 -f null -` 看能否完整解码。
- 只想查动作，先把 F9、F24、F39 三张静帧排在一起。三张都错，先别调编码器。

有了第一条视频，问题就变了。这个红点是我自己规定第 9 帧起步的。换一段我第一次听的音乐，怎么知道该在第几帧让老鼠跳起来？
