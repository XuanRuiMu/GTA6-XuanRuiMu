import {
  读取音频设置, 保存音频设置, 引导步骤列表, 读取字幕设置, 保存字幕设置,
  文字缩放档位, 文字缩放索引, 读取文字缩放, 应用文字缩放, 保存文字缩放,
  导航体验列表, 读取导航体验, 保存导航体验, 应用导航体验,
  亮度范围, 读取亮度, 保存亮度, 应用亮度,
  无障碍项清单, 无障碍设置键, 读取无障碍项, 保存无障碍项,
  通知项清单, 读取通知偏好, 保存通知偏好,
  恢复页面默认,
  type 音频设置, type 字幕背景, type 字幕大小, type 字幕时机
} from './设置数据.js';
import { 写本地 } from '../../shared/domain/静默异常.js';
export { 文字缩放档位, 文字缩放索引, 规范化文字缩放, 读取文字缩放, 应用文字缩放 } from './设置数据.js';
import { 应用画质输入, 应用画质档位, 应用画质细项, 画质输入, 默认画质档位, 分辨率缩放选项, 画质细项文案键, 画质选择列表, 画质建议文案键, 取画质建议文案, 帧率选项, type 画质开关 } from './画质设置.js';
import { 解析画质档位 } from '../../shared/domain/画质档.js';
import { 当前语言, 设置语言, 取文本, 确保语言载入, 订阅语言变更 } from '../locales/index.js';
import { 读取登录凭据 } from './账号数据.js';
import { 出血设置存储键, 断肢设置存储键 as 断肢存储键, 血腥度存储键, 血腥度上限, 夹血腥度 } from '../../shared/domain/血腥参数.js';
import { 创建输入设置, 是否正在捕获改键 } from './输入设置界面.js';
import { 键位提示, 手柄提示, 触屏提示, 当前键显示 } from '../world/js/按键配置.js';
import { 绑定存储键, 归一化绑定, 序列化绑定, 设置当前绑定 } from '../input/绑定.js';
import { 默认键鼠绑定 } from '../../shared/domain/输入方案.js';
import { 绑定输入安全清理, 读取失焦释放, 保存失焦释放 } from '../world/js/输入设置.js';
import { 读取雷达形状, 读取雷达视角, 读取距离单位, 保存雷达形状, 保存雷达视角, 保存距离单位, 派发显示设置, type 雷达视角 } from './游戏HUD.js';
import { 读取手柄参数, 保存手柄参数, 手柄参数范围, 默认手柄参数, type 手柄参数 } from './手柄参数.js';
import { 读取手柄映射, 保存手柄映射, 恢复默认映射, 尝试绑定, 按键名, 手柄动作列表, 手柄按键名 } from './手柄映射.js';
import { 创建主屏安装内容 } from './主屏安装.js';
import { 挂载意见反馈, 解析相册, 相册存储键, type 意见反馈控制器 } from './意见反馈.js';
import { 读取震动设置, 保存震动设置, 默认震动设置, type 震动设置 } from './手柄震动.js';
import { 外观模式列表, 读取外观模式, 保存外观模式, 订阅外观变更, type 外观模式 } from './主题.js';
import { 返回上一层, 回到主页, 撤销上一步, 可撤销, 订阅撤销状态, 记录撤销 } from './设置入口.js';
import { 挂载退出确认 } from './退出游戏.js';
import { 英雄动效表, 读取英雄动效, 保存英雄动效 } from './首页英雄.js';
import { 创建自绘下拉, 收起全部下拉, 下拉接管事件, 有展开下拉, type 下拉选项, type 自绘下拉控制器 } from './自绘下拉.js';
import { 动效曲线令牌, 动效时长令牌, 应用动效令牌, 播放动效 } from './动效偏好.js';
import { 辅助项清单, 辅助设置键, 辅助默认, 辅助强度范围, 规范化辅助设置, 规范化辅助档, type 辅助项, type 辅助档, type 辅助设置 } from '../../shared/domain/驾驶辅助.js';

export { 血腥度存储键, 断肢存储键, 血腥度上限 };

export function 读取血腥度(): number {
  try {
    if (读取文本值(出血设置存储键, '1') === '0') return 0;
    return 夹血腥度(读取文本值(血腥度存储键, String(血腥度上限)));
  } catch { return 血腥度上限; }
}

export function 保存血腥度(等级: number): number {
  const 值 = 夹血腥度(等级);
  保存文本值(血腥度存储键, String(值));
  保存开关(出血设置存储键, 值 > 0);
  return 值;
}

export function 读取血腥设置(): { 开启: boolean; 等级: number; 断肢: boolean } {
  const 等级 = 读取血腥度();
  return { 开启: 等级 > 0, 等级, 断肢: 读取开关(断肢存储键, true) };
}

export function 派发血腥设置(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('leonida:gore', { detail: 读取血腥设置() }));
}

function 安装驾驶辅助(设置: 辅助设置): 辅助设置 {
  const 游戏 = (globalThis as { __game?: { 设置?: Record<string, unknown> } }).__game;
  if (游戏) 游戏.设置 = { ...(游戏.设置 ?? {}), 驾驶辅助: 设置 };
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('leonida:驾驶辅助', { detail: 设置 }));
  return 设置;
}

export function 读取驾驶辅助(): 辅助设置 {
  const 源: Record<string, Partial<辅助档>> = {};
  for (const 项 of 辅助项清单) {
    const 键 = 辅助设置键[项];
    源[项] = {
      开关: 读取开关(键.开关, 辅助默认[项].开关),
      强度: Number(读取文本值(键.强度, String(辅助默认[项].强度)))
    };
  }
  return 规范化辅助设置(源);
}

export function 保存驾驶辅助(项: 辅助项, 档: Partial<辅助档>): 辅助设置 {
  const 值 = 规范化辅助档(档, 辅助默认[项]);
  保存开关(辅助设置键[项].开关, 值.开关);
  保存文本值(辅助设置键[项].强度, String(值.强度));
  return 安装驾驶辅助(读取驾驶辅助());
}

export function 同步驾驶辅助到游戏(): 辅助设置 {
  return 安装驾驶辅助(读取驾驶辅助());
}

export const 驾驶辅助强度步长 = 0.05;
export const 驾驶辅助强度范围 = 辅助强度范围;

function 读取开关(key: string, fallback = true): boolean {
  try { const value = localStorage.getItem(key); return value === null ? fallback : value === '1'; } catch { return fallback; }
}
function 保存开关(key: string, value: boolean): void { 写本地(key, value ? '1' : '0'); }
function 读取文本值(key: string, fallback: string): string { try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; } }
function 保存文本值(key: string, value: string): void { 写本地(key, value); }
function 订阅画质变更(回调: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const 监听 = (): void => 回调();
  window.addEventListener('leonida:quality', 监听);
  return () => window.removeEventListener('leonida:quality', 监听);
}
function 按钮(id: string, text: string): HTMLButtonElement { const button = document.createElement('button'); button.id = id; button.type = 'button'; button.textContent = text; return button; }
function 标签(text: string, control: HTMLElement): HTMLLabelElement { const label = document.createElement('label'); label.append(document.createTextNode(text), control); return label; }

export const 设置标签定义 = [
  { 编号: '显示', 标题键: '设置.标签.显示', 图标: '#i-eye' },
  { 编号: '画面', 标题键: '设置.标签.画面', 图标: '#i-camera' },
  { 编号: '音量', 标题键: '设置.标签.音量', 图标: '#i-sound' },
  { 编号: '控制', 标题键: '设置.标签.控制', 图标: '#i-walk' },
  { 编号: '游戏', 标题键: '设置.标签.游戏', 图标: '#i-twilight' },
  { 编号: '无障碍', 标题键: '设置.标签.无障碍', 图标: '#i-focus' },
  { 编号: '账号', 标题键: '设置.标签.账号', 图标: '#i-badge' },
  { 编号: '反馈', 标题键: '设置.标签.反馈', 图标: '#i-chat' },
  { 编号: '关于', 标题键: '设置.标签.关于', 图标: '#i-box' }
] as const;

export type 设置标签编号 = (typeof 设置标签定义)[number]['编号'];
export const 版本号 = '0.1.0';

export function 面板进场关键帧(): Keyframe[] {
  return [
    { opacity: '0', transform: 'translate(-50%, -50%) scale(.96)' },
    { opacity: '1', transform: 'translate(-50%, -50%) scale(1)' }
  ];
}

export function 面板退场关键帧(): Keyframe[] {
  return [
    { opacity: '1', transform: 'translate(-50%, -50%) scale(1)' },
    { opacity: '0', transform: 'translate(-50%, -50%) scale(.98)' }
  ];
}

export function 页签进场关键帧(): Keyframe[] {
  return [
    { opacity: '0', transform: 'translateY(8px)' },
    { opacity: '1', transform: 'none' }
  ];
}

export function 播放面板进场(面板: Element): Animation | null {
  return 播放动效(面板, 面板进场关键帧(), { duration: 动效时长令牌.面板进场, easing: 动效曲线令牌.弹出, fill: 'backwards' });
}

export function 播放面板退场(面板: Element): Animation | null {
  return 播放动效(面板, 面板退场关键帧(), { duration: 动效时长令牌.面板退场, easing: 动效曲线令牌.标准, fill: 'forwards' });
}

export function 播放页签进场(页面: Element): Animation | null {
  return 播放动效(页面, 页签进场关键帧(), { duration: 动效时长令牌.页签进场, easing: 动效曲线令牌.入场 });
}

export type 设置关闭状态 = { 已记撤销: boolean };

export function 建关闭状态(): 设置关闭状态 {
  return { 已记撤销: false };
}

export type 关闭设置依赖 = {
  面板: HTMLElement | null;
  记录撤销: () => void;
  派发地图关闭: () => void;
  播退场: (完成: () => void) => void;
};

export function 关闭设置面板(状态: 设置关闭状态, 依赖: 关闭设置依赖): void {
  const 面板 = 依赖.面板;
  if (!面板) return;
  if (面板.classList.contains('hidden')) {
    依赖.派发地图关闭();
    return;
  }
  if (!状态.已记撤销) {
    状态.已记撤销 = true;
    依赖.记录撤销();
  }
  依赖.播退场(() => { 面板.classList.add('hidden'); });
  依赖.派发地图关闭();
}

export function 写回外观模式(选择: 下拉选项): void {
  保存外观模式(选择.值 as 外观模式);
}

export function 创建外观下拉(id: string): 自绘下拉控制器 {
  return 创建自绘下拉({
    编号: id,
    无障碍标签: () => 取文本('设置.外观'),
    取选项: () => 外观模式列表.map(模式 => ({ 值: 模式, 文案: 取文本(`设置.外观.${模式}`) })),
    取值: () => 读取外观模式(),
    变更: (选择) => { 写回外观模式(选择); }
  });
}
export const 雷达视角编号 = 'settings-radar-view';

