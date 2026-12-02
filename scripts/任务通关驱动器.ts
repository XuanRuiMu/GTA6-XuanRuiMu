import { 世界房间 } from '../server/world/世界房间.js';
import { 是可行走陆地 } from '../shared/domain/罪恶都市世界.js';
import { 原生任务表 } from '../shared/domain/任务数据.js';
import type { 原生任务定义, 原生任务步骤, 原型标识 } from '../shared/domain/任务数据.js';
import { 按任务取绑定 } from '../shared/domain/任务地点绑定.js';
import { 按编号取锚点 } from '../shared/domain/地点注册表.js';
import { 玩法定义表 } from '../shared/domain/玩法领域.js';
import { 商店表 } from '../shared/domain/商店实体.js';
import { 分级日志, 设置全局日志 } from '../shared/domain/日志.js';
import type { 玩家状态 } from '../shared/domain/玩家状态.js';

export type 卡住原因 = '缺锚点' | '缺载具' | '缺设施' | '需人工' | '条件不满足' | '服务端拒绝';

export type 步骤记录 = {
  序号: number;
  原型: 原型标识;
  描述: string;
  达成: boolean;
  原因?: 卡住原因;
  明细?: string;
};

export type 任务记录 = {
  id: string;
  强解?: boolean;
  名称: string;
  章节: number;
  章节顺序: number;
  步骤数: number;
  完成步骤: number;
  状态: '通关' | '卡住' | '接取失败' | '前置未满足';
  卡在步骤: number | null;
  卡在原型: 原型标识 | null;
  原因: 卡住原因 | null;
  明细: string;
  步骤: 步骤记录[];
};

export type 通关报告 = {
  总数: number;
  通关数: number;
  接取失败: number;
  前置未满足: number;
  卡住: 任务记录[];
  逐条: 任务记录[];
};

export type 驱动器选项 = {
  任务表?: readonly 原生任务定义[];
  房间?: 世界房间;
  玩家id?: string;
  现金?: number;
  每步推进秒?: number;
  每步尝试次数?: number;
  每步?: (记录: 步骤记录) => void;
  强解上游?: boolean;
  调试?: boolean;
  静默?: boolean;
};

const 玩家编号 = '通关';

const 载具类别 = (文本: string): string =>
  /船|艇/.test(文本) ? '船' : /直升机/.test(文本) ? '直升机' : /飞机|客机|喷气/.test(文本) ? '飞机' : /自行车|单车/.test(文本) ? '自行车' : /摩托/.test(文本) ? '摩托' : '载具';

function 新建房间(静默: boolean, 现在: { 值: number }): 世界房间 {
  return new 世界房间(
    '任务通关模拟',
    () => 现在.值,
    () => 0.5,
    (级别, 事件) => {
      if (静默 && 级别 !== 'error') return;
      if (级别 === 'error') console.error(`[房间] ${事件}`);
    }
  );
}

function 建玩家(房间: 世界房间, 现金: number): 玩家状态 {
  const 玩家 = 房间.加入(玩家编号, '通关者', { cash: 现金, bank: 现金, weapons: { fists: { magazine: 0, reserve: 0 }, pistol: { magazine: 12, reserve: 240 } }, currentWeapon: 'pistol' });
  return 玩家;
}

function 推进(房间: 世界房间, 现在: { 值: number }, 秒: number): void {
  const 步数 = Math.max(1, Math.round(秒 / 0.05));
  for (let 序 = 0; 序 < 步数; 序++) {
    现在.值 += 50;
    房间.推进(0.05);
  }
}

function 移动到(玩家: 玩家状态, 锚点: { x: number; z: number } | null, 房间?: 世界房间, 保留载具 = false): boolean {
  if (!锚点) return false;
  if (保留载具) {
    玩家.position = { x: 锚点.x, y: 玩家.position?.y ?? 0, z: 锚点.z };
    return true;
  }
  const 锚点在陆地 = 是可行走陆地({ x: 锚点.x, z: 锚点.z });
  if (锚点在陆地) {
    if (玩家.vehicleId && 房间) 房间.动作(玩家.id, 'exit');
    玩家.本地模式 = 'person';
    玩家.position = { x: 锚点.x, y: 0, z: 锚点.z };
    return true;
  }
  玩家.position = { x: 锚点.x, y: 玩家.position?.y ?? 0, z: 锚点.z };
  return true;
}

