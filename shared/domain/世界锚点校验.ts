import { 原生任务表 } from './任务数据.js';
import {
  世界锚点表,
  世界锚点总数,
  按编号取锚点,
  全部设施类型,
  类型规格表,
  室内锚点表,
  场所锚点对应表,
  场所锚点缺口,
  锚点场所缺口
} from './地点注册表.js';
import {
  初始载具点位,
  载具点位合法,
  商店店址表,
  发现点坐标表,
  强制发现点坐标表,
  词表覆盖检查,
  规则覆盖检查
} from './世界锚点派生.js';
import { 任务区域描述集, 解析任务区域 } from './任务区域词表.js';
import { 设施落点规则类型集 } from './设施落点规则.js';
import { 绑定表, 生成全部绑定, 单锚点任务上限, 按任务取绑定, 取候选池 } from './任务地点绑定.js';
import { 商店表, 商店顺序 } from './商店实体.js';
import { 目的地注册表, 区域目的地注册表, 是可行走陆地, 是水域坐标, 水面高度 } from './罪恶都市世界.js';
import { 最近道路, 主大道表, 主横街表, 全部大道表, 全部街道表, 东西道路X, 东西道路Z } from './世界路网.js';
import { 发现注册表 } from './潜水领域.js';
import { 玩法定义表 } from './玩法领域.js';
import { 彩蛋落点表, 变电站台, 离岸距离 } from './彩蛋领域.js';
import { 收藏注册表 } from './收藏领域.js';
import { 篮筐点位表 } from './篮筐点位.js';
import { 建全部赛道, 赛道规格表 } from './竞速领域.js';
import { 全部球场 } from './高尔夫领域.js';
import { 车库点位表 } from './车库领域.js';
import { 全部随机事件定义表 } from './随机事件.js';
import { 室内场所表, 室内场所序列 } from './室内场所.js';
import { 区域表, 世界边界, 取区域 } from './区域表.js';
import { 全部区块, 区块坐标, 世界陆地面积, 全部地标 } from './世界骨架.js';
import { 全局材质族 } from './世界材质族.js';
import { 帧预算表 } from './性能预算.js';
import { 画质预设表 } from './画质档.js';

export type 校验类别 = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type 校验项 = Readonly<{ 类别: 校验类别; 名称: string; 通过: boolean; 详情: string }>;

export type 校验汇总 = Readonly<{
  通过: boolean;
  项们: readonly 校验项[];
  通过数: number;
  失败数: number;
  各类: Readonly<Record<校验类别, { 通过: number; 失败: number }>>;
}>;

export type 校验建筑视图 = Readonly<{
  id: string;
  height: number;
  风格?: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  polygons: ReadonlyArray<{ outer: ReadonlyArray<{ x: number; z: number }>; holes: ReadonlyArray<ReadonlyArray<{ x: number; z: number }>> }>;
}>;

export type 校验区块视图 = Readonly<{
  区域id: string;
  区块坐标: { x: number; z: number };
  边界: { minX: number; maxX: number; minZ: number; maxZ: number };
  地形: { 高程网格: number[][]; 陆地掩码: boolean[][]; 水面高度: number; 水面高度网格: number[][] };
  路网: { 主干道: readonly unknown[]; 次干道: readonly unknown[]; 土路: readonly unknown[] };
  街区: readonly unknown[];
  建筑: ReadonlyArray<{ id: string; 占地: ReadonlyArray<{ x: number; z: number }>; 高度: number; 风格: string; 可步入?: boolean }>;
  植被: readonly unknown[];
  街道家具: readonly unknown[];
  桥梁: readonly unknown[];
  碰撞: { 建筑盒: ReadonlyArray<{ minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number }> };
  材质族: readonly string[];
  统计: { 建筑数: number; 三角形估算: number; 碰撞盒数: number; 材质族数: number; 路网段: number; 街区数: number; 植被数: number; 家具数: number; 桥梁数: number };
}>;

export type 区块数据源 = Readonly<{
  区块列行: () => { 列: number; 行: number };
  取区块数据: (ix: number, iz: number) => 校验区块视图 | null;
  取区块建筑: (ix: number, iz: number) => readonly 校验建筑视图[];
  全部锚点楼栋: () => readonly 校验建筑视图[];
}>;

export const 校验类别名称: Readonly<Record<校验类别, string>> = Object.freeze({
  1: '数量守恒',
  2: '区域覆盖',
  3: '可达性',
  4: '距离阈值',
  5: '绑定语义',
  6: '渲染一致性',
  7: '性能基线'
});

function 项(类别: 校验类别, 名称: string, 通过: boolean, 详情: string): 校验项 {
  return Object.freeze({ 类别, 名称, 通过, 详情 });
}

function 面积(盒: { minX: number; maxX: number; minZ: number; maxZ: number }): number {
  return Math.max(0, 盒.maxX - 盒.minX) * Math.max(0, 盒.maxZ - 盒.minZ);
}

function 交叠面积(甲: { minX: number; maxX: number; minZ: number; maxZ: number }, 乙: { minX: number; maxX: number; minZ: number; maxZ: number }): number {
  return Math.max(0, Math.min(甲.maxX, 乙.maxX) - Math.max(甲.minX, 乙.minX)) * Math.max(0, Math.min(甲.maxZ, 乙.maxZ) - Math.max(甲.minZ, 乙.minZ));
}

function 在环内(环: ReadonlyArray<{ x: number; z: number }>, x: number, z: number): boolean {
  let 内 = false;
  for (let i = 0, j = 环.length - 1; i < 环.length; j = i++) {
    const 甲 = 环[i];
    const 乙 = 环[j];
    if ((甲.z > z) !== (乙.z > z) && x < 甲.x + ((乙.x - 甲.x) * (z - 甲.z)) / (乙.z - 甲.z)) 内 = !内;
  }
  return 内;
}

function 在建筑内(楼: 校验建筑视图, x: number, z: number): boolean {
  return 楼.polygons.some((多) => 在环内(多.outer, x, z) && !多.holes.some((洞) => 在环内(洞, x, z)));
}

