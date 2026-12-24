import { 取文本, 当前语言 } from '../locales/index.js';
import { 记录静默异常 } from '../../shared/domain/静默异常.js';
import * as 意图 from '../input/意图.js';
import { 设置文本 } from '../gameplay/手机前端.js';
import type { 手机手柄动作 } from '../gameplay/手机应用.js';
import { 建壳图标 } from './图标.js';
import { 绘制壁纸, 壁纸亮底 } from './壁纸.js';
import { 玻璃引擎, 支持减少动效, type 玻璃预设名 } from './玻璃.js';
import {
  壁纸列表, 默认手机壳设置, 规整手机壳设置, 计算亮度值, 计算音量值, 亮度遮罩透明度,
  判定玻璃模式, 判定手势, 判定灵动岛, 锁屏时间文本, 锁屏日期文本, 主题解析, 解析画质档位,
  手机壳存储键, type 手机壳设置, type 手机色调, type 壳浮层, type 手势动作, type 画质档位, type 壁纸编号
} from './壳逻辑.js';

export type 手机壳应用 = { 编号: string; 标题: string; 品牌: string; 色相: number; 搜索: string };
export type 手机壳通知 = { 编号: string; 应用: string; 标题: string; 正文: string; 已读: boolean };
export type 手机壳来电 = { 名称: string; 状态: '来电' | '接听' | '挂断' };
export type 手机壳电台 = { 台标: string; 曲目: string };
export type 手机壳天气 = { 在线: boolean; 地点: string; 天气: string; 温度: string; 次日: string };

export type 手机壳快照 = {
  应用: string;
  标题: string;
  来电: 手机壳来电 | null;
  电台: 手机壳电台 | null;
  通知: readonly 手机壳通知[];
  通知数: number;
  游戏分钟: number;
  在线: boolean;
  天气: 手机壳天气;
  最近应用: readonly string[];
  音量: number;
};

export type 手机壳宿主 = {
  打开应用: (编号: string) => void;
  回主屏: () => void;
  返回: () => void;
  关闭: () => void;
  取快照: () => 手机壳快照;
  取应用清单: () => readonly 手机壳应用[];
  移除最近应用: (编号: string) => void;
  标记通知已读: (编号: string) => void;
  全部通知已读: () => void;
  设置音量: (值: number) => void;
  停止电台: () => void;
};

type 壳状态 = 'closed' | 'lock' | 'home' | 'app';
type 浮层状态 = 'none' | 'cc' | 'nc' | 'switcher' | 'spotlight' | 'settings';

const 浮层映射: Record<浮层状态, 壳浮层> = {
  none: '无',
  cc: '控制中心',
  nc: '通知中心',
  switcher: '切换器',
  spotlight: '搜索',
  settings: '设置'
};

const 空快照: 手机壳快照 = {
  应用: 'home',
  标题: '',
  来电: null,
  电台: null,
  通知: [],
  通知数: 0,
  游戏分钟: 0,
  在线: false,
  天气: { 在线: false, 地点: '', 天气: '', 温度: '', 次日: '' },
  最近应用: [],
  音量: 0.5
};

function 建(标签: string, 类名 = '', 文本 = ''): HTMLElement {
  const 节点 = document.createElement(标签);
  if (类名) 节点.className = 类名;
  if (文本) 节点.textContent = 文本;
  return 节点;
}

function 建钮(文本: string, 类名: string, 动作: () => void): HTMLButtonElement {
  const 按钮 = document.createElement('button');
  按钮.type = 'button';
  按钮.className = 类名;
  按钮.textContent = 文本;
  按钮.tabIndex = -1;
  按钮.addEventListener('click', 动作);
  return 按钮;
}

function 建图形图标(路径们: readonly string[], 类名: string): HTMLElement {
  const 容器 = 建('span', 类名);
  容器.setAttribute('aria-hidden', 'true');
  if (typeof document.createElementNS === 'function') {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'currentColor');
    for (const d of 路径们) {
      const 路径 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      路径.setAttribute('d', d);
      svg.appendChild(路径);
    }
    容器.appendChild(svg as unknown as HTMLElement);
  }
  return 容器;
}

let 外壳样式已加载 = false;
function 确保外壳样式(): void {
  if (外壳样式已加载 || typeof document === 'undefined' || typeof CSS === 'undefined') return;
  外壳样式已加载 = true;
  void import('./外壳.css').catch((错误) => {
    外壳样式已加载 = false;
    记录静默异常('手机', '外壳样式加载失败', 错误);
  });
}

function 读存储(键: string): string | null {
  try { return localStorage.getItem(键); } catch { return null; }
}

function 写存储(键: string, 值: string): void {
  try { localStorage.setItem(键, 值); } catch (错误) { 记录静默异常('手机', '壳设置写入失败', 错误, { 频控: 60 }); }
}

function 读系统深色(): boolean | undefined {
  try {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') return window.matchMedia('(prefers-color-scheme: dark)').matches;
  } catch (错误) { 记录静默异常('手机', '系统深色读取失败', 错误, { 频控: 60 }); }
  return undefined;
}

function 读游戏主题(): string | undefined {
  try {
    const 根 = document.documentElement;
    if (!根) return undefined;
    const 主题 = 根.dataset?.theme || 根.getAttribute?.('data-theme');
    return 主题 || undefined;
  } catch { return undefined; }
}

export class 手机外壳 {
  private readonly 宿主: 手机壳宿主;
  private readonly 玻璃 = new 玻璃引擎();
  private 已挂载 = false;
  private 已销毁 = false;
  private 设置: 手机壳设置 = { ...默认手机壳设置 };
  private 当前状态: 壳状态 = 'closed';
  private 当前浮层: 浮层状态 = 'none';
  private 当前应用 = 'home';
  private 上次同步应用 = '';
  private 色调: 手机色调 = 'dark';
  private 画质: 画质档位 = 'high';
  private 快照: 手机壳快照 = 空快照;
  private 音量调节: number | null = null;
  private 音量定时 = 0;
  private 手势起点: { x: number; y: number; id: number } | null = null;
  private 文案节点 = new Map<string, HTMLElement[]>();
  private 文案属性: Array<{ 节点: HTMLElement; 属性: string; 键: string }> = [];
  private 通知签名: string | null = null;
  private 切换签名: string | null = null;