export const 自动原型集合: ReadonlySet<原型标识> = new Set<原型标识>([
  '到达', '进入载具', '拾取', '送达', '交互', '对话', '制伏', '清场', '守住', '跟随', '追击', '甩开', '护送', '潜入', '侦察', '拍照', '放置', '支付', '改装', '抉择', '等待', '过场'
]);

export function 步骤锚点(任务id: string, 步骤序号: number): { x: number; z: number; 半径: number } | null {
  const 绑定 = 按任务取绑定(任务id);
  const 编号 = 绑定?.get(步骤序号) ?? null;
  if (!编号) return null;
  const 锚点 = 按编号取锚点(编号);
  return 锚点 ? { x: 锚点.x, z: 锚点.z, 半径: 锚点.半径 } : null;
}

export function 归类卡住原因(输入: { 有锚点: boolean; 原型: 原型标识; 动作拒绝: boolean; 有载具: boolean; 判定: string }): 卡住原因 {
  if (!输入.有锚点 && ['到达', '送达', '潜入', '护送', '抢劫'].includes(输入.原型)) return '缺锚点';
  if (输入.原型 === '进入载具' && !输入.有载具) return '缺载具';
  if (!自动原型集合.has(输入.原型)) return '需人工';
  if (输入.动作拒绝) return '服务端拒绝';
  if (输入.判定 === '无变化') return '缺锚点';
  return '条件不满足';
}

type 单步上下文 = {
  房间: 世界房间;
  玩家: 玩家状态;
  现在: { 值: number };
  锚点: { x: number; z: number; 半径: number } | null;
  步骤: 原生任务步骤;
  任务id: string;
  步骤序号: number;
};

type 单步结果 = { 触发: boolean; 拒绝: boolean; 明细: string };

function 找载具(房间: 世界房间, 类别: string): string | null {
  const 载具表 = (房间 as unknown as { 车辆: Map<string, { id: string; variant: string }> }).车辆;
  for (const 载具 of 载具表.values()) {
    const 实际 = 载具.variant === 'boat' ? '船' : 载具.variant === 'helicopter' ? '直升机' : 载具.variant === 'plane' ? '飞机' : 载具.variant === 'bicycle' ? '自行车' : 载具.variant === 'race' ? '摩托' : '载具';
    if (实际 === 类别 || 类别 === '载具') return 载具.id;
  }
  return null;
}

