// starter/src/render.mjs —— 骨架：逐帧绘制（纯函数，禁随机数、禁系统时钟）
// TODO: 按 task/TASK.md 第 8 条实现 7 镜绘制 + 字幕条 + 进度条。

export function draw(ctx, st, W, H, extra = {}) {
  ctx.fillStyle = '#0C1024';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#EDF2FF';
  ctx.font = '32px sans-serif';
  ctx.fillText('TODO render', 64, 96);
}

export function frameCount() { return 0; }
