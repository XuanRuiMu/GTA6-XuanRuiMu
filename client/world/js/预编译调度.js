import * as THREE from 'three/webgpu';
import { 预编译预算, 取预编译优先级, 取每帧编译数 } from '../../../shared/domain/性能预算.js';

export function 排序编译任务(任务表, 配置 = 预编译预算) {
  return [...任务表].sort((甲, 乙) => {
    const 甲级 = 甲.优先级 ?? 取预编译优先级(甲, 配置);
    const 乙级 = 乙.优先级 ?? 取预编译优先级(乙, 配置);
    if (甲级 !== 乙级) return 甲级 - 乙级;
    return (甲.距离米 ?? Infinity) - (乙.距离米 ?? Infinity);
  });
}

export function 清单键(档位, 配置 = 预编译预算) {
  return `${配置.清单键前缀}.${配置.清单版本}.${档位}`;
}

export function 清单指纹(任务表) {
  const 键集 = new Set();
  for (const 任务 of 任务表 ?? []) {
    if (typeof 任务?.键 !== 'string') continue;
    const 段 = 任务.键.split('|');
    键集.add(`${段[0] ?? ''}|${段[1] ?? ''}`);
  }
  const 排序 = [...键集].sort();
  let 摘要 = 2166136261;
  for (const 键 of 排序) {
    for (let i = 0; i < 键.length; i++) {
      摘要 ^= 键.charCodeAt(i);
      摘要 = Math.imul(摘要, 16777619) >>> 0;
    }
    摘要 ^= 10;
    摘要 = Math.imul(摘要, 16777619) >>> 0;
  }
  return `${排序.length}-${摘要.toString(36)}`;
}

export function 读取预编译清单(存储, 键, 签名, 配置 = 预编译预算) {
  try {
    const 原文 = 存储?.getItem?.(键);
    if (!原文) return null;
    const 清单 = JSON.parse(原文);
    if (!清单 || 清单.版本 !== 配置.清单版本 || 清单.签名 !== 签名 || !Array.isArray(清单.首屏键)) return null;
    return 清单;
  } catch {
    return null;
  }
}

export function 写入预编译清单(存储, 键, 签名, 首屏键, 总数, 配置 = 预编译预算) {
  try {
    存储?.setItem?.(键, JSON.stringify({ 版本: 配置.清单版本, 签名, 首屏键, 总数 }));
    return true;
  } catch {
    return false;
  }
}

/**
 * @param {{
 *   渲染器: any, 场景: any, 相机: any, 档位?: string, 存储?: any, 预算?: any, 签名?: string,
 *   动态根表?: any[], 准备?: (() => void) | null, 恢复?: (() => void) | null, 记录?: any
 * }} 配置
 */
