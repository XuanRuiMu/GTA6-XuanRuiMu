export type 音频设置 = { ambient: number; events: number; vehicles: number; people: number; music: number };
export type 引导步骤 = { titleKey: string; bodyKey: string; actionKey: string };
export const 引导步骤列表: readonly 引导步骤[] = [
  { titleKey: '引导.探索标题', bodyKey: '引导.探索正文', actionKey: '引导.探索动作' },
  { titleKey: '引导.驾驶标题', bodyKey: '引导.驾驶正文', actionKey: '引导.下一步' },
  { titleKey: '引导.任务标题', bodyKey: '引导.任务正文', actionKey: '引导.下一步' },
  { titleKey: '引导.多人标题', bodyKey: '引导.多人正文', actionKey: '引导.完成动作' }
];
export function 规范音频设置(value: Partial<音频设置> = {}): 音频设置 {
  const clamp = (input: unknown) => Math.max(0, Math.min(1, typeof input === 'number' && Number.isFinite(input) ? input : 1));
  return { ambient: clamp(value.ambient), events: clamp(value.events), vehicles: clamp(value.vehicles), people: clamp(value.people), music: clamp(value.music) };
}
export function 读取音频设置(): 音频设置 {
  try { return 规范音频设置(JSON.parse(localStorage.getItem('leonida.audio') || '{}')); } catch { return 规范音频设置(); }
}
export function 保存音频设置(settings: 音频设置): void {
  const normalized = 规范音频设置(settings);
  try { localStorage.setItem('leonida.audio', JSON.stringify(normalized)); } catch {}
  window.dispatchEvent(new CustomEvent('leonida:audio-settings', { detail: normalized }));
}

export type 字幕时机 = '关闭' | '仅任务' | '全部';
export type 字幕大小 = '小' | '中' | '大';
export type 字幕背景 = '无' | '半透明' | '实心';
export type 字幕设置 = { 时机: 字幕时机; 大小: 字幕大小; 背景: 字幕背景; 说话人名: boolean };

export const 字幕默认设置: 字幕设置 = { 时机: '仅任务', 大小: '小', 背景: '无', 说话人名: false };
export const 字幕字号表: Record<字幕大小, string> = { 小: 'clamp(18px, 2.4vh, 28px)', 中: 'clamp(21px, 2.9vh, 33px)', 大: 'clamp(25px, 3.4vh, 39px)' };
export const 字幕背景表: Record<字幕背景, string> = { 无: 'transparent', 半透明: 'rgba(6, 10, 14, .55)', 实心: 'rgba(8, 10, 14, .92)' };

export function 规范字幕设置(value: unknown): 字幕设置 {
  const 原始 = value && typeof value === 'object' ? value as Partial<字幕设置> : {};
  const 时机 = 原始.时机 === '关闭' || 原始.时机 === '全部' ? 原始.时机 : '仅任务';
  const 大小 = 原始.大小 === '中' || 原始.大小 === '大' ? 原始.大小 : '小';
  const 背景 = 原始.背景 === '半透明' || 原始.背景 === '实心' ? 原始.背景 : '无';
  return { 时机, 大小, 背景, 说话人名: 原始.说话人名 === true };
}

export function 读取字幕设置(): 字幕设置 {
  try { return 规范字幕设置(JSON.parse(localStorage.getItem('leonida.subtitle') || '{}')); } catch { return 规范字幕设置(null); }
}

export function 保存字幕设置(补丁: Partial<字幕设置>): 字幕设置 {
  const 设置 = 规范字幕设置({ ...读取字幕设置(), ...补丁 });
  try { localStorage.setItem('leonida.subtitle', JSON.stringify(设置)); } catch {}
  window.dispatchEvent(new CustomEvent('leonida:subtitle-settings', { detail: 设置 }));
  return 设置;
}

export function 字幕可见(设置: 字幕设置, 来源: unknown): boolean {
  if (设置.时机 === '关闭') return false;
  if (设置.时机 === '全部') return true;
  return 来源 === '任务';
}
