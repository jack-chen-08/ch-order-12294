// src/app.mjs —— DOM 接线、播放循环、window.__vid 调试钩子
import {
  FPS, LAST_FRAME, SCENES, clampFrame, sceneIndexAt, stateAt, readoutLine,
  frameAt, secondsAt,
} from './timeline.mjs';
import { seriesFrom, chartAt } from './data.mjs';
import { draw } from './render.mjs';

const S = { frame: 0, lang: 'zh', playing: false, subtitles: {}, series: null, st: null };
const els = {};
let rafId = 0;

async function loadText(name) {
  const bases = ['../inputs/', './inputs/', '/inputs/', '../../inputs/'];
  let err = null;
  for (const b of bases) {
    try {
      const r = await fetch(`${b}${name}`);
      if (r.ok) return await r.text();
    } catch (e) { err = e; }
  }
  throw new Error(`取不到 inputs/${name}${err ? `：${err.message}` : ''}`);
}

function render() {
  S.frame = clampFrame(S.frame);
  const si = sceneIndexAt(S.frame);
  const sc = SCENES[si];
  const chart = chartAt(S.frame, S.series, sc);
  const st = stateAt(S.frame, { lang: S.lang, subtitles: S.subtitles, chart });
  S.st = st;
  draw(els.stage.getContext('2d'), st, els.stage.width, els.stage.height, { series: S.series });
  els.meta.textContent = readoutLine(st);
  els.sub.textContent = st.sub;
  els.frame.value = String(st.frame);
  Array.from(els.sceneBtns).forEach((b) => {
    b.classList.toggle('on', Number(b.dataset.scene) === st.sceneIndex);
  });
  els.langZh.classList.toggle('on', S.lang === 'zh');
  els.langEn.classList.toggle('on', S.lang === 'en');
  return st;
}

function playLoop() {
  if (!S.playing) return;
  const t = performance.now();
  S.frame = clampFrame(S.playFrom + Math.round(((t - S.playStart) / 1000) * FPS));
  render();
  if (S.frame >= LAST_FRAME) {
    S.playing = false;
    els.play.textContent = '播放';
    return;
  }
  rafId = requestAnimationFrame(playLoop);
}

function play() {
  if (S.playing) return;
  if (S.frame >= LAST_FRAME) S.frame = 0;
  S.playing = true;
  S.playStart = performance.now();
  S.playFrom = S.frame;
  els.play.textContent = '暂停';
  rafId = requestAnimationFrame(playLoop);
}

function pause() {
  S.playing = false;
  if (rafId) cancelAnimationFrame(rafId);
  els.play.textContent = '播放';
  render();
}

async function boot() {
  els.stage = document.getElementById('stage');
  els.meta = document.getElementById('meta');
  els.sub = document.getElementById('sub');
  els.play = document.getElementById('play');
  els.frame = document.getElementById('frame');
  els.export = document.getElementById('export');
  els.download = document.getElementById('download');
  els.langZh = document.getElementById('lang-zh');
  els.langEn = document.getElementById('lang-en');
  els.sceneBtns = document.querySelectorAll('.scene-btn');

  S.subtitles = JSON.parse(await loadText('字幕_zh_en.json'));
  S.series = seriesFrom(await loadText('萃取数据.csv'));

  els.play.addEventListener('click', () => (S.playing ? pause() : play()));
  els.frame.addEventListener('input', () => {
    S.playing = false;
    S.frame = Number(els.frame.value);
    render();
  });
  els.sceneBtns.forEach((b) => {
    b.addEventListener('click', () => {
      S.playing = false;
      S.frame = SCENES[Number(b.dataset.scene)].from;
      render();
    });
  });
  els.langZh.addEventListener('click', () => window.__vid.setLang('zh'));
  els.langEn.addEventListener('click', () => window.__vid.setLang('en'));
  els.export.addEventListener('click', () => {
    const url = els.stage.toDataURL('image/png');
    els.download.href = url;
    els.download.download = `YC2_${String(S.frame).padStart(4, '0')}.png`;
    els.export.dataset.last = String(S.frame);
  });

  render();
  window.__vid.ready = true;
}

window.__vid = {
  ready: false,
  setFrame(n) { S.playing = false; S.frame = clampFrame(n); return render(); },
  getState() { return S.st; },
  setLang(l) { S.lang = l === 'en' ? 'en' : 'zh'; return render().lang; },
  play,
  pause,
  frameAt,
  secondsAt,
};

boot().catch((e) => {
  const box = document.getElementById('meta');
  if (box) box.textContent = `BOOT_ERROR: ${e.message}`;
  // eslint-disable-next-line no-console
  console.error(e);
});
