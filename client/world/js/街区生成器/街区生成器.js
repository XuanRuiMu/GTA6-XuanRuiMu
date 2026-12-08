import { 区域表, 区域索引, 区域边界线, 区域中心 } from '../../../../shared/domain/区域表.js';

export const 生成结果约定 = Object.freeze({
  版本: 1,
  必填: Object.freeze(['区域id', '边界', '种子', '路网', '街区', '建筑', '树木', '街道家具', '碰撞', '统计'])
});

const 数值 = (值) => typeof 值 === 'number' && Number.isFinite(值);

function 完成边界(区域) {
  if (区域?.bounds) return { minX: 区域.bounds.minX, maxX: 区域.bounds.maxX, minZ: 区域.bounds.minZ, maxZ: 区域.bounds.maxZ };
  if (区域?.id) return { ...区域索引.get(区域.id).bounds };
  throw new Error('街区生成器需要区域定义');
}

function 推导碰撞(建筑, 运河, 岸线) {
  const 碰撞 = 建筑.map((楼) => {
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const 点 of 楼.多边形) {
      minX = Math.min(minX, 点.x); maxX = Math.max(maxX, 点.x);
      minZ = Math.min(minZ, 点.z); maxZ = Math.max(maxZ, 点.z);
    }
    return { minX, maxX, minZ, maxZ, minY: 0, maxY: 楼.高度米 + 楼.基面米, 类别: '建筑', 编号: 楼.id, 多边形: 楼.多边形 };
  });
  for (const 河 of 运河) {
    for (let i = 0; i + 1 < 河.中心线.length; i++) {
      const 甲 = 河.中心线[i];
      const 乙 = 河.中心线[i + 1];
      const 半 = 河.宽度米 / 2;
      const 横 = Math.abs(乙.x - 甲.x) > Math.abs(乙.z - 甲.z);
      碰撞.push(横
        ? { minX: Math.min(甲.x, 乙.x), maxX: Math.max(甲.x, 乙.x), minZ: Math.min(甲.z, 乙.z) - 半, maxZ: Math.max(甲.z, 乙.z) + 半, minY: -2.2, maxY: 0, 类别: '运河' }
        : { minX: Math.min(甲.x, 乙.x) - 半, maxX: Math.max(甲.x, 乙.x) + 半, minZ: Math.min(甲.z, 乙.z), maxZ: Math.max(甲.z, 乙.z), minY: -2.2, maxY: 0, 类别: '运河' });
    }
  }
  if (Array.isArray(岸线) && 岸线.length > 2) {
    for (const [甲, 乙] of 岸线.slice(0, -1).map((点, 序) => [点, 岸线[序 + 1]])) {
      if (Math.abs(乙.x - 甲.x) < 1 && Math.abs(乙.z - 甲.z) < 1) continue;
      碰撞.push({
        minX: Math.min(甲.x, 乙.x) - 0.6, maxX: Math.max(甲.x, 乙.x) + 0.6,
        minZ: Math.min(甲.z, 乙.z) - 0.6, maxZ: Math.max(甲.z, 乙.z) + 0.6,
        minY: -2.6, maxY: 0.6, 类别: '堤岸'
      });
    }
  }
  return 碰撞;
}

export function 建生成结果(输入) {
  const 区域 = 输入.区域;
  const 边界 = 输入.边界 ?? 完成边界(区域);
  const 建筑 = 输入.建筑 ?? [];
  const 运河 = 输入.运河 ?? [];
  const 岸线 = 输入.岸线 ?? null;
  const 结果 = {
    版本: 生成结果约定.版本,
    区域id: 区域?.id ?? 区域?.区域id ?? null,
    地形: 区域?.地形 ?? '滨海城区',
    生态参数: 区域?.生态参数 ?? null,
    边界,
    种子: 输入.种子 ?? 1,
    生成器: 输入.生成器 ?? '未命名',
    岸线,
    沙滩: 输入.沙滩 ?? null,
    运河,
    路网: 输入.路网 ?? [],
    街区: 输入.街区 ?? [],
    建筑,
    树木: 输入.树木 ?? [],
    街道家具: 输入.街道家具 ?? []
  };
  结果.碰撞 = 推导碰撞(建筑, 运河, 岸线);
  const 统计 = {
    路网段: 结果.路网.length,
    街区: 结果.街区.length,
    建筑: 结果.建筑.length,
    建筑平均高度米: 结果.建筑.length ? Number((结果.建筑.reduce((和, 楼) => 和 + 楼.高度米, 0) / 结果.建筑.length).toFixed(2)) : 0,
    树木: 结果.树木.length,
    街道家具: 结果.街道家具.length,
    运河段: 结果.运河.length
  };
  const 完成 = { ...结果, 统计 };
  校验生成结果(完成);
  return 完成;
}

export function 校验生成结果(结果) {
  if (!结果 || typeof 结果 !== 'object') throw new Error('生成结果不是对象');
  for (const 键 of 生成结果约定.必填) if (!(键 in 结果)) throw new Error(`生成结果缺少字段：${键}`);
  if (!结果.区域id || !区域索引.has(结果.区域id)) throw new Error(`生成结果区域未知：${结果.区域id}`);
  for (const 名 of ['minX', 'maxX', 'minZ', 'maxZ']) if (!数值(结果.边界[名])) throw new Error(`生成结果边界无效：${名}`);
  if (结果.边界.minX >= 结果.边界.maxX || 结果.边界.minZ >= 结果.边界.maxZ) throw new Error('生成结果边界为空');
  const 在界内 = (点) => 数值(点?.x) && 数值(点?.z)
    && 点.x >= 结果.边界.minX - 1 && 点.x <= 结果.边界.maxX + 1
    && 点.z >= 结果.边界.minZ - 1 && 点.z <= 结果.边界.maxZ + 1;
  for (const 段 of 结果.路网) {
    if (!在界内(段.起) || !在界内(段.止)) throw new Error(`路网段越界：${段.id}`);
    if (!(段.宽米 > 0)) throw new Error(`路网段宽度无效：${段.id}`);
  }
  for (const 楼 of 结果.建筑) {
    if (!Array.isArray(楼.多边形) || 楼.多边形.length < 3) throw new Error(`建筑多边形无效：${楼.id}`);
    if (!楼.多边形.every(在界内)) throw new Error(`建筑越界：${楼.id}`);
    if (!(楼.高度米 > 0) || !(楼.基面米 >= 0)) throw new Error(`建筑高度无效：${楼.id}`);
    if (!楼.风格?.名) throw new Error(`建筑缺少立面风格：${楼.id}`);
  }
  for (const 树 of 结果.树木) {
    if (!在界内(树)) throw new Error(`树木越界：${树.x},${树.z}`);
    if (!树.品种) throw new Error('树木缺少品种');
  }
  for (const 件 of 结果.街道家具) if (!在界内(件) || !件.种类) throw new Error(`街道家具无效：${件.种类}`);
  for (const 河 of 结果.运河) {
    if (!河.中心线?.length || !河.中心线.every(在界内)) throw new Error('运河中心线越界');
    if (!(河.宽度米 > 0)) throw new Error('运河宽度无效');
  }
  return true;
}

export function 区域边界线表() {
  return 区域表.map((区域) => ({ id: 区域.id, 名称: 区域.名称, 中文名: 区域.中文名, 地形: 区域.地形, bounds: 区域.bounds, 线: 区域边界线(区域.bounds), 中心: 区域中心(区域.bounds) }));
}
