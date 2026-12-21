import {
  画质档序,
  画质选序,
  取画质预设,
  解析画质档位,
  解析画质选择,
  判定画质档位,
  type 画质档位,
  type 画质预设,
  type 画质选择
} from '../../shared/domain/画质档.js';
import { 分辨率缩放范围 } from '../../shared/domain/性能预算.js';
import { 日志实例 } from '../../shared/domain/日志.js';
import { 取文本 } from '../locales/index.js';
import { 写本地, 记录静默异常 } from '../../shared/domain/静默异常.js';

export type { 画质档位, 画质预设, 画质选择 } from '../../shared/domain/画质档.js';

export type 画质开关 = { 阴影: boolean; 反射: boolean; 环境光遮蔽: boolean; 泛光: boolean };
export type 画质扩展开关 = { 云: boolean; 粒子: boolean; 植被: boolean; 运动模糊: boolean };
export type 画质输入开关 = 画质开关 & Partial<画质扩展开关>;
export type 完整画质开关 = 画质开关 & 画质扩展开关;
export type 画质细项 = { 自适应: boolean; 缩放比例: number; 云: boolean; 粒子: boolean; 植被: boolean };
export type 画质设置 = {
  档位: 画质档位;
  帧率上限: number;
  开关: 画质输入开关;
  预设: 画质预设;
  帧间隔: number;
  自适应: boolean;
  缩放比例: number;
  有效渲染缩放: number;
};
export type 画质输入数据 = { 档位: 画质档位; 偏好档位: 画质档位; 选择: 画质选择; 帧率: number; 开关: 完整画质开关; 偏好开关: 完整画质开关; 自适应: boolean; 缩放比例: number };
export type 画质探测依据 = { 是否WebGPU: boolean; 图形适配器: string; 设备像素比: number; 逻辑核心数: number; 是否触屏: boolean; 是否桌面客户端: boolean };

export function 是否桌面客户端环境(): boolean {
  try { return Boolean((globalThis as { __GTA6桌面?: unknown }).__GTA6桌面); } catch { return false; }
}

export const 帧率选项: readonly number[] = Object.freeze([0, 30, 60, 90, 120, 144, 165, 240]);

const 档位存储键 = 'leonida.quality';
const 有效档位存储键 = 'leonida.quality.effective';
const 帧率存储键 = 'leonida.fps';
const 开关存储键 = { 阴影: 'leonida.shadows', 反射: 'leonida.ssr', 环境光遮蔽: 'leonida.ao', 泛光: 'leonida.bloom', 云: 'leonida.clouds', 粒子: 'leonida.particles', 植被: 'leonida.vegetation', 运动模糊: 'leonida.motion-blur' } as const;
const 自适应存储键 = 'leonida.adaptive';
const 缩放存储键 = 'leonida.render-scale';

export const 分辨率缩放选项: readonly number[] = Object.freeze([0.5, 0.65, 0.75, 0.8, 0.9, 1]);

export function 归一分辨率缩放(值: unknown): number {
  const 数值 = Number(值);
  if (!Number.isFinite(数值)) return 1;
  const 归整 = Math.round(数值 * 100) / 100;
  return 分辨率缩放选项.includes(归整) ? 归整 : 1;
}

export const 画质细项文案键 = Object.freeze({
  自适应: '画质.自适应画质',
  自适应说明: '画质.自适应说明',
  锁定: '画质.锁定画质',
  分辨率缩放: '画质.分辨率缩放',
  云: '画质.云',
  粒子: '画质.粒子',
  植被: '画质.植被',
  当前档位: '画质.当前档位'
});

const 读取 = (键: string, 回退: string): string => { try { return localStorage.getItem(键) ?? 回退; } catch { return 回退; } };
const 写入 = (键: string, 值: string): void => { 写本地(键, 值); };

export function 默认画质开关(预设: 画质预设): 完整画质开关 {
  return { 阴影: true, 反射: 预设.反射, 环境光遮蔽: 预设.后处理.环境光遮蔽, 泛光: 预设.后处理.泛光强度 > 0, 云: true, 粒子: true, 植被: true, 运动模糊: 预设.运动模糊 };
}

