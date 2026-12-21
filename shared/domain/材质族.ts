import { 画质预设表, type 画质档位 } from './画质档.js';

export type 材质族名 = '车漆' | '车玻璃' | '砖石' | '混凝土' | '金属' | '木材' | '橡胶' | '塑料';

export interface 材质族规格 {
  法线强度: readonly [number, number];
  粗糙度: readonly [number, number];
  金属度: readonly [number, number];
  清漆?: readonly [number, number];
  透光?: readonly [number, number];
  贴图边长上限: number;
  各向异性上限: number;
}

export interface 材质族样本 {
  族: 材质族名;
  名称: string;
  法线强度: number;
  粗糙度: number;
  金属度: number;
  清漆?: number;
  透光?: number;
}

export const 材质族表: Readonly<Record<材质族名, 材质族规格>> = Object.freeze({
  车漆: Object.freeze({
    法线强度: Object.freeze([0.12, 0.18] as const),
    粗糙度: Object.freeze([0.06, 0.16] as const),
    金属度: Object.freeze([0.45, 0.6] as const),
    清漆: Object.freeze([0.85, 1] as const),
    贴图边长上限: 512,
    各向异性上限: 8
  }),
  车玻璃: Object.freeze({
    法线强度: Object.freeze([0.03, 0.08] as const),
    粗糙度: Object.freeze([0.03, 0.09] as const),
    金属度: Object.freeze([0, 0.15] as const),
    清漆: Object.freeze([0.9, 1] as const),
    透光: Object.freeze([0.55, 0.78] as const),
    贴图边长上限: 256,
    各向异性上限: 4
  }),
  砖石: Object.freeze({
    法线强度: Object.freeze([0.35, 0.55] as const),
    粗糙度: Object.freeze([0.72, 0.86] as const),
    金属度: Object.freeze([0, 0.08] as const),
    贴图边长上限: 1024,
    各向异性上限: 8
  }),
  混凝土: Object.freeze({
    法线强度: Object.freeze([0.18, 0.3] as const),
    粗糙度: Object.freeze([0.82, 0.95] as const),
    金属度: Object.freeze([0, 0.05] as const),
    贴图边长上限: 768,
    各向异性上限: 4
  }),
  金属: Object.freeze({
    法线强度: Object.freeze([0.1, 0.2] as const),
    粗糙度: Object.freeze([0.28, 0.55] as const),
    金属度: Object.freeze([0.72, 0.95] as const),
    贴图边长上限: 512,
    各向异性上限: 8
  }),
  木材: Object.freeze({
    法线强度: Object.freeze([0.12, 0.22] as const),
    粗糙度: Object.freeze([0.55, 0.72] as const),
    金属度: Object.freeze([0, 0.05] as const),
    贴图边长上限: 512,
    各向异性上限: 4
  }),
  橡胶: Object.freeze({
    法线强度: Object.freeze([0.22, 0.34] as const),
    粗糙度: Object.freeze([0.62, 0.84] as const),
    金属度: Object.freeze([0, 0.03] as const),
    贴图边长上限: 256,
    各向异性上限: 4
  }),
  塑料: Object.freeze({
    法线强度: Object.freeze([0.04, 0.12] as const),
    粗糙度: Object.freeze([0.26, 0.48] as const),
    金属度: Object.freeze([0, 0.05] as const),
    清漆: Object.freeze([0, 0.45] as const),
    贴图边长上限: 256,
    各向异性上限: 4
  })
});

export const 材质族名表: readonly 材质族名[] = Object.freeze(Object.keys(材质族表) as 材质族名[]);

function 越界(值: number, 区间: readonly [number, number]): boolean {
  return !Number.isFinite(值) || 值 < 区间[0] - 1e-6 || 值 > 区间[1] + 1e-6;
}

