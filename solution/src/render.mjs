// src/render.mjs —— 逐帧绘制（纯函数：同 (st, series) 必得同像素；禁随机数、禁系统时钟参与画面）
import { TOTAL_FRAMES, LAST_FRAME, SCENES, sceneProgress, beatAlpha, badgeLine } from './timeline.mjs';
import { groupKeys, groupStats } from './data.mjs';

// ── 视觉常量区（改母版只改这里）─────────────────────────────────────────────
export const PAL = {
  bg: ['#0C1024', '#0E142A', '#111A33', '#0C1024', '#0F1730', '#0D1426', '#101830'],
  bg2: ['#151F3D', '#18243F', '#1B2B52', '#151F3D', '#1C2947', '#16203A', '#1A2440'],
  accent: '#7BE0A8',
  accent2: '#A9B6FF',
  warn: '#FFB86B',
  text: '#EDF2FF',
  dim: '#8A96B8',
  subBg: '#101C33',
  cardBg: 'rgba(20,28,52,0.92)',
  cardEdge: '#31406B',
  font: '"Noto Sans CJK SC","Source Han Sans SC","Microsoft YaHei",system-ui,sans-serif',
  mono: '"DejaVu Sans Mono","Menlo",monospace',
};
export const GROUP_COLOR = { A: '#7BE0A8', B: '#A9B6FF', C: '#FFB86B' };
export const GROUP_LABEL = { A: 'A 浅烘 8 档', B: 'B 中烘 16 档', C: 'C 深烘 28 档' };
export const SUB_SIZE = { zh: 26, en: 22 };

function txt(ctx, s, x, y, o = {}) {
  const { size = 24, weight = 500, color = PAL.text, align = 'left', alpha = 1, family = PAL.font } = o;
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(String(s), x, y);
  ctx.restore();
}

function panel(ctx, x, y, w, h, o = {}) {
  const { fill = PAL.cardBg, edge = PAL.cardEdge, r = 14, alpha = 1, lw = 2 } = o;
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = lw;
  ctx.strokeStyle = edge;
  ctx.stroke();
  ctx.restore();
}

