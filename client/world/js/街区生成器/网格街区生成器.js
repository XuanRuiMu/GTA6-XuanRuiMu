import { 建生成结果 } from './街区生成器.js';
import { 取区域骨架 } from '../../../../shared/domain/世界骨架.js';
import { 生成区块数据 } from './区块生成基类.js';
import { 区域材质族, 区域立面风格表 } from '../../../../shared/domain/世界材质族.js';
import { 桑葚32随机 } from '../随机.js';

const 大道间距米 = 112;
const 横街间距米 = 82;
const 大道宽米 = 16;
const 横街宽米 = 12;
const 人行道宽米 = 4.2;
const 退界米 = 2.4;

const 砖石主色 = [0xa2603f, 0x8f5540, 0xb0795a, 0x946a4f, 0xa8846a];
const 砖石强调 = [0xd8cbb0, 0xc7b79a, 0xe0d5bd, 0xb9a888];

function 取楼层高度(参数, 掷点) {
  const 分布 = 参数.天际线;
  if (掷点 < 分布.高层占比) return 分布.最高高度米 * (0.72 + 0.28 * 掷点 / Math.max(0.01, 分布.高层占比));
  return 分布.最低高度米 + (分布.平均高度米 - 分布.最低高度米) * (0.5 + 掷点);
}

function 街区矩形(minX, maxX, minZ, maxZ, 序) {
  return {
    id: `街区${序}`,
    多边形: [{ x: minX, z: minZ }, { x: maxX, z: minZ }, { x: maxX, z: maxZ }, { x: minX, z: maxZ }],
    用途: '商住'
  };
}

function 切割街区(边界, 大道X, 横街Z) {
  const 街区 = [];
  let 序 = 0;
  for (let ix = 0; ix + 1 < 大道X.length; ix++) {
    for (let iz = 0; iz + 1 < 横街Z.length; iz++) {
      const minX = 大道X[ix] + 大道宽米 / 2 + 人行道宽米;
      const maxX = 大道X[ix + 1] - 大道宽米 / 2 - 人行道宽米;
      const minZ = 横街Z[iz] + 横街宽米 / 2 + 人行道宽米;
      const maxZ = 横街Z[iz + 1] - 横街宽米 / 2 - 人行道宽米;
      if (maxX - minX < 16 || maxZ - minZ < 16) continue;
      if (maxX > 边界.maxX - 6 || minX < 边界.minX + 6 || maxZ > 边界.maxZ - 6 || minZ < 边界.minZ + 6) continue;
      街区.push(街区矩形(minX, maxX, minZ, maxZ, ++序));
    }
  }
  return 街区;
}

function 分块(街区, 随机, 参数, 计数) {
  const 建筑 = [];
  const 列数 = Math.max(1, Math.round((街区.多边形[1].x - 街区.多边形[0].x) / 34));
  const 行数 = Math.max(1, Math.round((街区.多边形[2].z - 街区.多边形[1].z) / 30));
  const 宽 = (街区.多边形[1].x - 街区.多边形[0].x) / 列数;
  const 深 = (街区.多边形[2].z - 街区.多边形[1].z) / 行数;
  for (let 列 = 0; 列 < 列数; 列++) {
    for (let 行 = 0; 行 < 行数; 行++) {
      const x0 = 街区.多边形[0].x + 列 * 宽 + 退界米;
      const z0 = 街区.多边形[0].z + 行 * 深 + 退界米;
      const x1 = x0 + 宽 - 退界米 * 2;
      const z1 = z0 + 深 - 退界米 * 2;
      if (x1 - x0 < 10 || z1 - z0 < 10) continue;
      const 高度米 = Math.round(取楼层高度(参数, 随机()) * 10) / 10;
      const 主色 = 砖石主色[Math.floor(随机() * 砖石主色.length)];
      const 强调色 = 砖石强调[Math.floor(随机() * 砖石强调.length)];
      建筑.push({
        id: `建筑${++计数.值}`,
        多边形: [{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }],
        高度米,
        基面米: 0,
        层数: Math.max(1, Math.round(高度米 / 3.7)),
        临街米: 0,
        塔楼: false,
        风格: { 名: 参数.天际线.立面风格, 主色, 强调色, 竖向饰带: 0, 檐口米: 0.4 }
      });
    }
  }
  return 建筑;
}

function 街道树(路网, 参数, 随机) {
  const 树木 = [];
  const 品种表 = 参数.植被;
  let 序 = 0;
  for (const 段 of 路网) {
    const 长度 = Math.hypot(段.止.x - 段.起.x, 段.止.z - 段.起.z);
    const 步长 = 22;
    const 数量 = Math.max(2, Math.floor(长度 / 步长));
    const 横 = Math.abs(段.止.x - 段.起.x) > Math.abs(段.止.z - 段.起.z);
    const 侧向 = 段.宽米 / 2 + 人行道宽米 * 0.55;
    for (let i = 0; i <= 数量; i++) {
      const t = i / 数量;
      const x = 段.起.x + (段.止.x - 段.起.x) * t;
      const z = 段.起.z + (段.止.z - 段.起.z) * t;
      if (随机() < 0.25) continue;
      const 品种 = 品种表[序 % 品种表.length];
      树木.push({ x: 横 ? x : x + 侧向, z: 横 ? z + 侧向 : z, 品种, 高度米: 8 + 随机() * 6, 序: 序++ });
      树木.push({ x: 横 ? x : x - 侧向, z: 横 ? z - 侧向 : z, 品种, 高度米: 8 + 随机() * 6, 序: 序++ });
    }
  }
  return 树木;
}