  private 根!: HTMLElement;
  private 壳元素!: HTMLElement;
  private 屏!: HTMLElement;
  private 画布!: HTMLCanvasElement;
  private 遮罩!: HTMLElement;
  private 灯火!: HTMLElement;
  private 岛!: HTMLElement;
  private 岛主!: HTMLElement;
  private 岛副!: HTMLElement;
  private 锁!: HTMLElement;
  private 锁日期!: HTMLElement;
  private 锁时间!: HTMLElement;
  private 锁天气值!: HTMLElement;
  private 锁天气副!: HTMLElement;
  private 锁日历值!: HTMLElement;
  private 锁日历副!: HTMLElement;
  private 锁手电!: HTMLButtonElement;
  private 锁相机!: HTMLButtonElement;
  private 主天气值!: HTMLElement;
  private 主天气副!: HTMLElement;
  private 主日历值!: HTMLElement;
  private 主日历副!: HTMLElement;
  private 坞!: HTMLElement;
  private 搜索输入!: HTMLInputElement;
  private 搜索结果!: HTMLElement;
  private 锁屏开关!: HTMLButtonElement;
  private 锁屏开关态!: HTMLElement;
  private 少玻璃开关!: HTMLButtonElement;
  private 少玻璃开关态!: HTMLElement;
  private 通知列表!: HTMLElement;
  private 通知空!: HTMLElement;
  private 切换列表!: HTMLElement;
  private 切换空!: HTMLElement;
  private 控制亮度!: HTMLInputElement;
  private 控制音量!: HTMLInputElement;
  private 控制手电!: HTMLButtonElement;
  private 控制电台!: HTMLButtonElement;
  private 控制相机!: HTMLButtonElement;
  private 控制锁屏!: HTMLButtonElement;
  private 控制设置!: HTMLButtonElement;
  private 控制音乐标题!: HTMLElement;
  private 控制音乐副!: HTMLElement;
  private 搜索空!: HTMLElement;
  private 壁纸按钮 = new Map<壁纸编号, HTMLButtonElement>();
  private 主题按钮 = new Map<string, HTMLButtonElement>();

  constructor(宿主: 手机壳宿主) {
    this.宿主 = 宿主;
    this.设置 = 规整手机壳设置(this.读取设置原始());
    this.画质 = 解析画质档位(读存储('leonida.quality.effective'));
  }

  private 读取设置原始(): unknown {
    const 原 = 读存储(手机壳存储键);
    if (!原) return null;
    try { return JSON.parse(原); } catch { return null; }
  }

  private 保存设置(): void {
    写存储(手机壳存储键, JSON.stringify(this.设置));
  }

  挂载(): void {
    if (this.已挂载) return;
    const 根 = document.getElementById('phone-system');
    if (!根) return;
    this.根 = 根;
    确保外壳样式();
    根.classList.add('phone-shell-root');
    let 壳元素 = 根.querySelector<HTMLElement>('.phone-shell');
    if (!壳元素) {
      壳元素 = 建('div', 'phone-shell');
      根.appendChild(壳元素);
    }
    this.壳元素 = 壳元素;
    const 屏 = 建('div', 'phone-screen');
    this.壳元素.appendChild(屏);
    this.屏 = 屏;
    this.建壁纸层();
    this.建状态栏();
    this.建锁屏();
    this.建主屏层();
    this.建内容与标题();
    this.建指示条与热点();
    this.建控制中心();
    this.建设置面板();
    this.建通知中心();
    this.建切换器();
    this.建搜索层();
    this.建关闭钮();
    this.绑定交互();
    this.已挂载 = true;
    this.应用设置();
    this.刷新文案();
  }

  销毁(): void {
    if (this.已销毁) return;
    this.已销毁 = true;
    if (this.音量定时) { clearTimeout(this.音量定时); this.音量定时 = 0; }
    this.玻璃.释放();
    try {
      window.removeEventListener('leonida:theme', this.主题变化);
      window.removeEventListener('leonida:quality', this.画质变化);
    } catch (错误) { 记录静默异常('手机', '外壳事件解绑失败', 错误, { 频控: 60 }); }
  }

  private 建壁纸层(): void {
    const 墙 = 建('div', 'phone-wall');
    墙.setAttribute('aria-hidden', 'true');
    const 画布 = document.createElement('canvas');
    画布.className = 'phone-wall-canvas';
    墙.appendChild(画布);
    this.画布 = 画布;
    this.屏.appendChild(墙);
    const 遮罩 = 建('div', 'phone-dim');
    遮罩.setAttribute('aria-hidden', 'true');
    this.遮罩 = 遮罩;
    this.屏.appendChild(遮罩);
    const 灯火 = 建('div', 'phone-torch');
    灯火.setAttribute('aria-hidden', 'true');
    this.灯火 = 灯火;
    this.屏.appendChild(灯火);
  }

  private 建状态栏(): void {
    const 已有 = document.querySelector<HTMLElement>('.phone-status');
    const 条 = 已有 ?? 建('div', 'phone-status');
    this.屏.appendChild(条);
    条.replaceChildren();
    const 取或建 = (编号: string, 标签: string, 类名: string): HTMLElement => {
      const 节点 = document.getElementById(编号) ?? 建(标签, 类名);
      if (!节点.id) 节点.id = 编号;
      if (类名 && !节点.className) 节点.className = 类名;
      return 节点;
    };
    const 时间 = 取或建('phone-time', 'span', 'phone-time');
    const 信号 = 取或建('phone-signal', 'span', 'phone-signal');
    const 电池 = 取或建('phone-battery', 'span', 'phone-battery');
    const 金钱 = 取或建('phone-money', 'span', 'phone-money');
    const 岛 = 建('span', 'phone-island');
    岛.setAttribute('role', 'status');
    岛.dataset.phoneIslandKind = '空闲';
    const 岛主 = 建('strong', 'phone-island-main');
    const 岛副 = 建('span', 'phone-island-sub');
    岛.append(岛主, 岛副);
    const 右 = 建('span', 'phone-status-right');
    右.append(信号, 电池, 金钱);
    条.append(时间, 岛, 右);
    this.岛 = 岛;
    this.岛主 = 岛主;
    this.岛副 = 岛副;
  }