function 执行原型(上下文: 单步上下文): 单步结果 {
  const { 房间, 玩家, 现在, 锚点, 步骤, 任务id, 步骤序号 } = 上下文;
  const 参数 = 步骤.参数;
  const 触发 = (动作: string, ...参数表: Array<string | number | boolean>): boolean => 房间.动作(玩家.id, 动作, ...参数表);

  if (步骤.原型 !== '进入载具' && 玩家.vehicleId) {
    触发('exit');
    推进(房间, 现在, 0.1);
  }

  switch (步骤.原型) {
    case '到达':
    case '潜入':
    case '跟随':
    case '追击': {
      if (!锚点) return { 触发: false, 拒绝: false, 明细: '没有锚点' };
      if (玩家.vehicleId) 房间.动作(玩家.id, 'exit');
      移动到(玩家, 锚点, 房间);
      推进(房间, 现在, 0.3);
      if (参数.结果 !== '摧毁' && 参数.结果 !== '击倒') return { 触发: true, 拒绝: false, 明细: `站到 ${锚点.x.toFixed(1)}/${锚点.z.toFixed(1)}` };
      const 类别 = 参数.结果 === '击倒' ? ['ped'] : ['vehicle'];
      let 命中 = 0;
      for (let 次 = 0; 次 < 40; 次++) {
        const 实体 = (房间.快照(玩家.id).missionEntities ?? []).filter(项 => 类别.includes(String(项.kind)) && 项.存活 !== false);
        if (!实体.length) break;
        const 目标 = 实体[0];
        玩家.position = { x: Number(目标.x) - 2.5, y: 0, z: Number(目标.z) };
        玩家.heading = Math.atan2(Number(目标.x) - 玩家.position.x, Number(目标.z) - 玩家.position.z);
        玩家.health = 100;
        玩家.alive = true;
        for (const 槽 of Object.values(玩家.weapons)) { 槽.magazine = Math.max(槽.magazine, 30); 槽.reserve = Math.max(槽.reserve, 300); }
        现在.值 += 400;
        if (触发('mission:attack')) 命中 += 1;
        推进(房间, 现在, 0.1);
        const 目标步骤 = 房间.快照(玩家.id).objectives?.[0] as { 原型?: string } | undefined;
        if (!目标步骤 || 目标步骤.原型 !== '追击') break;
      }
      return { 触发: 命中 > 0, 拒绝: 命中 === 0, 明细: `追击目标命中 ${命中} 次` };
    }
    case '甩开':
    case '送达': {
      if (!锚点) return { 触发: false, 拒绝: false, 明细: '没有锚点' };
      if (玩家.vehicleId) 房间.动作(玩家.id, 'exit');
      移动到(玩家, 锚点, 房间);
      推进(房间, 现在, 0.3);
      return { 触发: true, 拒绝: false, 明细: `站到 ${锚点.x.toFixed(1)}/${锚点.z.toFixed(1)}` };
    }
    case '进入载具': {
      const 类别 = 载具类别(String(参数.载具 ?? '载具'));
      const 载具id = 找载具(房间, 类别);
      if (!载具id) return { 触发: false, 拒绝: false, 明细: `没有${类别}可用` };
      const 载具 = (房间 as unknown as { 车辆: Map<string, { position: { x: number; y: number; z: number } }> }).车辆.get(载具id);
      if (载具) 玩家.position = { ...载具.position };
      const 成功 = 触发('enter', 载具id);
      推进(房间, 现在, 0.3);
      return { 触发: 成功, 拒绝: !成功, 明细: 成功 ? `进入 ${载具id}` : `进入 ${载具id} 被拒` };
    }
    case '拾取':
    case '交互':
    case '对话':
    case '制伏':
    case '拍照':
    case '放置':
    case '侦察':
    case '护送': {
      if (!移动到(玩家, 锚点, 房间)) return { 触发: false, 拒绝: false, 明细: '没有锚点' };
      const 目标次数 = Math.max(1, Number(参数.点数 ?? 参数.点位 ?? 1));
      let 成功次数 = 0;
      for (let 次 = 0; 次 < 目标次数; 次++) {
        移动到(玩家, 锚点, 房间);
        现在.值 += 900;
        if (触发('mission:interact')) 成功次数 += 1;
        推进(房间, 现在, 0.1);
      }
      const 距离 = 锚点 ? Math.round(Math.hypot(玩家.position.x - 锚点.x, 玩家.position.z - 锚点.z)) : null;
      return { 触发: 成功次数 > 0, 拒绝: 成功次数 === 0, 明细: 成功次数 ? `交互 ${成功次数} 次` : `交互被拒（离锚点 ${距离} 米，载具=${玩家.vehicleId ?? '无'}，存活=${玩家.alive}）` };
    }
    case '清场': {
      if (!移动到(玩家, 锚点, 房间)) return { 触发: false, 拒绝: false, 明细: '没有锚点' };
      推进(房间, 现在, 0.2);
      let 攻击次数 = 0;
      let 拒绝次数 = 0;
      for (let 次 = 0; 次 < 80; 次++) {
        const 实体 = 房间.快照(玩家.id).missionEntities ?? [];
        const 敌人 = 实体.filter(项 => 项.kind === 'enemy' && 项.存活 !== false);
        if (!敌人.length) break;
        const 目标敌人 = 敌人[0];
        玩家.position = { x: Number(目标敌人.x) - 2.5, y: 0, z: Number(目标敌人.z) };
        玩家.heading = Math.atan2(Number(目标敌人.x) - 玩家.position.x, Number(目标敌人.z) - 玩家.position.z);
        玩家.health = 100;
        玩家.alive = true;
        for (const 槽 of Object.values(玩家.weapons)) { 槽.magazine = Math.max(槽.magazine, 30); 槽.reserve = Math.max(槽.reserve, 300); }
        现在.值 += 400;
        if (触发('mission:attack')) 攻击次数 += 1;
        else 拒绝次数 += 1;
        推进(房间, 现在, 0.1);
        const 目标 = 房间.快照(玩家.id).objectives?.[0] as { 原型?: string } | undefined;
        if (!目标 || 目标.原型 !== '清场') break;
      }
      return { 触发: 攻击次数 > 0, 拒绝: 攻击次数 === 0, 明细: `攻击 ${攻击次数} 次，被拒 ${拒绝次数} 次` };
    }
    case '守住': {
      if (!移动到(玩家, 锚点, 房间)) return { 触发: false, 拒绝: false, 明细: '没有锚点' };
      推进(房间, 现在, 4.5);
      return { 触发: true, 拒绝: false, 明细: '在锚点守住 4.5 秒' };
    }
    case '支付': {
      if (!移动到(玩家, 锚点, 房间)) return { 触发: false, 拒绝: false, 明细: '没有锚点' };
      推进(房间, 现在, 0.2);
      现在.值 += 900;
      const 成功 = 触发('mission:interact');
      推进(房间, 现在, 0.3);
      return { 触发: 成功, 拒绝: !成功, 明细: 成功 ? '支付完成' : '支付被拒（缺钱或不在交互范围）' };
    }
    case '改装': {
      if (!锚点) return { 触发: false, 拒绝: false, 明细: '没有锚点' };
      if (!玩家.vehicleId) {
        const 载具id = 找载具(房间, '载具');
        if (载具id) {
          const 载具 = (房间 as unknown as { 车辆: Map<string, { position: { x: number; y: number; z: number } }> }).车辆.get(载具id);
          if (载具) 玩家.position = { ...载具.position };
          触发('enter', 载具id);
          if (载具) {
            载具.position = { x: 锚点.x, y: 0, z: 锚点.z };
            玩家.position = { x: 锚点.x, y: 0, z: 锚点.z };
          }
        }
      }
      移动到(玩家, 锚点, 房间, true);
      推进(房间, 现在, 0.2);
      现在.值 += 900;
      const 成功 = 触发('mission:interact');
      推进(房间, 现在, 0.3);
      return { 触发: 成功, 拒绝: !成功, 明细: 成功 ? '改装登记' : '改装被拒（没有载具且未支付）' };
    }
    case '抉择': {
      const 选项 = (参数.选项 ?? [])[0];
      if (!选项) return { 触发: false, 拒绝: false, 明细: '步骤没有选项' };
      const 成功 = 房间.动作(玩家.id, 'mission:choose', 上下文.任务id, 选项);
      推进(房间, 现在, 0.2);
      return { 触发: 成功, 拒绝: !成功, 明细: 成功 ? `选择 ${选项}` : '抉择被拒' };
    }
    case '等待': {
      推进(房间, 现在, 3);
      return { 触发: true, 拒绝: false, 明细: '等待 3 秒' };
    }
    case '过场': {
      const 成功 = 触发('mission:confirm');
      推进(房间, 现在, 0.2);
      return { 触发: 成功, 拒绝: !成功, 明细: 成功 ? '过场确认' : '过场确认被拒' };
    }
    case '竞速':
    case '小游戏': {
      const 原始玩法 = String(参数.玩法 ?? 参数.赛事 ?? '');
      const 玩法 = Object.hasOwn(玩法定义表, 原始玩法) ? 原始玩法 : /赛|竞速/.test(原始玩法) ? '竞速' : 原始玩法;
      if (!玩法) return { 触发: false, 拒绝: false, 明细: '步骤没写玩法' };
      const 场地 = 玩法场地(玩法, 锚点);
      if (!场地) return { 触发: false, 拒绝: false, 明细: `玩法定义里没有 ${玩法}` };
      if (!锚点) return { 触发: false, 拒绝: false, 明细: '没有锚点' };
      玩家.position = { x: 场地.x, y: 0, z: 场地.z };
      推进(房间, 现在, 0.2);
      const 开局 = () => 房间.动作(玩家.id, 'play:start', `${玩法}|${场地.id}${玩法 === '竞速' ? ':' : ''}`);
      let 开始 = 开局();
      if (!开始) {
        const 冷却 = Number((玩法定义表 as unknown as Record<string, { 冷却毫秒?: number }>)[玩法]?.冷却毫秒 ?? 0);
        if (冷却 > 0) {
          现在.值 += 冷却 + 1000;
          玩家.position = { x: 场地.x, y: 0, z: 场地.z };
          推进(房间, 现在, 0.2);
          开始 = 开局();
        }
      }
      推进(房间, 现在, 0.3);
      for (let 次 = 0; 次 < 6; 次++) { 现在.值 += 400; 房间.动作(玩家.id, 'play:shot', 0.3, 0.8, '铁杆'); 房间.动作(玩家.id, 'play:act', 次); 推进(房间, 现在, 0.2); }
      const 结算 = 房间.动作(玩家.id, 'play:finish');
      推进(房间, 现在, 0.3);
      if (!结算) 房间.动作(玩家.id, 'play:abort');
      推进(房间, 现在, 0.3);
      return { 触发: 开始, 拒绝: !开始, 明细: `场地 ${场地.id} 距离 ${Math.round(场地.距离)} 米，开始=${开始} 结算=${结算}` };
    }
    case '抢劫': {
      if (!移动到(玩家, 锚点, 房间)) return { 触发: false, 拒绝: false, 明细: '没有锚点' };
      const 门店id = 房间.任务门店(任务id, 步骤序号);
      const 店铺 = 门店id && 商店表[门店id] ? { ...商店表[门店id] } : 匹配抢劫门店(String(参数.目标 ?? ''));
      if (!店铺) return { 触发: false, 拒绝: false, 明细: `商店表里没有 ${参数.目标 ?? ''}` };
      玩家.position = { x: 店铺.x, y: 0, z: 店铺.z };
      推进(房间, 现在, 0.2);
      const 开始 = 房间.动作(玩家.id, 'rob:start', 店铺.id);
      推进(房间, 现在, 0.3);
      if (!开始) return { 触发: false, 拒绝: true, 明细: '抢劫开始被拒' };
      const 收银口 = (商店表[店铺.id] as { 收银?: { x: number; z: number } } | undefined)?.收银;
      if (收银口) 玩家.position = { x: 收银口.x, y: 0, z: 收银口.z };
      const 到 = 推进抢劫阶段(房间, 玩家, 现在, String(参数.阶段 ?? '收银'), 商店表[店铺.id]);
      return { 触发: 到 !== null, 拒绝: 到 === null, 明细: 到 ? `抢劫推进到 ${到}` : '抢劫阶段卡住' };
    }
    default:
      return { 触发: false, 拒绝: false, 明细: `原型 ${步骤.原型} 没有驱动器` };
  }
}