export function 材质族违规(样本: 材质族样本): string[] {
  const 规格 = 材质族表[样本.族];
  if (!规格) return [`${样本.名称}｜未知材质族 ${样本.族}`];
  const 违规: string[] = [];
  if (越界(样本.法线强度, 规格.法线强度)) 违规.push(`${样本.名称}｜法线强度 ${样本.法线强度} 超出 ${样本.族} 区间 ${规格.法线强度.join('–')}`);
  if (越界(样本.粗糙度, 规格.粗糙度)) 违规.push(`${样本.名称}｜粗糙度 ${样本.粗糙度} 超出 ${样本.族} 区间 ${规格.粗糙度.join('–')}`);
  if (越界(样本.金属度, 规格.金属度)) 违规.push(`${样本.名称}｜金属度 ${样本.金属度} 超出 ${样本.族} 区间 ${规格.金属度.join('–')}`);
  if (规格.清漆 && 样本.清漆 !== undefined && 越界(样本.清漆, 规格.清漆)) 违规.push(`${样本.名称}｜清漆 ${样本.清漆} 超出 ${样本.族} 区间 ${规格.清漆.join('–')}`);
  if (规格.透光 && 样本.透光 !== undefined && 越界(样本.透光, 规格.透光)) 违规.push(`${样本.名称}｜透光 ${样本.透光} 超出 ${样本.族} 区间 ${规格.透光.join('–')}`);
  return 违规;
}

export function 同族一致性(样本表: readonly 材质族样本[]): string[] {
  const 违规: string[] = [];
  const 分族 = new Map<材质族名, 材质族样本[]>();
  for (const 样本 of 样本表) {
    违规.push(...材质族违规(样本));
    const 组 = 分族.get(样本.族) ?? [];
    组.push(样本);
    分族.set(样本.族, 组);
  }
  for (const [族, 组] of 分族) {
    if (组.length < 2) continue;
    const 规格 = 材质族表[族];
    for (const 键 of ['法线强度', '粗糙度'] as const) {
      const 值们 = 组.map((样本) => 样本[键]);
      const 跨 = Math.max(...值们) - Math.min(...值们);
      const 允许 = 规格[键][1] - 规格[键][0];
      if (跨 > 允许 + 1e-6) 违规.push(`${族}｜${键} 族内跨度 ${跨.toFixed(3)} 超过固定区间宽度 ${允许.toFixed(3)}`);
    }
  }
  return 违规;
}

export function 取族贴图边长(族: 材质族名, 档位: 画质档位): number {
  return Math.min(画质预设表[档位].程序化贴图边长, 材质族表[族].贴图边长上限);
}

export function 取族各向异性(族: 材质族名, 档位: 画质档位): number {
  return Math.min(画质预设表[档位].各向异性级别, 材质族表[族].各向异性上限);
}

export type 贴图族名 =
  | '沥青'
  | '人行道板'
  | '混凝土'
  | '红砖'
  | '白色灰泥'
  | '洞石'
  | '花岗岩'
  | '木材'
  | '深色金属'
  | '镀铬'
  | '玻璃'
  | '屋顶沥青卷材';

export type 贴图种类名 = '反照率' | '法线' | '粗糙度' | '金属AO' | '高度';

export type 贴图UV模式 = '世界平铺' | '模型UV';

export interface 贴图尺寸 {
  反照率: number;
  法线: number;
  粗糙度: number;
  金属AO: number;
  高度: number;
}

export interface 贴图案据项 {
  基名: string;
  中文名: string;
  平铺米: number;
  法线强度: number;
  起伏尺度: number;
  粗糙度: readonly [number, number];
  金属度: number;
  底色调: string;
  对比: number;
  尺寸: 贴图尺寸;
  UV模式: 贴图UV模式;
}

