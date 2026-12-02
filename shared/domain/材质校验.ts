export const 材质节点字段 = [
  'outputNode',
  'fragmentNode',
  'vertexNode',
  'colorNode',
  'emissiveNode',
  'alphaNode',
  'opacityNode',
  'roughnessNode',
  'metalnessNode',
  'normalNode',
  'positionNode',
  'translucencyNode'
] as const;

export function 是节点值(值: unknown): boolean {
  return Boolean(值 && typeof 值 === 'object' && (值 as { isNode?: boolean }).isNode === true);
}

export function 坏节点字段(材质: Record<string, unknown> | null | undefined, 字段: readonly string[] = 材质节点字段): string[] {
  if (!材质) return [];
  const 坏: string[] = [];
  for (const 键 of 字段) {
    const 值 = 材质[键];
    if (值 === undefined || 值 === null) continue;
    if (!是节点值(值)) 坏.push(键);
  }
  return 坏;
}

export function 品红色(像素 = 0.62): number {
  return 像素;
}
