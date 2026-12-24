# 五月天组曲视频导出

[导出文件夹](../../导出) 中的 MP4 已烧录双侧歌词，可以直接播放。横竖两张 PNG 分别使用 16∶9 和 9∶16 的构图。封面单独提供，不占用正片时长。原有 HTML 播放器沿用自己的字幕设置。

## 重新导出

在工程根目录执行以下命令。同名成片与封面会被替换。可用 `--output` 给视频指定另一个 MP4 路径。

```bash
python3 assets/export/render.py
python3 assets/export/covers.py
```

本机使用 macOS、思源黑体简体中文 Bold（SourceHanSansSC-Bold）、FFmpeg（含 libx264）、Python 3 及 Playwright Chromium 和 websockets。渲染进程只通过本机回环地址传输未压缩的画面。

## 调整字幕

[字幕代码](captions.js) 中的 `timings` 按 [歌词表](../timing.js) 的 21 句顺序记录校准后的起止秒数，按 60 帧每秒就近取整。每句从起始帧出现，在结束帧消失。中文按 46 像素字号、48 像素字距直立排版。英文词组用 44 像素字号，顺时针转 90 度。两侧共用同一份透明字图。

如需查看某个时间点的静帧，以下命令把 PNG 放入工程的 `预览` 目录。时间单位为秒。

```bash
python3 assets/export/render.py --stills 23.5 46.5 119.7 --output 预览/样片.mp4
```

[舞台渲染](stage.html) 使用工程中的布景、五球、动作和场景代码，按每帧的绝对时间绘制，音源取自 [组曲混音](../medley.mp3)。[封面构图](covers.js) 中分别设置了横版与竖版的角色位置和标题排版。
