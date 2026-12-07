import { 规范化玩家设置, type 玩家设置存档 } from '../../shared/domain/存档.js';
import { 接口地址 } from '../network/接口地址.js';
import { 读取登录凭据 } from './账号数据.js';
import { 绑定存储键, 归一化绑定, 序列化绑定, 设置当前绑定, 取当前绑定 } from '../input/绑定.js';
import { 鼠标参数存储键, 触屏参数存储键, 输入参数版本, 归一化鼠标参数, 归一化触屏参数, 读取鼠标参数, 读取触屏参数 } from '../input/输入参数.js';
import { 画质输入, 应用画质输入 } from './画质设置.js';
import { 报告会话失效, 响应认证失效 } from './会话失效.js';

export type 音频设置 = { ambient: number; events: number; vehicles: number; people: number; music: number };
export type 引导步骤 = { titleKey: string; bodyKey: string; actionKey: string };
export const 引导步骤列表: readonly 引导步骤[] = [
  { titleKey: '引导.探索标题', bodyKey: '引导.探索正文', actionKey: '引导.探索动作' },
  { titleKey: '引导.驾驶标题', bodyKey: '引导.驾驶正文', actionKey: '引导.下一步' },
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
  try { localStorage.setItem('leonida.audio', JSON.stringify(normalized)); } catch {}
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
  try { localStorage.setItem('leonida.subtitle', JSON.stringify(设置)); } catch {}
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
  try { 声音 = localStorage.getItem('leonida.sound') !== '0'; } catch {}
  return 规范化玩家设置({
    音频: 读取音频设置(),
    字幕: 读取字幕设置(),
    键位: 取当前绑定(),
    鼠标: 读取鼠标参数(),
    触屏: 读取触屏参数(),
    画质: { 档位: 画质.档位, 帧率: 画质.帧率, 开关: 画质.开关, 自适应: 画质.自适应, 缩放比例: 画质.缩放比例 },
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
      try { localStorage.setItem('leonida.audio', JSON.stringify(设置.音频)); } catch {}
      window.dispatchEvent(new CustomEvent('leonida:audio-settings', { detail: 设置.音频 }));
    }
    if (设置.字幕) {
      try { localStorage.setItem('leonida.subtitle', JSON.stringify(设置.字幕)); } catch {}
      window.dispatchEvent(new CustomEvent('leonida:subtitle-settings', { detail: 设置.字幕 }));
    }
    if (设置.键位) {
      const 归一 = 归一化绑定(设置.键位);
      try { localStorage.setItem(绑定存储键, 序列化绑定(归一)); } catch {}
      设置当前绑定(归一);
    }
    if (设置.鼠标) {
      try { localStorage.setItem(鼠标参数存储键, JSON.stringify({ 版本: 输入参数版本, ...归一化鼠标参数(设置.鼠标) })); } catch {}
    }
    if (设置.触屏) {
      try { localStorage.setItem(触屏参数存储键, JSON.stringify({ 版本: 输入参数版本, ...归一化触屏参数(设置.触屏) })); } catch {}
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
      try { localStorage.setItem('leonida.sound', 设置.声音 ? '1' : '0'); } catch {}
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
      try { 成功 = await 拉取服务端设置(令牌); } catch {}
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
    } catch {
    } finally {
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
      }).catch(() => {});
    } catch {}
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
