import { 区域索引 } from '../../../../shared/domain/区域表.js';
import { 生成区块数据, 生成区域结果 } from './区块生成基类.js';

const 区域id = '草河';

function 建额外路网() {
  const 区域 = 区域索引.get(区域id);
  const { minX, maxX, minZ, maxZ } = 区域.bounds;
  const 土路 = [];
  for (let x = minX + 200; x <= maxX - 200; x += 400) 土路.push([{ x, z: minZ }, { x, z: maxZ }]);
  for (let z = minZ; z <= maxZ; z += 400) 土路.push([{ x: minX, z }, { x: maxX, z }]);
  土路.push([{ x: -4800, z: 720 }, { x: -1800, z: 720 }]);
  土路.push([{ x: -4800, z: 780 }, { x: -1800, z: 780 }]);
  土路.push([{ x: -4800, z: 1645 }, { x: -1700, z: 1645 }]);
  return { 主干道: [], 次干道: [], 土路 };
}

const 额外路网 = 建额外路网();

const 区域桥梁 = Object.freeze([
  Object.freeze({ id: 'grassrivers-bridge-1', 名称: '哈姆雷特木桥', 起: Object.freeze({ x: -1750, z: 2100 }), 止: Object.freeze({ x: -1540, z: 2100 }), 宽: 12, 类型: '公路' })
]);

function 标签含(子区, 词) {
  return Boolean(子区?.标签?.some(标签 => 标签.includes(词)));
}

const 配置 = Object.freeze({
  标识: '湿地',
  建筑密度系数: 0.7,
  建筑概率: 0.45,
  建筑格数: 4,
  家具上限: 20,
  运河宽度米: 16,
  额外路网,
  区域桥梁,
  植被数量(区域, 子区) {
    if (标签含(子区, '湿地')) return 30;
    if (标签含(子区, '湖')) return 22;
    if (标签含(子区, '小镇')) return 14;
    return 18;
  },
  建筑尺寸(区域, 子区, 随机) {
    if (标签含(子区, '小镇')) return { 半宽: 9 + 随机() * 6, 半深: 8 + 随机() * 5 };
    return { 半宽: 6 + 随机() * 4, 半深: 5 + 随机() * 4 };
  },
  建筑规格(区域, 子区, 随机) {
    if (标签含(子区, '小镇')) {
      const 风格 = 随机() < 0.4 ? '木构' : (随机() < 0.5 ? '公共建筑' : '农舍');
      return { 高度: 5 + 随机() * 7, 风格, 可步入: 随机() < 0.25 };
    }
    const 风格 = 随机() < 0.6 ? '国家公园木屋' : (随机() < 0.5 ? '木构' : '服务设施');
    return { 高度: 4 + 随机() * 5, 风格, 可步入: 随机() < 0.12 };
  },
  特殊建筑(区域, 子区, bounds, 随机) {
    if (标签含(子区, '小镇') && 随机() < 0.6) {
      const 中心x = (bounds.minX + bounds.maxX) / 2 + (随机() - 0.5) * 70;
      const 中心z = (bounds.minZ + bounds.maxZ) / 2 + (随机() - 0.5) * 70;
      return [{ 中心x, 中心z, 半宽: 14, 半深: 10, 高度: 10, 风格: '公共建筑', 可步入: true }];
    }
    if (标签含(子区, '湿地') && 随机() < 0.35) {
      const 中心x = (bounds.minX + bounds.maxX) / 2 + (随机() - 0.5) * 90;
      const 中心z = (bounds.minZ + bounds.maxZ) / 2 + (随机() - 0.5) * 90;
      return [{ 中心x, 中心z, 半宽: 6, 半深: 5, 高度: 5, 风格: '国家公园木屋', 可步入: false }];
    }
    return [];
  },
  默认建筑() {
    return { 高度: 4, 风格: '木构', 可步入: false };
  }
});

export function 生成湿地({ 区域, bounds, 种子 = 1 }) {
  return 生成区域结果(配置, { 区域, bounds: bounds ?? 区域.bounds, 种子, 生成器名: '湿地生成器' });
}

export const 湿地生成器 = Object.freeze({
  id: '湿地',
  说明: '草河湿地 + 水网 + 木栈道 + 小镇木屋',
  生成: 生成湿地,
  生成区块(选项) {
    return 生成区块数据(配置, 选项);
  }
});
