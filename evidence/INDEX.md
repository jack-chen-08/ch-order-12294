# evidence · 验收项 → 用例 → 证据 → 复跑命令（12294）

复跑顺序：`cd 12294 && python3 scripts/run_evidence.py`（node 单测 / 冒烟 / 验证器 / 包体检 / 刷 SHA）。

| 验收项 | 用例 | 证据文件 | 复跑命令 |
|:--|:--|:--|:--|
| 成片规格 24fps×48s=1152 帧 | `node --test` T01 | `evidence/06-node-tests.txt` | `cd solution && node --test tests/timeline.test.mjs` |
| 7 镜区间无缝、并集 0..1151 | `node --test` T02/T04 | `evidence/06-node-tests.txt` | 同上 |
| 逐帧状态对独立 oracle（86 帧） | `test_03_state_matches_oracle_all_frames` | `evidence/07-verifier-reference.txt` | `python3 -m pytest verifier/test_visual_coding.py -q` |
| 读数行逐字 + 角标补零 | `test_04_readout_line_format` / T13 | `evidence/frame_0450.png` + `07-verifier-reference.txt` | 同上 |
| 分拍逐件出现（像素均差 ≥3.0） | `test_12_scene_stagger_visible_in_pixels` | `evidence/07-verifier-reference.txt` | 同上 |
| 拖动滑杆到 600 → 25.00s | `test_07_slider_scrub` | `evidence/07-verifier-reference.txt` | 同上 |
| 播放 0.9s 推进 15–30 帧 | `test_08_play_advances` | `evidence/smoke.json` | `python3 solution/tools/smoke.py` |
| 7 镜跳转按钮落到镜首帧 | `test_06_scene_buttons_jump_to_first_frame` | `evidence/07-verifier-reference.txt` | `pytest -k scene_buttons` |
| 导出 PNG dataURL ≥ 20000 字符 | `test_11_export_png` | `evidence/smoke.json` | `python3 solution/tools/smoke.py` |
| 中英字幕切换、英文纯 ASCII | `test_09_lang_toggle` | `evidence/07-verifier-reference.txt` | `pytest -k lang_toggle` |
| 零外部依赖 | `test_17_no_external_refs` | `evidence/07-verifier-reference.txt` | `pytest -k external_refs` |
| 曲线对 oracle 误差 ≤2e-3 | `test_05_chart_series_matches_oracle` | `evidence/07-verifier-reference.txt` | `pytest -k chart_series` |
| 改 CSV 曲线跟随（91.8→84.0） | `test_16_csv_mutation_changes_curve` | `evidence/07-verifier-reference.txt` | `pytest -k csv_mutation` |
| 同帧像素可复现 | `test_10_pixel_determinism` | `evidence/07-verifier-reference.txt` | `pytest -k pixel_determinism` |
| 初始态必红（starter 当作答） | 四态矩阵 initial | `evidence/01-initial.txt` | `python3 scripts/run_matrix.py --only cases` |
| 空提交必红 | 四态矩阵 empty | `evidence/02-empty.txt` | 同上 |
| 参考解必绿 | 四态矩阵 reference | `evidence/03-reference.txt` | 同上 |
| 等价变体必绿 | 四态矩阵 variant | `evidence/04-variant.txt` | 同上 |
| 6 变异体必被抓 | 四态矩阵 mutants | `evidence/05-mutants.txt` | `python3 scripts/run_matrix.py --only mutants` |
| 包结构 + 哈希一致 | `verifier/test_package.py` | `evidence/包体检.txt` | `python3 -m pytest verifier/test_package.py -q` |
| AC1 四部分齐全 | `test_package_files_present` | `evidence/包体检.txt` | 同上 |
