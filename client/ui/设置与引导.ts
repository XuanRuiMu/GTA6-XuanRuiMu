import {
  读取音频设置, 保存音频设置, 引导步骤列表,
  读取文字缩放, 应用文字缩放, 保存文字缩放,
  应用导航体验, 应用亮度,
  恢复页面默认,
  type 音频设置
} from './设置数据.js';
import { 写本地, 记录静默异常 } from '../../shared/domain/静默异常.js';
import { 创建点击节流 } from './框架/节流.js';
export { 创建点击节流 } from './框架/节流.js';
import { 显示引导状态, 隐藏引导状态, 设置引导步骤, 注册引导动作 } from './界面/引导/引导状态.js';
export { 文字缩放档位, 文字缩放索引, 规范化文字缩放, 读取文字缩放, 应用文字缩放 } from './设置数据.js';
import { 应用画质档位, 应用画质细项, 画质输入, 默认画质档位 } from './画质设置.js';
import { 解析画质档位 } from '../../shared/domain/画质档.js';
import { 取文本, 订阅语言变更 } from '../locales/index.js';
import { 出血设置存储键, 断肢设置存储键 as 断肢存储键, 血腥度存储键, 血腥度上限, 夹血腥度 } from '../../shared/domain/血腥参数.js';
import { 是否正在捕获改键 } from './输入设置界面.js';
export { 创建输入设置 } from './输入设置界面.js';
import { 绑定存储键, 归一化绑定, 序列化绑定, 设置当前绑定 } from '../input/绑定.js';
import { 默认键鼠绑定 } from '../../shared/domain/输入方案.js';
import { 绑定输入安全清理, 保存失焦释放 } from '../world/js/输入设置.js';
import { 读取雷达视角, 保存雷达视角, 派发显示设置, type 雷达视角 } from './游戏HUD.js';
import { 保存手柄参数, 默认手柄参数 } from './手柄参数.js';
import { 挂载意见反馈, 解析相册, 相册存储键, type 意见反馈控制器 } from './意见反馈.js';
import { 保存震动设置, 默认震动设置 } from './手柄震动.js';
import { 外观模式列表, 读取外观模式, 保存外观模式, 订阅外观变更, type 外观模式 } from './主题.js';
import { 返回上一层, 回到主页, 撤销上一步, 可撤销, 订阅撤销状态, 记录撤销 } from './设置入口.js';
import { 挂载退出确认 } from './退出游戏.js';
import { 创建自绘下拉, 收起全部下拉, 下拉接管事件, 有展开下拉, type 下拉选项, type 自绘下拉控制器 } from './自绘下拉.js';
import { 动效曲线令牌, 动效时长令牌, 应用动效令牌, 播放动效 } from './动效偏好.js';
import { 辅助项清单, 辅助设置键, 辅助默认, 辅助强度范围, 规范化辅助设置, 规范化辅助档, type 辅助项, type 辅助档, type 辅助设置 } from '../../shared/domain/驾驶辅助.js';
import {
  设置标签定义, 版本号, 通知设置状态, 设置当前标签, 标记首次打开已挂载,
  设置撤销可用, 设置反馈未读, 设置说明, 设置恢复提示, 设置窗口模式状态,
  设置手柄状态, 设置画质建议, 设置文字缩放值, 设置对比度值, 设置读屏值,
  设置引导开启, 注册设置动作, 清空设置动作,
  type 设置标签编号, type 设置动作表
} from './界面/设置/设置状态.js';

export { 设置标签定义, 版本号 };
export type { 设置标签编号 };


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

