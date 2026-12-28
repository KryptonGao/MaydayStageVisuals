# 五月天舞台视觉 · Mayday Stage Visuals

收录 12 首单曲、4 套组曲、5525 演唱会开场和电影预告，共 18 部作品。播放器以本地音轨为时钟，用 WebGL 和 Canvas 实时绘制舞台画面。拖动进度条，可以直接查看某一拍的灯光、镜头和字幕。

## 开始观看

将仓库完整下载到本地，双击根目录的 [index.html](./index.html)，选择作品后点击播放器中的播放按钮。无需安装依赖或构建项目。建议使用支持 WebGL 2 且已开启硬件加速的桌面版 Chrome。

- 首页可以按类别筛选，在网格和列表之间切换。按 `/` 聚焦搜索框，输入歌名或歌手名。
- 从首页打开作品后，点击播放器左上角的「返回首页」或使用浏览器返回键，播放会在首页底栏继续。点击底栏封面可展开画面，点击右侧的「×」可停止播放并保留队列。
- 如果浏览器限制本地文件访问，在仓库根目录运行下面的命令，再访问 [本地首页](http://127.0.0.1:8000/)。按 `Ctrl+C` 停止服务。

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

## 播放队列

点击作品上的「＋」加入队列，再点首页右上角的「播放队列」开始播放。每部作品只占一个位置，点击已勾选的按钮可在队列中找到它。想连续观看某一类作品，可以先筛选或搜索，再点「播放全部」，用当前结果替换队列并从第一部开始播放。

- **调整顺序** 拖动每行左侧的手柄，或聚焦手柄后按上下方向键。点击作品名立即播放，点击右侧的上箭头安排下一首，点击「×」移除。清空队列会停止播放。
- **播放模式** 默认按顺序播放，到最后一首结束。点击「顺序播放」可切换到列表循环或单曲循环。打乱按钮会重新排列其他作品，保留当前播放。
- **继续添加** 在队列底部点「添加作品」回到作品集。播放过程中加入作品时，可在提示中直接选择「下一首播放」。

浏览器允许本地存储时会记住队列顺序和播放模式。刷新后需要手动开始播放。直接打开下表中的独立作品文件时，使用原来的单部播放器。

## 作品目录

作品名链接到本地播放器，时长按播放器显示的整秒列出。在 GitHub 上点击 HTML 链接会打开源文件。可从 [Releases](https://github.com/KryptonGao/MaydayStageVisuals/releases) 下载 1080p60 双侧字幕视频和横竖版封面。

| 预览 | 作品 | 时长 | 舞台画面 | 制作资料 |
| --- | --- | ---: | --- | --- |
| <img src="gallery/covers/oaoa.webp" width="132" alt=""> | [5525 开场 + OAOA](./OAOASatgeVisulas/五月天%205525%20·%20开场%20%2B%20OAOA.html) | 06:36 | 从机库滑向跑道，起飞后掠过城市上空 | [分镜](./OAOASatgeVisulas/README.md) · [导出](./OAOASatgeVisulas/tools/export/README.md) |
| <img src="gallery/covers/ren-yi-men.webp" width="132" alt=""> | [任意门](./任意门StageVisuals/index.html) | 04:26 | 盒子在不同场景间翻转，片尾红门打开，露出排练室 | [制作说明](./任意门StageVisuals/README.md) · [导出](./任意门StageVisuals/tools/export/README.md) |
| <img src="gallery/covers/ni-shi-wei-yi.webp" width="132" alt=""> | [你是唯一](./你是唯一StageVisuals/index.html) | 03:36 | 光粒如瀑布落下，逐渐化为光斑和星群 | [时间轴](./你是唯一StageVisuals/score.js) · [导出](./你是唯一StageVisuals/tools/export/README.md) |
| <img src="gallery/covers/ru-zhen-qu.webp" width="132" alt=""> | [入阵曲](./入阵曲StageVisuals/index.html) | 03:00 | 红色灯环点亮恒星，日冕后浮现机械眼和数据流 | [分镜](./入阵曲StageVisuals/README.md#编排) · [导出](./入阵曲StageVisuals/README.md#视频与封面) |
| <img src="gallery/covers/tang-di-fu.webp" width="132" alt=""> | [棠棣赋](./棠棣赋StageVisuals/index.html) · 五月天 阿信 | 03:41 | 镜头沿长城穿过烽火与雷云，熔岩照亮山谷 | [分镜](./棠棣赋StageVisuals/README.md) · [导出](./棠棣赋StageVisuals/tools/export/README.md) |
| <img src="gallery/covers/zhong-jie-gu-dan-han-ren.webp" width="132" alt=""> | [终结孤单 + 憨人](./终结孤单%2B憨人StageVisuals/index.html) | 02:58 | 穿过车库和排练室，拉远镜头看楼群拼出 DREAM | [分镜](./终结孤单%2B憨人StageVisuals/README.md#分镜) · [导出](./终结孤单%2B憨人StageVisuals/README.md#视频与封面) |
| <img src="gallery/covers/second-life.webp" width="132" alt=""> | [第二人生 + 星空](./第二人生%2B星空StageVisuals/index.html) | 04:08 | 从霓虹招牌墙穿过荒漠和海港，越过云层飞向环形空间站 | [分镜](./第二人生%2B星空StageVisuals/README.md) · [导出](./第二人生%2B星空StageVisuals/tools/export/README.md) |
| <img src="gallery/covers/eternal-summer.webp" width="132" alt=""> | [盛夏光年（绿版）](./盛夏光年绿版StageVisuals/index.html) | 02:42 | 绿色光环从日蚀边缘向两侧扩散，地球与机械球交替出现 | [制作说明](./盛夏光年绿版StageVisuals/README.md) · [导出](./盛夏光年绿版StageVisuals/tools/export/README.md) |
| <img src="gallery/covers/ganbei.webp" width="132" alt=""> | [干杯](./干杯三好StageVisuals/index.html) | 04:49 | 光柱沿橙红光带升起，副歌时火花向外绽放，金色弧线扫过舞台 | [时间轴](./干杯三好StageVisuals/score.js) · [渲染](./干杯三好StageVisuals/renderer.js) · [导出](./干杯三好StageVisuals/tools/export/README.md) |
| <img src="gallery/covers/romeo.webp" width="132" alt=""> | [罗密欧与茱丽叶](./罗密欧与茱丽叶StageVisuals/index.html) | 03:20 | 荆棘旋涡、红白波形和开合的灯幕 | [超宽版](./罗密欧与茱丽叶StageVisuals/3840x480.html) · [导出](./罗密欧与茱丽叶StageVisuals/tools/export/README.md) |
| <img src="gallery/covers/boy.webp" width="132" alt=""> | [少年他的奇幻漂流](./少年他的奇幻漂流StageVisuals/index.html) | 04:35 | 风暴、海浪与远处的地球 | [渲染](./少年他的奇幻漂流StageVisuals/renderer.js) · [导出](./少年他的奇幻漂流StageVisuals/tools/export/render.mjs) |
| <img src="gallery/covers/ark.webp" width="132" alt=""> | [诺亚方舟](./诺亚方舟StageVisulas/index.html) | 05:44 | 海上的方舟、星系与熔岩 | [时间轴](./诺亚方舟StageVisulas/timeline.js) · [导出](./诺亚方舟StageVisulas/tools/export/README.md) |
| <img src="gallery/covers/cangjie.webp" width="132" alt=""> | [仓颉](./仓颉StageVisuals/index.html) | 05:01 | 笔画逐笔写上石碑，多种文字在星空中升降 | [书写动画](./仓颉StageVisuals/calligraphy.js) |
| <img src="gallery/covers/alive.webp" width="132" alt=""> | [ALIVE](./AliveStageVisuals%20/index.html) · 王嘉尔 × 五月天 阿信 | 03:58 | 穿过红蓝光场、粒子与立体字 | [节拍编排](./AliveStageVisuals%20/score.js) |
| <img src="gallery/covers/time-machine.webp" width="132" alt=""> | [九号球 / 恒星的恒心 / 时光机](./九号球恒星的恒心时光机StageVisulas/index.html) | 03:19 | 台球亮起，流星穿过城市，镜头回到排练室 | [分镜](./九号球恒星的恒心时光机StageVisulas/README.md) · [导出](./九号球恒星的恒心时光机StageVisulas/tools/export/README.md) |
| <img src="gallery/covers/lennon.webp" width="132" alt=""> | [有些事现在不做 一辈子都不会做了 + 约翰蓝侬](./有些事%2B约翰蓝侬StageVisuals/index.html) | 02:51 | 五颗彩球从练团室一路滚到街头与森林 | [制作说明](./有些事%2B约翰蓝侬StageVisuals/制作说明.md) · [导出](./有些事%2B约翰蓝侬StageVisuals/assets/export/README.md) |
| <img src="gallery/covers/forgotten.webp" width="132" alt=""> | [忘词](./忘词StageVisulas/index.html) | 04:12 | 手写字随人声浮现，水晶折射蓝光 | [源码入口](./忘词StageVisulas/stage/index.html) |
| <img src="gallery/covers/5525.webp" width="132" alt=""> | [5525 · 昨日重现](./5525MovieAD/index.html) | 03:00 | 从体育场球幕、巡演票根到影院大银幕 | [制作说明](./5525MovieAD/README.md) · [分镜图](./5525MovieAD/制作资料/全片分镜.jpg) |

## 播放控制

封面的白色播放按钮标有作品时长，右下角可以切换全屏。播放时，左上角的返回按钮和底部控制栏会一起隐藏，移动鼠标即可唤出。底栏左侧控制播放、暂停和声音，右侧切换全屏。拖动进度条可定位到指定时间。

当窗口比 16∶9 画面更高时，返回按钮移到上方黑边，进度条和整排控件移到下方黑边。黑边过窄时，画面会等比缩小并保持居中。窄屏下返回按钮只显示箭头，音量滑杆收起，仍可点击扬声器切换静音。

| 按键 | 功能 |
| --- | --- |
| 空格 | 播放或暂停 |
| `Q` | 打开或关闭播放队列（从首页进入） |
| `Shift+P` / `Shift+N` | 上一首或下一首（从首页进入） |
| `←` / `→` | 后退或前进 5 秒 |
| `F` | 切换全屏 |
| `M` | 静音或恢复声音 |

从首页播放或单独打开作品时，首次打开默认开启字幕。浏览器允许本地存储时，刷新或重新打开页面会沿用上一次的选择。队列中没有字幕的作品不会改变这个设置。

支持字幕的作品在封面和播放栏都能切换字幕。开关紧挨全屏按钮左侧，蓝色实心图标表示已开启。字幕在画面底部居中显示，仅在控制栏覆盖画面时自动上移。按 `L` 切换字幕，《有些事》组曲使用 `C`。

《开场 + OAOA》按 `3` 直达前奏。《九号球》组曲用 `1` 至 `4` 跳到三首歌和尾声。《第二人生 + 星空》用 `1`、`2`、`3` 分别跳到招牌墙全景、《星空》主歌前和升空段。

部分画面包含快速扫光和闪烁。观看《任意门》《你是唯一》《入阵曲》《棠棣赋》《终结孤单 + 憨人》《盛夏光年（绿版）》《第二人生 + 星空》和《罗密欧与茱丽叶》时，可按 `R` 减弱闪烁。

## 离线拷贝与项目维护

拷贝分文件版时，请保留整个作品目录，并把根目录的 [player/](./player/) 放在作品目录旁边，以便加载统一的播放器界面。以下九个文件已内嵌播放资源和控件，可以单独复制到另一台电脑。

- [5525 开场 + OAOA](./OAOASatgeVisulas/五月天%205525%20·%20开场%20%2B%20OAOA.html)
- [任意门](./任意门StageVisuals/任意门.html)
- [入阵曲](./入阵曲StageVisuals/入阵曲.html)
- [棠棣赋](./棠棣赋StageVisuals/棠棣赋.html)
- [终结孤单 + 憨人](./终结孤单%2B憨人StageVisuals/终结孤单＋憨人.html)
- [第二人生 + 星空](./第二人生%2B星空StageVisuals/第二人生＋星空.html)
- [九号球 / 恒星的恒心 / 时光机](./九号球恒星的恒心时光机StageVisulas/五月天组曲-16x9.html)
- [有些事 + 约翰蓝侬](./有些事%2B约翰蓝侬StageVisuals/五月天组曲_16x9.html)
- [忘词](./忘词StageVisulas/index.html)

首页的作品链接在 [index.html](./index.html) 中，样式、筛选逻辑和封面缩略图放在 [gallery/](./gallery/)。[播放队列](./gallery/queue.js) 从作品列表读取信息，只加载当前作品的播放器。新增作品时，复制作品列表中的一个 `<li>`，更新链接、封面、名称、时长和 `data-type`，并同步更新上表。

播放器样式在 [controls.css](./player/controls.css)，各作品的控件对应关系在 [controls.js](./player/controls.js)。修改后，在仓库根目录运行 `node player/sync.mjs` 可同步《开场 + OAOA》《第二人生 + 星空》《九号球》组曲、《有些事》组曲和《忘词》的单文件版。《任意门》《入阵曲》和《棠棣赋》在各自目录运行 `python3 tools/pack.py`，《终结孤单 + 憨人》运行 `node tools/bundle.mjs`。

- **目录名** 保留了项目原有拼写。`AliveStageVisuals` 目录名末尾有一个空格，链接中的 `%20` 需要保留。
- **片头与导出** 《开场 + OAOA》的[分文件版](./OAOASatgeVisulas/index.html)和导出工具使用仓库中的 [opening.mp4](./OAOASatgeVisulas/media/opening.mp4)。首页使用内嵌片头的单文件版。[Git 忽略规则](./.gitignore) 仍排除其他 MP4 和隐藏目录。
- **开发环境** 各作品独立维护。视频导出、音轨处理和重新打包所需的工具各不相同，请查阅对应的制作资料。部分脚本依赖本机字体、原始素材或未纳入版本管理的工作目录。

本仓库为非官方个人舞台视觉作品集。音乐、影像、摄影、字标和字体等素材的来源及授权说明见各作品资料。公开放映、转载或商用前请确认相应授权。
