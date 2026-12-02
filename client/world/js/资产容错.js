import * as THREE from 'three/webgpu';
import { 日志实例 } from '../../../shared/domain/日志.js';
import { 取文本 } from '../../locales/index.js';

const 故障键 = 'leonida.fault';
let 标识节点 = null;
let 标识签名 = '';

function 解析开关(原始) {
  if (!原始) return {};
  try {
    const 值 = JSON.parse(原始);
    return 值 && typeof 值 === 'object' && !Array.isArray(值) ? 值 : {};
  } catch {
    return {};
  }
}

function 是否启用(开关, 类别) {
  if (!Object.hasOwn(开关, 类别)) return false;
  const 值 = 开关[类别];
  if (值 === true) return true;
  if (typeof 值 === 'string') return 值.length > 0;
  if (typeof 值 === 'number') return 值 > 0;
  return false;
}

function 有效类目(开关) {
  return Object.keys(开关).filter(键 => 是否启用(开关, 键));
}

function 读会话开关() {
  try {
    return 解析开关(globalThis.sessionStorage?.getItem(故障键));
  } catch {
    return {};
  }
}

function 迁移遗留开关() {
  let 原始 = null;
  try {
    原始 = globalThis.localStorage?.getItem(故障键);
  } catch {
    原始 = null;
  }
  if (!原始) return {};
  const 开关 = 解析开关(原始);
  try {
    globalThis.sessionStorage?.setItem(故障键, JSON.stringify(开关));
    globalThis.localStorage?.removeItem(故障键);
  } catch {}
  if (有效类目(开关).length > 0) {
    日志实例().警告('资产', '发现遗留故障开关，已清理并迁移到会话存储', { 键: 故障键, 类目: 有效类目(开关) });
  }
  return 开关;
}

export function 更新故障标识(开关 = 读取故障开关()) {
  if (typeof document === 'undefined' || !document.body) return null;
  const 类目 = 有效类目(开关);
  const 签名 = 类目.join('|');
  if (签名 === 标识签名 && 标识节点 && 标识节点.isConnected) return 标识节点;
  标识签名 = 签名;
  if (类目.length === 0) {
    if (标识节点) 标识节点.remove();
    标识节点 = null;
    return null;
  }
  if (!标识节点 || !标识节点.isConnected) {
    标识节点 = document.createElement('div');
    标识节点.id = 'fault-injection-badge';
    标识节点.dataset.faultBadge = '1';
    Object.assign(标识节点.style, {
      position: 'fixed',
      right: '14px',
      bottom: '14px',
      zIndex: '120',
      display: 'flex',
      flexDirection: 'column',
      gap: '2px',
      padding: '6px 12px',
      borderRadius: '8px',
      background: 'rgba(64,46,4,0.92)',
      border: '1px solid #f0c040',
      color: '#ffe9a8',
      fontFamily: 'system-ui, sans-serif',
      lineHeight: '1.35',
      pointerEvents: 'none',
      boxShadow: '0 4px 14px rgba(0,0,0,0.45)'
    });
    document.body.appendChild(标识节点);
  }
  标识节点.textContent = '';
  const 标题 = document.createElement('strong');
  标题.dataset.faultTitle = '1';
  标题.style.fontSize = '12px';
  标题.style.letterSpacing = '0.08em';
  标题.textContent = 取文本('故障.注入中') || '故障注入中';
  const 明细 = document.createElement('span');
  明细.dataset.faultKinds = '1';
  明细.style.fontSize = '11px';
  明细.textContent = (取文本('故障.类目') || '已开启：{类目}').replace('{类目}', 类目.join('、'));
  标识节点.append(标题, 明细);
  return 标识节点;
}

export function 读取故障开关() {
  let 开关 = 读会话开关();
  if (有效类目(开关).length === 0) 开关 = 迁移遗留开关();
  if (有效类目(开关).length > 0) 更新故障标识(开关);
  return 开关;
}

export function 启动自清故障开关() {
  return 读取故障开关();
}

export function 设置故障开关(开关) {
  const 值 = 开关 && typeof 开关 === 'object' && !Array.isArray(开关) ? 开关 : {};
  try {
    globalThis.sessionStorage?.setItem(故障键, JSON.stringify(值));
    globalThis.localStorage?.removeItem(故障键);
  } catch {}
  更新故障标识(值);
  return 值;
}

