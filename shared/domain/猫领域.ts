export type 猫状态 = 'idle' | 'sit' | 'walk' | 'groom' | 'sleep' | 'curious' | 'flee' | 'pounce' | 'petted';
const 状态集合 = new Set<猫状态>(['idle', 'sit', 'walk', 'groom', 'sleep', 'curious', 'flee', 'pounce', 'petted']);
export type 猫快照 = { 当前: 猫状态; 可抚摸: boolean; 表扬次数: number; 喂食次数: number; 品种: string; 幽灵猫: boolean; 引导目标: string | null };
export class CatState {
  当前: 猫状态 = 'idle';
  可抚摸 = false;
  表扬次数 = 0;
  喂食次数 = 0;
  品种 = 'tabby';
  幽灵猫 = false;
  引导目标: string | null = null;
  private 恢复时间 = 0;
  玩家靠近(mode: 'focus' | 'walk') {
    if (mode === 'focus' && !this.幽灵猫 && this.当前 !== 'flee') this.当前 = 'curious';
  }
  表扬() {
    if (this.当前 === 'flee' || this.幽灵猫) return;
    this.表扬次数 = Math.min(2, this.表扬次数 + 1);
    if (this.表扬次数 >= 2) { this.当前 = 'sit'; this.可抚摸 = true; }
  }
  抚摸() {
    if (this.可抚摸 && this.当前 !== 'flee') { this.当前 = 'petted'; this.恢复时间 = 3; }
  }
  喂食() {
    if (this.喂食次数 >= 2 || this.当前 === 'flee') return false;
    this.喂食次数++;
    if (!this.可抚摸) { this.当前 = 'curious'; this.恢复时间 = 2; }
    return true;
  }
  听枪声() { this.受惊(); }
  车辆碰撞() { this.受惊(); }
  偷带猫车辆() { this.当前 = 'pounce'; this.可抚摸 = false; this.恢复时间 = 4; }
  设置幽灵猫(引导目标: string) {
    const target = typeof 引导目标 === 'string' ? 引导目标.trim().slice(0, 80) : '';
    this.幽灵猫 = target.length > 0;
    this.引导目标 = this.幽灵猫 ? target : null;
    this.当前 = this.幽灵猫 ? 'walk' : 'idle';
    this.可抚摸 = false;
  }
  设置状态(状态: 猫状态): boolean {
    if (!状态集合.has(状态)) return false;
    this.当前 = 状态;
    if (状态 === 'flee' || 状态 === 'pounce') this.可抚摸 = false;
    return true;
  }
  推进(秒: number): void {
    if (!Number.isFinite(秒) || 秒 <= 0 || this.恢复时间 <= 0) return;
    this.恢复时间 -= 秒;
    if (this.恢复时间 <= 0 && !this.幽灵猫) { this.当前 = 'idle'; this.可抚摸 = false; this.表扬次数 = 0; }
  }
  快照(): 猫快照 { return { 当前: this.当前, 可抚摸: this.可抚摸, 表扬次数: this.表扬次数, 喂食次数: this.喂食次数, 品种: this.品种, 幽灵猫: this.幽灵猫, 引导目标: this.引导目标 }; }
  private 受惊(): void { this.当前 = 'flee'; this.可抚摸 = false; this.恢复时间 = 3; }
}