  private 建锁屏(): void {
    const 锁 = 建('div', 'phone-lock');
    锁.setAttribute('role', 'button');
    锁.tabIndex = 0;
    const 钟 = 建('div', 'phone-lock-clock');
    const 日期 = 建('div', 'phone-lock-date');
    const 时间 = 建('div', 'phone-lock-time');
    钟.append(日期, 时间);
    const 部件 = 建('div', 'phone-lock-widgets');
    const 天气卡 = 建('div', 'phone-lock-widget');
    const 天气标题 = this.文('手机.壳.天气.标题', 'span', 'phone-widget-title');
    const 天气值 = 建('strong', 'phone-widget-value');
    const 天气副 = 建('span', 'phone-widget-sub');
    天气卡.append(天气标题, 天气值, 天气副);
    const 日历卡 = 建('div', 'phone-lock-widget');
    const 日历标题 = this.文('手机.壳.日历.标题', 'span', 'phone-widget-title');
    const 日历值 = 建('strong', 'phone-widget-value');
    const 日历副 = 建('span', 'phone-widget-sub');
    日历卡.append(日历标题, 日历值, 日历副);
    部件.append(天气卡, 日历卡);
    const 底部 = 建('div', 'phone-lock-bottom');
    const 手电 = 建钮('', 'phone-lock-circle', () => {});
    手电.dataset.phoneLockAction = 'torch';
    手电.appendChild(建图形图标(['M8 2h8v4l-2 3v13h-4V9L8 6z'], 'phone-lock-glyph'));
    this.设文(手电, 'aria-label', '手机.壳.锁屏手电筒');
    const 相机 = 建钮('', 'phone-lock-circle', () => {});
    相机.dataset.phoneLockAction = 'camera';
    相机.appendChild(建图形图标(['M9 4l-1.5 2H4a1 1 0 00-1 1v11a1 1 0 001 1h16a1 1 0 001-1V7a1 1 0 00-1-1h-3.5L15 4zm3 5a4 4 0 110 8 4 4 0 010-8z'], 'phone-lock-glyph'));
    this.设文(相机, 'aria-label', '手机.壳.锁屏相机');
    底部.append(手电, 相机);
    const 提示 = this.文('手机.壳.锁屏提示', 'p', 'phone-lock-hint');
    锁.append(钟, 部件, 底部, 提示);
    this.屏.appendChild(锁);
    this.锁 = 锁;
    this.锁日期 = 日期;
    this.锁时间 = 时间;
    this.锁天气值 = 天气值;
    this.锁天气副 = 天气副;
    this.锁日历值 = 日历值;
    this.锁日历副 = 日历副;
    this.锁手电 = 手电;
    this.锁相机 = 相机;
  }

  private 建主屏层(): void {
    const 层 = 建('div', 'phone-home-layer');
    const 部件 = 建('div', 'phone-widgets');
    const 天气卡 = 建('div', 'phone-widget');
    const 天气标题 = this.文('手机.壳.天气.标题', 'span', 'phone-widget-title');
    const 天气值 = 建('strong', 'phone-widget-value');
    const 天气副 = 建('span', 'phone-widget-sub');
    天气卡.append(天气标题, 天气值, 天气副);
    const 日历卡 = 建('div', 'phone-widget');
    const 日历标题 = this.文('手机.壳.日历.标题', 'span', 'phone-widget-title');
    const 日历值 = 建('strong', 'phone-widget-value');
    const 日历副 = 建('span', 'phone-widget-sub');
    日历卡.append(日历标题, 日历值, 日历副);
    部件.append(天气卡, 日历卡);
    层.appendChild(部件);
    const 搜索 = 建钮('', 'phone-home-search', () => this.打开搜索());
    搜索.dataset.phoneSpotlightOpen = '1';
    搜索.appendChild(建图形图标(['M10.5 4a6.5 6.5 0 104.2 11.5l4.3 4.3 1.4-1.4-4.3-4.3A6.5 6.5 0 0010.5 4zm0 2a4.5 4.5 0 110 9 4.5 4.5 0 010-9z'], 'phone-search-glyph'));
    搜索.appendChild(this.文('手机.壳.搜索', 'span', 'phone-home-search-label'));
    this.设文(搜索, 'aria-label', '手机.壳.搜索');
    层.appendChild(搜索);
    const 坞 = 建('div', 'phone-dock');
    层.appendChild(坞);
    this.屏.appendChild(层);
    this.主天气值 = 天气值;
    this.主天气副 = 天气副;
    this.主日历值 = 日历值;
    this.主日历副 = 日历副;
    this.坞 = 坞;
    this.登记玻璃(天气卡, 'widget');
    this.登记玻璃(日历卡, 'widget');
    this.登记玻璃(搜索, 'bar');
    this.登记玻璃(坞, 'dock');
  }

  private 建内容与标题(): void {
    const 标题 = document.getElementById('phone-title') ?? 建('h2', 'phone-title');
    this.屏.appendChild(标题);
    const 内容 = document.getElementById('phone-content') ?? 建('div', 'phone-content');
    内容.classList.add('phone-body');
    this.屏.appendChild(内容);
  }

  private 建指示条与热点(): void {
    const 指示条 = 建钮('', 'phone-home-indicator', () => this.按主屏键());
    指示条.dataset.phoneShell = 'home-indicator';
    this.设文(指示条, 'aria-label', '手机.壳.主屏键');
    this.屏.appendChild(指示条);
    const 热点左 = 建钮('', 'phone-hotspot phone-hotspot-nc', () => this.切换浮层('nc'));
    热点左.dataset.phoneShell = 'nc';
    this.设文(热点左, 'aria-label', '手机.壳.打开通知中心');
    const 热点右 = 建钮('', 'phone-hotspot phone-hotspot-cc', () => this.切换浮层('cc'));
    热点右.dataset.phoneShell = 'cc';
    this.设文(热点右, 'aria-label', '手机.壳.打开控制中心');
    this.屏.append(热点左, 热点右);
  }

  private 建控制中心(): void {
    const 面板 = 建('div', 'phone-overlay phone-cc');
    面板.setAttribute('role', 'dialog');
    const 头 = 建('div', 'phone-cc-head');
    头.append(this.文('手机.壳.控制中心', 'strong', 'phone-cc-title'));
    const 设置钮 = 建钮(取文本('手机.壳.设置'), 'phone-cc-pill', () => this.开浮层('settings'));
    设置钮.dataset.phoneCcAction = 'settings';
    this.设文(设置钮, 'aria-label', '手机.壳.设置');
    头.appendChild(设置钮);
    const 网格 = 建('div', 'phone-cc-grid');
    const 亮度块 = 建('div', 'phone-cc-tile phone-cc-slider-tile');
    const 亮度标签 = this.文('手机.壳.亮度', 'label', 'phone-cc-label');
    const 亮度 = document.createElement('input');
    亮度.type = 'range';
    亮度.min = '30';
    亮度.max = '100';
    亮度.step = '1';
    亮度.value = String(this.设置.亮度);
    亮度.dataset.phoneSlider = 'brightness';
    this.设文(亮度, 'aria-label', '手机.壳.亮度');
    亮度.addEventListener('input', () => this.调整亮度(Number(亮度.value)));
    亮度块.append(亮度标签, 亮度);
    const 音量块 = 建('div', 'phone-cc-tile phone-cc-slider-tile');
    const 音量标签 = this.文('手机.壳.音量', 'label', 'phone-cc-label');
    const 音量 = document.createElement('input');
    音量.type = 'range';
    音量.min = '0';
    音量.max = '100';
    音量.step = '1';
    音量.value = String(Math.round(this.设置.音量 * 100));
    音量.dataset.phoneSlider = 'volume';
    this.设文(音量, 'aria-label', '手机.壳.音量');
    音量.addEventListener('input', () => this.调整音量(Number(音量.value)));
    音量块.append(音量标签, 音量);
    const 手电 = 建钮(取文本('手机.壳.手电筒'), 'phone-cc-tile phone-cc-action', () => this.切换手电筒());
    手电.dataset.phoneCcAction = 'torch';
    const 电台 = 建钮(取文本('手机.壳.停止电台'), 'phone-cc-tile phone-cc-action', () => { this.宿主.停止电台(); this.刷新状态(this.宿主.取快照()); });
    电台.dataset.phoneCcAction = 'radio-off';
    const 相机 = 建钮(取文本('手机.壳.相机'), 'phone-cc-tile phone-cc-action', () => { this.关浮层(); this.宿主.打开应用('camera'); });
    相机.dataset.phoneCcAction = 'camera';
    const 锁屏 = 建钮(取文本('手机.壳.锁屏'), 'phone-cc-tile phone-cc-action', () => { this.关浮层(); this.锁屏(); });
    锁屏.dataset.phoneCcAction = 'lock';
    网格.append(亮度块, 音量块, 手电, 电台, 相机, 锁屏);
    const 音乐 = 建('div', 'phone-cc-music');
    const 音乐标题 = 建('strong', 'phone-cc-music-title');
    const 音乐副 = 建('span', 'phone-cc-music-sub');
    音乐.append(音乐标题, 音乐副);
    const 提示 = this.文('手机.壳.控制中心.提示', 'p', 'phone-cc-note');
    面板.append(头, 网格, 音乐, 提示);
    this.屏.appendChild(面板);
    this.控制亮度 = 亮度;
    this.控制音量 = 音量;
    this.控制手电 = 手电;
    this.控制电台 = 电台;
    this.控制相机 = 相机;
    this.控制锁屏 = 锁屏;
    this.控制设置 = 设置钮;
    this.控制音乐标题 = 音乐标题;
    this.控制音乐副 = 音乐副;
    for (const 节点 of [亮度块, 音量块, 手电, 电台, 相机, 锁屏, 音乐]) this.登记玻璃(节点, 'tile');
  }

