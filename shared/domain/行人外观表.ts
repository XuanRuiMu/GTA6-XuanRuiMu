import { 画质预设表, type 画质档位 } from './画质档.js';
import type { 时段 } from './天气.js';

export type 性别 = '男' | '女';
export type 体型 = '瘦' | '标准' | '壮';
export type 年龄层 = '少年' | '青年' | '中年' | '老年';

export const 体型表: readonly 体型[] = Object.freeze(['瘦', '标准', '壮'] as const);
export const 年龄层表: readonly 年龄层[] = Object.freeze(['少年', '青年', '中年', '老年'] as const);

export type 发型 =
  | '寸头'
  | '短发'
  | '背头'
  | '长发'
  | '马尾'
  | '卷发'
  | '辫子'
  | '莫西干'
  | '爆炸头'
  | '光头';

export const 发型表: readonly 发型[] = Object.freeze([
  '寸头', '短发', '背头', '长发', '马尾', '卷发', '辫子', '莫西干', '爆炸头', '光头'
] as const);

export type 眉形 = '平眉' | '挑眉' | '浓眉' | '细眉';
export type 眼形 = '单眼皮' | '双眼皮' | '杏眼' | '眯眼';
export type 嘴形 = '薄唇' | '厚唇' | '微笑' | '中性';
export type 胡须 = '无' | '短须' | '络腮' | '山羊胡';

export const 眉形表: readonly 眉形[] = Object.freeze(['平眉', '挑眉', '浓眉', '细眉'] as const);
export const 眼形表: readonly 眼形[] = Object.freeze(['单眼皮', '双眼皮', '杏眼', '眯眼'] as const);
export const 嘴形表: readonly 嘴形[] = Object.freeze(['薄唇', '厚唇', '微笑', '中性'] as const);
export const 胡须表: readonly 胡须[] = Object.freeze(['无', '短须', '络腮', '山羊胡'] as const);

export type 面部特征 = { 眉: 眉形; 眼: 眼形; 嘴: 嘴形; 胡须: 胡须 };

export type 上衣种类 = '衬衫' | 'T恤' | '针织衫' | '背心' | '制服上衣' | '卫衣';
export type 下装种类 = '西裤' | '牛仔裤' | '短裤' | '短裙' | '长裙' | '工装裤' | '运动裤' | '沙滩裤';
export type 外套种类 = '西装外套' | '夹克' | '风衣' | '马甲' | '无';
export type 帽种类 = '棒球帽' | '礼帽' | '毛线帽' | '遮阳帽' | '无';
export type 背包种类 = '双肩包' | '单肩包' | '手提包' | '无';
export type 鞋种类 = '皮鞋' | '运动鞋' | '凉鞋' | '高跟鞋' | '工装靴';
export type 围巾种类 = '围巾' | '无';

export type 衣物<T extends string> = { 种类: T; 颜色: number };

export type 风格标签 = '正装' | '商务休闲' | '海滩休闲' | '夜装' | '制服' | '住宅休闲' | '公园运动' | '工装';

export const 风格表: readonly 风格标签[] = Object.freeze([
  '正装', '商务休闲', '海滩休闲', '夜装', '制服', '住宅休闲', '公园运动', '工装'
] as const);

export type 行人外观 = {
  id: string;
  风格: 风格标签;
  性别: 性别;
  体型: 体型;
  年龄层: 年龄层;
  发型: 发型;
  发色: number;
  肤色: number;
  上衣: 衣物<上衣种类>;
  下装: 衣物<下装种类>;
  外套: 衣物<外套种类>;
  帽: 衣物<帽种类>;
  背包: 衣物<背包种类>;
  鞋: 衣物<鞋种类>;
  围巾: 衣物<围巾种类>;
  面部: 面部特征;
};

const 肤色表: readonly number[] = Object.freeze([0xf1c9a5, 0xd9a066, 0xb07a52, 0x8a5535, 0x6b4128, 0xe6c9a8] as const);
const 发色表: readonly number[] = Object.freeze([0x14100d, 0x2a1c12, 0x4a3320, 0x8a6a3a, 0xc9a86a, 0x6a6a6a, 0xd9d9d9] as const);

