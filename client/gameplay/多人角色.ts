import * as THREE from 'three/webgpu';
import { 角色资源实例 } from './角色资源实例.js';
import { 清洗动作 } from '../../shared/domain/角色动作.js';
import { 建执行条目 } from '../world/js/反馈执行器.js';
import { 概念车锚点, 取座位锚点, 规范化座位 } from '../../shared/domain/载具锚点.js';

type 编排详情 = { payload?: Record<string, unknown>; actorId?: string; targetId?: string; 到达毫秒?: number };
type 远端编排 = { 片段: string; 起手毫秒: number; 结束毫秒: number; 相位: number };

const 最大角色数 = 31;
const 可见距离 = 220;
const 颜色 = { lucia: 0xf45a9d, jason: 0x62d6d1 };
const 身体材质表 = Object.freeze({
  lucia: new THREE.MeshStandardNodeMaterial({ color: 颜色.lucia, roughness: 0.72 }),
  jason: new THREE.MeshStandardNodeMaterial({ color: 颜色.jason, roughness: 0.72 })
});
const 头部材质 = new THREE.MeshStandardNodeMaterial({ color: 0xd9a47c, roughness: 0.85 });
type 玩家 = { id: string; displayName?: unknown; position?: { x?: number; y?: number; z?: number }; heading?: number; character?: unknown; vehicleId?: unknown; vehicleSeat?: unknown; alive?: boolean; action?: unknown; actionSpeed?: unknown };
type 角色 = { group: THREE.Group; body: THREE.Mesh; head: THREE.Mesh; label: THREE.Sprite; target: THREE.Vector3; heading: number; character: string; labelTexture: THREE.CanvasTexture; 资源: 角色资源实例; 速度: number; 已加载: boolean };