  private 建设置面板(): void {
    const 面板 = 建('div', 'phone-overlay phone-settings');
    面板.setAttribute('role', 'dialog');
    const 头 = 建('div', 'phone-settings-head');
    头.append(this.文('手机.壳.设置', 'strong', 'phone-settings-title'));
    const 完成 = 建钮(取文本('手机.壳.设置.完成'), 'phone-settings-done', () => this.关浮层());
    完成.dataset.phoneSettingsClose = '1';
    头.appendChild(完成);
    const 体 = 建('div', 'phone-settings-body');
    const 壁纸区 = 建('section', 'phone-settings-section');
    壁纸区.append(this.文('手机.壳.设置.壁纸', 'h4', 'phone-settings-heading'));
    const 壁纸格 = 建('div', 'phone-settings-walls');
    for (const 项 of 壁纸列表) {
      const 按钮 = 建钮('', 'phone-settings-wall', () => this.选择壁纸(项.编号));
      按钮.dataset.phoneWallpaperOption = 项.编号;
      const 缩略 = 建('span', 'phone-settings-wall-thumb');
      缩略.dataset.phoneWallpaperThumb = 项.编号;
      按钮.appendChild(缩略);
      按钮.appendChild(this.文(项.名称键, 'span', 'phone-settings-wall-name'));
      this.设文(按钮, 'aria-label', 项.名称键);
      壁纸格.appendChild(按钮);
      this.壁纸按钮.set(项.编号, 按钮);
    }
    壁纸区.appendChild(壁纸格);
    const 主题区 = 建('section', 'phone-settings-section');
    主题区.append(this.文('手机.壳.设置.主题', 'h4', 'phone-settings-heading'));
    const 主题行 = 建('div', 'phone-settings-themes');
    for (const [值, 代码, 键] of [['自动', 'auto', '手机.壳.主题.自动'], ['浅色', 'light', '手机.壳.主题.浅色'], ['深色', 'dark', '手机.壳.主题.深色']] as const) {
      const 按钮 = 建钮(取文本(键), 'phone-settings-theme', () => this.选择主题(值));
      按钮.dataset.phoneThemeOption = 代码;
      主题行.appendChild(按钮);
      this.主题按钮.set(值, 按钮);
    }
    主题区.appendChild(主题行);
    const 开关区 = 建('section', 'phone-settings-section phone-settings-toggles');
    const 锁行 = 建('div', 'phone-settings-row');
    const 锁标签 = this.文('手机.壳.设置.锁屏开关', 'span', 'phone-settings-row-label');
    const 锁开关 = 建钮('', 'phone-settings-switch', () => this.切换锁屏设置());
    锁开关.dataset.phoneSettings = 'lock';
    const 锁态 = 建('span', 'phone-settings-switch-state');
    锁开关.appendChild(锁态);
    锁行.append(锁标签, 锁开关);
    const 玻璃行 = 建('div', 'phone-settings-row');
    const 玻璃标签 = this.文('手机.壳.设置.少玻璃', 'span', 'phone-settings-row-label');
    const 玻璃开关 = 建钮('', 'phone-settings-switch', () => this.切换少玻璃());
    玻璃开关.dataset.phoneSettings = 'less-glass';
    const 玻璃态 = 建('span', 'phone-settings-switch-state');
    玻璃开关.appendChild(玻璃态);
    玻璃行.append(玻璃标签, 玻璃开关);
    开关区.append(锁行, 玻璃行);
    体.append(壁纸区, 主题区, 开关区);
    面板.append(头, 体);
    this.屏.appendChild(面板);
    this.锁屏开关 = 锁开关;
    this.锁屏开关态 = 锁态;
    this.少玻璃开关 = 玻璃开关;
    this.少玻璃开关态 = 玻璃态;
  }

  private 建通知中心(): void {
    const 面板 = 建('div', 'phone-overlay phone-nc');
    面板.setAttribute('role', 'dialog');
    const 头 = 建('div', 'phone-nc-head');
    const 标题 = this.文('手机.壳.通知中心', 'strong', 'phone-nc-title');
    const 已读 = 建钮(取文本('手机.壳.通知.全部已读'), 'phone-nc-readall', () => { this.宿主.全部通知已读(); this.刷新状态(this.宿主.取快照()); this.渲染通知中心(); });
    已读.dataset.phoneNcReadAll = '1';
    头.append(标题, 已读);
    const 列表 = 建('div', 'phone-nc-list');
    const 空 = this.文('手机.壳.通知.空', 'p', 'phone-nc-empty');
    面板.append(头, 列表, 空);
    this.屏.appendChild(面板);
    this.通知列表 = 列表;
    this.通知空 = 空;
  }