function background(ctx, W, H, si) {
  const g = ctx.createLinearGradient(0, 0, W * 0.35, H);
  g.addColorStop(0, PAL.bg[si]);
  g.addColorStop(1, PAL.bg2[si]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // 右下角柔光
  const r = ctx.createRadialGradient(W * 0.86, H * 0.18, 10, W * 0.86, H * 0.18, W * 0.5);
  r.addColorStop(0, 'rgba(123,224,168,0.10)');
  r.addColorStop(1, 'rgba(123,224,168,0)');
  ctx.fillStyle = r;
  ctx.fillRect(0, 0, W, H);
}

// ── S1 开场 ────────────────────────────────────────────────────────────────
function sceneS1(ctx, st, W, H) {
  const a0 = beatAlpha(st.frame, 0, 0);
  const a1 = beatAlpha(st.frame, 0, 1);
  const grow = Math.min(1, (st.frame - SCENES[0].from) / (SCENES[0].to - SCENES[0].from));
  panel(ctx, 64, 170, 720, 150, { alpha: a0 });
  txt(ctx, '岩萃 C2', 96, 250, { size: 64, weight: 800, alpha: a0 });
  txt(ctx, '全自动咖啡机 · 三段冲煮 · 58 dB 研磨档', 96, 296, { size: 26, color: PAL.accent, alpha: a0 });
  const chips = ['锥刀 40 档', '9 bar 萃取', 'YC-CERT-0412'];
  chips.forEach((c, i) => {
    const x = 64 + i * 250;
    panel(ctx, x, 380, 226, 64, { alpha: a1 });
    txt(ctx, c, x + 113, 421, { size: 22, align: 'center', alpha: a1 });
  });
  // 同心圆：随镜内进度扩散（纯函数，与帧号一一对应）
  for (let k = 0; k < 4; k += 1) {
    const t = (grow + k * 0.25) % 1;
    const rad = 30 + t * 170;
    ctx.save();
    ctx.globalAlpha = (1 - t) * 0.55 * a0;
    ctx.strokeStyle = PAL.accent2;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(1000, 300, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  txt(ctx, '虚构委托 · 脱敏数据', 1000, 520, { size: 18, color: PAL.dim, align: 'center', alpha: a1 });
}

// ── S2 三段冲煮 ────────────────────────────────────────────────────────────
function sceneS2(ctx, st, W, H) {
  const layers = [
    { name: '研磨组', note: '锥刀 40 档研磨', color: '#A9B6FF' },
    { name: '萃取头', note: '92℃ 恒温萃取', color: '#7BE0A8' },
    { name: '奶泡组', note: '3 bar 蒸汽奶泡', color: '#FFB86B' },
  ];
  layers.forEach((L, i) => {
    const a = beatAlpha(st.frame, 1, i);
    const y = 186 + i * 130;
    panel(ctx, 96, y, 700, 104, { alpha: a });
    ctx.save();
    ctx.globalAlpha = a;
    // 研磨纹理（竖线随帧号平移，纯函数）
    ctx.strokeStyle = L.color;
    ctx.lineWidth = 2;
    for (let gx = 0; gx < 26; gx += 1) {
      const xx = 120 + gx * 26 + ((st.frame + i * 7) % 26);
      ctx.beginPath();
      ctx.moveTo(xx, y + 12);
      ctx.lineTo(xx, y + 92);
      ctx.stroke();
    }
    ctx.restore();
    txt(ctx, L.name, 130, y + 48, { size: 30, weight: 700, alpha: a });
    txt(ctx, L.note, 130, y + 80, { size: 20, color: PAL.dim, alpha: a });
    txt(ctx, `0${i + 1}`, 760, y + 66, { size: 34, weight: 800, color: L.color, align: 'right', alpha: a });
  });
  const a2 = beatAlpha(st.frame, 1, 2);
  txt(ctx, '一键直出，走完三段', 96, 596, { size: 24, color: PAL.accent, alpha: a2 });
  txt(ctx, '萃取压力 9 bar', 1000, 240, { size: 26, color: PAL.accent2, alpha: a2 });

  // 右侧气路：三段折线箭头（随帧号推进）
  ctx.save();
  ctx.globalAlpha = a2;
  ctx.strokeStyle = PAL.accent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(880, 300);
  ctx.lineTo(1000, 300);
  ctx.lineTo(1000, 420);
  ctx.lineTo(1120, 420);
  ctx.stroke();
  ctx.restore();
}

// ── S3 萃取曲线（读 inputs/萃取数据.csv） ───────────────────────────────────
function sceneS3(ctx, st, W, H, series) {
  const a0 = beatAlpha(st.frame, 2, 0);
  const a1 = beatAlpha(st.frame, 2, 1);
  const a2 = beatAlpha(st.frame, 2, 2);
  const X0 = 140, Y0 = 560, PW = 940, PH = 400;
  const YMIN = 88, YMAX = 98;
  const yOf = (v) => Y0 - ((v - YMIN) / (YMAX - YMIN)) * PH;

  panel(ctx, 96, 150, 1088, 450, { alpha: a0 });
  // 网格 + y 轴刻度
  ctx.save();
  ctx.globalAlpha = a0;
  ctx.strokeStyle = 'rgba(138,150,184,0.28)';
  ctx.lineWidth = 1;
  for (let v = 88; v <= 98; v += 2) {
    ctx.beginPath();
    ctx.moveTo(X0, yOf(v));
    ctx.lineTo(X0 + PW, yOf(v));
    ctx.stroke();
  }
  ctx.restore();
  for (let v = 88; v <= 98; v += 2) {
    txt(ctx, String(v), X0 - 14, yOf(v) + 5, { size: 16, color: PAL.dim, align: 'right', family: PAL.mono, alpha: a0 });
  }
  txt(ctx, '℃', X0 - 14, yOf(98) - 16, { size: 15, color: PAL.dim, align: 'right', alpha: a0 });

  // 上限线（虚线 92.0）
  if (series && a2 > 0) {
    ctx.save();
    ctx.globalAlpha = a2;
    ctx.fillStyle = PAL.warn;
    // 虚线段用整数坐标 fillRect 手绘，不用 setLineDash：
    // Chromium 虚线抗锯齿像素会随绘制历史变化，会把「同帧重绘一致」打成假红
    for (let x = X0; x < X0 + PW; x += 18) {
      ctx.fillRect(x, Math.round(yOf(92)) - 1, 10, 2);
    }
    ctx.restore();
    txt(ctx, '上限线 92.0', X0 + 12, yOf(92) - 10, { size: 16, color: PAL.warn, alpha: a2 });
  }

  if (!series) return;
  const keys = groupKeys(series);
  const last = Math.max(1, series[keys[0]].meas.length - 1);
  const reveal = st.chart ? st.chart.reveal : 0;

  // 折线（按 reveal 截断到当前 pos）
  keys.forEach((k) => {
    const vals = series[k].meas;
    const pos = reveal * last;
    const i0 = Math.floor(pos);
    const i1 = Math.min(last, i0 + 1);
    const tt = pos - i0;
    const vNow = vals[i0] + (vals[i1] - vals[i0]) * tt;
    ctx.save();
    ctx.globalAlpha = a1;
    ctx.strokeStyle = GROUP_COLOR[k] || PAL.accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i <= last; i += 1) {
      if (i > pos) break;
      const x = X0 + (i / last) * PW;
      const y = yOf(vals[i]);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.lineTo(X0 + (pos / last) * PW, yOf(vNow));
    ctx.stroke();
    ctx.restore();
    // 数据点
    for (let i = 0; i <= last; i += 1) {
      if (i > pos) break;
      ctx.save();
      ctx.globalAlpha = a1;
      ctx.fillStyle = GROUP_COLOR[k] || PAL.accent;
      ctx.beginPath();
      ctx.arc(X0 + (i / last) * PW, yOf(vals[i]), 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // 当前读数
    // 读数标签避让 92.0 上限线：线上方画在上、线下方画在下
    const dy = vNow >= 92 ? -14 : 30;
    txt(ctx, `${k} ${vNow.toFixed(1)}`, X0 + (pos / last) * PW + 12, yOf(vNow) + dy,
      { size: 18, weight: 700, color: GROUP_COLOR[k] || PAL.accent, alpha: a1 });
  });

  // 图例
  keys.forEach((k, i) => {
    const lx = 160 + i * 220;
    ctx.save();
    ctx.globalAlpha = a1;
    ctx.fillStyle = GROUP_COLOR[k] || PAL.accent;
    ctx.fillRect(lx, 172, 22, 10);
    ctx.restore();
    txt(ctx, GROUP_LABEL[k] || k, lx + 32, 184, { size: 18, color: PAL.text, alpha: a1 });
  });
  txt(ctx, '采样点 0 / 15 / 30 / 45 秒', X0 + PW, 184, { size: 16, color: PAL.dim, align: 'right', alpha: a0 });
}

// ── S4 三项指标 ────────────────────────────────────────────────────────────
function sceneS4(ctx, st, W, H) {
  const cards = [
    { k: '萃取压力', v: '9', u: 'bar', note: '恒定 9 bar 出杯' },
    { k: '研磨档位', v: '40', u: '档', note: '锥刀无级调节' },
    { k: '锅炉功率', v: '1200', u: 'W', note: '预热 3 分钟' },
  ];
  cards.forEach((c, i) => {
    const a = beatAlpha(st.frame, 3, i);
    const x = 80 + i * 380;
    panel(ctx, x, 200, 340, 250, { alpha: a });
    txt(ctx, c.k, x + 30, 250, { size: 24, color: PAL.dim, alpha: a });
    txt(ctx, c.v, x + 30, 350, { size: 84, weight: 800, color: PAL.accent, alpha: a });
    txt(ctx, c.u, x + 30 + String(c.v).length * 52, 350, { size: 26, color: PAL.accent2, alpha: a });
    txt(ctx, c.note, x + 30, 412, { size: 18, color: PAL.dim, alpha: a });
  });
  const a3 = beatAlpha(st.frame, 3, 2);
  txt(ctx, '实测样机 · 虚构数据', 80, 520, { size: 20, color: PAL.dim, alpha: a3 });
}

// ── S5 烘焙对照（读 CSV 统计） ─────────────────────────────────────────────
function sceneS5(ctx, st, W, H, series) {
  if (!series) return;
  const stats = groupStats(series);
  const keys = groupKeys(series);
  const a0 = beatAlpha(st.frame, 4, 0);
  const a1 = beatAlpha(st.frame, 4, 1);
  const a2 = beatAlpha(st.frame, 4, 2);
  const maxMean = Math.max(...keys.map((k) => stats[k].maxDev), 0.001);

  panel(ctx, 96, 160, 1088, 420, { alpha: a0 });
  txt(ctx, '与上限线最大偏差 ℃（四个采样点）', 130, 206, { size: 22, color: PAL.dim, alpha: a0 });
  keys.forEach((k, i) => {
    const y = 250 + i * 96;
    const w = (stats[k].maxDev / maxMean) * 700;
    const a = [a0, a1, a2][i] === undefined ? a2 : [a0, a1, a2][i];
    txt(ctx, GROUP_LABEL[k] || k, 130, y + 34, { size: 24, weight: 600, alpha: a });
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(237,242,255,0.10)';
    ctx.fillRect(360, y, 700, 44);
    ctx.fillStyle = GROUP_COLOR[k] || PAL.accent;
    ctx.fillRect(360, y, w, 44);
    ctx.restore();
    txt(ctx, `${stats[k].maxDev.toFixed(1)}`, 360 + w + 14, y + 32, { size: 22, weight: 700, family: PAL.mono, alpha: a });
    txt(ctx, `均值 ${stats[k].mean.toFixed(1)} ℃`, 1060, y + 32, { size: 18, color: PAL.dim, align: 'right', alpha: a });
  });
  txt(ctx, '上限线 92.0 ℃ · 温度值来自 inputs/萃取数据.csv', 130, 556, { size: 18, color: PAL.dim, alpha: a2 });
}

// ── S6 噪声认证 ────────────────────────────────────────────────────────────
function sceneS6(ctx, st, W, H) {
  const a0 = beatAlpha(st.frame, 5, 0);
  const a1 = beatAlpha(st.frame, 5, 1);
  panel(ctx, 64, 200, 520, 170, { alpha: a0 });
  txt(ctx, 'YC-CERT-0412', 96, 292, { size: 56, weight: 800, color: PAL.accent2, alpha: a0 });
  txt(ctx, '自撰认证编号（非真实认证）', 96, 340, { size: 20, color: PAL.dim, alpha: a0 });
  // 四档研磨噪音阶梯（装饰性小图，纯常量）
  const bars = [58, 64, 71, 78];
  panel(ctx, 620, 200, 580, 240, { alpha: a1 });
  bars.forEach((v, i) => {
    const bh = ((v - 50) / 30) * 150;
    ctx.save();
    ctx.globalAlpha = a1;
    ctx.fillStyle = i === 0 ? PAL.accent : 'rgba(169,182,255,0.55)';
    ctx.fillRect(670 + i * 120, 400 - bh, 70, bh);
    ctx.restore();
    txt(ctx, `${v} dB`, 705 + i * 120, 420, { size: 16, color: PAL.dim, align: 'center', alpha: a1 });
  });
  txt(ctx, '四档研磨噪音', 660, 248, { size: 22, color: PAL.text, alpha: a1 });
  // 交付项
  ['冲煮手柄 一套', '萃取记录表 一份', '清洁说明书 一份'].forEach((t, i) => {
    txt(ctx, `· ${t}`, 64, 470 + i * 44, { size: 22, alpha: a1 });
  });
  txt(ctx, '逐台抽检 · 留档可追溯', 620, 500, { size: 20, color: PAL.dim, alpha: a1 });
}

// ── S7 收尾 ────────────────────────────────────────────────────────────────
function sceneS7(ctx, st, W, H) {
  const a0 = beatAlpha(st.frame, 6, 0);
  panel(ctx, 140, 190, 1000, 240, { alpha: a0 });
  txt(ctx, '岩萃 C2', W / 2, 320, { size: 84, weight: 800, align: 'center', alpha: a0 });
  txt(ctx, '把一杯好咖啡留给你', W / 2, 388, { size: 30, color: PAL.accent, align: 'center', alpha: a0 });
  txt(ctx, '岩萃咖啡器具（虚构） · 脱敏虚拟委托', W / 2, 490, { size: 20, color: PAL.dim, align: 'center', alpha: a0 });
}

export function draw(ctx, st, W, H, extra = {}) {
  const series = extra.series || null;
  const si = st.sceneIndex;
  background(ctx, W, H, si);

  // 标题 + 随镜内进度展开的短线
  txt(ctx, SCENES[si].title, 64, 92, { size: 44, weight: 800 });
  ctx.save();
  ctx.strokeStyle = PAL.accent;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(64, 112);
  ctx.lineTo(64 + 260 * sceneProgress(st.frame), 112);
  ctx.stroke();
  ctx.restore();

  if (st.sceneId === 'S1') sceneS1(ctx, st, W, H);
  else if (st.sceneId === 'S2') sceneS2(ctx, st, W, H);
  else if (st.sceneId === 'S3') sceneS3(ctx, st, W, H, series);
  else if (st.sceneId === 'S4') sceneS4(ctx, st, W, H);
  else if (st.sceneId === 'S5') sceneS5(ctx, st, W, H, series);
  else if (st.sceneId === 'S6') sceneS6(ctx, st, W, H);
  else sceneS7(ctx, st, W, H);

  // 镜号角标（四位补零）
  txt(ctx, badgeLine(st), W - 40, 62, { size: 20, color: PAL.dim, align: 'right', family: PAL.mono });

  // 字幕条（夜空蓝 #101C33，非纯黑）
  panel(ctx, 40, 618, W - 80, 66, { fill: PAL.subBg, edge: 'rgba(49,64,107,0.9)', r: 10 });
  ctx.save();
  ctx.fillStyle = PAL.accent;
  ctx.fillRect(40, 618, 6, 66);
  ctx.restore();
  txt(ctx, st.sub, 70, 661, { size: SUB_SIZE[st.lang] || 24, weight: 600, color: PAL.text });

  // 全片进度条
  ctx.save();
  ctx.fillStyle = 'rgba(138,150,184,0.25)';
  ctx.fillRect(0, H - 8, W, 8);
  ctx.fillStyle = PAL.accent;
  ctx.fillRect(0, H - 8, W * st.progress, 8);
  ctx.restore();
  txt(ctx, `${st.frame}/${LAST_FRAME}`, W / 2, H - 20, { size: 16, color: PAL.dim, align: 'center', family: PAL.mono });
}

export function frameCount() { return TOTAL_FRAMES; }
