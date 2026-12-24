import * as THREE from 'three/webgpu';
import { 开枪默认, 受击抖动 } from '../../../shared/domain/手感参数.js';
import { 取文本 } from '../../locales/index.js';
import { 世界飘字 } from './世界飘字.js';
import { 出血设置存储键, 血腥度存储键, 断肢设置存储键, 血腥度上限, 夹血腥度 } from '../../../shared/domain/血腥参数.js';
import {
  是射击档位,
  断肢等级下限,
  命中部位效果表,
  血迹参数,
  新建血迹池,
  投放血迹,
  清扫血迹,
  清空血迹,
  血迹寿命秒,
  血迹落点高度
} from '../../../shared/domain/战斗领域.js';
import { 取街道地面高度 } from './城市网格.js';
import { 武器射击施加 } from '../../../shared/domain/武器领域.js';
import { 武器表, 是武器编号 } from '../../../shared/domain/武器定义.js';
import { 命中标记样式 as 计算命中标记样式, 压制等级, 压制反馈强度 } from '../../../shared/domain/枪战模型.js';
import { 记录静默异常 } from '../../../shared/domain/静默异常.js';

const 光斑尺寸 = 128;
const 弹孔上限 = 64;
const 弹孔寿命 = 30;
const 命中标记淡出秒_待校准 = 0.35;
const 命中标记基准边长 = 34;
const 压制反馈参数 = Object.freeze({ 最低档: 2, 提示间隔秒: 1.2, 基础毫秒: 900, 增益毫秒: 600 });
const 命中部位放大 = 1.2;
const 血液粒子上限 = 42;
const 干响最小间隔 = 0.22;
const 火焰上限 = 8;
const 烟雾上限 = 14;
const 火焰时长 = 0.62;
const 烟雾时长 = 2.1;

export { 出血设置存储键, 血腥度存储键, 断肢设置存储键, 血腥度上限 };

export const 命中档位色 = Object.freeze({ 白: '#f5f2ea', 黄: '#e8c24a', 红: '#d1323f' });
export const 命中部位喷溅强度 = Object.freeze(
  Object.fromEntries(Object.entries(命中部位效果表).map(([部位, 参数]) => [部位, 参数.喷溅强度]))
);

export function 读取出血设置() {
  try {
    const 等级 = 夹血腥度(localStorage.getItem(血腥度存储键) ?? 血腥度上限);
    const 开关 = localStorage.getItem(出血设置存储键);
    const 开启 = (开关 === null || 开关 !== '0') && 等级 > 0;
    return { 开启, 等级: 开启 ? 等级 : 0, 断肢: localStorage.getItem(断肢设置存储键) !== '0' };
  } catch {
    return { 开启: true, 等级: 血腥度上限, 断肢: true };
  }
}

export function 读取出血开关() {
  return 读取出血设置().开启;
}

function 生成光斑贴图() {
  const 画布 = document.createElement('canvas');
  画布.width = 画布.height = 光斑尺寸;
  const 画笔 = 画布.getContext('2d');
  if (!画笔) return null;
  const 渐变 = 画笔.createRadialGradient(光斑尺寸 / 2, 光斑尺寸 / 2, 0, 光斑尺寸 / 2, 光斑尺寸 / 2, 光斑尺寸 / 2);
  渐变.addColorStop(0, 'rgba(255,255,236,1)');
  渐变.addColorStop(0.28, 'rgba(255,214,120,0.95)');
  渐变.addColorStop(0.62, 'rgba(255,132,32,0.42)');
  渐变.addColorStop(1, 'rgba(255,96,0,0)');
  画笔.fillStyle = 渐变;
  画笔.fillRect(0, 0, 光斑尺寸, 光斑尺寸);
  const 贴图 = new THREE.CanvasTexture(画布);
  贴图.colorSpace = THREE.SRGBColorSpace;
  return 贴图;
}

function 生成弹孔贴图() {
  const 画布 = document.createElement('canvas');
  画布.width = 画布.height = 64;
  const 画笔 = 画布.getContext('2d');
  if (!画笔) return null;
  const 渐变 = 画笔.createRadialGradient(32, 32, 0, 32, 32, 30);
  渐变.addColorStop(0, 'rgba(6,6,6,0.96)');
  渐变.addColorStop(0.42, 'rgba(18,16,14,0.9)');
  渐变.addColorStop(0.66, 'rgba(52,46,40,0.55)');
  渐变.addColorStop(1, 'rgba(70,62,54,0)');
  画笔.fillStyle = 渐变;
  画笔.beginPath();
  画笔.arc(32, 32, 30, 0, Math.PI * 2);
  画笔.fill();
  const 贴图 = new THREE.CanvasTexture(画布);
  贴图.colorSpace = THREE.SRGBColorSpace;
  return 贴图;
}

function 生成血液贴图() {
  const 画布 = document.createElement('canvas');
  画布.width = 画布.height = 64;
  const 画笔 = 画布.getContext('2d');
  if (!画笔) return null;
  const 渐变 = 画笔.createRadialGradient(32, 32, 0, 32, 32, 30);
  渐变.addColorStop(0, 'rgba(126,10,14,0.98)');
  渐变.addColorStop(0.46, 'rgba(96,6,10,0.92)');
  渐变.addColorStop(0.78, 'rgba(62,4,6,0.6)');
  渐变.addColorStop(1, 'rgba(48,2,4,0)');
  画笔.fillStyle = 渐变;
  画笔.beginPath();
  画笔.arc(32, 32, 30, 0, Math.PI * 2);
  画笔.fill();
  const 贴图 = new THREE.CanvasTexture(画布);
  贴图.colorSpace = THREE.SRGBColorSpace;
  return 贴图;
}

