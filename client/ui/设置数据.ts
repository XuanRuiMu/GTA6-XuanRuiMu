import { 规范化玩家设置, type 玩家设置存档 } from '../../shared/domain/存档.js';
import { 接口地址 } from '../network/接口地址.js';
import { 读取登录凭据 } from './账号数据.js';
import { 绑定存储键, 归一化绑定, 序列化绑定, 设置当前绑定, 取当前绑定 } from '../input/绑定.js';
import { 鼠标参数存储键, 触屏参数存储键, 输入参数版本, 归一化鼠标参数, 归一化触屏参数, 读取鼠标参数, 读取触屏参数 } from '../input/输入参数.js';
import { 画质输入, 应用画质输入 } from './画质设置.js';
import { 报告会话失效, 响应认证失效 } from './会话失效.js';
import { 默认通知偏好, 归一化通知偏好, 通知偏好存储键, type 通知偏好 } from '../../shared/domain/反馈编排.js';
import { 血腥度存储键, 血腥度上限, 断肢设置存储键 } from '../../shared/domain/血腥参数.js';
import { 外观键 } from './主题.js';
import { 取文本 } from '../locales/index.js';
import { 当前按键占位符 } from '../input/绑定.js';
import { 写本地, 读本地, 记录静默异常 } from '../../shared/domain/静默异常.js';

export type 音频设置 = { ambient: number; events: number; vehicles: number; people: number; music: number };
export type 引导步骤 = { titleKey: string; bodyKey: string; actionKey: string; 正文?: () => string };
export const 引导步骤列表: readonly 引导步骤[] = [
  { titleKey: '引导.探索标题', bodyKey: '引导.探索正文', actionKey: '引导.探索动作' },
  { titleKey: '引导.驾驶标题', bodyKey: '引导.驾驶正文', actionKey: '引导.下一步', 正文: () => 取文本('引导.驾驶正文', 当前按键占位符()) },
  { titleKey: '引导.任务标题', bodyKey: '引导.任务正文', actionKey: '引导.下一步' },
  { titleKey: '引导.多人标题', bodyKey: '引导.多人正文', actionKey: '引导.完成动作' }
];
export function 规范音频设置(value: Partial<音频设置> = {}): 音频设置 {
  const clamp = (input: unknown) => Math.max(0, Math.min(1, typeof input === 'number' && Number.isFinite(input) ? input : 1));
  return { ambient: clamp(value.ambient), events: clamp(value.events), vehicles: clamp(value.vehicles), people: clamp(value.people), music: clamp(value.music) };
}
export function 读取音频设置(): 音频设置 {
  try { return 规范音频设置(JSON.parse(localStorage.getItem('leonida.audio') || '{}')); } catch { return 规范音频设置(); }
}
export function 保存音频设置(settings: 音频设置): void {
  const normalized = 规范音频设置(settings);
  写本地('leonida.audio', JSON.stringify(normalized));
  window.dispatchEvent(new CustomEvent('leonida:audio-settings', { detail: normalized }));
}

export type 字幕时机 = '关闭' | '仅任务' | '全部';
export type 字幕大小 = '小' | '中' | '大';
export type 字幕背景 = '无' | '半透明' | '实心';
export type 字幕设置 = { 时机: 字幕时机; 大小: 字幕大小; 背景: 字幕背景; 说话人名: boolean };

export const 字幕默认设置: 字幕设置 = { 时机: '仅任务', 大小: '小', 背景: '无', 说话人名: false };
export const 字幕字号表: Record<字幕大小, string> = { 小: 'clamp(18px, 2.4vh, 28px)', 中: 'clamp(21px, 2.9vh, 33px)', 大: 'clamp(25px, 3.4vh, 39px)' };
export const 字幕背景表: Record<字幕背景, string> = { 无: 'transparent', 半透明: 'rgba(6, 10, 14, .55)', 实心: 'rgba(8, 10, 14, .92)' };

export function 规范字幕设置(value: unknown): 字幕设置 {
  const 原始 = value && typeof value === 'object' ? value as Partial<字幕设置> : {};
  const 时机 = 原始.时机 === '关闭' || 原始.时机 === '全部' ? 原始.时机 : '仅任务';
  const 大小 = 原始.大小 === '中' || 原始.大小 === '大' ? 原始.大小 : '小';
  const 背景 = 原始.背景 === '半透明' || 原始.背景 === '实心' ? 原始.背景 : '无';
  return { 时机, 大小, 背景, 说话人名: 原始.说话人名 === true };
}