export function 读取开关(key: string, fallback = true): boolean {
  try { const value = localStorage.getItem(key); return value === null ? fallback : value === '1'; } catch { return fallback; }
}
export function 保存开关(key: string, value: boolean): void { 写本地(key, value ? '1' : '0'); }
export function 读取文本值(key: string, fallback: string): string { try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; } }
export function 保存文本值(key: string, value: string): void { 写本地(key, value); }
function 订阅画质变更(回调: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const 监听 = (): void => 回调();
  window.addEventListener('leonida:quality', 监听);
  return () => window.removeEventListener('leonida:quality', 监听);
}
function 标签(text: string, control: HTMLElement): HTMLLabelElement {
  const label = document.createElement('label');
  label.append(document.createTextNode(text), control);
  return label;
}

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
  private readonly 音频: 音频设置 = 读取音频设置();
  private 当前标签: 设置标签编号 = '显示';
  private readonly 标签按钮 = new Map<设置标签编号, HTMLButtonElement>();
  private readonly 标签页面 = new Map<设置标签编号, HTMLElement>();
  private 反馈控制器: 意见反馈控制器 | null = null;
  private 反馈容器: HTMLElement | null = null;
  private 反馈未读 = 0;
  private 文字缩放 = 读取文字缩放();
  private 对比度 = 读取开关(对比度存储键, false);
  private 读屏 = 读取开关(读屏存储键, true);
  private 取消撤销订阅: (() => void) | null = null;
  private 窗口设置模式: ((模式: string) => Promise<unknown>) | null = null;
  private 窗口取模式: (() => Promise<unknown>) | null = null;
  private 窗口模式表: (() => Promise<unknown>) | null = null;
  private 手柄状态 = { 已连接: false, 名称: '' };
  private 面板观察器: MutationObserver | null = null;
  private 输入冻结 = false;
  private 同步已安排 = false;
  private 取消语言订阅: (() => void) | null = null;
  private 取消外观订阅: (() => void) | null = null;
  private readonly 下拉控件 = new Set<自绘下拉控制器>();
  private 画质同步: (() => void) | null = null;
  private 当前画质建议: { 建议档位?: string | null; p50毫秒?: number } | null = null;
  private readonly 页面恢复 = new Map<设置标签编号, () => void>();
  private 取消画质订阅: (() => void) | null = null;
  private 窗口模式们: string[] = [];
  private 窗口当前模式 = '';
  private 面板动画: Animation | null = null;
  private 退场序号 = 0;
  private readonly 关闭状态 = 建关闭状态();
  private 放行退出 = false;
  private 取消退出绑定: (() => void) | null = null;
  private 正在收下拉 = false;
  private readonly 破坏操作节流 = 创建点击节流(300);
  private readonly 开关监听 = (event: Event) => {
    const key = (event as CustomEvent<string>).detail;
    if (key === 'settings') this.切换设置();
    if (key === 'open-settings') this.切换设置(true);
    if (key === 'guide') this.显示引导();
  };
  private readonly 画质建议监听 = (事件: Event) => {
    this.当前画质建议 = (事件 as CustomEvent).detail ?? null;
    this.渲染画质建议();
  };
  private readonly 按键 = (event: KeyboardEvent) => {
    const 可见 = this.可见面板表();
    if (!Object.values(可见).some(Boolean)) return;
    if (this.正在收下拉) return;
    if (是否正在捕获改键()) return;
    const 目标 = event.target instanceof Element ? event.target : null;
    const 组合框焦点 = 目标 !== null && 目标.closest('[role="combobox"]') !== null;
    if (归下拉接管(event.code, 组合框焦点 || 下拉接管事件(event.target), 有展开下拉())) return;
    const 列表焦点 = 目标 !== null && 目标.closest('[role="listbox"]') !== null;
    if (列表焦点 && event.code !== 'Tab') return;
    const 滑杆焦点 = 目标 !== null && 目标.closest('[role="slider"]') !== null;
    if (滑杆焦点 && (event.code === 'ArrowLeft' || event.code === 'ArrowRight' || event.code === 'ArrowUp' || event.code === 'ArrowDown' || event.code === 'Home' || event.code === 'End' || event.code === 'PageUp' || event.code === 'PageDown')) return;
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
  private readonly 引导入口 = () => this.显示引导();

  启动(): void {
    this.当前标签 = this.读取上次标签();
    设置当前标签(this.当前标签);
    document.getElementById('pause-guide')?.addEventListener('click', this.引导入口);
    window.addEventListener('leonida:settings', this.开关监听);
    window.addEventListener('leonida:authenticated', this.认证);
    window.addEventListener('keydown', this.按键, true);
    window.addEventListener('leonida:gamepad-state', this.手柄状态监听);
    window.addEventListener('leonida:back-request', this.返回请求);
    window.addEventListener('leonida:画质建议', this.画质建议监听);
    this.取消输入清理 = 绑定输入安全清理(() => this.重置控制器输入());
    document.addEventListener('click', this.点击守卫, true);
    this.取消语言订阅 = 订阅语言变更(() => {
      this.应用全部文案();
      this.渲染画质建议();
    });
    this.取消外观订阅 = 订阅外观变更(() => this.同步外观控件());
    this.取消撤销订阅 = 订阅撤销状态(可用 => { 设置撤销可用(可用); });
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
    this.画质同步 = () => {
      const 实时建议 = (window as Window & { __game?: { quality?: { 建议?: { 建议档位?: string | null; p50毫秒?: number } | null } } }).__game?.quality?.建议;
      if (画质输入().自适应) this.当前画质建议 = null;
      else if (实时建议) this.当前画质建议 = 实时建议;
      this.渲染画质建议();
    };
    注册引导动作({ 下一步: () => this.下一步(), 关闭: () => this.关闭引导() });
    const 动作: 设置动作表 = {
      关闭设置: () => this.关闭设置(),
      显示引导: () => this.显示引导(),
      关闭引导: () => this.关闭引导(),
      采纳画质建议: () => this.采纳画质建议(),
      设置窗口模式: (模式: string) => {
        this.窗口当前模式 = 模式;
        设置窗口模式状态({ 可用: this.窗口模式们, 当前: 模式, 就绪: true });
        void this.窗口设置模式?.(模式);
      },
      设置文字缩放: (缩放: unknown) => this.设置文字缩放(缩放),
      设置对比度: (开启: boolean) => this.设置对比度(开启),
      设置读屏: (开启: boolean) => this.设置读屏(开启),
      退出登录: () => this.退出登录(),
      销毁反馈: () => this.销毁反馈(),
      挂载反馈: (容器: HTMLElement) => this.挂载反馈(容器)
    };
    注册设置动作(动作);
    void this.同步窗口模式();
    if (this.反馈容器) this.创建反馈内容(this.反馈容器);
    this.认证();
  }

  停止(): void {
    注册引导动作(null);
    清空设置动作();
    window.removeEventListener('leonida:settings', this.开关监听);
    window.removeEventListener('leonida:authenticated', this.认证);
    window.removeEventListener('keydown', this.按键, true);
    window.removeEventListener('leonida:gamepad-state', this.手柄状态监听);
    window.removeEventListener('leonida:back-request', this.返回请求);
    window.removeEventListener('leonida:画质建议', this.画质建议监听);
    document.getElementById('pause-guide')?.removeEventListener('click', this.引导入口);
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
    this.页面恢复.clear();
    this.取消退出绑定?.();
    this.取消退出绑定 = null;
    this.销毁反馈();
    this.面板?.removeEventListener('focusin', this.说明追踪);
    this.面板?.removeEventListener('pointerover', this.说明追踪);
    this.面板?.removeEventListener('click', this.说明追踪);
    this.面板 = null;
    this.引导面板 = null;
    this.标签按钮.clear();
    this.标签页面.clear();
    this.面板观察器?.disconnect();
    this.面板观察器 = null;
  }

  private 读取上次标签(): 设置标签编号 {
    const 保存 = 读取文本值(标签存储键, '显示');
    return 设置标签定义.some(定义 => 定义.编号 === 保存) ? 保存 as 设置标签编号 : '显示';
  }

  private 应用全部文案(): void {
    this.刷新全部下拉();
    if (this.引导面板) this.渲染步骤();
    this.渲染手柄状态();
    this.渲染反馈未读();
    通知设置状态();
  }

  private 渲染反馈未读(): void {
    设置反馈未读(this.反馈未读);
  }

  private 应用视觉设置(): void {
    this.文字缩放 = 读取文字缩放();
    应用文字缩放(this.文字缩放);
    设置文字缩放值(this.文字缩放);
    this.对比度 = 读取开关(对比度存储键, false);
    应用对比度(this.对比度);
    设置对比度值(this.对比度);
    this.读屏 = 读取开关(读屏存储键, true);
    应用读屏标签(this.读屏);
    设置读屏值(this.读屏);
    document.body.classList.toggle('show-coordinates', 读取开关('leonida.coordinates', false));
    设置引导开启(读取开关('leonida.tutorial.enabled', true));
    this.同步全部控件();
    this.渲染手柄状态();
  }

  private 设置文字缩放(缩放: unknown): void {
    this.文字缩放 = 保存文字缩放(缩放);
    设置文字缩放值(this.文字缩放);
  }

  private 设置对比度(开启: boolean): void {
    this.对比度 = 开启;
    保存开关(对比度存储键, 开启);
    应用对比度(开启);
    设置对比度值(开启);
  }

  private 设置读屏(开启: boolean): void {
    this.读屏 = 开启;
    保存开关(读屏存储键, 开启);
    应用读屏标签(开启);
    设置读屏值(开启);
  }

  private 关闭设置(): void {
    收起全部下拉();
    this.收起展开列表();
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
    标记首次打开已挂载();
    面板.classList.remove('hidden');
    this.关闭状态.已记撤销 = false;
    this.播放进场();
    this.应用视觉设置();
    this.刷新全部下拉();
    this.画质同步?.();
    void this.同步窗口模式();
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
    const 页面 = this.取页面(编号);
    if (!页面) return;
    void 页面.offsetWidth;
    const 动画 = 播放页签进场(页面);
    if (!动画) return;
    void 动画.finished.then(() => { 动画.cancel(); }, () => { 动画.cancel(); });
  }

  private 构建设置(): void {
    const root = document.getElementById('settings-panel');
    if (!root) {
      记录静默异常('设置', '缺少设置面板同步壳', new Error('settings-panel missing'), { 频控: 1 });
      return;
    }
    this.面板 = root;
    const 返回 = document.getElementById('settings-back') as HTMLButtonElement | null;
    if (返回) 返回.onclick = () => 返回上一层();
    const 主页 = document.getElementById('settings-home') as HTMLButtonElement | null;
    if (主页) 主页.onclick = () => 回到主页();
    const 撤销 = document.getElementById('settings-undo') as HTMLButtonElement | null;
    if (撤销) {
      撤销.disabled = !可撤销();
      撤销.onclick = () => 撤销上一步();
    }
    设置撤销可用(可撤销());
    const 关闭 = document.getElementById('settings-close') as HTMLButtonElement | null;
    if (关闭) 关闭.onclick = () => this.关闭设置();
    this.标签按钮.clear();
    for (const 定义 of 设置标签定义) {
      const tab = document.getElementById(`设置标签-${定义.编号}`) as HTMLButtonElement | null;
      if (!tab) continue;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', `设置页-${定义.编号}`);
      tab.setAttribute('data-设置标签', 定义.编号);
      tab.onclick = () => this.选择标签(定义.编号, false);
      this.标签按钮.set(定义.编号, tab);
    }
    const 恢复 = document.getElementById('settings-restore') as HTMLButtonElement | null;
    if (恢复) 恢复.onclick = () => this.恢复当前页();
    const quit = document.getElementById('settings-quit') as HTMLButtonElement | null;
    if (quit) {
      quit.id = 'settings-quit';
      this.取消退出绑定 = 挂载退出确认(quit);
    }
    root.addEventListener('focusin', this.说明追踪);
    root.addEventListener('pointerover', this.说明追踪);
    root.addEventListener('click', this.说明追踪);
    this.注册恢复('画面', () => {
      应用画质档位(默认画质档位());
      应用画质细项({ 自适应: true, 缩放比例: 1 });
    });
    this.注册恢复('控制', () => this.恢复控制默认());
    this.注册恢复('游戏', () => this.恢复驾驶辅助默认());
    this.选择标签(this.当前标签, false);
    this.渲染手柄状态();
    this.渲染反馈未读();
  }

  private 渲染说明(标题键: string | null, 说明键: string | null): void {
    设置说明(标题键, 说明键);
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

  private 同步全部控件(): void {
    通知设置状态();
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
    设置恢复提示('设置.恢复默认.完成');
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

  private 取页面(编号: 设置标签编号): HTMLElement | null {
    const 缓存 = this.标签页面.get(编号);
    if (缓存 && 缓存.isConnected) return 缓存;
    const 页面 = document.getElementById(`设置页-${编号}`);
    if (页面) this.标签页面.set(编号, 页面);
    return 页面;
  }

  private 选择标签(编号: 设置标签编号, 聚焦: boolean): void {
    const 换页 = this.当前标签 !== 编号;
    this.当前标签 = 编号;
    保存文本值(标签存储键, 编号);
    设置当前标签(编号);
    for (const 定义 of 设置标签定义) {
      const tab = this.标签按钮.get(定义.编号);
      const page = this.取页面(定义.编号);
      const active = 定义.编号 === 编号;
      if (tab) { tab.setAttribute('aria-selected', String(active)); tab.tabIndex = active ? 0 : -1; }
      if (page) page.hidden = !active;
    }
    if (换页) this.播放页签进场(编号);
    this.渲染说明(null, null);
    设置恢复提示('');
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

  private async 同步窗口模式(): Promise<void> {
    const 窗口 = (globalThis as {
      __GTA6窗口?: {
        设置模式?: (模式: string) => Promise<unknown>;
        取模式?: () => Promise<unknown>;
        模式表?: () => Promise<unknown>;
      };
    }).__GTA6窗口;
    if (!窗口 || typeof 窗口.设置模式 !== 'function' || typeof 窗口.取模式 !== 'function' || typeof 窗口.模式表 !== 'function') {
      设置窗口模式状态({ 可用: [], 当前: '', 就绪: false });
      return;
    }
    this.窗口设置模式 = 窗口.设置模式;
    this.窗口取模式 = 窗口.取模式;
    this.窗口模式表 = 窗口.模式表;
    const [模式们, 当前] = await Promise.all([this.窗口模式表 ? this.窗口模式表() : Promise.resolve([]), this.窗口取模式()]);
    if (!Array.isArray(模式们)) {
      设置窗口模式状态({ 可用: [], 当前: typeof 当前 === 'string' ? 当前 : '', 就绪: true });
      return;
    }
    const 可用: string[] = [];
    for (const 模式 of 模式们) {
      if (typeof 模式 !== 'string' || !(模式 in 窗口模式键表)) continue;
      可用.push(模式);
    }
    this.窗口模式们 = 可用;
    this.窗口当前模式 = typeof 当前 === 'string' ? 当前 : '';
    设置窗口模式状态({ 可用, 当前: this.窗口当前模式, 就绪: true });
  }

  private 同步外观控件(): void {
    this.刷新全部下拉();
    通知设置状态();
  }

  private 刷新全部下拉(): void {
    for (const 控件 of this.下拉控件) 控件.刷新();
  }

  private 渲染画质建议(): void {
    设置画质建议(this.当前画质建议);
  }

  private 采纳画质建议(): boolean {
    const 建议档位 = 解析画质档位(this.当前画质建议?.建议档位);
    if (!建议档位) return false;
    应用画质档位(建议档位);
    this.当前画质建议 = null;
    this.渲染画质建议();
    this.同步画质控件();
    return true;
  }

  创建雷达视角行(): HTMLElement {
    const 控件 = 创建雷达视角下拉();
    this.下拉控件.add(控件);
    const 行 = 标签(取文本('设置.雷达视角'), 控件.触发器);
    return this.带说明(行, '设置.雷达说明', '设置.雷达视角');
  }

  兼容旧雷达行(): HTMLElement {
    return this.创建雷达视角行();
  }

  private 创建反馈内容(容器: HTMLElement): void {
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
    容器.replaceChildren(控制器.元素());
  }

  private 挂载反馈(容器: HTMLElement): void {
    this.反馈容器 = 容器;
    this.创建反馈内容(容器);
  }

  private 销毁反馈(): void {
    this.反馈控制器?.销毁();
    this.反馈控制器 = null;
  }

  private 渲染手柄状态(): void {
    设置手柄状态({ 已连接: this.手柄状态.已连接, 名称: this.手柄状态.名称 });
  }

  private 退出登录(): void {
    this.关闭设置();
    const 原有退出 = document.getElementById('pause-logout');
    if (!原有退出) return;
    this.放行退出 = true;
    原有退出.click();
    this.放行退出 = false;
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

  private 有展开列表(): boolean {
    return typeof document !== 'undefined' && document.querySelector('.控件-下拉浮层[data-state="open"]') !== null;
  }

  private 收起展开列表(): void {
    if (this.正在收下拉) return;
    const 浮层 = document.querySelector<HTMLElement>('.控件-下拉浮层[data-state="open"]');
    if (!浮层) return;
    this.正在收下拉 = true;
    const 目标 = 浮层.querySelector<HTMLElement>('[role="option"]') ?? 浮层;
    目标.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
    this.正在收下拉 = false;
  }

  private 关闭最上层面板(): boolean {
    if (收起全部下拉() > 0) return true;
    if (this.有展开列表()) {
      this.收起展开列表();
      return true;
    }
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
    const 面板 = document.getElementById('tutorial-panel');
    if (!面板) {
      记录静默异常('设置', '缺少引导面板同步壳', new Error('tutorial-panel missing'), { 频控: 1 });
      return;
    }
    this.引导面板 = 面板;
    this.步骤 = 0;
    面板.classList.remove('hidden');
    显示引导状态();
    设置引导步骤(0);
    this.渲染步骤();
    window.dispatchEvent(new Event('leonida:map-open'));
  }

  private 渲染步骤(): void {
    const step = 引导步骤列表[this.步骤];
    if (!step) return;
    设置引导步骤(this.步骤);
  }

  private 下一步(): void {
    if (this.步骤 < 引导步骤列表.length - 1) { this.步骤++; this.渲染步骤(); return; }
    this.关闭引导();
  }

  private 关闭引导(): void {
    const 原本可见 = !!this.引导面板 && !this.引导面板.classList.contains('hidden');
    保存开关('leonida.tutorial.seen', true);
    this.引导面板?.classList.add('hidden');
    隐藏引导状态();
    window.dispatchEvent(new Event('leonida:map-close'));
    if (原本可见 && 读取开关('leonida.tutorial.enabled', true)) 记录撤销('tutorial-panel');
  }
}