function 生成血迹贴图() {
  const 画布 = document.createElement('canvas');
  画布.width = 画布.height = 128;
  const 画笔 = 画布.getContext('2d');
  if (!画笔) return null;
  画笔.clearRect(0, 0, 128, 128);
  const 喷点 = (x, y, r, 透明度) => {
    const 渐变 = 画笔.createRadialGradient(x, y, 0, x, y, r);
    渐变.addColorStop(0, `rgba(88,5,8,${透明度})`);
    渐变.addColorStop(0.62, `rgba(70,4,6,${透明度 * 0.82})`);
    渐变.addColorStop(1, 'rgba(52,2,4,0)');
    画笔.fillStyle = 渐变;
    画笔.beginPath();
    画笔.arc(x, y, r, 0, Math.PI * 2);
    画笔.fill();
  };
  喷点(64, 64, 30, 0.94);
  for (let 序 = 0; 序 < 14; 序++) {
    const 角度 = Math.random() * Math.PI * 2;
    const 半径 = 18 + Math.random() * 46;
    喷点(64 + Math.cos(角度) * 半径, 64 + Math.sin(角度) * 半径, 3 + Math.random() * 9, 0.5 + Math.random() * 0.4);
  }
  const 贴图 = new THREE.CanvasTexture(画布);
  贴图.colorSpace = THREE.SRGBColorSpace;
  return 贴图;
}

const 血迹零矩阵 = new THREE.Matrix4().makeScale(0, 0, 0);
const 血迹四元 = new THREE.Quaternion();
const 血迹欧拉 = new THREE.Euler();
const 血迹矩阵 = new THREE.Matrix4();
const 血迹标尺 = new THREE.Vector3();
const 血迹色 = new THREE.Color();

function 建血迹层(贴图, 容量, 类别) {
  const 几何 = new THREE.PlaneGeometry(1, 1);
  if (类别 === '地面') 几何.rotateX(-Math.PI / 2);
  const 材质 = new THREE.MeshBasicMaterial({ map: 贴图, transparent: true, depthWrite: false, color: 0xffffff });
  const 网格 = new THREE.InstancedMesh(几何, 材质, Math.max(1, 容量));
  网格.name = `血迹:${类别}`;
  网格.frustumCulled = false;
  网格.renderOrder = 1;
  for (let 序 = 0; 序 < Math.max(1, 容量); 序++) {
    网格.setMatrixAt(序, 血迹零矩阵);
    网格.setColorAt(序, 血迹色.setScalar(1));
  }
  网格.instanceMatrix.needsUpdate = true;
  if (网格.instanceColor) 网格.instanceColor.needsUpdate = true;
  return 网格;
}

function 建血迹槽(容量) {
  return Array.from({ length: Math.max(0, 容量) }, () => ({ 激活: false, 位置: new THREE.Vector3(), 旋转: 0, 缩放: 1 }));
}

function 写血迹矩阵(网格, 序, 槽, 类别, 相机位置) {
  if (!槽.激活) return;
  const 角 = 类别 === '墙面' && 相机位置 ? Math.atan2(相机位置.x - 槽.位置.x, 相机位置.z - 槽.位置.z) : 槽.旋转;
  血迹欧拉.set(0, 角, 0);
  血迹四元.setFromEuler(血迹欧拉);
  血迹矩阵.compose(槽.位置, 血迹四元, 血迹标尺.setScalar(槽.缩放));
  网格.setMatrixAt(序, 血迹矩阵);
}

function 生成命中标记() {
  const 层 = document.createElement('div');
  层.id = '命中标记';
  层.setAttribute('aria-hidden', 'true');
  层.style.cssText = `position:fixed;left:50%;top:50%;width:${命中标记基准边长}px;height:${命中标记基准边长}px;margin:${-命中标记基准边长 / 2}px 0 0 ${-命中标记基准边长 / 2}px;pointer-events:none;opacity:0;z-index:10;transition:none;`;
  const 线 = [
    'left:0;top:12px;width:9px;height:2px;transform:rotate(45deg);transform-origin:right center;',
    'right:0;top:12px;width:9px;height:2px;transform:rotate(-45deg);transform-origin:left center;',
    'left:0;bottom:12px;width:9px;height:2px;transform:rotate(-45deg);transform-origin:right center;',
    'right:0;bottom:12px;width:9px;height:2px;transform:rotate(45deg);transform-origin:left center;'
  ];
  for (const 样式 of 线) {
    const 段 = document.createElement('span');
    段.style.cssText = 'position:absolute;background:var(--HUD-白金);box-shadow:0 0 3px var(--外观-影-12);' + 样式;
    层.appendChild(段);
  }
  document.body.appendChild(层);
  return 层;
}

function 生成红边图层() {
  const 层 = document.createElement('div');
  层.id = '受击红边';
  层.setAttribute('aria-hidden', 'true');
  层.style.cssText = 'position:fixed;inset:0;pointer-events:none;opacity:0;z-index:9;background:radial-gradient(ellipse at center,transparent 42%,color-mix(in srgb,var(--外观-面-102) 16%,transparent) 66%,color-mix(in srgb,var(--外观-面-102) 82%,transparent) 100%);transition:none;';
  document.body.appendChild(层);
  return 层;
}