  private 建切换器(): void {
    const 面板 = 建('div', 'phone-overlay phone-switcher');
    面板.setAttribute('role', 'dialog');
    const 头 = 建('div', 'phone-switcher-head');
    头.append(this.文('手机.壳.切换器', 'strong', 'phone-switcher-title'));
    const 列表 = 建('div', 'phone-sw-row');
    const 空 = this.文('手机.壳.切换器.空', 'p', 'phone-sw-empty');
    面板.append(头, 列表, 空);
    this.屏.appendChild(面板);
    this.切换列表 = 列表;
    this.切换空 = 空;
  }

  private 建搜索层(): void {
    const 面板 = 建('div', 'phone-overlay phone-spotlight');
    面板.setAttribute('role', 'dialog');
    const 框 = 建('div', 'phone-spotlight-box');
    const 输入 = document.createElement('input');
    输入.type = 'search';
    输入.className = 'phone-spotlight-input';
    输入.dataset.phoneSpotlightInput = '1';
    this.设文(输入, 'aria-label', '手机.壳.搜索占位');
    输入.addEventListener('input', () => this.刷新搜索(输入.value));
    框.appendChild(输入);
    const 结果 = 建('div', 'phone-spotlight-results');
    const 空 = this.文('手机.壳.搜索无结果', 'p', 'phone-spotlight-empty');
    面板.append(结果, 框, 空);
    this.屏.appendChild(面板);
    this.搜索输入 = 输入;
    this.搜索结果 = 结果;
    this.搜索空 = 空;
    this.登记玻璃(框, 'bar');
  }

  private 建关闭钮(): void {
    const 关闭 = document.getElementById('phone-close') ?? 建('button', 'phone-close');
    if (!关闭.id) 关闭.id = 'phone-close';
    this.壳元素.appendChild(关闭);
  }

  private 绑定交互(): void {
    this.锁.addEventListener('click', () => this.解锁());
    this.锁手电.addEventListener('click', (事件: Event) => { 事件.stopPropagation?.(); this.切换手电筒(); });
    this.锁相机.addEventListener('click', (事件: Event) => { 事件.stopPropagation?.(); this.解锁(); this.宿主.打开应用('camera'); });
    this.屏.addEventListener('pointerdown', this.按下指针);
    this.屏.addEventListener('pointerup', this.抬起指针);
    this.屏.addEventListener('pointercancel', () => { this.手势起点 = null; });
    window.addEventListener('leonida:theme', this.主题变化);
    window.addEventListener('leonida:quality', this.画质变化);
  }

  private readonly 主题变化 = (): void => {
    if (!this.已挂载) return;
    this.计算主题();
    this.刷新壁纸();
    this.刷新状态(this.宿主.取快照());
    this.玻璃.更新();
  };

  private readonly 画质变化 = (事件: Event): void => {
    if (!this.已挂载) return;
    const 详情 = (事件 as CustomEvent<{ 档位?: unknown }>).detail;
    const 值 = 详情 && 详情.档位 !== undefined ? 详情.档位 : 读存储('leonida.quality.effective');
    this.画质 = 解析画质档位(值);
    this.根.dataset.phoneQuality = this.画质;
    this.应用设置();
  };

  private readonly 按下指针 = (事件: Event): void => {
    const 指针 = 事件 as PointerEvent;
    const x = Number(指针.clientX);
    const y = Number(指针.clientY);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    this.手势起点 = { x, y, id: Number.isInteger(指针.pointerId) ? 指针.pointerId : 0 };
  };

  private readonly 抬起指针 = (事件: Event): void => {
    const 起点 = this.手势起点;
    this.手势起点 = null;
    if (!起点) return;
    const 指针 = 事件 as PointerEvent;
    const x = Number(指针.clientX);
    const y = Number(指针.clientY);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const 矩形 = typeof this.屏.getBoundingClientRect === 'function' ? this.屏.getBoundingClientRect() : null;
    const 宽 = 矩形 && 矩形.width > 0 ? 矩形.width : 393;
    const 高 = 矩形 && 矩形.height > 0 ? 矩形.height : 852;
    const 左 = 矩形 ? 矩形.left : 0;
    const 顶 = 矩形 ? 矩形.top : 0;
    const 动作 = 判定手势({
      dx: x - 起点.x,
      dy: y - 起点.y,
      起点X: 起点.x - 左,
      起点Y: 起点.y - 顶,
      宽,
      高,
      锁屏: this.当前状态 === 'lock',
      浮层: 浮层映射[this.当前浮层],
      在应用: this.当前状态 === 'app'
    });
    this.执行手势(动作);
  };

  private 执行手势(动作: 手势动作): void {
    if (动作 === '解锁') { this.解锁(); return; }
    if (动作 === '回主屏') { this.宿主.回主屏(); return; }
    if (动作 === '打开通知中心') { this.开浮层('nc'); return; }
    if (动作 === '打开控制中心') { this.开浮层('cc'); return; }
    if (动作 === '关闭浮层') { this.关浮层(); return; }
    if (动作 === '切换器') { this.开浮层('switcher'); return; }
    if (动作 === '返回') { this.宿主.返回(); }
  }

  显示(): void {
    if (!this.已挂载) this.挂载();
    if (!this.已挂载) return;
    this.设置 = 规整手机壳设置(this.读取设置原始());
    this.设置.音量 = 计算音量值(this.宿主.取快照().音量);
    this.当前浮层 = 'none';
    this.音量调节 = null;
    this.当前状态 = this.设置.锁屏 ? 'lock' : (this.当前应用 === 'home' ? 'home' : 'app');
    this.应用设置();
    this.更新数据集();
    this.刷新文案();
    this.刷新状态(this.宿主.取快照());
    this.玻璃.更新();
  }

  隐藏(): void {
    if (!this.已挂载) return;
    this.当前状态 = 'closed';
    this.当前浮层 = 'none';
    this.手势起点 = null;
    this.音量调节 = null;
    if (this.音量定时) { clearTimeout(this.音量定时); this.音量定时 = 0; }
    this.更新数据集();
    this.玻璃.释放();
  }

  同步页面(状态: { 应用: string; 标题: string }): void {
    if (!this.已挂载) return;
    const 应用变化 = 状态.应用 !== this.上次同步应用;
    this.当前应用 = 状态.应用;
    this.上次同步应用 = 状态.应用;
    if (应用变化) this.音量调节 = null;
    if (this.当前状态 !== 'closed') {
      if (状态.应用 !== 'home') {
        this.当前状态 = 'app';
        this.当前浮层 = 'none';
      } else if (this.当前状态 === 'app') {
        this.当前状态 = 'home';
      }
      this.更新数据集();
      this.刷新状态(this.宿主.取快照());
      if (this.当前浮层 === 'none') this.玻璃.更新();
    }
  }