export const 贴图案据: Record<贴图族名, 贴图案据项> = {
  "沥青": { "基名": "asphalt", "中文名": "沥青", "平铺米": 1, "起伏尺度": 0.03, "法线强度": 0.62, "粗糙度": [0.62, 0.84], "金属度": 0, "底色调": "#3b3d40", "对比": 0.34, "尺寸": { "反照率": 1024, "法线": 512, "粗糙度": 512, "金属AO": 512, "高度": 256 }, "UV模式": "世界平铺" },
  "人行道板": { "基名": "pavement", "中文名": "人行道板", "平铺米": 1.524, "起伏尺度": 0.016, "法线强度": 0.48, "粗糙度": [0.7, 0.9], "金属度": 0, "底色调": "#a09a90", "对比": 0.22, "尺寸": { "反照率": 1024, "法线": 512, "粗糙度": 512, "金属AO": 512, "高度": 256 }, "UV模式": "世界平铺" },
  "混凝土": { "基名": "concrete", "中文名": "混凝土", "平铺米": 2, "起伏尺度": 0.018, "法线强度": 0.28, "粗糙度": [0.8, 0.95], "金属度": 0, "底色调": "#9a978f", "对比": 0.18, "尺寸": { "反照率": 512, "法线": 512, "粗糙度": 256, "金属AO": 256, "高度": 128 }, "UV模式": "世界平铺" },
  "红砖": { "基名": "brick", "中文名": "红砖", "平铺米": 0.6, "起伏尺度": 0.016, "法线强度": 0.54, "粗糙度": [0.74, 0.9], "金属度": 0, "底色调": "#8e4536", "对比": 0.3, "尺寸": { "反照率": 1024, "法线": 512, "粗糙度": 512, "金属AO": 512, "高度": 256 }, "UV模式": "世界平铺" },
  "白色灰泥": { "基名": "plaster", "中文名": "白色灰泥", "平铺米": 1.5, "起伏尺度": 0.012, "法线强度": 0.2, "粗糙度": [0.82, 0.96], "金属度": 0, "底色调": "#d9d2c4", "对比": 0.1, "尺寸": { "反照率": 512, "法线": 512, "粗糙度": 256, "金属AO": 256, "高度": 128 }, "UV模式": "世界平铺" },
  "洞石": { "基名": "travertine", "中文名": "洞石", "平铺米": 1.2, "起伏尺度": 0.016, "法线强度": 0.36, "粗糙度": [0.62, 0.8], "金属度": 0, "底色调": "#cfc1a4", "对比": 0.2, "尺寸": { "反照率": 1024, "法线": 512, "粗糙度": 512, "金属AO": 512, "高度": 256 }, "UV模式": "世界平铺" },
  "花岗岩": { "基名": "granite", "中文名": "花岗岩", "平铺米": 1, "起伏尺度": 0.014, "法线强度": 0.26, "粗糙度": [0.44, 0.66], "金属度": 0, "底色调": "#6f6b68", "对比": 0.24, "尺寸": { "反照率": 512, "法线": 512, "粗糙度": 256, "金属AO": 256, "高度": 128 }, "UV模式": "世界平铺" },
  "木材": { "基名": "wood", "中文名": "木材", "平铺米": 1, "起伏尺度": 0.012, "法线强度": 0.22, "粗糙度": [0.55, 0.74], "金属度": 0, "底色调": "#8a5a34", "对比": 0.28, "尺寸": { "反照率": 512, "法线": 512, "粗糙度": 256, "金属AO": 256, "高度": 128 }, "UV模式": "世界平铺" },
  "深色金属": { "基名": "darkmetal", "中文名": "深色金属", "平铺米": 1, "起伏尺度": 0.012, "法线强度": 0.3, "粗糙度": [0.28, 0.52], "金属度": 0.82, "底色调": "#33383b", "对比": 0.16, "尺寸": { "反照率": 512, "法线": 512, "粗糙度": 256, "金属AO": 256, "高度": 128 }, "UV模式": "世界平铺" },
  "镀铬": { "基名": "chrome", "中文名": "镀铬", "平铺米": 0.5, "起伏尺度": 0.006, "法线强度": 0.08, "粗糙度": [0.04, 0.16], "金属度": 1, "底色调": "#c8cccd", "对比": 0.06, "尺寸": { "反照率": 256, "法线": 256, "粗糙度": 256, "金属AO": 128, "高度": 128 }, "UV模式": "世界平铺" },
  "玻璃": { "基名": "glass", "中文名": "玻璃", "平铺米": 1, "起伏尺度": 0.006, "法线强度": 0.12, "粗糙度": [0.02, 0.12], "金属度": 0, "底色调": "#16232e", "对比": 0.04, "尺寸": { "反照率": 0, "法线": 512, "粗糙度": 256, "金属AO": 0, "高度": 0 }, "UV模式": "世界平铺" },
  "屋顶沥青卷材": { "基名": "roofroll", "中文名": "屋顶沥青卷材", "平铺米": 2, "起伏尺度": 0.02, "法线强度": 0.5, "粗糙度": [0.7, 0.92], "金属度": 0, "底色调": "#3f4142", "对比": 0.26, "尺寸": { "反照率": 512, "法线": 512, "粗糙度": 256, "金属AO": 256, "高度": 128 }, "UV模式": "世界平铺" }
};

export type 图集名 = '标线' | '涂鸦' | '招牌';

export interface 图集据项 {
  基名: string;
  中文名: string;
  边长: number;
  列: number;
  行: number;
  单格像素: number;
  条目: readonly string[];
}