export function 读取字幕设置(): 字幕设置 {
  try { return 规范字幕设置(JSON.parse(localStorage.getItem('leonida.subtitle') || '{}')); } catch { return 规范字幕设置(null); }
}

export function 保存字幕设置(补丁: Partial<字幕设置>): 字幕设置 {
  const 设置 = 规范字幕设置({ ...读取字幕设置(), ...补丁 });
  写本地('leonida.subtitle', JSON.stringify(设置));
  window.dispatchEvent(new CustomEvent('leonida:subtitle-settings', { detail: 设置 }));
  return 设置;
}

export function 字幕可见(设置: 字幕设置, 来源: unknown): boolean {
  if (设置.时机 === '关闭') return false;
  if (设置.时机 === '全部') return true;
  return 来源 === '任务';
}

export function 采集设置包(): 玩家设置存档 {
  const 画质 = 画质输入();
  let 声音 = true;
  声音 = 读本地('leonida.sound') !== '0';
  return 规范化玩家设置({
    音频: 读取音频设置(),
    字幕: 读取字幕设置(),
    键位: 取当前绑定(),
    鼠标: 读取鼠标参数(),
    触屏: 读取触屏参数(),
    画质: { 档位: 画质.选择, 帧率: 画质.帧率, 开关: 画质.开关, 自适应: 画质.自适应, 缩放比例: 画质.缩放比例 },
    声音
  }) ?? {};
}

let 应用进行中 = false;

export function 应用设置包(原始: unknown): boolean {
  const 设置 = 规范化玩家设置(原始);
  if (!设置) return false;
  应用进行中 = true;
  try {
    if (设置.音频) {
      写本地('leonida.audio', JSON.stringify(设置.音频));
      window.dispatchEvent(new CustomEvent('leonida:audio-settings', { detail: 设置.音频 }));
    }
    if (设置.字幕) {
      写本地('leonida.subtitle', JSON.stringify(设置.字幕));
      window.dispatchEvent(new CustomEvent('leonida:subtitle-settings', { detail: 设置.字幕 }));
    }
    if (设置.键位) {
      const 归一 = 归一化绑定(设置.键位);
      写本地(绑定存储键, 序列化绑定(归一));
      设置当前绑定(归一);
    }
    if (设置.鼠标) {
      写本地(鼠标参数存储键, JSON.stringify({ 版本: 输入参数版本, ...归一化鼠标参数(设置.鼠标) }));
    }
    if (设置.触屏) {
      写本地(触屏参数存储键, JSON.stringify({ 版本: 输入参数版本, ...归一化触屏参数(设置.触屏) }));
    }
    if (设置.鼠标 || 设置.触屏) window.dispatchEvent(new Event('leonida:输入参数变更'));
    if (设置.画质) {
      应用画质输入({
        档位: String(设置.画质.档位 ?? ''),
        帧率: Number(设置.画质.帧率 ?? 0),
        开关: {
          阴影: 设置.画质.开关?.阴影 === true,
          反射: 设置.画质.开关?.反射 === true,
          环境光遮蔽: 设置.画质.开关?.环境光遮蔽 === true,
          泛光: 设置.画质.开关?.泛光 === true,
          云: 设置.画质.开关?.云 !== false,
          粒子: 设置.画质.开关?.粒子 !== false,
          植被: 设置.画质.开关?.植被 !== false
        },
        自适应: 设置.画质.自适应,
        缩放比例: 设置.画质.缩放比例
      });
    }
    if (typeof 设置.声音 === 'boolean') {
      写本地('leonida.sound', 设置.声音 ? '1' : '0');
      window.dispatchEvent(new CustomEvent('leonida:sound-set', { detail: 设置.声音 }));
    }
    return true;
  } finally {
    应用进行中 = false;
  }
}

const 设置同步间隔毫秒 = 5000;

