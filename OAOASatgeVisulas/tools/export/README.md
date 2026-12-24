# OAOA 导出

项目根目录下的「导出」包含 1920×1080、60 fps 的 MP4，横竖两版 JPG 和同步 LRC。歌词已烧录在画面两侧，播放时无需加载 LRC。配乐、机长广播和独奏段保留原画。

| 段落 | 处理 |
| --- | --- |
| 00:00 至 01:35.48 | 取 `media/opening.mp4`，保留原速，按源帧的时间戳重复帧到 60 fps，共 5,729 帧 |
| 01:35.48 至 06:36 | 在 1920×1080 下逐帧调用舞台渲染器，时间为全片帧号除以 60，共 18,031 帧 |
| 整片音频 | 直接封装 `media/live.m4a` 的原始立体声 AAC，未做分轨或重编码处理 |

## 调整歌词

编辑 [lyrics.tsv](lyrics.tsv)。每行的第一列为从开场算起的秒数，第二列为歌词，两列用 Tab 分隔。只有秒数的行表示从这一帧起清空字幕。英文连续字母和词间空格作为一整段旋转。改动会在下一次导出时生效。

[字幕绘制](captions.js)使用本机思源黑体 Bold，绘制后按四倍超采样缩小。两侧使用同一条透明纹理，按 [overlay.txt](overlay.txt) 中的坐标合成。排版参数为中文 46 px、行进量 48 px、英文 44 px，顶部约 46 px，横向中心为 66 px 和 1854 px。

## 重新导出

在项目根目录执行。需要 Node.js 22 或更高版本、项目 npm 依赖、Chrome、带 libx264 的 FFmpeg 和 ffprobe、Python 3、Playwright、Pillow 和 NumPy。若本机字体路径不同，可用环境变量 `FONT` 指向思源黑体 SC Bold 的 OTF 文件。执行前备份已有成品，视频脚本遇到同名 MP4 会停止，封面和 LRC 会按同名更新。

```sh
bash tools/export/encode.sh
python3 tools/export/posters.py
python3 tools/export/verify.py
```

[封面](posters.mjs)使用独立镜头渲染，字标取自网页的 SVG。[校验脚本](verify.py)检查视频时间戳、音频数据、两版封面尺寸和每次歌词切换前后的左右两列。

中间文件在项目根目录的 `.export` 中，首次渲染请预留约 25 GB 空间。仅修改字幕可以复用其中的 `stage.mkv` 与 `opening.mp4`。若修改舞台或开场素材，重新运行前请移走对应缓存。成品可以独立于缓存和网页播放。
