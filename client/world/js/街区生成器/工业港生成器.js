import { 区域索引 } from '../../../../shared/domain/区域表.js';
import { 生成区块数据, 生成区域结果 } from './区块生成基类.js';

const 区域id = '盖尔霍恩港';

function 建额外路网() {
  const 区域 = 区域索引.get(区域id);
  const { minX, maxX, minZ, maxZ } = 区域.bounds;
  const 次干道 = [];
  for (let x = minX + 125; x <= maxX - 125; x += 250) 次干道.push([{ x, z: minZ }, { x, z: maxZ }]);
  for (let z = minZ + 125; z <= maxZ - 125; z += 250) 次干道.push([{ x: minX, z }, { x: maxX, z }]);
  return { 主干道: [], 次干道, 土路: [] };
}

const 额外路网 = 建额外路网();

const 区域桥梁 = Object.freeze([
  Object.freeze({ id: 'gellhorn-harbor-bridge', 名称: '盖尔霍恩港池桥', 起: Object.freeze({ x: -3650, z: -3900 }), 止: Object.freeze({ x: -3650, z: -2900 }), 宽: 24, 类型: '公路' })
]);

function 标签含(子区, 词) {
  return Boolean(子区?.标签?.some(标签 => 标签.includes(词)));
}

const 配置 = Object.freeze({
  标识: '工业港',
  建筑密度系数: 1,
  建筑概率: 0.55,
  建筑格数: 4,
  家具上限: 28,
  运河宽度米: 12,
  额外路网,
  区域桥梁,
  植被数量(区域, 子区) {
    if (标签含(子区, '工业') || 标签含(子区, '港口')) return 5;
    if (标签含(子区, '郊外')) return 10;
    return 8;
  },
  建筑尺寸(区域, 子区, 随机) {
    if (标签含(子区, '工业') || 标签含(子区, '港口')) return { 半宽: 22 + 随机() * 14, 半深: 16 + 随机() * 10 };
    if (标签含(子区, '小镇')) return { 半宽: 10 + 随机() * 6, 半深: 9 + 随机() * 5 };
    return { 半宽: 8 + 随机() * 5, 半深: 8 + 随机() * 5 };
  },
  建筑规格(区域, 子区, 随机) {
    if (标签含(子区, '工业') || 标签含(子区, '港口')) {
      const 风格 = 随机() < 0.55 ? '工业仓库' : '港区金属';
      return { 高度: 10 + 随机() * 10, 风格, 可步入: false };
    }
    if (标签含(子区, '小镇')) {
      const 风格 = 随机() < 0.4 ? '砖砌老城' : (随机() < 0.5 ? '低层住宅' : (随机() < 0.6 ? '公共建筑' : '服务设施'));
      return { 高度: 6 + 随机() * 12, 风格, 可步入: 随机() < 0.25 };
    }
    const 风格 = 随机() < 0.4 ? '农舍' : (随机() < 0.5 ? '低层住宅' : '服务设施');
    return { 高度: 4 + 随机() * 6, 风格, 可步入: 随机() < 0.15 };
  },
  特殊建筑(区域, 子区, bounds, 随机) {
    const 中心x = (bounds.minX + bounds.maxX) / 2 + (随机() - 0.5) * 80;
    const 中心z = (bounds.minZ + bounds.maxZ) / 2 + (随机() - 0.5) * 80;
    if (标签含(子区, '工业') && 随机() < 0.55) {
      return [{ 中心x, 中心z, 半宽: 4, 半深: 4, 高度: 36 + 随机() * 9, 风格: '工业仓库', 可步入: false }];
    }
    if (标签含(子区, '港口') && 随机() < 0.45) {
      return [{ 中心x, 中心z, 半宽: 18, 半深: 8, 高度: 18, 风格: '港区金属', 可步入: false }];
    }
    if (标签含(子区, '小镇') && 随机() < 0.4) {
      return [{ 中心x, 中心z, 半宽: 14, 半深: 10, 高度: 12, 风格: '公共建筑', 可步入: true }];
    }
    return [];
  },
  默认建筑() {
    return { 高度: 6, 风格: '工业仓库', 可步入: false };
  }
});

export function 生成工业港({ 区域, bounds, 种子 = 1 }) {
  return 生成区域结果(配置, { 区域, bounds: bounds ?? 区域.bounds, 种子, 生成器名: '工业港生成器' });
}

export const 工业港生成器 = Object.freeze({
  id: '工业港',
  说明: '港区方格网 + 仓库 + 烟囱 + 盖尔霍恩小镇',
  生成: 生成工业港,
  生成区块(选项) {
    return 生成区块数据(配置, 选项);
  }
});