function 部位偏移(区域) {
  switch (区域) {
    case '前': return { 前: 1.9, 侧: 0 };
    case '后': return { 前: -1.9, 侧: 0 };
    case '左': return { 前: 0, 侧: -0.86 };
    case '右': return { 前: 0, 侧: 0.86 };
    default: return { 前: 0, 侧: 0 };
  }
}

class 射击反馈 {
  constructor({ 场景, 相机系统, 控制器, 音频 }) {
    this.场景 = 场景;
    this.相机系统 = 相机系统;
    this.控制器 = 控制器;
    this.音频 = 音频;
    this.组 = new THREE.Group();
    this.组.name = '射击反馈';
    场景.add(this.组);
    const 贴图 = 生成光斑贴图();
    this.火光 = [];
    for (let i = 0; i < 4; i++) {
      const 精灵 = new THREE.Sprite(new THREE.SpriteMaterial({ map: 贴图, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, color: 0xffe3a8 }));
      精灵.scale.setScalar(0.001);
      精灵.visible = false;
      this.组.add(精灵);
      this.火光.push({ 精灵, 起始: -1, 时长: 0, 基准: 0.4 });
    }
    this.闪光 = new THREE.PointLight(0xffc06a, 0, 16, 2);
    this.闪光.position.set(0, -100, 0);
    this.组.add(this.闪光);
    this.火光起始 = -1;
    this.火光时长 = 0.06;
    this.火花 = [];
    for (let i = 0; i < 14; i++) {
      const 精灵 = new THREE.Sprite(new THREE.SpriteMaterial({ map: 贴图, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, color: 0xffb066 }));
      精灵.scale.setScalar(0.001);
      精灵.visible = false;
      this.组.add(精灵);
      this.火花.push({ 精灵, 起始: -1, 时长: 0, 速度: new THREE.Vector3(), 原点: new THREE.Vector3() });
    }
    this.弹孔 = [];
    const 弹孔贴图 = 生成弹孔贴图();
    for (let i = 0; i < 弹孔上限; i++) {
      const 精灵 = new THREE.Sprite(new THREE.SpriteMaterial({ map: 弹孔贴图, transparent: true, depthWrite: false, opacity: 0, color: 0xffffff }));
      精灵.scale.setScalar(0.13);
      精灵.visible = false;
      精灵.renderOrder = 2;
      this.组.add(精灵);
      this.弹孔.push({ 精灵, 起始: -1 });
    }
    this.弹孔序号 = 0;
    this.命中标记图 = null;
    this.命中标记起始 = -1;
    this.命中标记保持秒 = 0;
    this.压制提示时刻 = -Infinity;
    const 弹壳材质 = new THREE.MeshStandardMaterial({ color: 0xc9a227, metalness: 0.92, roughness: 0.34, emissive: 0x2a1a00 });
    const 弹壳几何 = new THREE.CylinderGeometry(0.011, 0.013, 0.052, 6);
    this.弹壳 = [];
    for (let i = 0; i < 10; i++) {
      const 网格 = new THREE.Mesh(弹壳几何, 弹壳材质);
      网格.visible = false;
      网格.frustumCulled = true;
      this.组.add(网格);
      this.弹壳.push({ 网格, 速度: new THREE.Vector3(), 角速: new THREE.Vector3(), 起始: -1, 存活: 0, 落地: 0 });
    }
    this.弹壳序号 = 0;
    const 血液贴图 = 生成血液贴图();
    this.血液 = [];
    for (let i = 0; i < 血液粒子上限; i++) {
      const 精灵 = new THREE.Sprite(new THREE.SpriteMaterial({ map: 血液贴图, transparent: true, depthWrite: false, opacity: 0, color: 0xffffff }));
      精灵.scale.setScalar(0.001);
      精灵.visible = false;
      this.组.add(精灵);
      this.血液.push({ 精灵, 起始: -1, 时长: 0, 速度: new THREE.Vector3() });
    }
    const 血迹贴图 = 生成血迹贴图();
    this.血迹池 = 新建血迹池(血迹参数.地面上限, 血迹参数.墙面上限);
    this.地面血迹槽 = 建血迹槽(血迹参数.地面上限);
    this.墙面血迹槽 = 建血迹槽(血迹参数.墙面上限);
    this.地面血迹层 = 建血迹层(血迹贴图, 血迹参数.地面上限, '地面');
    this.墙面血迹层 = 建血迹层(血迹贴图, 血迹参数.墙面上限, '墙面');
    this.组.add(this.地面血迹层);
    this.组.add(this.墙面血迹层);
    this.地面高度源 = 取街道地面高度;
    this.火焰 = [];
    for (let i = 0; i < 火焰上限; i++) {
      const 精灵 = new THREE.Sprite(new THREE.SpriteMaterial({ map: 贴图, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, color: 0xffa447 }));
      精灵.scale.setScalar(0.001);
      精灵.visible = false;
      this.组.add(精灵);
      this.火焰.push({ 精灵, 起始: -1 });
    }
    this.火焰序号 = 0;
    this.烟雾 = [];
    for (let i = 0; i < 烟雾上限; i++) {
      const 精灵 = new THREE.Sprite(new THREE.SpriteMaterial({ map: 贴图, depthWrite: false, transparent: true, opacity: 0, color: 0x2c2b29 }));
      精灵.scale.setScalar(0.001);
      精灵.visible = false;
      this.组.add(精灵);
      this.烟雾.push({ 精灵, 起始: -1, 速度: new THREE.Vector3(), 基准: 1 });
    }
    this.烟雾序号 = 0;
    this.干响时刻 = -Infinity;
    this.血液设置 = 读取出血设置();
    this.监听出血设置 = (事件) => {
      const 详情 = 事件?.detail ?? {};
      const 等级 = 夹血腥度(详情.等级 ?? 血腥度上限);
      const 开启 = 详情.开启 !== false && 等级 > 0;
      this.血液设置 = { 开启, 等级: 开启 ? 等级 : 0, 断肢: 详情.断肢 !== false };
      if (!开启) this.清除血迹();
    };
    if (typeof window !== 'undefined') window.addEventListener?.('leonida:gore', this.监听出血设置);
    if (!this.血液设置.开启) this.清除血迹();
    this.时钟 = 0;
    this.红边 = null;
    this.红边起始 = -1;
    this.临时点 = new THREE.Vector3();
    this.临时方向 = new THREE.Vector3();
    this.命中点 = new THREE.Vector3();
  }