type 配方 = {
  风格: 风格标签;
  数量: number;
  上衣: readonly 上衣种类[];
  上衣色: readonly number[];
  下装: readonly 下装种类[];
  下装色: readonly number[];
  外套: readonly 外套种类[];
  外套色: readonly number[];
  帽: readonly 帽种类[];
  帽色: readonly number[];
  背包: readonly 背包种类[];
  背包色: readonly number[];
  鞋: readonly 鞋种类[];
  鞋色: readonly number[];
  围巾: readonly 围巾种类[];
  围巾色: readonly number[];
};

const 配方表: readonly 配方[] = Object.freeze([
  {
    风格: '正装', 数量: 8,
    上衣: ['衬衫'], 上衣色: [0xf2f2f0, 0xd8dde5, 0x9fb6d6, 0x2b3040, 0xe8e2d2, 0xbfc7cf, 0x7a2f35, 0x24324a],
    下装: ['西裤'], 下装色: [0x1c2230, 0x2a2a30, 0x3a3a40, 0x1a1a1f, 0x4a453c, 0x262b33, 0x101216, 0x33383f],
    外套: ['西装外套'], 外套色: [0x1b2030, 0x2c3140, 0x30363f, 0x15181f, 0x3d3327, 0x22262d, 0x0f1218, 0x2a2f38],
    帽: ['无'], 帽色: [0x000000],
    背包: ['无'], 背包色: [0x000000],
    鞋: ['皮鞋'], 鞋色: [0x0e0e10, 0x1a1410, 0x232323, 0x101216, 0x241a12, 0x0b0b0d, 0x2a2a2c, 0x14100c],
    围巾: ['无'], 围巾色: [0x000000]
  },
  {
    风格: '商务休闲', 数量: 8,
    上衣: ['针织衫', '衬衫'], 上衣色: [0x33475e, 0x5a5f6a, 0x8a4a3a, 0x2f5040, 0xc9c2b0, 0x3a3f4c, 0x6a5540, 0x404a5a],
    下装: ['牛仔裤', '西裤'], 下装色: [0x2a3546, 0x1c2530, 0x3a3a40, 0x24303f, 0x2f2822, 0x14181f, 0x333b45, 0x22242a],
    外套: ['夹克', '风衣'], 外套色: [0x2b2f36, 0x3d4a58, 0x5a4a3a, 0x22262d, 0x4a4048, 0x30363f, 0x283038, 0x3a3a3a],
    帽: ['无'], 帽色: [0x000000],
    背包: ['单肩包'], 背包色: [0x1a1a1c, 0x3a2a20, 0x22262d, 0x4a3a2a, 0x141416, 0x2a3038, 0x3a3030, 0x202020],
    鞋: ['皮鞋', '运动鞋'], 鞋色: [0x141416, 0x22262a, 0x2a2a2c, 0x101216, 0x332a22, 0x1a1a1a, 0x2f2f33, 0x141414],
    围巾: ['无'], 围巾色: [0x000000]
  },
  {
    风格: '海滩休闲', 数量: 8,
    上衣: ['背心', 'T恤'], 上衣色: [0xf0e6c8, 0xe8a04a, 0x3aa6c0, 0xd85a4a, 0xf2f2f0, 0x6ac48a, 0x4a7ac0, 0xf0c040],
    下装: ['沙滩裤', '短裤'], 下装色: [0x2a6a8a, 0xe0a030, 0xd85040, 0x3a8a6a, 0x2a3a5a, 0xf0f0e0, 0x8a4a2a, 0x4a8a4a],
    外套: ['无'], 外套色: [0x000000],
    帽: ['遮阳帽', '棒球帽'], 帽色: [0xe8d8b0, 0xf2f2f0, 0x3a6a8a, 0xd85a4a, 0xe8c060, 0x2a4a3a, 0xf0e0c0, 0x4a6a8a],
    背包: ['无', '双肩包'], 背包色: [0x000000, 0xe8a04a, 0x3aa6c0, 0x2a6a8a, 0xd85a4a, 0x4a8a6a, 0x2a3a5a, 0xe0c060],
    鞋: ['凉鞋'], 鞋色: [0x3a2a1a, 0x6a4a2a, 0x2a2a2a, 0x8a6a3a, 0x1a1a1a, 0x4a3a2a, 0x2f2f2f, 0x5a4a3a],
    围巾: ['无'], 围巾色: [0x000000]
  },
  {
    风格: '夜装', 数量: 8,
    上衣: ['T恤', '针织衫'], 上衣色: [0x1a1a1e, 0x8a1a3a, 0x2a1a4a, 0xc0c0c8, 0x141416, 0x4a1a5a, 0x1a3a4a, 0xd0d0d8],
    下装: ['短裙', '牛仔裤'], 下装色: [0x141416, 0x2a2a30, 0x8a1a3a, 0x1a1a1e, 0x3a3a44, 0x2a1a3a, 0x101012, 0x4a4a55],
    外套: ['夹克', '无'], 外套色: [0x141416, 0x2a1a3a, 0x1a2a3a, 0x3a1a2a, 0x101012, 0x2a2a30, 0x1a1a1e, 0x3a3a44],
    帽: ['无'], 帽色: [0x000000],
    背包: ['手提包', '单肩包'], 背包色: [0x141416, 0x8a1a3a, 0xc0a040, 0x1a1a1e, 0x2a2a30, 0x4a1a5a, 0x101012, 0x3a3a44],
    鞋: ['高跟鞋', '运动鞋'], 鞋色: [0x141416, 0x8a1a3a, 0x1a1a1e, 0x2a2a30, 0x101012, 0x4a1a5a, 0x3a3a44, 0x222226],
    围巾: ['无'], 围巾色: [0x000000]
  },
  {
    风格: '制服', 数量: 8,
    上衣: ['制服上衣'], 上衣色: [0x1b2436, 0x24262b, 0x272a30, 0x39412d, 0x1b2436, 0x24262b, 0x272a30, 0x2d3323],
    下装: ['西裤'], 下装色: [0x121722, 0x16181c, 0x1a1c20, 0x262b1e, 0x121722, 0x16181c, 0x1a1c20, 0x262b1e],
    外套: ['马甲'], 外套色: [0x1b2436, 0x24262b, 0x272a30, 0x39412d, 0x1b2436, 0x24262b, 0x272a30, 0x2d3323],
    帽: ['棒球帽'], 帽色: [0x1b2436, 0x24262b, 0x272a30, 0x39412d, 0x1b2436, 0x24262b, 0x272a30, 0x2d3323],
    背包: ['无'], 背包色: [0x000000],
    鞋: ['工装靴'], 鞋色: [0x0e0e10, 0x111113, 0x14150f, 0x0d0d0e, 0x0e0e10, 0x111113, 0x14150f, 0x0d0d0e],
    围巾: ['无'], 围巾色: [0x000000]
  },
  {
    风格: '住宅休闲', 数量: 8,
    上衣: ['T恤', '卫衣', '针织衫'], 上衣色: [0x4a5568, 0x6a6a72, 0x8a5a4a, 0x3a5a4a, 0xc9c2b0, 0x2f3a4a, 0x5a4a6a, 0x7a7a82],
    下装: ['牛仔裤', '运动裤'], 下装色: [0x2a3546, 0x1c2530, 0x3a3a40, 0x24303f, 0x2f2822, 0x14181f, 0x333b45, 0x22242a],
    外套: ['夹克', '无'], 外套色: [0x2b2f36, 0x3d4a58, 0x5a4a3a, 0x22262d, 0x4a4048, 0x30363f, 0x283038, 0x3a3a3a],
    帽: ['毛线帽', '无'], 帽色: [0x3a3a44, 0x6a4a3a, 0x2a2a30, 0x4a5a4a, 0x1a1a1e, 0x555a66, 0x33383f, 0x222226],
    背包: ['无'], 背包色: [0x000000],
    鞋: ['运动鞋'], 鞋色: [0x141416, 0x22262a, 0x2a2a2c, 0x101216, 0x332a22, 0x1a1a1a, 0x2f2f33, 0x141414],
    围巾: ['围巾'], 围巾色: [0x8a2a2a, 0x2a4a6a, 0x4a4a4a, 0x6a5a3a, 0x3a5a4a, 0x7a3a5a, 0x22262d, 0x555a66]
  },
  {
    风格: '公园运动', 数量: 8,
    上衣: ['T恤', '卫衣'], 上衣色: [0x2a6a4a, 0x3a5a8a, 0xd85a4a, 0xf0c040, 0x6a3a8a, 0x2a8a8a, 0xe0e0d8, 0x3a3a3a],
    下装: ['运动裤', '短裤'], 下装色: [0x1a1a1e, 0x2a2a30, 0x3a3a44, 0x141416, 0x2a3a5a, 0x4a4a55, 0x101012, 0x22303f],
    外套: ['夹克', '无'], 外套色: [0x2a2a30, 0x2a3a5a, 0x3a4a3a, 0x1a1a1e, 0x3a3a44, 0x2f3a4a, 0x141416, 0x4a4a55],
    帽: ['棒球帽', '无'], 帽色: [0x2a2a30, 0x3a5a8a, 0xd85a4a, 0x1a1a1e, 0x2a6a4a, 0xf0c040, 0x141416, 0x3a3a44],
    背包: ['无'], 背包色: [0x000000],
    鞋: ['运动鞋'], 鞋色: [0x141416, 0x2a2a2c, 0x22262a, 0x101216, 0x1a1a1a, 0x2f2f33, 0x332a22, 0x141414],
    围巾: ['无'], 围巾色: [0x000000]
  },
  {
    风格: '工装', 数量: 8,
    上衣: ['衬衫', '卫衣'], 上衣色: [0xb8520f, 0x1e6b45, 0x52331b, 0x3a3f4c, 0x8a6a3a, 0x2f4a3a, 0x6a4a2a, 0x4a4a50],
    下装: ['工装裤'], 下装色: [0x3a4a3a, 0x4a3a2a, 0x2a3a4a, 0x33382f, 0x24282d, 0x3a3a40, 0x2f2822, 0x22303a],
    外套: ['夹克', '马甲'], 外套色: [0xb8520f, 0x1e6b45, 0x3a3f4c, 0x52331b, 0x2f4a3a, 0x4a4a50, 0x6a4a2a, 0x24282d],
    帽: ['毛线帽', '棒球帽'], 帽色: [0x2a2a30, 0xb8520f, 0x1e6b45, 0x3a3f4c, 0x4a3a2a, 0x2f3a30, 0x1a1a1e, 0x33382f],
    背包: ['无'], 背包色: [0x000000],
    鞋: ['工装靴'], 鞋色: [0x1a1410, 0x241a12, 0x2a2a2c, 0x14100c, 0x332a22, 0x1a1a1a, 0x222226, 0x2f2f33],
    围巾: ['无'], 围巾色: [0x000000]
  }
]);

