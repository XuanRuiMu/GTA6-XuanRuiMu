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
