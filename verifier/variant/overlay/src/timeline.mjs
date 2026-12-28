// 变体实现（variant/overlay/src/timeline.mjs）
// 口径与 reference 相同，但数据结构与算法全部换一套：
//   ① 镜表按「每镜时长」声明 + 前缀和展开（非手写闭区间）
//   ② 取镜用二分查找（非线性扫描）
//   ③ 分拍计数用单调数组 + 上界二分（非逐项比较）
//   ④ 指纹用 djb2（非 FNV-1a），载荷字段顺序也不同
export const FPS = 24;
export const DURATION_S = 48;
export const TOTAL_FRAMES = FPS * DURATION_S;
export const LAST_FRAME = TOTAL_FRAMES - 1;
export const CANVAS = { w: 1280, h: 720 };
export const LANGS = ['zh', 'en'];

const TABLE = [
  { id: 'S1', name: '开场', len: 96, title: '岩萃 C2', beats: [24,  70] },
  { id: 'S2', name: '三段冲煮', len: 216, title: '三段冲煮，一器到底', beats: [108,  190,  270] },
  { id: 'S3', name: '萃取曲线', len: 288, title: '三档烘焙的萃取温度曲线', beats: [336,  460,  550] },
  { id: 'S4', name: '三项指标', len: 192, title: '三项硬指标', beats: [628,  716,  770] },
  { id: 'S5', name: '烘焙对照', len: 168, title: '三档烘焙的上限偏差', beats: [816,  884,  940] },
  { id: 'S6', name: '噪声认证', len: 120, title: '噪声与认证', beats: [984,  1050] },
  { id: 'S7', name: '收尾', len: 72, title: '岩萃 C2 · 一杯好咖啡', beats: [1104] },
];

const PREFIX = [0];
TABLE.forEach((r, i) => PREFIX.push(PREFIX[i] + r.len));

export const SCENES = TABLE.map((r, i) => ({
  id: r.id, name: r.name, title: r.title,
  from: PREFIX[i], to: PREFIX[i + 1] - 1,
  beats: r.beats.slice(),
}));

export function clampFrame(n) {
  const v = Math.round(Number(n));
  if (!Number.isFinite(v)) return 0;
  if (v < 0) return 0;
  return v > LAST_FRAME ? LAST_FRAME : v;
}

export function frameAt(seconds) { return clampFrame(Number(seconds) * FPS); }
export function secondsAt(frame) { return clampFrame(frame) / FPS; }

export function sceneIndexAt(frame) {
  const f = clampFrame(frame);
  let lo = 0;
  let hi = PREFIX.length - 2;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (PREFIX[mid] <= f) lo = mid; else hi = mid - 1;
  }
  return lo;
}

export function sceneAt(frame) { return SCENES[sceneIndexAt(frame)]; }
export function sceneFirstFrame(sceneIndex) { return SCENES[sceneIndex].from; }
export function beatsTotal(sceneIndex) { return SCENES[sceneIndex].beats.length; }

function upperBound(arr, x) {
  let lo = 0;
  let hi = arr.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (arr[mid] <= x) lo = mid + 1; else hi = mid;
  }
  return lo;
}

export function beatsShown(frame, sceneIndex = sceneIndexAt(frame)) {
  const f = clampFrame(frame);
  return upperBound(SCENES[sceneIndex].beats, f);
}

export const BEAT_FADE = 18;

export function beatAlpha(frame, sceneIndex, i) {
  const b = SCENES[sceneIndex].beats[i];
  if (b === undefined) return 0;
  const t = (clampFrame(frame) - b) / BEAT_FADE;
  if (t <= 0) return 0;
  return t >= 1 ? 1 : t;
}

export function progress(frame) { return clampFrame(frame) / TOTAL_FRAMES; }

export function sceneProgress(frame) {
  const f = clampFrame(frame);
  const s = sceneAt(f);
  const span = s.to - s.from;
  return span <= 0 ? 1 : (f - s.from) / span;
}

export function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

function djb2(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i += 1) {
    h = ((h * 33) ^ str.charCodeAt(i)) >>> 0;
  }
  return h >>> 0;
}

export function ckOf(st) {
  const cv = st.chart
    ? Object.keys(st.chart.series).sort().map((k) => `${k}=${Number(st.chart.series[k]).toFixed(3)}`).join(';')
      + `@${st.chart.reveal.toFixed(4)}`
    : 'none';
  const payload = [st.sceneId, st.frame, st.beatsShown, st.lang, st.sub || '', cv].join('#');
  return djb2(payload).toString(16).padStart(8, '0');
}

export function stateAt(frame, opts = {}) {
  const f = clampFrame(frame);
  const si = sceneIndexAt(f);
  const s = SCENES[si];
  const lang = opts.lang === 'en' ? 'en' : 'zh';
  const row = (opts.subtitles || {})[s.id] || {};
  const st = {
    frame: f,
    sceneId: s.id,
    sceneName: s.name,
    sceneIndex: si,
    sceneTitle: s.title,
    beatsShown: beatsShown(f, si),
    beatsTotal: s.beats.length,
    progress: progress(f),
    seconds: secondsAt(f),
    lang,
    sub: String(row[lang] || ''),
    chart: opts.chart || null,
  };
  st.ck = ckOf(st);
  return st;
}

export function readoutLine(st) {
  return `${st.sceneId} ${st.sceneName} · 帧 ${st.frame}/${LAST_FRAME} · ${st.seconds.toFixed(2)}s`
    + ` · 分拍 ${st.beatsShown}/${st.beatsTotal} · 字幕 ${st.lang} · ck=${st.ck}`;
}

export function badgeLine(st) {
  return `${st.sceneId} ${String(st.frame).padStart(4, '0')}/${LAST_FRAME}`;
}
