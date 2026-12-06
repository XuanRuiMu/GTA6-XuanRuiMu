import { 警察可见参数, 警察单位种类表, 警察行为状态表, type 警察单位种类, type 警察行为状态 } from '../../shared/domain/通缉领域.js';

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
