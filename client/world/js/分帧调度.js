import { 分帧预算, 取分帧预算, 取分帧优先级 } from '../../../shared/domain/性能预算.js';

export function 排序分帧任务(任务表) {
  return [...任务表].sort((甲, 乙) => {
    const 甲级 = 甲.优先级 ?? 取分帧优先级(甲);
    const 乙级 = 乙.优先级 ?? 取分帧优先级(乙);
    if (甲级 !== 乙级) return 甲级 - 乙级;
    return (甲.距离米 ?? Infinity) - (乙.距离米 ?? Infinity);
  });
}

/**
 * @param {{ 预算?: typeof 分帧预算, 取时?: () => number }} [配置]
 */
export function 建分帧调度({ 预算 = 分帧预算, 取时 = () => performance.now() } = {}) {
  let 队列 = [];
  let 冷却到 = 0;
  const 统计 = { 提交: 0, 执行: 0, 合并: 0, 失败: 0, 跳过: 0 };

  function 提交(任务) {
    if (!任务 || typeof 任务.执行 !== 'function') return false;
    const 键 = 任务.键 ?? null;
    const 规范 = {
      键,
      优先级: 任务.优先级 ?? 取分帧优先级(任务),
      距离米: Number.isFinite(任务.距离米) ? Number(任务.距离米) : Infinity,
      执行: 任务.执行,
      失败: typeof 任务.失败 === 'function' ? 任务.失败 : null,
      重试: Math.max(0, Math.floor(Number(任务.重试) || 0))
    };
    if (键 !== null) {
      const 已有 = 队列.findIndex((项) => 项.键 === 键);
      if (已有 >= 0) {
        队列[已有] = 规范;
        统计.合并 += 1;
        队列 = 排序分帧任务(队列);
        return true;
      }
    }
    队列.push(规范);
    队列 = 排序分帧任务(队列);
    统计.提交 += 1;
    return true;
  }

  function 执行一帧(帧时间毫秒, 目标帧时间毫秒, 上限毫秒 = null) {
    if (!队列.length) return 0;
    const 现在 = 取时();
    if (现在 < 冷却到) {
      统计.跳过 += 1;
      return 0;
    }
    const 配额 = 取分帧预算(帧时间毫秒, 目标帧时间毫秒, 预算);
    if (配额 <= 0) {
      if (Number(帧时间毫秒) > Number(目标帧时间毫秒) * 预算.拥堵帧倍率) 冷却到 = 现在 + 预算.拥堵暂缓毫秒;
      统计.跳过 += 1;
      return 0;
    }
    const 预算毫秒 = Number.isFinite(上限毫秒) ? Math.min(配额, 上限毫秒) : 配额;
    const 起 = 现在;
    let 批 = 0;
    while (队列.length && 批 < 预算.批次上限) {
      const 任务 = 队列[0];
      let 出错 = null;
      try {
        任务.执行();
      } catch (错) {
        出错 = 错;
      }
      队列.shift();
      if (出错) {
        统计.失败 += 1;
        if (任务.重试 > 0) {
          任务.重试 -= 1;
          队列.push(任务);
          队列 = 排序分帧任务(队列);
        }
        try { 任务.失败?.(出错); } catch {}
      } else {
        统计.执行 += 1;
      }
      批 += 1;
      if (取时() - 起 >= 预算毫秒) break;
    }
    return 批;
  }

  return {
    提交,
    每帧: 执行一帧,
    统计,
    队列: () => 队列,
    剩余: () => 队列.length,
    清空: () => { 队列 = []; 冷却到 = 0; }
  };
}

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
