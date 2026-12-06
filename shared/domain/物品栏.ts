import { 取物品定义 } from './物品定义.js';

export const 物品栏参数 = Object.freeze({
  格子上限: 6,
  单格件数上限: 12,
  件数上限: 72
});

export type 物品槽 = { 物品id: string; 数量: number };
export type 物品栏 = { 槽: 物品槽[]; 修订: number };
export type 物品变化 = { 物品id: string; 数量: number; 种类: '增' | '减' | '拆' | '并' };
export type 物品加入结果 = { ok: true; 栏: 物品栏; 变化: 物品变化 } | { ok: false; 原因: '格数已满' | '超出单格' | '超出总数' | '物品非法' };
export type 物品操作结果 = { ok: true; 栏: 物品栏; 变化: 物品变化 } | { ok: false; 原因: '物品非法' | '数量非法' | '槽位无效' | '格数已满' | '超出单格' | '无法合并' };

export function 空物品栏(): 物品栏 {
  return { 槽: [], 修订: 0 };
}

export function 物品合法(物品id: unknown): 物品id is string {
  return typeof 物品id === 'string' && 物品id.length > 0 && 物品id.length <= 48;
}

export function 单格上限(物品id: string): number {
  const 定义 = 取物品定义(物品id);
  const 上限 = Math.floor(定义?.单格堆叠 ?? 物品栏参数.单格件数上限);
  return Math.max(1, Math.min(物品栏参数.单格件数上限, 上限));
}

export function 清洗物品栏(栏: 物品栏): { 栏: 物品栏; 清除: 物品槽[] } {
  const 清除: 物品槽[] = [];
  const 保留: 物品槽[] = [];
  for (const 槽 of 栏.槽) {
    const 定义 = 取物品定义(槽.物品id);
    if (定义 && (定义.类别 === '武器' || 定义.类别 === '弹药')) 清除.push({ ...槽 });
    else 保留.push(槽);
  }
  if (清除.length === 0) return { 栏, 清除 };
  return { 栏: { 槽: 保留.map(槽 => ({ ...槽 })), 修订: 栏.修订 + 1 }, 清除 };
}

export function 总件数(栏: 物品栏): number {
  return 栏.槽.reduce((和, 槽) => 和 + (Number.isFinite(槽.数量) ? 槽.数量 : 0), 0);
}

export function 已用格(栏: 物品栏): number {
  return 栏.槽.filter(槽 => 槽.数量 > 0).length;
}

export function 取数量(栏: 物品栏, 物品id: string): number {
  return 栏.槽.reduce((和, 槽) => 槽.物品id === 物品id ? 和 + 槽.数量 : 和, 0);
}

export function 槽位物品(栏: 物品栏, 槽位: unknown): 物品槽 | null {
  const 索引 = Math.floor(Number(槽位));
  if (!Number.isSafeInteger(索引) || 索引 < 0 || 索引 >= 栏.槽.length) return null;
  const 槽 = 栏.槽[索引];
  return 槽 && 槽.数量 > 0 ? 槽 : null;
}

export function 加入物品(栏: 物品栏, 物品id: string, 数量: number): 物品加入结果 {
  if (!物品合法(物品id)) return { ok: false, 原因: '物品非法' };
  const 件数 = Math.floor(Number(数量));
  if (!Number.isFinite(件数) || 件数 <= 0) return { ok: false, 原因: '物品非法' };
  if (总件数(栏) + 件数 > 物品栏参数.件数上限) return { ok: false, 原因: '超出总数' };
  const 现有 = 取数量(栏, 物品id);
  if (现有 === 0 && 已用格(栏) >= 物品栏参数.格子上限) return { ok: false, 原因: '格数已满' };
  const 槽们 = 栏.槽.map(槽 => ({ ...槽 }));
  if (现有 === 0) 槽们.push({ 物品id, 数量: 件数 });
  else {
    const 上限 = 单格上限(物品id);
    let 余额 = 件数;
    for (const 槽 of 槽们) {
      if (余额 <= 0) break;
      if (槽.物品id !== 物品id) continue;
      const 加 = Math.min(Math.max(0, 上限 - 槽.数量), 余额);
      if (加 <= 0) continue;
      槽.数量 += 加;
      余额 -= 加;
    }
    if (余额 > 0) return { ok: false, 原因: '超出单格' };
  }
  return { ok: true, 栏: { 槽: 槽们, 修订: 栏.修订 + 1 }, 变化: { 物品id, 数量: 件数, 种类: '增' } };
}

export function 取出物品(栏: 物品栏, 物品id: string, 数量: number): 物品加入结果 {
  if (!物品合法(物品id)) return { ok: false, 原因: '物品非法' };
  const 件数 = Math.floor(Number(数量));
  if (!Number.isFinite(件数) || 件数 <= 0) return { ok: false, 原因: '物品非法' };
  if (取数量(栏, 物品id) < 件数) return { ok: false, 原因: '格数已满' };
  const 槽们 = 栏.槽.map(槽 => ({ ...槽 }));
  let 余额 = 件数;
  for (let 索引 = 槽们.length - 1; 索引 >= 0 && 余额 > 0; 索引 -= 1) {
    const 槽 = 槽们[索引];
    if (槽.物品id !== 物品id) continue;
    const 拿 = Math.min(槽.数量, 余额);
    槽.数量 -= 拿;
    余额 -= 拿;
  }
  return { ok: true, 栏: { 槽: 槽们.filter(槽 => 槽.数量 > 0), 修订: 栏.修订 + 1 }, 变化: { 物品id, 数量: 件数, 种类: '减' } };
}