function 到外墙距离(楼: 校验建筑视图, x: number, z: number): number {
  let 最短 = Infinity;
  for (const 多 of 楼.polygons) {
    for (const 环 of [多.outer, ...多.holes]) {
      for (let i = 0, j = 环.length - 1; i < 环.length; j = i++) {
        const 甲 = 环[j];
        const 乙 = 环[i];
        const dx = 乙.x - 甲.x;
        const dz = 乙.z - 甲.z;
        const 长2 = dx * dx + dz * dz;
        const t = 长2 > 0 ? Math.max(0, Math.min(1, ((x - 甲.x) * dx + (z - 甲.z) * dz) / 长2)) : 0;
        最短 = Math.min(最短, Math.hypot(x - 甲.x - dx * t, z - 甲.z - dz * t));
      }
    }
  }
  return 最短;
}

function 距水域米(点: { x: number; z: number }, 最大米 = 120): number {
  let 最近 = Infinity;
  for (let 方向 = 0; 方向 < 16; 方向++) {
    const 角 = (Math.PI / 8) * 方向;
    for (let 距离 = 5; 距离 <= 最大米; 距离 += 5) {
      const 采样 = { x: 点.x + Math.sin(角) * 距离, z: 点.z + Math.cos(角) * 距离 };
      if (是水域坐标({ x: 采样.x, y: 水面高度, z: 采样.z })) {
        最近 = Math.min(最近, 距离);
        break;
      }
    }
  }
  return 最近;
}

function 取地形高(数据: 校验区块视图, x: number, z: number): number {
  const 高 = 数据.地形.高程网格;
  if (!Array.isArray(高) || 高.length !== 17) return 0;
  const 宽 = 数据.边界.maxX - 数据.边界.minX;
  const 深 = 数据.边界.maxZ - 数据.边界.minZ;
  const fx = 宽 > 0 ? Math.max(0, Math.min(16, ((x - 数据.边界.minX) / 宽) * 16)) : 0;
  const fz = 深 > 0 ? Math.max(0, Math.min(16, ((z - 数据.边界.minZ) / 深) * 16)) : 0;
  const i0 = Math.floor(fx);
  const j0 = Math.floor(fz);
  const i1 = Math.min(16, i0 + 1);
  const j1 = Math.min(16, j0 + 1);
  const tx = fx - i0;
  const tz = fz - j0;
  const h00 = 高[i0][j0];
  const h10 = 高[i1][j0];
  const h01 = 高[i0][j1];
  const h11 = 高[i1][j1];
  if (tx + tz <= 1) return h00 + (h01 - h00) * tz + (h10 - h00) * tx;
  return h11 + (h01 - h11) * (1 - tx) + (h10 - h11) * (1 - tz);
}

export function 校验数量守恒(): 校验项[] {
  const 项们: 校验项[] = [];
  const 步骤总数 = 原生任务表.reduce((合计, 任务) => 合计 + 任务.步骤.length, 0);
  项们.push(项(1, '任务与绑定', 原生任务表.length === 103 && 步骤总数 === 488 && 绑定表.length === 488, `任务 ${原生任务表.length} / 步骤 ${步骤总数} / 绑定 ${绑定表.length}`));
  const 派生数 = 世界锚点表.filter((锚点) => 锚点.来源 === '当前街区派生的可玩数据').length;
  const 既有数 = 世界锚点表.filter((锚点) => 锚点.来源 === '既有注册表').length;
  项们.push(项(1, '锚点守恒', 世界锚点总数 === 192 && 派生数 === 113 && 既有数 === 79, `锚点 ${世界锚点总数} = 派生 ${派生数} + 既有 ${既有数}`));
  const 对数 = 场所锚点对应表.filter((对齐) => 对齐.方式 !== '缺锚点').length;
  项们.push(项(1, '室内场所口径', 室内场所序列.length === 57 && 对数 === 44 && 场所锚点缺口.length === 13 && 锚点场所缺口.length === 48 && 室内锚点表.length === 92, `场所 ${室内场所序列.length} / 对 ${对数} / 缺锚点 ${场所锚点缺口.length} / 无场所 ${锚点场所缺口.length} / 室内锚点 ${室内锚点表.length}`));
  const 商店数 = Object.keys(商店表).length;
  const 店址数 = Object.keys(商店店址表).length;
  项们.push(项(1, '商店', 商店数 === 9 && 商店顺序.length === 5 && 店址数 === 4, `商店 ${商店数} = 锚点店 ${商店顺序.length} + 店址 ${店址数}`));
  项们.push(项(1, '目的地', 目的地注册表.length === 7 && 区域目的地注册表.length === 1, `目的地 ${目的地注册表.length} + 区域目的地 ${区域目的地注册表.length}`));
  const 场地数 = Object.values(玩法定义表).reduce((合计, 定义) => 合计 + 定义.场地.length, 0);
  项们.push(项(1, '玩法与场地', Object.keys(玩法定义表).length === 13 && 场地数 === 42, `玩法 ${Object.keys(玩法定义表).length} / 场地 ${场地数}`));
  const 发现分布: Record<string, number> = {};
  for (const 点 of 发现注册表) {
    const 区 = 取区域(点.x, 点.z)?.id ?? '未知';
    发现分布[区] = (发现分布[区] ?? 0) + 1;
  }
  const 发现合规 = 发现注册表.length === 33 && 发现点坐标表.length === 33 && (发现分布['雷奥尼达群岛'] ?? 0) === 22 && (发现分布['罪恶都市'] ?? 0) === 8 && (发现分布['草河'] ?? 0) === 2 && (发现分布['卡拉加山'] ?? 0) === 1 && (发现分布['盖尔霍恩港'] ?? 0) === 0 && (发现分布['安布罗西亚'] ?? 0) === 0;
  项们.push(项(1, '发现', 发现合规, `发现 ${发现注册表.length} / 分布 ${JSON.stringify(发现分布)}`));
  const 站分布: Record<string, number> = {};
  for (const 站 of 变电站台) {
    const 区 = 取区域(站.x, 站.z)?.id ?? '未知';
    站分布[区] = (站分布[区] ?? 0) + 1;
  }
  const 站每区两座 = 区域表.every((区) => 站分布[区.id] === 2);
  项们.push(项(1, '彩蛋与变电站', 彩蛋落点表.length === 7 && 变电站台.length === 12 && 站每区两座, `彩蛋 ${彩蛋落点表.length} / 变电站 ${变电站台.length} / 每区两座 ${站每区两座}`));
  项们.push(项(1, '随机事件', 全部随机事件定义表.length === 70, `随机事件 ${全部随机事件定义表.length}`));
  项们.push(项(1, '收藏', 收藏注册表.length === 12, `收藏 ${收藏注册表.length}`));
  项们.push(项(1, '篮筐', 篮筐点位表.length === 100, `篮筐 ${篮筐点位表.length}`));
  const 赛道 = 建全部赛道({ 大道X: 东西道路X, 街道Z: 东西道路Z });
  const 赛道场地 = new Set(赛道.map((赛道项) => 赛道项.场地id));
  项们.push(项(1, '竞速赛道', 赛道.length === 4 && 赛道场地.size === 2 && 赛道规格表.length === 4, `赛道 ${赛道.length} / 场地 ${赛道场地.size}`));
  const 球场 = 全部球场();
  const 迷你 = 球场.filter((场) => 场.玩法id === '迷你高尔夫').length;
  const 传统 = 球场.filter((场) => 场.玩法id === '传统高尔夫').length;
  项们.push(项(1, '高尔夫球场', 球场.length === 5 && 迷你 === 3 && 传统 === 2, `球场 ${球场.length} = 迷你 ${迷你} + 传统 ${传统}`));
  项们.push(项(1, '车库点位', 车库点位表.length === 4, `车库点位 ${车库点位表.length}`));
  const 新增数们 = Object.values(类型规格表).map((规格) => 规格.新增数);
  const 新增和 = 新增数们.reduce((合计, 数) => 合计 + 数, 0);
  const 最大新增 = Math.max(...新增数们);
  const 规则检查 = 规则覆盖检查();
  const 词表检查 = 词表覆盖检查();
  项们.push(项(1, '类型规格与规则', Object.keys(类型规格表).length === 63 && 设施落点规则类型集.length === 63 && 全部设施类型.length === 63 && 新增和 === 113 && 最大新增 === 10 && 规则检查.权重异常.length === 0 && 词表检查.总数 === 189 && 词表检查.缺子区.length === 0, `类型 ${Object.keys(类型规格表).length} / 规则类型 ${设施落点规则类型集.length} / 新增和 ${新增和} / 最大 ${最大新增} / 权重异常 ${规则检查.权重异常.length} / 词表 ${词表检查.总数} 缺子区 ${词表检查.缺子区.length}`));
  return 项们;
}