export const 贴图集据: Record<图集名, 图集据项> = {
  "标线": { "基名": "decal-atlas", "中文名": "路面标线与井盖", "边长": 1024, "列": 4, "行": 4, "单格像素": 256, "条目": ["虚线", "实线", "停止线", "双黄线", "直行箭头", "左转箭头", "斑马线", "圆形井盖", "方形井盖", "消防栓位", "修补块", "油渍", "车位线", "双白线", "减速带", "排水篦"] },
  "涂鸦": { "基名": "graffiti-atlas", "中文名": "涂鸦", "边长": 1024, "列": 4, "行": 2, "单格像素": 256, "条目": ["喷溅签", "泡泡字", "斜纹带", "星爆", "箭头涂", "皇冠", "泼漆", "裂线"] },
  "招牌": { "基名": "sign-atlas", "中文名": "店面招牌", "边长": 1024, "列": 4, "行": 3, "单格像素": 256, "条目": ["店面.小馆", "店面.药房", "店面.书店", "店面.熟食", "店面.钟表", "橱窗.便利店", "橱窗.咖啡烘焙", "橱窗.书碟", "橱窗.街坊熟食", "橱窗.洗衣", "橱窗.花店", "橱窗.五金"] }
};

export const 贴图族名表: readonly 贴图族名[] = Object.freeze(Object.keys(贴图案据) as 贴图族名[]);
export const 图集名表: readonly 图集名[] = Object.freeze(Object.keys(贴图集据) as 图集名[]);

export const 贴图种类后缀: Readonly<Record<贴图种类名, string>> = Object.freeze({
  反照率: 'albedo',
  法线: 'normal',
  粗糙度: 'roughness',
  金属AO: 'metal-ao',
  高度: 'height'
});

export const 贴图种类名表: readonly 贴图种类名[] = Object.freeze(Object.keys(贴图种类后缀) as 贴图种类名[]);

export const 贴图总字节预算 = 12 * 1024 * 1024;
export const 各向异性硬上限 = 8;
export const 反照率平均亮度区间: readonly [number, number] = Object.freeze([0.14, 0.9] as const);
export const 反照率饱和上限 = 0.62;

export function 取贴图相对路径(族: 贴图族名, 种类: 贴图种类名): string {
  return `textures/${贴图案据[族].基名}-${贴图种类后缀[种类]}.png`;
}

export function 取图集相对路径(图集: 图集名): string {
  return `textures/${贴图集据[图集].基名}.png`;
}

export function 族有贴图(族: 贴图族名, 种类: 贴图种类名): boolean {
  return 贴图案据[族].尺寸[种类] > 0;
}

export function 族贴图清单(族: 贴图族名): 贴图种类名[] {
  return 贴图种类名表.filter((种类) => 族有贴图(族, 种类));
}

export function 取图集格UV(图集: 图集名, 序号: number): readonly [number, number, number, number] {
  const 据 = 贴图集据[图集];
  const 总格 = 据.列 * 据.行;
  const 位 = ((Math.floor(序号) % 总格) + 总格) % 总格;
  const 列 = 位 % 据.列;
  const 行 = Math.floor(位 / 据.列);
  const 宽 = 1 / 据.列;
  const 高 = 1 / 据.行;
  return Object.freeze([列 * 宽, 1 - (行 + 1) * 高, 宽, 高] as const);
}

export function 取图集条目序号(图集: 图集名, 条目: string): number {
  return 贴图集据[图集].条目.indexOf(条目);
}

export function 贴图预算统计(字节表: Readonly<Record<string, number>>): number {
  return Object.values(字节表).reduce((和, 值) => 和 + (Number.isFinite(值) ? Math.max(0, 值) : 0), 0);
}

export const 图集取样内缩 = 0.0018;
export const 斑马线格内条纹数 = 6;

export function 取图集条目UV(图集: 图集名, 条目: string): readonly [number, number, number, number] {
  const 序 = 取图集条目序号(图集, 条目);
  return 取图集格UV(图集, 序 < 0 ? 0 : 序);
}

export type 标线贴花类型 =
  | '虚线'
  | '实线'
  | '停止线'
  | '双黄线'
  | '直行箭头'
  | '左转箭头'
  | '斑马线'
  | '圆形井盖'
  | '方形井盖'
  | '消防栓位'
  | '修补块'
  | '油渍'
  | '车位线'
  | '双白线'
  | '减速带'
  | '排水篦';

export interface 标线条目规格 {
  占用: readonly [number, number, number, number];
  沿长重复米: number;
  轴向交换: boolean;
}