function 推进抢劫阶段(房间: 世界房间, 玩家: 玩家状态, 现在: { 值: number }, 目标阶段: string, 门店: { x: number; z: number; 收银?: { x: number; z: number }; 保险箱?: { x: number; z: number } | null }): string | null {
  const 站到 = (点: { x: number; z: number } | undefined | null, 退路: { x: number; z: number }) => {
    const 目标 = 点 ?? 退路;
    玩家.position = { x: 目标.x, y: 0, z: 目标.z };
  };
  const 取抢劫 = (): Record<string, unknown> | null => {
    const 自 = 房间.快照(玩家.id).self as { 抢劫?: Record<string, unknown> | null } | undefined;
    return 自?.抢劫 ?? null;
  };
  const 阶段序: Record<string, number> = { 收银: 1, 监控: 2, 保险箱: 3, 赃物: 4 };
  const 目标序 = 阶段序[目标阶段] ?? 1;
  for (let 轮 = 0; 轮 < 200; 轮++) {
    const 抢劫 = 取抢劫();
    if (!抢劫) return null;
    const 阶段 = String(抢劫.阶段 ?? '');
    if ((阶段 === '逃亡' ? 5 : (阶段序[阶段] ?? 0)) > 目标序) return 阶段;
    if (阶段 === '赃物') {
      站到(门店, 门店);
      房间.动作(玩家.id, 'rob:phase', 'loot');
      推进(房间, 现在, 0.1);
      continue;
    }
    if (阶段 === '收银') {
      站到(门店.收银, 门店);
      const 剩余 = Math.max(0, Number(抢劫.收银剩余毫秒 ?? 0));
      if (剩余 > 0) { 现在.值 += 剩余 + 50; 推进(房间, 现在, 0.1); continue; }
      房间.动作(玩家.id, 'rob:phase', 'cashier');
      推进(房间, 现在, 0.2);
      continue;
    }
    if (阶段 === '监控') {
      站到(门店, 门店);
      const 等待 = Math.max(0, Number(抢劫.监控窗口开启毫秒 ?? 0));
      现在.值 += 等待 + 60;
      房间.动作(玩家.id, 'rob:phase', 'hack');
      推进(房间, 现在, 0.1);
      continue;
    }
    if (阶段 === '保险箱') {
      站到(门店.保险箱, 门店);
      const 周期 = Math.max(1, Number(抢劫.保险箱周期毫秒 ?? 4000));
      const 相位 = Number(抢劫.保险箱相位 ?? 0);
      const 提示 = Number(抢劫.保险箱目标提示 ?? 0.5);
      const 前进 = (目标: number) => (((目标 - 相位) % 1) + 1) % 1 * 周期;
      const 候选 = [前进(提示 / 2), 前进(1 - 提示 / 2)].sort((甲, 乙) => 甲 - 乙);
      const 等待 = 候选.find(值 => 值 >= 520) ?? 候选[候选.length - 1] + 周期;
      现在.值 += Math.ceil(等待) + 20;
      房间.动作(玩家.id, 'rob:phase', `box:${Math.round(提示 * 1000)}`);
      推进(房间, 现在, 0.1);
      continue;
    }
    return null;
  }
  return null;
}

