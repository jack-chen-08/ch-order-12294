# starter —— 初始骨架（不是参考解）

这是给做题者的**起点**：`index.html` + `src/` 四个模块的空壳，函数体全部 `throw new Error('TODO ...')`。

## 跑起来

```bash
cd starter
python3 -m http.server 8000
# 打开 http://127.0.0.1:8000/index.html —— 会看到 "TODO app.mjs" 报错，这是预期的
```

## 你该做什么

按 `task/TASK.md` 的硬规格表逐条实现：

1. `src/timeline.mjs` —— 规格常量 + 7 镜区间表 + 分拍计数 + 指纹 + 读数行/角标
2. `src/data.mjs` —— `inputs/萃取数据.csv` 解析 + 曲线插值 + 分组建模
3. `src/render.mjs` —— 7 镜绘制（纯函数：同帧必得同像素）
4. `src/app.mjs` —— DOM 契约（`#stage #meta #sub #play #frame #export #download #lang-zh #lang-en`、`.scene-btn`）+ `window.__vid`

素材在 `../inputs/`：`萃取数据.csv`、`字幕_zh_en.json`、`需求纪要_岩萃C2产品片.md`、`参考图_分镜线框.svg`。

自检：`python3 -m pytest ../verifier/test_visual_coding.py -q`（初始态应当大片 FAIL，这就是基线 `evidence/01-initial.txt`）。