  刷新状态(快照: 手机壳快照): void {
    if (!this.已挂载) return;
    this.快照 = 快照;
    this.根.dataset.phoneOnline = 快照.在线 ? '1' : '0';
    const 语言 = 当前语言();
    const 现在 = new Date();
    设置文本(this.锁时间, 锁屏时间文本(快照.游戏分钟));
    设置文本(this.锁日期, 锁屏日期文本(现在, 语言));
    const 日历日 = String(现在.getDate());
    const 星期 = this.星期文本(现在, 语言);
    设置文本(this.锁日历值, 日历日);
    设置文本(this.锁日历副, 星期);
    设置文本(this.主日历值, 日历日);
    设置文本(this.主日历副, 星期);
    const 天气值 = 快照.天气.在线 ? 快照.天气.温度 : 取文本('手机.壳.天气.离线');
    const 天气副 = 快照.天气.在线 ? `${快照.天气.地点} · ${快照.天气.天气}` : 取文本('手机.壳.天气.离线提示');
    设置文本(this.锁天气值, 天气值);
    设置文本(this.锁天气副, 天气副);
    设置文本(this.主天气值, 天气值);
    设置文本(this.主天气副, 天气副);
    const 岛 = 判定灵动岛({ 来电: 快照.来电, 电台: 快照.电台, 通知数: 快照.通知数, 音量调节: this.音量调节 });
    const 岛类 = 岛.种类 === '来电' ? 'call' : 岛.种类 === '电台' ? 'radio' : 岛.种类 === '音量' ? 'volume' : 岛.种类 === '通知' ? 'notify' : 'idle';
    this.根.dataset.phoneIsland = 岛类;
    this.岛.dataset.phoneIslandKind = 岛.种类;
    this.岛.classList.toggle('phone-island-idle', 岛.种类 === '空闲');
    设置文本(this.岛主, 岛.主文本);
    设置文本(this.岛副, this.岛副文本(岛.种类, 岛.副文本));
    const 有电台 = Boolean(快照.电台);
    设置文本(this.控制音乐标题, 快照.电台 ? `${快照.电台.台标} · ${快照.电台.曲目}` : 取文本('手机.壳.电台.未播放'));
    设置文本(this.控制音乐副, 有电台 ? 取文本('手机.壳.灵动岛.电台') : '');
    this.控制音乐副.hidden = !有电台;
    this.控制手电.setAttribute('aria-pressed', String(this.设置.手电筒));
    this.控制手电.classList.toggle('phone-cc-on', this.设置.手电筒);
    this.控制电台.setAttribute('aria-pressed', String(Boolean(快照.电台)));
    if (this.当前浮层 === 'nc') this.渲染通知中心();
    if (this.当前浮层 === 'switcher') this.渲染切换器();
  }

  private 岛副文本(种类: string, 副: string): string {
    if (种类 === '来电') return 副 === '接听' ? 取文本('手机.壳.灵动岛.接听') : 取文本('手机.壳.灵动岛.来电');
    if (种类 === '音量') return 取文本('手机.壳.灵动岛.音量');
    if (种类 === '通知') return 取文本('手机.壳.灵动岛.通知');
    if (种类 === '电台') return 副;
    return '';
  }

