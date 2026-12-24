# 五月天组曲导出

[字幕直切版](../../导出/五月天组曲-1080p60-字幕直切版.mp4) · [横版封面](../../导出/五月天组曲-横版封面-1920x1080.jpg) · [竖版封面](../../导出/五月天组曲-竖版封面-1080x1920.jpg)

[原淡入淡出版](../../导出/五月天组曲-1080p60-双侧歌词.mp4) 仍保留在导出目录。

## 画面与声音

按项目中的舞台动画逐帧渲染，全程使用固定 1920 × 1080 画布。每帧的时间取帧序号除以 60。保留吉他前奏、蓝光击球、转场闪白、现场夜景片尾和最后的余音。封面独立交付，未插入片头。全片共 11,978 帧，视频长 199.633 秒，音轨长 199.630 秒。编码为 H.264 High 4.2、BT.709、YUV 4:2:0 和 AAC 立体声。

本次从项目混音时缓存的 44.1 kHz 浮点 WAV 母带直接编码 AAC，目标码率为 320 kb/s。按原混音脚本的参数将这份 WAV 编码为 MP3 后，得到的文件与 `assets/medley.mp3` 逐字节一致。

## 字幕

37 条唱词均为中文，按[歌词时间轴](../../js/lyrics.js) 的顺序直接切换。上一句保持到换句前的最后一帧，下一帧直接显示新句，全程保持原字色和不透明度。连续两次「等你」和三次「等着你」分别保持同一行文字，换句时没有空帧。

首句于 20.30 秒出现。保留原时间轴中的三段间奏留白（88.98–90.69 秒、124.43–133.66 秒、182.53–184.29 秒），最后一句于 198.52 秒结束。

[字幕脚本](./captions.js) 使用思源黑体 SC Bold 700，字色纯白，带黑色细描边和柔和投影。中文 46 px，每字占 48 px，词组间的空格占 16 px。两列中心距左右边缘各 66 px，首字距顶边约 46 px。英文按连续文本以 44 px 顺时针旋转 90°。字幕随画面一起编码。

## 重新导出

在项目根目录运行以下命令。需要 Node.js 22 或更新版本、支持 WebGL 2 的 Chrome、带 libx264 的 FFmpeg 和思源黑体 SC Bold 字体文件。

```sh
node tools/export/render.mjs '导出/组曲-新版.mp4'
```

可在文件名后追加起止秒数，例如 `88.3 94.3` 可单独检查击球、闪白与《恒星的恒心》开头。每次指定新文件名以保留已有版本。

默认使用项目内的 MP3、本机 Google Chrome 和用户字体目录的 `SourceHanSansSC-Bold-2.otf`。可用环境变量 `AUDIO`、`CHROME`、`FONT` 指定母带、浏览器可执行文件和字体的完整路径。若需重新制作无损母带，可按[音频制作说明](../audio/README.md)运行带 `--cache` 参数的混音脚本，使用生成的 `master.wav`。

## 封面提示词

使用内置 ImageGen 生成。横版以项目 [预览图](../../预览.jpg) 为参考，竖版以横版成图为参考。两张原始输出分别为 1672 × 941 和 941 × 1672 像素。交付时用 Lanczos 重采样到 1920 × 1080 和 1080 × 1920，保存为高质量 JPEG。

### 横版

```text
Use case: stylized-concept
Create a finished widescreen 16:9 horizontal music video cover at 2048 × 1152. One full-bleed cinematic composition. The attached contact sheet is a visual reference only for the gold-striped billiard 9 ball and blue night metropolis in the music video. Do not reproduce the quadrants, captions, or reference layout.
A nostalgic, exquisite early-2000s Taiwanese rock album artwork, remastered as a luminous cinematic photo-illustration. In deep Prussian-blue starry night sky above a layered midnight blue city, a single large perfectly round ivory billiard ball with a wide rich golden-yellow equatorial stripe, a white inset circle and one bold black upright underlined 9 on the front, floats like a moon. Sphere centered at about x=71%, y=42%, diameter 43% of picture height, turned just a little to show dimension. Polished enamel, pearly moonlit rim, bright highlight and reflections of the city below on its underside. One graceful fine golden meteor trail wraps in a long sweeping elliptical arc around the ball with stardust, dipping towards the city. Twin towers and glowing windows in the city in the bottom third, blue atmospheric depth, cobalt haze, a few small white gull silhouettes in flight near towers. Lyrical, intimate mood, jewel-like rich blue and warm honey, controlled highlights. No sun. 
On the left over clean dark navy negative space, an exquisite, large, legible typographic lockup as part of the artwork. Small, tracked bright gold sans-serif artist line “五月天  MAYDAY” on top, then exactly three separate left-aligned lines of oversized ivory-white Chinese title text, in a dignified expressive bold Song/Ming Chinese display serif, sharp graceful wedge serifs with a light calligraphic touch, strong verticals, clean and crisp, tight elegant spacing, the same font size on all three lines. Left edge at x=8%, visual center of title block y=48%. Text verbatim simplified Chinese:
九号球
恒星的恒心
时光机
Preserve exact simplified characters, especially the two 恒 in 恒星的恒心. No quotes, punctuation, extra text, labels, badges, people, UI, borders or watermark. Readable as a small thumbnail.
```

### 竖版

```text
Create a tall 9:16 PORTRAIT companion version of this exact finished music video cover artwork. Single full-bleed vertical image, 1152 × 2048. Recompose, preserving the same colors, typography, subject, objects and polished quality. Stack the cover in portrait format, with more sky extending vertically. Top section: the exact artist and song lettering from the reference, now center-aligned, positioned over clean dark navy starry sky, with about 10% safe margin above the first line. Tracked gold artist line “五月天  MAYDAY” then the following three large center-aligned ivory white song names, exactly as written in the reference, same bold Song/Ming display serif and sharp wedge serifs:
九号球
恒星的恒心
时光机
Keep all three title lines the same size, use simplified Chinese, keep both 恒 characters. The center line of the title should span about 72 percent of the width. No other text anywhere except the black number 9.
Middle section: the same single, huge round ivory and golden yellow striped billiard ball with black upright underlined 9 on its white inset disc, centered x=50%, y=57% of canvas, diameter 56% of canvas WIDTH. Keep sphere completely visible with the dramatic light rim, polished gloss and city reflections. Surround with the same fine sparkling golden shooting star trail sweeping around it toward the city below, against deep celestial cobalt sky and stars. Bottom quarter: the blue city with glowing windows, distinctive twin towers and a few tiny luminous gulls, as in the supplied artwork. Leave breathing room between title and sphere. Strong visual hierarchy as a small phone thumbnail. No other text, no added logos, no border, no watermarks, no extra balls, no interface.
```
