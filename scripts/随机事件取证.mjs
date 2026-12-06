import { 世界房间 } from '../server/world/世界房间.ts';
import { 随机事件定义表, 事件上限 } from '../shared/domain/随机事件.ts';
import { 目的地注册表 } from '../shared/domain/罪恶都市世界.ts';
import { 总件数 } from '../shared/domain/物品栏.ts';

const 市中心 = 目的地注册表.find(项 => 项.id === 'shizhongxin');
let 现在 = new Date(2026, 11, 6, 12, 0, 0).getTime();
const 房间 = new 世界房间('随机事件取证', () => 现在, () => 0.1);
const 玩家 = 房间.加入('取证玩家', '取证', null);
玩家.position = { x: 市中心.x, y: 0, z: 市中心.z };
玩家.weapon = 'pistol';
玩家.weapons.pistol = { magazine: 12, reserve: 60 };

const 生成 = [];
let 同时峰值 = 0;
for (let 秒 = 0; 秒 < 600; 秒 += 1) {
  现在 += 1000;
  房间.推进(1);
  for (const 事件 of 房间.取出事件()) {
    if (事件.type !== 'random:scene') continue;
    生成.push({ 时刻: 秒, 事件id: 事件.payload.事件id, 类别: 事件.payload.类别, x: Math.round(事件.payload.x), z: Math.round(事件.payload.z), 介入: 事件.payload.介入.join('/') });
  }
  const 场景 = 房间.快照('取证玩家').room.随机事件 ?? [];
  同时峰值 = Math.max(同时峰值, 场景.length);
  if (场景.length > 事件上限) throw new Error(`进行中事件超过上限：${场景.length}`);
}

const 相邻重复 = 生成.filter((项, 序) => 序 > 0 && 项.类别 === 生成[序 - 1].类别);
const 冷却违规 = [];
const 上次 = new Map();
for (const 项 of 生成) {
  const 定义 = 随机事件定义表.find(定义 => 定义.类别 === 项.类别);
  const 前 = 上次.get(项.类别);
  if (前 !== undefined && 项.时刻 - 前 < 定义.冷却毫秒 / 1000) 冷却违规.push(`${项.类别} ${前}→${项.时刻}`);
  上次.set(项.类别, 项.时刻);
}

const 现场 = 房间.快照('取证玩家').room.随机事件 ?? [];
let 介入回执 = null;
let 犯罪档案 = null;
let 背包件数 = null;
if (现场.length > 0) {
  const 目标 = 现场[0];
  const 单位 = 目标.单位[0];
  const 前件数 = 总件数(玩家.物品栏);
  if (单位) {
    玩家.position = { x: 单位.x, y: 0, z: 单位.z - 8 };
    玩家.heading = 0;
    for (let 次 = 0; 次 < 40; 次 += 1) {
      现在 += 1000;
      房间.推进(1);
      房间.动作('取证玩家', 'combat:shoot', false);
      const 当前 = (房间.快照('取证玩家').room.随机事件 ?? [])[0];
      if (!当前 || 当前.单位.every(项 => 项.倒地)) break;
    }
  }
  玩家.position = { x: 目标.x, y: 0, z: 目标.z };
  房间.动作('取证玩家', 'event:intervene', 目标.id, '参与');
  介入回执 = 房间.取出事件().find(事件 => 事件.type === 'random:scene:resolved')?.payload ?? null;
  犯罪档案 = 玩家.crimeRecord;
  背包件数 = 总件数(玩家.物品栏) - 前件数;
}

console.log(JSON.stringify({ 分钟: 10, 生成数: 生成.length, 同时峰值, 相邻重复: 相邻重复.length, 冷却违规, 生成, 介入回执, 赃物入包: 背包件数, 犯罪: 犯罪档案 ? 犯罪档案.rob_ped ?? 0 : 0 }, null, 2));
if (生成.length < 3) throw new Error(`十分钟只产出 ${生成.length} 起事件`);
if (相邻重复.length > 0) throw new Error('出现相邻同类事件');
if (冷却违规.length > 0) throw new Error(`冷却违规：${冷却违规.join(',')}`);
