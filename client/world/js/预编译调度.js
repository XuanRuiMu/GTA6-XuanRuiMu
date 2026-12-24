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

const 程序键缓存 = new WeakMap();

function 取自定义程序键(材质) {
  const 版本 = 材质?.version;
  const 有版本 = Number.isFinite(版本);
  if (有版本) {
    const 已存 = 程序键缓存.get(材质);
    if (已存 && 已存.版本 === 版本) return 已存.键;
  }
  let 键 = '';
  try {
    if (typeof 材质?.customProgramCacheKey === 'function') 键 = String(材质.customProgramCacheKey() ?? '');
  } catch {
    键 = '';
  }
  if (有版本) 程序键缓存.set(材质, { 版本, 键 });
  return 键;
}

function 材质签名(材质, 缓存) {
  if (!材质) return '无';
  const 已存 = 缓存.get(材质);
  if (已存 !== undefined) return 已存;
  const 类型 = 材质.constructor?.name || 材质.type || '未知';
  const 自定义 = 取自定义程序键(材质);
  const 贴图槽 = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap', 'bumpMap', 'displacementMap', 'lightMap', 'envMap'];
  const 贴图 = 贴图槽.map((槽) => {
    const 纹理 = 材质[槽];
    if (!纹理) return '';
    return `${槽}:${纹理.mapping ?? ''}:${纹理.magFilter ?? ''}:${纹理.minFilter ?? ''}:${纹理.wrapS ?? ''}:${纹理.wrapT ?? ''}`;
  }).join(',');
  const 数值 = [
    材质.visible === false ? 0 : 1,
    材质.side ?? '',
    材质.shadowSide ?? '',
    材质.transparent === true ? 1 : 0,
    材质.blending ?? '',
    材质.depthTest === false ? 0 : 1,
    材质.depthWrite === false ? 0 : 1,
    材质.alphaTest > 0 ? 1 : 0,
    材质.vertexColors === true ? 1 : 0,
    材质.flatShading === true ? 1 : 0,
    材质.wireframe === true ? 1 : 0,
    材质.toneMapped === false ? 0 : 1,
    材质.fog === false ? 0 : 1,
    材质.premultipliedAlpha === true ? 1 : 0
  ].join(',');
  const 键 = `${类型}|${自定义}|${数值}|${贴图}`;
  缓存.set(材质, 键);
  return 键;
}

function 几何签名(几何, 缓存) {
  if (!几何) return '无几何';
  const 已存 = 缓存.get(几何);
  if (已存 !== undefined) return 已存;
  const 属性 = 几何.attributes
    ? Object.keys(几何.attributes).sort().map((名) => {
        const 项 = 几何.attributes[名];
        return `${名}:${项?.itemSize ?? 0}:${项?.normalized ? 1 : 0}`;
      }).join(',')
    : '';
  const 变形 = 几何.morphAttributes ? Object.keys(几何.morphAttributes).sort().join(',') : '';
  const 组 = Array.isArray(几何.groups) && 几何.groups.length
    ? 几何.groups.map((项) => `${项.start}:${项.count}:${项.materialIndex}`).join(';')
    : '';
  const 键 = `${属性}|${变形}|${组}`;
  缓存.set(几何, 键);
  return 键;
}

export function 取编译签名(对象, 缓存 = null) {
  const 材质缓存 = 缓存?.材质 ?? new WeakMap();
  const 几何缓存 = 缓存?.几何 ?? new WeakMap();
  const 材质们 = Array.isArray(对象?.material) ? 对象.material : [对象?.material];
  const 材质键 = 材质们.map((材质) => 材质签名(材质, 材质缓存)).join('+');
  const 几何键 = 几何签名(对象?.geometry, 几何缓存);
  const 实例 = 对象?.isInstancedMesh ? '实例' : '单体';
  const 蒙皮 = 对象?.isSkinnedMesh ? `骨${对象.skeleton?.bones?.length ?? 0}` : '';
  const 批量 = 对象?.isBatchedMesh ? `批${对象.uuid ?? ''}` : '';
  const 阴影 = `${对象?.castShadow ? 1 : 0}${对象?.receiveShadow ? 1 : 0}`;
  return `${材质键}|${几何键}|${实例}|${蒙皮}|${批量}|${阴影}`;
}

function 任务更优(甲, 乙) {
  if (甲.优先级 !== 乙.优先级) return 甲.优先级 < 乙.优先级;
  if (甲.距离米 !== 乙.距离米) return 甲.距离米 < 乙.距离米;
  return 甲.键 < 乙.键;
}

