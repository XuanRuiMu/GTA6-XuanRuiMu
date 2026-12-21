const 记录表 = new Map();

function 取消息(错误) {
  if (错误 instanceof Error) return 错误.message || 错误.name || '错误';
  if (typeof 错误 === 'string') return 错误.length > 0 ? 错误 : '错误';
  if (错误 === null || 错误 === undefined) return '未提供错误对象';
  return String(错误);
}

function 取栈(错误) {
  return 错误 instanceof Error && typeof 错误.stack === 'string' ? 错误.stack.split('\n').slice(0, 3).join(' ← ') : '';
}

function 记录静默异常(模块, 事件, 错误, 选项 = {}) {
  const 键 = `${模块}｜${事件}`;
  const 次数 = (记录表.get(键)?.次数 ?? 0) + 1;
  记录表.set(键, { 次数, 最后时间: Date.now(), 最后消息: 取消息(错误) });
  const 频控 = Math.max(1, Math.floor(选项.频控 ?? 1));
  if (次数 === 1 || 次数 % 频控 === 0) {
    console.error(`[${模块}][错误] ${事件}`, JSON.stringify({ ...(选项.字段 ?? {}), 次数, 错误: 取消息(错误), 栈: 取栈(错误) }));
  }
  return 次数;
}

function 静默异常统计() {
  return Object.fromEntries([...记录表].map(([键, 值]) => [键, { ...值 }]));
}

function 静默异常次数(模块, 事件) {
  if (模块 === undefined) {
    let 和 = 0;
    for (const 值 of 记录表.values()) 和 += 值.次数;
    return 和;
  }
  if (事件 === undefined) {
    const 前缀 = `${模块}｜`;
    let 和 = 0;
    for (const [键, 值] of 记录表) if (键.startsWith(前缀)) 和 += 值.次数;
    return 和;
  }
  return 记录表.get(`${模块}｜${事件}`)?.次数 ?? 0;
}

module.exports = { 记录静默异常, 静默异常统计, 静默异常次数 };
