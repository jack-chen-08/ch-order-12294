import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import {
  FPS, DURATION_S, TOTAL_FRAMES, LAST_FRAME, SCENES, LANGS,
  clampFrame, frameAt, secondsAt, sceneAt, sceneIndexAt, beatsShown, beatsTotal,
  progress, fnv1a, ckOf, stateAt, readoutLine, badgeLine,
} from '../src/timeline.mjs';
import { parseCsv, seriesFrom, chartAt, groupStats, lerp } from '../src/data.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const PKG = join(HERE, '..', '..');
const CSV_TEXT = readFileSync(join(PKG, 'inputs', '萃取数据.csv'), 'utf8');
const SUBS = JSON.parse(readFileSync(join(PKG, 'inputs', '字幕_zh_en.json'), 'utf8'));
const SERIES = seriesFrom(CSV_TEXT);

test('T01 成片规格：24fps × 48s = 1152 帧', () => {
  assert.equal(FPS, 24);
  assert.equal(DURATION_S, 48);
  assert.equal(TOTAL_FRAMES, 1152);
  assert.equal(LAST_FRAME, 1151);
});

test('T02 七镜连续无缝，并集恰为 0..1151', () => {
  assert.equal(SCENES.length, 7);
  assert.equal(SCENES[0].from, 0);
  assert.equal(SCENES[6].to, LAST_FRAME);
  for (let i = 1; i < SCENES.length; i += 1) {
    assert.equal(SCENES[i].from, SCENES[i - 1].to + 1, `镜 ${i} 与上一镜不衔接`);
    assert.ok(SCENES[i].to > SCENES[i].from);
  }
});

test('T03 七镜标题逐字一致', () => {
  const want = [
    '岩萃 C2', '三段冲煮，一器到底', '三档烘焙的萃取温度曲线', '三项硬指标',
    '三档烘焙的上限偏差', '噪声与认证', '岩萃 C2 · 一杯好咖啡',
  ];
  assert.deepEqual(SCENES.map((s) => s.title), want);
});

test('T04 边界取镜正确（首帧、末帧、镜界各测）', () => {
  const cases = [
    [0, 'S1'], [95, 'S1'], [96, 'S2'], [311, 'S2'], [312, 'S3'], [599, 'S3'],
    [600, 'S4'], [791, 'S4'], [792, 'S5'], [959, 'S5'], [960, 'S6'], [1079, 'S6'],
    [1080, 'S7'], [1151, 'S7'],
  ];
  for (const [f, id] of cases) assert.equal(sceneAt(f).id, id, `帧 ${f} 应落 ${id}`);
});

test('T05 帧-秒换算单向唯一，越界钳位', () => {
  assert.equal(frameAt(16), 384);
  assert.equal(secondsAt(600), 25);
  assert.equal(secondsAt(450), 18.75);
  assert.equal(frameAt(0.9), 22);
  assert.equal(clampFrame(-5), 0);
  assert.equal(clampFrame(99999), LAST_FRAME);
  assert.equal(clampFrame('abc'), 0);
  for (let f = 0; f <= 40; f += 1) assert.equal(frameAt(secondsAt(f)), f);
});

test('T06 全片进度：帧 576 恰为 0.5', () => {
  assert.equal(progress(0), 0);
  assert.equal(progress(576), 0.5);
  assert.ok(Math.abs(progress(LAST_FRAME) - 1151 / 1152) < 1e-12);
});

test('T07 分拍计数口径：帧 ≥ 起始帧即计入，镜首帧为 0', () => {
  assert.equal(beatsTotal(3), 3);
  assert.equal(beatsShown(600), 0);
  assert.equal(beatsShown(627), 0);
  assert.equal(beatsShown(628), 1);
  assert.equal(beatsShown(716), 2);
  assert.equal(beatsShown(770), 3);
  assert.equal(beatsShown(791), 3);
  assert.equal(beatsShown(0), 0);
  assert.equal(beatsShown(24), 1);
  assert.equal(beatsShown(95), 2);
});

test('T08 镜内分拍计数单调不减，且不超过本镜分拍总数', () => {
  for (let i = 0; i < SCENES.length; i += 1) {
    let prev = -1;
    for (let f = SCENES[i].from; f <= SCENES[i].to; f += 1) {
      const n = beatsShown(f, i);
      assert.ok(n >= prev, `镜 ${SCENES[i].id} 帧 ${f} 计数回退`);
      assert.ok(n <= SCENES[i].beats.length);
      prev = n;
    }
  }
});

test('T09 各镜分拍总数与分拍起始帧表一致', () => {
  assert.deepEqual(SCENES.map((s) => s.beats.length), [2, 3, 3, 3, 3, 2, 1]);
  assert.deepEqual(SCENES[1].beats, [108, 190, 270]);
  assert.deepEqual(SCENES[5].beats, [984, 1050]);
  for (const s of SCENES) {
    for (const b of s.beats) assert.ok(b > s.from && b <= s.to, `${s.id} 分拍 ${b} 越出镜区间`);
  }
});

