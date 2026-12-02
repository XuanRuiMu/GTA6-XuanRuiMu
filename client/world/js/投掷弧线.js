import * as THREE from 'three/webgpu';
import { 注册每帧回调 } from './帧回调.js';

export const 投掷重力 = 9.81;
export const 投掷初速 = 15.5;
export const 投掷抬手高度 = 1.35;
export const 弹道步长 = 0.02;
export const 弹道最多步 = 260;
export const 弧线最大点 = 260;

export function 投掷速度(朝向, 俯仰, 力度 = 投掷初速) {
  const 横 = Number.isFinite(朝向) ? 朝向 : 0;
  const 纵 = Number.isFinite(俯仰) ? Math.max(-0.6, Math.min(0.9, 俯仰)) : 0;
  const 水平 = Math.cos(纵) * 力度;
  return {
    x: Math.sin(横) * 水平,
    y: Math.sin(纵) * 力度 + 2.4,
    z: Math.cos(横) * 水平
  };
}

export function 采样弹道(参数) {
  const {
    起点,
    速度,
    重力 = 投掷重力,
    步长 = 弹道步长,
    最大步 = 弹道最多步,
    地面Y = 0
  } = 参数 || {};
  if (!起点 || !速度) return [];
  const 点列 = [];
  let 上一点 = { x: 起点.x, y: 起点.y, z: 起点.z };
  for (let 步 = 0; 步 < 最大步; 步 += 1) {
    const t = 步 * 步长;
    const 当前 = {
      x: 起点.x + 速度.x * t,
      y: 起点.y + 速度.y * t - 0.5 * 重力 * t * t,
      z: 起点.z + 速度.z * t
    };
    if (当前.y <= 地面Y) {
      const 上高 = 上一点.y - 地面Y;
      const 下深 = 地面Y - 当前.y;
      const 比例 = 上高 + 下深 > 1e-6 ? 上高 / (上高 + 下深) : 1;
      点列.push({
        x: 上一点.x + (当前.x - 上一点.x) * 比例,
        y: 地面Y,
        z: 上一点.z + (当前.z - 上一点.z) * 比例
      });
      return 点列;
    }
    点列.push(当前);
    上一点 = 当前;
  }
  return 点列;
}

export function 取落点(点列) {
  return Array.isArray(点列) && 点列.length ? 点列[点列.length - 1] : null;
}

export function 大地高度(起点) {
  const 场景 = globalThis.__game?.scene;
  if (!场景 || !起点) return 0;
  let 最低 = 0;
  for (const 子 of 场景.children || []) {
    if (!子?.geometry?.boundingBox) continue;
    const 框 = 子.geometry.boundingBox;
    if (起点.x < 框.min.x || 起点.x > 框.max.x) continue;
    if (起点.z < 框.min.z || 起点.z > 框.max.z) continue;
    if (框.max.y <= 0) continue;
    最低 = Math.max(最低, 框.max.y);
  }
  return 最低;
}

export function 安装投掷弧线() {
  const 记录 = { 线: null, 标记: null, 缓冲: null, 注销: null, 点列: [] };
  const 确保对象 = (场景) => {
    if (记录.线 && 记录.线.parent === 场景) return;
    const 几何 = new THREE.BufferGeometry();
    几何.setAttribute('position', new THREE.BufferAttribute(new Float32Array(弧线最大点 * 3), 3));
    几何.setDrawRange(0, 0);
    const 线 = new THREE.Line(几何, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthTest: false }));
    线.frustumCulled = false;
    线.renderOrder = 900;
    线.visible = false;
    const 标记 = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.6, 24),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthTest: false, side: THREE.DoubleSide })
    );
    标记.rotation.x = -Math.PI / 2;
    标记.renderOrder = 901;
    标记.visible = false;
    场景.add(线);
    场景.add(标记);
    记录.线 = 线;
    记录.标记 = 标记;
    记录.缓冲 = 几何.getAttribute('position');
  };

  const 隐藏 = () => {
    if (记录.线) 记录.线.visible = false;
    if (记录.标记) 记录.标记.visible = false;
  };

  const 每帧 = () => {
    const 游戏 = globalThis.__game;
    const 世界 = globalThis.__leonidaWorld;
    if (!游戏?.scene) return;
    确保对象(游戏.scene);
    if (世界?.玩家武器?.() !== 'grenade') {
      隐藏();
      return;
    }
    const 实体 = 游戏.controllerManager?.getActiveEntity?.();
    const 位置 = 实体?.position;
    if (!位置 || !Number.isFinite(位置.x) || !Number.isFinite(位置.z)) {
      隐藏();
      return;
    }
    const 相机 = 游戏.cameraSystem?.camera ?? 游戏.camera;
    const 俯仰 = Number.isFinite(相机?.rotation?.x) ? -相机.rotation.x : 0;
    const 地面Y = Number(位置.y) || 0;
    const 起点 = { x: 位置.x, y: 地面Y + 投掷抬手高度, z: 位置.z };
    const 速度 = 投掷速度(Number(实体?.heading) || 0, 俯仰);
    const 点列 = 采样弹道({ 起点, 速度, 地面Y });
    记录.点列 = 点列;
    if (点列.length < 2) {
      隐藏();
      return;
    }
    const 数组 = 记录.缓冲.array;
    const 数量 = Math.min(点列.length, 弧线最大点);
    for (let 序 = 0; 序 < 数量; 序 += 1) {
      const 点 = 点列[序];
      数组[序 * 3] = 点.x;
      数组[序 * 3 + 1] = 点.y;
      数组[序 * 3 + 2] = 点.z;
    }
    记录.缓冲.needsUpdate = true;
    记录.线.geometry.setDrawRange(0, 数量);
    记录.线.visible = true;
    const 落点 = 取落点(点列);
    if (落点) {
      记录.标记.position.set(落点.x, 落点.y + 0.02, 落点.z);
      记录.标记.visible = true;
    }
  };

  记录.注销 = 注册每帧回调(每帧);
  return {
    点列() { return 记录.点列.map(点 => ({ ...点 })); },
    销毁() {
      记录.注销?.();
      const 场景 = 记录.线?.parent;
      if (场景 && 记录.线) 场景.remove(记录.线);
      if (场景 && 记录.标记) 场景.remove(记录.标记);
      记录.线 = null;
      记录.标记 = null;
    }
  };
}
