import {
  画质档序,
  取画质预设,
  解析画质档位,
  判定画质档位,
  type 画质档位,
  type 画质预设
} from '../../shared/domain/画质档.js';
import { 日志实例 } from '../../shared/domain/日志.js';

export type { 画质档位, 画质预设 } from '../../shared/domain/画质档.js';

export type 画质开关 = { 阴影: boolean; 反射: boolean; 环境光遮蔽: boolean; 泛光: boolean };
export type 画质设置 = { 档位: 画质档位; 帧率上限: number; 开关: 画质开关; 预设: 画质预设; 帧间隔: number };
export type 画质输入数据 = { 档位: 画质档位; 帧率: number; 开关: 画质开关 };
export type 画质探测依据 = { 是否WebGPU: boolean; 图形适配器: string; 设备像素比: number; 逻辑核心数: number; 是否触屏: boolean; 是否桌面客户端: boolean };

export function 是否桌面客户端环境(): boolean {
  try { return Boolean((globalThis as { __GTA6桌面?: unknown }).__GTA6桌面); } catch { return false; }
}

export const 帧率选项: readonly number[] = Object.freeze([0, 30, 60, 90, 120, 144, 165, 240]);

const 档位存储键 = 'leonida.quality';
const 帧率存储键 = 'leonida.fps';
const 开关存储键 = { 阴影: 'leonida.shadows', 反射: 'leonida.ssr', 环境光遮蔽: 'leonida.ao', 泛光: 'leonida.bloom' } as const;

const 读取 = (键: string, 回退: string): string => { try { return localStorage.getItem(键) ?? 回退; } catch { return 回退; } };
const 写入 = (键: string, 值: string): void => { try { localStorage.setItem(键, 值); } catch {} };

export function 默认画质开关(预设: 画质预设): 画质开关 {
  return { 阴影: true, 反射: 预设.反射, 环境光遮蔽: 预设.后处理.环境光遮蔽, 泛光: 预设.后处理.泛光强度 > 0 };
}

export function 默认画质档位(): 画质档位 {
  try {
    const 设备像素比 = Number(window.devicePixelRatio) || 1;
    const 逻辑核心数 = Number(navigator.hardwareConcurrency) || 4;
    const 是否触屏 = matchMedia('(pointer: coarse)').matches;
    return 判定画质档位({ 是否WebGPU: typeof navigator.gpu?.requestAdapter === 'function', 图形适配器: '', 设备像素比, 逻辑核心数, 是否触屏, 是否桌面客户端: 是否桌面客户端环境() });
  } catch {
    return 'medium';
  }
}

export function 帧率间隔(帧率: unknown): number {
  const 数值 = Number(帧率);
  return 帧率选项.includes(数值) && 数值 > 0 ? 1000 / 数值 : 0;
}

export function 计算画质设置(档位: unknown, 帧率: unknown, 开关: 画质开关): 画质设置 {
  const 归一档位 = 解析画质档位(档位) ?? 'medium';
  const 归一帧率 = 帧率选项.includes(Number(帧率)) ? Number(帧率) : 0;
  const 预设 = 取画质预设(归一档位);
  return { 档位: 归一档位, 帧率上限: 归一帧率, 开关: { ...开关 }, 预设, 帧间隔: 帧率间隔(归一帧率) };
}

function 当前设置(): 画质设置 { return 计算画质设置(档位, 帧率上限, 开关); }

let 档位: 画质档位 = 解析画质档位(读取(档位存储键, '')) ?? 默认画质档位();
const 保存帧率 = Number(读取(帧率存储键, '0'));
let 帧率上限 = 帧率选项.includes(保存帧率) ? 保存帧率 : 0;
let 开关: 画质开关 = {
  阴影: 读取(开关存储键.阴影, '1') !== '0',
  反射: 读取(开关存储键.反射, '1') !== '0',
  环境光遮蔽: 读取(开关存储键.环境光遮蔽, '1') !== '0',
  泛光: 读取(开关存储键.泛光, '1') !== '0'
};

function 应用(): void {
  const 游戏 = (window as Window & { __game?: { quality?: { 应用设置?(值: 画质设置): void } } }).__game;
  游戏?.quality?.应用设置?.(当前设置());
  window.dispatchEvent(new CustomEvent('leonida:quality', { detail: 当前设置() }));
}

