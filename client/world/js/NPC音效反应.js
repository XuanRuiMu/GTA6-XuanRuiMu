export const 反应半径米 = 18;
export const 冷却毫秒 = 6000;
export const 窗口毫秒 = 2000;
export const 每窗上限 = 3;

export const 事件反应表 = Object.freeze({
  靠近: '注意',
  开枪: '惊呼',
  碰撞: '避让',
  抢劫: '惊呼'
});

export function 反应种类(事件名) {
  return 事件反应表[事件名] ?? '';
}

export function 音量衰减(距离米, 半径 = 反应半径米) {
  const 距离 = Number.isFinite(距离米) ? Math.max(0, 距离米) : 半径;
  const 界 = Number.isFinite(半径) && 半径 > 0 ? 半径 : 反应半径米;
  if (距离 >= 界) return 0;
  const 比例 = 1 - 距离 / 界;
  return Math.round(Math.min(1, Math.pow(比例, 1.25) * 0.85) * 100) / 100;
}

export function 冷却可用(上次毫秒, 现在毫秒, 冷却 = 冷却毫秒) {
  if (!Number.isFinite(现在毫秒)) return false;
  if (!Number.isFinite(Number(上次毫秒))) return true;
  return 现在毫秒 - Number(上次毫秒) >= Math.max(0, 冷却);
}

export function 规划反应(npc列表, 事件名, 玩家位置, 现在毫秒, 记录, 选项 = {}) {
  const 种类 = 反应种类(事件名);
  if (!种类) return [];
  const 半径 = Number.isFinite(选项.半径) ? 选项.半径 : 反应半径米;
  const 冷却 = Number.isFinite(选项.冷却) ? 选项.冷却 : 冷却毫秒;
  const 窗口 = Number.isFinite(选项.窗口) ? 选项.窗口 : 窗口毫秒;
  const 上限 = Number.isFinite(选项.每窗上限) ? 选项.每窗上限 : 每窗上限;
  if (!Array.isArray(npc列表) || !玩家位置) return [];
  const 近期 = [...记录.values()].filter(时刻 => Number.isFinite(时刻) && 现在毫秒 - 时刻 < 窗口).length;
  let 名额 = Math.max(0, 上限 - 近期);
  const 候选 = [];
  for (const npc of npc列表) {
    if (!npc || typeof npc.id !== 'string') continue;
    const x = Number(npc.x);
    const z = Number(npc.z);
    if (!Number.isFinite(x) || !Number.isFinite(z)) continue;
    const 距离 = Math.hypot(x - Number(玩家位置.x), z - Number(玩家位置.z));
    if (距离 >= 半径) continue;
    if (!冷却可用(记录.get(npc.id), 现在毫秒, 冷却)) continue;
    候选.push({ id: npc.id, 距离: Math.round(距离 * 10) / 10, 音量: 音量衰减(距离, 半径) });
  }
  候选.sort((甲, 乙) => 甲.距离 - 乙.距离);
  const 结果 = [];
  for (const 项 of 候选) {
    if (名额 <= 0) break;
    结果.push({ ...项, 种类 });
    记录.set(项.id, 现在毫秒);
    名额 -= 1;
  }
  return 结果;
}

export function 安装NPC音效反应(依赖 = {}) {
  const 窗口 = 依赖.窗口 ?? (typeof window !== 'undefined' ? window : null);
  const 音频 = 依赖.音频 ?? null;
  const 交通 = 依赖.交通 ?? null;
  const 控制 = 依赖.控制 ?? null;
  const 记录 = new Map();
  const 统计 = { 时钟: () => (依赖.时钟 ? 依赖.时钟() : Date.now()), 次数: 0, 播放: 0, 明细: [] };

  function 说话者(项) {
    return { x: 项.x, y: 项.y ?? 1.2, z: 项.z, seed: 项.seed ?? 1 };
  }

  function 触发(事件名) {
    const 实体 = 控制 && typeof 控制.getActiveEntity === 'function' ? 控制.getActiveEntity() : null;
    if (!实体 || !实体.position) return [];
    const 现在 = 统计.时钟();
    const npc列表 = Array.isArray(交通 && 交通.peds) ? 交通.peds.filter(npc => npc && (npc.id || npc.seed) && Number.isFinite(npc.x) && Number.isFinite(npc.z)).map(npc => ({ id: String(npc.id ?? npc.seed), x: npc.x, z: npc.z, y: npc.y, seed: npc.seed ?? 1 })) : [];
    const 计划 = 规划反应(npc列表, 事件名, { x: 实体.position.x, z: 实体.position.z }, 现在, 记录, 依赖);
    统计.次数 += 1;
    for (const 项 of 计划) {
      const npc = npc列表.find(候 => 候.id === 项.id);
      const 已播放 = 音频 && typeof 音频.emit === 'function' && npc
        ? 音频.emit('talk', 说话者(npc), { intensity: 项.音量, seed: npc.seed }) !== false
        : false;
      if (已播放) 统计.播放 += 1;
      统计.明细.push({ 事件: 事件名, id: 项.id, 距离: 项.距离, 音量: 项.音量, 种类: 项.种类, 已播放, 时刻: 现在 });
    }
    return 计划;
  }

  const 开枪监听 = () => 触发('开枪');
  const 事件监听 = 事件 => {
    const 类型 = 事件 && 事件.detail && 事件.detail.类型;
    if (类型 === '抢劫') 触发('抢劫');
  };
  窗口?.addEventListener?.('leonida:fire', 开枪监听);
  窗口?.addEventListener?.('leonida:world-event', 事件监听);

  let 上一碰撞 = null;
  function 轮询(现在) {
    const 实体 = 控制 && typeof 控制.getActiveEntity === 'function' ? 控制.getActiveEntity() : null;
    const 火花 = 实体 && 实体.lastCollisionSpark;
    if (火花 && 火花 !== 上一碰撞) { 上一碰撞 = 火花; 触发('碰撞'); }
    else if (!火花) 上一碰撞 = null;
    return 触发('靠近');
  }

  return { 触发, 轮询, 统计, 记录, 销毁: () => { 窗口?.removeEventListener?.('leonida:fire', 开枪监听); 窗口?.removeEventListener?.('leonida:world-event', 事件监听); } };
}
