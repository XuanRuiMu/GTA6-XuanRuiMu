import * as THREE from 'three/webgpu';
import { 商店目录 } from '../../../shared/domain/经济领域.js';
import { 商店表 } from '../../../shared/domain/商店实体.js';
import { 取载具规格 } from '../../../shared/domain/车库领域.js';
import { 取文本 } from '../../locales/index.js';
import { 注册每帧回调 } from './帧回调.js';
import * as 意图 from '../../input/意图.js';

export const 储物参数 = Object.freeze({
  格数上限: 6,
  单格件数上限: 12,
  件数上限: 72,
  互动半径: 4.5,
  开盖弧度: Math.PI * 0.42,
  开盖速度: 3.4,
  来源: '容量与半径为我们自己的可玩参数，非原游戏数值'
});

export const 皮卡停放点 = Object.freeze({
  x: 商店表.BianLiDian.x + 9,
  z: 商店表.BianLiDian.z + 1.4,
  朝向: Math.PI * 0.5
});

export const 初始货物 = Object.freeze({ food: 6, armor: 1, pistolAmmo: 8 });

export function 合法物品(物品id) {
  return typeof 物品id === 'string' && Object.hasOwn(商店目录, 物品id);
}

export function 物品名称(物品id) {
  const 条目 = 商店目录[物品id];
  if (!条目) return 物品id;
  const 文本 = 取文本(条目.titleKey);
  return 文本 || 物品id;
}

export class 车斗储物 {
  物件 = new Map();

  constructor(初始) {
    if (初始 && typeof 初始 === 'object') {
      for (const [物品id, 件数] of Object.entries(初始)) this.存入(物品id, 件数);
    }
  }

  get 总件数() {
    let 总 = 0;
    for (const 数 of this.物件.values()) 总 += 数;
    return 总;
  }

  get 格数() {
    return this.物件.size;
  }

  件数(物品id) {
    return this.物件.get(物品id) ?? 0;
  }

  存入(物品id, 件数 = 1) {
    const 数 = Math.floor(Number(件数));
    if (!合法物品(物品id)) return { ok: false, 原因: 取文本('车斗.拒绝.未知物品'), 件数: this.件数(物品id) };
    if (!Number.isFinite(数) || 数 <= 0) return { ok: false, 原因: 取文本('车斗.拒绝.件数非法'), 件数: this.件数(物品id) };
    const 已有 = this.件数(物品id);
    if (已有 === 0 && this.格数 >= 储物参数.格数上限) return { ok: false, 原因: 取文本('车斗.拒绝.超出格数'), 件数: 已有 };
    if (已有 + 数 > 储物参数.单格件数上限) return { ok: false, 原因: 取文本('车斗.拒绝.超出单格'), 件数: 已有 };
    if (this.总件数 + 数 > 储物参数.件数上限) return { ok: false, 原因: 取文本('车斗.拒绝.超出总数'), 件数: 已有 };
    this.物件.set(物品id, 已有 + 数);
    return { ok: true, 件数: 已有 + 数 };
  }

  取出(物品id, 件数 = 1) {
    const 数 = Math.floor(Number(件数));
    if (!合法物品(物品id)) return { ok: false, 原因: 取文本('车斗.拒绝.未知物品'), 件数: this.件数(物品id) };
    if (!Number.isFinite(数) || 数 <= 0) return { ok: false, 原因: 取文本('车斗.拒绝.件数非法'), 件数: this.件数(物品id) };
    const 已有 = this.件数(物品id);
    if (已有 < 数) return { ok: false, 原因: 取文本('车斗.拒绝.数量不足'), 件数: 已有 };
    if (已有 === 数) this.物件.delete(物品id);
    else this.物件.set(物品id, 已有 - 数);
    return { ok: true, 件数: this.件数(物品id) };
  }

  列表() {
    return [...this.物件.entries()]
      .filter(([, 数]) => 数 > 0)
      .map(([id, 数]) => ({ id, 名称: 物品名称(id), 件数: 数, 名称键: 商店目录[id]?.titleKey ?? id }))
      .sort((甲, 乙) => 乙.件数 - 甲.件数 || 甲.id.localeCompare(乙.id));
  }

