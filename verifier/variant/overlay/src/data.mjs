// 变体实现（variant/overlay/src/data.mjs）
// 同口径、不同实现：整表先拆成二维数组再按列名下标取值；预分配定长数组；插值用分段表查。
export const COLS = { group: '工况', idx: '采样点', ref: '上限线', meas: '实测温度' };

export function parseCsv(text) {
  const lines = String(text == null ? '' : text)
    .replace(/\uFEFF/g, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && l[0] !== '#');
  if (lines.length === 0) return { head: [], rows: [] };
  const cells = lines.map((l) => l.split(',').map((c) => c.trim()));
  const head = cells.shift();
  if (cells.length === 0) throw new Error('CSV 行数不足：只有表头没有数据行');
  const need = [COLS.group, COLS.idx, COLS.ref, COLS.meas];
  const at = {};
  for (const name of need) {
    const i = head.indexOf(name);
    if (i < 0) throw new Error(`CSV 缺列：${name}`);
    at[name] = i;
  }
  const rows = cells.map((c, n) => {
    const row = {};
    head.forEach((h, i) => { row[h] = c[i]; });
    if (!(COLS.group in row)) throw new Error(`第 ${n + 2} 行缺工况`);
    return row;
  });
  return { head, rows, index: at };
}

export function seriesFrom(csvText) {
  const { rows } = parseCsv(csvText);
  const bucket = new Map();
  for (const r of rows) {
    const g = r[COLS.group];
    const i = Number(r[COLS.idx]);
    if (!bucket.has(g)) bucket.set(g, { ref: new Map(), meas: new Map() });
    bucket.get(g).ref.set(i, Number(r[COLS.ref]));
    bucket.get(g).meas.set(i, Number(r[COLS.meas]));
  }
  const out = {};
  for (const g of [...bucket.keys()].sort()) {
    const b = bucket.get(g);
    const n = Math.max(...b.meas.keys()) + 1;
    const ref = new Array(n);
    const meas = new Array(n);
    for (let i = 0; i < n; i += 1) {
      ref[i] = b.ref.get(i);
      meas[i] = b.meas.get(i);
      if (!Number.isFinite(meas[i])) throw new Error(`工况 ${g} 采样点 ${i} 实测温度非法：${b.meas.get(i)}`);
    }
    out[g] = { ref, meas };
  }
  return out;
}

export function groupKeys(series) {
  return Object.keys(series).sort();
}

export function lastIdxOf(series) {
  let last = 0;
  for (const k of groupKeys(series)) last = Math.max(last, series[k].meas.length - 1);
  return last;
}

export function lerp(a, b, t) { return a * (1 - t) + b * t; }

export function chartAt(frame, series, scene) {
  if (!series) return null;
  const span = scene.to - scene.from;
  const reveal = span <= 0 ? 1 : Math.min(1, Math.max(0, (frame - scene.from) / span));
  const last = lastIdxOf(series);
  const pos = reveal * last;
  const i0 = Math.min(last, Math.trunc(pos));
  const i1 = Math.min(last, i0 + 1);
  const t = pos - i0;
  const vals = {};
  for (const k of groupKeys(series)) {
    const m = series[k].meas;
    vals[k] = t === 0 ? m[i0] : lerp(m[i0], m[i1], t);
  }
  return { reveal, pos, lastIdx: last, series: vals };
}

export function groupStats(series) {
  const out = {};
  for (const k of groupKeys(series)) {
    const { meas, ref } = series[k];
    let sum = 0;
    let maxDev = 0;
    for (let i = 0; i < meas.length; i += 1) {
      sum += meas[i];
      maxDev = Math.max(maxDev, Math.abs(meas[i] - ref[i]));
    }
    out[k] = { ref: ref[0], mean: sum / meas.length, maxDev, n: meas.length };
  }
  return out;
}
