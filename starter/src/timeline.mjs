// starter/src/timeline.mjs —— 骨架：把 TASK.md 硬规格表抄成常量，函数留给你实现
// TODO: 全部常量与函数按 task/TASK.md 第 2–6 条补全。

export const FPS = 24;
export const DURATION_S = 48;
export const TOTAL_FRAMES = FPS * DURATION_S;
export const LAST_FRAME = TOTAL_FRAMES - 1;
export const CANVAS = { w: 1280, h: 720 };

// TODO: 7 镜区间表（闭区间、无缝、并集 0..1151）+ 每镜分拍起始帧
export const SCENES = [];

export const LANGS = ['zh', 'en'];

export function clampFrame(n) { throw new Error('TODO clampFrame'); }
export function frameAt(seconds) { throw new Error('TODO frameAt'); }
export function secondsAt(frame) { throw new Error('TODO secondsAt'); }
export function sceneIndexAt(frame) { throw new Error('TODO sceneIndexAt'); }
export function sceneAt(frame) { throw new Error('TODO sceneAt'); }
export function beatsShown(frame, sceneIndex) { throw new Error('TODO beatsShown'); }
export function ckOf(st) { throw new Error('TODO ckOf'); }
export function stateAt(frame, opts) { throw new Error('TODO stateAt'); }
export function readoutLine(st) { throw new Error('TODO readoutLine'); }
export function badgeLine(st) { throw new Error('TODO badgeLine'); }
