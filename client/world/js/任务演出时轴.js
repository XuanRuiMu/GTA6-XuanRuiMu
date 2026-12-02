export const 演出阶段表 = Object.freeze({
  接取: Object.freeze({ 镜头: '拉近', 音效键: '演出.接取', 延迟毫秒: 0, 停留毫秒: 1200 }),
  目标达成: Object.freeze({ 镜头: '侧移', 音效键: '演出.目标达成', 延迟毫秒: 120, 停留毫秒: 900 }),
  任务完成: Object.freeze({ 镜头: '拉远', 音效键: '演出.完成', 延迟毫秒: 260, 停留毫秒: 1600 }),
  任务失败: Object.freeze({ 镜头: '下沉', 音效键: '演出.失败', 延迟毫秒: 200, 停留毫秒: 1400 }),
  检查点: Object.freeze({ 镜头: '保持', 音效键: '演出.检查点', 延迟毫秒: 0, 停留毫秒: 600 })
});

export function 阶段线索(阶段) {
  return 演出阶段表[阶段] ?? null;
}

export function 构建时轴(阶段序列, 起始毫秒 = 0) {
  let 时钟 = Number.isFinite(起始毫秒) ? 起始毫秒 : 0;
  const 结果 = [];
  for (const 阶段 of Array.isArray(阶段序列) ? 阶段序列 : []) {
    const 线索 = 阶段线索(阶段);
    if (!线索) continue;
    结果.push({ 阶段, 时刻毫秒: 时钟 + 线索.延迟毫秒, 镜头: 线索.镜头, 音效键: 线索.音效键 });
    时钟 += 线索.延迟毫秒 + 线索.停留毫秒;
  }
  return 结果;
}

export function 音画偏移校验(时轴) {
  const 问题 = [];
  if (!Array.isArray(时轴)) return ['时轴缺省'];
  let 上一 = -Infinity;
  for (const 项 of 时轴) {
    if (!项 || typeof 项 !== 'object') { 问题.push('条目非法'); continue; }
    if (!Number.isFinite(项.时刻毫秒)) 问题.push(`${项.阶段}:时刻非法`);
    else if (项.时刻毫秒 < 上一) 问题.push(`${项.阶段}:时刻倒退`);
    else 上一 = 项.时刻毫秒;
    if (!阶段线索(项.阶段)) 问题.push(`${项.阶段}:未知阶段`);
    if (typeof 项.音效键 !== 'string' || !项.音效键) 问题.push(`${项.阶段}:缺音效键`);
  }
  return 问题;
}

export function 镜头过渡进度(已过毫秒, 停留毫秒, 过渡毫秒 = 260) {
  const 已过 = Number.isFinite(已过毫秒) ? Math.max(0, 已过毫秒) : 0;
  const 停留 = Number.isFinite(停留毫秒) && 停留毫秒 > 0 ? 停留毫秒 : 1000;
  const 过渡 = Math.max(1, Math.min(过渡毫秒, 停留 / 2));
  if (已过 >= 停留) return 1;
  if (已过 <= 0) return 0;
  const 一半 = 过渡 / 2;
  if (已过 < 一半) return Math.round((已过 / 过渡) * 100) / 100;
  if (已过 > 停留 - 一半) return Math.round(((停留 - 已过) / 过渡) * 100) / 100;
  return 1;
}
