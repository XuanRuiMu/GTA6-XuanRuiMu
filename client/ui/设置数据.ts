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
