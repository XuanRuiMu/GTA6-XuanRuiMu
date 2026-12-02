import { 取文本, 订阅语言变更 } from '../locales/index.js';
import { CAMERA_PRESETS } from '../world/js/cameras.js';
import { 音乐播放器 } from '../audio/音乐目录.js';
import { 任务定义表 } from '../../shared/domain/任务领域.js';
import { 存取参数 } from '../../shared/domain/经济领域.js';
import { 构建篮筐行, 达标文本 } from '../ui/挑战面板.js';
import { 图文条目, 手机应用注册表, 手机页面栈, 手机焦点, 手机手柄, 铃声列表, 铃声设置, 银行资产状态, 资讯条目, 计算任务进度, 任务类型键, 银行金额档位, 计算银行档位金额, 银行档位可用, 统计项目, 完成度百分比, 取款机点位, 最近取款机, 取款校验, 短视频播放器, 判定数据状态, 状态文案键, 状态可重试, type 手机应用编号, type 手机页面, type 手机数据状态, type 取款问题 } from './手机应用.js';
import type { 任务快照项, 完成度明细 } from './世界客户端.js';
import type { 篮筐进度 } from '../../shared/domain/篮筐点位.js';

type 相册记录 = { id: string; image: string; createdAt: number; title: string };
type 铃声存储适配 = { 读取(键: string): string | null; 保存(键: string, 值: string): void };
type 取款机项 = (typeof 取款机点位)[number];
type 取款机状态 = '就绪' | '提交中' | '成功' | '失败' | 取款问题 | '服务端拒绝' | '离开' | '离线';
type 世界接口 = {
  任务列表?: () => unknown;
  发送动作?: (动作: string, 参数?: Record<string, unknown>) => void;
  银行存款?: (金额: number) => boolean;
  银行取款?: (金额: number) => boolean;
  完成度?: () => 完成度明细 | null;
  篮筐进度?: () => 篮筐进度 | null;
};
const 相册键 = 'leonida.mulanjiyuan';
function 取文本或(键: string, 备用 = ''): string {
  const 值 = 取文本(键);
  return 值 === 键 ? 备用 : 值;
}
const 已确认按键 = new Set(['Enter', 'NumpadEnter', 'Space', 'KeyJ']);
const 返回按键 = new Set(['KeyK', 'Backspace']);
function 有效相册记录(item: unknown): item is 相册记录 {
  if (!item || typeof item !== 'object') return false;
  const 记录 = item as Partial<相册记录>;
  return typeof 记录.id === 'string' && 记录.id.length > 0 && 记录.id.length <= 64
    && typeof 记录.createdAt === 'number' && Number.isSafeInteger(记录.createdAt) && 记录.createdAt > 0
    && typeof 记录.title === 'string' && 记录.title.length <= 80 && !/[\u0000-\u001f\u007f]/.test(记录.title)
    && typeof 记录.image === 'string' && 记录.image.length <= 3_000_000 && /^data:image\/(?:jpeg|png|webp);base64,/.test(记录.image);
}
function 有效任务项(item: unknown): item is 任务快照项 {
  if (!item || typeof item !== 'object') return false;
  const 项 = item as Record<string, unknown>;
  return typeof 项.id === 'string' && 项.id.length > 0
    && typeof 项.titleKey === 'string'
    && typeof 项.descriptionKey === 'string'
    && typeof 项.reward === 'number'
    && typeof 项.status === 'string'
    && Array.isArray(项.steps) && 项.steps.every(步骤 => typeof 步骤 === 'string')
    && typeof 项.step === 'number'
    && (项.类型 === '主线' || 项.类型 === '陌生人' || 项.类型 === '抢劫')
    && typeof 项.章节 === 'number'
    && Array.isArray(项.前置) && 项.前置.every(编号 => typeof 编号 === 'string')
    && typeof 项.前置满足 === 'boolean';
}

