import * as THREE from 'three/webgpu';
import { texture } from 'three/tsl';
import { 资源地址 } from '../../../shared/domain/资源地址.js';
import {
  贴图案据,
  贴图集据,
  贴图族名表,
  图集名表,
  贴图种类名表,
  族有贴图,
  取贴图相对路径,
  取图集相对路径,
  各向异性硬上限
} from '../../../shared/domain/材质族.js';

const 加载器 = new THREE.TextureLoader();
const 贴图槽 = new Map();
const 图集槽 = new Map();
let 各向异性上限 = 各向异性硬上限;
let 已设渲染器上限 = 0;

function 十六进制转字节(串) {
  const 值 = 串.replace('#', '');
  return [parseInt(值.slice(0, 2), 16), parseInt(值.slice(2, 4), 16), parseInt(值.slice(4, 6), 16)];
}

function 默认像素(族, 种类) {
  const 据 = 贴图案据[族];
  if (种类 === '反照率') return [...十六进制转字节(据.底色调), 255];
  if (种类 === '法线') return [128, 128, 255, 255];
  if (种类 === '粗糙度') return [Math.round((据.粗糙度[0] + 据.粗糙度[1]) * 0.5 * 255), 0, 0, 255];
  if (种类 === '金属AO') return [Math.round(据.金属度 * 255), 255, 0, 255];
  return [128, 0, 0, 255];
}

function 可过滤采样(纹理) {
  return !(纹理.magFilter === THREE.NearestFilter && 纹理.minFilter === THREE.NearestFilter);
}

function 统一采样描述(纹理, 环绕) {
  纹理.wrapS = 纹理.wrapT = 环绕;
  纹理.magFilter = THREE.LinearFilter;
  纹理.minFilter = THREE.LinearMipmapLinearFilter;
  纹理.generateMipmaps = true;
  return 纹理;
}

function 调好纹理(纹理, 颜色空间, 环绕) {
  纹理.colorSpace = 颜色空间;
  统一采样描述(纹理, 环绕);
  纹理.anisotropy = 各向异性上限;
  纹理.needsUpdate = true;
  return 纹理;
}

export function 设置材质库各向异性上限(上限) {
  const 目标 = Math.max(1, Math.min(各向异性硬上限, Math.floor(Number(上限) || 各向异性硬上限)));
  各向异性上限 = 目标;
  for (const 槽 of 贴图槽.values()) 槽.纹理.anisotropy = 目标;
  for (const 槽 of 图集槽.values()) 槽.纹理.anisotropy = 目标;
  return 目标;
}

export function 设置材质库渲染器上限(渲染器) {
  const 上限 = Math.floor(Number(渲染器?.capabilities?.getMaxAnisotropy?.()) || 0);
  if (上限 === 已设渲染器上限) return 各向异性上限;
  已设渲染器上限 = 上限;
  return 设置材质库各向异性上限(上限);
}

export function 取材质库各向异性上限() {
  return 各向异性上限;
}

function 建槽(族, 种类) {
  const 键 = `${族}/${种类}`;
  const 已有 = 贴图槽.get(键);
  if (已有) return 已有;
  const 占位 = new THREE.DataTexture(new Uint8Array(默认像素(族, 种类)), 1, 1, THREE.RGBAFormat);
  占位.colorSpace = 种类 === '反照率' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  统一采样描述(占位, THREE.RepeatWrapping);
  占位.needsUpdate = true;
  const 槽 = { 族, 种类, 纹理: 占位, 占位, 节点们: [], 就绪: false, 失败: false };
  贴图槽.set(键, 槽);
  if (!族有贴图(族, 种类) || typeof document === 'undefined') {
    槽.就绪 = true;
    return 槽;
  }
  加载器.load(
    资源地址(取贴图相对路径(族, 种类)),
    (贴图) => {
      const 真正 = 调好纹理(贴图, 种类 === '反照率' ? THREE.SRGBColorSpace : THREE.NoColorSpace, THREE.RepeatWrapping);
      for (const 节点 of 槽.节点们) 节点.value = 真正;
      占位.dispose();
      槽.纹理 = 真正;
      槽.就绪 = true;
    },
    undefined,
    () => {
      槽.失败 = true;
      console.warn(`[材质库] 贴图加载失败，保持族平均色回退：${取贴图相对路径(族, 种类)}`);
    }
  );
  return 槽;
}