function 街边家具(路网, 随机) {
  const 家具 = [];
  for (const 段 of 路网) {
    const 长度 = Math.hypot(段.止.x - 段.起.x, 段.止.z - 段.起.z);
    const 横 = Math.abs(段.止.x - 段.起.x) > Math.abs(段.止.z - 段.起.z);
    const 侧向 = 段.宽米 / 2 + 人行道宽米 * 0.5;
    const 数量 = Math.max(2, Math.floor(长度 / 30));
    for (let i = 0; i <= 数量; i++) {
      const t = i / 数量;
      const x = 段.起.x + (段.止.x - 段.起.x) * t;
      const z = 段.起.z + (段.止.z - 段.起.z) * t;
      const 侧 = i % 2 ? 1 : -1;
      const px = 横 ? x : x + 侧向 * 侧;
      const pz = 横 ? z + 侧向 * 侧 : z;
      家具.push({ x: px, z: pz, 种类: '路灯', 朝向: 横 ? 0 : Math.PI / 2 });
      if (随机() < 0.3) 家具.push({ x: px, z: pz, 种类: '长椅', 朝向: 横 ? 0 : Math.PI / 2 });
      if (随机() < 0.18) 家具.push({ x: px, z: pz, 种类: '垃圾桶', 朝向: 0 });
    }
  }
  return 家具;
}

export function 生成网格街区({ 区域, bounds, 种子 = 1 }) {
  const 边界 = bounds ?? 区域.bounds;
  const 参数 = 区域.生态参数;
  const 随机 = 桑葚32随机(种子 * 2654435761 + 7);
  const 大道X = [];
  for (let x = 边界.minX + 56; x <= 边界.maxX - 40; x += 大道间距米) 大道X.push(x);
  const 横街Z = [];
  for (let z = 边界.minZ + 48; z <= 边界.maxZ - 36; z += 横街间距米) 横街Z.push(z);
  if (大道X.length < 2) 大道X.push(边界.maxX - 40);
  if (横街Z.length < 2) 横街Z.push(边界.maxZ - 36);

  const 路网 = [];
  let 序 = 0;
  大道X.forEach((x, i) => 路网.push({
    id: `大道${i}`, 名称: `网格大道 ${i + 1}`, 类别: '主干道',
    起: { x, z: 边界.minZ + 24 }, 止: { x, z: 边界.maxZ - 20 }, 宽米: 大道宽米, 人行道宽米, 桥: false, 序: 序++
  }));
  横街Z.forEach((z, i) => 路网.push({
    id: `横街${i}`, 名称: `网格街 ${i + 1}`, 类别: '支路',
    起: { x: 边界.minX + 30, z }, 止: { x: 边界.maxX - 26, z }, 宽米: 横街宽米, 人行道宽米, 桥: false, 序: 序++
  }));
  路网.forEach((段) => {
    段.起 = { x: Math.max(边界.minX + 2, Math.min(边界.maxX - 2, 段.起.x)), z: Math.max(边界.minZ + 2, Math.min(边界.maxZ - 2, 段.起.z)) };
    段.止 = { x: Math.max(边界.minX + 2, Math.min(边界.maxX - 2, 段.止.x)), z: Math.max(边界.minZ + 2, Math.min(边界.maxZ - 2, 段.止.z)) };
  });

  const 街区 = 切割街区(边界, 大道X, 横街Z);
  const 计数 = { 值: 0 };
  const 建筑 = 街区.flatMap((块) => 分块(块, 随机, 参数, 计数));

  const 骨架 = 取区域骨架(区域.id);
  const 子区序列 = (区域.子区序列 ?? []).filter((子区) => 子区.矩形.minX < 边界.maxX && 子区.矩形.maxX > 边界.minX && 子区.矩形.minZ < 边界.maxZ && 子区.矩形.maxZ > 边界.minZ);
  const 地标落点 = (骨架?.地标序列 ?? []).filter((地标) => 地标.x >= 边界.minX && 地标.x <= 边界.maxX && 地标.z >= 边界.minZ && 地标.z <= 边界.maxZ);
  return 建生成结果({
    区域, 边界, 种子, 生成器: '网格街区生成器',
    子区序列, 地标落点, 材质族: [...(区域材质族[区域.id] ?? [])],
    岸线: null, 沙滩: null, 运河: [],
    路网, 街区, 建筑,
    树木: 街道树(路网, 参数, 随机),
    街道家具: 街边家具(路网, 随机)
  });
}

const 网格区块配置 = Object.freeze({
  标识: '网格',
  建筑密度系数: 1,
  建筑概率: 0.7,
  建筑格数: 4,
  家具上限: 24,
  运河宽度米: 12,
  额外路网: { 主干道: [], 次干道: [], 土路: [] },
  区域桥梁: [],
  植被数量: 12,
  默认建筑(区域) {
    return { 高度: 6, 风格: 区域立面风格表[区域.id]?.[0] ?? '迈阿密装饰艺术', 可步入: false };
  }
});

export const 网格街区生成器 = Object.freeze({
  id: '网格',
  说明: '低细节占位：正交网格，供迁移期与降级使用',
  生成: 生成网格街区,
  生成区块(选项) {
    return 生成区块数据(网格区块配置, 选项);
  }
});