export function 创建预编译调度({
  渲染器,
  场景,
  相机,
  档位 = 'medium',
  存储 = globalThis.localStorage,
  预算 = 预编译预算,
  签名 = '',
  动态根表 = [],
  准备 = null,
  恢复 = null,
  记录 = console
}) {
  const 任务表 = [];
  const 网格表 = [];
  let 剩余 = [];
  let 冷却到 = 0;
  let 上次编译 = 0;
  let 帧号 = 0;
  const 统计 = { 总数: 0, 首屏: 0, 首屏毫秒: 0, 后台完成: 0, 后台毫秒: 0, 缓存命中: false, 预取半径内: 0, 签名: '' };
  let 启动时刻 = 0;

  const 视锥 = new THREE.Frustum();
  const 投影 = new THREE.Matrix4();
  const 球形 = new THREE.Sphere();
  const 中心 = new THREE.Vector3();
  const 键 = 清单键(档位, 预算);
  let 实际签名 = 签名;

  function 取球(对象) {
    const 几何 = 对象.geometry;
    if (!几何) return null;
    if (!几何.boundingSphere) 几何.computeBoundingSphere();
    if (!几何.boundingSphere) return null;
    球形.copy(几何.boundingSphere).applyMatrix4(对象.matrixWorld);
    中心.copy(球形.center);
    return 球形;
  }

  function 取距离米(球) {
    return Math.max(0, 球.center.distanceTo(相机.position) - 球.radius);
  }

  function 收集() {
    相机.updateMatrixWorld?.();
    投影.multiplyMatrices(相机.projectionMatrix, 相机.matrixWorldInverse);
    视锥.setFromProjectionMatrix(投影);
    const 动态对象 = new Set();
    for (const 根 of 动态根表) if (根) 根.traverse?.((对象) => 动态对象.add(对象));

    const 已见 = new Set();
    任务表.length = 0;
    网格表.length = 0;
    场景.traverse((对象) => {
      if (!对象.isMesh && !对象.isLine && !对象.isPoints && !对象.isSprite) return;
      if (对象.userData.shadowProxy) return;
      网格表.push(对象);
      const 管线 = 对象.userData.sharesPipelineWith || 对象;
      if (已见.has(管线)) return;
      已见.add(管线);
      const 球 = 取球(对象);
      const 距离米 = 球 ? 取距离米(球) : Infinity;
      const 可见 = 球 ? 视锥.intersectsSphere(球) : false;
      const 动态 = 动态对象.has(对象);
      const 材质名 = (Array.isArray(对象.material) ? 对象.material[0]?.name : 对象.material?.name) || 对象.material?.type || '(无名)';
      任务表.push({
        对象,
        键: `${材质名}|${对象.isInstancedMesh ? '实例' : '单体'}|${对象.name || 对象.type}`,
        距离米,
        可见,
        动态,
        优先级: 取预编译优先级({ 距离米, 可见, 动态 }, 预算)
      });
    });
    统计.总数 = 任务表.length;
    剩余 = 排序编译任务(任务表.filter((项) => 项.优先级 > 0));
    统计.预取半径内 = 剩余.filter((项) => 项.距离米 <= 预算.预取半径米).length;
    实际签名 = `${签名}|${清单指纹(任务表)}`;
    统计.签名 = 实际签名;
    const 缓存 = 读取预编译清单(存储, 键, 实际签名, 预算);
    记录?.info?.(`[预编译] 清单${缓存 ? '命中' : '未命中'} 键=${键} 签名=${实际签名}`);
    if (缓存) {
      统计.缓存命中 = true;
      const 首屏集 = new Set(缓存.首屏键);
      for (const 项 of 任务表) if (首屏集.has(项.键)) 项.优先级 = 0;
    } else {
      写入预编译清单(存储, 键, 实际签名, 任务表.filter((项) => 项.优先级 === 0).map((项) => 项.键), 任务表.length, 预算);
    }
    return 统计.总数;
  }

  function 编译一批(任务集, 进度 = null) {
    if (!任务集.length) return;
    const 选中 = new Set(任务集.map((任务) => 任务.对象));
    for (const 任务 of 任务集) 任务.原剔除 ??= 任务.对象.frustumCulled;
    const 隐藏 = [];
    for (const 对象 of 网格表) {
      if (!对象.visible || 选中.has(对象)) continue;
      对象.visible = false;
      隐藏.push(对象);
    }
    for (const 对象 of 选中) 对象.frustumCulled = false;
    准备?.();
    try {
      渲染器.render(场景, 相机);
      进度?.(任务集.length, 任务集.length);
    } catch (错) {
      记录?.warn?.('[预编译] 预热渲染失败', 错 && 错.message);
    } finally {
      恢复?.();
      for (const 对象 of 隐藏) 对象.visible = true;
      for (const 任务 of 任务集) 任务.对象.frustumCulled = 任务.原剔除;
    }
  }

  async function 编译首屏(进度 = null) {
    const 首屏 = 排序编译任务(任务表.filter((项) => 项.优先级 === 0));
    统计.首屏 = 首屏.length;
    const 开始 = performance.now();
    await 编译一批(首屏, (已载, 总数) => 进度?.(Math.min(已载, 总数), 总数));
    统计.首屏毫秒 = Math.round(performance.now() - 开始);
    剩余 = 排序编译任务(任务表.filter((项) => 项.优先级 > 0));
    写入预编译清单(存储, 键, 实际签名, 首屏.map((项) => 项.键 ?? ''), 任务表.length, 预算);
    统计.预取半径内 = 剩余.filter((项) => 项.距离米 <= 预算.预取半径米).length;
    记录?.info?.(`[预编译] 首屏 ${统计.首屏}/${统计.总数} 批，${统计.首屏毫秒}ms，缓存${统计.缓存命中 ? '命中' : '首建'}；预取半径内待编译 ${统计.预取半径内} 批`);
    return 统计;
  }

  function 刷新剩余距离() {
    for (const 项 of 剩余) {
      const 球 = 取球(项.对象);
      if (!球) continue;
      项.距离米 = 取距离米(球);
    }
    剩余.sort((甲, 乙) => 甲.距离米 - 乙.距离米);
  }

  function 每帧(帧时间毫秒, 目标帧时间毫秒) {
    if (!剩余.length) return;
    const 现在 = performance.now();
    if (现在 < 冷却到) return;
    if (现在 - 启动时刻 < 预算.启动宽限毫秒) return;
    if (现在 - 上次编译 < 预算.后台间隔毫秒) return;
    帧号++;
    if (帧号 % 预算.距离刷新帧 === 0) 刷新剩余距离();
    if (!取每帧编译数(帧时间毫秒, 目标帧时间毫秒, 预算)) {
      if (帧时间毫秒 > 目标帧时间毫秒 * 预算.拥堵帧倍率) 冷却到 = 现在 + 预算.拥堵暂缓毫秒;
      return;
    }
    const 序号 = 剩余.findIndex((项) => 项.距离米 <= 预算.预取半径米);
    if (序号 < 0) return;
    const [项] = 剩余.splice(序号, 1);
    上次编译 = 现在;
    const 开始 = performance.now();
    编译一批([项]);
    const 耗时 = Math.round(performance.now() - 开始);
    统计.后台完成++;
    统计.后台毫秒 += 耗时;
    记录?.debug?.(`[预编译] 后台第 ${统计.后台完成} 批 ${耗时}ms，剩 ${剩余.length} 批`);
  }

  return {
    收集: () => { 启动时刻 = performance.now(); return 收集(); },
    编译首屏,
    每帧,
    统计,
    剩余: () => 剩余,
    任务表: () => 任务表
  };
}
