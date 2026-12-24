export type 区域id = '罪恶都市' | '雷奥尼达群岛' | '草河' | '盖尔霍恩港' | '安布罗西亚' | '卡拉加山';
export type 地形类型 = '滨海城区' | '岛链' | '湿地' | '工业镇' | '丘陵';
export type 生成器id = '滨海都市' | '岛链' | '湿地' | '工业港' | '甘蔗农业' | '丘陵公园' | '滨海运河' | '网格';
export type 开发状态 = '切片' | '占位' | '正式';

export type 区域边界 = { minX: number; maxX: number; minZ: number; maxZ: number };

export type 天际线分布 = {
  最低高度米: number;
  平均高度米: number;
  最高高度米: number;
  高层占比: number;
  立面风格: '装饰艺术' | '砖石网格' | '甘蔗厂房' | '渔港板房' | '木屋';
};

export type 生态参数 = {
  植被: readonly string[];
  路面: '沥青' | '混凝土' | '砂石' | '土路';
  天际线: 天际线分布;
  沙滩宽米: number;
};

export type 子区定义 = {
  id: string;
  名称: string;
  矩形: 区域边界;
  标签: readonly string[];
  路网密度倍率: number;
  建筑密度倍率: number;
};

export type 区域定义 = {
  id: 区域id;
  名称: string;
  中文名: string;
  地名键: string;
  bounds: 区域边界;
  地形: 地形类型;
  生成器: 生成器id;
  状态: 开发状态;
  滨海: boolean;
  生态参数: 生态参数;
  子区序列: readonly 子区定义[];
  海拔范围米: readonly [number, number];
  密度倍率: number;
};

const 子区 = (id: string, 名称: string, minX: number, maxX: number, minZ: number, maxZ: number, 标签: readonly string[], 路网密度倍率: number, 建筑密度倍率: number): 子区定义 => Object.freeze({
  id,
  名称,
  矩形: Object.freeze({ minX, maxX, minZ, maxZ }),
  标签: Object.freeze([...标签]),
  路网密度倍率,
  建筑密度倍率
});

