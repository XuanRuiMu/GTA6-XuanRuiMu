import { 分帧预算, 档位目标帧率, 地图刷新预算 } from '../../../shared/domain/性能预算.js';
import { 模拟时钟 } from './模拟时钟.js';

export const 帧预算份额 = Object.freeze({ 车流: 0.3, 行人: 0.34, 剔除: 0.24, 行人外观: 0.12 });

const 每帧率毫秒 = (次数) => Math.ceil(1000 / 次数);

export const 刷新间隔毫秒 = Object.freeze({
  小地图: 地图刷新预算.最小间隔毫秒 * 2,
  天气: 每帧率毫秒(30),
  立面近景: 每帧率毫秒(30)
});

export const 跳变重排上限 = Object.freeze({ 车辆: 6, 行人: 8 });

export function 建节拍闸(间隔毫秒, 取时 = () => performance.now()) {
  const 间隔 = Math.max(1, Number(间隔毫秒) || 1);
  let 上次 = -Infinity;
  return {
    就绪(强制 = false) {
      const 现在 = 取时();
      if (!强制 && 现在 - 上次 < 间隔) return false;
      上次 = 现在;
      return true;
    },
    上次: () => 上次
  };
}

export const 降级阶梯 = Object.freeze([
  Object.freeze({ 级: 0, 扫掠帧数: 30, 行人轮转: 3, 中距倍率: 1, 远距倍率: 1, 外观远槽: true }),
  Object.freeze({ 级: 1, 扫掠帧数: 45, 行人轮转: 6, 中距倍率: 2, 远距倍率: 2, 外观远槽: false }),
  Object.freeze({ 级: 2, 扫掠帧数: 60, 行人轮转: 12, 中距倍率: 3, 远距倍率: 4, 外观远槽: false })
]);

export function 建帧预算({
  份额 = 帧预算份额,
  预算 = 分帧预算,
  阶梯 = 降级阶梯,
  取帧状态 = () => 模拟时钟.取状态(),
  取档位 = () => null
 } = {}) {
  const 槽 = {};
  for (const 名 of Object.keys(份额)) 槽[名] = { 配额: 0, 均值: 0, 样本: 0 };
  const 状态 = { 帧毫秒: 0, 目标毫秒: 1000 / 60, 可用毫秒: 0, 步数: 1, 档位: 'medium', 压力: 0 };

  function 取档() {
    const 声明 = 取档位();
    const 值 = typeof 声明 === 'string' ? 声明 : globalThis.__game?.quality?.档位;
    return 档位目标帧率[值] ? 值 : 'medium';
  }

  function 评估() {
    const 帧状态 = 取帧状态();
    const 帧毫秒 = Math.max(0, Number(帧状态?.帧间隔秒) || 0) * 1000;
    const 步数 = Math.max(1, Math.min(8, Math.floor(Number(帧状态?.步数) || 1)));
    const 档位 = 取档();
    const 目标毫秒 = 1000 / (档位目标帧率[档位] || 60);
    const 压力 = 帧毫秒 <= 0 ? 0 : 帧毫秒 > 目标毫秒 * 1.25 ? 2 : 帧毫秒 > 目标毫秒 ? 1 : 0;
    const 基金 = Math.max(0, Number(预算.每帧毫秒) || 0) * (压力 === 2 ? 0.25 : 压力 === 1 ? 0.5 : 1);
    状态.帧毫秒 = 帧毫秒;
    状态.目标毫秒 = 目标毫秒;
    状态.可用毫秒 = 基金;
    状态.步数 = 步数;
    状态.档位 = 档位;
    状态.压力 = 压力;
    for (const 名 of Object.keys(槽)) 槽[名].配额 = 基金 * 份额[名];
    return 状态;
  }

  function 配额(名) {
    const 槽元 = 槽[名];
    return 槽元 ? 槽元.配额 : 0;
  }

  function 记账(名, 毫秒, 按步 = false) {
    const 值 = Number(毫秒);
    评估();
    const 槽元 = 槽[名] || (槽[名] = { 配额: 0, 均值: 0, 样本: 0 });
    if (!Number.isFinite(值) || 值 < 0) return 槽元.均值;
    const 耗 = 按步 ? 值 * 状态.步数 : 值;
    槽元.均值 = 槽元.样本 === 0 ? 耗 : 槽元.均值 + (耗 - 槽元.均值) * 0.2;
    槽元.样本 = Math.min(槽元.样本 + 1, 1 << 24);
    return 槽元.均值;
  }

  let 锁定 = null;
  const 滞回 = {};

  function 级(名) {
    const 态 = 评估();
    if (锁定 !== null) return 锁定;
    const 槽元 = 槽[名];
    if (!槽元) return 态.压力;
    const 上次 = 滞回[名] || 0;
    let 自适应 = 0;
    if (槽元.样本 >= 30 && 槽元.配额 > 0) {
      const 倍 = 槽元.均值 / 槽元.配额;
      if (倍 >= 2) 自适应 = 2;
      else if (倍 >= 1.15) 自适应 = 1;
      else if (倍 > 0.8) 自适应 = 上次;
    }
    const 出 = Math.min(阶梯.length - 1, Math.max(态.压力, 自适应));
    滞回[名] = 出;
    return 出;
  }

  function 定级(值) {
    锁定 = 值 === null || 值 === undefined ? null : Math.min(阶梯.length - 1, Math.max(0, Math.floor(Number(值) || 0)));
    for (const 名 of Object.keys(滞回)) 滞回[名] = 0;
    return 锁定;
  }

  function 阶梯级(名) {
    return 阶梯[级(名)];
  }

  function 统计() {
    const 态 = 评估();
    const 表 = {};
    for (const 名 of Object.keys(槽)) {
      const 槽元 = 槽[名];
      表[名] = {
        配额毫秒: Number(槽元.配额.toFixed(3)),
        均值毫秒: Number(槽元.均值.toFixed(3)),
        样本: 槽元.样本,
        级: 级(名)
      };
    }
    return {
      帧毫秒: Number(态.帧毫秒.toFixed(2)),
      目标毫秒: Number(态.目标毫秒.toFixed(2)),
      可用毫秒: Number(态.可用毫秒.toFixed(3)),
      步数: 态.步数,
      档位: 态.档位,
      压力: 态.压力,
      锁定级: 锁定,
      份额: 份额,
      子系统: 表
    };
  }

  return { 配额, 记账, 级, 阶梯级, 定级, 评估, 统计, 份额, 阶梯 };
}