  开火(实体, 施加) {
    if (!实体?.position) return;
    const 朝向 = Number.isFinite(实体.heading) ? 实体.heading : 0;
    const 前 = this.临时方向.set(Math.sin(朝向), 0, Math.cos(朝向));
    const 右 = this.临时点.set(Math.cos(朝向), 0, -Math.sin(朝向));
    const 枪口 = new THREE.Vector3(
      实体.position.x + 前.x * 0.72 + 右.x * 0.22,
      实体.position.y + (实体.type === 'car' ? 1.05 : 1.38),
      实体.position.z + 前.z * 0.72 + 右.z * 0.22
    );
    const 表现 = this.射击表现(施加);
    this.点火光(枪口, 表现.火光缩放);
    this.抛弹壳(枪口, 前, 右, Math.max(0, Number(实体.position.y) || 0));
    this.音频?.弹壳(枪口);
    this.相机系统?.震动(表现.后坐峰值, 表现.后坐秒);
  }

  取武器编号() {
    const 编号 = globalThis.__leonidaWorld?.快照?.self?.weapon;
    return typeof 编号 === 'string' && 编号.length > 0 ? 编号 : '';
  }

  取瞄准() {
    return globalThis.__leonidaWorld?.快照?.self?.姿态?.瞄准 === true;
  }

  取施加(施加) {
    if (是射击档位(施加?.档位) && Number.isFinite(施加?.后坐峰值)) return 施加;
    const 编号 = this.取武器编号();
    return 是武器编号(编号) ? 武器射击施加(武器表[编号], { 正在瞄准: this.取瞄准() }) : null;
  }

  射击表现(施加) {
    const 生效 = this.取施加(施加);
    const 火光缩放 = 生效 ? Math.max(0.55, 0.72 + 生效.伤害倍率 * 0.22 + 生效.后坐峰值 * 1.6) : 1;
    return {
      档位: 生效?.档位 ?? null,
      后坐峰值: 生效 && 生效.后坐峰值 > 0 ? 生效.后坐峰值 : 开枪默认.抖动峰值,
      后坐秒: 生效 && 生效.后坐秒 > 0 ? 生效.后坐秒 : 开枪默认.抖动秒,
      火光缩放
    };
  }

  落点(点, 命中, 部位 = '躯干', 可断肢 = false) {
    if (!点 || ![点.x, 点.y, 点.z].every(Number.isFinite)) return;
    if (命中 === '玩家' || 命中 === '警察' || 命中 === '敌人' || 命中 === '行人') {
      this.血液喷溅(点, 命中部位喷溅强度[部位] ?? 1);
      if (可断肢 === true) this.断肢喷发(点);
      return;
    }
    this.命中火花(点);
    if (命中 === '掩体' || 命中 === '地面' || 命中 === '载具' || 命中 === '街车' || 命中 === '空') this.留弹孔(点);
  }

  留弹孔(点) {
    const 槽 = this.弹孔[this.弹孔序号++ % this.弹孔.length];
    槽.精灵.position.set(点.x, 点.y, 点.z);
    槽.精灵.material.opacity = 0.92;
    槽.精灵.visible = true;
    槽.精灵.scale.setScalar(0.11 + Math.random() * 0.03);
    槽.起始 = this.时钟;
  }

  命中标记(档位 = '白', 部位 = '躯干') {
    if (!this.命中标记图) this.命中标记图 = 生成命中标记();
    if (!this.命中标记图) return;
    const 色 = 命中档位色[档位] ?? 命中档位色.白;
    for (const 段 of this.命中标记图.children) 段.style.background = 色;
    this.命中标记图.style.transform = 部位 === '头' ? `scale(${命中部位放大})` : '';
    this.命中标记图.style.opacity = '1';
    this.命中标记保持秒 = 0;
    this.命中标记起始 = this.时钟;
    if (档位 === '黄') 世界飘字(取文本('HUD.命中.倒地'), { 位置: '上方', 强调: false, 时长毫秒: 1400 });
  }

  命中模型(伤害, 部位 = '躯干', 击杀 = false, 档位 = '白') {
    const 样式 = 计算命中标记样式(伤害, 部位, 击杀);
    this.命中标记(档位, 部位);
    if (!this.命中标记图) return 样式;
    this.命中标记图.style.transform = `scale(${样式.缩放})`;
    this.命中标记图.style.opacity = String(样式.不透明度);
    this.命中标记保持秒 = 样式.亮起秒;
    return 样式;
  }

