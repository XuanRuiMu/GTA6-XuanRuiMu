import { 取文本, 订阅语言变更 } from '../locales/index.js';

export const 电台事件名 = 'leonida:radio';
export const 电台容器id = 'radio-bar';
export const 电台步进事件 = 'leonida:radio-step';
export const 电台选择事件 = 'leonida:radio-set';
export const 电台关闭事件 = 'leonida:radio-off';
export const 电台按键表 = Object.freeze({ 开关: 'KeyU', 上一台: 'BracketLeft', 下一台: 'BracketRight' });

export const 电台台数 = 5;

export const 电台文案键 = Object.freeze({
  标题: '电台.界面.标题',
  未开启: '电台.界面.未开启',
  上一台: '电台.界面.上一台',
  下一台: '电台.界面.下一台',
  关闭: '电台.界面.关闭',
  提示: '电台.界面.提示'
});

export const 电台流派键: Readonly<Record<string, string>> = Object.freeze({
  合成波: '电台.流派.合成波',
  嘻哈: '电台.流派.嘻哈',
  雷鬼: '电台.流派.雷鬼',
  摇滚: '电台.流派.摇滚',
  爵士: '电台.流派.爵士'
});

export const 电台界面参数 = Object.freeze({
  右距像素: 18,
  下距像素: 18,
  最小宽像素: 208,
  内边距像素: 10,
  间隙像素: 8,
  台标字号像素: 15,
  曲目字号像素: 12,
  按钮字像素: 14,
  按钮边像素: 30,
  圆角像素: 6,
  边框像素: 2,
  台数序号宽像素: 34,
  圆点像素: 6,
  圆点间隙像素: 4
});

export type 电台视图 = Readonly<{
  开启: boolean;
  编号: number;
  台标: string;
  曲目: string;
  流派: string;
}>;

export function 规范电台信息(详情: unknown): 电台视图 | null {
  if (!详情 || typeof 详情 !== 'object') return null;
  const 项 = 详情 as Record<string, unknown>;
  if (项.开启 !== true) return null;
  const 编号 = Number(项.编号);
  const 台标 = typeof 项.台标 === 'string' ? 项.台标 : '';
  const 曲目 = typeof 项.曲目 === 'string' ? 项.曲目 : '';
  const 流派 = typeof 项.流派 === 'string' ? 项.流派 : '';
  if (!Number.isFinite(编号) || !台标) return null;
  return Object.freeze({ 开启: true, 编号: Math.max(0, Math.floor(编号)), 台标, 曲目, 流派 });
}

export function 应显示电台(输入: { 驾驶载具: boolean; 手机音乐打开: boolean; 电台开启: boolean }): boolean {
  if (输入.电台开启 !== true) return false;
  return 输入.驾驶载具 === true || 输入.手机音乐打开 === true;
}

export function 电台流派文案(流派: string): string {
  const 键 = 电台流派键[流派];
  return 键 ? 取文本(键) : 流派;
}

export function 台数器文案(编号: number): string {
  const 序 = Math.max(0, Math.min(电台台数 - 1, Math.floor(Number(编号) || 0)));
  return `${序 + 1}/${电台台数}`;
}

