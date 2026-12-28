#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""12294 独立验证器：pytest + 无头 Chromium + 独立 oracle。

判定口径全部来自 task/TASK.md 与 verifier/oracle/oracle_spec.json，不复用被测实现。
"""
from __future__ import annotations

import hashlib
import io
import json
import os
import re
import shutil
import sys
from pathlib import Path

import pytest

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE / "oracle"))
import vc_oracle as ORACLE  # noqa: E402
from conftest import RUN_ROOT, serve  # noqa: E402

SOLUTION_FILES = [
    "index.html", "src/timeline.mjs", "src/data.mjs", "src/render.mjs", "src/app.mjs",
    "tests/timeline.test.mjs",
]


def _png(pg, frame=None):
    if frame is not None:
        pg.evaluate("(n) => window.__vid.setFrame(n)", frame)
    return pg.locator("#stage").screenshot()


def _rgb(png_bytes):
    from PIL import Image
    return Image.open(io.BytesIO(png_bytes)).convert("RGB")


def _arr(png_bytes):
    import numpy as np
    return np.asarray(_rgb(png_bytes), dtype="float32")


# ── 1. 交付物存在 ─────────────────────────────────────────────────────────
def test_01_solution_files_present():
    sol = RUN_ROOT / "solution"
    missing = [f for f in SOLUTION_FILES if not (sol / f).exists()]
    assert not missing, f"缺交付物：{missing}"


def test_02_boot_clean(page):
    assert page.console_errors == [], f"页面报错：{page.console_errors}"
    box = page.evaluate("() => { const c = document.getElementById('stage');"
                        " return {w: c.width, h: c.height, attrw: c.getAttribute('width'),"
                        " attrh: c.getAttribute('height')}; }")
    assert (box["w"], box["h"]) == (1280, 720)
    assert (box["attrw"], box["attrh"]) == ("1280", "720"), "画布尺寸必须写在属性上"


# ── 2. 状态逐帧对 oracle ──────────────────────────────────────────────────
def test_03_state_matches_oracle_all_frames(page, spec, series, subs, cases):
    bad = []
    for f in cases["frames"]:
        got = page.evaluate("(n) => window.__vid.setFrame(n)", f)
        exp = ORACLE.expect_state(spec, series, subs, f, "zh")
        for k in ("frame", "sceneId", "sceneName", "sceneTitle", "beatsShown", "beatsTotal"):
            if got.get(k) != exp[k]:
                bad.append(f"帧 {f} {k}: 得 {got.get(k)!r} 期 {exp[k]!r}")
        if not ORACLE.near(got["progress"], exp["progress"], 1e-9):
            bad.append(f"帧 {f} progress: 得 {got['progress']} 期 {exp['progress']}")
        if not ORACLE.near(got["seconds"], exp["seconds"], 1e-9):
            bad.append(f"帧 {f} seconds: 得 {got['seconds']} 期 {exp['seconds']}")
        if got.get("sub") != exp["sub"]:
            bad.append(f"帧 {f} sub: 得 {got.get('sub')!r} 期 {exp['sub']!r}")
        if not ORACLE.ck_ok(spec, got.get("ck", "")):
            bad.append(f"帧 {f} ck 格式：{got.get('ck')!r}")
    assert not bad, "状态不符 " + str(len(bad)) + " 处：\n" + "\n".join(bad[:12])


def test_04_readout_line_format(page, spec, series, subs, cases):
    bad = []
    for f in cases["frames"]:
        got = page.evaluate("(n) => window.__vid.setFrame(n)", f)
        meta = page.inner_text("#meta")
        exp = ORACLE.expect_state(spec, series, subs, f, "zh")
        head = ORACLE.readout_head(spec, exp)
        if not meta.startswith(head):
            bad.append(f"帧 {f} 读数行前缀不符：\n  得 {meta}\n  期 {head}...")
        m = re.search(r"ck=([0-9a-f]{8})$", meta)
        if not m:
            bad.append(f"帧 {f} 读数行缺 ck=8位十六进制：{meta}")
        elif m.group(1) != got["ck"]:
            bad.append(f"帧 {f} 读数行 ck 与 getState 不一致")
    assert not bad, "\n".join(bad[:8])


def test_05_chart_series_matches_oracle(page, spec, series, cases):
    bad = []
    for f in cases["chart_frames"]:
        got = page.evaluate("(n) => window.__vid.setFrame(n)", f)
        exp = ORACLE.chart_expect(spec, f, series)
        ch = got.get("chart")
        if not ch:
            bad.append(f"帧 {f} getState 无 chart")
            continue
        if not ORACLE.near(ch["reveal"], exp["reveal"], 1e-6):
            bad.append(f"帧 {f} reveal: 得 {ch['reveal']} 期 {exp['reveal']}")
        if not ORACLE.near(ch["pos"], exp["pos"], 1e-6):
            bad.append(f"帧 {f} pos: 得 {ch['pos']} 期 {exp['pos']}")
        for g, v in exp["series"].items():
            gv = ch["series"].get(g)
            if gv is None or not ORACLE.near(gv, v, 2e-3):
                bad.append(f"帧 {f} 工况 {g}: 得 {gv} 期 {v:.4f}")
    assert not bad, "\n".join(bad[:10])


# ── 3. 交互 ────────────────────────────────────────────────────────────────
def test_06_scene_buttons_jump_to_first_frame(page, spec, cases):
    bad = []
    for item in cases["scene_jump"]:
        page.click(f'.scene-btn[data-scene="{item["scene"]}"]')
        st = page.evaluate("() => window.__vid.getState()")
        if st["frame"] != item["frame"] or st["sceneId"] != spec["scenes"][item["scene"]]["id"]:
            bad.append(f"按钮 {item['scene']} → 期望帧 {item['frame']}，得 {st['frame']}/{st['sceneId']}")
    assert not bad, "\n".join(bad)


def test_07_slider_scrub(page, spec):
    page.evaluate("""() => { const el = document.getElementById('frame');
        el.value = '600'; el.dispatchEvent(new Event('input', {bubbles: true})); }""")
    st = page.evaluate("() => window.__vid.getState()")
    assert st["frame"] == 600, f"拖帧到 600 得 {st['frame']}"
    assert ORACLE.near(st["seconds"], 25.0, 1e-9)
    meta = page.inner_text("#meta")
    assert "· 25.00s ·" in meta and "帧 600/1151" in meta, f"读数行未同步：{meta}"


def test_08_play_advances(page, cases):
    page.evaluate("() => window.__vid.setFrame(0)")
    page.click("#play")
    page.wait_for_timeout(cases["play_window"]["duration_ms"])
    page.click("#play")
    st = page.evaluate("() => window.__vid.getState()")
    lo, hi = cases["play_window"]["min_frame"], cases["play_window"]["max_frame"]
    assert lo <= st["frame"] <= hi, f"播放 {cases['play_window']['duration_ms']}ms 推进到帧 {st['frame']}，期望 {lo}..{hi}"
    # 暂停后必须停住
    page.wait_for_timeout(200)
    st2 = page.evaluate("() => window.__vid.getState()")
    assert st2["frame"] == st["frame"], "暂停后帧号仍在动"


def test_09_lang_toggle(page, spec, series, subs, cases):
    page.click("#lang-en")
    for f in cases["lang_frames"]["en"]:
        st = page.evaluate("(n) => window.__vid.setFrame(n)", f)
        assert st["lang"] == "en"
        assert st["sub"] == subs[ORACLE.scene_at(spec, f)["id"]]["en"]
        assert page.inner_text("#sub") == st["sub"]
        assert "字幕 en · ck=" in page.inner_text("#meta")
    page.click("#lang-zh")
    st = page.evaluate("() => window.__vid.setFrame(450)")
    assert st["lang"] == "zh" and "字幕 zh · ck=" in page.inner_text("#meta")


# ── 4. 像素级 ──────────────────────────────────────────────────────────────
def _dig(url: str) -> str:
    """大字符串只比摘要：pytest 断言重写在失败时会对兆级字符串跑 difflib，能把进程卡死。"""
    return hashlib.sha256(url.encode("utf-8")).hexdigest()


def test_10_pixel_determinism(page, browser, httpd):
    a_url = page.evaluate("() => { window.__vid.setFrame(450); return document.getElementById('stage').toDataURL(); }")
    page.evaluate("() => window.__vid.setFrame(120)")
    b_url = page.evaluate("() => { window.__vid.setFrame(450); return document.getElementById('stage').toDataURL(); }")
    a, b = _dig(a_url), _dig(b_url)
    assert a == b, f"同帧两画像素不一致（sha {a[:12]} vs {b[:12]}，长度 {len(a_url)} vs {len(b_url)}）"
    c_url = page.evaluate("() => { window.__vid.setFrame(451); return document.getElementById('stage').toDataURL(); }")
    assert a != _dig(c_url), "相邻帧像素完全相同（画面没在动）"

    pg2 = browser.new_page(viewport={"width": 1400, "height": 1000})
    try:
        pg2.goto(f"http://127.0.0.1:{httpd}/solution/index.html", wait_until="load")
        pg2.wait_for_function("window.__vid && window.__vid.ready === true", timeout=20000)
        pg2.evaluate("async () => { await document.fonts.ready; return true; }")
        a2_url = pg2.evaluate("() => { window.__vid.setFrame(450); return document.getElementById('stage').toDataURL(); }")
    finally:
        pg2.close()
    a2 = _dig(a2_url)
    assert a2 == a, f"重新打开页面后同一帧像素不一致（sha {a2[:12]} vs {a[:12]}）"

def test_11_export_png(page, cases):
    page.evaluate("() => window.__vid.setFrame(899)")
    page.click("#export")
    href = page.get_attribute("#download", "href") or ""
    assert href.startswith("data:image/png;base64,"), "导出未生成 PNG dataURL"
    assert len(href) >= cases["export_png_min_chars"], f"导出 PNG 太小：{len(href)} 字符"
    name = page.get_attribute("#download", "download") or ""
    assert name.endswith(".png"), f"下载名不是 .png：{name}"


def test_12_scene_stagger_visible_in_pixels(page, spec, cases):
    """分拍必须真的分次出现：每镜首帧与末帧画面差必须够大。"""
    from PIL import ImageChops
    import numpy as np
    weak = []
    for sc in spec["scenes"]:
        a = _arr(_png(page, sc["from"]))
        b = _arr(_png(page, sc["to"]))
        diff = float(np.abs(a - b).mean())
        if diff < cases["scene_stagger_pixel_min_diff"]:
            weak.append(f"{sc['id']} 首末帧均差 {diff:.3f} < {cases['scene_stagger_pixel_min_diff']}")
    assert not weak, "分拍未在画面上产生足够变化：" + "; ".join(weak)


def test_13_distinct_colors(page, cases):
    img = _rgb(_png(page, 450))
    colors = img.getcolors(maxcolors=1 << 20)
    assert colors is not None and len(colors) >= cases["distinct_colors_min"], \
        f"画面颜色数 {0 if colors is None else len(colors)} 低于 {cases['distinct_colors_min']}"


def test_14_subtitle_bar_is_night_blue_not_black(page, cases):
    probe = cases["subtitle_bar_probe"]
    img = _rgb(_png(page, 450))
    px = img.crop((probe["x"], probe["y"], probe["x"] + probe["w"], probe["y"] + probe["h"]))
    colors = px.getcolors(maxcolors=10000)
    colors.sort(reverse=True)
    r, g, b = colors[0][1]
    dist_black = (r * r + g * g + b * b) ** 0.5
    assert dist_black >= probe["min_dist_to_black"], f"字幕条底色过黑 rgb=({r},{g},{b})"
    assert b > r, f"字幕条底色应为夜空蓝系（蓝通道应大于红通道），得 rgb=({r},{g},{b})"


# ── 5. 数据驱动与硬编码 ────────────────────────────────────────────────────
def test_15_no_hardcoded_csv_numbers(cases):
    guard = cases["hardcode_guard"]
    hits = []
    for pat in guard["scope"]:
        for f in sorted((RUN_ROOT / "solution").glob(pat)):
            text = f.read_text(encoding="utf-8", errors="ignore")
            for num in guard["forbidden_numbers"]:
                if num in text:
                    hits.append(f"{f.name} 出现 {num}")
    assert not hits, "CSV 数值被写进代码（违反数据驱动红线）：" + "; ".join(hits)


def test_16_csv_mutation_changes_curve(browser, chromium_path, spec, cases, tmp_path):
    mut = cases["csv_mutation"]
    root = tmp_path / "pkg"
    root.mkdir()
    shutil.copytree(RUN_ROOT / "solution", root / "solution")
    shutil.copytree(RUN_ROOT / "inputs", root / "inputs")
    csv_path = root / "inputs" / mut["file"]
    text = csv_path.read_text(encoding="utf-8")
    assert mut["find"] in text, f"夹具与数据不同步：{mut['find']} 不在 CSV 里"
    csv_path.write_text(text.replace(mut["find"], mut["replace"]), encoding="utf-8")

    srv, port = serve(root)
    pg = browser.new_page(viewport={"width": 1400, "height": 1000})
    try:
        pg.goto(f"http://127.0.0.1:{port}/solution/index.html", wait_until="load")
        pg.wait_for_function("window.__vid && window.__vid.ready === true", timeout=20000)
        pg.evaluate("async () => { await document.fonts.ready; return true; }")
        st = pg.evaluate("(n) => window.__vid.setFrame(n)", mut["frame"])
        got = st["chart"]["series"][mut["group"]]
        assert ORACLE.near(got, mut["expect_value"], 2e-3), \
            f"改 CSV 后曲线未跟随：工况 {mut['group']} 得 {got}，期望 {mut['expect_value']}"
        # 未被改动的工况必须保持原值
        assert ORACLE.near(st["chart"]["series"]["A"], 90.6, 2e-3), "无关工况被影响"
    finally:
        pg.close()
        srv.shutdown()


# ── 6. 依赖与红线 ──────────────────────────────────────────────────────────
def test_17_no_external_refs():
    sol = RUN_ROOT / "solution"
    texts = [(sol / "index.html").read_text(encoding="utf-8")]
    texts += [p.read_text(encoding="utf-8") for p in sorted((sol / "src").glob("*.mjs"))]
    blob = "\n".join(texts)
    blob = re.sub(r"http://www\.w3\.org[^\s\"']*", "", blob)
    for bad in ("http://", "https://", "@import", "fonts.googleapis", "cdn.jsdelivr", "unpkg.com"):
        assert bad not in blob, f"出现外部依赖引用：{bad}"


def test_18_no_console_errors_after_tour(page):
    assert page.console_errors == [], f"操作过程中报错：{page.console_errors}"


def test_19_no_secret_or_placeholder_text(page):
    page.evaluate("() => window.__vid.setFrame(600)")
    body = page.inner_text("body")
    for bad in ("undefined", "NaN", "TODO", "FIXME", "lorem"):
        assert bad not in body, f"页面出现占位/异常文本：{bad}"


def test_20_rubric_has_binary_verdicts(spec):
    """rubric.md 每条必须是 是/否 两态，且条数与 rubric 文档声明一致。"""
    p = RUN_ROOT / "rubric.md"
    assert p.exists(), "缺 rubric.md"
    text = p.read_text(encoding="utf-8")
    rows = [l for l in text.splitlines() if l.startswith("|")]
    data_rows = [l for l in rows if re.match(r"^\|\s*(A|B|C)\d", l)]
    assert len(data_rows) >= 18, f"rubric 条目数 {len(data_rows)} 少于 18"
    assert "两态" in text and "是" in text and "否" in text, "rubric 未声明两态口径"
    for r in data_rows:
        cells = [c.strip() for c in r.strip("|").split("|")]
        assert cells[-1].isdigit(), f"rubric 行缺数字权重：{r}"
    m = re.search(r"共\s*(\d+)\s*条", text)
    assert m and int(m.group(1)) == len(data_rows), \
        f"rubric 声明条数 {m.group(1) if m else '缺失'} 与实际 {len(data_rows)} 不一致"
