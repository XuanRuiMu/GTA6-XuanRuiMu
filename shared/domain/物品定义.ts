export type 物品类别 = '武器' | '弹药' | '护甲' | '食物' | '鱼' | '赃物';

export const 武器物品编号 = ['fists', 'pistol', 'smg', 'shotgun', 'rifle', 'sniper', 'grenade'] as const;
export type 武器物品编号 = (typeof 武器物品编号)[number];

export interface 物品定义 {
  id: string;
  名称键: string;
  类别: 物品类别;
  可买入: boolean;
  可卖出: boolean;
  单格堆叠: number;
  货架: readonly string[];
  买价: number | null;
  卖价: number | null;
}

const 堆叠上限 = 12;

function 武器项(id: 武器物品编号, 名称键: string, 买价: number | null, 卖价: number | null, 货架: readonly string[] = []): 物品定义 {
  return { id, 名称键, 类别: '武器', 可买入: 买价 !== null, 可卖出: 卖价 !== null, 单格堆叠: 1, 货架, 买价, 卖价 };
}

function 物品项(id: string, 名称键: string, 类别: 物品类别, 买价: number | null, 卖价: number | null, 货架: readonly string[] = [], 单格堆叠 = 堆叠上限): 物品定义 {
  return { id, 名称键, 类别, 可买入: 买价 !== null, 可卖出: 卖价 !== null, 单格堆叠, 货架, 买价, 卖价 };
}

export const 物品定义表: Readonly<Record<string, 物品定义>> = Object.freeze({
  fists: 武器项('fists', '武器.拳头', null, null),
  pistol: 武器项('pistol', '武器.手枪', 500, 250, ['DangPu', 'ErShouDian01']),
  smg: 武器项('smg', '武器.冲锋枪', 2200, 1100, ['DangPu', 'ErShouDian01']),
  shotgun: 武器项('shotgun', '武器.霰弹枪', 1800, 900, ['DangPu', 'ErShouDian01']),
  rifle: 武器项('rifle', '武器.突击步枪', 3000, 1500),
  sniper: 武器项('sniper', '武器.狙击步枪', 6500, 2800, ['DangPu']),
  grenade: 武器项('grenade', '武器.手雷', 800, 400, ['DangPu']),
  pistolAmmo: 物品项('pistolAmmo', '商店.手枪弹药', '弹药', 60, 30, ['BianLiDian', 'DangPu', 'ErShouDian01', 'JiaYouZhan01']),
  armor: 物品项('armor', '商店.护甲', '护甲', 700, 200, ['BianLiDian', 'DangPu', 'CanTing01', 'ErShouDian01', 'JiaYouZhan01']),
  food: 物品项('food', '商店.食物', '食物', 25, 10, ['BianLiDian', 'CanTing01', 'JiuLeiDian01', 'JiaYouZhan01']),
  'Stoplight Parrotfish': 物品项('Stoplight Parrotfish', '鱼.鹦鹉鱼', '鱼', null, 120),
  银鲹: 物品项('银鲹', '鱼.银鲹', '鱼', null, 40),
  石斑: 物品项('石斑', '鱼.石斑', '鱼', null, 160),
  海鲈: 物品项('海鲈', '鱼.海鲈', '鱼', null, 140),
  旗鱼: 物品项('旗鱼', '鱼.旗鱼', '鱼', null, 600),
  夜行鳗: 物品项('夜行鳗', '鱼.夜行鳗', '鱼', null, 220),
  许愿鱼: 物品项('许愿鱼', '鱼.许愿鱼', '鱼', null, 300),
  赃物袋: 物品项('赃物袋', '商店.赃物袋', '赃物', null, 120),
  现金袋: 物品项('现金袋', '商店.现金袋', '赃物', null, 600),
  散落货袋: 物品项('散落货袋', '商店.散落货袋', '赃物', null, 90)
});

export function 取物品定义(id: unknown): 物品定义 | null {
  return typeof id === 'string' && Object.hasOwn(物品定义表, id) ? 物品定义表[id] : null;
}

export function 物品名称键(id: string): string {
  return 取物品定义(id)?.名称键 ?? id;
}

export function 是武器物品(id: unknown): boolean {
  return 取物品定义(id)?.类别 === '武器';
}

export function 物品可入包(定义: 物品定义): boolean {
  return 定义.类别 !== '武器' && 定义.类别 !== '弹药';
}

export type 物品使用效果 = { 回血?: number; 护甲?: number };

export const 物品使用效果表: Readonly<Record<string, 物品使用效果>> = Object.freeze({
  food: Object.freeze({ 回血: 25 }),
  armor: Object.freeze({ 护甲: 100 })
});

export function 取使用效果(id: unknown): 物品使用效果 | null {
  return typeof id === 'string' && Object.hasOwn(物品使用效果表, id) ? 物品使用效果表[id] : null;
}
