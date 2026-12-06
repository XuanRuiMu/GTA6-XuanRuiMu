export const 涂装码 = Object.freeze({
  无: 0,
  警用: 1,
  波罗出租: 2,
  出租执照: 3,
  双色: 4,
  商用: 5
});

export const 商用涂装色 = Object.freeze({
  快递深蓝: 0x1f4e8c,
  物流棕: 0x52331b,
  信使红: 0xa81f24,
  工程绿: 0x1e6b45,
  搬运橙: 0xb8520f
});

export type 车族 = 'sedan' | 'suv' | 'van' | 'pickup' | 'minivan';

export type 涂装条目 = {
  漆色: number;
  涂装: number;
  金属: number;
  饰条: number;
  轮毂: number;
};

const 条目 = (漆色: number, 涂装: number = 涂装码.无, 金属: number = 1, 饰条: number = 1, 轮毂: number = 0): 涂装条目 => ({ 漆色, 涂装, 金属, 饰条, 轮毂 });

export const 街面涂装表: Readonly<Record<车族, readonly 涂装条目[]>> = Object.freeze({
  sedan: Object.freeze([
    条目(0x1b2130, 涂装码.无, 1, 1, 1),
    条目(0x2f3a4a, 涂装码.无, 1, 0, 2),
    条目(0x6b1f24, 涂装码.无, 1, 1, 0),
    条目(0x7a4a1f, 涂装码.无, 0, 2, 3),
    条目(0x1f4a34, 涂装码.无, 1, 0, 1),
    条目(0x31507f, 涂装码.无, 1, 1, 2),
    条目(0x9aa2ac, 涂装码.无, 1, 0, 1),
    条目(0xdedfe2, 涂装码.双色, 1, 2, 2),
    条目(0x3c2b5e, 涂装码.无, 1, 1, 3),
    条目(0x50565e, 涂装码.无, 1, 2, 0)
  ]),
  suv: Object.freeze([
    条目(0x11161c, 涂装码.无, 1, 1, 3),
    条目(0x23303d, 涂装码.无, 1, 0, 2),
    条目(0x5c1a1d, 涂装码.无, 1, 1, 1),
    条目(0x2c4a2a, 涂装码.无, 1, 0, 0),
    条目(0x1d3b6c, 涂装码.无, 1, 1, 1),
    条目(0x6a6357, 涂装码.无, 0, 2, 3),
    条目(0x4a5560, 涂装码.无, 1, 0, 2),
    条目(0xe4e8ed, 涂装码.双色, 1, 2, 2),
    条目(0x7f3a12, 涂装码.无, 1, 1, 0),
    条目(0x2b3a55, 涂装码.无, 1, 2, 1)
  ]),
  minivan: Object.freeze([
    条目(0x14171c, 涂装码.无, 1, 1, 1),
    条目(0x26313c, 涂装码.无, 1, 0, 2),
    条目(0x4a5058, 涂装码.无, 1, 2, 3),
    条目(0x1a3c5e, 涂装码.无, 1, 1, 0),
    条目(0x5a1f24, 涂装码.无, 1, 0, 1),
    条目(0xd8dde2, 涂装码.双色, 1, 2, 1),
    条目(0x8a2b1f, 涂装码.无, 0, 2, 3),
    条目(0x34483c, 涂装码.无, 1, 1, 0)
  ]),
  pickup: Object.freeze([
    条目(0x14171b, 涂装码.无, 1, 1, 1),
    条目(0x2f3a44, 涂装码.无, 1, 0, 2),
    条目(0x8f1a1d, 涂装码.无, 0, 2, 3),
    条目(0x1e2f4f, 涂装码.无, 1, 1, 0),
    条目(0x55606b, 涂装码.无, 1, 2, 1),
    条目(0xe2e5e9, 涂装码.双色, 0, 2, 3),
    条目(0x4f3a22, 涂装码.无, 1, 1, 2),
    条目(0x2c3a30, 涂装码.无, 1, 0, 0)
  ]),
  van: Object.freeze([
    条目(商用涂装色.快递深蓝, 涂装码.商用, 0, 2, 0),
    条目(商用涂装色.物流棕, 涂装码.商用, 0, 2, 3),
    条目(商用涂装色.信使红, 涂装码.商用, 0, 0, 1),
    条目(商用涂装色.工程绿, 涂装码.商用, 0, 2, 3),
    条目(商用涂装色.搬运橙, 涂装码.商用, 0, 2, 0),
    条目(0xe7e8ea, 涂装码.双色, 1, 2, 1),
    条目(0x15181c, 涂装码.无, 1, 2, 3),
    条目(0x2b3742, 涂装码.无, 1, 0, 2),
    条目(0x1f3354, 涂装码.无, 0, 2, 0),
    条目(0x4d5a66, 涂装码.无, 1, 2, 1),
    条目(0x9b1c1f, 涂装码.无, 0, 2, 0)
  ])
});

export const 出租涂装: readonly 涂装条目[] = Object.freeze([
  条目(0xffbe14, 涂装码.出租执照, 0, 0, 0),
  条目(0xffbe14, 涂装码.出租执照, 0, 0, 1)
]);

export const 波罗出租涂装: readonly 涂装条目[] = Object.freeze([
  条目(0x5cae3e, 涂装码.波罗出租, 0, 0, 0)
]);

export const 警车涂装: readonly 涂装条目[] = Object.freeze([
  条目(0xf6f9fc, 涂装码.警用, 0, 2, 3)
]);

export const 车队构成: readonly (车族 | 'taxi')[] = Object.freeze([
  'taxi', 'sedan', 'van', 'sedan', 'suv', 'taxi', 'suv', 'minivan', 'suv', 'pickup',
  'taxi', 'sedan', 'suv', 'van', 'suv', 'taxi', 'minivan', 'sedan', 'suv', 'sedan'
]);

export const 近白阈值 = 210;

export const 通道 = (值: number): [number, number, number] => [(值 >> 16) & 255, (值 >> 8) & 255, 值 & 255];

export const 是近白 = (漆色: number): boolean => Math.min(...通道(漆色)) >= 近白阈值;

export const 是纯白无涂装 = (项: 涂装条目): boolean => 项.涂装 === 涂装码.无 && 是近白(项.漆色);

export const 取族涂装 = (族: 车族, 序号: number): 涂装条目 => {
  const 表 = 街面涂装表[族];
  return 表[序号 % 表.length];
};

export type 分配项 = { 变体: 车族 | 'taxi'; 漆色: number; 涂装: number; 金属: number; 饰条: number; 轮毂: number };

export const 模拟车队分配 = (数量: number): 分配项[] => {
  const 计数: Record<string, number> = {};
  const 结果: 分配项[] = [];
  for (let i = 0; i < 数量; i++) {
    const 变体 = 车队构成[i % 车队构成.length];
    const 序号 = 计数[变体] ?? 0;
    计数[变体] = 序号 + 1;
    const 项 = 变体 === 'taxi' ? 出租涂装[序号 % 出租涂装.length] : 取族涂装(变体, 序号);
    结果.push({ 变体, ...项 });
  }
  return 结果;
};
