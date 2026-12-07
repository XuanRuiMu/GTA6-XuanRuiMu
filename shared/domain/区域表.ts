export type 区域id = '罪恶都市' | '雷奥尼达群岛' | '草河' | '盖尔霍恩港' | '安布罗西亚' | '卡拉加山';
export type 地形类型 = '滨海城区' | '岛链' | '湿地' | '工业镇' | '丘陵';
export type 生成器id = '滨海运河' | '网格';
export type 开发状态 = '切片' | '占位';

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
};

export const 区域表: readonly 区域定义[] = Object.freeze([
  {
    id: '罪恶都市',
    名称: 'Vice City',
    中文名: '罪恶都市',
    地名键: '区域.罪恶都市',
    bounds: { minX: -1700, maxX: 2300, minZ: 2400, maxZ: 6800 },
    地形: '滨海城区',
    生成器: '滨海运河',
    状态: '切片',
    滨海: true,
    生态参数: {
      植被: Object.freeze(['椰枣棕榈', '王棕', '榕树', '花坛']),
      路面: '沥青',
      天际线: { 最低高度米: 12, 平均高度米: 26, 最高高度米: 58, 高层占比: 0.18, 立面风格: '装饰艺术' },
      沙滩宽米: 26
    }
  },
  {
    id: '雷奥尼达群岛',
    名称: 'Leonida Keys',
    中文名: '雷奥尼达群岛',
    地名键: '区域.雷奥尼达群岛',
    bounds: { minX: -2400, maxX: -1700, minZ: 4000, maxZ: 6800 },
    地形: '岛链',
    生成器: '滨海运河',
    状态: '占位',
    滨海: true,
    生态参数: {
      植被: Object.freeze(['椰枣棕榈', '王棕', '灌木丛']),
      路面: '砂石',
      天际线: { 最低高度米: 5, 平均高度米: 8, 最高高度米: 14, 高层占比: 0.02, 立面风格: '渔港板房' },
      沙滩宽米: 18
    }
  },
  {
    id: '草河',
    名称: 'Grassrivers',
    中文名: '草河',
    地名键: '区域.草河',
    bounds: { minX: -2400, maxX: 700, minZ: -2000, maxZ: 2400 },
    地形: '湿地',
    生成器: '网格',
    状态: '占位',
    滨海: false,
    生态参数: {
      植被: Object.freeze(['垂柳', '榕树', '灌木丛', '藤蔓']),
      路面: '砂石',
      天际线: { 最低高度米: 4, 平均高度米: 7, 最高高度米: 12, 高层占比: 0, 立面风格: '木屋' },
      沙滩宽米: 0
    }
  },
  {
    id: '盖尔霍恩港',
    名称: 'Port Gellhorn',
    中文名: '盖尔霍恩港',
    地名键: '区域.盖尔霍恩港',
    bounds: { minX: -2400, maxX: -1700, minZ: 2400, maxZ: 4000 },
    地形: '工业镇',
    生成器: '网格',
    状态: '占位',
    滨海: true,
    生态参数: {
      植被: Object.freeze(['榕树', '灌木丛', '松']),
      路面: '混凝土',
      天际线: { 最低高度米: 6, 平均高度米: 12, 最高高度米: 24, 高层占比: 0.03, 立面风格: '砖石网格' },
      沙滩宽米: 0
    }
  },
  {
    id: '安布罗西亚',
    名称: 'Ambrosia',
    中文名: '安布罗西亚',
    地名键: '区域.安布罗西亚',
    bounds: { minX: 700, maxX: 2300, minZ: -2000, maxZ: 2400 },
    地形: '工业镇',
    生成器: '网格',
    状态: '占位',
    滨海: false,
    生态参数: {
      植被: Object.freeze(['松', '榕树', '灌木丛']),
      路面: '混凝土',
      天际线: { 最低高度米: 8, 平均高度米: 16, 最高高度米: 46, 高层占比: 0.08, 立面风格: '甘蔗厂房' },
      沙滩宽米: 0
    }
  },
  {
    id: '卡拉加山',
    名称: 'Mount Kalaga',
    中文名: '卡拉加山',
    地名键: '区域.卡拉加山',
    bounds: { minX: -2400, maxX: 2300, minZ: -7300, maxZ: -2000 },
    地形: '丘陵',
    生成器: '网格',
    状态: '占位',
    滨海: false,
    生态参数: {
      植被: Object.freeze(['松', '垂柳', '木棉']),
      路面: '土路',
      天际线: { 最低高度米: 4, 平均高度米: 6, 最高高度米: 10, 高层占比: 0, 立面风格: '木屋' },
      沙滩宽米: 0
    }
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
  bounds: Object.freeze({ minX: -1400, maxX: -1080, minZ: 4650, maxZ: 4970 })
});