export const 区域表: readonly 区域定义[] = Object.freeze([
  {
    id: '罪恶都市',
    名称: 'Vice City',
    中文名: '罪恶都市',
    地名键: '区域.罪恶都市',
    bounds: { minX: 1000, maxX: 5000, minZ: -1500, maxZ: 8500 },
    地形: '滨海城区',
    生成器: '滨海都市',
    状态: '正式',
    滨海: true,
    生态参数: {
      植被: Object.freeze(['椰枣棕榈', '王棕', '榕树', '花坛']),
      路面: '沥青',
      天际线: { 最低高度米: 12, 平均高度米: 34, 最高高度米: 160, 高层占比: 0.22, 立面风格: '装饰艺术' },
      沙滩宽米: 26
    },
    子区序列: Object.freeze([
      子区('机场北郊', '机场北郊', 1000, 5000, -1500, 400, ['机场', '物流', '工业'], 0.8, 0.5),
      子区('Vice Port 港区', 'Vice Port 港区', 1000, 2600, 400, 1600, ['工业港', '码头'], 0.9, 0.6),
      子区('La Perle 与 Salton', 'La Perle 与 Salton', 2600, 3600, 400, 1600, ['工业', '郊区', '海滨'], 0.8, 0.6),
      子区('Peacock Bay 与 Bayside', 'Peacock Bay 与 Bayside', 3600, 5000, 400, 2800, ['海湾', '都市核心'], 1.0, 1.0),
      子区('Little Haiti', 'Little Haiti', 1000, 2400, 1600, 2800, ['混合住宅'], 0.9, 0.8),
      子区('Stockyard', 'Stockyard', 2400, 3600, 1600, 2800, ['潮流艺术区', '策划'], 0.9, 0.8),
      子区('Crosstown', 'Crosstown', 1000, 2200, 2800, 4400, ['工业', '混合'], 0.8, 0.6),
      子区('Downtown', 'Downtown', 2200, 3800, 2800, 4400, ['都市核心'], 1.2, 1.3),
      子区('Tequesta', 'Tequesta', 3800, 5000, 2800, 4400, ['富裕滨水'], 0.8, 0.7),
      子区('Little Cuba', 'Little Cuba', 1000, 2200, 4400, 6200, ['住宅', '商业'], 0.9, 0.8),
      子区('Rockridge', 'Rockridge', 2200, 3600, 4400, 6200, ['住宅', '商业'], 0.9, 0.8),
      子区('运河区与离岸岛链', '运河区与离岸岛链', 3600, 5000, 4400, 6200, ['运河', '离岸'], 0.7, 0.6),
      子区('Vice Beach 海滨', 'Vice Beach 海滨', 1000, 3200, 6200, 8500, ['海滨', '住宅'], 0.9, 0.8),
      子区('Ocean Beach', 'Ocean Beach', 3200, 5000, 6200, 8500, ['海滨'], 1.0, 0.9)
    ]),
    海拔范围米: Object.freeze([0, 6] as [number, number]),
    密度倍率: 1.0
  },
  {
    id: '雷奥尼达群岛',
    名称: 'Leonida Keys',
    中文名: '雷奥尼达群岛',
    地名键: '区域.雷奥尼达群岛',
    bounds: { minX: -5000, maxX: 1000, minZ: 2500, maxZ: 8500 },
    地形: '岛链',
    生成器: '岛链',
    状态: '正式',
    滨海: true,
    生态参数: {
      植被: Object.freeze(['椰枣棕榈', '王棕', '灌木丛']),
      路面: '砂石',
      天际线: { 最低高度米: 5, 平均高度米: 10, 最高高度米: 24, 高层占比: 0.04, 立面风格: '渔港板房' },
      沙滩宽米: 18
    },
    子区序列: Object.freeze([
      子区('群岛北链', '群岛北链', -5000, 1000, 2500, 4200, ['岛链', '公路'], 0.5, 0.4),
      子区('群岛中链', '群岛中链', -5000, 1000, 4200, 5600, ['岛链', '老城', '码头'], 0.6, 0.5),
      子区('Key Lento 老城', 'Key Lento 老城', -3600, -1200, 5600, 7200, ['老城', '码头'], 0.8, 0.7),
      子区('Key Lento 南部', 'Key Lento 南部', -3600, -1200, 7200, 8500, ['老城', '车行'], 0.6, 0.5),
      子区('群岛东礁盘', '群岛东礁盘', -1200, 1000, 5600, 7200, ['礁盘', '近海'], 0.3, 0.2),
      子区('群岛西礁盘', '群岛西礁盘', -5000, -3600, 5600, 7200, ['礁盘', '岛链'], 0.4, 0.3),
      子区('群岛远海礁盘', '群岛远海礁盘', -1200, 1000, 7200, 8500, ['礁盘'], 0.3, 0.2),
      子区('Goose Key / Mile Zero', 'Goose Key / Mile Zero', -5000, -3600, 7200, 8500, ['军事', '岛链'], 0.5, 0.4)
    ]),
    海拔范围米: Object.freeze([0, 4] as [number, number]),
    密度倍率: 0.35
  },
  {
    id: '草河',
    名称: 'Grassrivers',
    中文名: '草河',
    地名键: '区域.草河',
    bounds: { minX: -5000, maxX: 1000, minZ: -1500, maxZ: 2500 },
    地形: '湿地',
    生成器: '湿地',
    状态: '正式',
    滨海: false,
    生态参数: {
      植被: Object.freeze(['垂柳', '榕树', '灌木丛', '藤蔓']),
      路面: '砂石',
      天际线: { 最低高度米: 4, 平均高度米: 8, 最高高度米: 18, 高层占比: 0.02, 立面风格: '木屋' },
      沙滩宽米: 0
    },
    子区序列: Object.freeze([
      子区('大草泽湿地', '大草泽湿地', -5000, -1800, -1500, 2500, ['湿地', '营地'], 0.4, 0.3),
      子区('Cottonmouth Lake', 'Cottonmouth Lake', -1800, 200, -1500, 300, ['湖', '营地'], 0.5, 0.4),
      子区('草河小镇', '草河小镇', -1800, 200, 300, 1700, ['小镇'], 0.7, 0.6),
      子区('哈姆雷特', '哈姆雷特', -1800, 200, 1700, 2500, ['小镇', '交界'], 0.8, 0.7),
      子区('草河东缘与 T.H. 发电站', '草河东缘与 T.H. 发电站', 200, 1000, -1500, 2500, ['工业', '湿地'], 0.5, 0.4)
    ]),
    海拔范围米: Object.freeze([-0.5, 2] as [number, number]),
    密度倍率: 0.15
  },
  {
    id: '盖尔霍恩港',
    名称: 'Port Gellhorn',
    中文名: '盖尔霍恩港',
    地名键: '区域.盖尔霍恩港',
    bounds: { minX: -5000, maxX: -1000, minZ: -4500, maxZ: -1500 },
    地形: '工业镇',
    生成器: '工业港',
    状态: '正式',
    滨海: true,
    生态参数: {
      植被: Object.freeze(['榕树', '灌木丛', '松']),
      路面: '混凝土',
      天际线: { 最低高度米: 6, 平均高度米: 14, 最高高度米: 45, 高层占比: 0.05, 立面风格: '砖石网格' },
      沙滩宽米: 0
    },
    子区序列: Object.freeze([
      子区('盖尔霍恩港区', '盖尔霍恩港区', -5000, -3600, -4500, -3000, ['港口', '工业港'], 0.7, 0.6),
      子区('盖尔霍恩工业园', '盖尔霍恩工业园', -3600, -1000, -4500, -3000, ['工业', '赛道'], 0.7, 0.6),
      子区('盖尔霍恩郊外', '盖尔霍恩郊外', -5000, -3600, -3000, -1500, ['郊外'], 0.5, 0.4),
      子区('盖尔霍恩小镇', '盖尔霍恩小镇', -3600, -1000, -3000, -1500, ['小镇', '商业'], 0.9, 0.8)
    ]),
    海拔范围米: Object.freeze([0, 8] as [number, number]),
    密度倍率: 0.5
  },
  {
    id: '安布罗西亚',
    名称: 'Ambrosia',
    中文名: '安布罗西亚',
    地名键: '区域.安布罗西亚',
    bounds: { minX: -1000, maxX: 5000, minZ: -4500, maxZ: -1500 },
    地形: '工业镇',
    生成器: '甘蔗农业',
    状态: '正式',
    滨海: false,
    生态参数: {
      植被: Object.freeze(['松', '榕树', '灌木丛']),
      路面: '混凝土',
      天际线: { 最低高度米: 8, 平均高度米: 16, 最高高度米: 35, 高层占比: 0.06, 立面风格: '甘蔗厂房' },
      沙滩宽米: 0
    },
    子区序列: Object.freeze([
      子区('安布罗西亚小镇', '安布罗西亚小镇', -1000, 1800, -4500, -3000, ['小镇', '住宅'], 0.7, 0.6),
      子区('Lake Leonida 北岸', 'Lake Leonida 北岸', 1800, 5000, -4500, -3000, ['湖岸'], 0.6, 0.5),
      子区('甘蔗田', '甘蔗田', -1000, 3200, -3000, -1500, ['农田'], 0.5, 0.4),
      子区('安布罗西亚糖厂', '安布罗西亚糖厂', 3200, 5000, -3000, -1500, ['加工厂'], 0.7, 0.6)
    ]),
    海拔范围米: Object.freeze([0, 15] as [number, number]),
    密度倍率: 0.3
  },
  {
    id: '卡拉加山',
    名称: 'Mount Kalaga',
    中文名: '卡拉加山',
    地名键: '区域.卡拉加山',
    bounds: { minX: -5000, maxX: 5000, minZ: -8500, maxZ: -4500 },
    地形: '丘陵',
    生成器: '丘陵公园',
    状态: '正式',
    滨海: false,
    生态参数: {
      植被: Object.freeze(['松', '垂柳', '木棉']),
      路面: '土路',
      天际线: { 最低高度米: 4, 平均高度米: 8, 最高高度米: 30, 高层占比: 0.01, 立面风格: '木屋' },
      沙滩宽米: 0
    },
    子区序列: Object.freeze([
      子区('卡拉加山国家公园', '卡拉加山国家公园', -5000, -2500, -8500, -6000, ['国家公园'], 0.3, 0.2),
      子区('山湖与溪流', '山湖与溪流', -2500, 1500, -8500, -6000, ['山湖'], 0.3, 0.2),
      子区('林道与峡谷', '林道与峡谷', 1500, 5000, -8500, -6000, ['峡谷', '林道'], 0.3, 0.2),
      子区('北部小镇带', '北部小镇带', -5000, 1500, -6000, -4500, ['小镇', '林道'], 0.5, 0.4),
      子区('山口与越野区', '山口与越野区', 1500, 5000, -6000, -4500, ['越野', '林道'], 0.4, 0.3)
    ]),
    海拔范围米: Object.freeze([0, 420] as [number, number]),
    密度倍率: 0.1
  }
]);

