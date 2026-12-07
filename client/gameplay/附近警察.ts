import { 警察可见参数, 警察单位种类表, 警察行为状态表, 通缉梯队, type 警察单位种类, type 警察行为状态 } from '../../shared/domain/通缉领域.js';
import { 追捕编成, 追捕状态判定, 最后目击扩散半径, type 追捕单位类型 } from '../../shared/domain/追捕策略.js';

export type 警察点位 = { x: number; z: number; 类型: '步行' | '拦截点'; 种类: 警察单位种类; 状态: 警察行为状态 };

export const 附近警察上限 = 警察可见参数.上限;

export function 规范附近警察(原: unknown): 警察点位[] {
  if (!Array.isArray(原)) return [];
  const 结果: 警察点位[] = [];
  for (const 项 of 原) {
    if (结果.length >= 附近警察上限) break;
    const 记录 = 项 as { x?: unknown; z?: unknown; 类型?: unknown; 种类?: unknown; 状态?: unknown } | null;
    const x = Number(记录?.x);
    const z = Number(记录?.z);
    if (!Number.isFinite(x) || !Number.isFinite(z)) continue;
    const 类型 = 记录?.类型;
    if (类型 !== '步行' && 类型 !== '拦截点') continue;
    const 种类 = 警察单位种类表.includes(记录?.种类 as 警察单位种类) ? (记录?.种类 as 警察单位种类) : 类型 === '拦截点' ? '路障' : '步行';
    const 状态 = 警察行为状态表.includes(记录?.状态 as 警察行为状态) ? (记录?.状态 as 警察行为状态) : '巡逻';
    结果.push({ x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, 类型, 种类, 状态 });
  }
  return 结果;
}

export function 警察标记形状(种类: 警察单位种类): '圆点' | '菱形' | '方点' | '三角' {
  if (种类 === '直升机' || 种类 === '狙击手') return '菱形';
  if (种类 === '路障' || 种类 === '钉刺') return '三角';
  if (种类 === 'SWAT' || 种类 === 'NOOSE' || 种类 === '坦克' || 种类 === '军队') return '方点';
  return '圆点';
}

export type 追捕点位 = 警察点位 & { 编成: 追捕单位类型 };

const 编成种类表: Readonly<Record<追捕单位类型, 警察单位种类>> = Object.freeze({
  巡警车: '巡逻车',
  快速响应: '巡逻车',
  SUV: 'SWAT',
  直升机: '直升机',
  路障队: '路障'
});

const 一位小数 = (值: number): number => Math.round(值 * 10) / 10;

const 编成分布参数 = Object.freeze({
  横向基准米: 4,
  横向格数: 5,
  横向中心: 2,
  路障最小距离米: 12,
  路障半径比: 0.8,
  直升机最小距离米: 24,
  直升机半径比: 0.5,
  单位最小距离米: 8,
  单位半径基准: 0.25,
  单位半径步长: 0.15,
  单位半径循环: 3
});

export function 预测追捕点位(星级: number, 目标: { x: number; z: number }, 朝向弧度: number, 半径米: number): 追捕点位[] {
  const 编成 = 追捕编成(星级);
  const 朝向 = Number.isFinite(朝向弧度) ? 朝向弧度 : 0;
  const 半径 = Math.max(0, Number.isFinite(半径米) ? 半径米 : 0);
  const 结果: 追捕点位[] = [];
  let 序号 = 0;
  for (const 单位 of 编成) {
    for (let 个 = 0; 个 < 单位.数量; 个++) {
      if (结果.length >= 附近警察上限) return 结果;
      const 横向 = ((序号 % 编成分布参数.横向格数) - 编成分布参数.横向中心) * 编成分布参数.横向基准米;
      const 距离 = 单位.类型 === '路障队'
        ? Math.max(编成分布参数.路障最小距离米, 半径 * 编成分布参数.路障半径比)
        : 单位.类型 === '直升机'
          ? Math.max(编成分布参数.直升机最小距离米, 半径 * 编成分布参数.直升机半径比)
          : Math.max(编成分布参数.单位最小距离米, 半径 * (编成分布参数.单位半径基准 + (序号 % 编成分布参数.单位半径循环) * 编成分布参数.单位半径步长));
      const x = 目标.x + Math.sin(朝向) * 距离 + Math.cos(朝向) * 横向;
      const z = 目标.z + Math.cos(朝向) * 距离 - Math.sin(朝向) * 横向;
      结果.push({
        x: 一位小数(x),
        z: 一位小数(z),
        类型: 单位.类型 === '路障队' ? '拦截点' : '步行',
        种类: 编成种类表[单位.类型],
        状态: '追逐',
        编成: 单位.类型
      });
      序号++;
    }
  }
  return 结果;
}

export function 本地追捕状态(输入: { 视线: boolean; 距离米: number; 视距米: number; 最后目击经过秒: number; 星级: number }): 警察行为状态 {
  return 追捕状态判定({
    视线: 输入.视线,
    距离米: 输入.距离米,
    视距米: 输入.视距米,
    最后目击经过秒: 输入.最后目击经过秒,
    搜索秒: 通缉梯队(输入.星级).搜索秒
  });
}

export function 本地搜索半径(星级: number, 最后目击经过秒: number): number {
  return 最后目击扩散半径(最后目击经过秒, 星级);
}