export function 清除故障开关() {
  try {
    globalThis.sessionStorage?.removeItem(故障键);
    globalThis.localStorage?.removeItem(故障键);
  } catch {}
  更新故障标识({});
}

export function 命中故障(类别) {
  return 是否启用(读取故障开关(), 类别);
}

export async function 容错加载({ 名称, 模块 = '资产', 加载, 造占位, 强制失败 = false }) {
  try {
    if (强制失败) throw new Error('注入故障');
    const 值 = await 加载();
    return { ok: true, 值, 占位: false };
  } catch (错误) {
    const 原因 = 错误 instanceof Error ? 错误.message : String(错误);
    日志实例().警告(模块, '资产加载失败改用占位', { 资产: 名称, 原因 });
    return { ok: false, 值: 造占位(), 占位: true, 原因 };
  }
}

export function 容错执行({ 名称, 模块 = '音频', 执行 }) {
  try {
    return 执行();
  } catch (错误) {
    const 原因 = 错误 instanceof Error ? 错误.message : String(错误);
    日志实例().警告(模块, '单项播放失败已跳过', { 音源: 名称, 原因 });
    return null;
  }
}

export function 占位人物(角色 = 'lucia') {
  const 组 = new THREE.Group();
  组.name = `占位人物:${角色}`;
  const 皮肤 = new THREE.MeshStandardMaterial({ color: 角色 === 'jason' ? 0x8a6f56 : 0xc79b7a, roughness: 0.68, metalness: 0.04 });
  const 衣着 = new THREE.MeshStandardMaterial({ color: 角色 === 'jason' ? 0x2f4a63 : 0x7a3f52, roughness: 0.8, metalness: 0.02 });
  const 躯干 = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.62, 6, 12), 衣着);
  躯干.name = '占位躯干';
  躯干.position.y = 1.06;
  组.add(躯干);
  const 头 = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), 皮肤);
  头.name = '占位头';
  头.position.y = 1.62;
  组.add(头);
  for (const 侧 of [-1, 1]) {
    const 腿 = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.42, 4, 8), 衣着);
    腿.name = '占位腿';
    腿.position.set(侧 * 0.11, 0.4, 0);
    组.add(腿);
    const 臂 = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.36, 4, 8), 皮肤);
    臂.name = '占位臂';
    臂.position.set(侧 * 0.3, 1.05, 0);
    组.add(臂);
  }
  组.traverse(节点 => {
    if (!节点.isMesh) return;
    节点.castShadow = true;
    节点.receiveShadow = true;
  });
  return 组;
}

export function 占位车辆() {
  const 容器 = new THREE.Group();
  容器.name = '占位车辆';
  const 车漆 = new THREE.MeshStandardMaterial({ color: 0x9aa4b0, roughness: 0.42, metalness: 0.55 });
  const 玻璃 = new THREE.MeshStandardMaterial({ color: 0x24303d, roughness: 0.16, metalness: 0.4 });
  const 车身 = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.7, 4.4), 车漆);
  车身.name = '占位车身';
  车身.position.y = 0.78;
  容器.add(车身);
  const 驾驶室 = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.62, 2.1), 玻璃);
  驾驶室.name = '占位驾驶室';
  驾驶室.position.set(0, 1.38, -0.15);
  容器.add(驾驶室);
  const 轮组 = [];
  const 轮材质 = new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.9, metalness: 0.08 });
  const 轮几何 = new THREE.CylinderGeometry(0.36, 0.36, 0.24, 14);
  for (const [名称, 前轮] of [['WheelFrontL', true], ['WheelFrontR', true], ['WheelRearL', false], ['WheelRearR', false]]) {
    const 节点 = new THREE.Mesh(轮几何, 轮材质);
    节点.name = 名称;
    节点.rotation.z = Math.PI * 0.5;
    const 位置 = new THREE.Vector3(名称.includes('Front') ? -1.35 : 1.35, 0.36, 名称.includes('L') ? -0.86 : 0.86);
    节点.position.copy(位置);
    容器.add(节点);
    轮组.push({ 节点, 前轮, 位置 });
  }
  容器.traverse(节点 => {
    if (!节点.isMesh) return;
    节点.castShadow = true;
    节点.receiveShadow = true;
  });
  return { 容器, 轮组 };
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => 更新故障标识());
  } else {
    更新故障标识();
  }
}