  压制反馈(压制值) {
    const 等级 = 压制等级(压制值);
    if (等级 < 压制反馈参数.最低档) return 等级;
    if (this.时钟 - this.压制提示时刻 < 压制反馈参数.提示间隔秒) return 等级;
    this.压制提示时刻 = this.时钟;
    const 强度 = 压制反馈强度(压制值);
    世界飘字(取文本('战斗.压制.压制中'), { 位置: '上方', 强调: false, 时长毫秒: Math.round(压制反馈参数.基础毫秒 + 压制反馈参数.增益毫秒 * 强度) });
    return 等级;
  }

  点火光(位置, 缩放 = 1) {
    const 空闲 = this.火光.find(槽 => 槽.起始 < 0) ?? this.火光[0];
    const 基础 = (0.42 + Math.random() * 0.2) * Math.max(0.5, 缩放);
    空闲.精灵.position.copy(位置);
    空闲.基准 = 基础;
    空闲.精灵.scale.setScalar(基础);
    空闲.精灵.material.opacity = 1;
    空闲.精灵.material.rotation = Math.random() * Math.PI;
    空闲.精灵.visible = true;
    空闲.起始 = this.时钟;
    空闲.时长 = 开枪默认.火光秒;
    this.闪光.position.copy(位置);
    this.闪光.intensity = 95;
    this.火光起始 = this.时钟;
    this.火光时长 = 开枪默认.火光秒;
  }

  抛弹壳(枪口, 前, 右, 地面Y = 0) {
    const 槽 = this.弹壳[this.弹壳序号++ % this.弹壳.length];
    槽.网格.position.copy(枪口);
    槽.网格.visible = true;
    槽.速度.set(
      右.x * (2.0 + Math.random() * 0.9) + 前.x * 0.5,
      2.1 + Math.random() * 0.7,
      右.z * (2.0 + Math.random() * 0.9) + 前.z * 0.5
    );
    槽.角速.set(Math.random() * 26 - 13, Math.random() * 26 - 13, Math.random() * 26 - 13);
    槽.起始 = this.时钟;
    槽.存活 = 开枪默认.弹壳寿命;
    槽.落地 = 0;
    槽.地面 = Number.isFinite(地面Y) ? Math.max(0, 地面Y) : 0;
  }

  命中火花(位置) {
    if (!位置) return;
    const 原点 = this.命中点.set(位置.x, 位置.y, 位置.z);
    let 发出 = 0;
    for (const 槽 of this.火花) {
      if (发出 >= 7) break;
      if (槽.起始 >= 0 && this.时钟 - 槽.起始 < 槽.时长) continue;
      槽.原点.copy(原点);
      槽.精灵.position.copy(原点);
      槽.精灵.visible = true;
      槽.精灵.material.opacity = 1;
      槽.精灵.scale.setScalar(0.16 + Math.random() * 0.16);
      槽.速度.set(Math.random() * 4 - 2, 1.2 + Math.random() * 3.4, Math.random() * 4 - 2);
      槽.起始 = this.时钟;
      槽.时长 = 0.22 + Math.random() * 0.16;
      发出++;
    }
  }

  红闪() {
    if (!this.红边) this.红边 = 生成红边图层();
    this.红边起始 = this.时钟;
  }

  受击() {
    this.红闪();
    this.相机系统?.震动(受击抖动.抖动峰值, 受击抖动.抖动秒);
  }

  血液喷溅(位置, 强度 = 1) {
    if (!this.血液设置.开启 || !位置) return;
    const 原点 = this.临时点.set(位置.x, 位置.y, 位置.z);
    const 档位 = this.血液设置.等级;
    const 基数 = 3 + 档位 * 2;
    const 发出 = Math.max(1, Math.round((基数 + Math.random() * (1 + 档位)) * Math.max(0.35, 强度)));
    let 计 = 0;
    for (const 槽 of this.血液) {
      if (计 >= 发出) break;
      if (槽.起始 >= 0 && this.时钟 - 槽.起始 < 槽.时长) continue;
      槽.精灵.position.copy(原点);
      槽.精灵.visible = true;
      槽.精灵.material.opacity = 0.94;
      槽.精灵.scale.setScalar((0.08 + Math.random() * 0.1) * (0.7 + 档位 * 0.15));
      槽.速度.set(Math.random() * 2.4 - 1.2, 0.6 + Math.random() * 1.8, Math.random() * 2.4 - 1.2);
      槽.起始 = this.时钟;
      槽.时长 = 0.3 + Math.random() * 0.26;
      计++;
    }
    this.留血迹(位置);
  }

  断肢喷发(位置) {
    if (!this.血液设置.开启 || !this.血液设置.断肢 || !位置) return;
    if (this.血液设置.等级 < 断肢等级下限) return;
    const 原点 = this.临时点.set(位置.x, 位置.y, 位置.z);
    for (const 槽 of this.血液) {
      槽.精灵.position.copy(原点);
      槽.精灵.visible = true;
      槽.精灵.material.opacity = 0.98;
      槽.精灵.scale.setScalar(0.16 + Math.random() * 0.16);
      槽.速度.set(Math.random() * 5 - 2.5, 1.2 + Math.random() * 3.2, Math.random() * 5 - 2.5);
      槽.起始 = this.时钟;
      槽.时长 = 0.45 + Math.random() * 0.3;
    }
    this.留血迹(位置);
    if (位置.y >= 血迹参数.墙面最低高度米) this.留血迹(位置, '墙面');
  }