export function 创建雷达视角下拉(): 自绘下拉控制器 {
  return 创建自绘下拉({
    编号: 雷达视角编号,
    无障碍标签: () => 取文本('设置.雷达视角'),
    取选项: () => {
      const 选项表: 下拉选项[] = [];
      for (const 视角 of ['3D', '2D', '罗盘'] as const) 选项表.push({ 值: 视角, 文案: 取文本(`雷达.视角.${视角}`) });
      return 选项表;
    },
    取值: () => 读取雷达视角(),
    变更: (选择) => {
      保存雷达视角(选择.值 as 雷达视角);
      派发显示设置();
    }
  });
}

const 对比度存储键 = 'leonida.contrast';
const 读屏存储键 = 'leonida.screenreader';
const 标签存储键 = 'leonida.settingsTab';
const 窗口模式键表: Record<string, string> = { '全屏': '设置.窗口模式.全屏', '无边框': '设置.窗口模式.无边框', '窗口化': '设置.窗口模式.窗口化' };
const 关闭面板顺序 = ['settings-panel', 'tutorial-panel', 'phone-system', 'fullmap-modal', 'weapon-wheel', 'social-panel', 'pause-panel', 'death-screen'] as const;
const 监控面板 = [...关闭面板顺序, 'entry-screen', 'auth-screen'] as const;
const 键盘接管面板 = 关闭面板顺序;

export function 应吞面板按键(可见: Record<string, boolean>): boolean {
  return 键盘接管面板.some(编号 => 可见[编号] === true);
}

export type 设置按键处置 = '放行' | '关闭层' | '拦截';

