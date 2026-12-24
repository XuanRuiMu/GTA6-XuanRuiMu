import { 区域索引 } from '../../../../shared/domain/区域表.js';
import { 生成区块数据, 生成区域结果 } from './区块生成基类.js';

const 区域id = '安布罗西亚';

function 建额外路网() {
  const 区域 = 区域索引.get(区域id);
  const { minX, maxX, minZ, maxZ } = 区域.bounds;
  const 次干道 = [];
  for (let x = minX + 250; x <= maxX - 250; x += 500) 次干道.push([{ x, z: minZ }, { x, z: maxZ }]);
  for (let z = minZ + 250; z <= maxZ - 250; z += 500) 次干道.push([{ x: minX, z }, { x: maxX, z }]);
  const 土路 = [
    [{ x: -900, z: -2700 }, { x: 4900, z: -2700 }],
    [{ x: 3200, z: -2750 }, { x: 4900, z: -2750 }]
  ];
  return { 主干道: [], 次干道, 土路 };
}

const 额外路网 = 建额外路网();

const 区域桥梁 = Object.freeze([
  Object.freeze({ id: 'ambrosia-canal-bridge-1', 名称: '糖厂渠桥', 起: Object.freeze({ x: 4000, z: -2450 }), 止: Object.freeze({ x: 4000, z: -2250 }), 宽: 14, 类型: '公路' }),
  Object.freeze({ id: 'ambrosia-canal-bridge-2', 名称: '甘蔗田渠桥', 起: Object.freeze({ x: 1000, z: -2650 }), 止: Object.freeze({ x: 1000, z: -2450 }), 宽: 14, 类型: '公路' })
]);

function 标签含(子区, 词) {
  return Boolean(子区?.标签?.some(标签 => 标签.includes(词)));
}

const 配置 = Object.freeze({
  标识: '甘蔗农业',
  建筑密度系数: 0.9,
  建筑概率: 0.5,
  建筑格数: 4,
  家具上限: 24,
  运河宽度米: 12,
  额外路网,
  区域桥梁,
  植被数量(区域, 子区) {
    if (标签含(子区, '农田')) return 26;
    if (标签含(子区, '加工厂')) return 8;
    if (标签含(子区, '湖岸')) return 14;
    return 12;
  },
  建筑尺寸(区域, 子区, 随机) {
    if (标签含(子区, '加工厂')) return { 半宽: 24 + 随机() * 14, 半深: 18 + 随机() * 10 };
    if (标签含(子区, '农田')) return { 半宽: 12 + 随机() * 8, 半深: 8 + 随机() * 6 };
    return { 半宽: 9 + 随机() * 6, 半深: 8 + 随机() * 5 };
  },
  建筑规格(区域, 子区, 随机) {
    if (标签含(子区, '加工厂')) {
      const 风格 = 随机() < 0.55 ? '工业仓库' : '农舍';
      return { 高度: 12 + 随机() * 18, 风格, 可步入: false };
    }
    if (标签含(子区, '农田')) {
      const 风格 = 随机() < 0.6 ? '农舍' : '工业仓库';
      return { 高度: 5 + 随机() * 7, 风格, 可步入: false };
    }
    if (标签含(子区, '小镇') || 标签含(子区, '住宅')) {
      const 风格 = 随机() < 0.4 ? '农舍' : (随机() < 0.5 ? '砖砌老城' : (随机() < 0.6 ? '低层住宅' : '公共建筑'));
      return { 高度: 5 + 随机() * 10, 风格, 可步入: 随机() < 0.22 };
    }
    const 风格 = 随机() < 0.5 ? '农舍' : '服务设施';
    return { 高度: 4 + 随机() * 6, 风格, 可步入: 随机() < 0.12 };
  },
  特殊建筑(区域, 子区, bounds, 随机) {
    const 中心x = (bounds.minX + bounds.maxX) / 2 + (随机() - 0.5) * 80;
    const 中心z = (bounds.minZ + bounds.maxZ) / 2 + (随机() - 0.5) * 80;
    if (标签含(子区, '加工厂') && 随机() < 0.6) {
      return [{ 中心x, 中心z, 半宽: 4, 半深: 4, 高度: 35, 风格: '工业仓库', 可步入: false }];
    }
    if (标签含(子区, '农田') && 随机() < 0.4) {
      return [{ 中心x, 中心z, 半宽: 16, 半深: 10, 高度: 8, 风格: '农舍', 可步入: false }];
    }
    if (标签含(子区, '小镇') && 随机() < 0.45) {
      return [{ 中心x, 中心z, 半宽: 14, 半深: 10, 高度: 12, 风格: '公共建筑', 可步入: true }];
    }
    return [];
  },
  默认建筑() {
    return { 高度: 5, 风格: '农舍', 可步入: false };
  }
});

export function 生成甘蔗农业({ 区域, bounds, 种子 = 1 }) {
  return 生成区域结果(配置, { 区域, bounds: bounds ?? 区域.bounds, 种子, 生成器名: '甘蔗农业生成器' });
}

export const 甘蔗农业生成器 = Object.freeze({
  id: '甘蔗农业',
  说明: '农田格网 + 灌溉渠 + 糖厂 + 甘蔗田',
  生成: 生成甘蔗农业,
  生成区块(选项) {
    return 生成区块数据(配置, 选项);
  }
});