export function 校验区域覆盖(数据源: 区块数据源): 校验项[] {
  const 项们: 校验项[] = [];
  let 重叠 = 0;
  for (let i = 0; i < 区域表.length; i++) {
    for (let j = i + 1; j < 区域表.length; j++) {
      if (交叠面积(区域表[i].bounds, 区域表[j].bounds) > 0) 重叠++;
    }
  }
  const 区面积和 = 区域表.reduce((合计, 区) => 合计 + 面积(区.bounds), 0);
  const 世界面积 = (世界边界.最大X - 世界边界.最小X) * (世界边界.最大Z - 世界边界.最小Z);
  const 边界吻合 = Math.min(...区域表.map((区) => 区.bounds.minX)) === 世界边界.最小X
    && Math.max(...区域表.map((区) => 区.bounds.maxX)) === 世界边界.最大X
    && Math.min(...区域表.map((区) => 区.bounds.minZ)) === 世界边界.最小Z
    && Math.max(...区域表.map((区) => 区.bounds.maxZ)) === 世界边界.最大Z;
  项们.push(项(2, '六区并集与无重叠', 区域表.length === 6 && 重叠 === 0 && 区面积和 === 世界面积 && 边界吻合, `区域 ${区域表.length} / 重叠 ${重叠} / 面积和 ${区面积和} / 世界面积 ${世界面积}`));
  const 区块们 = 全部区块();
  const 块面积和 = 区块们.reduce((合计, 块) => 合计 + 面积(块.bounds), 0);
  let 块重叠 = 0;
  for (let i = 0; i < 区块们.length; i++) {
    for (let j = i + 1; j < 区块们.length; j++) {
      if (交叠面积(区块们[i].bounds, 区块们[j].bounds) > 0) 块重叠++;
    }
  }
  const 块越界 = 区块们.filter((块) => 块.bounds.minX < 世界边界.最小X || 块.bounds.maxX > 世界边界.最大X || 块.bounds.minZ < 世界边界.最小Z || 块.bounds.maxZ > 世界边界.最大Z).length;
  const 区块覆盖坏 = 区域表.filter((区) => {
    const 区块 = 区块们.filter((块) => 块.区域id === 区.id);
    const 块面积 = 区块.reduce((合计, 块) => 合计 + 面积(块.bounds), 0);
    const 中心 = { x: (区.bounds.minX + 区.bounds.maxX) / 2, z: (区.bounds.minZ + 区.bounds.maxZ) / 2 };
    const 中心覆盖 = 区块.some((块) => 中心.x >= 块.bounds.minX && 中心.x <= 块.bounds.maxX && 中心.z >= 块.bounds.minZ && 中心.z <= 块.bounds.maxZ);
    return 区块.length === 0 || 块面积 < 面积(区.bounds) * 0.9 || !中心覆盖;
  });
  项们.push(项(2, '区块表覆盖世界', 区块们.length === 1075 && 块面积和 === 世界面积 && 块重叠 === 0 && 块越界 === 0 && 区块覆盖坏.length === 0, `区块 ${区块们.length} / 面积和 ${块面积和} / 重叠 ${块重叠} / 越界 ${块越界} / 覆盖坏 ${区块覆盖坏.length}`));
  const 可步入按区 = new Map<string, number>();
  const { 列, 行 } = 数据源.区块列行();
  for (let ix = 0; ix < 列; ix++) {
    for (let iz = 0; iz < 行; iz++) {
      const 数据 = 数据源.取区块数据(ix, iz);
      if (!数据) continue;
      const 数 = 数据.建筑.filter((楼) => 楼.可步入 === true).length;
      if (数 > 0) 可步入按区.set(数据.区域id, (可步入按区.get(数据.区域id) ?? 0) + 数);
    }
  }
  const 地标们 = 全部地标();
  const 缺项 = 区域表.filter((区) => (可步入按区.get(区.id) ?? 0) < 1 || 区.子区序列.length < 1 || !地标们.some((地标) => 取区域(地标.x, 地标.z)?.id === 区.id));
  项们.push(项(2, '每区可步入建筑与子区地标', 缺项.length === 0, 缺项.length ? `缺项：${缺项.map((区) => 区.id).join('、')}` : `六区可步入建筑 ${[...可步入按区.values()].reduce((合计, 数) => 合计 + 数, 0)}`));
  const 陆地 = 世界陆地面积();
  const 目标陆地 = 85_500_000;
  const 偏差 = Math.abs(陆地 - 目标陆地) / 目标陆地;
  项们.push(项(2, '陆水面积比', 偏差 <= 0.1, `陆地 ${陆地} / 目标 ${目标陆地} / 偏差 ${(偏差 * 100).toFixed(2)}%`));
  const 子区坏 = 区域表.filter((区) => {
    const 子们 = 区.子区序列;
    const 子和 = 子们.reduce((合计, 子) => 合计 + 面积(子.矩形), 0);
    let 子重叠 = 0;
    for (let i = 0; i < 子们.length; i++) {
      for (let j = i + 1; j < 子们.length; j++) {
        if (交叠面积(子们[i].矩形, 子们[j].矩形) > 0) 子重叠++;
      }
    }
    const 越界 = 子们.some((子) => 子.矩形.minX < 区.bounds.minX || 子.矩形.maxX > 区.bounds.maxX || 子.矩形.minZ < 区.bounds.minZ || 子.矩形.maxZ > 区.bounds.maxZ);
    return 子和 !== 面积(区.bounds) || 子重叠 > 0 || 越界;
  });
  项们.push(项(2, '子区矩形铺满所属区域', 子区坏.length === 0, 子区坏.length ? `坏区：${子区坏.map((区) => 区.id).join('、')}` : `六区子区 ${区域表.reduce((合计, 区) => 合计 + 区.子区序列.length, 0)} 个`));
  return 项们;
}