function 取色(色板: readonly number[], 序: number, 偏移: number): number {
  return 色板[(序 + 偏移) % 色板.length];
}

function 取种类<T extends string>(池: readonly T[], 序: number, 偏移: number): T {
  return 池[(序 + 偏移) % 池.length];
}

function 造面部(序: number, 性别: 性别): 面部特征 {
  return {
    眉: 取种类(眉形表, 序, 0),
    眼: 取种类(眼形表, 序, 1),
    嘴: 取种类(嘴形表, 序, 2),
    胡须: 性别 === '男' ? 取种类(胡须表, 序, 0) : '无'
  };
}

function 构建外观表(): 行人外观[] {
  const 表: 行人外观[] = [];
  let 编号 = 0;
  for (let r = 0; r < 配方表.length; r++) {
    const 方 = 配方表[r];
    for (let i = 0; i < 方.数量; i++) {
      const 性别: 性别 = (i + r) % 2 === 0 ? '男' : '女';
      const 体型 = 体型表[(i + r) % 体型表.length];
      const 年龄层 = 年龄层表[(i * 2 + r) % 年龄层表.length];
      const 发型 = 发型表[(i * 3 + r * 7) % 发型表.length];
      编号++;
      表.push({
        id: `外观-${String(编号).padStart(3, '0')}`,
        风格: 方.风格,
        性别,
        体型,
        年龄层,
        发型,
        发色: 取色(发色表, i, r),
        肤色: 取色(肤色表, i, r + 1),
        上衣: { 种类: 取种类(方.上衣, i, r), 颜色: 取色(方.上衣色, i, r) },
        下装: { 种类: 取种类(方.下装, i, r + 1), 颜色: 取色(方.下装色, i, r + 1) },
        外套: { 种类: 取种类(方.外套, i, r), 颜色: 取色(方.外套色, i, r + 2) },
        帽: { 种类: 取种类(方.帽, i, r), 颜色: 取色(方.帽色, i, r) },
        背包: { 种类: 取种类(方.背包, i, r), 颜色: 取色(方.背包色, i, r + 3) },
        鞋: { 种类: 取种类(方.鞋, i, r), 颜色: 取色(方.鞋色, i, r) },
        围巾: { 种类: 取种类(方.围巾, i, r), 颜色: 取色(方.围巾色, i, r) },
        面部: 造面部(i, 性别)
      });
    }
  }
  return 表;
}