export const 区域索引: ReadonlyMap<区域id, 区域定义> = new Map(区域表.map(区域 => [区域.id, 区域]));

export const 世界边界 = Object.freeze({
  最小X: Math.min(...区域表.map(区域 => 区域.bounds.minX)),
  最大X: Math.max(...区域表.map(区域 => 区域.bounds.maxX)),
  最小Z: Math.min(...区域表.map(区域 => 区域.bounds.minZ)),
  最大Z: Math.max(...区域表.map(区域 => 区域.bounds.maxZ))
});

export function 点在边界内(bounds: 区域边界, x: number, z: number): boolean {
  return x >= bounds.minX && x <= bounds.maxX && z >= bounds.minZ && z <= bounds.maxZ;
}

export function 取区域(x: number, z: number): 区域定义 | null {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  for (const 区域 of 区域表) if (点在边界内(区域.bounds, x, z)) return 区域;
  return null;
}

export function 取区域参数(id: unknown): 生态参数 {
  const 区域 = typeof id === 'string' ? 区域索引.get(id as 区域id) : undefined;
  return 区域?.生态参数 ?? 区域索引.get('罪恶都市')!.生态参数;
}

export function 取区域生成器(x: number, z: number): 生成器id {
  return 取区域(x, z)?.生成器 ?? '网格';
}