export const 标线条目表: Readonly<Record<标线贴花类型, 标线条目规格>> = Object.freeze({
  虚线: Object.freeze({ 占用: Object.freeze([0, 1, 0.39, 0.61] as const), 沿长重复米: 2.4, 轴向交换: false }),
  实线: Object.freeze({ 占用: Object.freeze([0, 1, 0.39, 0.61] as const), 沿长重复米: 7, 轴向交换: false }),
  停止线: Object.freeze({ 占用: Object.freeze([0, 1, 0.34, 0.66] as const), 沿长重复米: 5, 轴向交换: false }),
  双黄线: Object.freeze({ 占用: Object.freeze([0, 1, 0.415, 0.585] as const), 沿长重复米: 6, 轴向交换: false }),
  直行箭头: Object.freeze({ 占用: Object.freeze([0.27, 0.73, 0.19, 0.79] as const), 沿长重复米: 1, 轴向交换: true }),
  左转箭头: Object.freeze({ 占用: Object.freeze([0.27, 0.59, 0.23, 0.77] as const), 沿长重复米: 1, 轴向交换: true }),
  斑马线: Object.freeze({ 占用: Object.freeze([0.06, 0.94, 0, 1] as const), 沿长重复米: 1.2, 轴向交换: true }),
  圆形井盖: Object.freeze({ 占用: Object.freeze([0.078, 0.922, 0.078, 0.922] as const), 沿长重复米: 1, 轴向交换: false }),
  方形井盖: Object.freeze({ 占用: Object.freeze([0.12, 0.88, 0.12, 0.88] as const), 沿长重复米: 1, 轴向交换: false }),
  消防栓位: Object.freeze({ 占用: Object.freeze([0.16, 0.84, 0.21, 0.89] as const), 沿长重复米: 1.2, 轴向交换: false }),
  修补块: Object.freeze({ 占用: Object.freeze([0.2, 0.8, 0.28, 0.72] as const), 沿长重复米: 1, 轴向交换: false }),
  油渍: Object.freeze({ 占用: Object.freeze([0.02, 0.98, 0.02, 0.98] as const), 沿长重复米: 1, 轴向交换: false }),
  车位线: Object.freeze({ 占用: Object.freeze([0.16, 0.84, 0.2, 0.74] as const), 沿长重复米: 6.4, 轴向交换: false }),
  双白线: Object.freeze({ 占用: Object.freeze([0, 1, 0.42, 0.58] as const), 沿长重复米: 6, 轴向交换: false }),
  减速带: Object.freeze({ 占用: Object.freeze([0, 1, 0.38, 0.62] as const), 沿长重复米: 1, 轴向交换: false }),
  排水篦: Object.freeze({ 占用: Object.freeze([0.3, 0.7, 0.16, 0.84] as const), 沿长重复米: 1, 轴向交换: true })
});

export function 取图集取样UV(图集: 图集名, 格号: number, 局部u: number, 局部v: number): readonly [number, number] {
  const [格u, 格v, 格宽, 格高] = 取图集格UV(图集, 格号);
  const u = Math.min(1, Math.max(0, 局部u));
  const v = Math.min(1, Math.max(0, 局部v));
  return Object.freeze([
    格u + 格宽 * (图集取样内缩 + u * (1 - 2 * 图集取样内缩)),
    格v + 格高 * (图集取样内缩 + v * (1 - 2 * 图集取样内缩))
  ] as const);
}

export function 取标线纹理UV(条目: string, 沿线米: number, 带内: number): readonly [number, number] {
  const 据 = 贴图集据.标线;
  const 规 = 标线条目表[条目 as 标线贴花类型] ?? 标线条目表.实线;
  const [格u, 格v] = 取图集条目UV('标线', 条目);
  const 宽 = (1 - 图集取样内缩 * 2) / 据.列;
  const 高 = (1 - 图集取样内缩 * 2) / 据.行;
  const 横 = Math.min(1, Math.max(0, 带内));
  const 沿 = 规.沿长重复米 > 0 ? ((沿线米 / 规.沿长重复米) % 1 + 1) % 1 : 0;
  const [u0, u1, v0, v1] = 规.占用;
  const 局部u = 规.轴向交换 ? u0 + (u1 - u0) * 横 : u0 + (u1 - u0) * 沿;
  const 局部v = 规.轴向交换 ? v0 + (v1 - v0) * 沿 : v0 + (v1 - v0) * 横;
  return Object.freeze([
    格u + 图集取样内缩 / 据.列 + 局部u * 宽,
    格v + 图集取样内缩 / 据.行 + 局部v * 高
  ] as const);
}