export const 行人外观表: readonly 行人外观[] = Object.freeze(构建外观表());

export function 外观签名(外观: 行人外观): string {
  return [
    外观.风格, 外观.性别, 外观.体型, 外观.年龄层, 外观.发型,
    外观.肤色, 外观.发色,
    外观.上衣.种类, 外观.上衣.颜色,
    外观.下装.种类, 外观.下装.颜色,
    外观.外套.种类, 外观.外套.颜色,
    外观.帽.种类, 外观.帽.颜色,
    外观.背包.种类, 外观.背包.颜色,
    外观.鞋.种类, 外观.鞋.颜色,
    外观.围巾.种类, 外观.围巾.颜色,
    外观.面部.眉, 外观.面部.眼, 外观.面部.嘴, 外观.面部.胡须
  ].join('|');
}

export function 外观组合重复(): readonly string[] {
  const 见 = new Set<string>();
  const 重: string[] = [];
  for (const 外观 of 行人外观表) {
    const 签 = 外观签名(外观);
    if (见.has(签)) 重.push(外观.id);
    else 见.add(签);
  }
  return 重;
}

export type 区域 = '商业区' | '海滩' | '夜店' | '警区' | '住宅区' | '公园' | '工业区';

export const 区域表: readonly 区域[] = Object.freeze(['商业区', '海滩', '夜店', '警区', '住宅区', '公园', '工业区'] as const);

