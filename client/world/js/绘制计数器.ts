import { 记录静默异常 } from '../../../shared/domain/静默异常.js';
export type 计数分组 = '场景' | '阴影' | '后期';

export type 帧统计 = {
  帧号: number;
  绘制: number;
  三角形: number;
  实例: number;
  分组: Record<计数分组, { 绘制: number; 三角形: number; 实例: number }>;
};

const 空组 = () => ({ 绘制: 0, 三角形: 0, 实例: 0 });

export function 归类绘制(阶段: string, 阴影中: boolean): 计数分组 {
  if (阶段 === '后期') return '后期';
  return 阴影中 ? '阴影' : '场景';
}

export function 几何三角数(几何: unknown): number {
  const 源 = 几何 as { index?: { count?: number } | null; attributes?: { position?: { count?: number } } } | null;
  if (!源) return 0;
  if (源.index && Number.isFinite(源.index.count)) return Math.floor((源.index.count as number) / 3);
  const 顶点 = 源.attributes?.position?.count;
  return Number.isFinite(顶点) ? Math.floor((顶点 as number) / 3) : 0;
}

export type 绘制计数器 = {
  取当前帧(): 帧统计;
  取累计(): { 绘制: number; 三角形: number; 实例: number; 帧数: number };
  停止(): void;
  重新开始(): void;
};

type 绘制对象 = {
  object?: { geometry?: unknown; isInstancedMesh?: boolean; count?: number };
  getDrawParameters?: () => unknown;
};

export function 建空统计(帧号 = 0): 帧统计 {
  return { 帧号, 绘制: 0, 三角形: 0, 实例: 0, 分组: { 场景: 空组(), 阴影: 空组(), 后期: 空组() } };
}

export function 累加绘制(统计: 帧统计, 分组: 计数分组, 三角形: number, 实例: number): void {
  统计.绘制 += 1;
  统计.三角形 += 三角形;
  统计.实例 += 实例;
  const 组 = 统计.分组[分组];
  组.绘制 += 1;
  组.三角形 += 三角形;
  组.实例 += 实例;
}

export function 安装绘制计数器(渲染器: unknown, 选项: { 每帧?: (统计: 帧统计) => void; 环境?: { requestAnimationFrame?: (函数: () => void) => number; cancelAnimationFrame?: (句柄: number) => void } } = {}): 绘制计数器 | null {
  const 源 = 渲染器 as { backend?: { draw?: (对象: unknown, 信息?: unknown) => unknown }; render?: (...参数: unknown[]) => unknown; renderAsync?: (...参数: unknown[]) => unknown } | null;
  const 后端 = 源?.backend;
  if (!源 || !后端 || typeof 后端.draw !== 'function') return null;
  const 环境 = 选项.环境 ?? (globalThis as unknown as { requestAnimationFrame?: (函数: () => void) => number; cancelAnimationFrame?: (句柄: number) => void });
  const 原绘制 = 后端.draw.bind(后端) as (对象: unknown, 信息?: unknown) => unknown;

  let 阶段 = '场景';
  let 帧号 = 0;
  let 当前 = 建空统计();
  let 累计 = { 绘制: 0, 三角形: 0, 实例: 0, 帧数: 0 };
  let 运行 = true;
  let 句柄 = 0;

  后端.draw = (对象: unknown, 信息?: unknown) => {
    const 画 = 对象 as 绘制对象;
    const 实例数 = 画?.object?.isInstancedMesh ? Math.max(0, Number(画.object.count) || 0) : 1;
    const 阴影中 = Boolean((渲染器 as { _currentRenderTarget?: { texture?: { isDepthTexture?: boolean } } })._currentRenderTarget?.texture?.isDepthTexture);
    累加绘制(当前, 归类绘制(阶段, 阴影中), 几何三角数(画?.object?.geometry) * 实例数, 实例数);
    return 原绘制(对象, 信息);
  };

  const 原渲染 = 源.render;
  if (typeof 原渲染 === 'function') {
    源.render = function (this: unknown, ...参数: unknown[]) {
      阶段 = 是场景(参数[0]) ? '场景' : '后期';
      try { return 原渲染.apply(this, 参数); } finally { 阶段 = '场景'; }
    };
  }
  const 原异步 = 源.renderAsync;
  if (typeof 原异步 === 'function') {
    源.renderAsync = async function (this: unknown, ...参数: unknown[]) {
      阶段 = 是场景(参数[0]) ? '场景' : '后期';
      try { return await 原异步.apply(this, 参数); } finally { 阶段 = '场景'; }
    };
  }

  const 收帧 = () => {
    if (!运行) return;
    累计.绘制 += 当前.绘制;
    累计.三角形 += 当前.三角形;
    累计.实例 += 当前.实例;
    累计.帧数 += 1;
    const 快照 = 当前;
    当前 = 建空统计(++帧号);
    try { 选项.每帧?.(快照); } catch (错误) { 记录静默异常('绘制', '每帧钩子失败', 错误, { 频控: 300 }); }
    句柄 = 环境.requestAnimationFrame?.(收帧) ?? 0;
  };
  句柄 = 环境.requestAnimationFrame?.(收帧) ?? 0;

  return {
    取当前帧: () => 当前,
    取累计: () => ({ ...累计 }),
    停止() {
      运行 = false;
      if (句柄 && 环境.cancelAnimationFrame) 环境.cancelAnimationFrame(句柄);
    },
    重新开始() {
      帧号 = 0;
      当前 = 建空统计();
      累计 = { 绘制: 0, 三角形: 0, 实例: 0, 帧数: 0 };
    }
  };
}

function 是场景(目标: unknown): boolean {
  return Boolean((目标 as { isScene?: boolean } | null)?.isScene);
}