  设置地面高度源(源) {
    this.地面高度源 = typeof 源 === 'function' ? 源 : null;
  }

  在室内() {
    const 自己 = globalThis.__leonidaWorld?.快照?.self;
    return Boolean(自己?.室内) || 自己?.本地模式 === '室内';
  }

  取地面高度(x, z) {
    if (![x, z].every(Number.isFinite)) return null;
    try {
      const 高 = this.地面高度源(x, z);
      return Number.isFinite(高) ? 高 : null;
    } catch {
      return null;
    }
  }

  留血迹(位置, 类别 = '地面') {
    if (!this.血液设置.开启 || !位置) return false;
    if (this.在室内()) return false;
    const 槽表 = 类别 === '墙面' ? this.墙面血迹槽 : this.地面血迹槽;
    const 层 = 类别 === '墙面' ? this.墙面血迹层 : this.地面血迹层;
    if (!槽表?.length || !层) return false;
    let 落点Y = null;
    if (类别 === '墙面') {
      落点Y = Number.isFinite(位置.y) && 位置.y >= 血迹参数.墙面最低高度米 ? 位置.y : null;
    } else {
      落点Y = 血迹落点高度({ 命中Y: 位置.y, 地面高度: this.取地面高度(位置.x, 位置.z) });
    }
    if (落点Y === null) return false;
    const 投放 = 投放血迹(this.血迹池, 类别, this.时钟);
    if (!投放.投放) return false;
    const 槽 = 槽表[投放.槽位];
    if (!槽) return false;
    if (类别 === '墙面') {
      槽.位置.set(位置.x, Math.max(0.2, 落点Y), 位置.z);
      槽.旋转 = 0;
      槽.缩放 = 0.32 + Math.random() * 0.26;
    } else {
      槽.位置.set(位置.x + (Math.random() - 0.5) * 0.6, 落点Y + 0.02, 位置.z + (Math.random() - 0.5) * 0.6);
      槽.旋转 = Math.random() * Math.PI * 2;
      槽.缩放 = 0.55 + Math.random() * 0.6;
    }
    槽.激活 = true;
    写血迹矩阵(层, 投放.槽位, 槽, 类别, this.相机系统?.相机?.position ?? null);
    层.setColorAt(投放.槽位, 血迹色.setScalar(1));
    层.instanceMatrix.needsUpdate = true;
    if (层.instanceColor) 层.instanceColor.needsUpdate = true;
    return true;
  }

  刷新血迹(层, 槽表, 时刻表, 类别) {
    if (!层 || !槽表 || !Array.isArray(时刻表)) return;
    const 寿命 = Math.max(0.5, 血迹寿命秒(类别, this.血液设置.等级));
    let 矩阵变 = false;
    for (let 序 = 0; 序 < 槽表.length; 序++) {
      const 槽 = 槽表[序];
      const 起始 = 时刻表[序];
      if (!(起始 >= 0) || this.时钟 - 起始 >= 寿命) {
        if (槽.激活) {
          槽.激活 = false;
          层.setMatrixAt(序, 血迹零矩阵);
          矩阵变 = true;
        }
        continue;
      }
      const 比例 = Math.max(0, Math.min(1, (this.时钟 - 起始) / 寿命));
      层.setColorAt(序, 血迹色.setScalar(0.4 + 0.6 * (1 - 比例)));
    }
    if (矩阵变) 层.instanceMatrix.needsUpdate = true;
    if (层.instanceColor) 层.instanceColor.needsUpdate = true;
  }

  清除血迹() {
    清空血迹(this.血迹池);
    const 层表 = [[this.地面血迹层, this.地面血迹槽], [this.墙面血迹层, this.墙面血迹槽]];
    for (const [层, 槽表] of 层表) {
      if (!层 || !槽表) continue;
      for (let 序 = 0; 序 < 槽表.length; 序++) {
        槽表[序].激活 = false;
        层.setMatrixAt(序, 血迹零矩阵);
      }
      层.instanceMatrix.needsUpdate = true;
    }
  }

  干响(实体) {
    if (this.时钟 - this.干响时刻 < 干响最小间隔) return;
    this.干响时刻 = this.时钟;
    this.播放干响音(实体);
  }

  播放干响音(实体) {
    const 上下文 = this.音频?.context;
    if (!上下文 || 上下文.state !== 'running') return;
    try {
      const 起点 = 上下文.currentTime;
      const 位置 = 实体?.position;
      const 距离 = 位置 && this.相机系统?.相机?.position ? this.相机系统.相机.position.distanceTo(位置) : 0;
      const 音量 = Math.max(0.05, Math.min(0.2, 0.2 - 距离 * 0.002));
      for (const [偏移, 频率] of [[0, 1720], [0.058, 860]]) {
        const 振荡 = 上下文.createOscillator();
        const 增益 = 上下文.createGain();
        振荡.type = 'square';
        振荡.frequency.value = 频率;
        增益.gain.setValueAtTime(0.0001, 起点 + 偏移);
        增益.gain.exponentialRampToValueAtTime(音量, 起点 + 偏移 + 0.004);
        增益.gain.exponentialRampToValueAtTime(0.0001, 起点 + 偏移 + 0.042);
        振荡.connect(增益).connect(上下文.destination);
        振荡.start(起点 + 偏移);
        振荡.stop(起点 + 偏移 + 0.06);
      }
    } catch (错误) { 记录静默异常('射击', '枪声合成失败', 错误, { 频控: 120 }); }
  }

