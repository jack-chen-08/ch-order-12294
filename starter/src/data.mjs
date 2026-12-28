// starter/src/data.mjs —— 骨架：CSV 解析与曲线插值
// TODO: 按 task/TASK.md 第 7 条实现（列名 工况/采样点/上限线/实测温度）

export const COLS = { group: '工况', idx: '采样点', ref: '上限线', meas: '实测温度' };

export function parseCsv(text) { throw new Error('TODO parseCsv'); }
export function seriesFrom(csvText) { throw new Error('TODO seriesFrom'); }
export function groupKeys(series) { throw new Error('TODO groupKeys'); }
export function chartAt(frame, series, scene) { throw new Error('TODO chartAt'); }
export function groupStats(series) { throw new Error('TODO groupStats'); }