export type 道路类型 = '大道' | '街道';

export interface 道路标线参数 {
  车道线宽米: number;
  虚线期长米: number;
  虚线占空: number;
  双黄线宽米: number;
  停止线宽米: number;
  斑马线期长米: number;
  斑马线占空: number;
  斑马线深米: number;
  斑马线边距米: number;
  车位线宽米: number;
  边线内缩米: number;
  箭头长米: number;
  箭头宽米: number;
  路口箭头距米: number;
  车道线长距米: number;
}

export const 道路标线参数表: Readonly<Record<道路类型, 道路标线参数>> = Object.freeze({
  大道: Object.freeze({
    车道线宽米: 0.14,
    虚线期长米: 12,
    虚线占空: 0.32,
    双黄线宽米: 0.36,
    停止线宽米: 0.5,
    斑马线期长米: 1.2,
    斑马线占空: 0.5,
    斑马线深米: 2.2,
    斑马线边距米: 0.15,
    车位线宽米: 0.12,
    边线内缩米: 0.2,
    箭头长米: 5.2,
    箭头宽米: 1.5,
    路口箭头距米: 9,
    车道线长距米: 200
  }),
  街道: Object.freeze({
    车道线宽米: 0.12,
    虚线期长米: 10,
    虚线占空: 0.3,
    双黄线宽米: 0.32,
    停止线宽米: 0.42,
    斑马线期长米: 1.05,
    斑马线占空: 0.5,
    斑马线深米: 2,
    斑马线边距米: 0.13,
    车位线宽米: 0.1,
    边线内缩米: 0.16,
    箭头长米: 4.4,
    箭头宽米: 1.25,
    路口箭头距米: 7,
    车道线长距米: 160
  })
});

export function 判定道路类型(车道数: number, 半宽米: number): 道路类型 {
  return 车道数 >= 4 || 半宽米 >= 9 ? '大道' : '街道';
}

export type 路面贴花名 = '井盖' | '方形井盖' | '排水篦' | '修补块' | '油渍' | '消防栓位';

export interface 路面贴花规格 {
  条目: 标线贴花类型;
  长米: number;
  宽米: number;
  间距米: number;
  概率: number;
  路缘偏移米: number;
}

export const 路面点状贴花表: Readonly<Record<路面贴花名, 路面贴花规格>> = Object.freeze({
  井盖: Object.freeze({ 条目: '圆形井盖', 长米: 0.9, 宽米: 0.9, 间距米: 21, 概率: 0.55, 路缘偏移米: -3.4 }),
  方形井盖: Object.freeze({ 条目: '方形井盖', 长米: 0.82, 宽米: 0.82, 间距米: 38, 概率: 0.4, 路缘偏移米: -1.9 }),
  排水篦: Object.freeze({ 条目: '排水篦', 长米: 1.15, 宽米: 1.15, 间距米: 17, 概率: 0.62, 路缘偏移米: -0.42 }),
  修补块: Object.freeze({ 条目: '修补块', 长米: 4.35, 宽米: 3.92, 间距米: 42, 概率: 0.45, 路缘偏移米: -5.2 }),
  油渍: Object.freeze({ 条目: '油渍', 长米: 2.45, 宽米: 1.85, 间距米: 28, 概率: 0.5, 路缘偏移米: -3.1 }),
  消防栓位: Object.freeze({ 条目: '消防栓位', 长米: 1.4, 宽米: 1.4, 间距米: 96, 概率: 0.5, 路缘偏移米: -1.35 })
});

export const 贴花深度偏移表 = Object.freeze({
  路面米: 0.012,
  涂鸦米: 0.018,
  索引偏置: -3
});

export const 贴花深度偏移合法区间: readonly [number, number] = Object.freeze([0.002, 0.05] as const);

export const 贴花预算表 = Object.freeze({
  标线图集材质数: 1,
  涂鸦图集材质数: 1,
  标线顶点上限: 240000,
  涂鸦实例上限: Object.freeze({ low: 160, medium: 340, high: 560 } as const),
  涂鸦总量上限: Object.freeze({ low: 9000, medium: 20000, high: 32000 } as const),
  涂鸦近景半径米: Object.freeze({ low: 70, medium: 115, high: 160 } as const),
  涂鸦每面墙上限: 2
});

export type 涂鸦笔触 = '喷溅签' | '泡泡字' | '斜纹带' | '星爆' | '箭头涂' | '皇冠' | '泼漆' | '裂线';