const 默认流入隐藏上限毫秒 = 2000;
const 清理周期帧数 = 30;

export function 创建预编译调度(配置) {
  const {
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
    预热渲染 = null,
    流入隐藏上限毫秒 = 默认流入隐藏上限毫秒,
    记录 = console
  } = 配置 ?? {};
  const 隐藏上限毫秒 = Number.isFinite(Number(流入隐藏上限毫秒)) && Number(流入隐藏上限毫秒) > 0 ? Number(流入隐藏上限毫秒) : 默认流入隐藏上限毫秒;
  const 任务表 = [];
  const 网格表 = [];
  const 流入队列 = [];
  const 已登记流入组 = new WeakSet();
  let 剩余 = [];
  let 冷却到 = 0;
  let 上次编译 = 0;
  let 帧号 = 0;
  const 统计 = { 总数: 0, 首屏: 0, 首屏毫秒: 0, 完整预热毫秒: 0, 后台完成: 0, 后台毫秒: 0, 缓存命中: false, 预取半径内: 0, 签名: '' };
  const 流入统计 = { 登记组: 0, 登记网格: 0, 完成: 0, 毫秒: 0, 剩余: 0, 最近毫秒: 0, 清理: 0, 强制: 0 };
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

    const 签名分组 = new Map();
    const 签名缓存 = { 材质: new WeakMap(), 几何: new WeakMap() };
    任务表.length = 0;
    网格表.length = 0;
    场景.traverse((对象) => {
      if (!对象.isMesh && !对象.isLine && !对象.isPoints && !对象.isSprite) return;
      if (对象.userData.shadowProxy) return;
      网格表.push(对象);
      const 签名对象 = 对象.userData.sharesPipelineWith || 对象;
      const 管线签名 = 取编译签名(签名对象, 签名缓存);
      const 球 = 取球(对象);
      const 距离米 = 球 ? 取距离米(球) : Infinity;
      const 可见 = 球 ? 视锥.intersectsSphere(球) : false;
      const 动态 = 动态对象.has(对象);
      const 材质名 = (Array.isArray(对象.material) ? 对象.material[0]?.name : 对象.material?.name) || 对象.material?.type || '(无名)';
      const 任务 = {
        对象,
        键: `${材质名}|${对象.isInstancedMesh ? '实例' : '单体'}|${对象.name || 对象.type}`,
        距离米,
        可见,
        动态,
        优先级: 取预编译优先级({ 距离米, 可见, 动态 }, 预算)
      };
      const 候选 = 签名分组.get(管线签名);
      if (!候选) 签名分组.set(管线签名, [任务]);
      else 候选.push(任务);
    });
    for (const 候选 of 签名分组.values()) {
      let 最优 = 候选[0];
      for (let i = 1; i < 候选.length; i += 1) {
        if (任务更优(候选[i], 最优)) 最优 = 候选[i];
      }
      任务表.push(最优);
    }
    统计.总数 = 任务表.length;
    剩余 = 排序编译任务(任务表.filter((项) => 项.优先级 > 0));
    统计.预取半径内 = 剩余.filter((项) => 项.距离米 <= 预算.预取半径米).length;
    实际签名 = `${签名}|${清单指纹(任务表)}`;
    统计.签名 = 实际签名;
    const 清单缓存 = 读取预编译清单(存储, 键, 实际签名, 预算);
    记录?.info?.(`[预编译] 清单${清单缓存 ? '命中' : '未命中'} 键=${键} 签名=${实际签名}`);
    if (清单缓存) {
      统计.缓存命中 = true;
      const 首屏集 = new Set(清单缓存.首屏键);
      for (const 项 of 任务表) if (首屏集.has(项.键)) 项.优先级 = 0;
    } else {
      写入预编译清单(存储, 键, 实际签名, 任务表.filter((项) => 项.优先级 <= 1).map((项) => 项.键), 任务表.length, 预算);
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
    let 预热毫秒 = 0;
    if (统计.缓存命中) {
      const 预热起 = performance.now();
      try {
        if (typeof 预热渲染 === 'function') {
          预热渲染();
        } else {
          准备?.();
          try {
            渲染器.render(场景, 相机);
          } finally {
            恢复?.();
          }
        }
      } catch (错) {
        记录?.warn?.('[预编译] 首屏完整预热失败', 错 && 错.message);
      }
      预热毫秒 = Math.round(performance.now() - 预热起);
      统计.完整预热毫秒 = 预热毫秒;
    }
    统计.首屏毫秒 = Math.round(performance.now() - 开始);
    剩余 = 排序编译任务(任务表.filter((项) => 项.优先级 > 0));
    写入预编译清单(存储, 键, 实际签名, 首屏.map((项) => 项.键 ?? ''), 任务表.length, 预算);
    统计.预取半径内 = 剩余.filter((项) => 项.距离米 <= 预算.预取半径米).length;
    记录?.info?.(`[预编译] 首屏 ${统计.首屏}/${统计.总数} 批，${统计.首屏毫秒}ms，缓存${统计.缓存命中 ? '命中' : '首建'}；预取半径内待编译 ${统计.预取半径内} 批${预热毫秒 > 0 ? `；完整预热 ${预热毫秒}ms` : ''}`);
    return 统计;
  }

  function 仍在场景(对象) {
    let 节点 = 对象;
    while (节点?.parent) 节点 = 节点.parent;
    return 节点 === 场景;
  }

  function 清理卸载() {
    let 清 = 0;
    while (流入队列.length && !仍在场景(流入队列[0].对象)) 流入队列.shift();
    for (let i = 网格表.length - 1; i >= 0; i -= 1) {
      if (!仍在场景(网格表[i])) {
        网格表.splice(i, 1);
        清 += 1;
      }
    }
    if (剩余.length) {
      const 前 = 剩余.length;
      剩余 = 剩余.filter((项) => 项.对象 && 仍在场景(项.对象));
      if (剩余.length !== 前) 清 += 前 - 剩余.length;
    }
    if (清 > 0) 流入统计.清理 += 清;
    流入统计.剩余 = 流入队列.length;
    return 清;
  }

  function 登记流入(组) {
    if (!组 || 已登记流入组.has(组)) return 0;
    已登记流入组.add(组);
    let 计 = 0;
    const 隐藏时刻 = performance.now();
    组.traverse?.((对象) => {
      if (!对象.isMesh || 对象.userData.shadowProxy) return;
      if (!对象.visible) return;
      对象.visible = false;
      网格表.push(对象);
      流入队列.push({ 对象, 隐藏时刻 });
      计 += 1;
    });
    if (计 > 0) {
      流入统计.登记组 += 1;
      流入统计.登记网格 += 计;
      流入统计.剩余 = 流入队列.length;
    }
    return 计;
  }

  function 流入预热(帧时间毫秒, 目标帧时间毫秒) {
    if (流入队列.length && !仍在场景(流入队列[0].对象)) 清理卸载();
    if (!流入队列.length) {
      流入统计.剩余 = 0;
      return 0;
    }
    const 目标 = Number.isFinite(目标帧时间毫秒) && 目标帧时间毫秒 > 0 ? 目标帧时间毫秒 : 16.7;
    const 帧时 = Number.isFinite(帧时间毫秒) ? Math.max(0, 帧时间毫秒) : 0;
    const 现在 = performance.now();
    const 配额 = 取每帧编译数(帧时, 目标, 预算) > 0;
    const 超时 = 现在 - 流入队列[0].隐藏时刻 >= 隐藏上限毫秒;
    if (!配额 && !超时) return 0;
    const 项 = 流入队列.shift();
    if (!仍在场景(项.对象)) {
      流入统计.剩余 = 流入队列.length;
      return 0;
    }
    if (!配额) 流入统计.强制 += 1;
    const 对象 = 项.对象;
    对象.visible = true;
    const 起 = performance.now();
    编译一批([{ 对象 }]);
    const 耗时 = Math.round(performance.now() - 起);
    流入统计.完成 += 1;
    流入统计.毫秒 += 耗时;
    流入统计.最近毫秒 = 耗时;
    流入统计.剩余 = 流入队列.length;
    记录?.debug?.(`[预编译] 流入预热第 ${流入统计.完成} 片 ${耗时}ms，剩 ${流入队列.length} 片`);
    return 耗时;
  }

  function 首屏对象() {
    return 排序编译任务(任务表.filter((项) => 项.优先级 <= 1)).map((项) => 项.对象);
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
    const 现在 = performance.now();
    if (现在 < 冷却到) return;
    if (现在 - 启动时刻 < 预算.启动宽限毫秒) return;
    if (现在 - 上次编译 < 预算.后台间隔毫秒) return;
    帧号++;
    if (帧号 % 清理周期帧数 === 0) 清理卸载();
    if (!剩余.length) return;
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
    首屏对象,
    每帧,
    登记流入,
    流入预热,
    清理卸载,
    统计,
    流入统计,
    剩余: () => 剩余,
    任务表: () => 任务表,
    网格表: () => 网格表
  };
}