export function 拆分物品(栏: 物品栏, 物品id: string, 槽位: unknown, 数量: number): 物品操作结果 {
  if (!物品合法(物品id)) return { ok: false, 原因: '物品非法' };
  const 件数 = Math.floor(Number(数量));
  if (!Number.isFinite(件数) || 件数 <= 0) return { ok: false, 原因: '数量非法' };
  const 索引 = Math.floor(Number(槽位));
  const 槽 = 槽位物品(栏, 索引);
  if (!槽 || 槽.物品id !== 物品id) return { ok: false, 原因: '槽位无效' };
  if (槽.数量 <= 件数) return { ok: false, 原因: '数量非法' };
  if (已用格(栏) >= 物品栏参数.格子上限) return { ok: false, 原因: '格数已满' };
  const 槽们 = 栏.槽.map(项 => ({ ...项 }));
  槽们[索引].数量 -= 件数;
  槽们.splice(索引 + 1, 0, { 物品id, 数量: 件数 });
  return { ok: true, 栏: { 槽: 槽们, 修订: 栏.修订 + 1 }, 变化: { 物品id, 数量: 件数, 种类: '拆' } };
}

export function 合并物品(栏: 物品栏, 物品id: string, 槽位: unknown): 物品操作结果 {
  if (!物品合法(物品id)) return { ok: false, 原因: '物品非法' };
  const 索引 = Math.floor(Number(槽位));
  const 源 = 槽位物品(栏, 索引);
  if (!源 || 源.物品id !== 物品id) return { ok: false, 原因: '槽位无效' };
  const 上限 = 单格上限(物品id);
  const 槽们 = 栏.槽.map(项 => ({ ...项 }));
  const 目标索引 = 槽们.findIndex((项, 序) => 序 !== 索引 && 项.物品id === 物品id && 项.数量 + 源.数量 <= 上限);
  if (目标索引 < 0) return { ok: false, 原因: '无法合并' };
  槽们[目标索引].数量 += 源.数量;
  槽们.splice(索引, 1);
  return { ok: true, 栏: { 槽: 槽们, 修订: 栏.修订 + 1 }, 变化: { 物品id, 数量: 源.数量, 种类: '并' } };
}

function 规范槽列表(原始: unknown): 物品槽[] {
  const 源 = 原始 && typeof 原始 === 'object' ? (原始 as { 槽?: unknown }).槽 : null;
  if (!Array.isArray(源)) return [];
  const 槽: 物品槽[] = [];
  for (const 项 of 源) {
    if (!项 || typeof 项 !== 'object') continue;
    const 记录 = 项 as { 物品id?: unknown; 数量?: unknown };
    if (!物品合法(记录.物品id)) continue;
    const 数量 = Math.floor(Number(记录.数量));
    if (!Number.isFinite(数量) || 数量 <= 0) continue;
    槽.push({ 物品id: 记录.物品id, 数量: Math.min(单格上限(记录.物品id), 数量) });
    if (槽.length >= 物品栏参数.格子上限) break;
  }
  return 槽;
}

export function 规范化物品栏(原始: unknown): 物品栏 {
  const 槽: 物品槽[] = [];
  for (const 项 of 规范槽列表(原始)) {
    const 已有 = 槽.find(墨 => 墨.物品id === 项.物品id);
    if (已有) { 已有.数量 = Math.min(单格上限(项.物品id), 已有.数量 + 项.数量); continue; }
    槽.push(项);
  }
  const 合计 = 槽.reduce((和, 墨) => 和 + 墨.数量, 0);
  if (合计 > 物品栏参数.件数上限) {
    let 余额 = 物品栏参数.件数上限;
    for (const 墨 of 槽) {
      const 保留 = Math.min(墨.数量, Math.max(0, 余额));
      余额 -= 保留;
      墨.数量 = 保留;
    }
    return { 槽: 槽.filter(墨 => 墨.数量 > 0), 修订: 0 };
  }
  return { 槽, 修订: 0 };
}

export function 还原物品栏(原始: unknown): 物品栏 {
  const 槽: 物品槽[] = [];
  let 合计 = 0;
  for (const 项 of 规范槽列表(原始)) {
    const 余量 = 物品栏参数.件数上限 - 合计;
    const 数量 = Math.min(项.数量, Math.max(0, 余量));
    if (数量 <= 0) break;
    槽.push({ 物品id: 项.物品id, 数量 });
    合计 += 数量;
  }
  return { 槽, 修订: 0 };
}

export function 物品栏快照(栏: 物品栏, 变化: readonly 物品变化[] = []) {
  return {
    总件数: 总件数(栏),
    已用格: 已用格(栏),
    格子上限: 物品栏参数.格子上限,
    单格上限: 物品栏参数.单格件数上限,
    修订: 栏.修订,
    槽: 栏.槽.filter(槽 => 槽.数量 > 0).map(槽 => [槽.物品id, 槽.数量] as const),
    变化: 变化.map(项 => ({ ...项 }))
  };
}