export function 初始有效档位(选择: 画质选择, 存储有效: string): 画质档位 {
  if (选择 !== 'auto') return 选择;
  return 解析画质档位(存储有效) ?? 默认画质档位();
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

export function 归一画质开关(开关: 画质输入开关 | undefined, 预设: 画质预设): 完整画质开关 {
  const 默认 = 默认画质开关(预设);
  return {
    阴影: 开关?.阴影 ?? 默认.阴影,
    反射: 开关?.反射 ?? 默认.反射,
    环境光遮蔽: 开关?.环境光遮蔽 ?? 默认.环境光遮蔽,
    泛光: 开关?.泛光 ?? 默认.泛光,
    云: 开关?.云 ?? 默认.云,
    粒子: 开关?.粒子 ?? 默认.粒子,
    植被: 开关?.植被 ?? 默认.植被,
    运动模糊: 开关?.运动模糊 ?? 默认.运动模糊
  };
}

export function 档位门控开关(开关: 完整画质开关, 预设: 画质预设): 完整画质开关 {
  return {
    ...开关,
    反射: 开关.反射 && 预设.反射,
    环境光遮蔽: 开关.环境光遮蔽 && 预设.后处理.环境光遮蔽,
    泛光: 开关.泛光 && 预设.后处理.泛光强度 > 0,
    运动模糊: 开关.运动模糊 && 预设.运动模糊
  };
}

export function 计算画质设置(档位: unknown, 帧率: unknown, 开关: 画质输入开关, 细项?: { 自适应?: boolean; 缩放比例?: number }): 画质设置 {
  const 归一档位 = 解析画质档位(档位) ?? 'medium';
  const 归一帧率 = 帧率选项.includes(Number(帧率)) ? Number(帧率) : 0;
  const 预设 = 取画质预设(归一档位);
  const 缩放比例 = 归一分辨率缩放(细项?.缩放比例 ?? 1);
  return {
    档位: 归一档位,
    帧率上限: 归一帧率,
    开关: 档位门控开关(归一画质开关(开关, 预设), 预设),
    预设,
    帧间隔: 帧率间隔(归一帧率),
    自适应: 细项?.自适应 !== false,
    缩放比例,
    有效渲染缩放: Math.max(分辨率缩放范围.最小, Math.min(分辨率缩放范围.最大, Math.round(预设.渲染缩放 * 缩放比例 * 100) / 100))
  };
}

function 当前设置(): 画质设置 { return 计算画质设置(有效档位, 帧率上限, 开关, { 自适应: 是否自动(), 缩放比例 }); }

const 存储选择 = 解析画质选择(读取(档位存储键, ''));
let 选择: 画质选择 = 存储选择 ?? (读取(自适应存储键, '1') !== '0' ? 'auto' : 默认画质档位());
let 有效档位: 画质档位 = 初始有效档位(选择, 读取(有效档位存储键, ''));
let 偏好档位: 画质档位 = 选择 === 'auto' ? 有效档位 : 选择;
const 保存帧率 = Number(读取(帧率存储键, '0'));
let 帧率上限 = 帧率选项.includes(保存帧率) ? 保存帧率 : 0;
const 是否自动 = (): boolean => 选择 === 'auto';
let 缩放比例 = 归一分辨率缩放(读取(缩放存储键, '1'));
const 运动模糊原始 = 读取(开关存储键.运动模糊, '');
let 开关: 完整画质开关 = {
  阴影: 读取(开关存储键.阴影, '1') !== '0',
  反射: 读取(开关存储键.反射, '1') !== '0',
  环境光遮蔽: 读取(开关存储键.环境光遮蔽, '1') !== '0',
  泛光: 读取(开关存储键.泛光, '1') !== '0',
  云: 读取(开关存储键.云, '1') !== '0',
  粒子: 读取(开关存储键.粒子, '1') !== '0',
  植被: 读取(开关存储键.植被, '1') !== '0',
  运动模糊: 运动模糊原始 === '' ? 取画质预设(偏好档位).运动模糊 : 运动模糊原始 !== '0'
};

function 应用(): void {
  const 游戏 = (window as Window & { __game?: { quality?: { 应用设置?(值: 画质设置): void } } }).__game;
  游戏?.quality?.应用设置?.(当前设置());
  window.dispatchEvent(new CustomEvent('leonida:quality', { detail: 当前设置() }));
}

function 保存(): void {
  写入(档位存储键, 选择);
  写入(有效档位存储键, 有效档位);
  写入(帧率存储键, String(帧率上限));
  写入(开关存储键.阴影, 开关.阴影 ? '1' : '0');
  写入(开关存储键.反射, 开关.反射 ? '1' : '0');
  写入(开关存储键.环境光遮蔽, 开关.环境光遮蔽 ? '1' : '0');
  写入(开关存储键.泛光, 开关.泛光 ? '1' : '0');
  写入(开关存储键.云, 开关.云 ? '1' : '0');
  写入(开关存储键.粒子, 开关.粒子 ? '1' : '0');
  写入(开关存储键.植被, 开关.植被 ? '1' : '0');
  写入(开关存储键.运动模糊, 开关.运动模糊 ? '1' : '0');
  写入(自适应存储键, 是否自动() ? '1' : '0');
  写入(缩放存储键, String(缩放比例));
  应用();
}

export function 获取画质设置(): 画质设置 { return 当前设置(); }

export function 画质输入(): 画质输入数据 {
  const 有效开关 = 档位门控开关(开关, 取画质预设(有效档位));
  return { 档位: 有效档位, 偏好档位, 选择, 帧率: 帧率上限, 开关: 有效开关, 偏好开关: { ...开关 }, 自适应: 是否自动(), 缩放比例 };
}

export function 当前画质选择(): 画质选择 { return 选择; }

function 切换选择(目标: 画质选择): void {
  if (目标 === 选择) return;
  if (目标 === 'auto') {
    选择 = 'auto';
    偏好档位 = 有效档位;
    return;
  }
  选择 = 目标;
  偏好档位 = 目标;
  有效档位 = 目标;
}

export function 应用画质细项(细项: { 自适应?: boolean; 缩放比例?: number; 云?: boolean; 粒子?: boolean; 植被?: boolean }): void {
  if (typeof 细项.自适应 === 'boolean') 切换选择(细项.自适应 ? 'auto' : 有效档位);
  if (细项.缩放比例 !== undefined) 缩放比例 = 归一分辨率缩放(细项.缩放比例);
  if (typeof 细项.云 === 'boolean') 开关.云 = 细项.云;
  if (typeof 细项.粒子 === 'boolean') 开关.粒子 = 细项.粒子;
  if (typeof 细项.植被 === 'boolean') 开关.植被 = 细项.植被;
  保存();
}

export function 应用画质输入(输入: { 档位?: string; 帧率: number; 开关: 画质输入开关 | undefined; 自适应?: boolean; 缩放比例?: number }): void {
  const 归一选择 = 输入.档位 === undefined ? 选择 : 解析画质选择(输入.档位);
  if (帧率选项.includes(输入.帧率)) 帧率上限 = 输入.帧率;
  if (输入.缩放比例 !== undefined) 缩放比例 = 归一分辨率缩放(输入.缩放比例);
  const 目标选择 = typeof 输入.自适应 === 'boolean'
    ? (输入.自适应 ? 'auto' : (归一选择 && 归一选择 !== 'auto' ? 归一选择 : 有效档位))
    : 归一选择;
  if (目标选择) 切换选择(目标选择);
  开关 = 归一画质开关(输入.开关, 取画质预设(偏好档位));
  保存();
}

export function 应用画质档位(目标档位: string): void {
  const 目标 = 解析画质选择(目标档位);
  if (!目标) return;
  切换选择(目标);
  if (目标 !== 'auto') 开关 = 默认画质开关(取画质预设(目标));
  保存();
}

export function 应用运行期档位(目标档位: string): boolean {
  if (选择 !== 'auto') return false;
  const 归一档位 = 解析画质档位(目标档位);
  if (!归一档位) return false;
  有效档位 = 归一档位;
  写入(有效档位存储键, 归一档位);
  return true;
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
  依据.是否触屏 = typeof matchMedia === 'function' ? matchMedia('(pointer: coarse)').matches : false;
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
  } catch (错误) { 记录静默异常('画质', '适配器探测失败', 错误, { 频控: 1 }); }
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
  if (解析画质选择(读取(档位存储键, ''))) return;
  const { 档位: 探测档位 } = await 探测画质档位();
  if (解析画质选择(读取(档位存储键, ''))) return;
  if (选择 !== 'auto') 选择 = 探测档位;
  偏好档位 = 探测档位;
  有效档位 = 探测档位;
  开关 = 默认画质开关(取画质预设(探测档位));
  保存();
}