const 样式 = `
#${电台容器id} {
  position: fixed;
  right: calc(${电台界面参数.右距像素}px + env(safe-area-inset-right));
  bottom: calc(${电台界面参数.下距像素}px + env(safe-area-inset-bottom));
  z-index: 24;
  display: grid;
  grid-template-columns: 1fr auto;
  gap: ${电台界面参数.间隙像素}px;
  align-items: center;
  min-width: ${电台界面参数.最小宽像素}px;
  padding: ${电台界面参数.内边距像素}px;
  border-top: ${电台界面参数.边框像素}px solid var(--vice-pink);
  border-radius: ${电台界面参数.圆角像素}px;
  background: var(--vice-panel);
  color: var(--外观-字-01);
  box-shadow: 0 18px 48px var(--外观-影-04);
  font: inherit;
  user-select: none;
}
#${电台容器id}.hidden { display: none; }
#${电台容器id} .radio-main { display: grid; gap: 2px; min-width: 0; }
#${电台容器id} .radio-title { font-size: ${电台界面参数.台标字号像素}px; font-weight: 800; letter-spacing: .04em; color: var(--vice-cyan); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#${电台容器id} .radio-track { font-size: ${电台界面参数.曲目字号像素}px; color: var(--外观-字-16); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#${电台容器id} .radio-meta { display: flex; gap: ${电台界面参数.圆点间隙像素}px; align-items: center; font-size: ${电台界面参数.曲目字号像素}px; color: var(--外观-字-16); }
#${电台容器id} .radio-dot { width: ${电台界面参数.圆点像素}px; height: ${电台界面参数.圆点像素}px; border-radius: 50%; background: var(--外观-线-03); }
#${电台容器id} .radio-dot.on { background: var(--vice-pink); }
#${电台容器id} .radio-count { min-width: ${电台界面参数.台数序号宽像素}px; text-align: right; font-variant-numeric: tabular-nums; }
#${电台容器id} .radio-buttons { display: flex; gap: ${电台界面参数.间隙像素}px; }
#${电台容器id} .radio-buttons button {
  min-width: ${电台界面参数.按钮边像素}px;
  min-height: ${电台界面参数.按钮边像素}px;
  font-size: ${电台界面参数.按钮字像素}px;
  font-weight: 800;
  border: 1px solid var(--外观-线-03);
  background: var(--外观-面-74);
  color: var(--外观-字-100);
}
#${电台容器id} .radio-buttons button:hover { border-color: var(--vice-cyan); color: var(--vice-cyan); }
`;

export type 电台界面选项 = {
  文档?: Document;
  窗口?: Window;
  驾驶载具?: () => boolean;
  手机音乐打开?: () => boolean;
};

export class 电台界面 {
  private readonly 文档: Document | undefined;
  private readonly 窗口: Window | undefined;
  private readonly 驾驶载具: () => boolean;
  private readonly 手机音乐打开: () => boolean;
  private 根: HTMLElement | null = null;
  private 台标节点: HTMLElement | null = null;
  private 曲目节点: HTMLElement | null = null;
  private 流派节点: HTMLElement | null = null;
  private 计数节点: HTMLElement | null = null;
  private 视图: 电台视图 | null = null;
  private 取消监听: Array<() => void> = [];
  private 取消语言: (() => void) | null = null;

  constructor(选项: 电台界面选项 = {}) {
    this.文档 = 选项.文档 ?? (typeof document === 'undefined' ? undefined : document);
    this.窗口 = 选项.窗口 ?? (typeof window === 'undefined' ? undefined : window);
    this.驾驶载具 = 选项.驾驶载具 ?? (() => false);
    this.手机音乐打开 = 选项.手机音乐打开 ?? (() => false);
    if (!this.文档) return;
    this.挂载();
    this.安装事件();
  }

  private 挂载(): void {
    const 文档 = this.文档;
    if (!文档) return;
    if (!文档.getElementById('radio-bar-style')) {
      const 样式节点 = 文档.createElement('style');
      样式节点.id = 'radio-bar-style';
      样式节点.textContent = 样式;
      文档.head.appendChild(样式节点);
    }
    const 根 = 文档.getElementById(电台容器id) ?? 文档.createElement('section');
    根.id = 电台容器id;
    根.className = 'hidden';
    根.setAttribute('role', 'group');
    根.setAttribute('aria-label', 取文本(电台文案键.标题));
    if (!根.isConnected) 文档.body.appendChild(根);

    const 主体 = 文档.createElement('div');
    主体.className = 'radio-main';
    const 台标 = 文档.createElement('div');
    台标.className = 'radio-title';
    const 曲目 = 文档.createElement('div');
    曲目.className = 'radio-track';
    const 元信息 = 文档.createElement('div');
    元信息.className = 'radio-meta';
    元信息.appendChild(文档.createElement('span')).className = 'radio-dot';
    const 流派 = 文档.createElement('span');
    元信息.appendChild(流派);
    const 计数 = 文档.createElement('span');
    计数.className = 'radio-count';
    元信息.appendChild(计数);
    主体.append(台标, 曲目, 元信息);

    const 按钮组 = 文档.createElement('div');
    按钮组.className = 'radio-buttons';
    按钮组.append(
      this.造按钮(取文本(电台文案键.上一台), '‹', () => this.派发(电台步进事件, -1)),
      this.造按钮(取文本(电台文案键.下一台), '›', () => this.派发(电台步进事件, 1)),
      this.造按钮(取文本(电台文案键.关闭), '×', () => this.派发(电台关闭事件, null))
    );
    根.replaceChildren(主体, 按钮组);

    this.根 = 根 as HTMLElement;
    this.台标节点 = 台标;
    this.曲目节点 = 曲目;
    this.流派节点 = 流派;
    this.计数节点 = 计数;
    this.取消语言 = 订阅语言变更(() => this.应用文案());
  }

