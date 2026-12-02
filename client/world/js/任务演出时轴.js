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

export const 镜头预设映射 = Object.freeze({ 拉近: 'action', 侧移: 'chase', 拉远: 'observatory', 下沉: 'pov', 保持: '' });

export function 安装任务演出(依赖 = {}) {
  const 窗口 = 依赖.窗口 ?? (typeof window !== 'undefined' ? window : null);
  const 音频 = 依赖.音频 ?? null;
  const 位置源 = 依赖.位置源 ?? (() => null);
  const 时钟 = 依赖.时钟 ?? (() => Date.now());
  const 统计 = { 切换: [], 音效: [], 阶段: [] };
  const 任务状态 = new Map();

  function 应用(阶段) {
    const 线索 = 阶段线索(阶段);
    if (!线索) return null;
    const 现在 = 时钟();
    const 预设 = 镜头预设映射[线索.镜头] ?? '';
    if (预设) {
      窗口?.dispatchEvent?.(new CustomEvent('leonida:camera-set', { detail: 预设 }));
      统计.切换.push({ 阶段, 预设, 时刻: 现在 });
    }
    const 位置 = 位置源() ?? { x: 0, y: 1, z: 0 };
    const 已播 = 音频 && typeof 音频.emit === 'function'
      ? 音频.emit('signal', { x: 位置.x, y: 位置.y ?? 1, z: 位置.z, seed: 7 }, { intensity: 0.9 }) !== false
      : false;
    统计.音效.push({ 阶段, 音效键: 线索.音效键, 已播, 时刻: 现在 });
    统计.阶段.push(阶段);
    return { 阶段, 预设, 音效键: 线索.音效键, 已播 };
  }

  const 任务监听 = 事件 => {
    const 列表 = 事件 && Array.isArray(事件.detail) ? 事件.detail : [];
    const 触发 = [];
    for (const 项 of 列表) {
      if (!项 || typeof 项.id !== 'string' || typeof 项.status !== 'string') continue;
      const 上次 = 任务状态.get(项.id);
      任务状态.set(项.id, 项.status);
      if (上次 === undefined) continue;
      if (上次 !== 'active' && 项.status === 'active') 触发.push('接取');
      if (上次 !== 'completed' && 项.status === 'completed') 触发.push('任务完成');
      if (上次 !== 'failed' && 项.status === 'failed') 触发.push('任务失败');
    }
    for (const 阶段 of 触发) 应用(阶段);
    return 触发;
  };
  窗口?.addEventListener?.('leonida:missions', 任务监听);

  return { 应用, 统计, 销毁: () => { 窗口?.removeEventListener?.('leonida:missions', 任务监听); } };
}