export async function 拉取服务端设置(令牌: string): Promise<boolean> {
  const 响应 = await fetch(接口地址('settings'), { headers: { authorization: `Bearer ${令牌}` }, signal: AbortSignal.timeout(8000) });
  if (响应认证失效(响应.status)) 报告会话失效();
  if (!响应.ok) return false;
  const 数据 = await 响应.json() as { shu_ju?: unknown };
  if (!数据.shu_ju) return false;
  return 应用设置包(数据.shu_ju);
}

export async function 上传服务端设置(令牌: string): Promise<boolean> {
  const 响应 = await fetch(接口地址('settings'), {
    method: 'PUT',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${令牌}` },
    body: JSON.stringify({ 设置: 采集设置包() }),
    signal: AbortSignal.timeout(8000)
  });
  if (响应认证失效(响应.status)) 报告会话失效();
  return 响应.ok;
}

let 同步已启动 = false;
let 同步计时: number | null = null;
let 世界在线 = false;

export function 停止设置同步(): void {
  if (同步计时 !== null) window.clearInterval(同步计时);
  同步计时 = null;
  同步已启动 = false;
  世界在线 = false;
}

export function 启动设置同步(): void {
  if (同步已启动 || typeof window === 'undefined') return;
  同步已启动 = true;
  let 已拉取令牌 = '';
  let 上次同步文本 = '';
  let 上报中 = false;
  const 同步 = async (): Promise<void> => {
    const 令牌 = 读取登录凭据()?.token ?? '';
    if (!令牌) { 已拉取令牌 = ''; 上次同步文本 = ''; return; }
    if (已拉取令牌 !== 令牌) {
      let 成功 = false;
      try { 成功 = await 拉取服务端设置(令牌); } catch (错误) { 记录静默异常('设置', '服务端拉取失败', 错误, { 频控: 1 }); }
      已拉取令牌 = 令牌;
      上次同步文本 = 成功 ? JSON.stringify(采集设置包()) : '';
      return;
    }
    if (应用进行中 || 上报中) return;
    const 文本 = JSON.stringify(采集设置包());
    if (文本 === 上次同步文本) return;
    if (!世界在线) return;
    上报中 = true;
    try {
      if (await 上传服务端设置(令牌)) 上次同步文本 = 文本;
    } catch (错误) { 记录静默异常('设置', '服务端上传失败', 错误, { 频控: 1 }); } finally {
      上报中 = false;
    }
  };
  for (const 事件名 of ['leonida:audio-settings', 'leonida:subtitle-settings', 'leonida:quality', 'leonida:sound-set', 'leonida:输入参数变更']) {
    window.addEventListener(事件名, () => { void 同步(); });
  }

  window.addEventListener('pagehide', () => {
    const 令牌 = 读取登录凭据()?.token ?? '';
    if (!令牌 || 应用进行中) return;
    try {
      fetch(接口地址('settings'), {
        method: 'PUT',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${令牌}` },
        body: JSON.stringify({ 设置: 采集设置包() }),
        keepalive: true
      }).catch((错误) => { 记录静默异常('设置', '设置发送失败', 错误, { 频控: 60 }); });
    } catch (错误) { 记录静默异常('设置', '设置发送失败', 错误, { 频控: 20 }); }
  });
  同步计时 = window.setInterval(() => { void 同步(); }, 设置同步间隔毫秒);
  void 同步();
}

if (typeof window !== 'undefined') {
  window.addEventListener('leonida:online', () => { 世界在线 = true; });
  window.addEventListener('leonida:offline', () => { 世界在线 = false; });
  window.addEventListener('leonida:settings-sync-stop', 停止设置同步);
  window.addEventListener('leonida:settings-sync-start', 启动设置同步);
}

export const 文字缩放档位 = [0.8, 0.85, 0.9, 0.95, 1, 1.05, 1.1, 1.2, 1.3, 1.4] as const;
export const 缩放存储键 = 'leonida.uiScale';

export function 文字缩放索引(缩放: unknown): number {
  const 数值 = Number(缩放);
  if (!Number.isFinite(数值)) return 文字缩放档位.indexOf(1);
  let 最佳 = 0;
  let 差距 = Infinity;
  文字缩放档位.forEach((档位, 索引) => {
    const 当前 = Math.abs(档位 - 数值);
    if (当前 < 差距) { 差距 = 当前; 最佳 = 索引; }
  });
  return 最佳;
}