export function 玩法场地(玩法: string, 锚点: { x: number; z: number } | null = null): { id: string; x: number; z: number; 距离: number } | null {
  const 定义 = Object.hasOwn(玩法定义表, 玩法) ? 玩法定义表[玩法 as keyof typeof 玩法定义表] : null;
  const 场地们 = 定义?.场地 ?? [];
  if (!场地们.length) return null;
  const 距离 = (场地: { x: number; z: number }) => (锚点 ? Math.hypot(场地.x - 锚点.x, 场地.z - 锚点.z) : 0);
  const 排序 = [...场地们].sort((甲, 乙) => 距离(甲) - 距离(乙));
  const 场地 = 排序[0];
  return { id: 场地.id, x: 场地.x, z: 场地.z, 距离: 距离(场地) };
}

const 门店关键词: ReadonlyArray<readonly [string, string]> = Object.freeze([
  ['金库', 'DaJinKu'],
  ['银行', 'XiaoYinHang'],
  ['珠宝', 'ZhuBaoDian'],
  ['当铺', 'DangPu'],
  ['便利店', 'BianLiDian']
]);

export function 匹配抢劫门店(目标: string): { id: string; x: number; z: number } | null {
  const 命中 = Object.values(商店表).find(店 => 目标.includes(店.type) || 目标.includes(店.id));
  if (命中) return { id: 命中.id, x: 命中.x, z: 命中.z };
  for (const [词, 编号] of 门店关键词) {
    if (!目标.includes(词)) continue;
    const 店 = 商店表[编号];
    if (店) return { id: 店.id, x: 店.x, z: 店.z };
  }
  return null;
}

