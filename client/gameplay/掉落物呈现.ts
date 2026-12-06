import * as THREE from 'three/webgpu';
import { 注册每帧回调 } from '../world/js/帧回调.js';
import { 取文本 } from '../locales/index.js';
import { 物品名称键 } from '../../shared/domain/物品定义.js';
import { 世界交互按键 } from '../world/js/按键配置.js';

export type 掉落物视图 = { id: string; 物品id: string; 数量: number; x: number; z: number; 到期: number };

export type 掉落物配置 = {
  拾取(掉落id: string): void;
  取玩家位置(): { x: number; z: number } | null;
};

const 提示来源 = '掉落物';
const 提示半径 = 3;
const 提示优先级 = 38;
const 标记高度 = 0.34;

export class 掉落物呈现 {
  private 场景: THREE.Scene | null = null;
  private readonly 组 = new THREE.Group();
  private readonly 标记表 = new Map<string, THREE.Group>();
  private 列表: 掉落物视图[] = [];
  private 最近: 掉落物视图 | null = null;
  private 提示签名 = '';
  private 已销毁 = false;
  private readonly 配置: 掉落物配置;
  private readonly 注销帧: () => void;

  constructor(配置: 掉落物配置) {
    this.配置 = 配置;
    this.组.name = '掉落物';
    this.注销帧 = 注册每帧回调((_dt: number, 现在: number) => this.帧(现在));
    if (typeof window !== 'undefined') window.addEventListener('leonida:world-action', this.世界动作);
  }

  更新(列表: readonly 掉落物视图[]): void {
    this.列表 = 列表.filter(项 => typeof 项.id === 'string' && 项.id.length > 0 && Number.isFinite(项.x) && Number.isFinite(项.z)).map(项 => ({ ...项 }));
    this.同步();
  }

  销毁(): void {
    this.已销毁 = true;
    this.注销帧();
    if (typeof window !== 'undefined') {
      window.removeEventListener('leonida:world-action', this.世界动作);
      if (this.提示签名) window.dispatchEvent(new CustomEvent('leonida:world-hint', { detail: { 来源: 提示来源, 提示: null } }));
    }
    for (const id of [...this.标记表.keys()]) this.移除标记(id);
    this.组.removeFromParent();
    this.场景 = null;
    this.提示签名 = '';
    this.最近 = null;
  }

  private readonly 世界动作 = (事件: Event): void => {
    if ((事件 as CustomEvent<{ 来源?: unknown }>).detail?.来源 !== 提示来源) return;
    const 最近 = this.最近;
    if (!最近) return;
    this.配置.拾取(最近.id);
  };

  private 挂场景(): void {
    const 场景 = (window as unknown as { __game?: { scene?: THREE.Scene } }).__game?.scene;
    if (!场景) return;
    this.场景 = 场景;
    场景.add(this.组);
  }

  private 同步(): void {
    if (!this.场景) this.挂场景();
    if (!this.场景) return;
    const 现有 = new Set(this.列表.map(项 => 项.id));
    for (const id of [...this.标记表.keys()]) if (!现有.has(id)) this.移除标记(id);
    for (const 视图 of this.列表) {
      const 标记 = this.标记表.get(视图.id);
      if (标记) { 标记.position.x = 视图.x; 标记.position.z = 视图.z; continue; }
      this.建标记(视图);
    }
  }

  private 建标记(视图: 掉落物视图): void {
    const 组 = new THREE.Group();
    组.name = `掉落物-${视图.id}`;
    const 材质 = new THREE.MeshStandardMaterial({ color: 0xf2d16b, emissive: 0x6b5518, emissiveIntensity: 0.85, metalness: 0.2, roughness: 0.5 });
    const 环 = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 18), 材质);
    环.name = '掉落光环';
    const 箱 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), 材质);
    箱.name = '掉落箱';
    箱.position.y = 0.16;
    组.add(环, 箱);
    组.position.set(视图.x, 标记高度, 视图.z);
    this.组.add(组);
    this.标记表.set(视图.id, 组);
  }

  private 移除标记(id: string): void {
    const 标记 = this.标记表.get(id);
    if (!标记) return;
    this.标记表.delete(id);
    标记.traverse((节点) => {
      if (!(节点 instanceof THREE.Mesh)) return;
      节点.geometry.dispose();
      const 材质 = 节点.material;
      if (Array.isArray(材质)) for (const 项 of 材质) 项.dispose();
      else 材质.dispose();
    });
    this.组.remove(标记);
  }

  private 帧(现在: number): void {
    if (this.已销毁) return;
    if (!this.场景) this.挂场景();
    if (!this.场景) return;
    if (this.标记表.size > 0) {
      const 相位 = 现在 / 640;
      for (const [id, 标记] of this.标记表) {
        标记.position.y = 标记高度 + Math.sin(相位 + id.length) * 0.035;
        标记.rotation.y += 0.012;
      }
    }
    const 玩家 = this.配置.取玩家位置();
    let 最近: 掉落物视图 | null = null;
    let 最近距离 = Number.POSITIVE_INFINITY;
    if (玩家) {
      for (const 项 of this.列表) {
        const 距离 = Math.hypot(项.x - 玩家.x, 项.z - 玩家.z);
        if (距离 <= 提示半径 && 距离 < 最近距离) { 最近 = 项; 最近距离 = 距离; }
      }
    }
    this.最近 = 最近;
    const 签名 = 最近 ? 最近.id : '';
    if (签名 === this.提示签名) return;
    this.提示签名 = 签名;
    const 提示 = 最近
      ? { 文本: 取文本('物品.提示.拾取').replace('{名称}', 取文本(物品名称键(最近.物品id))), 按键: 世界交互按键.交互, 优先级: 提示优先级, 距离: 最近距离 }
      : null;
    window.dispatchEvent(new CustomEvent('leonida:world-hint', { detail: { 来源: 提示来源, 提示 } }));
  }
}