export class 多人角色 {
  private readonly 场景: THREE.Scene;
  private readonly 角色池: 角色[] = [];
  private readonly 角色映射 = new Map<string, 角色>();
  private readonly 使用中 = new Set<number>();
  private readonly 几何 = new THREE.CapsuleGeometry(0.34, 0.8, 3, 6);
  private readonly 头部几何 = new THREE.SphereGeometry(0.23, 8, 6);
  private readonly 相机位置 = new THREE.Vector3();
  private readonly 目标向量 = new THREE.Vector3();
private readonly 挥手 = (event: Event) => {
    const id = (event as CustomEvent<string>).detail;
    const role = this.角色映射.get(id);
    role?.资源.挥手();
  };
   private readonly 编排 = new Map<string, 远端编排>();
  private readonly 动作启动 = (event: Event) => {
    const 详情 = (event as CustomEvent<编排详情>).detail;
    if (!详情 || !详情.payload) return;
    const 条目 = 建执行条目(详情.payload, Number(详情.到达毫秒) || 0, { actorId: 详情.actorId, targetId: 详情.targetId });
    if (!条目 || !条目.片段) return;
    if (!this.角色映射.has(条目.发起者)) return;
    this.编排.set(条目.发起者, { 片段: 条目.片段, 起手毫秒: 条目.起手毫秒, 结束毫秒: 条目.结束毫秒, 相位: 0 });
  };
  private readonly 动作结算 = (event: Event) => {
    const 详情 = (event as CustomEvent<编排详情>).detail;
    if (详情?.payload?.结果 !== '取消' || typeof 详情.actorId !== 'string') return;
    this.编排.delete(详情.actorId);
  };
   constructor(场景: THREE.Scene) {
    this.场景 = 场景;
    window.addEventListener('leonida:remote-wave', this.挥手);
    window.addEventListener('leonida:action-started', this.动作启动);
    window.addEventListener('leonida:action-resolved', this.动作结算);
    for (let index = 0; index < 最大角色数; index++) {
      const group = new THREE.Group();
      const 资源 = new 角色资源实例();
      const material = 身体材质表.lucia;
      const body = new THREE.Mesh(this.几何, material);
      body.position.y = 0.85;
      const head = new THREE.Mesh(this.头部几何, 头部材质);
      head.position.y = 1.62;
      const labelTexture = this.创建标签('PLAYER');
      const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTexture, transparent: true, depthTest: false }));
      label.position.y = 2.15;
      label.scale.set(2.8, 0.7, 1);
      group.add(body, head, label, 资源.root);
      group.visible = false;
      场景.add(group);
      this.角色池.push({ group, body, head, label, labelTexture, 资源, 速度: 0, 已加载: false, target: new THREE.Vector3(), heading: 0, character: 'lucia' });
    }
  }
  更新(玩家列表: unknown[], 自己ID: string, 相机: THREE.Camera, dt: number): void {
    const 有效 = new Set<string>();
    相机.getWorldPosition(this.相机位置);
    for (const raw of 玩家列表) {
      if (!raw || typeof raw !== 'object') continue;
      const player = raw as 玩家;
      if (typeof player.id !== 'string' || player.id === 自己ID || !player.position) continue;
      有效.add(player.id);
      const 目标 = this.目标向量.set(Number(player.position.x) || 0, Number(player.position.y) || 0, Number(player.position.z) || 0);
      const 可见 = player.alive === false ? false : 目标.distanceToSquared(this.相机位置) < 可见距离 * 可见距离;
      if (!可见) {
        const 现有 = this.角色映射.get(player.id);
        if (现有) 现有.group.visible = false;
        continue;
      }
      const role = this.取得角色(player.id, player.displayName, player.character);
      role.heading = Number(player.heading) || 0;
      if (player.vehicleId) {
        const 座 = 取座位锚点(概念车锚点, player.vehicleSeat);
        const 右x = Math.cos(role.heading), 右z = -Math.sin(role.heading);
        const 前x = Math.sin(role.heading), 前z = Math.cos(role.heading);
        目标.x += 右x * 座.侧移米 + 前x * 座.前后米;
        目标.z += 右z * 座.侧移米 + 前z * 座.前后米;
      }
      role.target.copy(目标);
      role.group.visible = role.已加载;
      const dx = role.target.x - role.group.position.x, dz = role.target.z - role.group.position.z;
      role.速度 = Math.min(8, Math.hypot(dx, dz) / Math.max(dt, 1 / 240));
      role.资源.设置距离(role.target.distanceTo(this.相机位置));
      const 编排 = this.编排.get(player.id);
      const 编排生效 = 编排 && Number.isFinite(编排.结束毫秒);
      if (编排生效) {
        编排.相位 = Math.max(0, Math.min(1, (performance.now() - 编排.起手毫秒) / Math.max(1, 编排.结束毫秒 - 编排.起手毫秒)));
        if (performance.now() >= 编排.结束毫秒) this.编排.delete(player.id);
      }
      const 座位键 = player.vehicleId ? 规范化座位(player.vehicleSeat) : undefined;
      const 车内动作 = player.vehicleId ? (座位键 === 'driver' ? 'vehicleDrive' : 'vehiclePassenger') : '';
      const 动作 = 车内动作 || (typeof player.action === 'string' ? 清洗动作(player.action) : '');
      if (编排生效 && 编排) role.资源.更新(dt, role.速度, 编排.片段, 0, 编排.相位, 座位键);
      else role.资源.更新(dt, role.速度, 动作, 0, undefined, 座位键);
    }
    for (const [id, role] of this.角色映射) if (!有效.has(id)) { role.group.visible = false; this.角色映射.delete(id); this.使用中.delete(this.角色池.indexOf(role)); }
    const 插值 = 1 - Math.exp(-Math.max(0, dt) * 12);
    for (const role of this.角色映射.values()) {
      role.group.position.lerp(role.target, 插值);
      role.group.rotation.y = role.heading;
    }
  }
  清空(): void { for (const role of this.角色映射.values()) role.group.visible = false; this.角色映射.clear(); this.使用中.clear(); this.编排.clear(); }
  释放(): void { window.removeEventListener('leonida:remote-wave', this.挥手); window.removeEventListener('leonida:action-started', this.动作启动); window.removeEventListener('leonida:action-resolved', this.动作结算); this.编排.clear(); for (const role of this.角色池) { role.labelTexture.dispose(); (role.label.material as THREE.Material).dispose(); role.资源.mixer?.stopAllAction(); role.资源.root.clear(); this.场景.remove(role.group); } this.几何.dispose(); this.头部几何.dispose(); }
  private 取得角色(id: string, name: unknown, character: unknown): 角色 {
    const existing = this.角色映射.get(id);
    if (existing) return existing;
    let index = this.角色池.findIndex((_, itemIndex) => !this.使用中.has(itemIndex));
    if (index < 0) {
      let 最远: { id: string; distance: number } | null = null;
      for (const [现有ID, 现有角色] of this.角色映射) {
        const 距离 = 现有角色.group.position.distanceToSquared(this.相机位置);
        if (!最远 || 距离 > 最远.distance) 最远 = { id: 现有ID, distance: 距离 };
      }
      if (最远) index = this.角色池.indexOf(this.角色映射.get(最远.id)!);
    }
    if (index < 0) {
      this.角色映射.set(id, this.角色池[0]);
      return this.角色池[0];
    }
    const 被替换 = [...this.角色映射.entries()].find(([, item]) => item === this.角色池[index]);
    if (被替换) { this.角色映射.delete(被替换[0]); this.角色池[index].group.visible = false; }
    const role = this.角色池[index];
    this.使用中.add(index);
    const 类型 = character === 'jason' ? 'jason' : 'lucia';
    role.character = 类型;
    role.body.material = 身体材质表[类型];
    role.资源.设置(类型).then(() => {
      let 贴图数 = 0;
      let 网格数 = 0;
      role.资源.root.traverse(node => {
        const 网格 = node as THREE.Mesh;
        if (!网格.isMesh || (网格 as THREE.SkinnedMesh).isSkinnedMesh && !网格.material) return;
        网格数++;
        const 材质列表: THREE.Material[] = (Array.isArray(网格.material) ? 网格.material : [网格.material]) as THREE.Material[];
        for (const item of 材质列表) if ((item as THREE.MeshStandardMaterial).map) 贴图数++;
      });
      if (!贴图数) console.warn('[人物] 远端角色模型没有贴图', 网格数);
      role.body.visible = false;
      role.head.visible = false;
      role.已加载 = true;
      role.group.visible = true;
    }).catch(error => {
      console.error('[人物] 远端角色资源不可用', error);
      role.body.visible = false;
      role.head.visible = false;
    });
    this.设置标签(role, typeof name === 'string' ? name.slice(0, 24) : 'PLAYER');
    role.group.position.copy(role.target);
      this.角色映射.set(id, role);
    return role;
  }
  private 创建标签(text: string): THREE.CanvasTexture {
    const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 128;
    const context = canvas.getContext('2d')!;
    context.fillStyle = 'rgba(4,12,20,.82)'; context.fillRect(0, 20, 512, 88);
    context.fillStyle = '#ffffff'; context.font = '700 42px Arial'; context.textAlign = 'center'; context.textBaseline = 'middle'; context.fillText(text, 256, 64, 480);
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; return texture;
  }
  private 设置标签(role: 角色, text: string): void { role.labelTexture.dispose(); role.labelTexture = this.创建标签(text); (role.label.material as THREE.SpriteMaterial).map = role.labelTexture; (role.label.material as THREE.SpriteMaterial).needsUpdate = true; }
}