export function 解析步骤序号(键: unknown): number | null {
  if (typeof 键 !== 'string') return null;
  const 匹配 = /\.步骤\.(\d+)$/.exec(键);
  const 序号 = 匹配 ? Number(匹配[1]) : null;
  return 序号 !== null && Number.isInteger(序号) && 序号 >= 1 ? 序号 : null;
}

export function 驱动任务(房间: 世界房间, 任务: 原生任务定义, 选项: { 现在: { 值: number }; 每步推进秒?: number; 每步尝试次数?: number; 每步?: (记录: 步骤记录) => void; 调试?: boolean }): 任务记录 {
  const 玩家 = 房间.玩家.get(玩家编号);
  const 记录: 任务记录 = {
    id: 任务.id, 名称: 任务.中文译名, 章节: 任务.章节, 章节顺序: 任务.章内顺序,
    步骤数: 任务.步骤.length, 完成步骤: 0, 状态: '卡住', 卡在步骤: null, 卡在原型: null, 原因: null, 明细: '', 步骤: []
  };
  if (!玩家) {
    记录.状态 = '接取失败';
    记录.明细 = '房间里没有玩家';
    return 记录;
  }
  if (!房间.动作(玩家.id, 'mission:accept', 任务.id)) {
    记录.状态 = '接取失败';
    记录.明细 = '前置未完成或章节未解锁';
    return 记录;
  }
  const 尝试上限 = 选项.每步尝试次数 ?? 3;
  const 已记步骤 = new Set<number>();
  let 卡住次数 = 0;
  for (let 轮 = 0; 轮 < 任务.步骤.length * 5 + 10; 轮++) {
    const 目标 = 房间.快照(玩家.id).objectives?.[0] as { x?: number; z?: number; 半径?: number; 原型?: string; 步骤key?: string } | undefined;
    if (!目标) {
      const 进度 = Number(玩家.missionProgress[任务.id] ?? 0);
      记录.完成步骤 = 进度 === 2 ? 任务.步骤.length : 记录.完成步骤;
      记录.状态 = 进度 === 2 ? '通关' : '卡住';
      记录.明细 = 进度 === 2 ? '奖励已结算' : '任务已结束但未通关';
      if (记录.状态 === '卡住') 记录.原因 = '条件不满足';
      return 记录;
    }
    const 序号 = 解析步骤序号(目标.步骤key) ?? 记录.完成步骤 + 1;
    const 步骤 = 任务.步骤[序号 - 1] ?? 任务.步骤[Math.min(任务.步骤.length - 1, 序号 - 1)];
    if (!步骤) {
      记录.状态 = '卡住';
      记录.原因 = '条件不满足';
      记录.明细 = `步骤 ${序号} 超出定义范围`;
      return 记录;
    }
    记录.完成步骤 = Math.max(记录.完成步骤, 序号 - 1);
    记录.卡在步骤 = 序号;
    记录.卡在原型 = 步骤.原型;
    const 锚点 = typeof 目标.x === 'number' && typeof 目标.z === 'number'
      ? { x: 目标.x, z: 目标.z, 半径: Number(目标.半径 ?? 6) }
      : 步骤锚点(任务.id, 序号);
    玩家.health = 100;
    玩家.alive = true;
    const 结果 = 执行原型({ 房间, 玩家, 现在: 选项.现在, 锚点, 步骤, 任务id: 任务.id, 步骤序号: 序号 });
    if (选项.调试) console.log(`  [调试] ${任务.id} 步骤${序号} ${步骤.原型} 锚点=${JSON.stringify(锚点)} 触发=${结果.触发} 明细=${结果.明细} 位置=${JSON.stringify(玩家.position)} 载具=${玩家.vehicleId}`);
    推进(房间, 选项.现在, 选项.每步推进秒 ?? 0.5);
    const 新目标 = 房间.快照(玩家.id).objectives?.[0] as { 步骤key?: string } | undefined;
    const 新键 = 新目标?.步骤key ?? null;
    if (新键 !== 目标.步骤key) {
      卡住次数 = 0;
      if (!已记步骤.has(序号)) {
        已记步骤.add(序号);
        const 单步: 步骤记录 = { 序号, 原型: 步骤.原型, 描述: 步骤.描述, 达成: true, 明细: 结果.明细 };
        记录.步骤.push(单步);
        选项.每步?.(单步);
      }
      continue;
    }
    卡住次数 += 1;
    if (卡住次数 >= 尝试上限) {
      const 原因 = 归类卡住原因({
        有锚点: Boolean(锚点),
        原型: 步骤.原型,
        动作拒绝: 结果.拒绝,
        有载具: Boolean(找载具(房间, 载具类别(String(步骤.参数.载具 ?? '载具')))),
        判定: 结果.触发 ? '未达成' : '无变化'
      });
      const 单步: 步骤记录 = { 序号, 原型: 步骤.原型, 描述: 步骤.描述, 达成: false, 原因, 明细: 结果.明细 };
      记录.步骤.push(单步);
      选项.每步?.(单步);
      记录.状态 = '卡住';
      记录.卡在步骤 = 序号;
      记录.卡在原型 = 步骤.原型;
      记录.原因 = 原因;
      记录.明细 = 结果.明细;
      记录.完成步骤 = 序号 - 1;
      房间.动作(玩家.id, 'mission:abort');
      return 记录;
    }
  }
  记录.状态 = '卡住';
  记录.原因 = '条件不满足';
  记录.明细 = '轮次耗尽';
  房间.动作(玩家.id, 'mission:abort');
  return 记录;
}