export function 规范化文字缩放(缩放: unknown): number { return 文字缩放档位[文字缩放索引(缩放)]; }

export function 读取文字缩放(): number {
  try { return 规范化文字缩放(Number(localStorage.getItem(缩放存储键) ?? '1')); } catch { return 1; }
}

export function 应用文字缩放(缩放: unknown): void {
  const 值 = 规范化文字缩放(缩放);
  document.documentElement.style.setProperty('--ui-scale', String(值));
  document.documentElement.style.fontSize = `${16 * 值}px`;
}

export function 保存文字缩放(缩放: unknown): number {
  const 值 = 规范化文字缩放(缩放);
  写本地(缩放存储键, String(值));
  应用文字缩放(值);
  return 值;
}

export type 导航体验 = '小地图动态' | '小地图罗盘动态' | '小地图常驻';
export const 导航体验列表: readonly 导航体验[] = Object.freeze(['小地图动态', '小地图罗盘动态', '小地图常驻']);
export const 导航体验默认: 导航体验 = '小地图动态';
export const 导航体验存储键 = 'leonida.navigation';

export function 规范化导航体验(值: unknown): 导航体验 {
  return 导航体验列表.includes(值 as 导航体验) ? 值 as 导航体验 : 导航体验默认;
}

export function 读取导航体验(): 导航体验 {
  try { return 规范化导航体验(localStorage.getItem(导航体验存储键)); } catch { return 导航体验默认; }
}

export function 应用导航体验(值: unknown = 读取导航体验()): 导航体验 {
  const 归一 = 规范化导航体验(值);
  try {
    if (typeof document !== 'undefined' && document.body) document.body.dataset.导航体验 = 归一;
  } catch (错误) { 记录静默异常('设置', '导航属性应用失败', 错误, { 频控: 1 }); }
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('leonida:navigation', { detail: 归一 }));
  return 归一;
}

export function 保存导航体验(值: unknown): 导航体验 {
  const 归一 = 规范化导航体验(值);
  写本地(导航体验存储键, 归一);
  return 应用导航体验(归一);
}

export const 亮度存储键 = 'leonida.brightness';
export const 亮度范围 = Object.freeze({ 最小: 0, 最大: 100, 默认: 50 });
export const 亮度中性 = 50;

export function 规范化亮度(值: unknown): number {
  const 数值 = Number(值);
  if (!Number.isFinite(数值)) return 亮度范围.默认;
  return Math.max(亮度范围.最小, Math.min(亮度范围.最大, Math.round(数值)));
}

export function 亮度系数(值: unknown): number {
  return Math.round((0.6 + 0.008 * 规范化亮度(值)) * 1000) / 1000;
}

export function 读取亮度(): number {
  try {
    const 原文 = localStorage.getItem(亮度存储键);
    if (原文 === null || 原文 === '') return 亮度范围.默认;
    return 规范化亮度(原文);
  } catch { return 亮度范围.默认; }
}

export function 应用亮度(值: unknown = 读取亮度()): number {
  const 归一 = 规范化亮度(值);
  if (typeof document === 'undefined' || !document.documentElement) return 归一;
  document.documentElement.style.setProperty('--亮度-值', String(亮度系数(归一)));
  if (归一 === 亮度中性) document.documentElement.removeAttribute?.('data-亮度');
  else document.documentElement.setAttribute?.('data-亮度', String(归一));
  return 归一;
}

export function 保存亮度(值: unknown): number {
  const 归一 = 规范化亮度(值);
  写本地(亮度存储键, String(归一));
  return 应用亮度(归一);
}

export type 无障碍项 = '低难度战斗' | '减少车损' | '简化小游戏' | '自动驾驶' | '焦点提示' | '长按辅助';
export const 无障碍项清单: readonly 无障碍项[] = Object.freeze(['低难度战斗', '减少车损', '简化小游戏', '自动驾驶', '焦点提示', '长按辅助']);
export const 无障碍设置键: Readonly<Record<无障碍项, string>> = Object.freeze({
  低难度战斗: 'leonida.a11y.easyCombat',
  减少车损: 'leonida.a11y.reducedDamage',
  简化小游戏: 'leonida.a11y.simpleMinigames',
  自动驾驶: 'leonida.a11y.autoDrive',
  焦点提示: 'leonida.a11y.focusHint',
  长按辅助: 'leonida.a11y.holdAssist'
});
export const 无障碍默认: Readonly<Record<无障碍项, boolean>> = Object.freeze({
  低难度战斗: false,
  减少车损: false,
  简化小游戏: false,
  自动驾驶: false,
  焦点提示: true,
  长按辅助: false
});