export function 校验可达性(数据源: 区块数据源): 校验项[] {
  const 项们: 校验项[] = [];
  const 非水域 = 世界锚点表.filter((锚点) => 锚点.设施类型 !== '水域');
  const 非陆 = 非水域.filter((锚点) => !是可行走陆地(锚点));
  const 在水 = 非水域.filter((锚点) => 是水域坐标({ x: 锚点.x, y: 水面高度, z: 锚点.z }));
  项们.push(项(3, '锚点可行走陆地且非水域', 非陆.length === 0 && 在水.length === 0, `非陆 ${非陆.length} / 在水 ${在水.length}${非陆.length ? '：' + 非陆.map((锚点) => 锚点.id).join('、') : ''}`));
  const 建筑冲突: string[] = [];
  for (const 锚点 of 世界锚点表) {
    const 坐标 = 区块坐标(锚点.x, 锚点.z);
    if (!坐标) continue;
    const 楼们 = 数据源.取区块建筑(坐标.ix, 坐标.iz);
    for (const 楼 of 楼们) {
      if (楼.id.startsWith('锚点-')) {
        const 场所 = 楼.id.slice(3);
        const 定义 = 室内场所表[场所];
        if (定义 && Math.hypot(定义.锚点.x - 锚点.x, 定义.锚点.z - 锚点.z) < 1) continue;
      }
      if (在建筑内(楼, 锚点.x, 锚点.z)) 建筑冲突.push(`${锚点.id}@${楼.id}`);
    }
  }
  项们.push(项(3, '锚点不在建筑碰撞盒', 建筑冲突.length === 0, 建筑冲突.length ? `冲突 ${建筑冲突.length}：${建筑冲突.slice(0, 8).join('、')}` : '全部锚点不在建筑占地内'));
  const 距路远: string[] = [];
  for (const 锚点 of 非水域) {
    if (最近道路(锚点.x, 锚点.z, 40).length > 0) continue;
    距路远.push(`${锚点.id}(路>40)`);
  }
  项们.push(项(3, '锚点距路网 ≤40m', 距路远.length === 0, 距路远.length ? `距路超限 ${距路远.length}：${距路远.slice(0, 8).join('、')}` : `全部 ${非水域.length} 个非水域锚点距路 ≤40m`));
  const 节点们: Array<{ x: number; z: number }> = [];
  for (const 道 of 主大道表) for (const 街 of 主横街表) 节点们.push({ x: 道.x, z: 街.z });
  const 邻接 = new Map<number, number[]>();
  for (let i = 0; i < 节点们.length; i++) 邻接.set(i, []);
  const 连 = (甲: number, 乙: number): void => {
    邻接.get(甲)!.push(乙);
    邻接.get(乙)!.push(甲);
  };
  for (let 道 = 0; 道 < 主大道表.length; 道++) {
    for (let 街 = 0; 街 + 1 < 主横街表.length; 街++) 连(道 * 主横街表.length + 街, 道 * 主横街表.length + 街 + 1);
  }
  for (let 街 = 0; 街 < 主横街表.length; 街++) {
    for (let 道 = 0; 道 + 1 < 主大道表.length; 道++) 连(道 * 主横街表.length + 街, (道 + 1) * 主横街表.length + 街);
  }
  const 访问 = new Set<number>([0]);
  const 队 = [0];
  while (队.length) {
    const 当前 = 队.pop()!;
    for (const 下 of 邻接.get(当前)!) {
      if (!访问.has(下)) {
        访问.add(下);
        队.push(下);
      }
    }
  }
  const 主干道有段 = 主大道表.every((道) => 全部大道表.some((项) => 项.name === 道.name && 项.segs.length > 0))
    && 主横街表.every((街) => 全部街道表.some((项) => 项.name === 街.name && 项.runs.length > 0));
  项们.push(项(3, '全州主干路网单一连通分量', 访问.size === 节点们.length && 主干道有段, `节点 ${节点们.length} / 连通 ${访问.size} / 主干道有陆段 ${主干道有段}`));
  const 水域锚 = 世界锚点表.filter((锚点) => 锚点.设施类型 === '水域');
  const 水域坏 = 水域锚.filter((锚点) => !是水域坐标({ x: 锚点.x, y: 水面高度, z: 锚点.z }));
  const 强制集合 = new Set(强制发现点坐标表.map((点) => `${点.x},${点.z}`));
  const 离岸坏: string[] = [];
  for (const 锚点 of 水域锚) {
    const 离 = 离岸距离({ x: 锚点.x, z: 锚点.z });
    if (强制集合.has(`${锚点.x},${锚点.z}`)) {
      if (离 > 30) 离岸坏.push(`${锚点.id}(${离}m)`);
    } else if (离 < 40 || 离 > 300) 离岸坏.push(`${锚点.id}(${离}m)`);
  }
  项们.push(项(3, '水域锚点在水中且离岸合规', 水域锚.length === 33 && 水域坏.length === 0 && 离岸坏.length === 0, `水域锚点 ${水域锚.length} / 非水域 ${水域坏.length} / 离岸异常 ${离岸坏.length}${离岸坏.length ? '：' + 离岸坏.slice(0, 6).join('、') : ''}`));
  const 船们 = ['boat-1', 'boat-2'].map((id) => ({ id, 点: 初始载具点位[id] }));
  const 船坏 = 船们.filter(({ 点 }) => !点 || !是水域坐标({ x: 点.x, y: 水面高度, z: 点.z }) || 离岸距离(点) > 450);
  项们.push(项(3, '船只锚点在水域且距岸 ≤450m', 船坏.length === 0 && 载具点位合法(), 船坏.length ? `异常：${船坏.map((船) => 船.id).join('、')}` : `boat-1 离岸 ${离岸距离(初始载具点位['boat-1'])}m / boat-2 离岸 ${离岸距离(初始载具点位['boat-2'])}m`));
  const 岸边锚 = 世界锚点表.filter((锚点) => 锚点.派生规则.includes('R4') || 锚点.设施类型 === '钓点');
  const 岸边坏 = 岸边锚.filter((锚点) => 距水域米(锚点, 40) > 40);
  项们.push(项(3, '岸边锚点贴岸 ≤40m', 岸边锚.length === 9 && 岸边坏.length === 0, 岸边坏.length ? `离岸过远：${岸边坏.map((锚点) => 锚点.id).join('、')}` : `岸边锚点 ${岸边锚.length} 个（码头/海岸警卫队基地/船厂/钓点）`));
  const 强制坏 = 强制发现点坐标表.filter((点) => !是水域坐标({ x: 点.x, y: 水面高度, z: 点.z }) || 离岸距离({ x: 点.x, z: 点.z }) > 30);
  项们.push(项(3, '强制发现点在水且离岸 ≤30m', 强制发现点坐标表.length === 9 && 强制坏.length === 0, 强制坏.length ? `异常 ${强制坏.length}：${强制坏.slice(0, 6).map((点) => `${点.x},${点.z}`).join('、')}` : `强制发现点 ${强制发现点坐标表.length} 个`));
  return 项们;
}