function 构造前置存档(任务: 原生任务定义, 任务表: readonly 原生任务定义[], 现在: number): { 版本: number; 活动任务: string | null; 任务: Record<string, Record<string, unknown>>; 已错过: string[] } {
  const 任务记录: Record<string, Record<string, unknown>> = {};
  for (const 其他 of 任务表) {
    if (其他.id === 任务.id) continue;
    const 前期章节 = 其他.章节 < 任务.章节;
    const 直接前置 = 任务.前置.includes(其他.id);
    if (!前期章节 && !直接前置) continue;
    任务记录[其他.id] = { 状态: '已完成', 步骤: 其他.步骤.length, 检查点: 其他.步骤.length, 步骤开始: 现在, 任务开始: 现在, 失败次数: 0, 死亡次数: 0, 失败原因: null, 已领奖: false, 跳过次数: 0 };
  }
  return { 版本: 1, 活动任务: null, 任务: 任务记录, 已错过: [] };
}

export function 执行任务通关(选项: 驱动器选项 = {}): 通关报告 {
  const 静默 = 选项.静默 ?? true;
  if (静默) 设置全局日志(new 分级日志({ 开关: { 全局: '错误' as const, 模块: {} }, 输出: () => {} }));
  const 任务表 = [...(选项.任务表 ?? 原生任务表)].sort((甲, 乙) => 甲.章节 - 乙.章节 || 甲.章内顺序 - 乙.章内顺序);
  const 逐条: 任务记录[] = [];
  for (const 任务 of 任务表) {
    const 现在 = { 值: 4_000_000 };
    const 房间 = 选项.房间 ?? 新建房间(静默, 现在);
    const 玩家 = 房间.玩家.get(玩家编号) ?? 建玩家(房间, 选项.现金 ?? 1_000_000);
    玩家.原生任务存档 = 构造前置存档(任务, 任务表, 现在.值) as unknown as Record<string, unknown>;
    玩家.missionProgress = Object.fromEntries(Object.keys((玩家.原生任务存档 as { 任务: Record<string, unknown> }).任务).map(id => [id, 2]));
    逐条.push(驱动任务(房间, 任务, { 现在, 每步推进秒: 选项.每步推进秒, 每步尝试次数: 选项.每步尝试次数, 每步: 选项.每步, 调试: 选项.调试 }));
  }
  const 通关数 = 逐条.filter(项 => 项.状态 === '通关').length;
  return {
    总数: 逐条.length,
    通关数,
    接取失败: 逐条.filter(项 => 项.状态 === '接取失败').length,
    前置未满足: 逐条.filter(项 => 项.状态 === '前置未满足').length,
    卡住: 逐条.filter(项 => 项.状态 !== '通关'),
    逐条
  };
}

export function 渲染通报表(报告: 通关报告): string {
  const 头 = '| 任务 | 名称 | 步骤 | 完成到 | 状态 | 卡在原型 | 原因 | 明细 |\n| --- | --- | --- | --- | --- | --- | --- | --- |';
  const 行 = 报告.逐条.map(项 => `| ${项.id} | ${项.名称} | ${项.步骤数} | ${项.完成步骤} | ${项.状态} | ${项.卡在原型 ?? '—'} | ${项.原因 ?? '—'} | ${项.明细.slice(0, 80)} |`);
  const 汇 = `可自动通关：${报告.通关数} / ${报告.总数}（接取失败 ${报告.接取失败}，卡住 ${报告.卡住.length}）`;
  return [汇, '', 头, ...行].join('\n');
}