export function 读取无障碍项(项: 无障碍项): boolean {
  try {
    const 值 = localStorage.getItem(无障碍设置键[项]);
    return 值 === null ? 无障碍默认[项] : 值 === '1';
  } catch { return 无障碍默认[项]; }
}

export function 保存无障碍项(项: 无障碍项, 开启: boolean): void {
  写本地(无障碍设置键[项], 开启 ? '1' : '0');
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('leonida:accessibility-settings', { detail: 读取无障碍设置() }));
}

export function 读取无障碍设置(): Record<无障碍项, boolean> {
  const 结果 = {} as Record<无障碍项, boolean>;
  for (const 项 of 无障碍项清单) 结果[项] = 读取无障碍项(项);
  return 结果;
}

export const 通知项清单: readonly (keyof 通知偏好)[] = Object.freeze(['帮助文本', '滚动播报', '弹出提示']);
export const 通知项默认: 通知偏好 = 默认通知偏好;

export function 读取通知偏好(): 通知偏好 {
  try { return 归一化通知偏好(JSON.parse(localStorage.getItem(通知偏好存储键) || '{}')); } catch { return 归一化通知偏好(null); }
}

export function 保存通知偏好(补丁: Partial<通知偏好>): 通知偏好 {
  const 值 = 归一化通知偏好({ ...读取通知偏好(), ...补丁 });
  写本地(通知偏好存储键, JSON.stringify({ 版本: 1, ...值 }));
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('leonida:notification-settings', { detail: 值 }));
  return 值;
}

export type 设置默认项 = Readonly<{ 键: string; 值: string }>;

export function 页面默认键表(): Readonly<Record<string, readonly 设置默认项[]>> {
  const 字幕默认 = JSON.stringify(字幕默认设置);
  return Object.freeze({
    显示: Object.freeze([
      { 键: 外观键, 值: '深色' },
      { 键: 'leonida.tutorial.enabled', 值: '1' },
      { 键: 'leonida.heroEffect', 值: '默认' },
      { 键: 缩放存储键, 值: '1' },
      { 键: 'leonida.contrast', 值: '0' },
      { 键: 'leonida.coordinates', 值: '0' },
      { 键: 血腥度存储键, 值: String(血腥度上限) },
      { 键: 断肢设置存储键, 值: '1' },
      { 键: 'leonida.radarShape', 值: '方' },
      { 键: 'leonida.radarView', 值: '3D' },
      { 键: 'leonida.distanceUnit', 值: '米' },
      { 键: 'leonida.subtitle', 值: 字幕默认 },
      { 键: 通知偏好存储键, 值: JSON.stringify({ 版本: 1, ...默认通知偏好 }) },
      { 键: 导航体验存储键, 值: 导航体验默认 },
      { 键: 亮度存储键, 值: String(亮度范围.默认) }
    ]),
    音量: Object.freeze([{ 键: 'leonida.audio', 值: JSON.stringify(规范音频设置()) }]),
    游戏: Object.freeze([
      { 键: 'leonida.time', 值: 'golden' },
      { 键: 'leonida.sound', 值: '1' }
    ]),
    无障碍: Object.freeze([
      { 键: 缩放存储键, 值: '1' },
      { 键: 'leonida.contrast', 值: '0' },
      { 键: 'leonida.screenreader', 值: '1' },
      ...无障碍项清单.map(项 => ({ 键: 无障碍设置键[项], 值: 无障碍默认[项] ? '1' : '0' }))
    ])
  });
}

export function 恢复页面默认(页: string): string[] {
  const 表 = 页面默认键表()[页];
  if (!表) return [];
  const 写入的: string[] = [];
  for (const 项 of 表) {
    if (写本地(项.键, 项.值)) 写入的.push(项.键);
  }
  return 写入的;
}