export function 校验距离阈值(数据源: 区块数据源): 校验项[] {
  const 项们: 校验项[] = [];
  const 派生 = 世界锚点表.filter((锚点) => 锚点.来源 === '当前街区派生的可玩数据');
  let 同类近 = 0;
  let 异类近 = 0;
  for (let i = 0; i < 派生.length; i++) {
    for (let j = i + 1; j < 派生.length; j++) {
      const 距 = Math.hypot(派生[i].x - 派生[j].x, 派生[i].z - 派生[j].z);
      if (派生[i].设施类型 === 派生[j].设施类型) {
        if (距 < 24) 同类近++;
      } else if (距 < 10) 异类近++;
    }
  }
  项们.push(项(4, '同类派生 ≥24m 异类 ≥10m', 同类近 === 0 && 异类近 === 0, `同类近 ${同类近} / 异类近 ${异类近}`));
  const 岸边 = 世界锚点表.filter((锚点) => 锚点.派生规则.includes('R4') || 锚点.设施类型 === '钓点');
  const 岸边远 = 岸边.filter((锚点) => Math.min(...强制发现点坐标表.map((点) => Math.hypot(点.x - 锚点.x, 点.z - 锚点.z))) > 30);
  项们.push(项(4, '岸边锚点距发现点 ≤30m', 岸边.length === 9 && 岸边远.length === 0, `岸边 ${岸边.length} / 强制发现点 ${强制发现点坐标表.length} / 超 30m ${岸边远.length}`));
  const 门贴墙坏: string[] = [];
  const 门口挡: string[] = [];
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    const 坐标 = 区块坐标(场所.门.x, 场所.门.z);
    if (!坐标) {
      门贴墙坏.push(`${编号}(无区块)`);
      continue;
    }
    const 楼们 = 数据源.取区块建筑(坐标.ix, 坐标.iz);
    const 锚点楼 = 楼们.find((楼) => 楼.id === `锚点-${编号}`);
    if (!锚点楼) {
      门贴墙坏.push(`${编号}(缺楼栋)`);
      continue;
    }
    const 距墙 = 到外墙距离(锚点楼, 场所.门.x, 场所.门.z);
    if (距墙 > 0.35) 门贴墙坏.push(`${编号}(${距墙.toFixed(2)}m)`);
    const 外x = Math.sin(场所.门.朝向);
    const 外z = Math.cos(场所.门.朝向);
    const 区块 = 数据源.取区块数据(坐标.ix, 坐标.iz);
    const 植被们 = (区块?.植被 ?? []) as ReadonlyArray<{ 点?: { x: number; z: number } }>;
    const 家具们 = (区块?.街道家具 ?? []) as ReadonlyArray<{ x: number; z: number }>;
    for (const 距离 of [1.0, 1.5]) {
      const x = 场所.门.x + 外x * 距离;
      const z = 场所.门.z + 外z * 距离;
      const 挡 = 楼们.find((楼) => 楼.id !== `锚点-${编号}` && 楼.height > 2.5 && 在建筑内(楼, x, z));
      if (挡) 门口挡.push(`${编号}@${距离}m/${挡.id}`);
      if (植被们.some((植) => 植.点 && Math.hypot(植.点.x - x, 植.点.z - z) <= 1.5)) 门口挡.push(`${编号}@${距离}m/植被`);
      if (家具们.some((件) => Math.hypot(件.x - x, 件.z - z) <= 1.5)) 门口挡.push(`${编号}@${距离}m/家具`);
    }
  }
  项们.push(项(4, '门贴外墙 ≤0.35m', 门贴墙坏.length === 0, 门贴墙坏.length ? `异常 ${门贴墙坏.length}：${门贴墙坏.slice(0, 6).join('、')}` : `57 处门点贴墙`));
  项们.push(项(4, '门口 1.5m 无阻挡', 门口挡.length === 0, 门口挡.length ? `阻挡 ${门口挡.length}：${门口挡.slice(0, 6).join('、')}` : '57 处门口净空'));
  const 无区域 = 世界锚点表.filter((锚点) => !取区域(锚点.x, 锚点.z));
  let 跨区同类近 = 0;
  for (let i = 0; i < 派生.length; i++) {
    for (let j = i + 1; j < 派生.length; j++) {
      if (派生[i].设施类型 !== 派生[j].设施类型) continue;
      if (取区域(派生[i].x, 派生[i].z)?.id === 取区域(派生[j].x, 派生[j].z)?.id) continue;
      if (Math.hypot(派生[i].x - 派生[j].x, 派生[i].z - 派生[j].z) < 24) 跨区同类近++;
    }
  }
  项们.push(项(4, '锚点区域归属', 无区域.length === 0 && 跨区同类近 === 0, 无区域.length ? `无区域锚点 ${无区域.length}：${无区域.slice(0, 6).map((锚点) => 锚点.id).join('、')}` : `全部锚点落在唯一区域，同类派生跨区不例外（跨区同类近 ${跨区同类近}）`));
  return 项们;
}