export class 手机系统 {
  private 截图: 相册记录[] = [];
  private readonly 注册表 = new 手机应用注册表();
  private readonly 页面栈 = new 手机页面栈();
  private readonly 铃声: 铃声设置;
  private readonly 银行 = new 银行资产状态();
  private 银行在线 = false;
  private 银行操作结果: '' | '成功' | '失败' = '';
  private 焦点 = new 手机焦点(0, () => {});
  private 已暂停 = false;
  private readonly 页面滚动 = new Map<string, number>();
  private readonly 手柄 = new 手机手柄();
  private 手柄帧 = 0;
  private 音乐: 音乐播放器 | null = null;
  private 铃声上下文: AudioContext | null = null;
  private 铃声源: OscillatorNode | null = null;
  private 状态定时器 = 0;
  private 分享状态 = '';
  private readonly 取消语言订阅: () => void;
  private 位置 = { x: 0, z: 0 };
  private 最近取款机项: { 点位: 取款机项; 距离: number } | null = null;
  private 取款机打开 = false;
  private 取款机状态: 取款机状态 = '就绪';
  private 取款机结果 = '';
  private 取款金额 = '';
  private 待确认取款: { 金额: number; 存款: number; 现金: number; 提交毫秒: number } | null = null;
  private readonly 取款记录: Array<{ 时间: number; 金额: number }> = [];
  private 取款机提示定时 = 0;
  private 短视频: 短视频播放器 | null = null;
  private 短视频定时器 = 0;
  private 短视频上次毫秒 = 0;
  private readonly 短视频互动 = new Map<number, { 点赞: boolean; 评论: string[] }>();
  private readonly 打开 = () => this.切换();
  private readonly 关闭按钮 = () => this.隐藏();
  private readonly 取款机按钮打开 = () => { if (!this.取款机打开 && this.取款机可用()) this.打开取款机(); };
  private readonly 按键 = (event: KeyboardEvent) => {
    if (!this.可见()) return;
    const 按键 = event.code;
    if (按键 === 'Escape') {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (this.页面栈.返回()) this.渲染();
      else this.隐藏();
      return;
    }
    if (返回按键.has(按键)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      this.页面栈.返回();
      this.渲染();
      return;
    }
    if (按键 === 'Tab') {
      const 面板 = document.getElementById('phone-system');
      const 可聚焦 = [...(面板?.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])') || [])]
        .filter(节点 => !节点.hasAttribute('disabled') && 节点.getClientRects().length > 0);
      if (可聚焦.length === 0) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const 当前 = 可聚焦.indexOf(document.activeElement as HTMLElement);
      const 下个 = event.shiftKey
        ? (当前 <= 0 ? 可聚焦.length - 1 : 当前 - 1)
        : (当前 === -1 || 当前 === 可聚焦.length - 1 ? 0 : 当前 + 1);
      可聚焦[下个].focus();
      return;
    }
    const 目标 = event.target as HTMLElement | null;
    if (目标 && (目标.tagName === 'INPUT' || 目标.tagName === 'TEXTAREA' || 目标.tagName === 'SELECT')) return;
    if (['ArrowDown', 'ArrowRight'].includes(按键)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      this.焦点.下();
      this.应用焦点();
      return;
    }
    if (['ArrowUp', 'ArrowLeft'].includes(按键)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      this.焦点.上();
      this.应用焦点();
      return;
    }
    if (已确认按键.has(按键)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      this.焦点.确认();
    }
  };
  private readonly 资产更新 = (event: Event) => {
    this.银行在线 = true;
    const 资产 = (event as CustomEvent<unknown>).detail;
    this.银行.更新(资产);
    this.结算取款(资产);
    if (this.可见()) this.更新银行页面();
    if (this.取款机打开) this.更新取款机面板();
    this.刷新取款机提示();
    this.更新状态栏();
  };
  private readonly 资产离线 = () => {
    this.银行在线 = false;
    this.银行.离线();
    this.待确认取款 = null;
    if (this.可见()) this.渲染();
    if (this.取款机打开) this.关闭取款机('离线');
    else this.刷新取款机提示();
  };
  private readonly 动作被拒 = (event: Event) => {
    const 详情 = (event as CustomEvent<Record<string, unknown>>).detail || {};
    if (详情.action !== 'bank:deposit' && 详情.action !== 'bank:withdraw') return;
    this.银行操作结果 = '失败';
    if (详情.action === 'bank:withdraw' && this.待确认取款) {
      this.待确认取款 = null;
      if (this.取款机打开) {
        this.取款机状态 = '服务端拒绝';
        this.取款机结果 = 取文本('取款机.服务端拒绝');
        this.更新取款机面板();
      }
    }
    if (this.可见() && this.页面栈.当前().应用 === 'bank') this.更新银行页面();
  };
  private readonly 位置更新 = (event: Event) => {
    const 详情 = (event as CustomEvent<Record<string, unknown>>).detail || {};
    const x = Number(详情.x);
    const z = Number(详情.z);
    if (!Number.isFinite(x) || !Number.isFinite(z)) return;
    this.位置 = { x, z };
    this.刷新取款机提示();
    if (!this.取款机打开) return;
    if (!this.最近取款机项) this.关闭取款机('离开');
    else this.更新取款机面板();
  };
  private readonly 取款机按键 = (event: KeyboardEvent) => {
    if (event.code === 'Escape' && this.取款机打开) {
      event.preventDefault();
      event.stopImmediatePropagation();
      this.关闭取款机();
      return;
    }
    if (event.code !== 'KeyE' || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    const 目标 = event.target as HTMLElement | null;
    if (目标 && (目标.tagName === 'INPUT' || 目标.tagName === 'TEXTAREA' || 目标.tagName === 'SELECT')) return;
    if (this.取款机打开 || !this.取款机可用()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    this.打开取款机();
  };
  private readonly 短视频循环 = () => {
    const 播放器 = this.短视频;
    if (!播放器) return;
    const 现在 = performance.now();
    const 增量 = this.短视频上次毫秒 ? Math.max(0, Math.min(1000, 现在 - this.短视频上次毫秒)) : 0;
    this.短视频上次毫秒 = 现在;
    if (播放器.推进(增量)) this.更新短视频舞台();
    else this.更新短视频进度();
  };
  private readonly 任务更新 = () => {
    if (this.可见() && this.页面栈.当前().应用 === 'missions') this.渲染();
  };
  private readonly 世界更新 = (event: Event) => {
    const 详情 = (event as CustomEvent<{ self?: { position?: { x?: unknown; z?: unknown } } }>).detail;
    const 服务端位置 = 详情?.self?.position;
    const x = Number(服务端位置?.x);
    const z = Number(服务端位置?.z);
    if (Number.isFinite(x) && Number.isFinite(z) && (x !== this.位置.x || z !== this.位置.z)) {
      this.位置 = { x, z };
      this.刷新取款机提示();
      if (this.取款机打开) {
        if (!this.最近取款机项) this.关闭取款机('离开');
        else this.更新取款机面板();
      }
    }
    if (this.可见() && this.页面栈.当前().应用 === 'stats') this.更新统计页面();
  };
  private 取世界客户端(): 世界接口 | undefined {
    return (window as unknown as { __leonidaWorld?: 世界接口 }).__leonidaWorld;
  }
  private 任务列表(): 任务快照项[] {
    const 列表 = this.取世界客户端()?.任务列表?.();
    return Array.isArray(列表) ? 列表.filter(有效任务项) : [];
  }
  private readonly 手柄循环 = () => {
    if (!this.可见()) { this.手柄.重置(); return; }
    const 按键 = navigator.getGamepads?.()[0]?.buttons.map(按钮 => 按钮.pressed) || [];
    const 动作 = this.手柄.更新(按键);
    if (动作 === 'up') this.焦点.上();
    if (动作 === 'down') this.焦点.下();
    if (动作 === 'confirm') this.焦点.确认();
    if (动作 === 'back') this.返回();
    if (动作 && 动作 !== 'back') this.应用焦点();
    this.手柄帧 = requestAnimationFrame(this.手柄循环);
  };

  constructor() {
    const 存储: 铃声存储适配 = {
      读取: 键 => { try { return localStorage.getItem(键); } catch { return null; } },
      保存: (键, 值) => { try { localStorage.setItem(键, 值); } catch { console.warn('手机.铃声保存失败'); } },
    };
    this.铃声 = new 铃声设置(存储);
    try {
      const raw = JSON.parse(localStorage.getItem(相册键) || '[]');
      this.截图 = Array.isArray(raw) ? raw.filter(有效相册记录).slice(0, 12) : [];
    } catch { this.截图 = []; }
    this.读取银行资产();
    this.取消语言订阅 = 订阅语言变更(() => {
      if (this.可见()) this.渲染();
      if (this.取款机打开) this.构建取款机面板();
      else this.刷新取款机提示();
    });
    window.addEventListener('leonida:phone', this.打开);
    window.addEventListener('keydown', this.按键, true);
    window.addEventListener('keydown', this.取款机按键, true);
    window.addEventListener('leonida:assets', this.资产更新);
    window.addEventListener('leonida:assets-offline', this.资产离线);
    window.addEventListener('leonida:offline', this.资产离线);
    window.addEventListener('leonida:offline', this.更新状态栏);
    window.addEventListener('offline', this.资产离线);
    window.addEventListener('online', this.更新状态栏);
    window.addEventListener('leonida:action-rejected', this.动作被拒);
    window.addEventListener('leonida:location', this.位置更新);
    window.addEventListener('leonida:missions', this.任务更新);
    window.addEventListener('leonida:world-snapshot', this.世界更新);
    document.getElementById('phone-close')?.addEventListener('click', this.关闭按钮);
    document.getElementById('atm-hint')?.addEventListener('click', this.取款机按钮打开);
  }

  销毁(): void {
    cancelAnimationFrame(this.手柄帧);
    clearInterval(this.短视频定时器);
    clearTimeout(this.取款机提示定时);
    window.removeEventListener('leonida:phone', this.打开);
    window.removeEventListener('keydown', this.按键, true);
    window.removeEventListener('keydown', this.取款机按键, true);
    window.removeEventListener('leonida:assets', this.资产更新);
    window.removeEventListener('leonida:assets-offline', this.资产离线);
    window.removeEventListener('leonida:offline', this.资产离线);
    window.removeEventListener('offline', this.资产离线);
    window.removeEventListener('online', this.更新状态栏);
    window.removeEventListener('leonida:action-rejected', this.动作被拒);
    window.removeEventListener('leonida:location', this.位置更新);
    window.removeEventListener('leonida:missions', this.任务更新);
    window.removeEventListener('leonida:world-snapshot', this.世界更新);
    this.取消语言订阅();
    this.音乐?.销毁();
    this.停止铃声();
    this.铃声上下文?.close().catch(() => {});
    clearInterval(this.状态定时器);
    document.getElementById('phone-close')?.removeEventListener('click', this.关闭按钮);
    document.getElementById('atm-hint')?.removeEventListener('click', this.取款机按钮打开);
  }

  设置暂停(paused: boolean): void {
    this.已暂停 = paused;
    if (paused) this.隐藏();
  }

  private 可交互(): boolean {
    return !!document.getElementById('auth-screen')?.classList.contains('hidden') && !!document.getElementById('entry-screen')?.classList.contains('hidden');
  }

  private 可见(): boolean { return !document.getElementById('phone-system')?.classList.contains('hidden'); }

  private 切换(): void { if (this.可见()) this.隐藏(); else this.显示(); }

  private 显示(): void {
    if (!this.可交互() || this.已暂停) return;
    const 面板 = document.getElementById('phone-system');
    this.页面栈.重置();
    this.银行操作结果 = '';
    this.读取银行资产();
    this.更新状态栏();
    clearInterval(this.状态定时器);
    this.状态定时器 = window.setInterval(() => this.更新状态栏(), 1000);
    this.渲染();
    面板?.classList.remove('hidden');
    面板?.focus({ preventScroll: true });
    this.手柄.重置();
    cancelAnimationFrame(this.手柄帧);
    this.手柄帧 = requestAnimationFrame(this.手柄循环);
    this.刷新取款机提示();
    window.dispatchEvent(new Event('leonida:menu-open'));
  }

  private 隐藏(): void {
    cancelAnimationFrame(this.手柄帧);
    this.手柄.重置();
    document.getElementById('phone-system')?.classList.add('hidden');
    this.已暂停 = false;
    this.停止铃声();
    this.停止短视频();
    this.刷新取款机提示();
    window.dispatchEvent(new Event('leonida:menu-close'));
  }

  private 保存滚动(): void {
    const body = document.getElementById('phone-content');
    if (body) this.页面滚动.set(this.页面键(), body.scrollTop);
  }

  private 页面键(): string {
    const 页面 = this.页面栈.当前();
    return `${页面.应用}:${页面.参数 || ''}`;
  }

  private 打开应用(应用: 手机应用编号, 参数?: string): void {
    this.保存滚动();
    if (应用 === 'bank') this.银行操作结果 = '';
    this.页面栈.打开(应用, 参数);
    this.渲染();
  }

  private 返回(): void {
    this.保存滚动();
    this.页面栈.返回();
    this.渲染();
  }

  private 渲染(): void {
    const title = document.getElementById('phone-title');
    const body = document.getElementById('phone-content');
    if (!title || !body) return;
    const 页面键 = this.页面键();
    if (this.已渲染页面 !== 页面键) this.保存滚动();
    this.已渲染页面 = 页面键;
    const 页面 = this.页面栈.当前();
    const 元数据 = 页面.应用 === 'home' ? undefined : this.注册表.获取(页面.应用);
    const 标题键 = 元数据?.标题键 || '手机.手机品牌';
    title.textContent = 页面.应用 === 'home' ? 取文本('手机.手机品牌') : 取文本或(标题键, 元数据?.编号 === 'stats' ? '统计' : 标题键);
    if (页面.应用 !== 'shorts') this.停止短视频();
    const 原焦点 = this.焦点.当前();
    body.replaceChildren();
    this.焦点 = new 手机焦点(0, () => {});
    const 可选按钮: HTMLButtonElement[] = [];
    const 创建按钮 = (文本: string, 动作: () => void, 类名 = ''): HTMLButtonElement => {
      const 按钮 = document.createElement('button');
      按钮.type = 'button';
      按钮.textContent = 文本;
      按钮.className = 类名;
      按钮.tabIndex = -1;
      按钮.addEventListener('click', 动作);
      body.appendChild(按钮);
      if (!按钮.disabled) 可选按钮.push(按钮);
      return 按钮;
    };
    const 启用按钮 = (按钮: HTMLButtonElement): void => {
      if (!按钮.disabled && !可选按钮.includes(按钮)) 可选按钮.push(按钮);
    };
    const 页面创建按钮: typeof 创建按钮 = (文本, 动作, 类名) => {
      const 按钮 = 创建按钮(文本, 动作, 类名);
      启用按钮(按钮);
      return 按钮;
    };
    if (页面.应用 === 'home') this.渲染首页(页面创建按钮, body);
    else {
      if (页面.应用 === 'photos') this.渲染相册(页面创建按钮, body);
      if (页面.应用 === 'friends') this.渲染好友(页面创建按钮, body);
      if (页面.应用 === 'missions') this.渲染任务(页面创建按钮, body);
      if (页面.应用 === 'travel') this.渲染出行(页面创建按钮, body);
      if (页面.应用 === 'camera') this.渲染镜头(页面创建按钮, body);
      if (页面.应用 === 'news') this.渲染新闻(页面, 页面创建按钮, body);
      if (页面.应用 === 'ringtones') this.渲染铃声(页面创建按钮, body);
      if (页面.应用 === 'bank') this.渲染银行(页面创建按钮, body);
      if (页面.应用 === 'stats') this.渲染统计(body);
      if (页面.应用 === 'shorts') this.渲染短视频(body);
      if (页面.应用 === 'music') this.渲染音乐(body);
      const 返回按钮 = 页面创建按钮(取文本('返回'), () => this.返回(), 'phone-back');
      返回按钮.dataset.phoneAction = 'back';
      启用按钮(返回按钮);
    }
    for (const 按钮 of body.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')) 启用按钮(按钮);
    this.焦点 = new 手机焦点(可选按钮.length, 序号 => 可选按钮[序号]?.click());
    if (原焦点 > 0) this.焦点.设置(原焦点);
    for (const [序号, 按钮] of 可选按钮.entries()) {
      按钮.addEventListener('pointerenter', () => { this.焦点.设置(序号); this.应用焦点(); });
    }
    body.scrollTop = this.页面滚动.get(页面键) || 0;
    this.应用焦点();
  }

  private 渲染首页(创建按钮: (文本: string, 动作: () => void, 类名?: string) => HTMLButtonElement, body: HTMLElement): void {
    const grid = document.createElement('div');
    grid.className = 'phone-grid';
    body.appendChild(grid);
    for (const 应用 of this.注册表.列表()) {
      const 按钮 = 创建按钮('', () => this.打开应用(应用.编号), 'phone-app');
     按钮.style.setProperty('--phone-app-hue', String(应用.色相));
      const 名称 = document.createElement('strong');
      名称.textContent = 取文本或(应用.标题键, 应用.编号 === 'stats' ? '统计' : 应用.编号);
      const 摘要 = document.createElement('span');
      摘要.textContent = 取文本或(应用.摘要键, 应用.编号 === 'stats' ? '总进度' : 应用.编号);
      按钮.append(名称, 摘要);
      按钮.dataset.phoneApp = 应用.编号;
      grid.appendChild(按钮);
    }
  }

  private 渲染出行(创建按钮: (文本: string, 动作: () => void) => HTMLButtonElement, body: HTMLElement): void {
    for (const [模式, 键名] of [['person', '模式.步行'], ['car', '模式.驾驶'], ['cyclist', '模式.骑行'], ['helicopter', '模式.飞行'], ['boat', '模式.航行']] as const) {
      创建按钮(取文本(键名), () => {
        this.隐藏();
        window.dispatchEvent(new CustomEvent('leonida:mode-set', { detail: 模式 }));
       });
    }
    body.dataset.phoneTravelCount = '5';
  }

  private 渲染镜头(创建按钮: (文本: string, 动作: () => void) => HTMLButtonElement, body: HTMLElement): void {
    const 当前 = (window as { __game?: { cameraSystem?: { activePresetId?: string } } }).__game?.cameraSystem?.activePresetId || 'chase';
    for (const 预设 of CAMERA_PRESETS) {
      const 名称 = 取文本(`相机.${预设.id}`);
      const 显示名称 = 名称 === `相机.${预设.id}` ? 预设.name : 名称;
      创建按钮(`${显示名称}${预设.id === 当前 ? ' · ' + 取文本('手机.铃声.已选') : ''}`, () => {
        this.隐藏();
        window.dispatchEvent(new CustomEvent('leonida:camera-set', { detail: 预设.id }));
      });
    }
    body.dataset.phoneCameraCount = String(CAMERA_PRESETS.length);
  }

  private 渲染相册(创建按钮: (文本: string, 动作: () => void) => HTMLButtonElement, body: HTMLElement): void {
    const capture = 创建按钮(取文本('手机.拍照'), () => {
      const canvas = document.querySelector<HTMLCanvasElement>('#canvas-container canvas');
      if (!canvas) return;
      let image: string;
      try { image = canvas.toDataURL('image/jpeg', 0.82); } catch { console.warn('手机.截图失败'); this.相册错误 = true; this.渲染(); return; }
      const record: 相册记录 = { id: crypto.randomUUID(), image, createdAt: Date.now(), title: 取文本('手机.木兰纪元') };
      this.截图 = [record, ...this.截图].slice(0, 12);
      this.相册错误 = !this.保存相册();
      this.渲染();
    });
    capture.disabled = !document.querySelector('#canvas-container canvas');
    const 相册状态 = this.相册错误 ? '失败' : this.数据状态(this.截图.length);
    const 相册状态块 = this.建状态块(相册状态, '手机.暂无照片', () => {
      if (this.相册错误) { this.相册错误 = !this.保存相册(); this.渲染(); return; }
      this.重连世界();
    }, '手机.相册保存失败');
    if (相册状态块) body.appendChild(相册状态块);
    if (this.分享状态) {
      const 分享提示 = document.createElement('p');
      分享提示.className = 'phone-share-status';
      分享提示.textContent = this.分享状态;
      body.appendChild(分享提示);
    }
    const gallery = document.createElement('div');
    gallery.className = 'phone-gallery';
    for (const photo of this.截图) {
      const figure = document.createElement('figure');
      const image = document.createElement('img');
      image.src = photo.image;
      image.alt = photo.title;
      const remove = 创建按钮(取文本('删除'), () => {
        this.截图 = this.截图.filter(item => item.id !== photo.id);
        this.相册错误 = !this.保存相册();
        this.渲染();
      });
      remove.className = 'phone-photo-delete';
      const 分享 = 创建按钮(取文本('手机.分享'), () => void this.分享照片(photo));
      分享.className = 'phone-photo-share';
      figure.append(image, remove, 分享);
      gallery.appendChild(figure);
    }
    body.appendChild(gallery);
  }


  private 数据状态(数量: number): 手机数据状态 {
    return 判定数据状态({ 已连接: this.银行在线, 数量 });
  }

  private 建状态块(状态: 手机数据状态, 空文案键: string, 重试?: () => void, 失败文案键?: string): HTMLElement | null {
    if (状态 === '就绪') return null;
    const 块 = document.createElement('div');
    块.className = `phone-empty phone-empty-${状态}`;
    块.dataset.phoneState = 状态;
    const 图标 = document.createElement('span');
    图标.className = 'phone-empty-icon';
    图标.setAttribute('aria-hidden', 'true');
    图标.textContent = 状态 === '加载中' ? '⋯' : 状态 === '失败' ? '!' : '○';
    const 文字 = document.createElement('p');
    文字.textContent = 状态 === '失败' && 失败文案键 ? 取文本或(失败文案键, 空文案键) : 取文本或(状态文案键(状态, 空文案键), 空文案键);
    const 提示 = document.createElement('span');
    提示.className = 'phone-empty-hint';
    提示.textContent = 取文本('手机.空状态提示');
    块.append(图标, 文字, 提示);
    if (状态 === '加载中') {
      const 骨架 = document.createElement('div');
      骨架.className = 'phone-skeleton';
      骨架.setAttribute('aria-hidden', 'true');
      for (let 条 = 0; 条 < 3; 条++) 骨架.appendChild(document.createElement('i'));
      块.appendChild(骨架);
    }
    if (重试 && 状态可重试(状态)) {
      const 按钮 = document.createElement('button');
      按钮.type = 'button';
      按钮.className = 'phone-retry';
      按钮.textContent = 取文本('手机.重试');
      按钮.addEventListener('click', 重试);
      块.appendChild(按钮);
    }
    return 块;
  }

  private 重连世界(): void {
    const 世界 = (window as { __leonidaWorld?: { 停止?: () => void; 启动?: () => void } }).__leonidaWorld;
    世界?.停止?.();
    世界?.启动?.();
    this.渲染();
  }

  private 保存相册(): boolean {
    try { localStorage.setItem(相册键, JSON.stringify(this.截图)); return true; } catch { console.warn('手机.相册保存失败'); return false; }
  }

  private 渲染好友(创建按钮: (文本: string, 动作: () => void) => HTMLButtonElement, body: HTMLElement): void {
    const source = document.getElementById('friend-list');
    const rows = source?.querySelectorAll('.friend-row') || [];
    const 状态块 = this.建状态块(this.数据状态(rows.length), '好友.暂无', () => this.重连世界());
    if (状态块) {
      body.appendChild(状态块);
      return;
    }
    for (const row of rows) 创建按钮(row.textContent || '', () => (row as HTMLButtonElement).click());
  }

  private 渲染任务(_创建按钮: (文本: string, 动作: () => void) => HTMLButtonElement, body: HTMLElement): void {
    const missions = this.任务列表();
    const 状态块 = this.建状态块(this.数据状态(missions.length), '任务.暂无任务', () => this.重连世界());
    if (状态块) {
      body.appendChild(状态块);
      return;
    }
    for (const mission of missions) {
      const card = document.createElement('article');
      card.className = `mission-entry${mission.status === 'active' ? ' active' : ''}${mission.status === 'completed' ? ' completed' : ''}`;
      card.dataset.missionId = mission.id;
      const head = document.createElement('div');
      head.className = 'mission-head';
      const title = document.createElement('span');
      title.className = 'mission-title';
      title.textContent = 取文本(mission.titleKey);
      const badges = document.createElement('span');
      badges.style.display = 'inline-flex';
      badges.style.gap = '6px';
      const typeBadge = document.createElement('span');
      typeBadge.className = 'mission-badge';
      typeBadge.textContent = 取文本(任务类型键(mission.类型));
      const statusBadge = document.createElement('span');
      statusBadge.className = `mission-badge ${mission.status}`;
      statusBadge.textContent = 取文本(mission.status === 'active' ? '任务.进行中' : mission.status === 'completed' ? '任务.已完成' : '任务.接取');
      badges.append(typeBadge, statusBadge);
      head.append(title, badges);
      card.appendChild(head);

      const desc = document.createElement('p');
      desc.className = 'mission-desc';
      desc.textContent = 取文本(mission.descriptionKey);
      card.appendChild(desc);

      const progress = 计算任务进度(mission.status, mission.step, mission.steps.length);
      const meta = document.createElement('div');
      meta.className = 'mission-meta';
      const chapter = document.createElement('span');
      chapter.textContent = mission.章节 > 0 ? 取文本('任务.章节').replace('{章节}', String(mission.章节)) : '';
      chapter.classList.toggle('hidden', mission.章节 <= 0);
      const step = document.createElement('span');
      step.textContent = 取文本('任务.目标进度').replace('{当前}', String(progress.当前)).replace('{总数}', String(progress.总数));
      meta.append(chapter, step);
      card.appendChild(meta);

      if (mission.前置.length) {
        const 前置 = document.createElement('div');
        前置.className = 'mission-meta';
        前置.textContent = `${取文本('任务.前置')}：${this.前置任务名称(mission.前置)}${mission.前置满足 ? '' : ` · ${取文本('任务.前置未满足')}`}`;
        if (!mission.前置满足) 前置.style.color = '#ff6b6b';
        card.appendChild(前置);
      }

      if (mission.status === 'active') {
        const 当前步骤 = mission.steps[mission.step];
        if (当前步骤) {
          const objective = document.createElement('div');
          objective.className = 'mission-objective';
          objective.textContent = `${取文本('任务.当前目标')}：${取文本(`任务.步骤.${当前步骤}`)}`;
          card.appendChild(objective);
        }
        const hint = document.createElement('div');
        hint.className = 'mission-objective';
        hint.textContent = 取文本('任务.自动推进');
        card.appendChild(hint);
        card.appendChild(this.任务操作按钮('✕', () => this.取世界客户端()?.发送动作?.('mission:abort')));
      } else if (mission.status === 'completed') {
        const done = document.createElement('div');
        done.className = 'mission-objective';
        done.textContent = 取文本('任务.无法重复完成');
        card.appendChild(done);
      } else if (mission.前置满足) {
        card.appendChild(this.任务操作按钮(取文本('任务.接取'), () => this.取世界客户端()?.发送动作?.('mission:accept', { missionId: mission.id })));
      }
      body.appendChild(card);
    }
  }
  private 任务操作按钮(文本: string, 动作: () => void): HTMLButtonElement {
    const 按钮 = document.createElement('button');
    按钮.type = 'button';
    按钮.tabIndex = -1;
    按钮.textContent = 文本;
    按钮.addEventListener('click', 动作);
    return 按钮;
  }
  private 前置任务名称(前置: readonly string[]): string {
    return 前置.map(编号 => 取文本(任务定义表[编号]?.titleKey ?? 编号)).join(', ');
  }

  private 渲染新闻(页面: 手机页面, 创建按钮: (文本: string, 动作: () => void) => HTMLButtonElement, body: HTMLElement): void {
    if (页面.参数) {
      const 条目 = 资讯条目.find(候选 => 候选.编号 === 页面.参数);
      if (!条目) {
        const 缺失 = document.createElement('div');
        缺失.className = 'phone-empty phone-empty-空';
        const 图标 = document.createElement('span');
        图标.className = 'phone-empty-icon';
        图标.setAttribute('aria-hidden', 'true');
        图标.textContent = '○';
        const 文字 = document.createElement('p');
        文字.textContent = 取文本('手机.新闻缺失');
        const 返回 = document.createElement('button');
        返回.type = 'button';
        返回.className = 'phone-retry';
        返回.textContent = 取文本('手机.返回列表');
        返回.addEventListener('click', () => this.打开应用('news'));
        缺失.append(图标, 文字, 返回);
        body.appendChild(缺失);
        return;
      }
      const article = document.createElement('article');
      article.className = 'phone-article';
      const 标题 = document.createElement('h3');
      标题.textContent = 取文本(条目.标题键);
      const 正文 = document.createElement('p');
      正文.textContent = 取文本(条目.正文键);
      article.append(标题, 正文);
      body.appendChild(article);
      return;
    }
    for (const 条目 of 资讯条目) 创建按钮(取文本(条目.标题键), () => this.打开应用('news', 条目.编号));
  }

  private 渲染铃声(创建按钮: (文本: string, 动作: () => void) => HTMLButtonElement, body: HTMLElement): void {
    const 说明 = document.createElement('p');
    说明.textContent = 取文本('手机.铃声.说明');
    body.appendChild(说明);
    for (const 编号 of 铃声列表) {
      const 键名 = 编号 === 'dawn' ? '手机.铃声.黎明' : 编号 === 'pulse' ? '手机.铃声.脉冲' : '手机.铃声.静电';
      const 名称 = 取文本(键名);
      const 已选 = this.铃声.当前() === 编号;
      const 按钮 = 创建按钮(`${名称} · ${取文本(已选 ? '手机.铃声.已选' : '手机.铃声.未选择')}`, () => {
        if (!this.铃声.设置(编号)) {
          console.warn('手机.铃声设置无效');
          return;
        }
        this.试听铃声();
        window.dispatchEvent(new CustomEvent('leonida:ringtone-changed', { detail: 编号 }));
        this.渲染();
      });
      按钮.setAttribute('role', 'radio');
      按钮.setAttribute('aria-checked', String(已选));
      按钮.className = 'phone-radio';
    }
    创建按钮(取文本('手机.铃声试听'), () => this.试听铃声());
    创建按钮(取文本('手机.来电'), () => this.渲染来电(body));
  }

  private 试听铃声(): void {
    this.停止铃声();
    try {
      const 上下文 = this.铃声上下文 ??= new AudioContext();
      const 振荡器 = 上下文.createOscillator();
      const 增益节点 = 上下文.createGain();
      振荡器.type = 'sine';
      振荡器.frequency.value = { dawn: 523.25, pulse: 659.25, static: 783.99 }[this.铃声.当前()] ?? 523.25;
      增益节点.gain.setValueAtTime(0.0001, 上下文.currentTime);
      增益节点.gain.exponentialRampToValueAtTime(0.12, 上下文.currentTime + 0.03);
      增益节点.gain.exponentialRampToValueAtTime(0.0001, 上下文.currentTime + 0.65);
      振荡器.connect(增益节点).connect(上下文.destination);
      振荡器.start();
      振荡器.stop(上下文.currentTime + 0.7);
      this.铃声源 = 振荡器;
      振荡器.onended = () => { 振荡器.disconnect(); 增益节点.disconnect(); if (this.铃声源 === 振荡器) this.铃声源 = null; };
    } catch { console.warn('手机.铃声试听失败'); }
  }

  private 停止铃声(): void {
    try { this.铃声源?.stop(); } catch {}
    this.铃声源?.disconnect();
    this.铃声源 = null;
  }

  private 渲染来电(body: HTMLElement): void {
    body.replaceChildren();
    const 返回按钮 = document.createElement('button');
    返回按钮.type = 'button';
    返回按钮.textContent = 取文本('返回');
    返回按钮.dataset.phoneAction = 'back';
    返回按钮.addEventListener('click', () => this.返回());
    if (body.dataset.callState) {
      const 状态 = document.createElement('p');
      状态.textContent = body.dataset.callState === 'answered' ? 取文本('手机.接听') : 取文本('手机.挂断');
      body.appendChild(状态);
      return;
    }
    const 标题 = document.createElement('h3');
    标题.textContent = 取文本('手机.来电提示');
    const 接听 = document.createElement('button');
    接听.type = 'button';
    接听.textContent = 取文本('手机.接听');
    接听.addEventListener('click', () => { this.停止铃声(); body.dataset.callState = 'answered'; this.渲染来电(body); this.应用焦点(); });
    const 挂断 = document.createElement('button');
    挂断.type = 'button';
    挂断.textContent = 取文本('手机.挂断');
    挂断.addEventListener('click', () => { this.停止铃声(); body.dataset.callState = 'ended'; this.渲染来电(body); this.应用焦点(); });
    body.append(标题, 接听, 挂断, 返回按钮);
    this.试听铃声();
  }

  private async 分享照片(照片: 相册记录): Promise<void> {
    try {
      const 文件 = await (await fetch(照片.image)).blob();
      const 分享文件 = new File([文件], `leonida-${照片.id}.jpg`, { type: 'image/jpeg' });
      if (navigator.share && navigator.canShare?.({ files: [分享文件] })) await navigator.share({ files: [分享文件], title: 照片.title });
      else await navigator.clipboard.writeText(照片.image);
      this.分享状态 = 取文本('手机.分享成功');
    } catch { this.分享状态 = 取文本('手机.分享失败'); }
    if (this.可见() && this.页面栈.当前().应用 === 'photos') this.渲染();
  }

  private 更新状态栏(): void {
    const 时间 = document.getElementById('phone-time');
    const 电量 = document.getElementById('phone-battery');
    const 信号 = document.getElementById('phone-signal');
    if (时间) 时间.textContent = new Intl.DateTimeFormat(取文本('手机.手机品牌') === 'iFruit' ? 'zh-CN' : 'en-US', { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
    if (信号) 信号.textContent = this.银行在线 ? 取文本('手机.在线') : 取文本('手机.离线');
    const 电池 = (navigator as Navigator & { getBattery?: () => Promise<{ level: number; charging: boolean }> }).getBattery;
    if (电量 && 电池) 电池.call(navigator).then(状态 => { if (电量.isConnected) 电量.textContent = `${Math.round(状态.level * 100)}%${状态.charging ? '⚡' : ''}`; }).catch(() => {});
  }

  private 读取银行资产(): void {
    const 资产 = (window as { __leonidaSelfAssets?: { cash: number; bank: number } }).__leonidaSelfAssets;
    if (!this.银行在线 || !资产) { this.银行.离线(); return; }
    else this.银行.更新(资产);
  }

  private 渲染银行(_创建按钮: (文本: string, 动作: () => void) => HTMLButtonElement, body: HTMLElement): void {
    const 状态 = this.银行.状态();
    const 面板 = document.createElement('section');
    面板.className = `phone-bank phone-state-${状态}`;
    const 标题 = document.createElement('h3');
    标题.textContent = 取文本('手机.银行.标题');
    const 资产列表 = document.createElement('dl');
    const 添加资产 = (键: string, 数值: number | null): void => {
      const 名称 = document.createElement('dt');
      名称.textContent = 取文本(键);
      const 金额 = document.createElement('dd');
      金额.textContent = 数值 === null ? '—' : `$${数值.toLocaleString('en-US')}`;
      资产列表.append(名称, 金额);
    };
    添加资产('银行.现金', this.银行.可见金额());
    添加资产('银行.余额', this.银行.可见存款());
    const 消息 = document.createElement('p');
    消息.setAttribute('role', 'status');
    消息.textContent = this.银行状态文案();
    const 上限提示 = document.createElement('p');
    上限提示.textContent = 取文本('银行.单笔上限提示').replace('{金额}', `$${存取参数.单笔上限.toLocaleString('en-US')}`);
    面板.append(标题, 资产列表, 消息, 上限提示);

    for (const [动作, 标题键] of [['deposit', '银行.存款'], ['withdraw', '银行.取款']] as const) {
      const 组 = document.createElement('section');
      const 组标题 = document.createElement('h4');
      组标题.textContent = 取文本(标题键);
      const 行 = document.createElement('div');
      for (const 档位 of 银行金额档位) {
        const 按钮 = document.createElement('button');
        按钮.type = 'button';
        按钮.tabIndex = -1;
        按钮.dataset.bankAction = 动作;
        按钮.dataset.bankTier = String(档位);
        按钮.addEventListener('click', () => {
          const 可用 = 动作 === 'deposit' ? this.银行.可见金额() : this.银行.可见存款();
          const 金额 = 计算银行档位金额(档位, 可用 ?? 0, 存取参数.单笔上限);
          if (!银行档位可用(金额, 可用 ?? 0)) return;
          this.执行银行操作(动作, 金额);
        });
        行.appendChild(按钮);
      }
      组.append(组标题, 行);
      面板.appendChild(组);
    }

    const 目标标签 = document.createElement('label');
    目标标签.textContent = 取文本('手机.银行.目标');
    const 目标输入 = document.createElement('input');
    目标输入.type = 'number';
    目标输入.min = '0';
    目标输入.max = '1000000000';
    目标输入.step = '100';
    let 已存目标 = 0;
    try { 已存目标 = Number(localStorage.getItem('leonida.bank.goal') || 0); } catch {}
    目标输入.value = String(Number.isFinite(已存目标) ? 已存目标 : 0);
    const 目标说明 = document.createElement('p');
    目标说明.textContent = 取文本('手机.银行.目标说明');
    const 保存目标 = document.createElement('button');
    保存目标.type = 'button';
    保存目标.textContent = 取文本('手机.银行.保存目标');
    保存目标.addEventListener('click', () => {
      const 金额 = Number(目标输入.value);
      if (!Number.isSafeInteger(金额) || 金额 < 0 || 金额 > 1000000000) { console.warn('手机.银行目标无效'); return; }
      try { localStorage.setItem('leonida.bank.goal', String(金额)); 目标说明.textContent = 取文本('手机.银行.目标说明'); } catch { 目标说明.textContent = 取文本('手机.分享失败'); }
    });
    const 刷新 = document.createElement('button');
    刷新.type = 'button';
    刷新.textContent = 取文本('手机.银行.刷新');
    刷新.addEventListener('click', () => {
      this.读取银行资产();
      this.渲染();
    });
    面板.append(目标标签, 目标输入, 目标说明, 保存目标, 刷新);
    body.appendChild(面板);
    this.同步银行按钮(面板);
  }
  private 同步银行按钮(面板: HTMLElement): void {
    const 状态 = this.银行.状态();
    for (const 按钮 of 面板.querySelectorAll<HTMLButtonElement>('[data-bank-action]')) {
      const 动作 = 按钮.dataset.bankAction === 'withdraw' ? 'withdraw' : 'deposit';
      const 档位 = (按钮.dataset.bankTier === '全部' ? '全部' : Number(按钮.dataset.bankTier)) as 银行金额档位;
      const 可用 = 动作 === 'deposit' ? this.银行.可见金额() : this.银行.可见存款();
      const 金额 = 计算银行档位金额(档位, 可用 ?? 0, 存取参数.单笔上限);
      按钮.textContent = `${动作 === 'deposit' ? 取文本('银行.存款按钮') : 取文本('银行.取款按钮')} $${金额.toLocaleString('en-US')}`;
      按钮.disabled = 状态 !== 'ready' || !银行档位可用(金额, 可用 ?? 0);
    }
  }
  private 执行银行操作(动作: 'deposit' | 'withdraw', 金额: number): void {
    const 客户端 = this.取世界客户端();
    const 成功 = 动作 === 'deposit' ? 客户端?.银行存款?.(金额) : 客户端?.银行取款?.(金额);
    this.银行操作结果 = 成功 === true ? '成功' : '失败';
    if (this.可见()) this.更新银行页面();
  }
  private 银行状态文案(): string {
    const 状态 = this.银行.状态();
    if (状态 === 'offline') return 取文本('手机.银行.离线');
    if (状态 === 'error') return 取文本('手机.银行.错误');
    if (this.银行操作结果 === '成功') return 取文本('银行.操作成功');
    if (this.银行操作结果 === '失败') return 取文本('银行.操作失败');
    return 取文本('手机.银行.ATM已连接');
  }

  private 取篮筐进度(): 篮筐进度 | null {
    const 进度 = this.取世界客户端()?.篮筐进度?.();
    return 进度 && typeof 进度 === 'object' ? 进度 : null;
  }

  private 取完成度(): 完成度明细 | null {
    const 明细 = this.取世界客户端()?.完成度?.();
    return 明细 && typeof 明细 === 'object' ? 明细 : null;
  }

  private 创建统计行(键: string, 标签: string, 值: unknown, 总行 = false): HTMLElement {
    const 行 = document.createElement('div');
    行.className = `phone-stat-row${总行 ? ' phone-stat-total' : ''}`;
    行.dataset.statKey = 键;
    const 名称 = document.createElement('span');
    名称.className = 'phone-stat-label';
    名称.textContent = 标签;
    const 轨道 = document.createElement('span');
    轨道.className = 'phone-stat-track';
    const 填充 = document.createElement('span');
    填充.className = 'phone-stat-fill';
    填充.style.width = `${完成度百分比(值)}%`;
    轨道.appendChild(填充);
    const 数值 = document.createElement('span');
    数值.className = 'phone-stat-value';
    数值.textContent = `${完成度百分比(值)}%`;
    行.append(名称, 轨道, 数值);
    return 行;
  }

  private 渲染统计(body: HTMLElement): void {
    const 明细 = this.取完成度();
    const 面板 = document.createElement('section');
    面板.className = 'phone-stats';
    const 标题 = document.createElement('h3');
    标题.textContent = 取文本或('统计.标题', '统计');
    const 总行 = this.创建统计行('总', 取文本或('统计.总', '总进度'), 明细?.总 ?? 0, true);
    const 列表 = document.createElement('div');
    列表.className = 'phone-stat-list';
    for (const 项目 of 统计项目) 列表.appendChild(this.创建统计行(项目.键, 取文本或(项目.标签键, 项目.键), 明细?.[项目.键] ?? 0));
    const 篮筐 = this.取篮筐进度();
    if (篮筐) {
      const 块 = document.createElement('section');
      块.className = 'phone-stats-basket';
      块.dataset.basketKey = '篮筐';
      const 行 = this.创建统计行('篮筐', 构建篮筐行(篮筐).文本, 篮筐.总数 ? 篮筐.已进数 / 篮筐.总数 : 0);
      const 状态文字 = document.createElement('p');
      状态文字.className = 'phone-stat-empty';
      状态文字.textContent = `${达标文本(构建篮筐行(篮筐))} · ${取文本('篮筐.派生说明')}`;
      块.append(行, 状态文字);
      面板.appendChild(块);
    }
    面板.append(标题, 总行, 列表);
    if (!明细) {
      const 状态块 = this.建状态块(this.数据状态(0), '统计.暂无', () => this.重连世界());
      if (状态块) 面板.appendChild(状态块);
    }
    body.appendChild(面板);
  }

  private 更新统计页面(): void {
    const 面板 = document.querySelector<HTMLElement>('#phone-content .phone-stats');
    if (!面板) return;
    const 明细 = this.取完成度();
    for (const 行 of 面板.querySelectorAll<HTMLElement>('[data-stat-key]')) {
      const 键 = 行.dataset.statKey as keyof 完成度明细 | '总' | undefined;
      const 值 = 键 && 明细 ? 明细[键] : 0;
      const 数值 = 行.querySelector<HTMLElement>('.phone-stat-value');
      const 填充 = 行.querySelector<HTMLElement>('.phone-stat-fill');
      if (数值) 数值.textContent = `${完成度百分比(值)}%`;
      if (填充) 填充.style.width = `${完成度百分比(值)}%`;
    }
  }

  private 渲染短视频(body: HTMLElement): void {
    const 播放器 = this.短视频 ??= new 短视频播放器(图文条目.length);
    const 区块 = document.createElement('section');
    区块.className = 'phone-shorts';
    区块.setAttribute('aria-label', 取文本('界面.短视频播放器'));
    const 标记 = document.createElement('strong');
    标记.className = 'phone-media-status';
    标记.textContent = 取文本('手机.短视频.本地派生');
    const 说明 = document.createElement('p');
    说明.textContent = 取文本('手机.短视频.降级说明');
    const 来源说明 = document.createElement('p');
    来源说明.textContent = 取文本('手机.短视频.说明');
    const 舞台 = document.createElement('figure');
    舞台.className = 'phone-shorts-stage';
    const 图 = document.createElement('img');
    图.className = 'phone-shorts-image';
    图.loading = 'lazy';
    图.addEventListener('error', () => {
      图.remove();
      const 错误 = document.createElement('p');
      错误.textContent = 取文本('手机.媒体加载失败');
      舞台.appendChild(错误);
    });
    const 字幕 = document.createElement('figcaption');
    const 标题 = document.createElement('h3');
    标题.className = 'phone-shorts-title';
    const 正文 = document.createElement('p');
    正文.className = 'phone-shorts-text';
    const 来源 = document.createElement('small');
    来源.className = 'phone-shorts-source';
    字幕.append(标题, 正文, 来源);
    舞台.append(图, 字幕);
    const 轨道 = document.createElement('div');
    轨道.className = 'phone-shorts-track';
    轨道.setAttribute('role', 'meter');
    轨道.setAttribute('aria-valuemin', '0');
    轨道.setAttribute('aria-valuemax', '100');
    轨道.setAttribute('aria-valuenow', '0');
    轨道.setAttribute('aria-label', 取文本('手机.短视频.当前帧'));
    const 填充 = document.createElement('span');
    填充.className = 'phone-shorts-fill';
    轨道.appendChild(填充);
    const 元 = document.createElement('div');
    元.className = 'phone-shorts-meta';
    const 序号 = document.createElement('span');
    序号.className = 'phone-shorts-index';
    元.appendChild(序号);
    const 控制 = document.createElement('div');
    控制.className = 'phone-shorts-controls';
    const 暂停 = document.createElement('button');
    暂停.type = 'button';
    暂停.className = 'phone-shorts-toggle';
    暂停.textContent = 取文本(播放器.播放中() ? '手机.短视频.暂停' : '手机.短视频.继续');
    暂停.setAttribute('aria-pressed', String(!播放器.播放中()));
    暂停.addEventListener('click', () => {
      const 在播 = 播放器.切换();
      暂停.textContent = 取文本(在播 ? '手机.短视频.暂停' : '手机.短视频.继续');
      暂停.setAttribute('aria-pressed', String(!在播));
      this.短视频上次毫秒 = performance.now();
    });
    const 上一帧 = document.createElement('button');
    上一帧.type = 'button';
    上一帧.textContent = 取文本('手机.短视频.上一帧');
    上一帧.addEventListener('click', () => { 播放器.上一帧(); 播放器.暂停(); this.更新短视频舞台(); });
    const 下一帧 = document.createElement('button');
    下一帧.type = 'button';
    下一帧.textContent = 取文本('手机.短视频.下一帧');
    下一帧.addEventListener('click', () => { 播放器.下一帧(); 播放器.暂停(); this.更新短视频舞台(); });
    控制.append(暂停, 上一帧, 下一帧);
    const 互动 = document.createElement('div');
    互动.className = 'phone-shorts-social';
    const 点赞 = document.createElement('button');
    点赞.type = 'button';
    点赞.className = 'phone-shorts-like';
    点赞.textContent = 取文本('手机.短视频.点赞');
    点赞.setAttribute('aria-pressed', 'false');
    点赞.addEventListener('click', () => {
      const 记录 = this.短视频互动记录(播放器.帧序号());
      记录.点赞 = !记录.点赞;
      点赞.setAttribute('aria-pressed', String(记录.点赞));
    });
    const 评论输入 = document.createElement('input');
    评论输入.type = 'text';
    评论输入.maxLength = 80;
    评论输入.placeholder = 取文本('手机.短视频.评论');
    评论输入.setAttribute('aria-label', 取文本('手机.短视频.评论'));
    const 发送 = document.createElement('button');
    发送.type = 'button';
    发送.textContent = 取文本('手机.短视频.发送');
    发送.addEventListener('click', () => {
      const 文本 = 评论输入.value.trim().slice(0, 80);
      if (!文本) return;
      const 记录 = this.短视频互动记录(播放器.帧序号());
      记录.评论.push(文本);
      评论输入.value = '';
      this.刷新短视频互动();
    });
    const 评论列表 = document.createElement('ul');
    评论列表.className = 'phone-shorts-comments';
    互动.append(点赞, 评论输入, 发送, 评论列表);
    const 素材标题 = document.createElement('p');
    素材标题.textContent = 取文本('手机.短视频.素材');
    const 列表 = document.createElement('ul');
    列表.className = 'phone-shorts-materials';
    for (const [索引, 条目] of 图文条目.entries()) {
      const 项 = document.createElement('li');
      项.dataset.frame = String(索引);
      const 按钮 = document.createElement('button');
      按钮.type = 'button';
      按钮.textContent = `${索引 + 1}. ${取文本(条目.标题键)} · ${取文本(条目.来源键)}`;
      按钮.addEventListener('click', () => { 播放器.跳转(索引); 播放器.暂停(); this.更新短视频舞台(); });
      项.appendChild(按钮);
      列表.appendChild(项);
    }
    区块.append(标记, 说明, 来源说明, 舞台, 轨道, 元, 控制, 互动, 素材标题, 列表);
    body.appendChild(区块);
    this.刷新短视频互动();
    this.更新短视频舞台();
    this.开始短视频();
  }

  private 短视频互动记录(帧: number): { 点赞: boolean; 评论: string[] } {
    const 已存 = this.短视频互动.get(帧);
    if (已存) return 已存;
    const 新建 = { 点赞: false, 评论: [] as string[] };
    this.短视频互动.set(帧, 新建);
    return 新建;
  }

  private 刷新短视频互动(): void {
    const 播放器 = this.短视频;
    if (!播放器) return;
    const 记录 = this.短视频互动记录(播放器.帧序号());
    const 按钮 = document.querySelector<HTMLButtonElement>('#phone-content .phone-shorts-like');
    if (按钮) 按钮.setAttribute('aria-pressed', String(记录.点赞));
    const 列表 = document.querySelector<HTMLUListElement>('#phone-content .phone-shorts-comments');
    if (!列表) return;
    列表.replaceChildren(...记录.评论.map(文本 => {
      const 项 = document.createElement('li');
      项.textContent = 文本;
      return 项;
    }));
  }

  private 开始短视频(): void {
    if (!this.短视频) this.短视频 = new 短视频播放器(图文条目.length);
    this.短视频上次毫秒 = performance.now();
    if (this.短视频定时器) return;
    this.短视频定时器 = window.setInterval(this.短视频循环, 200);
  }

  private 停止短视频(): void {
    if (!this.短视频定时器) return;
    clearInterval(this.短视频定时器);
    this.短视频定时器 = 0;
  }

  private 更新短视频进度(): void {
    const 播放器 = this.短视频;
    const 轨道 = document.querySelector<HTMLElement>('#phone-content .phone-shorts-track');
    if (播放器 && 轨道) {
      const 百分比 = Math.round(播放器.进度() * 100);
      轨道.setAttribute('aria-valuenow', String(百分比));
      轨道.setAttribute('aria-valuetext', `${百分比}%`);
      const 填充 = document.querySelector<HTMLElement>('#phone-content .phone-shorts-fill');
      if (填充) 填充.style.width = `${百分比}%`;
    }
    const 序号 = document.querySelector<HTMLElement>('#phone-content .phone-shorts-index');
    if (播放器 && 序号) 序号.textContent = 取文本('手机.短视频.进度').replace('{当前}', String(播放器.帧序号() + 1)).replace('{总数}', String(图文条目.length));
    const 按钮 = document.querySelector<HTMLButtonElement>('#phone-content .phone-shorts-toggle');
    if (播放器 && 按钮) 按钮.textContent = 取文本(播放器.播放中() ? '手机.短视频.暂停' : '手机.短视频.继续');
  }

  private 更新短视频舞台(): void {
    const 播放器 = this.短视频;
    if (!播放器) return;
    const 条目 = 图文条目[播放器.帧序号()];
    if (!条目) return;
    const 图 = document.querySelector<HTMLImageElement>('#phone-content .phone-shorts-image');
    if (图) { 图.src = `/${条目.图片}`; 图.alt = 取文本(条目.标题键); }
    const 标题 = document.querySelector<HTMLElement>('#phone-content .phone-shorts-title');
    if (标题) 标题.textContent = 取文本(条目.标题键);
    const 正文 = document.querySelector<HTMLElement>('#phone-content .phone-shorts-text');
    if (正文) 正文.textContent = 取文本(条目.正文键);
    const 来源 = document.querySelector<HTMLElement>('#phone-content .phone-shorts-source');
    if (来源) 来源.textContent = `${取文本('手机.短视频.当前帧')} · ${取文本(条目.来源键)}`;
    for (const 项 of document.querySelectorAll<HTMLElement>('#phone-content .phone-shorts-materials li')) 项.classList.toggle('active', 项.dataset.frame === String(播放器.帧序号()));
    this.刷新短视频互动();
    this.更新短视频进度();
  }

  private 取款机可用(): boolean {
    if (this.已暂停 || !this.最近取款机项) return false;
    for (const 编号 of ['entry-screen', 'auth-screen', 'phone-system', 'fullmap-modal', 'pause-panel', 'settings-panel', 'tutorial-panel', 'social-panel']) {
      const 节点 = document.getElementById(编号);
      if (节点 && !节点.classList.contains('hidden')) return false;
    }
    const 模式 = (window as { __game?: { controllerManager?: { activeMode?: string } } }).__game?.controllerManager?.activeMode;
    return 模式 === undefined || 模式 === 'person';
  }

  private 刷新取款机提示(): void {
    this.最近取款机项 = 最近取款机(this.位置);
    const 提示 = document.getElementById('atm-hint');
    if (!提示) return;
    const 项 = this.最近取款机项;
    if (!this.银行在线 || !项 || !this.取款机可用()) { 提示.classList.add('hidden'); return; }
    提示.textContent = 取文本('取款机.靠近').replace('{名称}', 取文本(项.点位.名称键));
    提示.setAttribute('aria-label', 提示.textContent);
    提示.classList.remove('hidden');
  }

  private 显示取款机提示(文案: string): void {
    const 提示 = document.getElementById('atm-hint');
    if (!提示) return;
    clearTimeout(this.取款机提示定时);
    提示.textContent = 文案;
    提示.setAttribute('aria-label', 文案);
    提示.classList.remove('hidden');
    this.取款机提示定时 = window.setTimeout(() => this.刷新取款机提示(), 2600);
  }

  private 打开取款机(): void {
    if (!this.最近取款机项) return;
    this.取款机打开 = true;
    this.取款机状态 = '就绪';
    this.取款机结果 = '';
    this.取款金额 = '';
    this.构建取款机面板();
    document.getElementById('atm-panel')?.classList.remove('hidden');
    window.dispatchEvent(new Event('leonida:atm-open'));
  }

  private 关闭取款机(状态: 取款机状态 = '就绪'): void {
    this.取款机打开 = false;
    this.取款金额 = '';
    this.待确认取款 = null;
    document.getElementById('atm-panel')?.classList.add('hidden');
    if (状态 === '离开') this.显示取款机提示(取文本('取款机.离开'));
    if (状态 === '离线') this.显示取款机提示(取文本('取款机.离线'));
    window.dispatchEvent(new Event('leonida:atm-close'));
  }

  private 构建取款机面板(): void {
    const 面板 = document.getElementById('atm-panel');
    if (!面板) return;
    面板.replaceChildren();
    const 卡片 = document.createElement('section');
    卡片.className = 'atm-card';
    const 头 = document.createElement('header');
    头.className = 'atm-head';
    const 标题 = document.createElement('h2');
    标题.textContent = 取文本('取款机.标题');
    const 关闭 = document.createElement('button');
    关闭.type = 'button';
    关闭.className = 'atm-close';
    关闭.textContent = 取文本('取款机.关闭');
    关闭.addEventListener('click', () => this.关闭取款机());
    头.append(标题, 关闭);
    const 地点 = document.createElement('p');
    地点.className = 'atm-place';
    const 资产 = document.createElement('dl');
    const 现金名 = document.createElement('dt');
    现金名.textContent = 取文本('银行.现金');
    const 现金值 = document.createElement('dd');
    现金值.dataset.atmCash = '';
    const 存款名 = document.createElement('dt');
    存款名.textContent = 取文本('银行.余额');
    const 存款值 = document.createElement('dd');
    存款值.dataset.atmBank = '';
    资产.append(现金名, 现金值, 存款名, 存款值);
    const 限额 = document.createElement('p');
    限额.className = 'atm-note';
    限额.textContent = `${取文本('银行.单笔上限提示').replace('{金额}', `$${存取参数.单笔上限.toLocaleString('en-US')}`)} · ${取文本('取款机.每分钟上限').replace('{金额}', `$${存取参数.窗口金额上限.toLocaleString('en-US')}`)}`;
    const 标签 = document.createElement('label');
    标签.textContent = 取文本('取款机.金额');
    const 输入 = document.createElement('input');
    输入.type = 'number';
    输入.min = '0';
    输入.max = String(存取参数.单笔上限);
    输入.step = '100';
    输入.value = this.取款金额;
    输入.dataset.atmAmount = '';
    输入.addEventListener('input', () => { this.取款金额 = 输入.value; });
    标签.appendChild(输入);
    const 档位 = document.createElement('div');
    档位.className = 'atm-tiers';
    for (const 值 of [100, 1000, 10000, '全部'] as const) {
      const 按钮 = document.createElement('button');
      按钮.type = 'button';
      按钮.textContent = 值 === '全部' ? 取文本('取款机.全部') : `$${值.toLocaleString('en-US')}`;
      按钮.addEventListener('click', () => {
        const 存款数 = this.银行.可见存款() ?? 0;
        const 金额 = 值 === '全部' ? Math.min(存款数, 存取参数.单笔上限) : 值;
        this.取款金额 = String(金额);
        输入.value = String(金额);
      });
      档位.appendChild(按钮);
    }
    const 状态 = document.createElement('p');
    状态.className = 'atm-status';
    状态.setAttribute('role', 'status');
    状态.dataset.atmStatus = '';
    const 提交 = document.createElement('button');
    提交.type = 'button';
    提交.className = 'atm-submit';
    提交.textContent = 取文本('取款机.确认');
    提交.addEventListener('click', () => this.提交取款());
    const 说明 = document.createElement('p');
    说明.className = 'atm-note';
    说明.textContent = 取文本('取款机.说明');
    卡片.append(头, 地点, 资产, 限额, 标签, 档位, 状态, 提交, 说明);
    面板.appendChild(卡片);
    this.更新取款机面板();
  }

  private 更新取款机面板(): void {
    const 面板 = document.getElementById('atm-panel');
    if (!面板) return;
    const 项 = this.最近取款机项;
    const 地点 = 面板.querySelector<HTMLElement>('.atm-place');
    if (地点) 地点.textContent = 项 ? `${取文本(项.点位.名称键)} · ${取文本('取款机.距离').replace('{距离}', 项.距离.toFixed(1))}` : 取文本('取款机.离开');
    const 现金 = 面板.querySelector<HTMLElement>('[data-atm-cash]');
    const 存款 = 面板.querySelector<HTMLElement>('[data-atm-bank]');
    const 现金数 = this.银行.可见金额();
    const 存款数 = this.银行.可见存款();
    if (现金) 现金.textContent = 现金数 === null ? '—' : `$${现金数.toLocaleString('en-US')}`;
    if (存款) 存款.textContent = 存款数 === null ? '—' : `$${存款数.toLocaleString('en-US')}`;
    const 状态 = 面板.querySelector<HTMLElement>('[data-atm-status]');
    if (状态) 状态.textContent = this.取款机文案();
    const 提交 = 面板.querySelector<HTMLButtonElement>('.atm-submit');
    if (提交) 提交.disabled = this.取款机状态 === '提交中' || this.银行.状态() !== 'ready';
  }

  private 取款机文案(): string {
    if (this.取款机状态 === '提交中') return 取文本('取款机.提交中');
    if (this.取款机状态 === '成功' || this.取款机状态 === '失败' || this.取款机状态 === '服务端拒绝') return this.取款机结果;
    if (this.取款机状态 === '金额无效' || this.取款机状态 === '单笔超限' || this.取款机状态 === '余额不足' || this.取款机状态 === '窗口超限') return this.取款机结果;
    if (this.取款机状态 === '离开') return 取文本('取款机.离开');
    if (this.取款机状态 === '离线') return 取文本('取款机.离线');
    return 取文本('取款机.就绪');
  }

  private 取款机问题文案(问题: 取款问题): string {
    if (问题 === '单笔超限') return 取文本('取款机.单笔超限').replace('{金额}', `$${存取参数.单笔上限.toLocaleString('en-US')}`);
    if (问题 === '余额不足') return 取文本('取款机.余额不足');
    if (问题 === '窗口超限') return 取文本('取款机.窗口超限');
    return 取文本('取款机.金额无效');
  }

  private 提交取款(): void {
    if (this.取款机状态 === '提交中') return;
    if (!this.最近取款机项) {
      this.取款机状态 = '离开';
      this.更新取款机面板();
      return;
    }
    const 金额 = Number(this.取款金额);
    const 存款 = this.银行.可见存款() ?? 0;
    const 检查 = 取款校验(金额, 存款, this.取款记录, Date.now());
    if (!检查.ok) {
      this.取款机状态 = 检查.问题;
      this.取款机结果 = this.取款机问题文案(检查.问题);
      this.更新取款机面板();
      return;
    }
    if (this.取世界客户端()?.银行取款?.(检查.金额) !== true) {
      this.取款机状态 = '失败';
      this.取款机结果 = 取文本('取款机.失败');
      this.更新取款机面板();
      return;
    }
    this.待确认取款 = { 金额: 检查.金额, 存款, 现金: this.银行.可见金额() ?? 0, 提交毫秒: Date.now() };
    this.取款机状态 = '提交中';
    this.更新取款机面板();
  }

  private 结算取款(资产: unknown): void {
    const 待 = this.待确认取款;
    if (!待) return;
    const 记录 = 资产 && typeof 资产 === 'object' ? 资产 as Record<string, unknown> : {};
    const 现金 = 记录.cash;
    const 存款 = 记录.bank;
    if (!Number.isSafeInteger(现金) || !Number.isSafeInteger(存款)) return;
    if (存款 === 待.存款 && 现金 === 待.现金) {
      if (Date.now() - 待.提交毫秒 >= 2000) {
        this.待确认取款 = null;
        this.取款机状态 = '失败';
        this.取款机结果 = 取文本('取款机.失败');
        this.更新取款机面板();
      }
      return;
    }
    if (存款 === 待.存款 - 待.金额 && 现金 === 待.现金 + 待.金额) {
      this.取款记录.push({ 时间: Date.now(), 金额: 待.金额 });
      this.待确认取款 = null;
      this.取款机状态 = '成功';
      this.取款机结果 = 取文本('取款机.成功').replace('{金额}', `$${待.金额.toLocaleString('en-US')}`);
    } else {
      this.待确认取款 = null;
      this.取款机状态 = '失败';
      this.取款机结果 = 取文本('取款机.失败');
    }
    this.更新取款机面板();
  }

  private 渲染音乐(body: HTMLElement): void {
    if (!this.音乐) this.音乐 = new 音乐播放器(body);
    else this.音乐.渲染();
    body.dataset.phoneMusic = 'ready';
  }

  private 更新银行页面(): void {
    if (this.页面栈.当前().应用 !== 'bank') return;
    const body = document.getElementById('phone-content');
    if (!body) return;
    const 面板 = body.querySelector<HTMLElement>('.phone-bank');
    if (!面板) return;
    const 状态 = this.银行.状态();
    面板.className = `phone-bank phone-state-${状态}`;
    const 金额 = 面板.querySelectorAll('dd');
    const 现金 = this.银行.可见金额();
    const 存款 = this.银行.可见存款();
    if (金额[0]) 金额[0].textContent = 现金 === null ? '—' : `$${现金.toLocaleString('en-US')}`;
    if (金额[1]) 金额[1].textContent = 存款 === null ? '—' : `$${存款.toLocaleString('en-US')}`;
    const 消息 = 面板.querySelector('[role="status"]');
    if (消息) 消息.textContent = this.银行状态文案();
    this.同步银行按钮(面板);
  }

  private 应用焦点(): void {
    const body = document.getElementById('phone-content');
    if (!body) return;
    const 按钮 = [...body.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
    this.焦点.设置数量(按钮.length);
    for (const 候选 of 按钮) {
     候选.classList.remove('phone-focused');
      候选.style.outline = '';
      候选.setAttribute('aria-current', 'false');
    }
    const 当前 = 按钮[this.焦点.当前()];
    if (!当前) return;
    当前.classList.add('phone-focused');
    当前.style.outline = '2px solid #fff';
    当前.style.outlineOffset = '2px';
    当前.setAttribute('aria-current', 'true');
    当前.focus({ preventScroll: true });
    当前.scrollIntoView({ block: 'nearest' });
  }

  private 已渲染页面 = '';
  private 相册错误 = false;
}
