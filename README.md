# 12294 交付包 · 岩萃 C2 全自动咖啡机产品介绍片（B1 Visual Coding 代码生成视频 · 困难）

| 订单 | 标题 | 分支 | 交付说明 |
|:--|:--|:--|:--|
| **#12294** | [客户代发] B1 Visual Coding 代码生成视频·产品介绍·困难·#03283（平台托管 $106） | `order-12294` | [docs/orders/12294.md](docs/orders/12294.md) |

- 交付期：2026-12-28 ｜ 截止时刻：2026-12-31 08:38 ｜ 交付时剩余约 60 小时
- 交付根：`12294/`（本目录）｜ 状态：可交付（四态矩阵 + 6 变异体全按预期）

## 一眼看懂这是什么

给一份**虚构脱敏**的产品委托（全自动咖啡机「岩萃 C2」），要人用**网页 + 画布**做成
**24 fps × 48 s = 1152 帧** 的产品介绍片：7 镜、分拍逐件出现、萃取曲线从 CSV 读、
中英字幕可切、可任意跳帧、**逐帧像素可复现**。包内交齐「原始需求 / 输入素材 / 参考成品 / 验收 rubric」四部分，
外加独立判分器与全套实跑证据。

## 包根四件（先看这四件）

| 文件 | 是什么 |
|:--|:--|
| `README.md` | 本文件（索引 + 快速开始 + 复算数字） |
| `docs/orders/12294.md` | 交付说明十节（AC 逐条对应、实测数字、无硬编码证明、四态矩阵、偏差） |
| `SHA256SUMS.txt` | **逐文件** sha256（`cd 12294 && sha256sum -c SHA256SUMS.txt`） |
| `ENVIRONMENT.md` | 版本 + 获取路径 + 离线降级 |
| `rubric.md` | 判分原件：18 条（A 视觉 6 / B 功能 6 / C 定量 6），逐条是/否 + 判定命令 |

## 目录树

```
12294/
├── README.md  ENVIRONMENT.md  rubric.md  SHA256SUMS.txt  .gitignore
├── task/         TASK.md（硬规格表 + 验收方式 + 已知边界）、平台需求原文、AC 原文
├── inputs/       需求纪要（三轮演进）、萃取数据.csv、字幕_zh_en.json、参考图_分镜线框.svg
├── starter/      初始态骨架（canvas + 4 个空签名文件；应红）
├── solution/     参考实现（index.html + src/*.mjs）+ tests/（18 条 node 单测）+ tools/smoke.py
├── verifier/     独立判分器：oracle/、test_visual_coding.py（20 条）、test_package.py、mutations/、variant/
├── scripts/      run_evidence.py、run_matrix.py
├── evidence/     01–08 逐条证据 + matrix.json + smoke.json + 5 张逐帧 PNG + INDEX.md
└── docs/         orders/12294.md、RUBRIC.md、BLOCKING_CRITERIA.md、SOURCES_AND_LICENSES.md、
                   VERIFIER_REVIEW.md、审稿意见_自检_20261228.md
```

## 快速开始（四条命令）

```bash
cd 12294

# ① 纯函数单测（期望末行：# fail 0）
cd solution && node --test tests/timeline.test.mjs | tail -6 && cd ..

# ② 真浏览器冒烟：逐帧取状态 + 存图 + 真点按钮（期望末行：RESULT: PASS）
python3 solution/tools/smoke.py | tail -2

# ③ 独立验证器：oracle 逐帧比对 + 交互 + 像素（期望末行：20 passed）
python3 -m pytest verifier/test_visual_coding.py -q

# ④ 全证据矩阵：initial/empty 必红、reference/variant 必绿、6 变异体必抓（约 5 分钟）
python3 scripts/run_matrix.py
```

跑不起浏览器时的降级路径见 `docs/orders/12294.md` 第 3 节。

## 复算数字（本次实跑，2026-12-28）

| 项 | 实测 | 阈值 | 判定 |
|:--|:--|:--|:--|
| node 单测 | 18 pass / 0 fail | 全过 | PASS |
| 独立验证器 | 20 passed | 全过 | PASS |
| oracle 逐帧比对 | 86 帧 × 12 字段，0 差异 | 0 差异 | PASS |
| 同帧重绘 | `toDataURL()` 逐字节相等 | 完全一致 | PASS |
| 播放 0.9 s | 推进到帧 23 | 15–30 帧 | PASS |
| 拖帧 600 | 25.00 s / progress 0.52 | 误差 0 | PASS |
| 导出 PNG | 595538 字符 dataURL | ≥20000 且 `data:image/png` | PASS |
| 5 张截图体积 | 351907 / 211908 / 351230 / 221418 / 269844 B | 互不相同且 >3000 B | PASS |
| starter 当答案 | 3 passed / 2 failed / 15 errors | 应红 | PASS（FAIL） |
| 无 solution | 2 passed / 3 failed / 15 errors | 应红 | PASS（FAIL） |
| 等价位实现 | 20 passed + node 18 pass | 应绿 | PASS |
| 6 个变异体 | 6/6 CAUGHT | 6/6 | PASS |

## 模型试做记录

本包**未调用外部模型试做**（本机交付纪律：实现层代码不外发）。可复算的作答下限基线是 `starter/` 骨架：
把它当答案跑验证器得 `3 passed / 2 failed / 15 errors`（node 单测因缺 `solution/tests/timeline.test.mjs` 直接 exit 1），
即「只搭骨架拿不到分」；`evidence/01-initial.txt` 是这次实跑的原始输出。

## 已知边界

- 只验本机 Chromium 161，不考浏览器兼容；不考移动端与触屏。
- 画面只由帧号与素材决定：像素一致只在**同一环境/同一字体**下成立，换机器字形不同但状态字段不变。
- 不做音视频文件导出（只出静态帧 PNG + 逐帧绘制）；不做真 3D 渲染。
- 素材全部虚构脱敏（委托方「岩萃咖啡器具」、认证号 `YC-CERT-0412` 均为自撰），不对应任何真实企业或产品。
- AC5（场景与题型不重复）为人工判读项，验证器不判。