export function 取材质库贴图(族, 种类) {
  return 建槽(族, 种类).纹理;
}

export function 取族贴图节点(族, 种类, 坐标) {
  const 槽 = 建槽(族, 种类);
  const 节点 = texture(槽.纹理, 坐标);
  节点.name = `材质贴图_${族}_${种类}`;
  槽.节点们.push(节点);
  return 节点;
}

function 建图集槽(图集) {
  const 已有 = 图集槽.get(图集);
  if (已有) return 已有;
  const 占位 = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, THREE.RGBAFormat);
  占位.colorSpace = THREE.SRGBColorSpace;
  统一采样描述(占位, THREE.ClampToEdgeWrapping);
  占位.needsUpdate = true;
  const 槽 = { 图集, 纹理: 占位, 占位, 节点们: [], 就绪: false, 失败: false };
  图集槽.set(图集, 槽);
  if (typeof document === 'undefined') {
    槽.就绪 = true;
    return 槽;
  }
  加载器.load(
    资源地址(取图集相对路径(图集)),
    (贴图) => {
      const 真正 = 调好纹理(贴图, THREE.SRGBColorSpace, THREE.ClampToEdgeWrapping);
      for (const 节点 of 槽.节点们) 节点.value = 真正;
      占位.dispose();
      槽.纹理 = 真正;
      槽.就绪 = true;
    },
    undefined,
    () => {
      槽.失败 = true;
      console.warn(`[材质库] 图集加载失败，保持纯白回退：${取图集相对路径(图集)}`);
    }
  );
  return 槽;
}

export function 取图集贴图(图集) {
  return 建图集槽(图集).纹理;
}

export function 取图集节点(图集, 坐标) {
  const 槽 = 建图集槽(图集);
  const 节点 = texture(槽.纹理, 坐标);
  节点.name = `材质图集_${图集}`;
  槽.节点们.push(节点);
  return 节点;
}

export function 预载材质库(族列表 = 贴图族名表) {
  for (const 族 of 族列表) for (const 种类 of 贴图种类名表) if (族有贴图(族, 种类)) 建槽(族, 种类);
  for (const 图集 of 图集名表) 建图集槽(图集);
}

export function 材质库统计() {
  const 项 = [...贴图槽.values()];
  const 集 = [...图集槽.values()];
  return {
    贴图数: 项.length,
    图集数: 集.length,
    就绪: 项.filter((槽) => 槽.就绪).length + 集.filter((槽) => 槽.就绪).length,
    失败: 项.filter((槽) => 槽.失败).length + 集.filter((槽) => 槽.失败).length,
    占位可过滤: [...项, ...集].every((槽) => 可过滤采样(槽.占位)),
    各向异性: 各向异性上限,
    族数: 贴图族名表.length,
    图集条目数: 图集名表.map((名) => ({ 图集: 名, 条目: 贴图集据[名].条目.length }))
  };
}

export function 材质库失败表() {
  const 失败 = [];
  for (const 槽 of 贴图槽.values()) if (槽.失败) 失败.push(`${槽.族}/${槽.种类}`);
  for (const 槽 of 图集槽.values()) if (槽.失败) 失败.push(`图集/${槽.图集}`);
  return 失败;
}

export function 释放材质库() {
  for (const 槽 of 贴图槽.values()) {
    槽.节点们.length = 0;
    槽.纹理.dispose();
    if (槽.纹理 !== 槽.占位) 槽.占位.dispose();
  }
  for (const 槽 of 图集槽.values()) {
    槽.节点们.length = 0;
    槽.纹理.dispose();
    if (槽.纹理 !== 槽.占位) 槽.占位.dispose();
  }
  贴图槽.clear();
  图集槽.clear();
  已设渲染器上限 = 0;
}
