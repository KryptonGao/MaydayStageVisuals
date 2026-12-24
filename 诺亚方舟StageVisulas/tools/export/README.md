# 《诺亚方舟》视频及封面

从项目根目录执行以下命令。视频和封面各自读取原项目的 WebGL 场景，网页播放器、原曲和原始 LRC 均保留。

## 导出视频

```sh
caffeinate -i node tools/export/render.mjs
```

使用本机 Chrome、Node.js 24 和带 libx264 的 FFmpeg。可用环境变量 `CHROME` 指定 Chrome 可执行文件，`HAN_BOLD` 指定思源黑体 SC Bold 字体文件。脚本遇到同名视频会停止，可用第一个参数指定新路径。导出短片时，第二、三个参数分别为首帧和结束帧，结束帧不包含在内。例如，下面的片段覆盖 02:50.60 的字幕直切。

```sh
node tools/export/render.mjs .export/分句测试.mp4 10140 10320
```

全长 344.55 秒，共 20,673 帧。舞台以绝对帧号除以 60 求取时间，按 1920×1080 渲染，使用 BT.709、H.264 High、AAC 立体声。成片内含双侧字幕，播放器无需外挂歌词。

## 字幕

`cues.mjs` 引用原始 LRC 的演唱部分。`starts` 对应 50 句原词的人声起点，单位为秒。`splits` 的键是从零开始的原词序号，值为前半句汉字数和后半句开始时间。完整导出时会另存分成 60 句的 LRC，两个空时间点用于清除字幕。只在核对起唱时间时分离了人声，视频音轨取自原始 MP3。

`frames.js` 按 4 倍分辨率绘制一列歌词，再缩小至原尺寸并同时合成到两侧。中心横坐标为 66 和 1854 像素，顶部约 46 像素，中文字号 46 像素，纵向步长 48 像素，英文按 44 像素整句顺时针旋转。切换时刻取最近的视频帧。

## 封面和校验

```sh
node tools/export/covers.cjs
python3 tools/export/verify.py
```

封面脚本依赖 Node.js 的 `playwright-core`，可通过 `NODE_PATH` 指向已安装该模块的目录。横竖版分别用 16∶9 和 9∶16 视角渲染。校验脚本使用 ffprobe、FFmpeg、Python 的 NumPy 和 Playwright 以及本机 Chrome，检查默认文件名的成片。它会核对歌词文本、左右换句帧、视频时间戳、音轨与原曲的相关性以及封面尺寸。
