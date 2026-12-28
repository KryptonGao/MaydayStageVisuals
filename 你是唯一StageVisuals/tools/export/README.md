# 《你是唯一》导出

成片和两张 PNG 封面保存在本作品的 `导出/` 目录。视频使用工程的 WebGL 画面和完整的 [原始音轨](../../你是唯一.mp3)，保留前奏和尾奏。封面独立交付，不占用视频帧。

| 文件 | 规格 |
| --- | --- |
| 你是唯一 - 五月天 - 1080p60 - 双侧字幕.mp4 | 1920×1080，恒定 60 fps，12,979 帧，H.264 High，BT.709，AAC 立体声 44.1 kHz |
| 你是唯一-横版封面.png | 1920×1080，单行手写歌名 |
| 你是唯一-竖版封面.png | 1080×1920，分两行排列歌名 |

## 重新导出

在本作品根目录运行。当前环境使用 macOS、Node.js 24、Chrome、FFmpeg（libx264 和 aac_at）和思源黑体 Bold。校验另需 ffprobe、Python 3、NumPy 和 Playwright。

```sh
node tools/export/render.mjs
node tools/export/covers.mjs
python3 -B tools/export/verify.py
```

`CHROME` 和 `HAN_BOLD` 可指定浏览器可执行文件与字体文件。默认读取系统安装的 Google Chrome 和 `~/Library/Fonts/SourceHanSansSC-Bold-2.otf`。

视频脚本会保留已存在的同名文件。可指定新路径及帧号范围，首帧从 0 开始，结束帧不包含在内。下例导出第 14 秒至第 19 秒的试片。封面脚本默认更新两张同名 PNG，接受一个可选的输出目录。

```sh
node tools/export/render.mjs "导出/第一句试片.mp4" 840 1140
```

## 制作与校验

- [timing.js](timing.js) 沿用 [cues.js](../../cues.js) 中的 26 句歌词。按原曲人声校准起句，在 69.72、135.90、207.05 秒清屏。换句和清屏均取最近一帧直接切换。网页播放器的字幕逻辑保持不变。
- [frames.js](frames.js) 以帧号除以 60 作为舞台时间，在两侧合成相同的字幕。思源黑体 Bold 700，纯白，轻黑描边和柔和投影。文字中心距左右边缘各 66 px，顶部约 46 px。中文 46 px 直排，每字占 48 px。英文按 44 px 顺时针旋转 90°。本曲唱词全部为中文。
- [covers.mjs](covers.mjs) 使用原有的星光粒子场和 [歌名字形](../../title.svg)，以两倍尺寸渲染后输出。竖版将「你是」和「唯一」分别排成一行。
- [verify.py](verify.py) 检查视频时间戳与色彩标记、双声道与原曲的同步、淡入淡出之间的黑帧与重复帧、逐帧双侧字幕字形与位置，以及两张封面的尺寸。