const 下拉导航码 = new Set(['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'Enter', 'NumpadEnter', 'Space']);

export function 归下拉接管(码: string, 焦点在下拉: boolean, 下拉展开: boolean): boolean {
  if (码 === 'Escape') return 焦点在下拉 && 下拉展开;
  if (码 === 'Tab') return false;
  return 焦点在下拉 && 下拉导航码.has(码);
}

export function 判定设置按键(可见: Record<string, boolean>, 码: string): 设置按键处置 {
  if (码 === 'Escape') return '关闭层';
  if (!应吞面板按键(可见)) return '放行';
  if (码 === 'Tab' && 应放行武器轮盘Tab(可见)) return '放行';
  return '拦截';
}

export function 应用对比度(开启: boolean): void {
  document.body.classList.toggle('高对比度', 开启);
}

export function 应用读屏标签(开启: boolean): void {
  document.body.classList.toggle('读屏简化', !开启);
  document.querySelectorAll<HTMLElement>('[data-装饰播报]').forEach(元素 => {
    元素.setAttribute('aria-live', 开启 ? 'polite' : 'off');
  });
}

export function 创建点击节流(间隔毫秒 = 300, 时钟: () => number = () => (typeof performance === 'undefined' ? Date.now() : performance.now())): () => boolean {
  let 上次 = -Infinity;
  return () => {
    const 当前 = 时钟();
    if (当前 - 上次 < 间隔毫秒) return false;
    上次 = 当前;
    return true;
  };
}

export function 解析账号名称(token: string): string {
  try {
    const 片段 = String(token).split('.')[1];
    if (!片段) return '';
    const 补全 = 片段.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(片段.length / 4) * 4, '=');
    const 二进制 = atob(补全);
    const 字节 = Uint8Array.from(二进制, 字符 => 字符.charCodeAt(0));
    const 数据 = JSON.parse(new TextDecoder().decode(字节)) as { name?: unknown; sub?: unknown };
    for (const 候选 of [数据.name, 数据.sub]) {
      if (typeof 候选 === 'string' && 候选.trim()) return 候选.trim().slice(0, 64);
    }
    return '';
  } catch {
    return '';
  }
}

export function 计算应关闭面板(可见: Record<string, boolean>): string | null {
  for (const 编号 of 关闭面板顺序) if (可见[编号]) return 编号;
  return null;
}

export function 应放行武器轮盘Tab(可见: Record<string, boolean>): boolean {
  return 计算应关闭面板(可见) === 'weapon-wheel';
}

export class 设置与引导 {
  private 面板: HTMLElement | null = null;
  private 引导面板: HTMLElement | null = null;
  private 步骤 = 0;
  private readonly 文案绑定: Array<{ 元素: HTMLElement; 键: string; 属性: string }> = [];
  private readonly 音频: 音频设置 = 读取音频设置();
  private 当前标签: 设置标签编号 = '显示';
  private readonly 标签按钮 = new Map<设置标签编号, HTMLButtonElement>();
  private 反馈控制器: 意见反馈控制器 | null = null;
  private 反馈未读 = 0;
  private 反馈标签钮: HTMLElement | null = null;
  private readonly 标签页面 = new Map<设置标签编号, HTMLElement>();
  private 文字缩放 = 读取文字缩放();
  private 对比度 = 读取开关(对比度存储键, false);
  private 读屏 = 读取开关(读屏存储键, true);
  private readonly 缩放控件: Array<{ 输入: HTMLInputElement; 输出: HTMLOutputElement }> = [];
  private readonly 对比度控件: HTMLInputElement[] = [];
  private 重新引导按钮: HTMLButtonElement | null = null;
  private 撤销按钮: HTMLButtonElement | null = null;
  private 取消撤销订阅: (() => void) | null = null;
  private 窗口设置模式: ((模式: string) => Promise<unknown>) | null = null;
  private 窗口取模式: (() => Promise<unknown>) | null = null;
  private 窗口模式表: (() => Promise<unknown>) | null = null;
  private 手柄状态 = { 已连接: false, 名称: '' };
  private 手柄状态节点: HTMLElement | null = null;
  private 面板观察器: MutationObserver | null = null;
  private 输入冻结 = false;
  private 同步已安排 = false;
  private 取消语言订阅: (() => void) | null = null;
  private 取消外观订阅: (() => void) | null = null;
  private readonly 下拉控件 = new Set<自绘下拉控制器>();
  private 画质同步: (() => void) | null = null;
  private 当前画质建议: { 建议档位?: string | null; p50毫秒?: number } | null = null;
  private 渲染画质建议: () => void = () => {};
  private readonly 页面恢复 = new Map<设置标签编号, () => void>();
  private readonly 控件同步: Array<() => void> = [];
  private 取消画质订阅: (() => void) | null = null;
  private 手柄映射控制器: 自绘下拉控制器[] = [];
  private 窗口模式们: string[] = [];
  private 窗口当前模式 = '';
  private 面板动画: Animation | null = null;
  private 退场序号 = 0;
  private readonly 关闭状态 = 建关闭状态();
  private 放行退出 = false;
  private 取消退出绑定: (() => void) | null = null;
  private readonly 破坏操作节流 = 创建点击节流(300);
  private readonly 开关监听 = (event: Event) => {
    const key = (event as CustomEvent<string>).detail;
    if (key === 'settings') this.切换设置();
    if (key === 'open-settings') this.切换设置(true);
    if (key === 'guide') this.显示引导();
  };
  private readonly 按键 = (event: KeyboardEvent) => {
    const 可见 = this.可见面板表();
    if (!Object.values(可见).some(Boolean)) return;
    if (是否正在捕获改键()) return;
    const 目标 = event.target instanceof Element ? event.target : null;
    const 组合框焦点 = 目标 !== null && 目标.closest('[role="combobox"]') !== null;
    if (归下拉接管(event.code, 组合框焦点 || 下拉接管事件(event.target), 有展开下拉())) return;
    const 处置 = 判定设置按键(可见, event.code);
    if (处置 === '放行') return;
    if (处置 === '关闭层') {
      if (this.关闭最上层面板()) { event.preventDefault(); event.stopImmediatePropagation(); }
      return;
    }
    if (event.code === 'Tab') {
      event.stopImmediatePropagation();
      return;
    }
    const 标签 = 目标?.closest<HTMLElement>('[role="tab"][data-设置标签]');
    const 编号 = 标签?.getAttribute('data-设置标签') as 设置标签编号 | null;
    if (编号) {
      if (event.code === 'ArrowRight' || event.code === 'ArrowDown') { this.切换标签偏移(编号, 1); event.preventDefault(); event.stopImmediatePropagation(); return; }
      if (event.code === 'ArrowLeft' || event.code === 'ArrowUp') { this.切换标签偏移(编号, -1); event.preventDefault(); event.stopImmediatePropagation(); return; }
      if (event.code === 'Home') { this.选择标签(设置标签定义[0].编号, true); event.preventDefault(); event.stopImmediatePropagation(); return; }
      if (event.code === 'End') { this.选择标签(设置标签定义[设置标签定义.length - 1].编号, true); event.preventDefault(); event.stopImmediatePropagation(); return; }
    }
    event.stopImmediatePropagation();
  };
  private 取消输入清理: (() => void) | null = null;
  private readonly 手柄状态监听 = (event: Event) => {
    const 详情 = (event as CustomEvent<{ connected?: unknown; id?: unknown }>).detail;
    this.手柄状态 = { 已连接: 详情?.connected === true, 名称: typeof 详情?.id === 'string' ? 详情.id : '' };
    this.渲染手柄状态();
  };
  private readonly 返回请求 = () => { this.关闭最上层面板(); };
  private readonly 点击守卫 = (event: MouseEvent) => {
    const 目标 = event.target instanceof Element ? event.target.closest('#play-abort, #pause-logout, #settings-logout') : null;
    if (!目标) return;
    if (this.放行退出) { this.放行退出 = false; return; }
    if (this.破坏操作节流()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  private readonly 认证 = () => {
    if (!读取开关('leonida.tutorial.seen', false) && 读取开关('leonida.tutorial.enabled', true)) this.显示引导();
  };

  启动(): void {
    this.当前标签 = this.读取上次标签();
    document.getElementById('pause-guide')?.addEventListener('click', () => this.显示引导());
    window.addEventListener('leonida:settings', this.开关监听);
    window.addEventListener('leonida:authenticated', this.认证);
    window.addEventListener('keydown', this.按键, true);
    window.addEventListener('leonida:gamepad-state', this.手柄状态监听);
    window.addEventListener('leonida:back-request', this.返回请求);
    this.取消输入清理 = 绑定输入安全清理(() => this.重置控制器输入());
    document.addEventListener('click', this.点击守卫, true);
    this.取消语言订阅 = 订阅语言变更(() => {
      this.应用全部文案();
      this.渲染画质建议();
    });
    this.取消外观订阅 = 订阅外观变更(() => this.同步外观控件());
    this.取消撤销订阅 = 订阅撤销状态(可用 => { if (this.撤销按钮) this.撤销按钮.disabled = !可用; });
    this.取消画质订阅 = 订阅画质变更(() => {
      if (!this.面板 || this.面板.classList.contains('hidden')) return;
      this.刷新全部下拉();
      this.同步全部控件();
    });
    应用动效令牌();
    应用导航体验();
    应用亮度();
    this.应用视觉设置();
    this.启动面板观察();
    this.应用音频();
    this.认证();
  }

  停止(): void {
    window.removeEventListener('leonida:settings', this.开关监听);
    window.removeEventListener('leonida:authenticated', this.认证);
    window.removeEventListener('keydown', this.按键, true);
    window.removeEventListener('leonida:gamepad-state', this.手柄状态监听);
    window.removeEventListener('leonida:back-request', this.返回请求);
    this.取消输入清理?.();
    this.取消输入清理 = null;
    document.removeEventListener('click', this.点击守卫, true);
    this.取消语言订阅?.();
    this.取消语言订阅 = null;
    this.取消外观订阅?.();
    this.取消外观订阅 = null;
    this.取消撤销订阅?.();
    this.取消撤销订阅 = null;
    this.取消画质订阅?.();
    this.取消画质订阅 = null;
    this.控件同步.length = 0;
    this.页面恢复.clear();
    this.取消退出绑定?.();
    this.取消退出绑定 = null;
    this.撤销按钮 = null;
    this.面板观察器?.disconnect();
    this.面板观察器 = null;
  }

  private 读取上次标签(): 设置标签编号 {
    const 保存 = 读取文本值(标签存储键, '显示');
    return 设置标签定义.some(定义 => 定义.编号 === 保存) ? 保存 as 设置标签编号 : '显示';
  }

  private 绑定文案(元素: HTMLElement, 键: string, 属性 = ''): void {
    this.文案绑定.push({ 元素, 键, 属性 });
    this.应用文案项(元素, 键, 属性);
  }

  private 应用文案项(元素: HTMLElement, 键: string, 属性: string): void {
    if (属性) { 元素.setAttribute(属性, 取文本(键)); return; }
    if (元素.firstChild instanceof Text) 元素.firstChild.textContent = 取文本(键);
    else 元素.textContent = 取文本(键);
  }

  private 应用全部文案(): void {
    for (const 绑定 of this.文案绑定) this.应用文案项(绑定.元素, 绑定.键, 绑定.属性);
    this.刷新全部下拉();
    if (this.引导面板) this.渲染步骤();
    this.渲染手柄状态();
    this.渲染反馈未读();
  }

  private 渲染反馈未读(): void {
    const 按钮 = this.反馈标签钮;
    if (!按钮) return;
    const 标题 = 取文本('设置.标签.反馈');
    按钮.textContent = this.反馈未读 > 0 ? `${标题} · ${this.反馈未读}` : 标题;
    按钮.setAttribute('aria-label', this.反馈未读 > 0 ? `${标题} (${this.反馈未读})` : 标题);
  }

  private 应用视觉设置(): void {
    this.文字缩放 = 读取文字缩放();
    应用文字缩放(this.文字缩放);
    应用对比度(this.对比度);
    应用读屏标签(this.读屏);
    document.body.classList.toggle('show-coordinates', 读取开关('leonida.coordinates', false));
    this.同步缩放控件();
    this.同步对比度控件();
    this.同步全部控件();
    this.渲染手柄状态();
  }

  private 设置文字缩放(缩放: unknown): void {
    this.文字缩放 = 保存文字缩放(缩放);
    this.同步缩放控件();
  }

  private 同步缩放控件(): void {
    const 索引 = 文字缩放索引(this.文字缩放);
    const 百分比 = `${Math.round(this.文字缩放 * 100)}%`;
    for (const 控件 of this.缩放控件) {
      控件.输入.value = String(索引);
      控件.输入.setAttribute('aria-valuetext', 百分比);
      控件.输出.textContent = 百分比;
    }
  }

  private 设置对比度(开启: boolean): void {
    this.对比度 = 开启;
    保存开关(对比度存储键, 开启);
    应用对比度(开启);
    this.同步对比度控件();
  }

  private 同步对比度控件(): void {
    for (const 控件 of this.对比度控件) 控件.checked = this.对比度;
  }

  private 设置读屏(开启: boolean): void {
    this.读屏 = 开启;
    保存开关(读屏存储键, 开启);
    应用读屏标签(开启);
  }

  private 关闭设置(): void {
    收起全部下拉();
    关闭设置面板(this.关闭状态, {
      面板: this.面板,
      记录撤销: () => 记录撤销('settings-panel'),
      派发地图关闭: () => window.dispatchEvent(new Event('leonida:map-close')),
      播退场: 完成 => this.播放退场(完成)
    });
  }

  private 切换设置(force = false): void {
    if (!this.面板) this.构建设置();
    const 面板 = this.面板;
    if (!面板) return;
    const open = force || 面板.classList.contains('hidden');
    if (!open) {
      this.关闭设置();
      return;
    }
    document.getElementById('pause-panel')?.classList.add('hidden');
    window.dispatchEvent(new CustomEvent('leonida:pause-request', { detail: false }));
    面板.classList.remove('hidden');
    this.关闭状态.已记撤销 = false;
    this.播放进场();
    this.应用视觉设置();
    this.刷新全部下拉();
    this.画质同步?.();
    this.选择标签(this.当前标签, false);
    this.聚焦当前标签();
    this.反馈控制器?.刷新列表();
    window.dispatchEvent(new Event('leonida:map-open'));
  }

  private 播放进场(): void {
    const 面板 = this.面板;
    if (!面板) return;
    this.退场序号 += 1;
    this.面板动画?.cancel();
    this.面板动画 = null;
    const 动画 = 播放面板进场(面板);
    if (!动画) return;
    this.面板动画 = 动画;
    void 动画.finished.then(() => {
      动画.cancel();
      if (this.面板动画 === 动画) this.面板动画 = null;
    }, () => { 动画.cancel(); });
  }

  private 播放退场(完成: () => void): void {
    const 面板 = this.面板;
    if (!面板) {
      完成();
      return;
    }
    const 序号 = ++this.退场序号;
    this.面板动画?.cancel();
    this.面板动画 = null;
    const 动画 = 播放面板退场(面板);
    if (!动画) {
      完成();
      return;
    }
    this.面板动画 = 动画;
    void 动画.finished.then(() => {
      动画.cancel();
      if (this.面板动画 === 动画) this.面板动画 = null;
      if (序号 === this.退场序号) 完成();
    }, () => {
      动画.cancel();
      if (序号 === this.退场序号) 完成();
    });
  }

  private 播放页签进场(编号: 设置标签编号): void {
    const 页面 = this.标签页面.get(编号);
    if (!页面) return;
    void 页面.offsetWidth;
    const 动画 = 播放页签进场(页面);
    if (!动画) return;
    void 动画.finished.then(() => { 动画.cancel(); }, () => { 动画.cancel(); });
  }

  private 构建设置(): void {
    const root = document.createElement('section');
    root.id = 'settings-panel';
    root.className = 'settings-panel hidden';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    this.绑定文案(root, '设置', 'aria-label');
    const header = document.createElement('div');
    header.className = 'settings-header';
    const actions = document.createElement('div');
    actions.className = 'settings-actions';
    actions.setAttribute('role', 'group');
    this.绑定文案(actions, '设置.操作', 'aria-label');
    const back = 按钮('settings-back', 取文本('设置.操作.返回'));
    back.className = 'settings-action';
    this.绑定文案(back, '设置.操作.返回');
    back.addEventListener('click', () => 返回上一层());
    const home = 按钮('settings-home', 取文本('设置.操作.主页'));
    home.className = 'settings-action';
    this.绑定文案(home, '设置.操作.主页');
    home.addEventListener('click', () => 回到主页());
    this.撤销按钮 = 按钮('settings-undo', 取文本('设置.操作.撤销'));
    this.撤销按钮.className = 'settings-action';
    this.绑定文案(this.撤销按钮, '设置.操作.撤销');
    this.撤销按钮.disabled = !可撤销();
    this.撤销按钮.addEventListener('click', () => 撤销上一步());
    actions.append(back, home, this.撤销按钮);
    const title = document.createElement('h2');
    title.id = 'settings-title';
    this.绑定文案(title, '设置');
    const close = 按钮('settings-close', '×');
    this.绑定文案(close, '设置.关闭', 'aria-label');
    close.addEventListener('click', () => this.关闭设置());
    header.append(title, actions, close);
    const tabs = document.createElement('div');
    tabs.className = 'settings-tabs';
    tabs.setAttribute('role', 'tablist');
    this.绑定文案(tabs, '设置', 'aria-label');
    for (const 定义 of 设置标签定义) {
      const tab = 按钮(`设置标签-${定义.编号}`, 取文本(定义.标题键));
      tab.className = 'settings-tab';
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', `设置页-${定义.编号}`);
      tab.setAttribute('data-设置标签', 定义.编号);
      const 图标 = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      图标.setAttribute('class', 'icon settings-tab-icon');
      图标.setAttribute('aria-hidden', 'true');
      const 引用 = document.createElementNS('http://www.w3.org/2000/svg', 'use');
      引用.setAttribute('href', 定义.图标);
      图标.append(引用);
      const 文字 = document.createElement('span');
      this.绑定文案(文字, 定义.标题键);
      tab.replaceChildren(图标, 文字);
      tab.addEventListener('click', () => this.选择标签(定义.编号, false));
      this.标签按钮.set(定义.编号, tab);
      if (定义.编号 === '反馈') this.反馈标签钮 = 文字;
      tabs.appendChild(tab);
    }
    const pages = document.createElement('div');
    pages.className = 'settings-pages';
    const 窗口模式行 = this.创建窗口模式行();
    this.注册恢复('画面', () => {
      应用画质档位(默认画质档位());
      应用画质细项({ 自适应: true, 缩放比例: 1 });
    });
    this.注册恢复('控制', () => this.恢复控制默认());
    this.注册恢复('游戏', () => this.恢复驾驶辅助默认());
    this.页面填充(pages, '显示', [this.创建外观行('display-theme'), ...(窗口模式行 ? [窗口模式行] : []), this.创建引导开关(), this.创建首页动效行(), this.创建导航体验行(), this.创建文字缩放行('display-ui-scale'), this.创建亮度行(), this.创建对比度开关('display-contrast'), this.创建坐标开关(), this.创建血腥度行(), this.创建断肢开关(), this.创建雷达形状行(), this.创建雷达视角行(), this.创建距离单位行(), this.创建雷达说明(), ...this.创建通知内容(), ...this.创建字幕内容()]);
    this.页面填充(pages, '画面', this.创建画质内容());
    this.页面填充(pages, '音量', this.创建音量内容());
    this.页面填充(pages, '控制', this.创建控制内容());
    this.页面填充(pages, '游戏', [...this.创建游戏内容(), ...this.创建驾驶辅助内容()]);
    this.页面填充(pages, '无障碍', [this.创建文字缩放行('a11y-ui-scale'), this.创建对比度开关('a11y-contrast'), this.创建读屏开关(), ...this.创建无障碍内容()]);
    this.页面填充(pages, '账号', this.创建账号内容());
    this.页面填充(pages, '反馈', [this.创建反馈内容()]);
    this.页面填充(pages, '关于', [...this.创建关于内容(), ...创建主屏安装内容()]);
    const body = document.createElement('div');
    body.className = 'settings-body';
    body.append(pages, this.创建说明栏());
    const footer = document.createElement('div');
    footer.className = 'settings-footer';
    const quit = document.createElement('button');
    quit.id = 'settings-quit';
    quit.type = 'button';
    quit.className = 'settings-quit';
    const 图标 = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    图标.setAttribute('class', 'icon');
    图标.setAttribute('aria-hidden', 'true');
    const 引用 = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    引用.setAttribute('href', '#i-exit');
    图标.append(引用);
    const 文案 = document.createElement('span');
    文案.dataset.退出文案 = '';
    quit.append(图标, 文案);
    this.取消退出绑定 = 挂载退出确认(quit);
    footer.append(quit);
    root.append(header, tabs, body, footer);
    document.body.appendChild(root);
    this.面板 = root;
    root.addEventListener('focusin', this.说明追踪);
    root.addEventListener('pointerover', this.说明追踪);
    root.addEventListener('click', this.说明追踪);
    this.选择标签(this.当前标签, false);
    this.渲染手柄状态();
  }

  private 创建说明栏(): HTMLElement {
    const 栏 = document.createElement('aside');
    栏.id = 'settings-detail';
    栏.className = 'settings-detail';
    栏.setAttribute('aria-live', 'polite');
    const 标题 = document.createElement('h3');
    标题.id = 'settings-detail-title';
    this.绑定文案(标题, '设置.说明');
    const 正文 = document.createElement('p');
    正文.id = 'settings-detail-text';
    正文.className = 'settings-detail-text';
    const 恢复 = 按钮('settings-restore', 取文本('设置.恢复默认'));
    恢复.className = 'settings-restore';
    this.绑定文案(恢复, '设置.恢复默认');
    恢复.addEventListener('click', () => this.恢复当前页());
    const 提示 = document.createElement('p');
    提示.id = 'settings-restore-note';
    提示.className = 'settings-note';
    提示.setAttribute('role', 'status');
    栏.append(标题, 正文, 恢复, 提示);
    return 栏;
  }

  private 渲染说明(标题键: string | null, 说明键: string | null): void {
    const 标题 = this.面板?.querySelector<HTMLElement>('#settings-detail-title');
    const 正文 = this.面板?.querySelector<HTMLElement>('#settings-detail-text');
    if (标题) 标题.textContent = 取文本(标题键 ?? `设置.标签.${this.当前标签}`);
    if (正文) 正文.textContent = 取文本(说明键 ?? `设置.说明.${this.当前标签}`);
  }

  private readonly 说明追踪 = (事件: Event): void => {
    const 目标 = 事件.target instanceof Element ? 事件.target.closest<HTMLElement>('[data-说明]') : null;
    if (!目标) return;
    this.渲染说明(目标.dataset.说明标题 ?? null, 目标.dataset.说明 ?? null);
  };

  private 带说明<T extends HTMLElement>(元素: T, 说明键: string, 标题键?: string): T {
    元素.dataset.说明 = 说明键;
    if (标题键) 元素.dataset.说明标题 = 标题键;
    return 元素;
  }

  private 注册恢复(编号: 设置标签编号, 动作: () => void): void {
    this.页面恢复.set(编号, 动作);
  }

  private 注册同步(动作: () => void): void {
    this.控件同步.push(动作);
  }

  private 同步全部控件(): void {
    for (const 动作 of this.控件同步) 动作();
  }

  private 同步画质控件(): void {
    this.刷新全部下拉();
    this.同步全部控件();
  }

  private 恢复当前页(): void {
    恢复页面默认(this.当前标签);
    this.页面恢复.get(this.当前标签)?.();
    this.同步全部控件();
    this.刷新全部下拉();
    this.应用视觉设置();
    应用导航体验();
    应用亮度();
    if (this.当前标签 === '画面') this.画质同步?.();
    派发血腥设置();
    派发显示设置();
    const 提示 = this.面板?.querySelector<HTMLElement>('#settings-restore-note');
    if (提示) 提示.textContent = 取文本('设置.恢复默认.完成');
  }

  private 恢复控制默认(): void {
    保存文本值(绑定存储键, 序列化绑定(归一化绑定(默认键鼠绑定)));
    设置当前绑定(归一化绑定(默认键鼠绑定));
    保存手柄参数(默认手柄参数);
    保存震动设置(默认震动设置);
    保存失焦释放(true);
  }

  private 恢复驾驶辅助默认(): void {
    for (const 项 of 辅助项清单) 保存驾驶辅助(项, 辅助默认[项]);
  }
  private 页面填充(容器: HTMLElement, 编号: 设置标签编号, 内容: HTMLElement[]): void {
    const page = document.createElement('section');
    page.className = 'settings-page';
    page.id = `设置页-${编号}`;
    page.setAttribute('role', 'tabpanel');
    page.setAttribute('aria-labelledby', `设置标签-${编号}`);
    page.tabIndex = 0;
    page.append(...内容);
    this.标签页面.set(编号, page);
    容器.appendChild(page);
  }

  private 选择标签(编号: 设置标签编号, 聚焦: boolean): void {
    const 换页 = this.当前标签 !== 编号;
    this.当前标签 = 编号;
    保存文本值(标签存储键, 编号);
    for (const 定义 of 设置标签定义) {
      const tab = this.标签按钮.get(定义.编号);
      const page = this.标签页面.get(定义.编号);
      const active = 定义.编号 === 编号;
      if (tab) { tab.setAttribute('aria-selected', String(active)); tab.tabIndex = active ? 0 : -1; }
      if (page) page.hidden = !active;
    }
    if (换页) this.播放页签进场(编号);
    this.渲染说明(null, null);
    const 提示 = this.面板?.querySelector<HTMLElement>('#settings-restore-note');
    if (提示) 提示.textContent = '';
    if (聚焦) this.标签按钮.get(编号)?.focus({ preventScroll: true });
  }

  private 切换标签偏移(编号: 设置标签编号, 偏移: number): void {
    const 当前 = 设置标签定义.findIndex(定义 => 定义.编号 === 编号);
    const 总数 = 设置标签定义.length;
    const 目标 = 设置标签定义[(当前 + 偏移 + 总数) % 总数];
    this.选择标签(目标.编号, true);
  }

  private 聚焦当前标签(): void {
    this.标签按钮.get(this.当前标签)?.focus({ preventScroll: true });
  }

  private 创建窗口模式行(): HTMLElement | null {
    const 窗口 = (globalThis as {
      __GTA6窗口?: {
        设置模式?: (模式: string) => Promise<unknown>;
        取模式?: () => Promise<unknown>;
        模式表?: () => Promise<unknown>;
      };
    }).__GTA6窗口;
    if (!窗口 || typeof 窗口.设置模式 !== 'function' || typeof 窗口.取模式 !== 'function' || typeof 窗口.模式表 !== 'function') return null;
    this.窗口设置模式 = 窗口.设置模式;
    this.窗口取模式 = 窗口.取模式;
    this.窗口模式表 = 窗口.模式表;
    const 控件 = 创建自绘下拉({
      编号: 'settings-window-mode',
      无障碍标签: () => 取文本('设置.窗口模式'),
      取选项: () => this.窗口模式们.map(模式 => ({ 值: 模式, 文案: 取文本(窗口模式键表[模式]) })),
      取值: () => this.窗口当前模式,
      变更: (选择) => { this.窗口当前模式 = 选择.值; void this.窗口设置模式?.(选择.值); }
    });
    this.下拉控件.add(控件);
    控件.设禁用(true);
    const 行 = 标签(取文本('设置.窗口模式'), 控件.触发器);
    this.绑定文案(行, '设置.窗口模式');
    void this.同步窗口模式控件(控件);
    return 行;
  }

  private async 同步窗口模式控件(控件: 自绘下拉控制器): Promise<void> {
    if (!this.窗口取模式) return;
    const [模式们, 当前] = await Promise.all([this.窗口模式表 ? this.窗口模式表() : Promise.resolve([]), this.窗口取模式()]);
    if (!Array.isArray(模式们)) return;
    const 可用: string[] = [];
    for (const 模式 of 模式们) {
      if (typeof 模式 !== 'string' || !(模式 in 窗口模式键表)) continue;
      可用.push(模式);
    }
    this.窗口模式们 = 可用;
    this.窗口当前模式 = typeof 当前 === 'string' ? 当前 : '';
    控件.设禁用(可用.length === 0);
    控件.刷新();
  }

  private 创建引导开关(): HTMLLabelElement {
    const 输入 = this.开关('guide-enabled', 取文本('设置.开启引导'), 读取开关('leonida.tutorial.enabled', true), checked => {
      保存开关('leonida.tutorial.enabled', checked);
      if (this.重新引导按钮) this.重新引导按钮.disabled = !checked;
      if (!checked) this.关闭引导();
    });
    this.绑定文案(输入, '设置.开启引导');
    this.注册同步(() => { 输入.querySelector('input')!.checked = 读取开关('leonida.tutorial.enabled', true); });
    return this.带说明(输入, '设置.开启引导.说明', '设置.开启引导');
  }

  private 创建导航体验行(): HTMLElement {
    let 当前 = 读取导航体验();
    const 控件 = 创建自绘下拉({
      编号: 'settings-navigation',
      无障碍标签: () => 取文本('设置.导航'),
      取选项: () => 导航体验列表.map(值 => ({ 值, 文案: 取文本(`设置.导航.${值}`) })),
      取值: () => 当前,
      变更: (选择) => {
        当前 = 保存导航体验(选择.值);
        this.渲染说明('设置.导航', `设置.导航.${选择.值}.说明`);
      }
    });
    this.下拉控件.add(控件);
    控件.触发器.setAttribute('aria-describedby', 'settings-detail-text');
    const 行 = 标签(取文本('设置.导航'), 控件.触发器);
    this.绑定文案(行, '设置.导航');
    return this.带说明(行, '设置.导航.说明', '设置.导航');
  }

  private 创建亮度行(): HTMLElement {
    const 输入 = document.createElement('input');
    输入.id = 'settings-brightness';
    输入.type = 'range';
    输入.min = String(亮度范围.最小);
    输入.max = String(亮度范围.最大);
    输入.step = '1';
    输入.value = String(读取亮度());
    const 输出 = document.createElement('output');
    输出.className = 'settings-value';
    输出.htmlFor = 输入.id;
    输出.textContent = `${输入.value}%`;
    const 同步 = (): void => {
      const 值 = 读取亮度();
      if (输入.value !== String(值)) 输入.value = String(值);
      输出.textContent = `${值}%`;
      输入.setAttribute('aria-valuetext', `${值}%`);
    };
    输入.addEventListener('input', () => {
      保存亮度(输入.value);
      同步();
    });
    const 容器 = document.createElement('span');
    容器.className = 'settings-slider';
    容器.append(输入, 输出);
    const 行 = 标签('', 容器);
    this.绑定文案(行, '设置.亮度');
    this.绑定文案(输入, '设置.亮度', 'aria-label');
    this.注册同步(同步);
    同步();
    return this.带说明(行, '设置.亮度.说明', '设置.亮度');
  }

  private 创建通知内容(): HTMLElement[] {
    const 标题 = document.createElement('h3');
    this.绑定文案(标题, '设置.通知');
    const 说明 = document.createElement('p');
    说明.className = 'settings-note';
    this.绑定文案(说明, '设置.通知.说明');
    const 内容: HTMLElement[] = [标题, 说明];
    for (const 通道 of 通知项清单) {
      const 当前 = 读取通知偏好()[通道];
      const 行 = this.开关(`settings-notify-${通道}`, 取文本(`设置.通知.${通道}`), 当前, checked => {
        保存通知偏好({ [通道]: checked });
      });
      this.绑定文案(行, `设置.通知.${通道}`);
      this.注册同步(() => { 行.querySelector('input')!.checked = 读取通知偏好()[通道]; });
      内容.push(this.带说明(行, `设置.通知.${通道}.说明`, `设置.通知.${通道}`));
    }
    return 内容;
  }

  private 创建文字缩放行(id: string): HTMLLabelElement {
    const 输入 = document.createElement('input');
    输入.id = id;
    输入.type = 'range';
    输入.min = '0';
    输入.max = String(文字缩放档位.length - 1);
    输入.step = '1';
    输入.value = String(文字缩放索引(this.文字缩放));
    输入.addEventListener('input', () => this.设置文字缩放(文字缩放档位[Number(输入.value)]));
    const 输出 = document.createElement('output');
    输出.className = 'settings-value';
    输出.htmlFor = id;
    const 容器 = document.createElement('span');
    容器.className = 'settings-slider';
    容器.append(输入, 输出);
    const 行 = 标签('', 容器);
    this.绑定文案(行, '设置.文字缩放');
    this.绑定文案(输入, '设置.文字缩放', 'aria-label');
    this.缩放控件.push({ 输入, 输出 });
    this.同步缩放控件();
    return this.带说明(行, '设置.文字缩放.说明', '设置.文字缩放');
  }

  private 创建外观行(id: string): HTMLElement {
    const 控件 = 创建外观下拉(id);
    this.下拉控件.add(控件);
    const 行 = 标签(取文本('设置.外观'), 控件.触发器);
    this.绑定文案(行, '设置.外观');
    return this.带说明(行, '设置.外观.说明', '设置.外观');
  }

  private 同步外观控件(): void {
    this.刷新全部下拉();
  }

  private 刷新全部下拉(): void {
    for (const 控件 of this.下拉控件) 控件.刷新();
  }

  private 创建对比度开关(id: string): HTMLLabelElement {
    const 行 = this.开关(id, 取文本('设置.对比度'), this.对比度, checked => this.设置对比度(checked));
    this.绑定文案(行, '设置.对比度');
    const 输入 = 行.querySelector('input');
    if (输入) this.对比度控件.push(输入);
    return this.带说明(行, '设置.对比度.说明', '设置.对比度');
  }

  private 创建血腥度行(): HTMLElement {
    const 控件 = 创建自绘下拉({
      编号: 'settings-gore-level',
      无障碍标签: () => 取文本('设置.血腥度'),
      取选项: () => ([0, 1, 2, 3] as const).map(档位 => ({ 值: String(档位), 文案: 取文本(`设置.血腥度.${档位}`) })),
      取值: () => String(读取血腥度()),
      变更: (选择) => {
        保存血腥度(Number(选择.值));
        派发血腥设置();
      }
    });
    this.下拉控件.add(控件);
    const 行 = 标签(取文本('设置.血腥度'), 控件.触发器);
    this.绑定文案(行, '设置.血腥度');
    return this.带说明(行, '设置.血腥度.说明', '设置.血腥度');
  }

  private 创建断肢开关(): HTMLLabelElement {
    const 开关 = this.开关('settings-dismemberment', 取文本('设置.断肢'), 读取开关(断肢存储键, true), checked => {
      保存开关(断肢存储键, checked);
      派发血腥设置();
    });
    this.绑定文案(开关, '设置.断肢');
    this.注册同步(() => { 开关.querySelector('input')!.checked = 读取开关(断肢存储键, true); });
    return this.带说明(开关, '设置.断肢.说明', '设置.断肢');
  }

  private 创建坐标开关(): HTMLLabelElement {
     const 开关 = this.开关('settings-coordinates', 取文本('设置.显示坐标'), 读取开关('leonida.coordinates', false), checked => {
       保存开关('leonida.coordinates', checked);
       document.body.classList.toggle('show-coordinates', checked);
     });
     this.绑定文案(开关, '设置.显示坐标');
    this.注册同步(() => { 开关.querySelector('input')!.checked = 读取开关('leonida.coordinates', false); });
     return this.带说明(开关, '设置.显示坐标.说明', '设置.显示坐标');
  }

  private 创建雷达形状行(): HTMLElement {
    const 控件 = 创建自绘下拉({
      编号: 'settings-radar-shape',
      无障碍标签: () => 取文本('设置.雷达形状'),
      取选项: () => (['圆', '方'] as const).map(形状 => ({ 值: 形状, 文案: 取文本(`雷达.形状.${形状}`) })),
      取值: () => 读取雷达形状(),
      变更: (选择) => {
        保存雷达形状(选择.值);
        派发显示设置();
      }
    });
    this.下拉控件.add(控件);
    const 行 = 标签(取文本('设置.雷达形状'), 控件.触发器);
    this.绑定文案(行, '设置.雷达形状');
    return this.带说明(行, '设置.雷达说明', '设置.雷达形状');
  }

  private 创建雷达视角行(): HTMLElement {
    const 控件 = 创建雷达视角下拉();
    this.下拉控件.add(控件);
    const 行 = 标签(取文本('设置.雷达视角'), 控件.触发器);
    this.绑定文案(行, '设置.雷达视角');
    return this.带说明(行, '设置.雷达说明', '设置.雷达视角');
  }

  private 创建字幕内容(): HTMLElement[] {
    const 当前 = 读取字幕设置();
    const 标题 = document.createElement('h3');
    this.绑定文案(标题, '设置.字幕');
    const 说明 = document.createElement('p');
    说明.className = 'settings-note';
    this.绑定文案(说明, '设置.字幕.说明');
    const 内容: HTMLElement[] = [标题, 说明];
    内容.push(this.创建字幕选择('settings-subtitle-timing', '设置.字幕.时机', ['关闭', '仅任务', '全部'], 当前.时机, 值 => 保存字幕设置({ 时机: 值 as 字幕时机 }), '设置.字幕.说明.时机'));
    内容.push(this.创建字幕选择('settings-subtitle-size', '设置.字幕.大小', ['小', '中', '大'], 当前.大小, 值 => 保存字幕设置({ 大小: 值 as 字幕大小 }), '设置.字幕.说明.大小'));
    内容.push(this.创建字幕选择('settings-subtitle-background', '设置.字幕.背景', ['无', '半透明', '实心'], 当前.背景, 值 => 保存字幕设置({ 背景: 值 as 字幕背景 }), '设置.字幕.说明.背景'));
    const 人名 = this.开关('settings-subtitle-speaker', 取文本('设置.字幕.说话人名'), 当前.说话人名, checked => 保存字幕设置({ 说话人名: checked }));
    this.绑定文案(人名, '设置.字幕.说话人名');
    this.注册同步(() => { 人名.querySelector('input')!.checked = 读取字幕设置().说话人名; });
    内容.push(this.带说明(人名, '设置.字幕.说明.说话人名', '设置.字幕.说话人名'));
    return 内容;
  }

  private 创建字幕选择(id: string, 标题键: string, 档位: ReadonlyArray<string>, 初始值: string, 变更: (值: string) => void, 说明键: string): HTMLElement {
    let 当前值 = 初始值;
    const 控件 = 创建自绘下拉({
      编号: id,
      无障碍标签: () => 取文本(标题键),
      取选项: () => 档位.map(档位值 => ({ 值: 档位值, 文案: 取文本(`${标题键}.${档位值}`) })),
      取值: () => 当前值,
      变更: (选择) => { 当前值 = 选择.值; 变更(选择.值); }
    });
    this.下拉控件.add(控件);
    const 行 = 标签(取文本(标题键), 控件.触发器);
    this.绑定文案(行, 标题键);
    this.注册同步(() => {
      const 设置 = 读取字幕设置();
      const 新值 = id === 'settings-subtitle-timing' ? 设置.时机 : id === 'settings-subtitle-size' ? 设置.大小 : 设置.背景;
      if (新值 !== 当前值) { 当前值 = 新值; 控件.刷新(); }
    });
    return this.带说明(行, 说明键, 标题键);
  }

  private 创建距离单位行(): HTMLElement {
    const 控件 = 创建自绘下拉({
      编号: 'settings-distance-unit',
      无障碍标签: () => 取文本('设置.距离单位'),
      取选项: () => (['米', '英尺'] as const).map(单位 => ({ 值: 单位, 文案: 取文本(`雷达.单位.${单位}`) })),
      取值: () => 读取距离单位(),
      变更: (选择) => {
        保存距离单位(选择.值);
        派发显示设置();
      }
    });
    this.下拉控件.add(控件);
    const 行 = 标签(取文本('设置.距离单位'), 控件.触发器);
    this.绑定文案(行, '设置.距离单位');
    return this.带说明(行, '设置.距离单位.说明', '设置.距离单位');
  }

  private 创建雷达说明(): HTMLElement {
    const 说明 = document.createElement('p');
    说明.className = 'settings-note';
    this.绑定文案(说明, '设置.雷达说明');
    return 说明;
  }

  private 创建读屏开关(): HTMLLabelElement {
    const 开关 = this.开关('settings-screenreader', 取文本('设置.读屏'), this.读屏, checked => this.设置读屏(checked));
    this.绑定文案(开关, '设置.读屏');
    this.注册同步(() => { 开关.querySelector('input')!.checked = 读取开关(读屏存储键, true); });
    return this.带说明(开关, '设置.读屏.说明', '设置.读屏');
  }

  private 创建无障碍内容(): HTMLElement[] {
    const 标题 = document.createElement('h3');
    标题.className = 'settings-section-title';
    this.绑定文案(标题, '设置.无障碍.辅助标题');
    const 内容: HTMLElement[] = [标题];
    for (const 项 of 无障碍项清单) {
      const 名称键 = `设置.无障碍.${项}`;
      const 行 = this.开关(`settings-a11y-${无障碍项清单.indexOf(项)}`, 取文本(名称键), 读取无障碍项(项), checked => 保存无障碍项(项, checked));
      行.classList.add('settings-row');
      行.dataset.设置键 = 无障碍设置键[项];
      this.绑定文案(行, 名称键);
      this.注册同步(() => { 行.querySelector('input')!.checked = 读取无障碍项(项); });
      内容.push(this.带说明(行, `设置.无障碍.${项}.说明`, 名称键));
    }
    return 内容;
  }

  private 创建画质内容(): HTMLElement[] {
    const 开关元素 = new Map<string, HTMLInputElement>();
    const 同步开关 = (值: 画质开关 & { 云?: boolean; 粒子?: boolean; 植被?: boolean; 运动模糊?: boolean }): void => {
      for (const [键, 框] of 开关元素) 框.checked = (值 as Record<string, boolean | undefined>)[键] !== false;
    };
    const 读开关 = (键: string): boolean => 开关元素.get(键)?.checked === true;
    const 提交画质 = (帧率值: number): void => {
      应用画质输入({
        档位: 画质输入().选择,
        帧率: 帧率值,
        开关: {
          阴影: 读开关('阴影'),
          反射: 读开关('反射'),
          环境光遮蔽: 读开关('环境光遮蔽'),
          泛光: 读开关('泛光'),
          云: 读开关('云'),
          粒子: 读开关('粒子'),
          植被: 读开关('植被'),
          运动模糊: 读开关('运动模糊')
        },
        自适应: 自适应框.querySelector('input')?.checked !== false,
        缩放比例: 画质输入().缩放比例
      });
    };
    const 档位 = 创建自绘下拉({
      编号: 'settings-quality-preset',
      无障碍标签: () => 取文本('画质.档次'),
      取选项: () => 画质选择列表().map(项 => ({ 值: 项.值, 文案: 取文本(项.文案键) })),
      取值: () => 画质输入().选择,
      变更: (选择) => {
        应用画质档位(选择.值);
        this.渲染画质建议();
        this.同步画质控件();
      }
    });
    this.下拉控件.add(档位);
    const 档位行 = 标签(取文本('画质.档次'), 档位.触发器);
    this.绑定文案(档位行, '画质.档次');
    const 建议行 = document.createElement('div');
    建议行.id = 'settings-quality-suggest';
    建议行.className = 'settings-row settings-quality-suggest';
    建议行.hidden = true;
    const 建议文 = document.createElement('span');
    建议文.id = 'settings-quality-suggest-text';
    const 建议按钮 = 按钮('settings-quality-suggest-apply', 取文本(画质建议文案键.一键));
    this.绑定文案(建议按钮, 画质建议文案键.一键);
    const 采纳建议 = (): boolean => {
      const 建议档位 = 解析画质档位(this.当前画质建议?.建议档位);
      if (!建议档位) return false;
      应用画质档位(建议档位);
      this.当前画质建议 = null;
      this.渲染画质建议();
      this.同步画质控件();
      return true;
    };
    建议按钮.addEventListener('click', 采纳建议);
    建议行.append(建议文, 建议按钮);
    this.渲染画质建议 = () => {
      const 建议 = this.当前画质建议;
      const 建议档位 = 解析画质档位(建议?.建议档位);
      if (!建议档位 || 画质输入().自适应) {
        建议行.hidden = true;
        if (!建议档位) this.当前画质建议 = null;
        return;
      }
      建议文.textContent = 取画质建议文案(建议);
      建议行.hidden = false;
    };
    window.addEventListener('leonida:画质建议', (事件: Event) => {
      this.当前画质建议 = (事件 as CustomEvent).detail ?? null;
      this.渲染画质建议();
    });
    const 一键 = 按钮('settings-quality-apply', 取文本('画质.一键档位'));
    一键.className = 'settings-focus-demo';
    this.绑定文案(一键, '画质.一键档位');
    const 帧率 = 创建自绘下拉({
      编号: 'settings-fps',
      无障碍标签: () => 取文本('画质.帧率上限'),
      取选项: () => 帧率选项.map(值 => ({ 值: String(值), 文案: 值 === 0 ? 取文本('画质.不限制') : `${值} FPS` })),
      取值: () => String(画质输入().帧率),
      变更: (选择) => { 提交画质(Number(选择.值)); }
    });
    this.下拉控件.add(帧率);
    const 帧率行 = 标签(取文本('画质.帧率上限'), 帧率.触发器);
    this.绑定文案(帧率行, '画质.帧率上限');
    const 自适应框 = this.开关('settings-adaptive', 取文本('画质.自适应画质'), 画质输入().自适应, () => {
      应用画质细项({ 自适应: 自适应框.querySelector('input')?.checked !== false });
    });
    const 缩放 = 创建自绘下拉({
      编号: 'settings-render-scale',
      无障碍标签: () => 取文本('画质.分辨率缩放'),
      取选项: () => 分辨率缩放选项.map(值 => ({ 值: String(值), 文案: `${Math.round(值 * 100)}%` })),
      取值: () => String(画质输入().缩放比例),
      变更: (选择) => { 应用画质细项({ 缩放比例: Number(选择.值) }); }
    });
    this.下拉控件.add(缩放);
    const 缩放行 = 标签(取文本('画质.分辨率缩放'), 缩放.触发器);
    this.绑定文案(缩放行, '画质.分辨率缩放');
    const 内容: HTMLElement[] = [
      this.带说明(档位行, '画质.档次.说明', '画质.档次'),
      建议行,
      一键,
      this.带说明(帧率行, '画质.帧率上限.说明', '画质.帧率上限'),
      this.带说明(自适应框, '画质.自适应画质.说明', '画质.自适应画质'),
      this.带说明(缩放行, '画质.分辨率缩放.说明', '画质.分辨率缩放')
    ];
    for (const [id, 键名, 属性] of [['settings-shadows', '画质.阴影', '阴影'], ['settings-reflections', '画质.反射', '反射'], ['settings-ao', '画质.环境光遮蔽', '环境光遮蔽'], ['settings-bloom', '画质.光晕', '泛光'], ['settings-clouds', 画质细项文案键.云, '云'], ['settings-particles', 画质细项文案键.粒子, '粒子'], ['settings-vegetation', 画质细项文案键.植被, '植被'], ['settings-motion-blur', '画质.运动模糊', '运动模糊']] as const) {
      const 默认值 = 画质输入().偏好开关[属性] !== false;
      const box = this.开关(id, 取文本(键名), 默认值, () => 提交画质(画质输入().帧率));
      this.绑定文案(box, 键名);
      const input = box.querySelector('input');
      if (input) 开关元素.set(属性, input);
      内容.push(this.带说明(box, `${键名}.说明`, 键名));
    }
    一键.addEventListener('click', () => {
      应用画质档位(画质输入().档位);
      this.同步画质控件();
    });
    this.画质同步 = () => {
      同步开关(画质输入().偏好开关);
      const 自适应输入 = 自适应框.querySelector('input');
      if (自适应输入) 自适应输入.checked = 画质输入().自适应;
      const 实时建议 = (window as Window & { __game?: { quality?: { 建议?: { 建议档位?: string | null; p50毫秒?: number } | null } } }).__game?.quality?.建议;
      if (画质输入().自适应) this.当前画质建议 = null;
      else if (实时建议) this.当前画质建议 = 实时建议;
      this.渲染画质建议();
    };
    this.注册同步(() => {
      同步开关(画质输入().偏好开关);
      const 自适应输入 = 自适应框.querySelector('input');
      if (自适应输入) 自适应输入.checked = 画质输入().自适应;
    });
    return 内容;
  }
  private 创建音量内容(): HTMLElement[] {
    const 内容: HTMLElement[] = [];
    for (const [key, 键名] of [['ambient', '设置.环境'], ['events', '设置.事件'], ['vehicles', '设置.车辆'], ['people', '设置.人物'], ['music', '设置.音乐']] as const) {
      const slider = document.createElement('input');
      slider.type = 'range';
      slider.min = '0';
      slider.max = '1';
      slider.step = '0.05';
      slider.value = String(this.音频[key]);
      slider.id = `settings-volume-${key}`;
      slider.dataset.audio = key;
      slider.setAttribute('aria-valuetext', `${Math.round(Number(slider.value) * 100)}%`);
      slider.addEventListener('input', () => {
        this.音频[key] = Number(slider.value);
        slider.setAttribute('aria-valuetext', `${Math.round(Number(slider.value) * 100)}%`);
        保存音频设置(this.音频);
      });
      const 行 = 标签(取文本(键名), slider);
      this.绑定文案(行, 键名);
      this.绑定文案(slider, 键名, 'aria-label');
      this.注册同步(() => {
        const 值 = String(this.音频[key]);
        if (slider.value !== 值) slider.value = 值;
        slider.setAttribute('aria-valuetext', `${Math.round(Number(值) * 100)}%`);
      });
      内容.push(this.带说明(行, `${键名}.说明`, 键名));
    }
    return 内容;
  }

  private 创建控制内容(): HTMLElement[] {
    const 说明 = document.createElement('p');
    说明.className = 'settings-note';
    this.绑定文案(说明, '设置.控制说明');
    const 键位标题 = document.createElement('h3');
    this.绑定文案(键位标题, '设置.键位');
    const 手柄标题 = document.createElement('h3');
    this.绑定文案(手柄标题, '设置.手柄');
    const 手柄状态 = document.createElement('span');
    手柄状态.className = 'settings-gamepad-state';
    手柄状态.textContent = 取文本('离线');
    this.手柄状态节点 = 手柄状态;
    const 手柄头 = document.createElement('div');
    手柄头.className = 'settings-section-head';
    手柄头.append(手柄标题, 手柄状态);
    const 触屏标题 = document.createElement('h3');
    this.绑定文案(触屏标题, '设置.触屏');
    const 释放开关 = this.开关('settings-release-blur', 取文本('设置.失焦释放'), 读取失焦释放(), checked => 保存失焦释放(checked));
    this.绑定文案(释放开关, '设置.失焦释放');
    this.注册同步(() => { 释放开关.querySelector('input')!.checked = 读取失焦释放(); });
    this.渲染手柄状态();
    return [this.带说明(说明, '设置.说明.控制'), 创建输入设置(), this.带说明(键位标题, '设置.按键提示.说明', '设置.键位'), this.创建提示表(键位提示), this.创建情境键位说明(), 手柄头, this.创建提示表(手柄提示), ...this.创建手柄内容(), 触屏标题, this.创建提示表(触屏提示), this.带说明(释放开关, '设置.失焦释放.说明', '设置.失焦释放')];
  }

  private 创建情境键位说明(): HTMLElement {
    const 说明 = document.createElement('p');
    说明.className = 'settings-note';
    const 键帽 = (动作: string): string => {
      const 键 = 当前键显示(动作);
      return 键.length > 0 ? 键.join(' / ') : '—';
    };
    const 模板 = 取文本('情境.设置.键位');
    const 文案 = 模板
      .replace('{锁定}', 键帽('情境锁定'))
      .replace('{平静}', 键帽('情境平静'))
      .replace('{敌对}', 键帽('情境敌对'))
      .replace('{额外}', 键帽('情境额外'));
    说明.textContent = 文案;
    return 说明;
  }

  private 创建手柄内容(): HTMLElement[] {
    const 标题 = document.createElement('h3');
    this.绑定文案(标题, '设置.手柄.游玩参数');
    const 内容: HTMLElement[] = [标题];
    const 参数 = 读取手柄参数();
    const 数值行 = (键: keyof 手柄参数, 文案键: string, 小数位: number): HTMLLabelElement => {
      const 范围 = 手柄参数范围[键];
      const 输入 = document.createElement('input');
      输入.id = `settings-gamepad-${键}`;
      输入.type = 'range';
      输入.min = String(范围.最小);
      输入.max = String(范围.最大);
      输入.step = String(范围.步长);
      输入.value = String(参数[键]);
      const 输出 = document.createElement('output');
      输出.className = 'settings-value';
      输出.htmlFor = 输入.id;
      输出.textContent = Number(参数[键]).toFixed(小数位);
      输入.addEventListener('input', () => {
        参数[键] = Number(输入.value);
        输出.textContent = Number(输入.value).toFixed(小数位);
        const 下一个: 手柄参数 = { ...读取手柄参数(), [键]: Number(输入.value) };
        保存手柄参数(下一个);
      });
      const 容器 = document.createElement('span');
      容器.className = 'settings-slider';
      容器.append(输入, 输出);
      const 行 = 标签('', 容器);
      this.绑定文案(行, 文案键);
      this.绑定文案(输入, 文案键, 'aria-label');
      this.注册同步(() => {
        const 新值 = String(读取手柄参数()[键]);
        if (输入.value !== 新值) 输入.value = 新值;
        输出.textContent = Number(新值).toFixed(小数位);
      });
      return this.带说明(行, '设置.手柄.游玩参数.说明', 文案键);
    };
    内容.push(数值行('摇杆死区', '设置.手柄.摇杆死区', 2));
    内容.push(数值行('扳机死区', '设置.手柄.扳机死区', 2));
    内容.push(数值行('视角灵敏度', '设置.手柄.视角灵敏度', 2));
    内容.push(数值行('瞄准灵敏度', '设置.手柄.瞄准灵敏度', 2));
    内容.push(数值行('响应指数', '设置.手柄.响应曲线', 1));

    const 震动 = 读取震动设置();
    const 震动开关 = this.开关('settings-gamepad-rumble', 取文本('设置.手柄.震动'), 震动.启用, checked => {
      保存震动设置({ ...读取震动设置(), 启用: checked });
    });
    this.绑定文案(震动开关, '设置.手柄.震动');
    this.注册同步(() => { 震动开关.querySelector('input')!.checked = 读取震动设置().启用; });
    内容.push(this.带说明(震动开关, '设置.手柄.震动.说明', '设置.手柄.震动'));
    const 震动强度输入 = document.createElement('input');
    震动强度输入.id = 'settings-gamepad-rumble-scale';
    震动强度输入.type = 'range';
    震动强度输入.min = '0';
    震动强度输入.max = '2';
    震动强度输入.step = '0.1';
    震动强度输入.value = String(震动.强度倍率);
    const 震动强度输出 = document.createElement('output');
    震动强度输出.className = 'settings-value';
    震动强度输出.htmlFor = 震动强度输入.id;
    震动强度输出.textContent = Number(震动.强度倍率).toFixed(1);
    震动强度输入.addEventListener('input', () => {
      const 下一个: 震动设置 = { ...读取震动设置(), 强度倍率: Number(震动强度输入.value) };
      震动强度输出.textContent = Number(震动强度输入.value).toFixed(1);
      保存震动设置(下一个);
    });
    const 震动强度容器 = document.createElement('span');
    震动强度容器.className = 'settings-slider';
    震动强度容器.append(震动强度输入, 震动强度输出);
    const 震动强度行 = 标签('', 震动强度容器);
    this.绑定文案(震动强度行, '设置.手柄.震动强度');
    this.绑定文案(震动强度输入, '设置.手柄.震动强度', 'aria-label');
    内容.push(震动强度行);

    const 映射标题 = document.createElement('h3');
    this.绑定文案(映射标题, '设置.手柄.映射');
    内容.push(映射标题);
    const 提示 = document.createElement('p');
    提示.className = 'settings-note';
    提示.setAttribute('role', 'status');
    内容.push(提示);
    内容.push(this.创建映射表(提示));

    const 恢复 = document.createElement('button');
    恢复.type = 'button';
    恢复.id = 'settings-gamepad-reset';
    this.绑定文案(恢复, '设置.手柄.恢复默认');
    恢复.addEventListener('click', () => {
      保存手柄映射(恢复默认映射());
      提示.textContent = 取文本('设置.手柄.已恢复');
      const 页面 = document.getElementById('设置页-控制');
      if (页面) {
        const 表 = 页面.querySelector('.settings-gamepad-map');
        表?.replaceWith(this.创建映射表(提示));
      }
    });
    内容.push(恢复);
    return 内容;
  }

  private 创建映射表(提示: HTMLElement): HTMLTableElement {
    for (const 控件 of this.手柄映射控制器) {
      this.下拉控件.delete(控件);
      控件.销毁();
    }
    this.手柄映射控制器 = [];
    const 表 = document.createElement('table');
    表.className = 'settings-table settings-gamepad-map';
    const body = document.createElement('tbody');
    const 重建 = (): void => {
      表.replaceWith(this.创建映射表(提示));
    };
    for (const 动作 of 手柄动作列表) {
      const 行 = document.createElement('tr');
      const 名称 = document.createElement('th');
      名称.scope = 'row';
      名称.textContent = 动作;
      const 单元 = document.createElement('td');
      const 控件 = 创建自绘下拉({
        编号: `settings-gamepad-bind-${动作}`,
        无障碍标签: () => 动作,
        取选项: () => Object.keys(手柄按键名).map(Number).sort((甲, 乙) => 甲 - 乙).map(键 => ({ 值: String(键), 文案: 按键名(键) })),
        取值: () => String(读取手柄映射()[动作]),
        变更: (选择) => {
          const 当前 = 读取手柄映射();
          const 结果 = 尝试绑定(当前, 动作, Number(选择.值));
          if (!结果.成功) {
            提示.textContent = 取文本('设置.手柄.映射冲突').replace('{动作}', 结果.冲突动作 ?? '');
            return false;
          }
          保存手柄映射(结果.映射);
          提示.textContent = 取文本('设置.手柄.已绑定').replace('{动作}', 动作).replace('{键}', 按键名(Number(选择.值)));
          重建();
          return true;
        }
      });
      控件.触发器.setAttribute('aria-label', 动作);
      this.下拉控件.add(控件);
      this.手柄映射控制器.push(控件);
      单元.appendChild(控件.触发器);
      行.append(名称, 单元);
      body.appendChild(行);
    }
    表.appendChild(body);
    return 表;
  }

  private 创建提示表(列表: ReadonlyArray<{ 动作键: string; 键位: ReadonlyArray<string> }>): HTMLTableElement {
    const 表 = document.createElement('table');
    表.className = 'settings-table';
    const body = document.createElement('tbody');
    for (const 项 of 列表) {
      const 行 = document.createElement('tr');
      const 动作 = document.createElement('th');
      动作.scope = 'row';
      动作.textContent = 取文本(项.动作键);
      this.绑定文案(动作, 项.动作键);
      const 键位 = document.createElement('td');
      const 键位容器 = document.createElement('span');
      键位容器.className = 'settings-keys';
      for (const 键 of 项.键位) {
        const kbd = document.createElement('kbd');
        kbd.textContent = 键;
        键位容器.appendChild(kbd);
      }
      键位.appendChild(键位容器);
      行.append(动作, 键位);
      body.appendChild(行);
    }
    表.appendChild(body);
    return 表;
  }

  private 创建游戏内容(): HTMLElement[] {
    const 语言表 = [['zh-CN', '中文'], ['en-US', 'English']] as const;
    const 语言 = 创建自绘下拉({
      编号: 'settings-language',
      无障碍标签: () => 取文本('设置.语言'),
      取选项: () => 语言表.map(([值, 名称]) => ({ 值: 值, 文案: 名称 })),
      取值: () => 当前语言(),
      变更: (选择) => { void 设置语言(选择.值); }
    });
    this.下拉控件.add(语言);
    语言.触发器.addEventListener('pointerenter', () => { void 确保语言载入('en-US'); });
    语言.触发器.addEventListener('focus', () => { void 确保语言载入('en-US'); });
    const 语言行 = 标签(取文本('设置.语言'), 语言.触发器);
    this.绑定文案(语言行, '设置.语言');
    const 时间表 = [['golden', '时间.黄金时刻'], ['midday', '时间.正午'], ['twilight', '时间.蓝调'], ['midnight', '时间.夜晚']] as const;
    const 时间 = 创建自绘下拉({
      编号: 'settings-time',
      无障碍标签: () => 取文本('设置.时间'),
      取选项: () => 时间表.map(([值, 键名]) => ({ 值: 值, 文案: 取文本(键名) })),
      取值: () => 读取文本值('leonida.time', 'golden'),
      变更: (选择) => {
        保存文本值('leonida.time', 选择.值);
        window.dispatchEvent(new CustomEvent('leonida:time-set', { detail: 选择.值 }));
      }
    });
    this.下拉控件.add(时间);
    const 时间行 = 标签(取文本('设置.时间'), 时间.触发器);
    this.绑定文案(时间行, '设置.时间');
    const 音效开关 = this.开关('settings-sound', 取文本('设置.音效'), 读取文本值('leonida.sound', '1') !== '0', checked => {
      保存开关('leonida.sound', checked);
      window.dispatchEvent(new CustomEvent('leonida:sound-set', { detail: checked }));
    });
    this.绑定文案(音效开关, '设置.音效');
    this.注册同步(() => { 音效开关.querySelector('input')!.checked = 读取文本值('leonida.sound', '1') !== '0'; });
    this.重新引导按钮 = 按钮('guide-restart', 取文本('设置.重新引导'));
    this.重新引导按钮.disabled = !读取开关('leonida.tutorial.enabled', true);
    this.绑定文案(this.重新引导按钮, '设置.重新引导');
    this.重新引导按钮.addEventListener('click', () => { this.关闭设置(); this.显示引导(); });
    return [this.带说明(语言行, '设置.语言.说明', '设置.语言'), this.带说明(时间行, '设置.时间.说明', '设置.时间'), this.带说明(音效开关, '设置.音效.说明', '设置.音效'), this.重新引导按钮];
  }

  private 创建账号内容(): HTMLElement[] {
    const 行 = document.createElement('div');
    行.className = 'settings-account';
    const 标签元素 = document.createElement('span');
    this.绑定文案(标签元素, '设置.当前账号');
    const 名称 = document.createElement('strong');
    名称.textContent = 解析账号名称(读取登录凭据()?.token || '') || '—';
    行.append(标签元素, 名称);
    const 改密码 = 按钮('settings-change-password', 取文本('设置.改密码'));
    this.绑定文案(改密码, '设置.改密码');
    改密码.addEventListener('click', () => {
      this.关闭设置();
      window.dispatchEvent(new CustomEvent('leonida:auth-open', { detail: '找回' }));
    });
    const 退出 = 按钮('settings-logout', 取文本('设置.退出登录'));
    this.绑定文案(退出, '设置.退出登录');
    退出.addEventListener('click', () => {
      this.关闭设置();
      const 原有退出 = document.getElementById('pause-logout');
      if (!原有退出) return;
      this.放行退出 = true;
      原有退出.click();
      this.放行退出 = false;
    });
    this.带说明(行, '设置.说明.账号', '设置.当前账号');
    this.带说明(改密码, '设置.说明.账号', '设置.改密码');
    this.带说明(退出, '设置.说明.账号', '设置.退出登录');
    return [行, 改密码, 退出];
  }

  private 创建反馈内容(): HTMLElement {
    this.反馈控制器?.销毁();
    this.反馈控制器 = null;
    const 控制器 = 挂载意见反馈({
      取文本: 键 => 取文本(键),
      订阅语言: 回调 => 订阅语言变更(回调),
      发送: () => (window as unknown as { __leonidaWorld?: { 发送(type: string, payload: Record<string, unknown>): void; socket?: WebSocket } }).__leonidaWorld ?? null,
      相册: () => 解析相册(读取文本值(相册存储键, '')),
      更新未读: 数 => {
        if (this.反馈未读 === 数) return;
        this.反馈未读 = 数;
        this.渲染反馈未读();
      }
    });
    this.反馈控制器 = 控制器;
    return 控制器.元素();
  }

  private 创建关于内容(): HTMLElement[] {
    const 行 = document.createElement('div');
    行.className = 'settings-account';
    const 标签元素 = document.createElement('span');
    this.绑定文案(标签元素, '设置.关于版本');
    const 值 = document.createElement('strong');
    值.textContent = 版本号;
    行.append(标签元素, 值);
    return [this.带说明(行, '设置.说明.关于', '设置.关于版本')];
  }

  private 创建首页动效行(): HTMLElement {
    const 控件 = 创建自绘下拉({
      编号: 'settings-hero-effect',
      无障碍标签: () => 取文本('设置.首页动效'),
      取选项: () => 英雄动效表.map(项 => ({ 值: 项.值, 文案: 取文本(项.键) })),
      取值: () => 读取英雄动效(),
      变更: (选择) => { 保存英雄动效(选择.值); }
    });
    this.下拉控件.add(控件);
    const 行 = 标签(取文本('设置.首页动效'), 控件.触发器);
    this.绑定文案(行, '设置.首页动效');
    return 行;
  }

  private 渲染手柄状态(): void {
    if (!this.手柄状态节点) return;
    this.手柄状态节点.textContent = 取文本(this.手柄状态.已连接 ? '在线' : '离线');
    this.手柄状态节点.dataset.connected = String(this.手柄状态.已连接);
    if (this.手柄状态.名称) this.手柄状态节点.title = this.手柄状态.名称;
    else this.手柄状态节点.removeAttribute('title');
  }

  private 创建驾驶辅助内容(): HTMLElement[] {
    const 当前 = 读取驾驶辅助();
    const 标题 = document.createElement('h3');
    标题.className = 'settings-section-title';
    this.绑定文案(标题, '设置.驾驶辅助.标题');
    const 内容: HTMLElement[] = [标题];
    for (const 项 of 辅助项清单) {
      const 名称键 = `设置.驾驶辅助.${项}`;
      const 开关键 = 辅助设置键[项].开关;
      const 强度键 = 辅助设置键[项].强度;
      const 开关 = this.开关(`settings-assist-${项}`, 取文本(名称键), 当前[项].开关, checked => {
        保存驾驶辅助(项, { 开关: checked, 强度: 读取驾驶辅助()[项].强度 });
      });
      开关.classList.add('settings-row');
      开关.dataset.设置键 = 开关键;
      this.绑定文案(开关, 名称键);
      this.注册同步(() => { 开关.querySelector('input')!.checked = 读取驾驶辅助()[项].开关; });
      内容.push(this.带说明(开关, '设置.驾驶辅助.标题.说明', 名称键));

      const 滑杆 = document.createElement('input');
      滑杆.id = `settings-assist-${项}-强度`;
      滑杆.type = 'range';
      滑杆.min = String(驾驶辅助强度范围.最小);
      滑杆.max = String(驾驶辅助强度范围.最大);
      滑杆.step = String(驾驶辅助强度步长);
      滑杆.value = String(当前[项].强度);
      const 输出 = document.createElement('output');
      输出.className = 'settings-value';
      输出.htmlFor = 滑杆.id;
      输出.textContent = `${Math.round(当前[项].强度 * 100)}%`;
      滑杆.addEventListener('input', () => {
         const 值 = 保存驾驶辅助(项, { 开关: 读取驾驶辅助()[项].开关, 强度: Number(滑杆.value) });
        输出.textContent = `${Math.round(值[项].强度 * 100)}%`;
      });
      const 容器 = document.createElement('span');
      容器.className = 'settings-slider';
      容器.append(滑杆, 输出);
      const 强度行 = 标签(取文本('设置.驾驶辅助.强度'), 容器);
      强度行.classList.add('settings-row');
      强度行.dataset.设置键 = 强度键;
      this.绑定文案(强度行, '设置.驾驶辅助.强度');
      this.绑定文案(滑杆, '设置.驾驶辅助.强度', 'aria-label');
      this.注册同步(() => {
        const 值 = String(读取驾驶辅助()[项].强度);
        if (滑杆.value !== 值) 滑杆.value = 值;
        输出.textContent = `${Math.round(Number(值) * 100)}%`;
      });
      内容.push(this.带说明(强度行, '设置.驾驶辅助.标题.说明', '设置.驾驶辅助.强度'));
    }
    return 内容;
  }

  private 开关(id: string, text: string, checked: boolean, onChange: (checked: boolean) => void): HTMLLabelElement {
    const input = document.createElement('input');
    input.id = id;
    input.type = 'checkbox';
    input.checked = checked;
    input.addEventListener('change', () => onChange(input.checked));
    return 标签(text, input);
  }

  private 应用音频(): void { 保存音频设置(this.音频); }

  private 元素可见(元素: HTMLElement | null): boolean {
    return 元素 !== null && !元素.hidden && !元素.classList.contains('hidden');
  }

  private 可见面板表(): Record<string, boolean> {
    const 表: Record<string, boolean> = {};
    for (const 编号 of 监控面板) 表[编号] = this.元素可见(document.getElementById(编号));
    return 表;
  }

  private 有面板打开(): boolean {
    return Object.values(this.可见面板表()).some(Boolean);
  }

  private 关闭最上层面板(): boolean {
    if (收起全部下拉() > 0) return true;
    const 编号 = 计算应关闭面板(this.可见面板表());
    if (!编号) return false;
    if (编号 === 'settings-panel') this.关闭设置();
    else if (编号 === 'tutorial-panel') this.关闭引导();
    else if (编号 === 'phone-system') document.getElementById('phone-close')?.click();
    else if (编号 === 'fullmap-modal') document.getElementById('close-fullmap-btn')?.click();
    else if (编号 === 'weapon-wheel') {
      document.getElementById('weapon-wheel')?.classList.add('hidden');
      window.dispatchEvent(new Event('leonida:weapon-wheel-closed'));
    }
    else if (编号 === 'social-panel') {
      document.getElementById('social-panel')?.classList.add('hidden');
      window.dispatchEvent(new Event('leonida:map-close'));
    } else if (编号 === 'pause-panel') {
      window.dispatchEvent(new CustomEvent('leonida:pause-request', { detail: false }));
      document.getElementById('pause-panel')?.classList.add('hidden');
    } else if (编号 === 'death-screen') {
      return true;
    }
    return true;
  }

  private 启动面板观察(): void {
    if (typeof MutationObserver !== 'function') return;
    this.面板观察器 = new MutationObserver(() => this.安排同步());
    this.面板观察器.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] });
    this.同步输入冻结();
  }

  private 安排同步(): void {
    if (this.同步已安排) return;
    this.同步已安排 = true;
    queueMicrotask(() => {
      this.同步已安排 = false;
      this.同步输入冻结();
    });
  }

  private 同步输入冻结(): void {
    const 打开 = this.有面板打开();
    if (打开 === this.输入冻结) return;
    this.输入冻结 = 打开;
    window.dispatchEvent(new CustomEvent('leonida:input-freeze', { detail: 打开 }));
    if (打开) this.重置控制器输入();
  }

  private 重置控制器输入(): void {
    const 管理器 = (window as unknown as { __game?: { controllerManager?: { resetInput?: () => void } } }).__game?.controllerManager;
    管理器?.resetInput?.();
  }

  private 显示引导(): void {
    if (!读取开关('leonida.tutorial.enabled', true)) return;
    if (!this.引导面板) {
      const root = document.createElement('section');
      root.id = 'tutorial-panel';
      root.className = 'tutorial-panel hidden';
      this.绑定文案(root, '引导.探索标题', 'aria-label');
      const close = 按钮('tutorial-close', '×');
      this.绑定文案(close, '引导.关闭', 'aria-label');
      close.addEventListener('click', () => this.关闭引导());
      const title = document.createElement('h2');
      title.id = 'tutorial-title';
      const body = document.createElement('p');
      body.id = 'tutorial-body';
      const next = 按钮('tutorial-next', 取文本('引导.下一步'));
      next.addEventListener('click', () => this.下一步());
      const skip = 按钮('tutorial-skip', 取文本('引导.跳过'));
      skip.addEventListener('click', () => this.关闭引导());
      this.绑定文案(skip, '引导.跳过');
      root.append(close, title, body, next, skip);
      document.body.appendChild(root);
      this.引导面板 = root;
    }
    this.步骤 = 0;
    this.引导面板.classList.remove('hidden');
    this.渲染步骤();
    window.dispatchEvent(new Event('leonida:map-open'));
  }

  private 渲染步骤(): void {
    const step = 引导步骤列表[this.步骤];
    if (!step) return;
    document.getElementById('tutorial-title')!.textContent = 取文本(step.titleKey);
    document.getElementById('tutorial-body')!.textContent = step.正文 ? step.正文() : 取文本(step.bodyKey);
    document.getElementById('tutorial-next')!.textContent = 取文本(step.actionKey);
  }

  private 下一步(): void {
    if (this.步骤 < 引导步骤列表.length - 1) { this.步骤++; this.渲染步骤(); return; }
    this.关闭引导();
  }

  private 关闭引导(): void {
    const 原本可见 = !!this.引导面板 && !this.引导面板.classList.contains('hidden');
    保存开关('leonida.tutorial.seen', true);
    this.引导面板?.classList.add('hidden');
    window.dispatchEvent(new Event('leonida:map-close'));
    if (原本可见 && 读取开关('leonida.tutorial.enabled', true)) 记录撤销('tutorial-panel');
  }
}
