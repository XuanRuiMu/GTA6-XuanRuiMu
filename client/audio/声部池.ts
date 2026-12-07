export type 声部状态 = {
  键: string;
  优先: number;
  开始: number;
};

export type 占用结果 = {
  允许: boolean;
  抢占: string | null;
};

export class 声部池 {
  private readonly 上限: Readonly<Record<string, number>>;
  private readonly 槽: Map<string, Map<string, 声部状态>> = new Map();

  constructor(上限: Readonly<Record<string, number>>) {
    this.上限 = 上限;
  }

  上限值(类别: string): number {
    return Math.max(0, this.上限[类别] ?? 0);
  }

  数量(类别: string): number {
    return this.槽.get(类别)?.size ?? 0;
  }

  占用(类别: string, 键: string, 优先: number, 时刻: number): 占用结果 {
    let 表 = this.槽.get(类别);
    if (!表) {
      表 = new Map();
      this.槽.set(类别, 表);
    }
    const 上限 = this.上限值(类别);
    if (上限 <= 0) return { 允许: false, 抢占: null };
    if (表.has(键)) {
      表.get(键)!.优先 = 优先;
      表.get(键)!.开始 = 时刻;
      return { 允许: true, 抢占: null };
    }
    if (表.size < 上限) {
      表.set(键, { 键, 优先, 开始: 时刻 });
      return { 允许: true, 抢占: null };
    }
    let 候选键: string | null = null;
    let 候选优先 = Infinity;
    let 候选开始 = Infinity;
    for (const 项 of 表.values()) {
      if (项.优先 < 候选优先 || (项.优先 === 候选优先 && 项.开始 < 候选开始)) {
        候选键 = 项.键;
        候选优先 = 项.优先;
        候选开始 = 项.开始;
      }
    }
    if (候选键 === null || 优先 <= 候选优先) return { 允许: false, 抢占: null };
    表.delete(候选键);
    表.set(键, { 键, 优先, 开始: 时刻 });
    return { 允许: true, 抢占: 候选键 };
  }

  释放(类别: string, 键: string): boolean {
    return this.槽.get(类别)?.delete(键) ?? false;
  }

  清空(): void {
    this.槽.clear();
  }

  全部数量(): number {
    let 合计 = 0;
    for (const 表 of this.槽.values()) 合计 += 表.size;
    return 合计;
  }

  快照(类别: string): 声部状态[] {
    return [...(this.槽.get(类别)?.values() ?? [])].map(项 => ({ ...项 }));
  }
}