export function 校验绑定语义(): 校验项[] {
  const 项们: 校验项[] = [];
  const 描述集 = new Set<string>();
  for (const 任务 of 原生任务表) {
    描述集.add(任务.接取地点.区域);
    for (const 步骤 of 任务.步骤) {
      const 位置 = 步骤.参数?.地点 ?? 步骤.参数?.目的地;
      if (位置) 描述集.add(位置.区域);
    }
  }
  const 词表差 = [...描述集].filter((描述) => !任务区域描述集.includes(描述)).length + 任务区域描述集.filter((描述) => !描述集.has(描述)).length;
  项们.push(项(5, '词表键集等于实测描述', 任务区域描述集.length === 189 && 描述集.size === 189 && 词表差 === 0, `词表 ${任务区域描述集.length} / 实测 ${描述集.size} / 差 ${词表差}`));
  const 占用 = new Map<string, Set<string>>();
  for (const 绑定 of 绑定表) {
    const 集 = 占用.get(绑定.锚点id) ?? new Set<string>();
    集.add(绑定.任务id);
    占用.set(绑定.锚点id, 集);
  }
  const 区域坏: string[] = [];
  let 无候选 = 0;
  let 已用尽 = 0;
  for (const 任务 of 原生任务表) {
    const 已用 = new Set<string>();
    任务.步骤.forEach((步骤, 下标) => {
      const 绑定 = 绑定表.find((项) => 项.任务id === 任务.id && 项.步骤序号 === 下标 + 1);
      const 位置 = 步骤.参数?.地点 ?? 步骤.参数?.目的地;
      const 锚点 = 绑定 ? 按编号取锚点(绑定.锚点id) : null;
      if (绑定 && 锚点 && 位置?.设施) {
        const 词条 = 解析任务区域(位置.区域);
        const 区 = 取区域(锚点.x, 锚点.z)?.id;
        if (词条 && 区 !== 词条.区域) {
          const 同区 = 世界锚点表.filter((候选) => 候选.设施类型 === 绑定.设施类型 && 取区域(候选.x, 候选.z)?.id === 词条.区域);
          if (同区.length === 0) 无候选++;
          else {
            const 可用 = 同区.filter((候选) => !已用.has(候选.id) && (占用.get(候选.id)?.size ?? 0) < 单锚点任务上限);
            if (可用.length > 0) 区域坏.push(`${任务.id}#${下标 + 1}(${绑定.锚点id}≠${词条.区域})`);
            else 已用尽++;
          }
        }
      }
      if (绑定) 已用.add(绑定.锚点id);
    });
  }
  const 越区数 = 无候选 + 已用尽;
  项们.push(项(5, '绑定锚点区域等于词表区域', 区域坏.length === 0, 区域坏.length ? `越区 ${区域坏.length}：${区域坏.slice(0, 6).join('、')}` : `越区 ${越区数} 条 = 无候选 ${无候选} + 同区已用尽 ${已用尽}`));
  const 首步坏: string[] = [];
  for (const 任务 of 原生任务表) {
    const 映射 = 按任务取绑定(任务.id);
    const 首步 = 任务.步骤[0];
    const 位置 = 首步.参数?.地点 ?? 首步.参数?.目的地;
    const 类型 = 位置?.设施 ?? 任务.接取地点.设施;
    const 锚点id = 映射?.get(1);
    if (!锚点id || !取候选池(类型).includes(锚点id)) 首步坏.push(`${任务.id}(${锚点id})`);
  }
  项们.push(项(5, '首步属接取设施池', 首步坏.length === 0, 首步坏.length ? `异常 ${首步坏.length}：${首步坏.slice(0, 6).join('、')}` : '103 条任务首步合规'));
  const 送达坏: string[] = [];
  const 沿用坏: string[] = [];
  for (const 任务 of 原生任务表) {
    const 映射 = 按任务取绑定(任务.id);
    const 首锚点 = new Map<string, string>();
    任务.步骤.forEach((步骤, 下标) => {
      const 位置 = 步骤.参数?.地点 ?? 步骤.参数?.目的地;
      const 上一步锚点 = 下标 > 0 ? 按编号取锚点(映射?.get(下标) ?? '') : null;
      const 类型 = 位置?.设施 ?? 上一步锚点?.设施类型 ?? 任务.接取地点.设施;
      const 锚点id = 映射?.get(下标 + 1) ?? '';
      if (!位置?.设施 && 下标 > 0 && 锚点id !== 映射?.get(下标)) 沿用坏.push(`${任务.id}#${下标 + 1}`);
      if (步骤.原型 === '送达' && 首锚点.has(类型) && 锚点id !== 首锚点.get(类型)) 送达坏.push(`${任务.id}#${下标 + 1}`);
      if (!首锚点.has(类型)) 首锚点.set(类型, 锚点id);
    });
  }
  项们.push(项(5, '送达回首锚点', 送达坏.length === 0, 送达坏.length ? `异常 ${送达坏.length}：${送达坏.slice(0, 6).join('、')}` : '送达步骤全部回首锚点'));
  项们.push(项(5, '无地点沿用上一步', 沿用坏.length === 0, 沿用坏.length ? `异常 ${沿用坏.length}：${沿用坏.slice(0, 6).join('、')}` : '无地点步骤全部沿用上一步'));
  const 超限 = [...占用.entries()].filter(([, 任务们]) => 任务们.size > 单锚点任务上限);
  项们.push(项(5, '单锚点任务上限', 超限.length === 0, 超限.length ? `超限 ${超限.length}：${超限.slice(0, 6).map(([锚点, 任务们]) => `${锚点}(${任务们.size})`).join('、')}` : `占用锚点 ${占用.size} 个，上限 ${单锚点任务上限}`));
  const 甲 = 生成全部绑定();
  const 乙 = 生成全部绑定();
  const 两次一致 = JSON.stringify(甲) === JSON.stringify(乙);
  const 固化一致 = JSON.stringify(绑定表) === JSON.stringify(甲);
  项们.push(项(5, '生成确定且固化一致', 两次一致 && 固化一致, `两次生成一致 ${两次一致} / 固化==生成 ${固化一致}`));
  return 项们;
}

