#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""独立 oracle：按 task/TASK.md 的规格表独立重算期望状态，不 import 被测 JS。

只做「规格 → 期望值」的算术，不关心实现怎么写。
"""
from __future__ import annotations

import json
import re
from pathlib import Path

SPEC_PATH = Path(__file__).with_name("oracle_spec.json")


def load_spec() -> dict:
    return json.loads(SPEC_PATH.read_text(encoding="utf-8"))


# ── 输入解析（独立实现，不复用被测 parseCsv）──────────────────────────────
def parse_series(csv_text: str) -> dict[str, dict[str, list[float]]]:
    lines = [l.strip() for l in csv_text.replace("\ufeff", "").splitlines()]
    lines = [l for l in lines if l and not l.startswith("#")]
    head = [c.strip() for c in lines[0].split(",")]
    ix = {name: head.index(name) for name in ("工况", "采样点", "上限线", "实测温度")}
    out: dict[str, dict[str, list[float]]] = {}
    for line in lines[1:]:
        cells = [c.strip() for c in line.split(",")]
        g = cells[ix["工况"]]
        i = int(cells[ix["采样点"]])
        out.setdefault(g, {"ref": [], "meas": []})
        out[g]["ref"].append(float(cells[ix["上限线"]]))  # 顺序即采样点顺序
        out[g]["meas"].append(float(cells[ix["实测温度"]]))
        assert len(out[g]["meas"]) - 1 == i, f"工况 {g} 采样点编号不连续"
    return out


def load_inputs(inputs_dir: Path) -> tuple[dict, dict]:
    csv_text = (inputs_dir / "萃取数据.csv").read_text(encoding="utf-8")
    subs = json.loads((inputs_dir / "字幕_zh_en.json").read_text(encoding="utf-8"))
    return parse_series(csv_text), subs


# ── 期望状态 ──────────────────────────────────────────────────────────────
def scene_at(spec: dict, frame: int) -> dict:
    f = max(0, min(spec["last_frame"], int(frame)))
    for s in spec["scenes"]:
        if s["from"] <= f <= s["to"]:
            return s
    raise AssertionError(f"帧 {frame} 不在任何镜区间内（镜表不连续）")


def beats_shown(scene: dict, frame: int) -> int:
    return sum(1 for b in scene["beats"] if b <= frame)


def chart_expect(spec: dict, frame: int, series: dict) -> dict | None:
    sc = next(s for s in spec["scenes"] if s["id"] == spec["chart_scene"])
    if not (sc["from"] <= frame <= sc["to"]):
        return None
    span = sc["to"] - sc["from"]
    reveal = max(0.0, min(1.0, (frame - sc["from"]) / span))
    last = max(len(v["meas"]) for v in series.values()) - 1
    pos = reveal * last
    i0 = int(pos)
    i1 = min(last, i0 + 1)
    t = pos - i0
    vals = {k: v["meas"][i0] + (v["meas"][i1] - v["meas"][i0]) * t for k, v in series.items()}
    return {"reveal": reveal, "pos": pos, "series": vals}


def expect_state(spec: dict, series: dict, subs: dict, frame: int, lang: str = "zh") -> dict:
    f = max(0, min(spec["last_frame"], int(frame)))
    sc = scene_at(spec, f)
    return {
        "frame": f,
        "sceneId": sc["id"],
        "sceneName": sc["name"],
        "sceneTitle": sc["title"],
        "beatsShown": beats_shown(sc, f),
        "beatsTotal": len(sc["beats"]),
        "progress": f / spec["total_frames"],
        "seconds": f / spec["fps"],
        "lang": lang,
        "sub": subs[sc["id"]][lang],
        "chart": chart_expect(spec, f, series),
    }


def readout_head(spec: dict, exp: dict) -> str:
    """读数行去掉 ck 段的前缀部分（ck 由实现自定算法，只校格式）。"""
    # 秒数格式对齐 JS Number.toFixed(2)：对精确二进制值四舍五入（round half up）
    from fractions import Fraction
    q = Fraction(int(exp["frame"]), int(spec["fps"])) * 100
    ip = q.numerator // q.denominator
    if q - ip >= Fraction(1, 2):
        ip += 1
    sec = round(ip / 100, 2)
    full = spec["readout_template"].format(
        sceneId=exp["sceneId"], sceneName=exp["sceneName"], frame=exp["frame"],
        last_frame=spec["last_frame"], seconds=sec, beatsShown=exp["beatsShown"],
        beatsTotal=exp["beatsTotal"], lang=exp["lang"], ck="XXXXXXXX",
    )
    return full.split("ck=")[0]


def badge(spec: dict, frame: int) -> str:
    sc = scene_at(spec, frame)
    return spec["badge_template"].format(sceneId=sc["id"], frame=int(frame), last_frame=spec["last_frame"])


def ck_ok(spec: dict, ck: str) -> bool:
    return bool(re.match(spec["ck_pattern"], str(ck)))


def near(a, b, tol=1e-6) -> bool:
    return abs(float(a) - float(b)) <= tol
