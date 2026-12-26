# 盛夏光年（绿版）导出

在作品根目录执行以下命令。输出放在本项目的 `导出/` 目录。成片与横竖封面各自独立，视频从舞台第一帧开始，保留完整尾奏。

```sh
node tools/export/render.mjs
python3 tools/covers.py
python3 tools/export/verify.py
```

本次使用 macOS、Node.js 24、Chrome、FFmpeg（libx264 和 aac_at）、ffprobe、Python 3、NumPy 与 Playwright。视频脚本默认使用本机的 `~/Library/Fonts/SourceHanSansSC-Bold-2.otf`，可设置环境变量 `HAN_BOLD` 和 `CHROME` 指定字体与浏览器路径。封面脚本使用系统安装的 Google Chrome。

- 视频脚本按绝对帧号除以 60 取样 WebGL 场景，共 9,761 帧。MP4 使用 1920×1080、60 fps、H.264 High、BT.709 和立体声 AAC，声音来自 `盛夏光年-舞台版.flac`。
- [cues.mjs](./cues.mjs) 复用舞台版 `lyrics.js` 的 24 句唱词，按人声重新定时，含 7 个清屏点。重复唱词连续显示。导出时间独立于网页播放器。
- [frames.js](./frames.js) 将思源黑体 Bold 以 4 倍分辨率栅格化，再缩小合成到两侧。两列的中心为 x=66 和 x=1854，顶边约 y=46。中文 46 px，每字占 48 px。英文 44 px，整句顺时针旋转 90°。字幕在最近一帧直接切换。
- [covers.py](../covers.py) 以原有笔画与星球场景生成横版 1920×1080、竖版 1080×1920 两张 PNG。重新执行会更新同名封面。
- [verify.py](./verify.py) 检查默认文件名的两张封面、成片每帧的显示时间戳、音轨同步和左右字幕的字形及位置。

视频脚本保留已存在的同名成片。需要试片时，可以另给输出路径、起始帧和结束帧，帧号从零起算，结束帧不包含在内。例如以下命令导出第 86 秒至第 89 秒的高亮段。

```sh
node tools/export/render.mjs "导出/高亮段试片.mp4" 5160 5340
```