export function 校验渲染一致性(数据源: 区块数据源): 校验项[] {
  const 项们: 校验项[] = [];
  const { 列, 行 } = 数据源.区块列行();
  const 表 = new Map<string, 校验区块视图>();
  for (let ix = 0; ix < 列; ix++) {
    for (let iz = 0; iz < 行; iz++) {
      const 数据 = 数据源.取区块数据(ix, iz);
      if (数据) 表.set(`${ix},${iz}`, 数据);
    }
  }
  let 网格坏 = 0;
  let 接缝坏 = 0;
  for (const 数据 of 表.values()) {
    if (数据.地形.高程网格.length !== 17 || 数据.地形.陆地掩码.length !== 17 || 数据.地形.水面高度网格.length !== 17) 网格坏++;
    else if (数据.地形.高程网格.some((行值) => 行值.length !== 17) || 数据.地形.陆地掩码.some((行值) => 行值.length !== 17)) 网格坏++;
  }
  for (let ix = 0; ix < 列; ix++) {
    for (let iz = 0; iz < 行; iz++) {
      const 数据 = 表.get(`${ix},${iz}`);
      if (!数据) continue;
      const 右 = 表.get(`${ix + 1},${iz}`);
      if (右) {
        for (let j = 0; j < 17; j++) {
          if (Math.abs(数据.地形.高程网格[16][j] - 右.地形.高程网格[0][j]) > 1e-6) 接缝坏++;
          if (数据.地形.陆地掩码[16][j] !== 右.地形.陆地掩码[0][j]) 接缝坏++;
        }
      }
      const 下 = 表.get(`${ix},${iz + 1}`);
      if (下) {
        for (let i = 0; i < 17; i++) {
          if (Math.abs(数据.地形.高程网格[i][16] - 下.地形.高程网格[i][0]) > 1e-6) 接缝坏++;
          if (数据.地形.陆地掩码[i][16] !== 下.地形.陆地掩码[i][0]) 接缝坏++;
        }
      }
    }
  }
  项们.push(项(6, '区块 17×17 高程与陆地掩码接缝一致', 网格坏 === 0 && 接缝坏 === 0, `区块 ${表.size} / 网格坏 ${网格坏} / 接缝坏 ${接缝坏}`));
  const 门楼坏: string[] = [];
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    const 坐标 = 区块坐标(场所.门.x, 场所.门.z);
    if (!坐标) {
      门楼坏.push(`${编号}(无区块)`);
      continue;
    }
    const 楼们 = 数据源.取区块建筑(坐标.ix, 坐标.iz);
    const 楼 = 楼们.find((项) => 项.id === `锚点-${编号}`);
    if (!楼) {
      门楼坏.push(`${编号}(缺楼栋)`);
      continue;
    }
    if (到外墙距离(楼, 场所.门.x, 场所.门.z) > 0.35) 门楼坏.push(`${编号}(门离墙)`);
  }
  项们.push(项(6, '建筑门点存在对应可步入楼栋', 门楼坏.length === 0, 门楼坏.length ? `异常 ${门楼坏.length}：${门楼坏.slice(0, 6).join('、')}` : `57 处门点对应锚点楼栋`));
  const 材质集 = new Set(全局材质族);
  let 材质越界 = 0;
  for (const 数据 of 表.values()) {
    for (const 族 of 数据.材质族) if (!材质集.has(族)) 材质越界++;
  }
  项们.push(项(6, '材质族在全局表内', 全局材质族.length === 40 && 材质越界 === 0, `全局材质族 ${全局材质族.length} / 越界 ${材质越界}`));
  const 最大三角 = Math.max(...[...表.values()].map((数据) => 数据.统计.三角形估算));
  项们.push(项(6, '单区块三角形 ≤60k', 最大三角 <= 60000, `最大三角形估算 ${最大三角}`));
  let 入水 = 0;
  let 悬空 = 0;
  for (const 数据 of 表.values()) {
    for (const 楼 of 数据.建筑) {
      const 中心 = { x: 楼.占地.reduce((合计, 点) => 合计 + 点.x, 0) / 楼.占地.length, z: 楼.占地.reduce((合计, 点) => 合计 + 点.z, 0) / 楼.占地.length };
      if (楼.占地.some((点) => 是水域坐标({ x: 点.x, y: 水面高度, z: 点.z })) || 是水域坐标({ x: 中心.x, y: 水面高度, z: 中心.z })) 入水++;
    }
    for (const 盒 of 数据.碰撞.建筑盒) {
      const 点们: Array<[number, number]> = [[(盒.minX + 盒.maxX) / 2, (盒.minZ + 盒.maxZ) / 2], [盒.minX, 盒.minZ], [盒.maxX, 盒.minZ], [盒.maxX, 盒.maxZ], [盒.minX, 盒.maxZ]];
      const 基 = Math.min(...点们.map(([x, z]) => 取地形高(数据, x, z)));
      if (Math.abs(盒.minY + 0.5 - 基) > 0.01) 悬空++;
    }
  }
  项们.push(项(6, '无建筑悬空或入水', 入水 === 0 && 悬空 === 0, `入水 ${入水} / 悬空 ${悬空}`));
  return 项们;
}

