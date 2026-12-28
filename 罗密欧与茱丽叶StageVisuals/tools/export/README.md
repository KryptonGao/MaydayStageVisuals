# 《罗密欧与茱丽叶》离线导出

## 3840 × 480 超宽屏

双击项目中的 [3840x480.html](../../3840x480.html) 可预览 8∶1 舞台。原 [index.html](../../index.html) 仍为 16∶9。两个入口都支持按 `L` 切换底部歌词，按 `R` 减弱闪烁。

超宽版按 3840 × 480 原生绘制。双侧字幕版在距左右边缘各 96 像素处竖排歌词，按整句高度居中。纯画面版保留音乐，不含字幕。两版均为 60 fps、12,046 帧，使用相同的音画时间轴。

### 现场参考与成片

画面依据项目中《参考.MP4》的中央 LED 屏重新编排。开场的白藤从右侧铺开，随后收成中央红柱。副歌的荆棘从一个中心向两翼延伸，心电波段在固定峰位间扫亮，尾声五束红线向中央合拢。现场镜头中的观众、人物侧屏和追光没有加入舞台画面。

参考片约 2 分 58 秒，导出以项目 MP3 的完整段落为准，约 3 分 21 秒。两者后半段的对应时间随乐段变化。录音室版多出的乐句沿用现场灯幕的开合方式，调整了分块顺序。

| 画面 | 现场参考 | 超宽版 |
| --- | --- | --- |
| 中央旋涡与灯幕 | 00:19 | 00:19 |
| 红白波形与扩散光圈 | 00:46 | 00:46 |
| 心电波 | 01:15 | 01:15 |
| 间奏阶梯光带 | 01:57 | 02:11 |
| 五束红线 | 02:39 | 03:07 |

## 导出

在项目根目录执行以下命令。需要 Node.js 22 以上、Chrome、macOS 版 FFmpeg（含 libx264 和 aac_at）以及思源黑体 Bold。字体默认读取 ~/Library/Fonts/SourceHanSansSC-Bold-2.otf，可用 HAN_BOLD 变量指定其他路径。

```sh
npm ci --prefix tools/export
node tools/export/render.mjs --wide            # 3840 × 480 双侧字幕
node tools/export/render.mjs --wide --clean    # 3840 × 480 纯画面
node tools/export/render.mjs                   # 1920 × 1080 双侧字幕
```

渲染器按帧序号从零开始采样舞台动画。音轨使用项目 MP3，字幕直接写入画面。`--clean` 对两种尺寸均有效，导出时无需字体和 LRC 文件。网页播放器不受导出字幕设置影响。默认写入项目内的「导出」目录，已有同名成片时会停止。也可指定新文件名，或在文件名后加起始帧、结束帧（不含）来生成试片。

```sh
node tools/export/render.mjs --wide "导出/超宽试片.mp4" 4130 4320
```

字幕文字取自 LRC，略过开头四行曲目信息。cues.mjs 记录部分人声起点修正和三处清屏时间。frames.js 负责字幕排版及 BT.709 转换。

## 校验

安装 Python 的 numpy 和 playwright 后，可校验默认文件名的成片。校验工具比对 LRC、左右文字区域、逐帧时间戳及 MP3 音轨。纯画面校验使用同一字体检查是否有残留字幕。16∶9 完整校验还会检查两张 PNG 封面。

```sh
python3 tools/export/verify.py --wide --lyrics-only
python3 tools/export/verify.py --wide
python3 tools/export/verify.py --wide --clean
python3 tools/export/verify.py
```