  行文本() {
    const 列 = this.列表();
    if (列.length === 0) return [取文本('车斗.空')];
    return 列.map(项 => 取文本('车斗.行').replace('{名}', 项.名称).replace('{数}', String(项.件数)));
  }

  容量文本() {
    return 取文本('车斗.容量')
      .replace('{已用}', String(this.总件数))
      .replace('{上限}', String(储物参数.件数上限))
      .replace('{格}', String(this.格数))
      .replace('{格上限}', String(储物参数.格数上限));
  }
}

export function 车斗提示文本(距离, 已开) {
  if (!Number.isFinite(距离) || 距离 > 储物参数.互动半径) return '';
  return 已开 ? 取文本('车斗.关闭提示') : 取文本('车斗.打开提示');
}

function 建箱(长, 宽, 高, 材质, 名称) {
  const 网格 = new THREE.Mesh(new THREE.BoxGeometry(长, 高, 宽), 材质);
  网格.name = 名称;
  return 网格;
}

export function 建皮卡() {
  const 组 = new THREE.Group();
  组.name = '皮卡车';
  const 车漆 = new THREE.MeshStandardMaterial({ color: 0x2f6ba8, metalness: 0.45, roughness: 0.42 });
  const 深漆 = new THREE.MeshStandardMaterial({ color: 0x1d2733, metalness: 0.5, roughness: 0.5 });
  const 玻璃 = new THREE.MeshStandardMaterial({ color: 0x17222e, metalness: 0.7, roughness: 0.15 });
  const 橡胶 = new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.9, metalness: 0.06 });
  const 木箱 = new THREE.MeshStandardMaterial({ color: 0x8a6642, roughness: 0.88 });
  const 车架 = 建箱(1.98, 5.2, 0.34, 深漆, '皮卡底盘');
  车架.position.y = 0.66;
  组.add(车架);
  const 驾驶室 = 建箱(1.92, 1.9, 0.86, 车漆, '皮卡驾驶室');
  驾驶室.position.set(0, 1.26, 1.5);
  组.add(驾驶室);
  const 车头 = 建箱(1.9, 1.5, 0.5, 车漆, '皮卡车头');
  车头.position.set(0, 0.84, 1.9);
  组.add(车头);
  const 前挡 = 建箱(1.78, 0.08, 0.62, 玻璃, '皮卡前挡');
  前挡.position.set(0, 1.34, 2.42);
  前挡.rotation.x = -0.1;
  组.add(前挡);
  for (const 侧 of [-1, 1]) {
    const 侧窗 = 建箱(0.06, 1.5, 0.52, 玻璃, '皮卡侧窗');
    侧窗.position.set(侧 * 0.97, 1.38, 1.5);
    组.add(侧窗);
    const 大灯 = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.08), new THREE.MeshStandardMaterial({ color: 0xfff3c8, emissive: 0xfff0b8, emissiveIntensity: 0.8, roughness: 0.4 }));
    大灯.name = '皮卡大灯';
    大灯.position.set(侧 * 0.62, 0.9, 2.66);
    组.add(大灯);
    const 挡板 = 建箱(0.12, 2.5, 0.5, 车漆, '皮卡货斗侧板');
    挡板.position.set(侧 * 0.95, 1.06, -0.95);
    组.add(挡板);
  }
  const 前隔板 = 建箱(1.92, 0.12, 0.5, 车漆, '皮卡货斗前隔板');
  前隔板.position.set(0, 1.06, 0.3);
  组.add(前隔板);
  const 货斗底 = 建箱(1.9, 2.44, 0.08, 深漆, '皮卡货斗底板');
  货斗底.position.set(0, 0.86, -0.95);
  组.add(货斗底);
  const 铰链 = new THREE.Group();
  铰链.name = '皮卡后斗铰链';
  铰链.position.set(0, 0.9, -2.18);
  const 后斗盖 = 建箱(1.9, 0.12, 0.56, 车漆, '皮卡后斗盖');
  后斗盖.position.set(0, 0, 0.28);
  铰链.add(后斗盖);
  组.add(铰链);
  const 货物 = new THREE.Group();
  货物.name = '皮卡货物';
  货物.visible = false;
  const 箱参数 = [
    [0.62, 0.62, 0.4, -0.45, -0.5],
    [0.5, 0.48, 0.32, 0.42, -0.62],
    [0.44, 0.44, 0.3, -0.3, -1.5]
  ];
  for (const [长, 宽, 高, x, z] of 箱参数) {
    const 箱 = 建箱(长, 宽, 高, 木箱, '皮卡货箱');
    箱.position.set(x, 0.86 + 高 * 0.5 + 0.06, z);
    箱.rotation.y = 0.3;
    货物.add(箱);
  }
  const 油桶 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.5, 12), new THREE.MeshStandardMaterial({ color: 0xb4462f, roughness: 0.7 }));
  油桶.name = '皮卡油桶';
  油桶.position.set(0.5, 1.16, -1.4);
  货物.add(油桶);
  组.add(货物);
  for (const 纵 of [-1, 1]) {
    for (const 横 of [-1, 1]) {
      const 轮 = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 14), 橡胶);
      轮.name = '皮卡车轮';
      轮.rotation.z = Math.PI * 0.5;
      轮.position.set(横 * 1.02, 0.42, 纵 * 1.62);
      组.add(轮);
    }
  }
  const 储物 = new 车斗储物(初始货物);
  return { 组, 铰链, 货物, 储物 };
}

