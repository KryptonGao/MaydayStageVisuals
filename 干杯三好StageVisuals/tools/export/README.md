# 《干杯》舞台视频导出

成片和两张 PNG 封面都放在本工程的 `导出` 目录。成片长 4 分 49.10 秒，共 17,346 帧，画面为 1920 × 1080、60 fps、H.264、BT.709，声音来自本地 `干杯.mp3`，编码为 44.1 kHz 立体声 AAC。

## 渲染

在本工程根目录运行以下命令。需要 Node.js 22 或更高版本、支持 WebGL 2 浮点渲染的 Chrome、含 libx264 和 aac_at 的 macOS 版 FFmpeg，以及思源黑体 Bold。字体默认为 `~/Library/Fonts/SourceHanSansSC-Bold-2.otf`，可用环境变量 `HAN_BOLD` 指向其他副本。Chrome 可执行文件路径可用 `CHROME` 指定。

```sh
npm ci --prefix tools/export
node tools/export/render.mjs
```

如已存在同名成片，脚本会停止。可以指定新文件名，也可以附加起始帧和结束帧，导出小段试片。帧号从零开始，不含结束帧。

```sh
node tools/export/render.mjs "导出/干杯试片.mp4" 13200 13500
```

脚本按帧号采样工程的舞台画面，跳过网页封面与播放器控件。`cues.mjs` 从本地 `干杯.lrc` 读取 63 句唱词，按录音调整起唱时间，并在间奏和尾奏共清屏 4 次。`frames.js` 将歌词直接合入视频，左右两列中心分别位于 x=66 和 x=1854，顶边约为 y=46。汉字字号 46 px，纵向步进 48 px，词组之间多留 10 px。英文整句使用 44 px 字号，顺时针旋转 90°。每句到点直接切换。

## 校验

Python 需要 numpy 和 playwright，系统需安装 FFmpeg 和 ffprobe。第一条命令单独检查字幕。第二条检查默认文件名的完整视频、音画同步、逐帧字幕和两张封面。

```sh
python3 tools/export/verify.py --lyrics-only
python3 tools/export/verify.py
```

横版和竖版封面分别为 1920 × 1080、1080 × 1920。两图使用内置 imagegen 分别构图，详见[封面提示词](./封面提示词.txt)。