export const 区域风格表: Readonly<Record<区域, readonly 风格标签[]>> = Object.freeze({
  商业区: Object.freeze(['正装', '商务休闲'] as const),
  海滩: Object.freeze(['海滩休闲'] as const),
  夜店: Object.freeze(['夜装', '商务休闲'] as const),
  警区: Object.freeze(['制服'] as const),
  住宅区: Object.freeze(['住宅休闲', '公园运动'] as const),
  公园: Object.freeze(['公园运动', '住宅休闲'] as const),
  工业区: Object.freeze(['工装', '商务休闲'] as const)
});

function 时段允许风格(风格: 风格标签, 时段: 时段): boolean {
  if (风格 === '夜装') return 时段 === '夜晚' || 时段 === '深夜';
  if (风格 === '公园运动') return 时段 === '黎明' || 时段 === '白天' || 时段 === '黄昏';
  if (风格 === '工装') return 时段 !== '深夜';
  return true;
}

export function 外观风格可选(区域: 区域, 时段: 时段): readonly 风格标签[] {
  const 区域风格 = 区域风格表[区域] ?? 区域风格表.商业区;
  const 过 = 区域风格.filter((风格) => 时段允许风格(风格, 时段));
  return 过.length ? 过 : 区域风格;
}

export function 按区域时段取外观(区域: 区域, 时段: 时段, 序号: number): 行人外观 {
  const 风格们 = 外观风格可选(区域, 时段);
  const 风格 = 风格们[((Number.isFinite(序号) ? 序号 : 0) % 风格们.length + 风格们.length) % 风格们.length];
  const 候选 = 行人外观表.filter((外观) => 外观.风格 === 风格);
  const 池 = 候选.length ? 候选 : 行人外观表;
  const 序 = Math.floor(Number.isFinite(序号) ? 序号 : 0);
  return 池[((序 % 池.length) + 池.length) % 池.length];
}