  车辆受损(信息) {
    if (!信息?.位置) return;
    const 强度 = Number(信息.强度) || 0;
    const 前向 = Number.isFinite(信息.朝向) ? 信息.朝向 : 0;
    const 偏移 = 部位偏移(信息.区域);
    const 点 = this.临时方向.set(
      信息.位置.x + Math.sin(前向) * 偏移.前 + Math.cos(前向) * 偏移.侧,
      信息.位置.y + 0.78,
      信息.位置.z + Math.cos(前向) * 偏移.前 - Math.sin(前向) * 偏移.侧
    );
    this.命中火花(点);
    if (强度 >= 0.18) this.起烟(点, 强度);
    if (信息.等级 === '重损' || 信息.等级 === '报废') this.起烟(点, Math.min(1, 强度 + 0.4));
  }

  爆炸(位置) {
    if (!位置 || ![位置.x, 位置.y, 位置.z].every(Number.isFinite)) return;
    const 原点 = new THREE.Vector3(位置.x, 位置.y, 位置.z);
    for (let 计 = 0; 计 < 6; 计++) {
      const 槽 = this.火焰[this.火焰序号++ % this.火焰.length];
      槽.精灵.position.copy(原点);
      槽.精灵.position.x += (Math.random() - 0.5) * 1.6;
      槽.精灵.position.y += Math.random() * 0.9;
      槽.精灵.position.z += (Math.random() - 0.5) * 1.6;
      槽.精灵.visible = true;
      槽.精灵.material.opacity = 1;
      槽.精灵.scale.setScalar(1.4 + Math.random() * 1.6);
      槽.起始 = this.时钟 + 计 * 0.02;
    }
    for (let 计 = 0; 计 < 10; 计++) this.起烟(原点, 1);
    for (const 槽 of this.火花) {
      槽.原点.copy(原点);
      槽.精灵.position.copy(原点);
      槽.精灵.visible = true;
      槽.精灵.material.opacity = 1;
      槽.精灵.scale.setScalar(0.2 + Math.random() * 0.22);
      槽.速度.set(Math.random() * 12 - 6, 3 + Math.random() * 7, Math.random() * 12 - 6);
      槽.起始 = this.时钟;
      槽.时长 = 0.4 + Math.random() * 0.3;
    }
    this.闪光.position.copy(原点);
    this.闪光.position.y += 1;
    this.闪光.intensity = 320;
    this.火光起始 = this.时钟;
    this.火光时长 = 0.3;
    if (typeof this.相机系统?.震动分级 === 'function') this.相机系统.震动分级('爆炸', 1);
    else this.相机系统?.震动?.(0.42, 0.55);
  }

  起烟(位置, 强度) {
    if (!this.烟雾.length) return;
    const 槽 = this.烟雾[this.烟雾序号++ % this.烟雾.length];
    槽.精灵.position.copy(位置);
    槽.精灵.position.x += (Math.random() - 0.5) * 1.2;
    槽.精灵.position.z += (Math.random() - 0.5) * 1.2;
    槽.精灵.visible = true;
    槽.精灵.material.opacity = 0.34 + Math.min(0.3, Math.max(0, 强度) * 0.3);
    槽.基准 = 0.9 + Math.random() * 0.9;
    槽.精灵.scale.setScalar(槽.基准);
    槽.速度.set((Math.random() - 0.5) * 0.7, 0.7 + Math.random() * 0.9, (Math.random() - 0.5) * 0.7);
    槽.起始 = this.时钟;
  }