  private 造按钮(标签: string, 文字: string, 点击: () => void): HTMLButtonElement {
    const 按钮 = this.文档!.createElement('button');
    按钮.type = 'button';
    按钮.textContent = 文字;
    按钮.setAttribute('aria-label', 标签);
    按钮.title = 标签;
    按钮.addEventListener('click', (事件) => {
      事件.preventDefault();
      事件.stopPropagation();
      点击();
    });
    return 按钮;
  }

  private 应用文案(): void {
    if (!this.根) return;
    this.根.setAttribute('aria-label', 取文本(电台文案键.标题));
    const 按钮 = Array.from(this.根.querySelectorAll('button'));
    const 键 = [电台文案键.上一台, 电台文案键.下一台, 电台文案键.关闭];
    按钮.forEach((项, 序) => {
      const 标签 = 取文本(键[序]);
      项.setAttribute('aria-label', 标签);
      项.title = 标签;
    });
    this.刷新();
  }

  private 派发(事件名: string, 详情: unknown): void {
    if (!this.窗口) return;
    this.窗口.dispatchEvent(new CustomEvent(事件名, { detail: 详情 }));
  }

  private 安装事件(): void {
    if (!this.窗口) return;
    const 处理 = (事件: Event) => {
      this.视图 = 规范电台信息((事件 as CustomEvent).detail);
      if (!this.视图) this.隐藏();
      else this.刷新();
    };
    窗口监听(this.窗口, 电台事件名, 处理, this.取消监听);
    const 键处理 = (事件: Event) => {
      if ((事件 as KeyboardEvent).code !== 电台按键表.开关) return;
      const 目标 = 事件.target as { tagName?: string; closest?: (选择器: string) => unknown } | null;
      if (目标 && (目标.tagName === 'INPUT' || 目标.tagName === 'TEXTAREA' || 目标.tagName === 'SELECT')) return;
      if (目标?.closest?.('[data-phone-app]')) return;
      if (this.视图) this.派发(电台关闭事件, null);
      else if (this.驾驶载具() || this.手机音乐打开()) this.派发(电台选择事件, 0);
      else return;
      事件.preventDefault?.();
    };
    窗口监听(this.窗口, 'keydown', 键处理, this.取消监听);
  }

  每帧(): void {
    if (!this.视图) {
      this.隐藏();
      return;
    }
    const 显示 = 应显示电台({ 驾驶载具: this.驾驶载具(), 手机音乐打开: this.手机音乐打开(), 电台开启: true });
    this.根?.classList.toggle('hidden', !显示);
  }

  隐藏(): void {
    this.根?.classList.add('hidden');
  }

  private 刷新(): void {
    const 视图 = this.视图;
    if (!视图) return this.隐藏();
    if (this.台标节点) this.台标节点.textContent = 视图.台标;
    if (this.曲目节点) this.曲目节点.textContent = 视图.曲目 || 取文本(电台文案键.未开启);
    if (this.流派节点) this.流派节点.textContent = 电台流派文案(视图.流派);
    if (this.计数节点) this.计数节点.textContent = 台数器文案(视图.编号);
    this.每帧();
  }

  当前视图(): 电台视图 | null {
    return this.视图;
  }

  销毁(): void {
    for (const 取消 of this.取消监听) 取消();
    this.取消监听 = [];
    this.取消语言?.();
    this.取消语言 = null;
    this.根?.remove();
    this.根 = null;
  }
}

function 窗口监听(窗口: Window, 事件名: string, 处理: EventListener, 收集: Array<() => void>): void {
  窗口.addEventListener(事件名, 处理);
  收集.push(() => 窗口.removeEventListener(事件名, 处理));
}
