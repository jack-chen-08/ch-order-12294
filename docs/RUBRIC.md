# RUBRIC · 评分口径（12294，收敛自根 `rubric.md`）

根 `rubric.md` 是**判分原件**（18 条、每条两态、附可复跑命令）；本文件只做口径说明与争议处理，不另立判据。

## 分段与权重

| 段 | 条数 | 权重/条 | 小计 | 全过 | 一条不过 |
|:--|--:|--:|--:|--:|--:|
| A 视觉 | 6 | 1 | 6 | 满分 | 扣该条分值 |
| B 功能 | 6 | 1 | 6 | 满分 | 扣该条分值 |
| C 定量 | 6 | 2 | 12 | 满分 | 扣该条分值 |
| 合计 | 18 | — | 24 | 24/24 | 逐条扣 |

## 分数怎么来

1. 先跑 `node --test tests/timeline.test.mjs`（挡纯函数口径错）；
2. 再跑 `python3 -m pytest verifier/test_visual_coding.py -q`（挡真机行为错）；
3. 每条 rubric 判据都能在 verifier 的用例或 node 测试里找到对应断言（见 rubric.md「判定方法」列），
   **不许由人工目测替代**，唯一人工项是「版面是否可读」这类主观观感——本 rubric 已把它翻译成
   可量化三条：颜色数 ≥ 40、字幕条底色非纯黑、每镜首末帧像素差 ≥ 3.0。
4. 计分唯一口径：`passed_weight / 24`，输出到 `evidence/matrix.json` 的 `reference.passed` 与 rubric 逐条对照。

## 争议处理

- 阈值争议（如像素差 3.0）：以 `verifier/fixtures/hidden_cases.json` 里的阈值为准，改阈值必须同改本文件与 rubric.md。
- 多解争议：`verifier/variant/` 提供另一套正确实现（前缀和 + 二分查找 + djb2 指纹），两套都必须满分，
  说明判的是口径不是写法。
- 规避争议：`verifier/mutations/mutants.json` 6 条定向破坏，每条必须被抓红；漏网一条即判验证器不合格。
