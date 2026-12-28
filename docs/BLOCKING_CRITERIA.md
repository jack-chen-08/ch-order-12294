# BLOCKING_CRITERIA · 硬红线（违反任一条，判 0 分，不看其它条）

| 编号 | 红线 | 怎么判 | 违反后果 |
|:--|:--|:--|:--|
| B1 | 画面必须由帧号纯函数算出：同帧重复绘制 / 重开页面后 `toDataURL()` 必须完全一致 | `test_10_pixel_determinism` | 直接判 0 |
| B2 | 禁用 `Math.random()` / `Date.now()` 参与画面 | `test_15_no_hardcoded_csv_numbers` + `test_17_no_external_refs` | 直接判 0 |
| B3 | S3 曲线必须读 `inputs/萃取数据.csv`，改 CSV 后读数跟随（不许抄数进代码） | `test_16_csv_mutation_changes_curve` | 直接判 0 |
| B4 | 零外部依赖：不许 CDN / 网络字体 / 外部图片 / npm 运行时 | `test_17_no_external_refs` + 离线起服务可开 | 直接判 0 |
| B5 | 规格常量必须为 24 fps × 48 s = 1152 帧、合法帧号 0..1151，7 镜闭区间无缝并集恰为 0..1151 | `test_03_state_matches_oracle_all_frames` | 直接判 0 |
| B6 | 分拍必须逐件出现：镜首帧计数为 0，镜末帧计数等于该镜总数 | `test_03` / `test_12_scene_stagger_visible_in_pixels` | 直接判 0 |
| B7 | 控制台零报错、零未捕获异常 | `test_02_boot_clean` | 直接判 0 |
| B8 | 字幕英文行必须纯 ASCII；语言切换必须同时改字幕条与读数行 | `test_09_lang_toggle` | 直接判 0 |

以下不算红线（只按 rubric 逐条扣分）：配色深浅、字号大小、文案润色、镜头转场形式、是否加额外装饰元素。