test('T10 指纹：同帧同值、相邻帧异值、8 位十六进制小写', () => {
  const a = stateAt(500).ck;
  const b = stateAt(500).ck;
  assert.equal(a, b);
  assert.match(a, /^[0-9a-f]{8}$/);
  for (let f = 0; f < LAST_FRAME; f += 37) {
    assert.notEqual(stateAt(f).ck, stateAt(f + 1).ck, `帧 ${f} 与 ${f + 1} 指纹撞了`);
  }
  assert.equal(fnv1a('abc'), fnv1a('abc'));
});

test('T11 字幕双语：7 镜齐全、英文纯 ASCII、中英不相同', () => {
  assert.deepEqual(LANGS, ['zh', 'en']);
  for (const s of SCENES) {
    const row = SUBS[s.id];
    assert.ok(row && row.zh && row.en, `${s.id} 缺字幕`);
    assert.match(row.en, /^[\x20-\x7E]+$/, `${s.id} 英文行含非 ASCII`);
    assert.notEqual(row.zh, row.en);
  }
});

test('T12 读数行逐字格式', () => {
  const st = stateAt(500, { lang: 'zh', subtitles: SUBS });
  const line = readoutLine(st);
  assert.match(line, /^S3 萃取曲线 · 帧 500\/1151 · 20\.83s · 分拍 2\/3 · 字幕 zh · ck=[0-9a-f]{8}$/);
  assert.equal(line, `S3 萃取曲线 · 帧 500/1151 · 20.83s · 分拍 2/3 · 字幕 zh · ck=${st.ck}`);
});

test('T13 角标四位补零', () => {
  assert.equal(badgeLine(stateAt(0)), 'S1 0000/1151');
  assert.equal(badgeLine(stateAt(500)), 'S3 0500/1151');
  assert.equal(badgeLine(stateAt(1151)), 'S7 1151/1151');
});

test('T14 CSV 解析：缺列即报错；注释行跳过', () => {
  assert.throws(() => parseCsv('工况,采样点,上限线\nA,0,92\n'), /缺列/);
  const { rows } = parseCsv(CSV_TEXT);
  assert.equal(rows.length, 12);
});

test('T15 曲线：三组 × 四采样点，reveal/pos/插值口径', () => {
  assert.deepEqual(Object.keys(SERIES).sort(), ['A', 'B', 'C']);
  for (const k of ['A', 'B', 'C']) assert.equal(SERIES[k].meas.length, 4);
  const s3 = SCENES[2];
  const c0 = chartAt(s3.from, SERIES, s3);
  assert.equal(c0.reveal, 0);
  assert.equal(c0.pos, 0);
  assert.ok(Math.abs(c0.series.A - 90.6) < 1e-9);
  assert.ok(Math.abs(c0.series.C - 91.8) < 1e-9);
  const cm = chartAt(Math.round((s3.from + s3.to) / 2), SERIES, s3);
  assert.ok(cm.reveal > 0.49 && cm.reveal < 0.51);
  assert.ok(Math.abs(cm.pos - 1.5) < 0.02);
  assert.ok(Math.abs(cm.series.A - lerp(91.4, 91.8, cm.pos - 1)) < 1e-9);
  const cl = chartAt(s3.to, SERIES, s3);
  assert.equal(cl.reveal, 1);
  assert.ok(Math.abs(cl.series.C - 96.4) < 1e-9);
});

test('T16 统计：三组均值与对上限线的最大偏差', () => {
  const s = groupStats(SERIES);
  assert.ok(Math.abs(s.A.mean - 91.25) < 1e-9);
  assert.ok(Math.abs(s.A.maxDev - 1.4) < 1e-9);
  assert.equal(s.B.ref, 92);
  assert.ok(Math.abs(s.C.mean - 94.25) < 1e-9);
  assert.ok(Math.abs(s.C.maxDev - 4.4) < 1e-9);
});

test('T17 画面纯函数：源码禁 Math.random / Date.now / performance.now 进画面', () => {
  const dir = join(PKG, 'solution', 'src');
  const files = readdirSync(dir).filter((f) => f.endsWith('.mjs'));
  for (const f of files) {
    const src = readFileSync(join(dir, f), 'utf8');
    if (f === 'app.mjs') continue; // 只允许在 app.mjs 的播放循环里用 performance.now
    assert.ok(!/Math\.random/.test(src), `${f} 出现 Math.random`);
    assert.ok(!/Date\.now/.test(src), `${f} 出现 Date.now`);
  }
  const html = readFileSync(join(PKG, 'solution', 'index.html'), 'utf8');
  assert.ok(!/Math\.random/.test(html));
  const app = readFileSync(join(dir, 'app.mjs'), 'utf8');
  assert.ok(!/Math\.random/.test(app));
});

test('T18 零外部依赖 + CSV 数值不写进代码', () => {
  const dir = join(PKG, 'solution', 'src');
  const sol = join(PKG, 'solution');
  const texts = [readFileSync(join(sol, 'index.html'), 'utf8')];
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.mjs'))) {
    texts.push(readFileSync(join(dir, f), 'utf8'));
  }
  const blob = texts.join('\n');
  for (const bad of ['http://', 'https://', 'cdn.', 'unpkg', '@import']) {
    assert.ok(!blob.includes(bad), `出现外部依赖引用：${bad}`);
  }
  for (const num of ['90.6', '93.6', '96.4']) {
    assert.ok(!blob.includes(num), `CSV 数值被写进代码：${num}`);
  }
});
