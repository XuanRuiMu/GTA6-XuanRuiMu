export const 模态面板编号: readonly string[] = Object.freeze([
  'entry-screen',
  'auth-screen',
  'death-screen',
  'mission-failed',
  'settings-panel',
  'tutorial-panel',
  'phone-system',
  'fullmap-modal',
  'social-panel',
  'pause-panel',
  'weapon-wheel',
  'atm-panel',
  'economy-panel',
  'inventory-panel',
  'heist-panel',
  'wardrobe-panel'
]);

function 取文档(文档?: Document): Document | undefined {
  return 文档 ?? (typeof document === 'undefined' ? undefined : document);
}

export function 面板已打开(编号: string, 文档?: Document): boolean {
  const 源 = 取文档(文档);
  const 元素 = 源?.getElementById?.(编号);
  if (!元素) return false;
  if (元素.hidden === true) return false;
  return !元素.classList.contains('hidden');
}

export function 取已打开面板(文档?: Document, 排除: readonly string[] = []): string[] {
  return 模态面板编号.filter((编号) => !排除.includes(编号) && 面板已打开(编号, 文档));
}

export function 有模态面板(文档?: Document, 排除: readonly string[] = []): boolean {
  return 取已打开面板(文档, 排除).length > 0;
}