function 保存(): void {
  写入(档位存储键, 档位);
  写入(帧率存储键, String(帧率上限));
  写入(开关存储键.阴影, 开关.阴影 ? '1' : '0');
  写入(开关存储键.反射, 开关.反射 ? '1' : '0');
  写入(开关存储键.环境光遮蔽, 开关.环境光遮蔽 ? '1' : '0');
  写入(开关存储键.泛光, 开关.泛光 ? '1' : '0');
  应用();
}

export function 获取画质设置(): 画质设置 { return 当前设置(); }

export function 画质输入(): 画质输入数据 { return { 档位, 帧率: 帧率上限, 开关: { ...开关 } }; }

export function 应用画质输入(输入: { 档位: string; 帧率: number; 开关: 画质开关 }): void {
  const 归一档位 = 解析画质档位(输入.档位);
  if (归一档位) 档位 = 归一档位;
  if (帧率选项.includes(输入.帧率)) 帧率上限 = 输入.帧率;
  开关 = {
    阴影: 输入.开关?.阴影 === true,
    反射: 输入.开关?.反射 === true,
    环境光遮蔽: 输入.开关?.环境光遮蔽 === true,
    泛光: 输入.开关?.泛光 === true
  };
  保存();
}

export function 应用画质档位(目标档位: string): void {
  const 归一档位 = 解析画质档位(目标档位);
  if (!归一档位) return;
  档位 = 归一档位;
  开关 = 默认画质开关(取画质预设(归一档位));
  保存();
}

export async function 探测画质档位(): Promise<{ 档位: 画质档位; 依据: 画质探测依据 }> {
  const 起始 = globalThis.performance?.now?.() ?? 0;
  const 依据: 画质探测依据 = {
    是否WebGPU: false,
    图形适配器: '',
    设备像素比: Number(globalThis.devicePixelRatio) || 1,
    逻辑核心数: Number(globalThis.navigator?.hardwareConcurrency) || 4,
    是否触屏: false,
    是否桌面客户端: 是否桌面客户端环境()
  };
  try { 依据.是否触屏 = matchMedia('(pointer: coarse)').matches; } catch {}
  try {
    const 图形 = (globalThis.navigator as Navigator & { gpu?: { requestAdapter?: () => Promise<unknown> } }).gpu;
    const 适配器 = (await 图形?.requestAdapter?.()) as
      | { info?: { vendor?: string; architecture?: string; device?: string; description?: string }; requestAdapterInfo?: () => Promise<{ vendor?: string; architecture?: string; device?: string; description?: string }> }
      | undefined;
    if (适配器) {
      依据.是否WebGPU = true;
      const 信息 = 适配器.info ?? (await 适配器.requestAdapterInfo?.()) ?? {};
      依据.图形适配器 = [信息.vendor, 信息.architecture, 信息.device, 信息.description].filter((项) => typeof 项 === 'string' && 项.length > 0).join(' ');
    }
  } catch {}
  const 结果 = 判定画质档位(依据);
  const 游戏 = (globalThis as { __game?: { quality?: unknown } }).__game;
  日志实例().信息('画质', '运行时档位探测', {
    ...依据,
    档位: 结果,
    探测耗时毫秒: Math.round((globalThis.performance?.now?.() ?? 0) - 起始),
    渲染已初始化: Boolean(游戏?.quality)
  });
  return { 档位: 结果, 依据 };
}

async function 探测并应用默认档位(): Promise<void> {
  if (解析画质档位(读取(档位存储键, ''))) return;
  const { 档位: 探测档位 } = await 探测画质档位();
  if (解析画质档位(读取(档位存储键, ''))) return;
  档位 = 探测档位;
  开关 = 默认画质开关(取画质预设(档位));
  保存();
}

export function 画质档位列表(): readonly { 档位: 画质档位; 预设: 画质预设 }[] {
  return 画质档序.map((项) => ({ 档位: 项, 预设: 取画质预设(项) }));
}

export function 初始化画质(): void {
  window.addEventListener('leonida:ready', 应用);
  应用();
  void 探测并应用默认档位();
}
