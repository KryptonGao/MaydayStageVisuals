# 《棠棣赋》视频导出

成片和两张封面保存在项目的「导出」目录。视频采用 1920×1080、恒定 60 fps、H.264 High、BT.709 和 AAC 立体声，保留项目 MP3 的完整 221 秒。全片按帧序号渲染，共 13,260 帧。

导出时，片头题字和三维场景保持原尺寸，中央动态歌词等比缩至 90%。两侧各叠加一列相同的纯白歌词，中心位于 x = 66 和 1854，距顶部约 46 px。思源黑体 Bold 字重 700，中文字号 46 px、字距按每格 48 px 设置。英文按 44 px 整句顺时针旋转 90°。原词均为中文。

字幕取自 `lyrics.js`，沿用 `player.js` 的 0.21 秒起唱校准，切换时取最接近的整帧。空行按原时刻清屏。新增字幕直接写入视频，网页播放器保持原样。

## 重新渲染

在项目根目录运行。需要 Node.js 22 或更新版本、桌面版 Chrome、带 libx264 和 AAC 编码器的 FFmpeg，以及思源黑体 Bold。默认使用 macOS 上的 Chrome 和 `~/Library/Fonts/SourceHanSansSC-Bold-2.otf`。可以用环境变量 `CHROME` 和 `HAN_BOLD` 指定其他路径。

```sh
node tools/export/render.mjs
```

同名成片已存在时，脚本会停止。可另指定文件名，或在文件名后附起始帧和结束帧，结束帧不计入试片。

```sh
node tools/export/render.mjs "导出/棠棣赋-副歌试片.mp4" 9570 9750
```

## 检查成片

安装 Python 的 numpy、playwright 和命令行工具 ffprobe 后，可对默认文件运行以下检查。脚本比对 LRC 歌词和时间、每帧双侧字形、视频时间戳、音频波形与两张 PNG 封面的尺寸。

```sh
python3 tools/export/verify.py
```

横竖封面分别构图，详见[封面提示词](./封面提示词.txt)。
