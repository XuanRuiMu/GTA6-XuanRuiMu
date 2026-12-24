import { 滨海都市生成器 } from './滨海都市生成器.js';
import { 岛链生成器 } from './岛链生成器.js';
import { 湿地生成器 } from './湿地生成器.js';
import { 工业港生成器 } from './工业港生成器.js';
import { 甘蔗农业生成器 } from './甘蔗农业生成器.js';
import { 丘陵公园生成器 } from './丘陵公园生成器.js';
import { 网格街区生成器 } from './网格街区生成器.js';
import { 区域索引, 垂直切片 } from '../../../../shared/domain/区域表.js';
import { 记录静默异常 } from '../../../../shared/domain/静默异常.js';

export const 生成器表 = Object.freeze({
  '滨海都市': 滨海都市生成器,
  '岛链': 岛链生成器,
  '湿地': 湿地生成器,
  '工业港': 工业港生成器,
  '甘蔗农业': 甘蔗农业生成器,
  '丘陵公园': 丘陵公园生成器,
  '滨海运河': 滨海都市生成器,
  '网格': 网格街区生成器
});

const 开关键 = 'leonida.worldSlice';
const 关闭值 = new Set(['关闭', 'off', '0', 'false', '旧']);
const 网格值 = new Set(['网格', 'grid']);

function 读参数() {
  try {
    const 参数 = new URLSearchParams(globalThis.location?.search || '');
    const 值 = 参数.get('世界切片') ?? 参数.get('worldSlice');
    if (值 !== null) return 值;
  } catch (错误) { 记录静默异常('街区', '查询参数解析失败', 错误, { 频控: 1 }); }
  try {
    return globalThis.localStorage?.getItem(开关键) ?? null;
  } catch {
    return null;
  }
}

function 归一开关(值) {
  if (值 !== null && 关闭值.has(String(值))) return { 开: false, 形态: '关闭' };
  if (值 !== null && 网格值.has(String(值))) return { 开: true, 形态: '网格' };
  return { 开: true, 形态: '滨海运河' };
}

export function 切片开关() {
  const 外部 = globalThis.__GTA6_世界切片;
  if (typeof 外部 === 'string') return 归一开关(外部);
  return 归一开关(读参数());
}

export function 取生成器(区域id) {
  const 区域 = 区域索引.get(区域id);
  return 生成器表[区域?.生成器 ?? '网格'] ?? 网格街区生成器;
}

export function 取区块生成器(区域id) {
  return 取生成器(区域id);
}

export function 生成区域切片(区域id, 选项 = {}) {
  const 区域 = 区域索引.get(区域id);
  if (!区域) throw new Error(`未知区域：${区域id}`);
  const 生成器 = 取生成器(区域id);
  return 生成器.生成({ 区域, bounds: 选项.bounds ?? 区域.bounds, 种子: 选项.种子 ?? 21 });
}

export function 生成垂直切片({ 形态 = '滨海运河', 种子 = 21, bounds = 垂直切片.bounds } = {}) {
  const 区域 = 区域索引.get(垂直切片.区域id);
  const 生成器 = 形态 === '网格' ? 网格街区生成器 : 滨海都市生成器;
  return 生成器.生成({ 区域, bounds, 种子 });
}