export const 帧预算 = 建帧预算();
if (globalThis.__GTA6帧预算 === undefined) globalThis.__GTA6帧预算 = 帧预算;

/**
 * @param {{ 最小间隔毫秒: number, 最小变化: number, 帧倍率: number, 超时毫秒?: number, 稳定帧数?: number, 初始值?: number | null }} 配置
 * @param {() => number} 取时
 */
export function 建节流闸({ 最小间隔毫秒, 最小变化, 帧倍率, 超时毫秒 = Infinity, 稳定帧数 = 0, 初始值 = null }, 取时 = () => performance.now()) {
  let 待值 = null;
  let 待时刻 = -Infinity;
  let 上次值 = typeof 初始值 === 'number' && Number.isFinite(初始值) ? 初始值 : null;
  let 上次时刻 = -Infinity;
  let 连续达标 = 0;

  function 请求(值) {
    const 数值 = Number(值);
    if (!Number.isFinite(数值)) return false;
    待值 = 数值;
    待时刻 = 取时();
    return true;
  }

  /**
   * @param {number} 帧时间毫秒
   * @param {number} 目标帧时间毫秒
   * @param {(值: number) => void} 应用
   */
  function 冲刷(帧时间毫秒, 目标帧时间毫秒, 应用) {
    if (待值 === null) return false;
    const 现在 = 取时();
    if (现在 - 上次时刻 < 最小间隔毫秒) return false;
    if (上次值 !== null && Math.abs(待值 - 上次值) < 最小变化) {
      待值 = null;
      return false;
    }
    const 已等毫秒 = 现在 - 待时刻;
    const 达标 = Number(帧时间毫秒) <= Number(目标帧时间毫秒) * 帧倍率;
    连续达标 = 达标 ? 连续达标 + 1 : 0;
    if (!达标 && 已等毫秒 < 超时毫秒) return false;
    if (连续达标 < 稳定帧数 && 已等毫秒 < 超时毫秒) return false;
    const 值 = 待值;
    待值 = null;
    上次值 = 值;
    上次时刻 = 现在;
    应用(值);
    return true;
  }

  return {
    请求,
    冲刷,
    待写: () => 待值,
    已写: () => 上次值,
    连续达标: () => 连续达标,
    重置: () => { 待值 = null; 上次值 = null; 上次时刻 = -Infinity; 待时刻 = -Infinity; 连续达标 = 0; }
  };
}
