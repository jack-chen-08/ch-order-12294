# ENVIRONMENT · 12294 交付包运行环境

## 版本实测（2026-12-28 本机实跑）

| 项 | 版本 | 获取路径 | 离线降级 |
|:--|:--|:--|:--|
| 系统 | Linux 6.6.87.2-microsoft-standard-WSL2 | WSL2（Ubuntu 22.04 用户态） | — |
| Python | 3.12.13 | 系统 python3 | 无需安装，纯标准库 + 已装 pytest/playwright |
| Node | v22.24.0 | 系统 node（自带 `node --test`） | 无 npm 依赖，离线可跑 |
| pytest | 9.1.1 | 已装 | 离线可用 |
| playwright | 1.66.0 | 已装 | 浏览器二进制随 `.cache/ms-playwright/` 落盘，离线可用 |
| Chromium | 161.0.8219.4 | `~/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome`（本机还有一份 131.0.6778.33 的 `chromium-1148`，**不吃**：夹具只取 chrome-linux64 里构建号最高的一份） | 用 `VC_CHROME` 指到别的 chromium 可执行文件即可移植 |
| 中文字体 | 系统自带 Noto Sans CJK SC（渲染字体栈首位） | 系统 | 缺字体时回落 `system-ui`，字形会变粗但不出乱码 |
| Pillow | 12.2.0 | 已装 | 像素比对用 |
| numpy | 2.4.6 | 已装 | 像素均差用 |

## 无 sudo / 无外网也能跑

```bash
# 纯函数层：零依赖
cd <包根>/solution && node --test tests/timeline.test.mjs        # 期望末行：# fail 0

# 真机层：要 pytest + playwright + chromium 二进制（本机已装）
cd <包根> && python3 -m pytest verifier/test_visual_coding.py -q  # 期望末行：20 passed

# 冒烟：只要 playwright
cd <包根> && python3 solution/tools/smoke.py                     # 期望末行：RESULT: PASS
```

**没有浏览器的机器怎么办**：`verifier/test_visual_coding.py` 全组会红/错（它就是要真浏览器）。
此时可跑的替代是 `node --test` + `python3 -m pytest verifier/test_package.py -q`（结构与哈希体检），
这些判的只是纯函数层与包结构，**像素与交互层不可验，如实标 `mode=static_precheck`**。

## 环境变量

| 变量 | 作用 | 默认 |
|:--|:--|:--|
| `VC_PKG` | 包根目录 | verifier 的上一级 |
| `VC_RUN_ROOT` | 被测包根（run_matrix 指向临时副本） | 同 `VC_PKG` |
| `VC_CHROME` | chromium 可执行文件路径 | `~/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome` |

## 目录约定

素材在 `inputs/`，页面在 `solution/index.html`，页面用相对路径 `../inputs/...` 取素材 ⇒
**必须从包根起 HTTP 服务**（`cd <包根> && python3 -m http.server 8017`），不要 `cd solution` 直接开。
