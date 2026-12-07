import { 取文本 } from '../locales/index.js';

export type 加载阶段 = { 键: string; 文案键: string };

export const 加载阶段表: readonly 加载阶段[] = Object.freeze([
  Object.freeze({ 键: 'renderer', 文案键: '加载.图形' }),
  Object.freeze({ 键: 'lighting', 文案键: '加载.天空光照' }),
  Object.freeze({ 键: 'cityGrid', 文案键: '加载.街道公园' }),
  Object.freeze({ 键: 'boroughs', 文案键: '加载.桥梁外围' }),
  Object.freeze({ 键: 'landmarks', 文案键: '加载.地标' }),
  Object.freeze({ 键: 'blocks', 文案键: '加载.建筑立面' }),
  Object.freeze({ 键: 'streetDetails', 文案键: '加载.街景' }),
  Object.freeze({ 键: 'traffic', 文案键: '加载.交通行人' }),
  Object.freeze({ 键: 'roadPaint', 文案键: '加载.道路标线' }),
  Object.freeze({ 键: 'controllers', 文案键: '加载.玩家控制' }),
  Object.freeze({ 键: 'culling', 文案键: '加载.可见性阴影' }),
  Object.freeze({ 键: 'ui', 文案键: '加载.特效界面' }),
  Object.freeze({ 键: 'postFX', 文案键: '加载.反射辉光' }),
  Object.freeze({ 键: 'warmup', 文案键: '加载.首帧阴影' })
]);

export function 阶段序号(键: string): number {
  return 加载阶段表.findIndex((阶段) => 阶段.键 === 键);
}

export function 阶段进度(键: string, 阶段内比 = 0): number {
  const 序号 = 阶段序号(键);
  if (序号 < 0) return 0;
  const 比 = Math.min(1, Math.max(0, Number(阶段内比) || 0));
  return Math.min(1, (序号 + 比) / 加载阶段表.length);
}

export function 阶段文案(键: string, 参数: Record<string, string | number> = {}): string {
  const 阶段 = 加载阶段表.find((项) => 项.键 === 键);
  if (!阶段) return '';
  let 文本 = 取文本(阶段.文案键);
  for (const [名, 值] of Object.entries(参数)) 文本 = 文本.replaceAll(`{${名}}`, String(值));
  return 文本;
}

export function 缺文案键(文本取用: (键: string) => string | undefined = 取文本): string[] {
  return 加载阶段表.filter((阶段) => !文本取用(阶段.文案键)).map((阶段) => 阶段.文案键);
}
