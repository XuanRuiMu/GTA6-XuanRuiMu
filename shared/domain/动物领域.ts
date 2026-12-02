import { CatState, type 猫快照 } from './猫领域.js';

export type 动物类型 = '猫' | '狗';
export type 动物选项 = { 幽灵目标?: string; 类型?: 动物类型; 友好?: boolean };

const 名称键表: Readonly<Record<动物类型, string>> = Object.freeze({ 猫: '经济.动物.猫', 狗: '经济.动物.狗' });
const 品种表: Readonly<Record<动物类型, string>> = Object.freeze({ 猫: 'tabby', 狗: 'shepherd' });

export type 动物记录 = { 类型: 动物类型; 名称键: string; 位置: { x: number; y: number; z: number }; 状态: CatState };

export class 动物领域 {
  private readonly 动物表 = new Map<string, 动物记录>();
  坐标(id: string): { x: number; y: number; z: number } | null {
    const 记录 = this.动物表.get(id);
    return 记录 ? { ...记录.位置 } : null;
  }
  类型(id: string): 动物类型 | null {
    return this.动物表.get(id)?.类型 ?? null;
  }
  创建(id: string, position: { x: number; y: number; z: number }, 选项: 动物选项 = {}): CatState | null {
    if (this.动物表.has(id) || !id || id.length > 64 || ![position.x, position.y, position.z].every(Number.isFinite)) return null;
    const 类型 = 选项.类型 === '狗' ? '狗' : '猫';
    const 状态 = new CatState();
    状态.品种 = 品种表[类型];
    if (选项.幽灵目标) 状态.设置幽灵猫(选项.幽灵目标);
    if (选项.友好 && !状态.幽灵猫) 状态.可抚摸 = true;
    this.动物表.set(id, { 类型, 名称键: 名称键表[类型], 位置: { ...position }, 状态 });
    return 状态;
  }
  互动(id: string, interaction: 'praise' | 'pet' | 'feed' | 'study', 有猫粮 = true): { ok: boolean; state?: 猫快照; focusReward?: number; 类型?: 动物类型 } {
    const 记录 = this.动物表.get(id);
    if (!记录) return { ok: false };
    const 状态 = 记录.状态;
    if (interaction === 'praise') { 状态.表扬(); return { ok: true, state: 状态.快照(), focusReward: 状态.可抚摸 ? 5 : 2, 类型: 记录.类型 }; }
    if (interaction === 'pet') { if (!状态.可抚摸) return { ok: false }; 状态.抚摸(); return { ok: true, state: 状态.快照(), focusReward: 10, 类型: 记录.类型 }; }
    if (interaction === 'feed') { if (!有猫粮 || !状态.喂食()) return { ok: false }; return { ok: true, state: 状态.快照(), focusReward: 8, 类型: 记录.类型 }; }
    return { ok: true, state: 状态.快照(), focusReward: 3, 类型: 记录.类型 };
  }
  枪声(position: { x: number; y: number; z: number }, radius = 80): string[] {
    const affected: string[] = [];
    for (const [id, 记录] of this.动物表) {
      const 位置 = 记录.位置;
      if (Math.hypot(位置.x - position.x, 位置.y - position.y, 位置.z - position.z) <= radius) { 记录.状态.听枪声(); affected.push(id); }
    }
    return affected;
  }
  推进(秒: number): void {
    for (const 记录 of this.动物表.values()) 记录.状态.推进(秒);
  }
  数量(类型?: 动物类型): number {
    return [...this.动物表.values()].filter(记录 => !类型 || 记录.类型 === 类型).length;
  }
  快照(): Array<Record<string, unknown>> {
    return [...this.动物表].map(([id, 记录]) => ({ id, 类型: 记录.类型, 名称键: 记录.名称键, position: { ...记录.位置 }, ...记录.状态.快照() }));
  }
}
