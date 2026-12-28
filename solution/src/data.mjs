// src/data.mjs —— CSV 解析 + 曲线插值（纯函数，无 DOM）

export const COLS = { group: '工况', idx: '采样点', ref: '上限线', meas: '实测温度' };

export function parseCsv(text) {
  const raw = String(text ?? '').replace(/^\uFEFF/, '');
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'));
  if (lines.length < 2) throw new Error('CSV 行数不足：至少需要表头 + 1 行数据');
  const head = lines.shift().split(',').map((s) => s.trim());
  for (const c of Object.values(COLS)) {
    if (!head.includes(c)) throw new Error(`CSV 缺列「${c}」，实得表头：${head.join(',')}`);
  }
  const rows = lines.map((l, i) => {
    const cells = l.split(',').map((s) => s.trim());
    if (cells.length < head.length) throw new Error(`CSV 第 ${i + 2} 行列数不足：${l}`);
    const o = {};
    head.forEach((h, k) => { o[h] = cells[k]; });
    const g = o[COLS.group];
    const idx = Number(o[COLS.idx]);
    const ref = Number(o[COLS.ref]);
    const meas = Number(o[COLS.meas]);
    if (!g) throw new Error(`CSV 第 ${i + 2} 行缺工况`);
    if (!Number.isFinite(idx) || !Number.isFinite(ref) || !Number.isFinite(meas)) {
      throw new Error(`CSV 第 ${i + 2} 行含非数值：${l}`);
    }
    return { group: g, idx, ref, meas };
  });
  return { head, rows };
}

// 按工况归并成序列：{ A: { ref:[], meas:[] }, ... }
export function seriesFrom(csvText) {
  const { rows } = parseCsv(csvText);
  const series = {};
  for (const r of rows) {
    if (!series[r.group]) series[r.group] = { ref: [], meas: [] };
    series[r.group].ref[r.idx] = r.ref;
    series[r.group].meas[r.idx] = r.meas;
  }
  for (const k of Object.keys(series)) {
    const need = series[k].meas.length;
    for (let i = 0; i < need; i += 1) {
      if (!Number.isFinite(series[k].meas[i])) throw new Error(`工况 ${k} 缺采样点 ${i}`);
      if (!Number.isFinite(series[k].ref[i])) series[k].ref[i] = series[k].ref[0];
    }
  }
  return series;
}

export function groupKeys(series) {
  return Object.keys(series).sort();
}

export function lastIdxOf(series) {
  const keys = groupKeys(series);
  return keys.length ? series[keys[0]].meas.length - 1 : 0;
}

export function lerp(a, b, t) { return a + (b - a) * t; }

// S3 曲线在某一帧的状态：reveal 由镜区间决定，pos 为采样点位置（0..lastIdx）
export function chartAt(frame, series, scene) {
  if (!series) return null;
  const span = scene.to - scene.from;
  const reveal = span <= 0 ? 1 : Math.max(0, Math.min(1, (frame - scene.from) / span));
  const last = lastIdxOf(series);
  const pos = reveal * last;
  const i0 = Math.floor(pos);
  const i1 = Math.min(last, i0 + 1);
  const t = pos - i0;
  const out = {};
  for (const k of groupKeys(series)) {
    out[k] = lerp(series[k].meas[i0], series[k].meas[i1], t);
  }
  return { reveal, pos, lastIdx: last, series: out };
}

// S5 用的统计：均值与对上限线的最大偏差
export function groupStats(series) {
  const out = {};
  for (const k of groupKeys(series)) {
    const meas = series[k].meas;
    const ref = series[k].ref;
    const mean = meas.reduce((a, b) => a + b, 0) / meas.length;
    const maxDev = Math.max(...meas.map((m, i) => Math.abs(m - ref[i])));
    out[k] = { ref: ref[0], mean, maxDev, n: meas.length };
  }
  return out;
}