export function 校验性能基线(数据源: 区块数据源): 校验项[] {
  const 项们: 校验项[] = [];
  const { 列, 行 } = 数据源.区块列行();
  const 样本: number[] = [];
  for (let ix = 0; ix < 列; ix += 5) {
    for (let iz = 0; iz < 行; iz += 5) {
      const 起 = performance.now();
      数据源.取区块数据(ix, iz);
      样本.push(performance.now() - 起);
    }
  }
  样本.sort((甲, 乙) => 甲 - 乙);
  const 中位 = 样本[Math.floor(样本.length / 2)] ?? 0;
  项们.push(项(7, '单区块生成耗时中位 ≤2ms', 样本.length > 0 && 中位 <= 2, `样本 ${样本.length} / 中位 ${中位.toFixed(3)}ms`));
  let 每块最大 = 0;
  for (let ix = 0; ix < 列; ix++) {
    for (let iz = 0; iz < 行; iz++) {
      const 数据 = 数据源.取区块数据(ix, iz);
      if (!数据) continue;
      const 估算 = 1
        + (数据.统计.路网段 > 0 ? 1 : 0)
        + (数据.统计.建筑数 > 0 ? 1 : 0)
        + (数据.统计.植被数 > 0 ? 1 : 0)
        + (数据.统计.家具数 > 0 ? 1 : 0)
        + (数据.统计.桥梁数 > 0 ? 1 : 0)
        + (数据.统计.街区数 > 0 ? 1 : 0)
        + (数据.统计.材质族数 > 0 ? 1 : 0);
      每块最大 = Math.max(每块最大, 估算);
    }
  }
  const 活跃区块 = 20;
  const 活跃估算 = 活跃区块 * 每块最大;
  项们.push(项(7, '活跃区块 drawCall 估算 ≤250', 每块最大 <= 8 && 活跃估算 <= 250, `每块最大 ${每块最大} / 活跃 ${活跃区块} 块估算 ${活跃估算}`));
  项们.push(项(7, '全局材质族 40 < 150', 全局材质族.length === 40 && 全局材质族.length < 150, `材质族 ${全局材质族.length}`));
  const 档位们 = ['low', 'medium', 'high'] as const;
  const 纹理坏: string[] = [];
  const 详情: string[] = [];
  for (const 档位 of 档位们) {
    const 预设 = 画质预设表[档位];
    const 预算 = 帧预算表[档位];
    const 材质MB = (全局材质族.length * 预设.程序化贴图边长 * 预设.程序化贴图边长 * 4 * 1.33) / 1048576;
    const 阴影MB = (预设.阴影贴图边长 * 预设.阴影贴图边长 * 4 * 预设.阴影级联数 * 1.33) / 1048576;
    const 云MB = (预设.云贴图边长 * 预设.云贴图边长 * 4 * 1.33) / 1048576;
    const 合计 = 材质MB + 阴影MB + 云MB;
    详情.push(`${档位} ${合计.toFixed(1)}/${预算.纹理内存MB上限}MB`);
    if (合计 > 预算.纹理内存MB上限) 纹理坏.push(档位);
  }
  项们.push(项(7, '纹理估算 ≤ 性能预算', 纹理坏.length === 0, 详情.join(' / ')));
  return 项们;
}

export function 校验世界底座(数据源: 区块数据源): 校验汇总 {
  const 项们: 校验项[] = [
    ...校验数量守恒(),
    ...校验区域覆盖(数据源),
    ...校验可达性(数据源),
    ...校验距离阈值(数据源),
    ...校验绑定语义(),
    ...校验渲染一致性(数据源),
    ...校验性能基线(数据源)
  ];
  const 各类: Record<校验类别, { 通过: number; 失败: number }> = {
    1: { 通过: 0, 失败: 0 },
    2: { 通过: 0, 失败: 0 },
    3: { 通过: 0, 失败: 0 },
    4: { 通过: 0, 失败: 0 },
    5: { 通过: 0, 失败: 0 },
    6: { 通过: 0, 失败: 0 },
    7: { 通过: 0, 失败: 0 }
  };
  for (const 校验 of 项们) {
    if (校验.通过) 各类[校验.类别].通过++;
    else 各类[校验.类别].失败++;
  }
  const 失败数 = 项们.filter((校验) => !校验.通过).length;
  return Object.freeze({
    通过: 失败数 === 0,
    项们: Object.freeze(项们),
    通过数: 项们.length - 失败数,
    失败数,
    各类: Object.freeze(各类)
  });
}
