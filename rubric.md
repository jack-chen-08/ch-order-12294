# rubric · 岩萃 C2 全自动咖啡机产品介绍片（12294）

共 18 条，每条**只有「通过 / 不通过」两态**；判定方法一栏给出可复跑命令或可搜索字符串。
权重口径：A 段 6 条 × 1、B 段 6 条 × 1、C 段 6 条 × 2（合计 24 分）。

| 编号 | 判据（是/否） | 判定方法（命令或可搜索字符串） | 权重 |
|:--|:--|:--|--:|
| A1 | 七镜标题在画面上逐字出现，与规格表一致 | `node --test tests/timeline.test.mjs` → T03；截图 `evidence/frame_0450.png` | 1 |
| A2 | 分拍逐件出现：每镜首帧与末帧画面均差 ≥ 3.0 | `pytest verifier/test_visual_coding.py -k stagger` | 1 |
| A3 | 字幕条底色为夜空蓝 `#101C33`，非纯黑（探针区蓝色通道大于红色通道且离纯黑 ≥ 20） | `pytest verifier/test_visual_coding.py -k subtitle_bar` | 1 |
| A4 | 画面非纯色块：单帧颜色数 ≥ 40 | `pytest verifier/test_visual_coding.py -k distinct_colors` | 1 |
| A5 | 左上角标题下方强调线随镜内进度展开（镜末长度 260px） | 源码可搜索字符串 `sceneProgress(st.frame)` 在 `solution/src/render.mjs` | 1 |
| A6 | 右上角镜号角标四位补零，形如 `S3 0500/1151` | `node --test tests/timeline.test.mjs` → T13 | 1 |
| B1 | 播放 0.9s 帧号推进 15–30 帧，暂停后帧号不动 | `pytest verifier/test_visual_coding.py -k play_advances` | 1 |
| B2 | 拖帧到 600 读数行显示 `帧 600/1151` 与 `25.00s` | `pytest verifier/test_visual_coding.py -k slider_scrub` | 1 |
| B3 | 七个跳镜按钮都落到该镜首帧 | `pytest verifier/test_visual_coding.py -k scene_buttons` | 1 |
| B4 | 导出当前帧 PNG：`#download` 取到 `data:image/png;base64,` 且长度 ≥ 20000 字符、文件名 `.png` | `pytest verifier/test_visual_coding.py -k export_png` | 1 |
| B5 | 中英字幕切换：`#sub` 文本与读数行 `字幕 en` 同步，英文行纯 ASCII | `pytest verifier/test_visual_coding.py -k lang_toggle` | 1 |
| B6 | 零外部依赖：页面与源码无 `http`、`@import`、CDN 引用 | `pytest verifier/test_visual_coding.py -k external_refs` | 1 |
| C1 | 成片规格 24 fps × 48 s = 1152 帧，合法帧号 0..1151 | `node --test tests/timeline.test.mjs` → T01 | 2 |
| C2 | 七镜区间连续无缝、并集恰为 0..1151、边界取镜正确 | `node --test tests/timeline.test.mjs` → T02、T04 | 2 |
| C3 | 分拍计数口径：S4 帧 600 计数 0、帧 628 计数 1、帧 770 计数 3，镜内单调不减 | `node --test tests/timeline.test.mjs` → T07、T08 | 2 |
| C4 | 曲线插值对独立 oracle 误差 ≤ 2e-3（reveal / pos / 三档烘焙读数） | `pytest verifier/test_visual_coding.py -k chart_series` | 2 |
| C5 | 改 CSV 数值不改代码，曲线跟随（C 组首点 91.8 → 84.0） | `pytest verifier/test_visual_coding.py -k csv_mutation` | 2 |
| C6 | 同帧像素可复现：重复绘制与重开页面 dataURL 完全一致，相邻帧不一致 | `pytest verifier/test_visual_coding.py -k pixel_determinism` | 2 |

## 不通过样例（两态口径说明）

- A2 若某镜首末帧均差 < 3.0（例如整屏一次性出现）判不通过，不看「看起来很满」。
- C4 容差 2e-3 是按两位小数读数（0.005 量级）留的余量；超出即判不通过，不设「接近可接受」。
- C6 只要有一次复跑不一致就判不通过（不取多数）。