export const 打伞概率 = 1;
export const 打伞雨量阈值 = 0.25;

export function 是否打伞(输入: { 雨量: number; 室内?: boolean }): boolean {
  if (输入.室内 === true) return false;
  return Number.isFinite(输入.雨量) && 输入.雨量 >= 打伞雨量阈值 && 打伞概率 >= 1;
}

export const 行人环境默认 = Object.freeze({ 区域: '住宅区' as 区域, 时段: '白天' as 时段, 雨量: 0 });

export type 行为 = '走路' | '慢跑' | '打电话' | '抽烟' | '拍照' | '打伞' | '排队' | '看手机' | '交谈';

export const 行为表: Readonly<Record<行为, {
  基础速度: number;
  可移动: boolean;
  成对: boolean;
  雨天专属: boolean;
  可用时段: readonly 时段[];
}>> = Object.freeze({
  走路: Object.freeze({ 基础速度: 1.2, 可移动: true, 成对: false, 雨天专属: false, 可用时段: Object.freeze(['黎明', '白天', '黄昏', '夜晚', '深夜'] as const) }),
  慢跑: Object.freeze({ 基础速度: 2.6, 可移动: true, 成对: false, 雨天专属: false, 可用时段: Object.freeze(['黎明', '白天', '黄昏'] as const) }),
  打电话: Object.freeze({ 基础速度: 1.0, 可移动: true, 成对: false, 雨天专属: false, 可用时段: Object.freeze(['黎明', '白天', '黄昏', '夜晚', '深夜'] as const) }),
  抽烟: Object.freeze({ 基础速度: 0.5, 可移动: true, 成对: false, 雨天专属: false, 可用时段: Object.freeze(['黄昏', '夜晚', '深夜'] as const) }),
  拍照: Object.freeze({ 基础速度: 0.4, 可移动: true, 成对: false, 雨天专属: false, 可用时段: Object.freeze(['白天', '黄昏'] as const) }),
  打伞: Object.freeze({ 基础速度: 1.1, 可移动: true, 成对: false, 雨天专属: true, 可用时段: Object.freeze(['黎明', '白天', '黄昏', '夜晚', '深夜'] as const) }),
  排队: Object.freeze({ 基础速度: 0.0, 可移动: false, 成对: false, 雨天专属: false, 可用时段: Object.freeze(['夜晚', '深夜'] as const) }),
  看手机: Object.freeze({ 基础速度: 0.9, 可移动: true, 成对: false, 雨天专属: false, 可用时段: Object.freeze(['黎明', '白天', '黄昏', '夜晚', '深夜'] as const) }),
  交谈: Object.freeze({ 基础速度: 0.0, 可移动: false, 成对: true, 雨天专属: false, 可用时段: Object.freeze(['黎明', '白天', '黄昏', '夜晚', '深夜'] as const) })
});

export const 行为表项: readonly 行为[] = Object.freeze(['走路', '慢跑', '打电话', '抽烟', '拍照', '打伞', '排队', '看手机', '交谈'] as const);

const 区域行为池: Readonly<Record<区域, readonly 行为[]>> = Object.freeze({
  商业区: Object.freeze(['走路', '打电话', '看手机', '交谈'] as const),
  海滩: Object.freeze(['走路', '拍照', '交谈'] as const),
  夜店: Object.freeze(['走路', '排队', '交谈', '抽烟'] as const),
  警区: Object.freeze(['走路', '交谈'] as const),
  住宅区: Object.freeze(['走路', '慢跑', '看手机', '交谈'] as const),
  公园: Object.freeze(['走路', '慢跑', '拍照', '交谈'] as const),
  工业区: Object.freeze(['走路', '抽烟', '打电话'] as const)
});

