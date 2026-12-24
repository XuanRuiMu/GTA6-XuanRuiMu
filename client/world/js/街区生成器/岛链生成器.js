import { 区域骨架数据表 } from '../../../../shared/domain/世界骨架数据.js';
import { 生成区块数据, 生成区域结果, 包围盒 } from './区块生成基类.js';

const 区域id = '雷奥尼达群岛';

function 建额外路网() {
  const 次干道 = [];
  for (const 岛 of 区域骨架数据表[区域id].陆地轮廓) {
    const 盒 = 包围盒(岛);
    const 内 = 30;
    if (盒.maxX - 盒.minX <= 内 * 2 + 20 || 盒.maxZ - 盒.minZ <= 内 * 2 + 20) continue;
    const minX = 盒.minX + 内;
    const maxX = 盒.maxX - 内;
    const minZ = 盒.minZ + 内;
    const maxZ = 盒.maxZ - 内;
    次干道.push([{ x: minX, z: minZ }, { x: maxX, z: minZ }]);
    次干道.push([{ x: maxX, z: minZ }, { x: maxX, z: maxZ }]);
    次干道.push([{ x: maxX, z: maxZ }, { x: minX, z: maxZ }]);
    次干道.push([{ x: minX, z: maxZ }, { x: minX, z: minZ }]);
  }
  return { 主干道: [], 次干道, 土路: [] };
}

const 额外路网 = 建额外路网();

const 区域桥梁 = Object.freeze([
  Object.freeze({ id: 'keys-inner-1', 名称: '群岛中链涵桥', 起: Object.freeze({ x: -850, z: 3880 }), 止: Object.freeze({ x: -785, z: 3880 }), 宽: 12, 类型: '公路' }),
  Object.freeze({ id: 'keys-inner-2', 名称: 'Bobcat 涵桥', 起: Object.freeze({ x: -700, z: 4500 }), 止: Object.freeze({ x: -520, z: 4500 }), 宽: 12, 类型: '公路' })
]);

function 标签含(子区, 词) {
  return Boolean(子区?.标签?.some(标签 => 标签.includes(词)));
}

const 配置 = Object.freeze({
  标识: '岛链',
  建筑密度系数: 0.8,
  建筑概率: 0.5,
  建筑格数: 4,
  家具上限: 24,
  运河宽度米: 12,
  额外路网,
  区域桥梁,
  植被数量(区域, 子区) {
    if (标签含(子区, '礁盘')) return 8;
    if (标签含(子区, '老城') || 标签含(子区, '码头')) return 12;
    return 16;
  },
  建筑尺寸(区域, 子区, 随机) {
    if (标签含(子区, '码头') || 标签含(子区, '老城')) return { 半宽: 10 + 随机() * 6, 半深: 8 + 随机() * 5 };
    return { 半宽: 7 + 随机() * 5, 半深: 7 + 随机() * 5 };
  },
  建筑规格(区域, 子区, 随机) {
    if (标签含(子区, '码头') || 标签含(子区, '老城')) {
      const 风格 = 随机() < 0.45 ? '港区金属' : (随机() < 0.5 ? '木构' : '低层住宅');
      return { 高度: 5 + 随机() * 9, 风格, 可步入: 随机() < 0.22 };
    }
    const 风格 = 随机() < 0.55 ? '木构' : (随机() < 0.6 ? '低层住宅' : '服务设施');
    return { 高度: 4 + 随机() * 8, 风格, 可步入: 随机() < 0.15 };
  },
  特殊建筑(区域, 子区, bounds, 随机) {
    if (!(标签含(子区, '码头') || 标签含(子区, '老城')) || 随机() > 0.45) return [];
    const 中心x = (bounds.minX + bounds.maxX) / 2 + (随机() - 0.5) * 60;
    const 中心z = (bounds.minZ + bounds.maxZ) / 2 + (随机() - 0.5) * 60;
    return [{ 中心x, 中心z, 半宽: 12, 半深: 8, 高度: 8, 风格: '港区金属', 可步入: false }];
  },
  默认建筑() {
    return { 高度: 5, 风格: '木构', 可步入: false };
  }
});

export function 生成岛链({ 区域, bounds, 种子 = 1 }) {
  return 生成区域结果(配置, { 区域, bounds: bounds ?? 区域.bounds, 种子, 生成器名: '岛链生成器' });
}

export const 岛链生成器 = Object.freeze({
  id: '岛链',
  说明: '群岛 + 跨海桥 + 礁盘 + 木构老城',
  生成: 生成岛链,
  生成区块(选项) {
    return 生成区块数据(配置, 选项);
  }
});