export interface 涂鸦笔触规格 {
  宽高比: number;
  宽区间: readonly [number, number];
  色号: readonly number[];
  占用: readonly [number, number, number, number];
}

export const 涂鸦笔触表: Readonly<Record<涂鸦笔触, 涂鸦笔触规格>> = Object.freeze({
  喷溅签: Object.freeze({ 宽高比: 1.9, 宽区间: Object.freeze([1.5, 3.4] as const), 色号: Object.freeze([0, 2, 4]), 占用: Object.freeze([0.08, 0.74, 0.22, 0.78] as const) }),
  泡泡字: Object.freeze({ 宽高比: 1.2, 宽区间: Object.freeze([1.2, 2.6] as const), 色号: Object.freeze([1, 3, 5]), 占用: Object.freeze([0.14, 0.85, 0.25, 0.67] as const) }),
  斜纹带: Object.freeze({ 宽高比: 3.4, 宽区间: Object.freeze([1.8, 3.6] as const), 色号: Object.freeze([2, 6]), 占用: Object.freeze([0, 1, 0, 1] as const) }),
  星爆: Object.freeze({ 宽高比: 1, 宽区间: Object.freeze([1.1, 2.2] as const), 色号: Object.freeze([0, 3, 5]), 占用: Object.freeze([0, 1, 0, 1] as const) }),
  箭头涂: Object.freeze({ 宽高比: 1.6, 宽区间: Object.freeze([1.4, 2.8] as const), 色号: Object.freeze([1, 4, 6]), 占用: Object.freeze([0.1, 0.5, 0.5, 0.71] as const) }),
  皇冠: Object.freeze({ 宽高比: 1.3, 宽区间: Object.freeze([1.2, 2.4] as const), 色号: Object.freeze([0, 5]), 占用: Object.freeze([0.27, 0.73, 0.29, 0.71] as const) }),
  泼漆: Object.freeze({ 宽高比: 1.5, 宽区间: Object.freeze([1.6, 3.2] as const), 色号: Object.freeze([3, 4, 6]), 占用: Object.freeze([0, 1, 0, 1] as const) }),
  裂线: Object.freeze({ 宽高比: 2.2, 宽区间: Object.freeze([1.4, 3] as const), 色号: Object.freeze([2, 5]), 占用: Object.freeze([0, 1, 0, 1] as const) })
});

export const 涂鸦笔触名表: readonly 涂鸦笔触[] = Object.freeze(Object.keys(涂鸦笔触表) as 涂鸦笔触[]);

export const 涂鸦色板: readonly string[] = Object.freeze([
  '#c8323a', '#2a6dd6', '#e8c522', '#37d0c6', '#ff6a2a', '#8b4fd8', '#e9e4d2'
]);

export const 涂鸦布点参数 = Object.freeze({
  贴墙偏移米: 0.024,
  离地最低米: 0.85,
  离地最高米: 3.05,
  后巷离地最高米: 2.4,
  墙面留边米: 0.9,
  转角留边米: 1.15,
  入口避让米: 2.6,
  招牌避让余量米: 0.9,
  每面墙最多: 2,
  每米概率: 0.18,
  沿墙步长米: 1.6,
  宽度抖动量: 0.18
});

export const 掠射路面细节 = Object.freeze({
  第二尺度米: 0.52,
  第二法线强度: 0.0075,
  第二粗糙振幅: 0.19,
  各向异性强度: 0.68,
  各向异性转角: 0.72,
  近景近米: 5,
  近景远米: 42,
  掠射起角: 0.34,
  掠射止角: 0.94,
  对比目标: 0.02
});

export function 掠射细节权重(相机距离米: number, 视线竖直: number): number {
  const 距 = Number.isFinite(相机距离米) ? 相机距离米 : 0;
  const 视 = Number.isFinite(视线竖直) ? Math.abs(视线竖直) : 1;
  const 近 = Math.min(1, Math.max(0, (掠射路面细节.近景远米 - 距) / Math.max(1e-3, 掠射路面细节.近景远米 - 掠射路面细节.近景近米)));
  const 掠 = Math.min(1, Math.max(0, (掠射路面细节.掠射止角 - 视) / Math.max(1e-3, 掠射路面细节.掠射止角 - 掠射路面细节.掠射起角)));
  return 近 * 掠;
}

export function 涂鸦档位上限(档位: 画质档位): { 实例: number; 总量: number; 半径米: number } {
  return {
    实例: 贴花预算表.涂鸦实例上限[档位],
    总量: 贴花预算表.涂鸦总量上限[档位],
    半径米: 贴花预算表.涂鸦近景半径米[档位]
  };
}

