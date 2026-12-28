# CHANGES · 从 starter 骨架到参考实现

起点是 `starter/`：只有 canvas 与四个空签名文件，`window.__vid` 返回空对象。
下面是参考实现在它之上补的东西，按文件列。

## src/timeline.mjs（骨架 0 个实现 → 130 行）

- 常量：`FPS=24`、`DURATION_S=48`、`TOTAL_FRAMES=1152`、`LAST_FRAME=1151`（starter 里全是 0）。
- `SCENES` 7 条：闭区间 + 逐字标题 + 分拍起始帧，取自 `task/TASK.md` 第 1–2 条。
- 换算：`clampFrame` / `frameAt(seconds)` / `secondsAt(frame)`，撞边界钳到 `0..1151`。
- `sceneIndexAt` 线性扫描取镜（变体实现换二分查找）。
- `beatsShown(frame, sceneIndex?)`：数「起始帧 ≤ 当前帧」的分拍个数 ⇒ 镜首帧恒为 0。
- `beatAlpha`：分拍淡入 18 帧（0→1），供渲染做渐显。
- `progress = frame / TOTAL_FRAMES`（帧 576 恰为 0.5）。
- `fnv1a` + `ckOf`：按 state 字段拼 payload 取 8 位十六进制小写。
- `stateAt`：产出 `getState()` 的全部字段（含 `sceneTitle`、`chart`）。
- `readoutLine` / `badgeLine`：逐字格式与四位补零角标。

## src/data.mjs（骨架 0 → 92 行）

- `parseCsv`：跳过空行与 `#` 注释行、去 BOM；缺 `工况/采样点/上限线/实测温度` 任一列直接抛错。
- `seriesFrom`：按工况分组，按采样点序号落到定长数组（非法数值抛错）。
- `chartAt(frame, series, scene)`：`reveal`、`pos`、按 `pos` 线性插值出 A/B/C 读数。
- `groupStats`：S5 用的均值与最大偏差。

## src/render.mjs（骨架 0 → 372 行）

- 配色/字号常量集中在文件头（`PAL`、`GROUP_COLOR`、`SUB_SIZE`）。
- `background`：每镜一档夜空蓝渐变 + 右上角柔光（径向渐变，纯函数）。
- 7 个镜各自的版面：S1 品牌开场、S2 三段冲煮隔板、S3 萃取曲线图、S4 三张指标卡、S5 三间房对照条、S6 噪声与认证、S7 落版。
- 统一挂件：标题 + 随镜内进度展开的短线、右上角镜号角标（四位补零）、底部进度条、底部字幕条。
- **虚线段改手绘**：网格线不用 `setLineDash`，改成整数坐标 `fillRect` 逐段画 —— 实测 Chromium 的虚线抗锯齿会随画布此前画过什么而变，会把「同帧重绘像素一致」的验收打成假红。

## src/app.mjs（骨架 0 → 一百来行）

- 启动时 `fetch` 三个素材（相对路径 `../inputs/`，带候选路径回退），`document.fonts.ready` 后再开画。
- `render()`：算 chart → 组 state → 绘制 → 同步 `#meta` / `#sub` / `#frame` / 按钮高亮。
- 播放循环用 `requestAnimationFrame` + 起始时间戳算帧（不用 `Date.now` 进画面）。
- 控制区：播放/暂停、拖帧、7 个跳镜按钮、导出 PNG（写 `#download` 的 `data:` URL）、中英字幕切换。
- `window.__vid` 暴露 `ready / setFrame / getState / setLang / play / pause`。

## index.html（骨架 3 个控件 → 10 个 id 齐）

补了 `#export`、`#download`、`#lang-zh`、`#lang-en`、8 个 `.scene-btn[data-scene]`、`#meta`、`#sub`，
并加 `<link rel="icon" href="data:,">` 避免 favicon 404 污染控制台（验证器把控制台报错算红）。

## tests/timeline.test.mjs（starter 没有 → 18 条）

覆盖：常量、镜连续性与并集、镜边界 16 个点、换算与钳位、progress、分拍计数与单调性、分拍总数、
角标补零、读数行逐字、指纹格式与稳定性（50 个相邻帧对互异）、双语字幕（英文纯 ASCII）、
曲线插值（含手工算术对照）、改 CSV 后读数跟随、源码不含 `Math.random`/`Date.now`。
