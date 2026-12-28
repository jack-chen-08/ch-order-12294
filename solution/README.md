# solution · 岩萃 C2 产品介绍片（参考实现）

## 怎么跑

```bash
# 1) 从包根起静态服务（页面用相对路径 ../inputs/ 取素材，必须从包根起）
cd <包根> && python3 -m http.server 8017
# 浏览器打开 http://127.0.0.1:8017/solution/index.html

# 2) 纯函数单测（不起浏览器）
cd <包根>/solution && node --test tests/timeline.test.mjs
# 期望末行：# fail 0

# 3) 真浏览器冒烟（自证：逐帧状态 + 存图）
cd <包根> && python3 solution/tools/smoke.py
# 期望末行：RESULT: PASS
```

## 文件

| 文件 | 职责 |
|:--|:--|
| `index.html` | 1280×720 画布 + 控制区（`#play`/`#frame`/`.scene-btn`/`#export`/`#lang-zh`/`#lang-en`/`#meta`/`#sub`/`#download`） |
| `src/timeline.mjs` | 时间轴纯函数：常量、帧↔秒换算、镜区间、分拍计数、指纹 `ck`、读数行 |
| `src/data.mjs` | CSV 解析（跳过 `#` 注释行、缺列即抛错）、曲线插值、S5 统计 |
| `src/render.mjs` | 逐帧绘制（配色/字号常量集中在文件顶部；同输入必得同像素） |
| `src/app.mjs` | DOM 接线、播放循环、`window.__vid` 调试钩子 |
| `tests/timeline.test.mjs` | node 单测 18 条 |
| `tools/smoke.py` | 无头 Chromium 冒烟：逐帧取状态、存图、测播放与导出 |
| `CHANGES.md` | 从 starter 骨架到成品改了什么 |

## 关键口径（与 task/TASK.md 一致）

- `FPS=24`、`DURATION_S=48`、`TOTAL_FRAMES=1152`、合法帧号 `0..1151`；`frame = round(seconds*24)`。
- 7 镜闭区间相邻无缝，并集恰为 `0..1151`；分拍起始帧见 TASK 表。
- `beatsShown(frame)` = 「分拍起始帧 ≤ 当前帧」的个数 ⇒ 镜首帧计数为 0。
- S3 曲线 `reveal = clamp((frame-312)/287,0,1)`、`pos = reveal*3`、读数 = 相邻采样点线性插值。
- 读数行：`<镜号> <镜名> · 帧 <帧号>/1151 · <秒>s · 分拍 <已现>/<总数> · 字幕 <zh|en> · ck=<8位小写十六进制>`。
- 角标：`<镜号> <四位补零帧号>/1151`。

## ck 指纹算法（README 须写明，见 TASK 第 5 条）

`ck = FNV-1a 32 位(payload)` 取 8 位十六进制小写，
`payload = [frame, sceneId, beatsShown, lang, sub, chartPart].join('/')`，
`chartPart = chart ? [reveal.toFixed(4), "A:..,B:..,C:.."].join('|') : '-'`
（各工况读数按 `toFixed(3)`）。同帧同状态必同值，相邻帧必不同值。

## 一处实测坑（写在源码注释里）

虚线段不要用 `ctx.setLineDash()` 画：Chromium 的抗锯齿像素会随「画布此前画过什么」而变，
导致「同帧重绘像素完全一致」的验收假红。参考实现改为整数坐标 `ctx.fillRect` 手绘虚线段。
