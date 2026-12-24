# 《罗密欧与茱丽叶》离线导出

在项目根目录执行以下命令。需要 Node.js 22 以上、Chrome、macOS 版 FFmpeg（含 libx264 和 aac_at）以及思源黑体 Bold。字体默认读取 ~/Library/Fonts/SourceHanSansSC-Bold-2.otf，可用 HAN_BOLD 变量指定其他路径。

```sh
npm ci --prefix tools/export
node tools/export/render.mjs
```

渲染器按帧序号从零开始采样原舞台动画，输出 12,046 帧，1920 × 1080，60 fps。音轨使用项目 MP3，字幕直接写入画面。网页播放器不受导出字幕设置影响。默认写入项目内的「导出」目录，已有同名成片时会停止。也可指定新文件名，或在文件名后加起始帧、结束帧（不含）来生成试片。

```sh
node tools/export/render.mjs "导出/双侧字幕试片.mp4" 4130 4320
```

字幕文字取自 LRC，略过开头四行曲目信息。cues.mjs 记录部分人声起点修正和三处清屏时间。frames.js 负责字幕排版及 BT.709 转换。

## 校验

安装 Python 的 numpy 和 playwright 后，可检查字幕版式或校验默认文件名的完整成片及两张 PNG 封面。

```sh
python3 tools/export/verify.py --lyrics-only
python3 tools/export/verify.py
```
