import { CatState, type 猫快照 } from './猫领域.js';

export class 动物领域 {
  private readonly 猫 = new Map<string, CatState>();
  private readonly 位置 = new Map<string, { x: number; y: number; z: number }>();
  坐标(id: string): { x: number; y: number; z: number } | null {
    const 位置 = this.位置.get(id);
    return 位置 ? { ...位置 } : null;
  }
  创建(id: string, position: { x: number; y: number; z: number }, ghostTarget?: string): CatState | null {
    if (this.猫.has(id) || !id || id.length > 64 || ![position.x, position.y, position.z].every(Number.isFinite)) return null;
    const cat = new CatState();
    if (ghostTarget) cat.设置幽灵猫(ghostTarget);
    this.猫.set(id, cat); this.位置.set(id, { ...position }); return cat;
  }
  互动(id: string, interaction: 'praise' | 'pet' | 'feed' | 'study', 有猫粮 = true): { ok: boolean; state?: 猫快照; focusReward?: number } {
    const cat = this.猫.get(id);
    if (!cat) return { ok: false };
    if (interaction === 'praise') { cat.表扬(); return { ok: true, state: cat.快照(), focusReward: cat.可抚摸 ? 5 : 2 }; }
    if (interaction === 'pet') { if (!cat.可抚摸) return { ok: false }; cat.抚摸(); return { ok: true, state: cat.快照(), focusReward: 10 }; }
    if (interaction === 'feed') { if (!有猫粮 || !cat.喂食()) return { ok: false }; return { ok: true, state: cat.快照(), focusReward: 8 }; }
    return { ok: true, state: cat.快照(), focusReward: 3 };
  }
  枪声(position: { x: number; y: number; z: number }, radius = 80): string[] {
    const affected: string[] = [];
    for (const [id, cat] of this.猫) {
      const p = this.位置.get(id)!;
      if (Math.hypot(p.x - position.x, p.y - position.y, p.z - position.z) <= radius) { cat.听枪声(); affected.push(id); }
    }
    return affected;
  }
  快照(): Array<Record<string, unknown>> {
    return [...this.猫].map(([id, cat]) => ({ id, position: { ...this.位置.get(id)! }, ...cat.快照() }));
  }
}
