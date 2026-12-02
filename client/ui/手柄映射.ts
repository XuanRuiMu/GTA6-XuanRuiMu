export const 手柄动作列表 = Object.freeze(['射击', '瞄准', '上车', '跳跃', '换弹', '切武器', '手机', '地图', '奔跑'] as const);

export type 手柄动作 = (typeof 手柄动作列表)[number];

export type 手柄映射表 = Record<手柄动作, number>;

export const 手柄映射存储键 = 'leonida.gamepad.binding';

export const 默认手柄映射: 手柄映射表 = Object.freeze({
  射击: 7,
  瞄准: 6,
  上车: 2,
  跳跃: 0,
  换弹: 3,
  切武器: 5,
  手机: 10,
  地图: 8,
  奔跑: 11
});

export const 手柄按键名: Readonly<Record<number, string>> = Object.freeze({
  0: 'A',
  1: 'B',
  2: 'X',
  3: 'Y',
  4: 'LB',
  5: 'RB',
  6: 'LT',
  7: 'RT',
  8: 'View',
  9: 'Menu',
  10: 'LS',
  11: 'RS',
  12: '↑',
  13: '↓',
  14: '←',
  15: '→'
});

function 是合法按键(值: unknown): boolean {
  return Number.isInteger(值) && Number(值) >= 0 && Number(值) <= 15;
}

export function 归一化手柄映射(原: unknown): 手柄映射表 {
  const 源 = (原 && typeof 原 === 'object' ? 原 : {}) as Partial<Record<string, unknown>>;
  const 结果 = { ...默认手柄映射 };
  for (const 动作 of 手柄动作列表) {
    const 候选 = 源[动作];
    if (!是合法按键(候选)) continue;
    const 键 = Number(候选);
    const 已被占用 = (Object.keys(结果) as 手柄动作[]).some(其他 => 其他 !== 动作 && 结果[其他] === 键);
    if (已被占用) continue;
    结果[动作] = 键;
  }
  return 结果;
}

export function 检测冲突(映射: 手柄映射表): { 冲突按键: number[]; 动作: 手柄动作[] } {
  const 计数 = new Map<number, 手柄动作[]>();
  for (const 动作 of 手柄动作列表) {
    const 键 = 映射[动作];
    const 列表 = 计数.get(键) ?? [];
    列表.push(动作);
    计数.set(键, 列表);
  }
  const 冲突按键: number[] = [];
  const 动作: 手柄动作[] = [];
  for (const [键, 列表] of 计数) {
    if (列表.length < 2) continue;
    冲突按键.push(键);
    动作.push(...列表);
  }
  return { 冲突按键: 冲突按键.sort((甲, 乙) => 甲 - 乙), 动作 };
}

export function 尝试绑定(映射: 手柄映射表, 动作: 手柄动作, 按键: number): { 成功: boolean; 映射: 手柄映射表; 冲突动作: 手柄动作 | null } {
  if (!是合法按键(按键)) return { 成功: false, 映射: { ...映射 }, 冲突动作: null };
  const 占用者 = (Object.keys(映射) as 手柄动作[]).find(键动作 => 键动作 !== 动作 && 映射[键动作] === 按键);
  if (占用者) return { 成功: false, 映射: { ...映射 }, 冲突动作: 占用者 };
  return { 成功: true, 映射: { ...映射, [动作]: 按键 }, 冲突动作: null };
}

export function 恢复默认映射(): 手柄映射表 {
  return { ...默认手柄映射 };
}

export function 读取手柄映射(存储?: { 读取(键: string): string | null } | null): 手柄映射表 {
  try {
    const 文本 = 存储 ? 存储.读取(手柄映射存储键) : globalThis.localStorage?.getItem(手柄映射存储键) ?? null;
    if (!文本) return 恢复默认映射();
    return 归一化手柄映射(JSON.parse(文本));
  } catch {
    return 恢复默认映射();
  }
}

export function 保存手柄映射(映射: unknown, 存储?: { 保存(键: string, 值: string): void } | null): void {
  try {
    const 文本 = JSON.stringify(归一化手柄映射(映射));
    if (存储) 存储.保存(手柄映射存储键, 文本);
    else globalThis.localStorage?.setItem(手柄映射存储键, 文本);
  } catch {}
}

export function 按键名(按键: number): string {
  return 手柄按键名[按键] ?? `B${按键}`;
}

export function 动作按键(映射: 手柄映射表, 动作: 手柄动作): number | null {
  const 键 = 映射[动作];
  return Number.isInteger(键) ? 键 : null;
}

export function 是否按下(按键状态: ReadonlyArray<boolean>, 映射: 手柄映射表, 动作: 手柄动作): boolean {
  const 键 = 动作按键(映射, 动作);
  return 键 === null ? false : 按键状态[键] === true;
}
