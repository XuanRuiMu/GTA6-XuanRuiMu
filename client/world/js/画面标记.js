import * as THREE from 'three/webgpu';
import { 注册每帧回调 } from './帧回调.js';
import { 地图兴趣点列表, 已收集收藏集合, 兴趣点已收集 } from './地图兴趣点.js';
import { 地图类别定义 } from './地图筛选.js';
import { 取文本 } from '../../locales/index.js';

export const 画面标记上限 = 6;
export const 画面标记半径 = 220;
export const 画面标记高度 = 1.9;

const 类别字形 = { 任务: '⚑', 商店: '◎', 玩法: '●', 收藏: '◆', 发现: '●' };

export function 取画面标记(点列, 位置, 选项 = {}) {
  const 上限 = Number.isFinite(选项.上限) ? 选项.上限 : 画面标记上限;
  const 半径 = Number.isFinite(选项.半径) ? 选项.半径 : 画面标记半径;
  if (!Array.isArray(点列) || !位置) return [];
  const 结果 = [];
  const 已占位 = new Set();
  for (const 点 of 点列) {
    if (!点 || !Number.isFinite(点.x) || !Number.isFinite(点.z)) continue;
    const 距离 = Math.hypot(点.x - 位置.x, 点.z - 位置.z);
    if (距离 > 半径) continue;
    const 占位 = `${Math.round(点.x)}:${Math.round(点.z)}`;
    if (已占位.has(占位)) continue;
    已占位.add(占位);
    结果.push({ x: 点.x, z: 点.z, 类别: 点.类别, id: 点.id, 距离 });
  }
  结果.sort((甲, 乙) => 甲.距离 - 乙.距离);
  return 结果.slice(0, 上限);
}

const 屏幕边距 = 0.06;

export function 投影到屏幕(坐标, 相机, 宽, 高) {
  if (!相机 || !coordinate有效(坐标)) return null;
  if (!相机.matrixWorldInverse) return null;
  const 世界点 = new THREE.Vector3(坐标.x, 坐标.y, 坐标.z);
  const 相机点 = 世界点.clone().applyMatrix4(相机.matrixWorldInverse);
  if (相机点.z >= -0.2) return null;
  const 向量 = 世界点.project(相机);
  if (!Number.isFinite(向量.x) || !Number.isFinite(向量.y)) return null;
  if (Math.abs(向量.x) > 1 + 屏幕边距 || Math.abs(向量.y) > 1 + 屏幕边距) return null;
  return { x: (向量.x * 0.5 + 0.5) * 宽, y: (-向量.y * 0.5 + 0.5) * 高, z: 向量.z };
}

function coordinate有效(坐标) {
  return Boolean(坐标) && Number.isFinite(坐标.x) && Number.isFinite(坐标.y) && Number.isFinite(坐标.z);
}

export function 安装画面标记() {
  let 容器 = null;
  const 池 = [];
  let 注销 = null;

  const 建容器 = () => {
    if (容器) return;
    容器 = document.createElement('div');
    容器.id = 'world-markers';
    document.body.appendChild(容器);
    for (let 序 = 0; 序 < 画面标记上限; 序 += 1) {
      const 牌 = document.createElement('div');
      牌.className = 'world-marker hidden';
      const 圆 = document.createElement('span');
      圆.className = 'world-marker-dot';
      const 文 = document.createElement('span');
      文.className = 'world-marker-label';
      牌.append(圆, 文);
      容器.appendChild(牌);
      池.push({ 牌, 圆, 文 });
    }
  };

  const 每帧 = () => {
    const 游戏 = globalThis.__game;
    const 世界 = globalThis.__leonidaWorld;
    if (!游戏?.camera || typeof document === 'undefined') return;
    建容器();
    const 实体 = 游戏.controllerManager?.getActiveEntity?.();
    const 位置 = 实体?.position;
    if (!位置) {
      for (const 项 of 池) 项.牌.classList.add('hidden');
      return;
    }
    const 已收集 = 已收集收藏集合(世界?.收藏列表?.());
    const 点列 = 取画面标记(地图兴趣点列表(), 位置);
    const 宽 = window.innerWidth;
    const 高 = window.innerHeight;
    for (const [序, 项] of 池.entries()) {
      const 点 = 点列[序];
      if (!点) {
        项.牌.classList.add('hidden');
        continue;
      }
      const 屏幕 = 投影到屏幕({ x: 点.x, y: 画面标记高度, z: 点.z }, 游戏.camera, 宽, 高);
      if (!屏幕) {
        项.牌.classList.add('hidden');
        continue;
      }
      const 类别 = 地图类别定义.find(定义 => 定义.编号 === 点.类别);
      项.圆.dataset.类别 = 点.类别;
      项.圆.dataset.已收集 = String(兴趣点已收集(点, 已收集));
      项.圆.textContent = 类别字形[点.类别] || '●';
      项.文.textContent = `${取文本(类别?.标题键 || '地图.类别.任务')} ${Math.round(点.距离)}m`;
      项.牌.style.transform = `translate(-50%, -50%) translate(${屏幕.x}px, ${屏幕.y}px)`;
      项.牌.classList.remove('hidden');
    }
  };

  注销 = 注册每帧回调(每帧);
  return {
    销毁() {
      注销?.();
      容器?.remove();
      容器 = null;
      池.length = 0;
    }
  };
}