export function 取子区(x: number, z: number): 子区定义 | null {
  const 区域 = 取区域(x, z);
  if (!区域) return null;
  for (const 项 of 区域.子区序列) if (点在边界内(项.矩形, x, z)) return 项;
  return null;
}

export function 区域中心(bounds: 区域边界): { x: number; z: number } {
  return { x: (bounds.minX + bounds.maxX) / 2, z: (bounds.minZ + bounds.maxZ) / 2 };
}

export function 区域边界线(bounds: 区域边界): Array<[{ x: number; z: number }, { x: number; z: number }]> {
  const 角 = [
    { x: bounds.minX, z: bounds.minZ },
    { x: bounds.maxX, z: bounds.minZ },
    { x: bounds.maxX, z: bounds.maxZ },
    { x: bounds.minX, z: bounds.maxZ }
  ];
  return 角.map((点, 序) => [点, 角[(序 + 1) % 角.length]] as [{ x: number; z: number }, { x: number; z: number }]);
}

export function 是否跨区(甲: { x: number; z: number } | null, 乙: { x: number; z: number } | null): boolean {
  if (!甲 || !乙) return false;
  return 取区域(甲.x, 甲.z)?.id !== 取区域(乙.x, 乙.z)?.id;
}

export type 切片定义 = { id: string; 区域id: 区域id; bounds: 区域边界 };

export const 垂直切片: 切片定义 = Object.freeze({
  id: '罪恶都市海滩',
  区域id: '罪恶都市',
  bounds: Object.freeze({ minX: 3800, maxX: 4200, minZ: 7000, maxZ: 7400 })
});