export function 安装载具储物(配置) {
  const 场景 = 配置?.场景;
  const 取玩家位置 = 配置?.取玩家位置;
  if (!场景 || typeof 取玩家位置 !== 'function') {
    return { 组: new THREE.Group(), 储物: new 车斗储物(初始货物), 打开: false, 提示文本: () => '', 开关() {}, 刷新() {}, 当前载具编号: () => null, 销毁() {} };
  }
  const 取最近载具 = typeof 配置?.取最近载具 === 'function' ? 配置.取最近载具 : null;
  const 开合变化 = typeof 配置?.开合变化 === 'function' ? 配置.开合变化 : null;
  const 取背包 = typeof 配置?.取背包 === 'function' ? 配置.取背包 : null;
  const 放入回调 = typeof 配置?.放入 === 'function' ? 配置.放入 : null;
  const 取出回调 = typeof 配置?.取出 === 'function' ? 配置.取出 : null;
  let 当前载具 = null;
  const { 组, 铰链, 货物, 储物 } = 建皮卡();
  组.position.set(皮卡停放点.x, 0, 皮卡停放点.z);
  组.rotation.y = 皮卡停放点.朝向;
  场景.add(组);

  let 已打开 = false;
  let 盖角 = 0;
  let 可见提示 = '';

  const 建节点 = (标签, id, className) => {
    const 节点 = document.createElement(标签);
    节点.id = id;
    if (className) 节点.className = className;
    return 节点;
  };

  const 提示 = 建节点('div', 'truck-bed-prompt', 'truck-bed-prompt');
  Object.assign(提示.style, { position: 'fixed', left: '50%', bottom: '27%', transform: 'translateX(-50%)', padding: '7px 14px', borderRadius: '999px', background: 'rgba(8,12,18,0.72)', border: '1px solid rgba(200,214,230,0.22)', color: '#f4f8ff', fontFamily: 'system-ui, sans-serif', fontSize: '15px', fontWeight: '650', pointerEvents: 'none', zIndex: '59', display: 'none' });
  提示.dataset.truckPrompt = '1';

  const 面板 = 建节点('div', 'truck-bed-panel', 'truck-bed-panel');
  Object.assign(面板.style, { position: 'fixed', right: '26px', top: '50%', transform: 'translateY(-50%)', minWidth: '236px', padding: '12px 14px', borderRadius: '10px', background: 'rgba(10,14,20,0.82)', border: '1px solid rgba(255,255,255,0.16)', color: '#f4f8ff', fontFamily: 'system-ui, sans-serif', zIndex: '59', pointerEvents: 'none', display: 'none' });
  面板.dataset.truckPanel = '1';
  const 标题 = 建节点('div', 'truck-bed-title');
  标题.dataset.truckTitle = '1';
  Object.assign(标题.style, { fontSize: '14px', fontWeight: '800', letterSpacing: '0.06em', marginBottom: '6px' });
  const 列表 = 建节点('div', 'truck-bed-items');
  列表.dataset.truckItems = '1';
  Object.assign(列表.style, { display: 'flex', flexDirection: 'column', gap: '3px', fontSize: '13px', lineHeight: '1.5' });
  const 容量 = 建节点('div', 'truck-bed-caption');
  容量.dataset.truckCaption = '1';
  Object.assign(容量.style, { marginTop: '7px', paddingTop: '6px', borderTop: '1px solid rgba(255,255,255,0.12)', fontSize: '11px', color: '#9fb2c6' });
  const 说明 = 建节点('div', 'truck-bed-note');
  说明.dataset.truckNote = '1';
  Object.assign(说明.style, { marginTop: '3px', fontSize: '10px', color: '#7f8fa3' });
  const 服务区 = 建节点('div', 'truck-bed-actions');
  服务区.dataset.truckActions = '1';
  Object.assign(服务区.style, { marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px', pointerEvents: 'auto' });
  面板.append(标题, 列表, 容量, 服务区, 说明);

  if (typeof document !== 'undefined' && document.body) document.body.append(提示, 面板);

  const 建行 = (文字, 按钮们) => {
    const 行 = document.createElement('div');
    行.dataset.truckRow = '1';
    Object.assign(行.style, { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' });
    const 名 = document.createElement('span');
    名.textContent = 文字;
    行.appendChild(名);
    for (const 定义 of 按钮们) {
      const 按钮 = document.createElement('button');
      按钮.type = 'button';
      按钮.textContent = 定义.文字;
      Object.assign(按钮.style, { border: '1px solid rgba(255,255,255,0.18)', background: 'rgba(255,255,255,0.08)', color: '#eaf2ff', borderRadius: '6px', padding: '1px 7px', fontSize: '11px', cursor: 'pointer' });
      按钮.addEventListener('click', 定义.点击);
      行.appendChild(按钮);
    }
    return 行;
  };

  const 刷新面板 = () => {
    const 载具 = 当前载具;
    const 快照 = 载具 && 载具.储物 ? 载具.储物 : null;
    标题.textContent = 快照 ? 取文本(取载具规格(载具.variant).名称键) : 取文本('车斗.标题');
    列表.replaceChildren();
    服务区.replaceChildren();
    if (快照) {
      const 槽们 = Array.isArray(快照.槽) ? 快照.槽 : [];
      if (槽们.length === 0) {
        const 空 = document.createElement('div');
        空.dataset.truckRow = '1';
        空.textContent = 取文本('车斗.空');
        列表.appendChild(空);
      }
      for (const 项 of 槽们) {
        if (!Array.isArray(项) || typeof 项[0] !== 'string') continue;
        const 数量 = Math.floor(Number(项[1]));
        if (!Number.isFinite(数量) || 数量 <= 0) continue;
        列表.appendChild(建行(取文本('车斗.行').replace('{名}', 物品名称(项[0])).replace('{数}', String(数量)), [
          { 文字: 取文本('车斗.取出一件'), 点击: () => 取出回调?.(载具.id, 项[0], 1) },
          { 文字: 取文本('车斗.全部取出'), 点击: () => 取出回调?.(载具.id, 项[0], 数量) }
        ]));
      }
      容量.textContent = 取文本('车斗.容量').replace('{已用}', String(快照.总件数 ?? 0)).replace('{上限}', String(快照.件数上限 ?? 0)).replace('{格}', String(快照.已用格 ?? 0)).replace('{格上限}', String(快照.格子上限 ?? 0));
      说明.textContent = 取文本('车斗.交互提示');
      const 背包 = 取背包 ? 取背包() : [];
      for (const 项 of 背包) {
        if (!项 || typeof 项.物品id !== 'string') continue;
        const 数量 = Math.floor(Number(项.数量));
        if (!Number.isFinite(数量) || 数量 <= 0) continue;
        服务区.appendChild(建行(取文本('车斗.背包行').replace('{名}', 物品名称(项.物品id)).replace('{数}', String(数量)), [
          { 文字: 取文本('车斗.存入一件'), 点击: () => 放入回调?.(载具.id, 项.物品id, 1) },
          { 文字: 取文本('车斗.全部存入'), 点击: () => 放入回调?.(载具.id, 项.物品id, 数量) }
        ]));
      }
      return;
    }
    for (const 行 of 储物.行文本()) {
      const 项 = document.createElement('div');
      项.dataset.truckRow = '1';
      项.textContent = 行;
      列表.appendChild(项);
    }
    容量.textContent = 储物.容量文本();
    说明.textContent = 取文本('车斗.暂未下发');
  };

  const 设开合 = (开) => {
    if (已打开 === 开) return;
    已打开 = 开;
    货物.visible = 开;
    面板.style.display = 开 ? 'block' : 'none';
    if (开) 刷新面板();
    开合变化?.(开, 开 ? 当前载具?.id ?? null : null);
  };

  const 处理按键 = (事件) => {
    if (事件.type !== 'keydown' || !意图.是按下(事件, '后备箱')) return;
    if (!可见提示) return;
    设开合(!已打开);
  };

  let 注销帧 = null;
  const 每帧 = (dt) => {
    const 位置 = 取玩家位置();
    if (!位置) return;
    当前载具 = 取最近载具 ? 取最近载具() : null;
    const 锚点 = 当前载具 && 当前载具.position ? 当前载具.position : 组.position;
    const 距离 = Math.hypot(位置.x - 锚点.x, 位置.z - 锚点.z);
    const 快照 = 当前载具 && 当前载具.储物 ? 当前载具.储物 : null;
    const 规格 = 当前载具 && 当前载具.储物规格 ? 当前载具.储物规格 : null;
    let 文本 = 车斗提示文本(距离, 已打开);
    if (规格 && 距离 <= 储物参数.互动半径) {
      const 已用 = 快照 ? Number(快照.总件数) || 0 : 0;
      文本 = 取文本(已打开 ? '载具储物.关闭提示' : '载具储物.打开提示').replace('{车型}', 取文本(取载具规格(当前载具.variant).名称键)).replace('{件数}', String(已用)).replace('{上限}', String(规格.件数上限 ?? 0));
    }
    if (文本 !== 可见提示) {
      可见提示 = 文本;
      提示.textContent = 文本;
      提示.style.display = 文本 ? 'block' : 'none';
    }
    if (!文本) 设开合(false);
    const 目标 = 已打开 ? 储物参数.开盖弧度 : 0;
    const 步 = Math.max(0, Math.min(0.2, Number.isFinite(dt) ? dt : 0)) * 储物参数.开盖速度;
    if (Math.abs(盖角 - 目标) > 0.002) {
      盖角 += Math.sign(目标 - 盖角) * Math.min(步, Math.abs(目标 - 盖角));
      铰链.rotation.x = -盖角;
    }
  };

  if (typeof window !== 'undefined') window.addEventListener('keydown', 处理按键);
  注销帧 = 注册每帧回调(每帧);

  return {
    get 打开() { return 已打开; },
    开关(开) { 设开合(Boolean(开)); },
    储物,
    组,
    提示文本() { return 可见提示; },
    刷新() { if (已打开) 刷新面板(); },
    当前载具编号() { return 当前载具?.id ?? null; },
    销毁() {
      if (typeof window !== 'undefined') window.removeEventListener('keydown', 处理按键);
      注销帧?.();
      场景.remove(组);
      提示.remove();
      面板.remove();
    }
  };
}
