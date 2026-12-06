import { 画质预设表, type 画质档位 } from './画质档.js';

export type 材质族名 = '车漆' | '车玻璃' | '砖石' | '混凝土' | '金属' | '木材';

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