export type 命中表面名 = '肉体' | '金属' | '玻璃' | '木头' | '混凝土';

export const 命中表面名表: readonly 命中表面名[] = Object.freeze(['肉体', '金属', '玻璃', '木头', '混凝土'] as const);

export const 命中表面映射表: Readonly<Record<string, 命中表面名>> = Object.freeze({
  行人: '肉体',
  街车: '金属',
  掩体: '混凝土',
  载具: '金属',
  建筑: '混凝土',
  建筑立面: '混凝土',
  道具: '木头',
  街道家具: '金属',
  玻璃: '玻璃',
  窗玻璃: '玻璃',
  肉体: '肉体',
  金属: '金属',
  木头: '木头',
  混凝土: '混凝土'
});

export function 取命中表面(类型: unknown): 命中表面名 {
  const 键 = typeof 类型 === 'string' ? 类型 : '';
  return 命中表面映射表[键] ?? '混凝土';
}

export const 近战音效表: Readonly<Record<string, { 表面: 命中表面名; 强度: number; 音量: number }>> = Object.freeze({
  'leonida:melee-hit': Object.freeze({ 表面: '肉体', 强度: 1, 音量: 1 }),
  'leonida:melee-blocked': Object.freeze({ 表面: '金属', 强度: 0.45, 音量: 0.8 }),
  'leonida:melee-perfect': Object.freeze({ 表面: '玻璃', 强度: 0.7, 音量: 0.9 }),
  'leonida:melee-counter': Object.freeze({ 表面: '木头', 强度: 0.95, 音量: 0.95 }),
  'leonida:melee-dodge': Object.freeze({ 表面: '木头', 强度: 0.2, 音量: 0.35 }),
  'leonida:melee-guard': Object.freeze({ 表面: '金属', 强度: 0.25, 音量: 0.45 }),
  'leonida:melee-grab': Object.freeze({ 表面: '肉体', 强度: 0.5, 音量: 0.6 }),
  'leonida:melee-release': Object.freeze({ 表面: '肉体', 强度: 0.35, 音量: 0.45 }),
  'leonida:melee-escape': Object.freeze({ 表面: '肉体', 强度: 0.55, 音量: 0.6 }),
  'leonida:melee-downed': Object.freeze({ 表面: '肉体', 强度: 1, 音量: 1 }),
  'leonida:melee-execute': Object.freeze({ 表面: '木头', 强度: 1, 音量: 1 })
});

export function 取近战音效(事件名: unknown): { 表面: 命中表面名; 强度: number; 音量: number } | null {
  return typeof 事件名 === 'string' ? 近战音效表[事件名] ?? null : null;
}

export const 路灯阈值 = Object.freeze({ 雨量: 0.25, 光照压暗: 0.45 });

export function 路灯应亮(夜间: boolean, 雨量: unknown, 光照压暗: unknown): boolean {
  if (夜间 === true) return true;
  const 雨 = Number(雨量);
  const 压暗 = Number(光照压暗);
  return (Number.isFinite(雨) && 雨 >= 路灯阈值.雨量) || (Number.isFinite(压暗) && 压暗 >= 路灯阈值.光照压暗);
}

export const 时间缩放边界 = Object.freeze({ 默认: 1, 下限: 1e-3, 上限: 1 });

export function 钳制时间缩放(值: unknown): number {
  const 数 = Number(值);
  if (!Number.isFinite(数) || 数 <= 0) return 时间缩放边界.默认;
  return Math.max(时间缩放边界.下限, Math.min(时间缩放边界.上限, 数));
}

export const 世界帧间隔边界 = Object.freeze({ 下限秒: 1e-6, 上限秒: 0.05 });

export function 世界帧间隔(原始秒: unknown, 缩放: unknown): number {
  const 原 = Number(原始秒);
  const 基 = Number.isFinite(原) && 原 > 0 ? Math.min(世界帧间隔边界.上限秒, Math.max(世界帧间隔边界.下限秒, 原)) : 世界帧间隔边界.下限秒;
  return 基 * 钳制时间缩放(缩放);
}

export const 模拟步长边界 = Object.freeze({ 最小秒: 1 / 240, 默认秒: 1 / 60, 最大秒: 1 / 30 });

export const 模拟补偿边界 = Object.freeze({ 最大补偿步数: 4 });
