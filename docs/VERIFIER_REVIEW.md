# 验证器复核（12294）

对 `verifier/` 的一次独立复核：判它「判得住」还是「漏得掉」。

## 1. 判据来源是否独立

- `verifier/oracle/oracle_spec.json` 是**规格重抄**：7 镜区间、分拍起始帧、镜名标题、读数行模板、
  1152 帧 / 24 fps / 1280×720 全部另写一份 JSON，不 `import` 被测 JS。
- `verifier/oracle/vc_oracle.py` 自带 CSV 解析与线性插值，与被测 `src/data.mjs` 无共享代码。
- `test_03` 把 86 个隐藏帧（`fixtures/hidden_cases.json`）逐帧逐字段比对；
  比对项含 `sceneId / sceneName / sceneTitle / beatsShown / beatsTotal / progress / seconds / lang / sub / chart`。

## 2. 判据是否可被绕过

| 可能绕过 | 验证器怎么挡 |
|:--|:--|
| 状态字段造假，画面不跟着变 | `test_12` 逐镜比对镜首帧与镜末帧**像素**（均差 ≥ 3.0），`test_13` 颜色数 ≥ 40，`test_14` 字幕条底色探针 |
| 数据写死（CSV 形同虚设） | `test_16` 改 CSV（C 组首点 91.8 → 84.0）后帧 312 的 `chart.series.C` 必须变到 160.0，且 A 仍 90.6 |
| 源码里直接抄 CSV 数字 | `test_15` 扫 `solution/src/*.mjs` 与 `index.html`，0 命中才算过 |
| 用 `Math.random` / 时间戳糊弄 | `test_10` 同帧两次 `toDataURL()` + 重开页面同帧 `toDataURL()` 必须全等 |
| 引 CDN 蹭字体/图 | `test_17` 扫 html/mjs 里的 `http(s)://` 外链 |
| 帧号越界不钳位 | oracle 侧 `clampFrame` 定义期望，隐藏帧表含 0 与 1151 的邻居 |
| 只做像素不做交互 | `test_06`–`test_11` 真点 7 个跳镜按钮、拖 `#frame`、点 `#play`、点 `#export`、切 `#lang-en` |

## 3. 判据是否会误杀正确实现

- **变体证明**：`verifier/variant/overlay/src/{timeline,data}.mjs` 换掉镜表结构（前缀和展开）、
  取镜算法（二分）、分拍计数（上界二分）、指纹算法（djb2 而非 FNV-1a）与 CSV 解析写法，
  验证器仍 **20 passed**、`node --test` 18 pass。
- 指纹 `ck` 只判**性质**（8 位小写十六进制、同帧稳定、邻帧不同），不认死某一个值——所以换算法不误杀。
- 像素类断言只比**同机同页**的两次绘制，不跨机器比基线图。

## 4. 漏判风险（如实说）

- `test_12` 用「镜首帧 vs 镜末帧」像素差判分拍可见，若实现把三张卡叠在同一坐标（全盖住），
  差分会偏小但可能仍过阈值 → 该情形由 `test_03`（`beatsShown` 逐帧对 oracle）与 `test_04`（读数行分拍数）联动挡。
- `test_14` 只探字幕条一个区域（(1100,655) 起 40×20），若字幕条被挪位则可能探到背景而误判为「非纯黑」
  → 由 `test_13`（颜色数）+ 人工看图（`evidence/frame_*.png`）兜。
- **变体只换了时间轴/数据层**，`render.mjs` 与参考实现同源 ⇒ 不能证明「渲染层写法自由也不误杀」。
- AC5（场景/题型不重复）验证器不判，属人工项（已在 `docs/orders/12294.md` 4.1 标注）。

## 5. 结论

验证器判得住 6 个变异体（6/6 红）、放过 1 份等价变体（20 passed），
且对红线的判定都落在可复跑的数字上，不依赖人眼。可随包交付。