export function 画质档位列表(): readonly { 档位: 画质档位; 预设: 画质预设 }[] {
  return 画质档序.map((项) => ({ 档位: 项, 预设: 取画质预设(项) }));
}

export const 档位文案键: Readonly<Record<画质选择, string>> = Object.freeze({ auto: '画质.自动', low: '画质.低', medium: '画质.中', high: '画质.高' });

export const 画质建议文案键 = Object.freeze({
  降档: '画质.建议.降档',
  一键: '画质.建议.一键'
});

export function 画质选择列表(): readonly { 值: 画质选择; 文案键: string }[] {
  return 画质选序.map((值) => ({ 值, 文案键: 档位文案键[值] }));
}

export type 画质建议输入 = { 建议档位?: string | null; p50毫秒?: number };

export function 取画质建议文案(建议: 画质建议输入 | null | undefined, 翻译: (键: string, 参数?: Record<string, string | number>) => string = 取文本): string {
  const 档位 = 解析画质档位(建议?.建议档位);
  if (!档位) return '';
  const 帧时间 = Math.max(0, Math.round(Number(建议?.p50毫秒) || 0));
  return 翻译(画质建议文案键.降档, { 帧时间, 档位: 翻译(档位文案键[档位]) });
}

export type 画质细项选项 = { 键: '自适应' | '云' | '粒子' | '植被'; 文案键: string; 值: boolean };

export function 画质细项选项(): 画质细项选项[] {
  return [
    { 键: '自适应', 文案键: 画质细项文案键.自适应, 值: 是否自动() },
    { 键: '云', 文案键: 画质细项文案键.云, 值: 开关.云 },
    { 键: '粒子', 文案键: 画质细项文案键.粒子, 值: 开关.粒子 },
    { 键: '植被', 文案键: 画质细项文案键.植被, 值: 开关.植被 }
  ];
}

export function 初始化画质(): void {
  window.addEventListener('leonida:ready', 应用);
  应用();
  void 探测并应用默认档位();
}