export function 按上下文选行为(区域: 区域, 时段: 时段, 雨量: number, 序号: number): 行为 {
  if (是否打伞({ 雨量 })) return '打伞';
  const 池 = (区域行为池[区域] ?? 区域行为池.商业区).filter((行为) => 行为表[行为].可用时段.includes(时段));
  const 实 = 池.length ? 池 : (区域行为池[区域] ?? ['走路']);
  const 序 = Math.floor(Number.isFinite(序号) ? 序号 : 0);
  return 实[((序 % 实.length) + 实.length) % 实.length];
}

export function 行为可移动(行为: 行为): boolean {
  return 行为表[行为].可移动;
}

export function 行为速度(行为: 行为): number {
  return 行为表[行为].基础速度;
}

export const 行人LOD距离阈值米 = Object.freeze({ 中景: 35, 远景: 95, 裁剪: 150 });

export type 行人LOD档 = '近景' | '中景' | '远景' | '裁剪';

export function 取行人LOD档(距离米: number): 行人LOD档 {
  const 距 = Number.isFinite(距离米) ? 距离米 : 行人LOD距离阈值米.裁剪 + 1;
  if (距 <= 行人LOD距离阈值米.中景) return '近景';
  if (距 <= 行人LOD距离阈值米.远景) return '中景';
  if (距 <= 行人LOD距离阈值米.裁剪) return '远景';
  return '裁剪';
}

export const 行人LOD系数 = Object.freeze({ 近景: 0.22, 中景: 0.45, 远景: 0.33 });

export const 行人裁剪倍率: Readonly<Record<画质档位, number>> = Object.freeze({ low: 0.7, medium: 0.85, high: 1 });

export function 远景裁剪距离(档位: 画质档位): number {
  return Math.round(行人LOD距离阈值米.裁剪 * 行人裁剪倍率[档位]);
}

export function 行人档位预算(档位: 画质档位): Record<'近景' | '中景' | '远景', number> {
  const 上限 = 画质预设表[档位].行人上限;
  const 近景 = Math.round(上限 * 行人LOD系数.近景);
  const 中景 = Math.round(上限 * 行人LOD系数.中景);
  const 远景 = 上限 - 近景 - 中景;
  return { 近景, 中景, 远景 };
}

export function 远景实例预算(档位: 画质档位): number {
  return 行人档位预算(档位).远景;
}

export function 远景合批键(外观: 行人外观): string {
  return `${外观.风格}|${外观.上衣.种类}|${外观.上衣.颜色}|${外观.下装.种类}|${外观.下装.颜色}|${外观.发型}`;
}

export function 远景批数(外观们: readonly 行人外观[]): number {
  return new Set(外观们.map((外观) => 远景合批键(外观))).size;
}

export function 外观表违规(): readonly string[] {
  const 违规: string[] = [];
  const 合法性别 = new Set(['男', '女']);
  const 合法体型 = new Set(体型表);
  const 合法年龄 = new Set(年龄层表);
  const 合法发型 = new Set(发型表);
  const 合法风格 = new Set(风格表);
  for (const 外观 of 行人外观表) {
    if (!外观.id) 违规.push('外观缺 id');
    if (!合法性别.has(外观.性别)) 违规.push(`${外观.id}｜非法性别 ${外观.性别}`);
    if (!合法体型.has(外观.体型)) 违规.push(`${外观.id}｜非法体型 ${外观.体型}`);
    if (!合法年龄.has(外观.年龄层)) 违规.push(`${外观.id}｜非法年龄层 ${外观.年龄层}`);
    if (!合法发型.has(外观.发型)) 违规.push(`${外观.id}｜非法发型 ${外观.发型}`);
    if (!合法风格.has(外观.风格)) 违规.push(`${外观.id}｜非法风格 ${外观.风格}`);
    if (!(外观.上衣.颜色 >= 0 && 外观.上衣.颜色 <= 0xffffff)) 违规.push(`${外观.id}｜上衣色越界`);
    if (!(外观.下装.颜色 >= 0 && 外观.下装.颜色 <= 0xffffff)) 违规.push(`${外观.id}｜下装色越界`);
    if (!(外观.肤色 >= 0 && 外观.肤色 <= 0xffffff)) 违规.push(`${外观.id}｜肤色越界`);
  }
  return 违规;
}