  private 星期文本(日期: Date, 语言: string): string {
    const 区域 = 语言 || 'zh-CN';
    try {
      if (typeof Intl !== 'undefined' && typeof Intl.DateTimeFormat === 'function') {
        return new Intl.DateTimeFormat(区域, { weekday: 'long' }).format(日期);
      }
    } catch (错误) { 记录静默异常('手机', '星期本地化失败', 错误, { 频控: 60 }); }
    const 星期序 = 日期.getDay();
    if (区域.toLowerCase().startsWith('zh')) return ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'][星期序] ?? '';
    return ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][星期序] ?? '';
  }

  刷新文案(): void {
    if (!this.已挂载) return;
    for (const [键, 列] of this.文案节点) for (const 节点 of 列) 设置文本(节点, 取文本(键));
    for (const 项 of this.文案属性) 项.节点.setAttribute(项.属性, 取文本(项.键));
    this.控制设置.textContent = 取文本('手机.壳.设置');
    this.控制手电.textContent = 取文本('手机.壳.手电筒');
    this.控制电台.textContent = 取文本('手机.壳.停止电台');
    this.控制相机.textContent = 取文本('手机.壳.相机');
    this.控制锁屏.textContent = 取文本('手机.壳.锁屏');
    this.搜索输入.placeholder = 取文本('手机.壳.搜索占位');
    this.刷新坞();
    this.刷新设置选中();
    this.渲染通知中心(true);
    this.渲染切换器(true);
    if (this.当前浮层 === 'spotlight') this.刷新搜索(this.搜索输入.value);
    this.刷新状态(this.宿主.取快照());
  }

  private 刷新坞(): void {
    const 应用表 = this.宿主.取应用清单();
    const 坞编号 = ['messages', 'bank', 'music', 'camera'];
    this.坞.replaceChildren();
    for (const 编号 of 坞编号) {
      const 应用 = 应用表.find(项 => 项.编号 === 编号);
      if (!应用) continue;
      const 按钮 = 建钮('', 'phone-dock-app', () => this.宿主.打开应用(编号));
      按钮.dataset.phoneDockApp = 编号;
      按钮.setAttribute('aria-label', 取文本('手机.壳.应用.打开', { 名称: 应用.标题 }));
      按钮.appendChild(建壳图标(编号, 应用.色相, 'phone-dock-icon'));
      this.坞.appendChild(按钮);
    }
  }

  private 刷新设置选中(): void {
    for (const [编号, 按钮] of this.壁纸按钮) {
      按钮.setAttribute('aria-pressed', String(this.设置.壁纸 === 编号));
      按钮.classList.toggle('phone-settings-wall-on', this.设置.壁纸 === 编号);
    }
    for (const [值, 按钮] of this.主题按钮) {
      按钮.setAttribute('aria-pressed', String(this.设置.主题 === 值));
      按钮.classList.toggle('phone-settings-theme-on', this.设置.主题 === 值);
    }
    this.锁屏开关.setAttribute('aria-pressed', String(this.设置.锁屏));
    this.锁屏开关.classList.toggle('phone-settings-switch-on', this.设置.锁屏);
    设置文本(this.锁屏开关态, 取文本(this.设置.锁屏 ? '手机.壳.设置.开' : '手机.壳.设置.关'));
    this.少玻璃开关.setAttribute('aria-pressed', String(this.设置.少玻璃));
    this.少玻璃开关.classList.toggle('phone-settings-switch-on', this.设置.少玻璃);
    设置文本(this.少玻璃开关态, 取文本(this.设置.少玻璃 ? '手机.壳.设置.开' : '手机.壳.设置.关'));
    this.控制亮度.value = String(this.设置.亮度);
    this.控制音量.value = String(Math.round(this.设置.音量 * 100));
  }

  private 应用设置(): void {
    if (!this.已挂载) return;
    const 根 = this.根;
    根.dataset.phoneWallpaper = this.设置.壁纸;
    根.dataset.phoneLockEnabled = this.设置.锁屏 ? '1' : '0';
    根.dataset.phoneLessGlass = this.设置.少玻璃 ? '1' : '0';
    根.dataset.phoneBrightness = String(this.设置.亮度);
    根.dataset.phoneTorch = this.设置.手电筒 ? '1' : '0';
    根.dataset.phoneQuality = this.画质;
    this.遮罩.style.opacity = String(亮度遮罩透明度(this.设置.亮度));
    this.灯火.classList.toggle('phone-torch-on', this.设置.手电筒);
    this.锁手电.classList.toggle('phone-lock-circle-on', this.设置.手电筒);
    this.计算主题();
    this.计算玻璃();
    this.刷新壁纸();
    this.刷新设置选中();
  }

  private 计算主题(): void {
    const 色调 = 主题解析(this.设置.主题, 读游戏主题(), 读系统深色());
    this.色调 = 色调;
    this.根.dataset.phoneTone = 色调;
    this.根.classList.toggle('phone-tone-light', 色调 === 'light');
    this.根.classList.toggle('phone-tone-dark', 色调 === 'dark');
    const 亮墙 = 壁纸亮底(this.设置.壁纸, 色调);
    this.根.dataset.phoneLightWall = 亮墙 ? '1' : '0';
    this.根.classList.toggle('phone-wall-light', 亮墙);
  }

  private 计算玻璃(): void {
    const 模式 = 判定玻璃模式({ 画质: this.画质, 减少动效: 支持减少动效(), 少玻璃: this.设置.少玻璃, 支持滤镜: this.玻璃.可全量 });
    this.根.dataset.phoneGlass = 模式;
    this.根.classList.toggle('phone-glass-lite', 模式 === 'lite');
    this.根.classList.toggle('phone-glass-full', 模式 === 'full');
    this.玻璃.设置模式(模式);
  }

  private 刷新壁纸(): void {
    if (!this.已挂载) return;
    const 宽 = this.屏.offsetWidth || 393;
    const 高 = this.屏.offsetHeight || 852;
    const 比 = typeof window !== 'undefined' && Number.isFinite(window.devicePixelRatio) ? Math.min(2, window.devicePixelRatio || 1) : 1;
    const 成功 = 绘制壁纸(this.画布, this.设置.壁纸, this.色调, 宽, 高, 比);
    this.根.classList.toggle('phone-wall-fallback', !成功);
  }

  private 更新数据集(): void {
    if (!this.已挂载) return;
    this.根.dataset.phoneState = this.当前状态;
    this.根.dataset.phoneOverlay = this.当前浮层;
    this.根.dataset.phoneApp = this.当前应用;
  }

  private 解锁(): void {
    if (this.当前状态 !== 'lock') return;
    this.当前状态 = this.当前应用 === 'home' ? 'home' : 'app';
    this.更新数据集();
    this.刷新状态(this.宿主.取快照());
    this.玻璃.更新();
  }

  private 锁屏(): void {
    this.当前状态 = 'lock';
    this.当前浮层 = 'none';
    this.更新数据集();
    this.刷新状态(this.宿主.取快照());
  }

  private 按主屏键(): void {
    if (this.当前状态 === 'lock') { this.解锁(); return; }
    if (this.当前状态 === 'app') { this.宿主.回主屏(); return; }
    if (this.当前状态 === 'home') {
      if (this.当前浮层 === 'switcher') this.关浮层();
      else this.开浮层('switcher');
    }
  }

  private 切换浮层(名: 浮层状态): void {
    if (this.当前状态 === 'lock' || this.当前状态 === 'closed') return;
    if (this.当前浮层 === 名) this.关浮层();
    else this.开浮层(名);
  }

  private 开浮层(名: 浮层状态): void {
    if (this.当前状态 === 'lock' || this.当前状态 === 'closed') return;
    this.当前浮层 = 名;
    this.更新数据集();
    if (名 === 'nc') this.渲染通知中心();
    if (名 === 'switcher') this.渲染切换器();
    if (名 === 'spotlight') {
      this.搜索输入.value = '';
      this.刷新搜索('');
      try { this.搜索输入.focus(); } catch (错误) { 记录静默异常('手机', '搜索输入聚焦失败', 错误, { 频控: 60 }); }
    }
    if (名 === 'settings') this.刷新设置选中();
    this.刷新状态(this.宿主.取快照());
    this.玻璃.更新();
  }

  private 关浮层(): void {
    if (this.当前浮层 === 'none') return;
    this.当前浮层 = 'none';
    this.更新数据集();
    this.玻璃.更新();
  }

  private 打开搜索(): void {
    this.开浮层('spotlight');
  }

  private 刷新搜索(词: string): void {
    const 关键 = 词.trim().toLowerCase();
    const 应用表 = this.宿主.取应用清单();
    const 命中 = 应用表.filter(项 => !关键 || `${项.标题} ${项.品牌} ${项.搜索} ${项.编号}`.toLowerCase().includes(关键));
    this.搜索结果.replaceChildren();
    for (const 应用 of 命中) {
      const 按钮 = 建钮('', 'phone-spotlight-item', () => { this.关浮层(); this.宿主.打开应用(应用.编号); });
      按钮.dataset.phoneSpotlightApp = 应用.编号;
      按钮.setAttribute('aria-label', 取文本('手机.壳.应用.打开', { 名称: 应用.标题 }));
      按钮.append(建壳图标(应用.编号, 应用.色相, 'phone-spotlight-icon'), 建('span', 'phone-spotlight-name', 应用.标题));
      this.搜索结果.appendChild(按钮);
    }
    this.搜索空.hidden = 命中.length > 0;
  }

  private 清空玻璃列表(容器: HTMLElement): void {
    for (const 节点 of Array.from(容器.querySelectorAll<HTMLElement>('.phone-lg'))) this.玻璃.注销(节点);
    for (const 子 of Array.from(容器.children)) this.玻璃.注销(子 as HTMLElement);
    容器.replaceChildren();
  }

  private 通知签名值(): string {
    return JSON.stringify(this.快照.通知.map(项 => [项.编号, 项.应用, 项.标题, 项.正文, 项.已读]));
  }

  private 切换签名值(): string {
    return JSON.stringify(this.快照.最近应用);
  }

  private 渲染通知中心(强制 = false): boolean {
    const 签名 = this.通知签名值();
    if (!强制 && 签名 === this.通知签名) return false;
    this.通知签名 = 签名;
    const 通知 = this.快照.通知;
    this.清空玻璃列表(this.通知列表);
    const 应用表 = this.宿主.取应用清单();
    for (const 项 of 通知) {
      const 应用 = 应用表.find(候选 => 候选.编号 === 项.应用);
      const 卡 = 建钮('', `phone-nc-card${项.已读 ? '' : ' phone-nc-unread'}`, () => {
        this.宿主.标记通知已读(项.编号);
        this.刷新状态(this.宿主.取快照());
        this.渲染通知中心();
      });
      卡.dataset.phoneNcItem = 项.编号;
      const 主体 = 建('span', 'phone-nc-main');
      主体.append(
        建('span', 'phone-nc-app', 应用?.标题 ?? 项.应用),
        建('strong', 'phone-nc-title', 项.标题),
        建('span', 'phone-nc-body', 项.正文)
      );
      卡.append(建壳图标(项.应用, 应用?.色相 ?? 200, 'phone-nc-icon'), 主体);
      this.通知列表.appendChild(卡);
      this.登记玻璃(卡, 'card');
    }
    this.通知空.hidden = 通知.length > 0;
    this.玻璃.更新();
    return true;
  }

  private 渲染切换器(强制 = false): boolean {
    const 签名 = this.切换签名值();
    if (!强制 && 签名 === this.切换签名) return false;
    this.切换签名 = 签名;
    const 应用表 = this.宿主.取应用清单();
    const 最近 = this.快照.最近应用;
    this.清空玻璃列表(this.切换列表);
    for (const 编号 of 最近) {
      const 应用 = 应用表.find(项 => 项.编号 === 编号);
      if (!应用) continue;
      const 卡 = 建('div', 'phone-sw-card');
      卡.dataset.phoneSwitcherApp = 编号;
      卡.tabIndex = 0;
      卡.addEventListener('click', () => { this.关浮层(); this.宿主.打开应用(编号); });
      const 头 = 建('div', 'phone-sw-head');
      头.appendChild(建壳图标(编号, 应用.色相, 'phone-sw-icon'));
      头.appendChild(建('span', 'phone-sw-name', 应用.标题));
      const 关 = 建钮('×', 'phone-sw-close', () => {
        this.宿主.移除最近应用(编号);
        this.刷新状态(this.宿主.取快照());
        this.渲染切换器();
      });
      关.dataset.phoneSwitcherClose = 编号;
      关.setAttribute('aria-label', 取文本('手机.壳.切换器.关闭', { 名称: 应用.标题 }));
      头.appendChild(关);
      const 预览 = 建('div', 'phone-sw-shot');
      预览.append(建壳图标(编号, 应用.色相, 'phone-sw-shot-icon'), 建('strong', 'phone-sw-shot-title', 应用.标题));
      卡.append(头, 预览);
      this.切换列表.appendChild(卡);
      this.登记玻璃(预览, 'card');
    }
    this.切换空.hidden = 最近.length > 0;
    this.玻璃.更新();
    return true;
  }

  private 调整亮度(值: number): void {
    this.设置.亮度 = 计算亮度值(值);
    this.保存设置();
    this.根.dataset.phoneBrightness = String(this.设置.亮度);
    this.遮罩.style.opacity = String(亮度遮罩透明度(this.设置.亮度));
    this.控制亮度.value = String(this.设置.亮度);
  }

  private 调整音量(值: number): void {
    const 归一 = 计算音量值(值 / 100);
    this.设置.音量 = 归一;
    this.保存设置();
    this.控制音量.value = String(Math.round(归一 * 100));
    this.宿主.设置音量(归一);
    this.音量调节 = 归一;
    this.刷新状态(this.宿主.取快照());
    if (this.音量定时) clearTimeout(this.音量定时);
    this.音量定时 = window.setTimeout(() => {
      this.音量定时 = 0;
      this.音量调节 = null;
      if (this.已挂载) this.刷新状态(this.宿主.取快照());
    }, 1200);
  }

  private 切换手电筒(): void {
    this.设置.手电筒 = !this.设置.手电筒;
    this.保存设置();
    this.根.dataset.phoneTorch = this.设置.手电筒 ? '1' : '0';
    this.灯火.classList.toggle('phone-torch-on', this.设置.手电筒);
    this.锁手电.classList.toggle('phone-lock-circle-on', this.设置.手电筒);
    this.刷新状态(this.宿主.取快照());
  }

  private 选择壁纸(编号: 壁纸编号): void {
    this.设置.壁纸 = 编号;
    this.保存设置();
    this.应用设置();
    this.刷新状态(this.宿主.取快照());
    this.玻璃.更新();
  }

  private 选择主题(模式: '自动' | '浅色' | '深色'): void {
    this.设置.主题 = 模式;
    this.保存设置();
    this.应用设置();
    this.刷新状态(this.宿主.取快照());
    this.玻璃.更新();
  }

  private 切换锁屏设置(): void {
    this.设置.锁屏 = !this.设置.锁屏;
    this.保存设置();
    this.应用设置();
  }

  private 切换少玻璃(): void {
    this.设置.少玻璃 = !this.设置.少玻璃;
    this.保存设置();
    this.应用设置();
    this.玻璃.更新();
  }

  处理手柄(动作: 手机手柄动作): boolean {
    if (!this.已挂载 || this.当前状态 === 'closed') return false;
    if (this.当前状态 === 'lock') {
      if (动作 === 'confirm' || 动作 === 'back') this.解锁();
      return true;
    }
    if (this.当前浮层 !== 'none' && 动作 === 'back') {
      this.关浮层();
      return true;
    }
    return false;
  }

  处理按键(事件: KeyboardEvent): boolean {
    if (!this.已挂载 || this.当前状态 === 'closed') return false;
    const 码 = 事件.code;
    const 返回 = 意图.是(事件, '返回');
    const 确认 = 意图.是(事件, '确认');
    if (this.当前状态 === 'lock') {
      if (码 === 'Tab') return false;
      事件.preventDefault?.();
      事件.stopImmediatePropagation?.();
      if (码 === 'Escape' || 返回 || 确认) this.解锁();
      return true;
    }
    const 目标 = 事件.target as HTMLElement | null;
    const 在输入 = !!目标 && (目标.tagName === 'INPUT' || 目标.tagName === 'TEXTAREA' || 目标.tagName === 'SELECT');
    if (this.当前浮层 !== 'none' && (码 === 'Escape' || (!在输入 && 返回))) {
      事件.preventDefault?.();
      事件.stopImmediatePropagation?.();
      this.关浮层();
      return true;
    }
    return false;
  }

  private 文(键: string, 标签 = 'span', 类名 = ''): HTMLElement {
    const 节点 = 建(标签, 类名, 取文本(键));
    const 列 = this.文案节点.get(键) ?? [];
    列.push(节点);
    this.文案节点.set(键, 列);
    return 节点;
  }

  private 设文(节点: HTMLElement, 属性: string, 键: string): void {
    this.文案属性.push({ 节点, 属性, 键 });
    节点.setAttribute(属性, 取文本(键));
  }

  private 登记玻璃(节点: HTMLElement, 预设: 玻璃预设名): void {
    this.玻璃.登记(节点, 预设);
  }
}