  每帧(dt) {
    this.时钟 += dt;
    for (const 槽 of this.火光) {
      if (槽.起始 < 0) continue;
      const 过 = this.时钟 - 槽.起始;
      if (过 >= 槽.时长) {
        槽.精灵.visible = false;
        槽.起始 = -1;
        continue;
      }
      槽.精灵.material.opacity = 1 - 过 / 槽.时长;
      槽.精灵.scale.setScalar(槽.基准 * (1 - 过 / 槽.时长 * 0.45));
    }
    if (this.火光起始 >= 0) {
      const 过 = this.时钟 - this.火光起始;
      if (过 >= this.火光时长) {
        this.闪光.intensity = 0;
        this.闪光.position.set(0, -100, 0);
        this.火光起始 = -1;
      } else {
        const 比例 = 1 - 过 / this.火光时长;
        this.闪光.intensity = 95 * 比例 * 比例;
      }
    }
    for (const 槽 of this.火花) {
      if (槽.起始 < 0) continue;
      const 过 = this.时钟 - 槽.起始;
      if (过 >= 槽.时长) {
        槽.精灵.visible = false;
        槽.起始 = -1;
        continue;
      }
      槽.速度.y -= 9.8 * dt;
      槽.精灵.position.addScaledVector(槽.速度, dt);
      槽.精灵.material.opacity = 1 - 过 / 槽.时长;
    }
    for (const 槽 of this.弹壳) {
      if (槽.起始 < 0) continue;
      const 过 = this.时钟 - 槽.起始;
      if (过 >= 槽.存活) {
        槽.网格.visible = false;
        槽.起始 = -1;
        continue;
      }
      if (槽.落地 > 0.28) {
        槽.速度.multiplyScalar(1 - Math.min(1, dt * 6));
        槽.角速.multiplyScalar(1 - Math.min(1, dt * 6));
      }
      槽.速度.y -= 9.8 * dt;
      槽.网格.position.addScaledVector(槽.速度, dt);
      槽.网格.rotation.x += 槽.角速.x * dt;
      槽.网格.rotation.y += 槽.角速.y * dt;
      槽.网格.rotation.z += 槽.角速.z * dt;
      const 地面 = 槽.地面;
      if (槽.网格.position.y <= 地面 + 0.03) {
        槽.网格.position.y = 地面 + 0.03;
        if (槽.速度.y < 0) 槽.速度.y = -槽.速度.y * 0.34;
        槽.速度.x *= 0.62;
        槽.速度.z *= 0.62;
        槽.角速.multiplyScalar(0.5);
        槽.落地 += dt;
      }
      槽.网格.visible = 过 < 槽.存活 - 0.02 * 槽.存活;
    }
    for (const 槽 of this.弹孔) {
      if (槽.起始 < 0) continue;
      const 过 = this.时钟 - 槽.起始;
      if (过 >= 弹孔寿命) {
        槽.精灵.visible = false;
        槽.起始 = -1;
        continue;
      }
      if (过 > 弹孔寿命 - 3) 槽.精灵.material.opacity = 0.92 * (弹孔寿命 - 过) / 3;
    }
    if (this.命中标记图 && this.命中标记起始 >= 0) {
      const 过 = this.时钟 - this.命中标记起始;
      const 保持秒 = this.命中标记保持秒 > 0 ? this.命中标记保持秒 : 命中标记淡出秒_待校准;
      if (过 >= 保持秒) {
        this.命中标记图.style.opacity = '0';
        this.命中标记起始 = -1;
      } else {
        this.命中标记图.style.opacity = String(1 - 过 / 保持秒);
      }
    }
    if (this.红边) {
      if (this.红边起始 < 0) {
        if (this.红边.style.opacity !== '0') this.红边.style.opacity = '0';
      } else {
        const 过 = this.时钟 - this.红边起始;
        const 时长 = 0.34;
        if (过 >= 时长) {
          this.红边.style.opacity = '0';
          this.红边起始 = -1;
        } else {
          this.红边.style.opacity = String(1 - 过 / 时长);
        }
      }
    }
    for (const 槽 of this.血液) {
      if (槽.起始 < 0) continue;
      const 过 = this.时钟 - 槽.起始;
      if (过 >= 槽.时长) {
        槽.精灵.visible = false;
        槽.起始 = -1;
        continue;
      }
      槽.速度.y -= 9.8 * dt;
      槽.精灵.position.addScaledVector(槽.速度, dt);
      槽.精灵.material.opacity = 0.94 * (1 - 过 / 槽.时长);
    }
    清扫血迹(this.血迹池, this.时钟, this.血液设置.等级);
    this.刷新血迹(this.地面血迹层, this.地面血迹槽, this.血迹池.地面, '地面');
    this.刷新血迹(this.墙面血迹层, this.墙面血迹槽, this.血迹池.墙面, '墙面');
    for (const 槽 of this.火焰) {
      if (槽.起始 < 0) continue;
      const 过 = this.时钟 - 槽.起始;
      if (过 < 0) continue;
      if (过 >= 火焰时长) {
        槽.精灵.visible = false;
        槽.起始 = -1;
        continue;
      }
      const 比例 = 过 / 火焰时长;
      槽.精灵.material.opacity = 1 - 比例;
      槽.精灵.scale.setScalar((1.4 + 比例 * 2.6) * (1 - 比例 * 0.2));
      槽.精灵.position.y += dt * 0.9;
    }
    for (const 槽 of this.烟雾) {
      if (槽.起始 < 0) continue;
      const 过 = this.时钟 - 槽.起始;
      if (过 >= 烟雾时长) {
        槽.精灵.visible = false;
        槽.起始 = -1;
        continue;
      }
      const 比例 = 过 / 烟雾时长;
      槽.精灵.position.addScaledVector(槽.速度, dt);
      槽.精灵.scale.setScalar(槽.基准 * (1 + 比例 * 1.9));
      槽.精灵.material.opacity = (1 - 比例) * 0.4;
    }
  }

  销毁() {
    this.场景.remove(this.组);
    for (const 槽 of this.火光) 槽.精灵.material.dispose();
    for (const 槽 of this.火花) 槽.精灵.material.dispose();
    for (const 槽 of this.弹孔) 槽.精灵.material.dispose();
    for (const 槽 of this.弹壳) 槽.网格.geometry.dispose();
    for (const 槽 of this.血液) 槽.精灵.material.dispose();
    for (const 槽 of this.火焰) 槽.精灵.material.dispose();
    for (const 槽 of this.烟雾) 槽.精灵.material.dispose();
    for (const 层 of [this.地面血迹层, this.墙面血迹层]) {
      if (!层) continue;
      层.geometry?.dispose?.();
      层.material?.map?.dispose?.();
      层.material?.dispose?.();
    }
    if (typeof window !== 'undefined') window.removeEventListener?.('leonida:gore', this.监听出血设置);
    this.组.traverse(节点 => {
      if (节点.isSprite) 节点.material.map?.dispose();
      if (节点.isMaterial) 节点.dispose();
      if (节点.isMesh) 节点.material?.dispose?.();
    });
    this.红边?.remove();
    this.红边 = null;
    this.命中标记图?.remove();
    this.命中标记图 = null;
  }
}

export { 射击反馈 };
