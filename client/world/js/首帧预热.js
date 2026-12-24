import * as THREE from 'three/webgpu';
import { 取编译签名 } from './预编译调度.js';

function 更优(甲, 乙) {
  if (甲.可见 !== 乙.可见) return 甲.可见;
  if (甲.距离 !== 乙.距离) return 甲.距离 < 乙.距离;
  return String(甲.对象.name ?? '') < String(乙.对象.name ?? '');
}

function 选重复网格(场景, 相机) {
  const 视锥 = new THREE.Frustum();
  const 投影 = new THREE.Matrix4();
  const 球形 = new THREE.Sphere();
  const 中心 = new THREE.Vector3();
  相机.updateMatrixWorld?.();
  投影.multiplyMatrices(相机.projectionMatrix, 相机.matrixWorldInverse);
  视锥.setFromProjectionMatrix(投影);
  const 缓存 = { 材质: new WeakMap(), 几何: new WeakMap() };
  const 分组 = new Map();
  场景.traverse((对象) => {
    if (!对象.isMesh && !对象.isLine && !对象.isPoints && !对象.isSprite) return;
    if (对象.userData.shadowProxy) return;
    const 签名对象 = 对象.userData.sharesPipelineWith || 对象;
    const 签名 = 取编译签名(签名对象, 缓存);
    let 可见 = false;
    let 距离 = Infinity;
    const 几何 = 对象.geometry;
    if (几何) {
      if (!几何.boundingSphere) 几何.computeBoundingSphere();
      if (几何.boundingSphere) {
        球形.copy(几何.boundingSphere).applyMatrix4(对象.matrixWorld);
        中心.copy(球形.center);
        可见 = 视锥.intersectsSphere(球形);
        距离 = Math.max(0, 中心.distanceTo(相机.position) - 球形.radius);
      }
    }
    const 项 = { 对象, 可见, 距离 };
    const 组 = 分组.get(签名);
    if (!组) 分组.set(签名, { 代表: 项, 成员: [项] });
    else {
      组.成员.push(项);
      if (更优(项, 组.代表)) 组.代表 = 项;
    }
  });
  const 隐藏 = [];
  for (const 组 of 分组.values()) {
    for (const 项 of 组.成员) {
      if (项 !== 组.代表 && 项.对象.visible) 隐藏.push(项.对象);
    }
  }
  return 隐藏;
}

export function 建首帧预热(配置) {
  const {
    渲染器,
    场景,
    相机,
    准备 = null,
    恢复 = null,
    预热渲染 = null,
    预热步骤 = [],
    快照表 = null,
    记录 = null
  } = 配置 ?? {};
  const 统计 = { 对象: 0, 毫秒: 0, 失败: 0, 预热毫秒: 0, 步骤: 0 };
  let 首屏对象集 = null;

  function 设置首屏对象(对象集) {
    首屏对象集 = Array.isArray(对象集) && 对象集.length > 0 ? new Set(对象集) : null;
  }

  function 提交快照() {
    const 表 = Array.isArray(快照表)
      ? 快照表
      : [globalThis.__game?.水面折射快照, globalThis.__game?.水面反射快照];
    for (const 快照 of 表) {
      if (!快照 || typeof 快照.提交 !== 'function') continue;
      try {
        快照.提交();
        统计.步骤 += 1;
      } catch (错误) {
        统计.失败 += 1;
        记录?.warn?.('[首帧预热] 快照预热失败', 错误 instanceof Error ? 错误.message : 错误);
      }
    }
  }

  async function 首屏编译(进度 = null) {
    const 起 = performance.now();
    let 上报 = 0;
    const 隐藏 = [];
    const 对象集 = 首屏对象集;
    准备?.();
    try {
      if (场景 && 相机) {
        if (对象集) {
          统计.对象 = 对象集.size;
          场景.traverse((对象) => {
            if (!对象.isMesh && !对象.isLine && !对象.isPoints && !对象.isSprite) return;
            if (!对象.visible || 对象集.has(对象)) return;
            对象.visible = false;
            隐藏.push(对象);
          });
        } else {
          for (const 对象 of 选重复网格(场景, 相机)) {
            if (!对象.visible) continue;
            对象.visible = false;
            隐藏.push(对象);
          }
        }
      }
      await 渲染器.compileAsync(场景, 相机, null, (事件) => {
        const 总 = Math.max(1, Number(事件.total) || 1);
        const 已 = Math.min(总, Number(事件.loaded) || 0);
        统计.对象 = 总;
        if (!进度 || 已 - 上报 < 8) return;
        上报 = 已;
        进度(已, 总);
      });
    } catch (错误) {
      统计.失败 += 1;
      记录?.warn?.('[首帧预热] 首屏编译失败，退回首帧同步编译', 错误 instanceof Error ? 错误.message : 错误);
    } finally {
      for (const 对象 of 隐藏) 对象.visible = true;
      恢复?.();
    }
    const 预热起 = performance.now();
    try {
      if (typeof 预热渲染 === 'function') {
        预热渲染();
        统计.步骤 += 1;
      } else {
        准备?.();
        try {
          渲染器.render(场景, 相机);
        } finally {
          恢复?.();
        }
        统计.步骤 += 1;
      }
      for (const 步骤 of Array.isArray(预热步骤) ? 预热步骤 : []) {
        if (typeof 步骤 !== 'function') continue;
        步骤();
        统计.步骤 += 1;
      }
      提交快照();
    } catch (错误) {
      统计.失败 += 1;
      记录?.warn?.('[首帧预热] 管线预热失败，退回首帧同步编译', 错误 instanceof Error ? 错误.message : 错误);
    }
    统计.预热毫秒 = Math.round(performance.now() - 预热起);
    统计.毫秒 = Math.round(performance.now() - 起);
    进度?.(1, 1);
    记录?.info?.(`[首帧预热] 首屏 ${统计.对象} 组 ${统计.毫秒}ms（管线预热 ${统计.预热毫秒}ms）`);
    return 统计;
  }

  return { 首屏编译, 设置首屏对象, 统计 };
}
