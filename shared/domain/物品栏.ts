export const 物品栏参数 = Object.freeze({
  格子上限: 6,
  单格件数上限: 12,
  件数上限: 72
});

export type 物品槽 = { 物品id: string; 数量: number };
export type 物品栏 = { 槽: 物品槽[]; 修订: number };
export type 物品变化 = { 物品id: string; 数量: number; 种类: '增' | '减' };
export type 物品加入结果 = { ok: true; 栏: 物品栏; 变化: 物品变化 } | { ok: false; 原因: '格数已满' | '超出单格' | '超出总数' | '物品非法' };

export function 空物品栏(): 物品栏 {
  return { 槽: [], 修订: 0 };
}

export function 物品合法(物品id: unknown): 物品id is string {
  return typeof 物品id === 'string' && 物品id.length > 0 && 物品id.length <= 48;
}

export function 总件数(栏: 物品栏): number {
  return 栏.槽.reduce((和, 槽) => 和 + (Number.isFinite(槽.数量) ? 槽.数量 : 0), 0);
}

export function 已用格(栏: 物品栏): number {
  return 栏.槽.filter(槽 => 槽.数量 > 0).length;
}

export function 取数量(栏: 物品栏, 物品id: string): number {
  return 栏.槽.find(槽 => 槽.物品id === 物品id)?.数量 ?? 0;
}

export function 加入物品(栏: 物品栏, 物品id: string, 数量: number): 物品加入结果 {
  if (!物品合法(物品id)) return { ok: false, 原因: '物品非法' };
  const 件数 = Math.floor(Number(数量));
  if (!Number.isFinite(件数) || 件数 <= 0) return { ok: false, 原因: '物品非法' };
  const 现有 = 取数量(栏, 物品id);
  const 有格位 = 现有 > 0 || 已用格(栏) < 物品栏参数.格子上限;
  if (!有格位) return { ok: false, 原因: '格数已满' };
  if (现有 + 件数 > 物品栏参数.单格件数上限) return { ok: false, 原因: '超出单格' };
  if (总件数(栏) + 件数 > 物品栏参数.件数上限) return { ok: false, 原因: '超出总数' };
  const 新槽 = 栏.槽.map(槽 => 槽.物品id === 物品id ? { ...槽, 数量: 槽.数量 + 件数 } : { ...槽 });
  if (现有 === 0) 新槽.push({ 物品id, 数量: 件数 });
  return { ok: true, 栏: { 槽: 新槽, 修订: 栏.修订 + 1 }, 变化: { 物品id, 数量: 件数, 种类: '增' } };
}

export function 取出物品(栏: 物品栏, 物品id: string, 数量: number): 物品加入结果 {
  if (!物品合法(物品id)) return { ok: false, 原因: '物品非法' };
  const 件数 = Math.floor(Number(数量));
  if (!Number.isFinite(件数) || 件数 <= 0) return { ok: false, 原因: '物品非法' };
  const 现有 = 取数量(栏, 物品id);
  if (现有 < 件数) return { ok: false, 原因: '格数已满' };
  const 新槽 = 栏.槽
    .map(槽 => 槽.物品id === 物品id ? { ...槽, 数量: 槽.数量 - 件数 } : { ...槽 })
    .filter(槽 => 槽.数量 > 0);
  return { ok: true, 栏: { 槽: 新槽, 修订: 栏.修订 + 1 }, 变化: { 物品id, 数量: 件数, 种类: '减' } };
}

export function 规范化物品栏(原始: unknown): 物品栏 {
  const 源 = 原始 && typeof 原始 === 'object' ? (原始 as { 槽?: unknown }).槽 : null;
  if (!Array.isArray(源)) return 空物品栏();
  const 槽: 物品槽[] = [];
  for (const 项 of 源) {
    if (!项 || typeof 项 !== 'object') continue;
    const 记录 = 项 as { 物品id?: unknown; 数量?: unknown };
    if (!物品合法(记录.物品id)) continue;
    const 数量 = Math.floor(Number(记录.数量));
    if (!Number.isFinite(数量) || 数量 <= 0) continue;
    const 已有 = 槽.find(墨 => 墨.物品id === 记录.物品id);
    if (已有) { 已有.数量 = Math.min(物品栏参数.单格件数上限, 已有.数量 + 数量); continue; }
    if (槽.length >= 物品栏参数.格子上限) break;
    槽.push({ 物品id: 记录.物品id, 数量: Math.min(物品栏参数.单格件数上限, 数量) });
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

export function 物品栏快照(栏: 物品栏, 变化: readonly 物品变化[] = []) {
  return {
    总件数: 总件数(栏),
    已用格: 已用格(栏),
    格子上限: 物品栏参数.格子上限,
    单格上限: 物品栏参数.单格件数上限,
    修订: 栏.修订,
    物品: 栏.槽.filter(槽 => 槽.数量 > 0).map(槽 => 槽.物品id),
    变化: 变化.map(项 => ({ ...项 }))
  };
}
