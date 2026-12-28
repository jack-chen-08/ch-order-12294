// src/timeline.mjs —— 时间轴纯函数（无 DOM / 无 Canvas 依赖，node --test 可直接跑）
// 口径全部来自 task/TASK.md 的硬规格表，改规格只改这里。

export const FPS = 24;
export const DURATION_S = 48;
export const TOTAL_FRAMES = FPS * DURATION_S; // 1152，合法帧号 0..1151
export const LAST_FRAME = TOTAL_FRAMES - 1;

export const CANVAS = { w: 1280, h: 720 };

// 7 镜：闭区间、相邻无缝、并集恰为 0..1151；beats = 分拍起始帧（绝对帧号）
export const SCENES = [
  { id: 'S1', name: '开场', from: 0, to: 95, beats: [24,  70], title: '岩萃 C2' },
  { id: 'S2', name: '三段冲煮', from: 96, to: 311, beats: [108,  190,  270], title: '三段冲煮，一器到底' },
  { id: 'S3', name: '萃取曲线', from: 312, to: 599, beats: [336,  460,  550], title: '三档烘焙的萃取温度曲线' },
  { id: 'S4', name: '三项指标', from: 600, to: 791, beats: [628,  716,  770], title: '三项硬指标' },
  { id: 'S5', name: '烘焙对照', from: 792, to: 959, beats: [816,  884,  940], title: '三档烘焙的上限偏差' },
  { id: 'S6', name: '噪声认证', from: 960, to: 1079, beats: [984,  1050], title: '噪声与认证' },
  { id: 'S7', name: '收尾', from: 1080, to: 1151, beats: [1104], title: '岩萃 C2 · 一杯好咖啡' },
];

export const LANGS = ['zh', 'en'];

export function clampFrame(n) {
  const v = Math.round(Number(n));
  if (!Number.isFinite(v)) return 0;
  return v < 0 ? 0 : v > LAST_FRAME ? LAST_FRAME : v;
}

// 换算单向唯一：frame = round(seconds * 24) / seconds = frame / 24
export function frameAt(seconds) { return clampFrame(Number(seconds) * FPS); }
export function secondsAt(frame) { return clampFrame(frame) / FPS; }

export function sceneIndexAt(frame) {
  const f = clampFrame(frame);
  for (let i = 0; i < SCENES.length; i++) {
    const s = SCENES[i];
    if (f >= s.from && f <= s.to) return i;
  }
  return SCENES.length - 1;
}
export function sceneAt(frame) { return SCENES[sceneIndexAt(frame)]; }
export function sceneFirstFrame(sceneIndex) { return SCENES[sceneIndex].from; }
export function beatsTotal(sceneIndex) { return SCENES[sceneIndex].beats.length; }

// 分拍计数口径：帧号 >= 分拍起始帧即计入（镜头首帧计数为 0）
export function beatsShown(frame, sceneIndex = sceneIndexAt(frame)) {
  const f = clampFrame(frame);
  const bs = SCENES[sceneIndex].beats;
  let n = 0;
  for (const b of bs) if (b <= f) n += 1;
  return n;
}

// 分拍淡入进度 0..1（18 帧淡入）
export const BEAT_FADE = 18;
export function beatAlpha(frame, sceneIndex, i) {
  const f = clampFrame(frame);
  const b = SCENES[sceneIndex].beats[i];
  if (b === undefined) return 0;
  const t = (f - b) / BEAT_FADE;
  return t <= 0 ? 0 : t >= 1 ? 1 : t;
}

export function progress(frame) { return clampFrame(frame) / TOTAL_FRAMES; }
export function sceneProgress(frame) {
  const f = clampFrame(frame);
  const s = sceneAt(f);
  const span = s.to - s.from;
  return span <= 0 ? 1 : (f - s.from) / span;
}

// FNV-1a 32 位，8 位十六进制小写
export function fnv1a(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

export function ckOf(st) {
  const chartPart = st.chart
    ? [
        st.chart.reveal.toFixed(4),
        Object.keys(st.chart.series).sort().map((k) => `${k}:${Number(st.chart.series[k]).toFixed(3)}`).join(','),
      ].join('|')
    : '-';
  const payload = [st.frame, st.sceneId, st.beatsShown, st.lang, st.sub || '', chartPart].join('/');
  return fnv1a(payload).toString(16).padStart(8, '0');
}

export function stateAt(frame, opts = {}) {
  const f = clampFrame(frame);
  const si = sceneIndexAt(f);
  const s = SCENES[si];
  const lang = opts.lang === 'en' ? 'en' : 'zh';
  const subRow = (opts.subtitles || {})[s.id] || {};
  const sub = String(subRow[lang] || '');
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
    sub,
    chart: opts.chart || null,
  };
  st.ck = ckOf(st);
  return st;
}

// 读数行（逐字格式见 TASK.md 第 5 条）
export function readoutLine(st) {
  return (
    `${st.sceneId} ${st.sceneName} · 帧 ${st.frame}/${LAST_FRAME} · ${st.seconds.toFixed(2)}s` +
    ` · 分拍 ${st.beatsShown}/${st.beatsTotal} · 字幕 ${st.lang} · ck=${st.ck}`
  );
}

// 角标（四位补零）
export function badgeLine(st) {
  return `${st.sceneId} ${String(st.frame).padStart(4, '0')}/${LAST_FRAME}`;
}
