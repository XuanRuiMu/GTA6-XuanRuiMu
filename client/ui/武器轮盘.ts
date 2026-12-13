import { 取文本 } from '../locales/index.js';
import {
  武器表,
  是武器编号,
  规范携行,
  长枪可见性,
  储物武器,
  替换携行,
  装上携行,
  武器携行类别表,
  type 武器编号,
  type 武器携行类别,
  type 携行配置,
  type 长枪可见项
} from '../../shared/domain/武器定义.js';
import {
  轮盘页签表,
  轮盘参数,
  轮盘槽位类别表,
  固定槽位,
  方向转槽位,
  应取消选择,
  角度弧度,
  武器弹药显示,
  type 轮盘页签
} from '../../shared/domain/轮盘几何.js';

export const 轮盘容器id = 'weapon-wheel';
export const 轮盘半径比例 = 0.62;
export const 轮盘时间缩放事件 = 'leonida:time-scale';

export type 武器槽数据 = { magazine?: unknown; reserve?: unknown };

export type 轮盘槽视图 = {
  索引: number;
  类别: 武器携行类别;
  武器: 武器编号 | null;
  名称: string;
  拥有: boolean;
  弹匣: string;
  备弹: string;
  后备: number;
  选中: boolean;
  方位: { 横: number; 纵: number };
};

export type 轮盘视图 = {
  页签: 轮盘页签;
  页签列表: readonly string[];
  页签序: number;
  槽位: 轮盘槽视图[];
  选中: number;
  中心名称: string;
  中心弹匣: string;
  携行: 携行配置;
  长枪: 长枪可见项[];
  后备: 武器编号[];
};

const 类别图标: Readonly<Record<武器携行类别, string>> = Object.freeze({
  空手: '<path d="M8 12V6.5a1.5 1.5 0 0 1 3 0V11m0-4.5a1.5 1.5 0 0 1 3 0V11m0-3.5a1.5 1.5 0 0 1 3 0V14a6 6 0 0 1-6 6h-1a6 6 0 0 1-5.2-3l-2.3-4a1.6 1.6 0 0 1 2.7-1.7L8 14"/>',
  手枪: '<path d="M3 7h13v5h-3l-2 5H7l1-5H3z"/><path d="M16 8h4v3h-4z"/>',
  长枪: '<path d="M2 10h15v3h-4l-2 4h-2l1-4H9l-1 4H6l1-4H2z"/><path d="M17 10h4v3h-4z"/>',
  近战: '<path d="M4 18l9-12 3 2-8 12z"/><path d="M3 16l4 3-2 2-4-3z"/>',
  爆炸物: '<circle cx="11" cy="13" r="5"/><path d="M11 8V5h4M15 5l2-2"/>',
  装备: '<circle cx="7" cy="14" r="3"/><circle cx="17" cy="14" r="3"/><path d="M10 13h4M12 11v-4"/>'
});

function 图标标记(类别: 武器携行类别): string {
  return `<svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${类别图标[类别]}</svg>`;
}

function 槽位名称(武器: string | null): string {
  if (武器 === 'fists') return 取文本('战斗.轮盘.空手');
  if (武器 && 是武器编号(武器)) return 取文本(武器表[武器].nameKey);
  return '';
}

export function 构建轮盘视图(输入: {
  页签?: unknown;
  拥有表: Record<string, unknown>;
  武器数据?: Record<string, 武器槽数据 | undefined>;
  当前武器?: unknown;
  选中索引?: number | null;
  携行?: unknown;
}): 轮盘视图 {
  const 当前 = typeof 输入.当前武器 === 'string' && 是武器编号(输入.当前武器) ? 输入.当前武器 : null;
  const 携行 = 规范携行(输入.拥有表, 输入.携行, 当前 ?? undefined);
  const 后备 = 储物武器(输入.拥有表, 携行);
  const 原始槽位 = 固定槽位(携行);
  const 自动选中 = 当前 ? 原始槽位.find(项 => 项.武器 === 当前)?.索引 ?? -1 : -1;
  const 兜底选中 = 原始槽位.find(项 => 项.武器)?.索引 ?? -1;
  const 指定 = typeof 输入.选中索引 === 'number' && Number.isFinite(输入.选中索引) && 输入.选中索引 >= 0
    ? Math.min(轮盘参数.槽位数 - 1, Math.floor(输入.选中索引))
    : -1;
  const 有武器 = (索引: number) => 索引 >= 0 && Boolean(原始槽位[索引]?.武器);
  const 选中 = [指定, 自动选中, 兜底选中].find(有武器) ?? -1;
  const 武器数据 = 输入.武器数据 ?? {};
  const 槽位 = 原始槽位.map(项 => {
    const 武器 = 项.武器;
    const 弹药 = 武器弹药显示(武器, 武器数据);
    const 方位 = { 横: Math.cos(角度弧度(项.索引)), 纵: Math.sin(角度弧度(项.索引)) };
    return {
      索引: 项.索引,
      类别: 项.类别,
      武器,
      名称: 槽位名称(武器),
      拥有: Boolean(武器),
      弹匣: 弹药.显示 ? 弹药.主 : '',
      备弹: 弹药.显示 ? 弹药.副 : '',
      后备: 后备.filter(编号 => 武器携行类别表[编号] === 项.类别).length,
      选中: 项.索引 === 选中,
      方位
    };
  });
  const 当前弹药 = 当前 ? 武器弹药显示(当前, 武器数据) : { 主: '', 副: '', 显示: false };
  return {
    页签: '武器',
    页签列表: 轮盘页签表,
    页签序: 0,
    槽位,
    选中,
    中心名称: 当前 ? 槽位名称(当前) : 取文本('战斗.轮盘.空手'),
    中心弹匣: 当前弹药.显示 ? `${当前弹药.主} ${当前弹药.副}` : '',
    携行,
    长枪: 长枪可见性(携行, 当前),
    后备
  };
}

type 轮盘回调 = {
  选择?(武器: string, 携行?: 携行配置): void;
  取消?(): void;
  可见性?(长枪: readonly 长枪可见项[]): void;
  换装?(请求: 换装请求): void;
};

export type 换装请求 = { 类别: 武器携行类别; 旧武器: 武器编号 | null; 新武器: 武器编号 };

type 槽节点 = { 根: HTMLElement; 图标: HTMLElement; 名称: HTMLElement; 弹药: HTMLElement; 后备: HTMLElement };

export class 武器轮盘 {
  private 根: HTMLElement | null = null;
  private 环: HTMLElement | null = null;
  private 中心名称: HTMLElement | null = null;
  private 中心弹匣: HTMLElement | null = null;
  private 槽节点 = new Map<number, 槽节点>();
  private 回调: 轮盘回调 = {};
  private 视图: 轮盘视图 | null = null;
  private 半径 = 0;
  private 指针起点: { x: number; y: number } | null = null;
  private 指针当前: { x: number; y: number } | null = null;
  private 取消中 = false;
  private 手柄循环 = 0;
  private 上次手柄方向 = -1;
  private 上次手柄键 = new Map<number, boolean>();
  private 打开中 = false;
  private 上次长枪签名 = '';
  private 上次时间缩放: number | null = null;
  private 携行覆盖: 携行配置 | undefined = undefined;

  constructor(回调: 轮盘回调 = {}) {
    this.回调 = 回调;
  }

  可见(): boolean {
    return this.打开中;
  }

  当前选中(): number {
    return this.视图?.选中 ?? -1;
  }

  当前页签(): 轮盘页签 {
    return '武器';
  }

  挂载(): HTMLElement | null {
    if (typeof document === 'undefined' || !document.body) return null;
    if (this.根 && this.根.isConnected) return this.根;
    const 根 = document.getElementById(轮盘容器id) ?? document.createElement('section');
    根.id = 轮盘容器id;
    if (!(根 instanceof HTMLElement)) return null;
    根.className = 'weapon-wheel leonida-wheel hidden';
    根.hidden = true;
    根.setAttribute('role', 'dialog');
    根.setAttribute('aria-label', 取文本('战斗.轮盘'));
    根.replaceChildren();
    根.style.cssText = `position:fixed;inset:0;z-index:40;display:none;place-items:center;background:var(--外观-面-19);font-family:'Barlow Condensed','Inter',system-ui,sans-serif;color:var(--外观-字-01);touch-action:none;overscroll-behavior:none;user-select:none;`;
    const 环 = document.createElement('div');
    环.className = 'leonida-wheel-ring';
    环.style.cssText = `position:relative;width:min(88vmin,620px);height:min(88vmin,620px);border-radius:50%;background:radial-gradient(circle at 50% 50%,var(--外观-面-26),var(--外观-面-30));border:1px solid var(--外观-线-51);box-shadow:0 24px 80px var(--外观-影-04),inset 0 0 60px var(--外观-影-03);`;
    const 中心 = document.createElement('div');
    中心.className = 'leonida-wheel-center';
    中心.style.cssText = `position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:grid;justify-items:center;gap:5px;min-width:clamp(96px,22vmin,152px);padding:clamp(8px,1.6vmin,14px) clamp(10px,2.2vmin,18px);border-radius:16px;background:var(--外观-面-65);border:1px solid var(--外观-线-99);text-align:center;`;
    const 中心名称 = document.createElement('span');
    中心名称.dataset.wheelCenter = '1';
    中心名称.style.cssText = 'font-size:clamp(15px,2.4vmin,20px);font-weight:800;letter-spacing:.04em;line-height:1.1;';
    const 中心弹匣 = document.createElement('span');
    中心弹匣.dataset.wheelAmmo = '1';
    中心弹匣.style.cssText = 'font-size:clamp(11px,1.6vmin,13px);font-variant-numeric:tabular-nums;color:var(--外观-字-21);';
    中心.append(中心名称, 中心弹匣);
    环.appendChild(中心);
    for (let 索引 = 0; 索引 < 轮盘参数.槽位数; 索引++) {
      const 类别 = 轮盘槽位类别表[索引];
      const 项 = document.createElement('div');
      项.className = 'leonida-wheel-slot';
      项.dataset.slot = String(索引);
      项.dataset.category = 类别;
      项.dataset.owned = '0';
      项.dataset.active = '0';
      项.style.cssText = `position:absolute;left:50%;top:50%;display:grid;justify-items:center;align-content:center;gap:3px;width:clamp(68px,15vmin,106px);min-height:clamp(58px,13vmin,78px);padding:clamp(5px,1.2vmin,8px) 6px clamp(4px,1vmin,7px);border-radius:12px;background:var(--外观-面-64);border:2px solid var(--外观-线-51);transform:translate(-50%,-50%);transition:transform ${轮盘参数.弹簧毫秒}ms cubic-bezier(.22,1.4,.36,1),border-color .12s,box-shadow .12s,background .12s;text-align:center;`;
      const 图标 = document.createElement('span');
      图标.dataset.wheelIcon = '1';
      图标.style.cssText = 'display:grid;place-items:center;width:clamp(22px,3.6vmin,32px);height:clamp(22px,3.6vmin,32px);color:var(--外观-字-21);';
      图标.innerHTML = 图标标记(类别);
      const 名称 = document.createElement('span');
      名称.dataset.wheelName = '1';
      名称.style.cssText = 'font-size:clamp(11px,1.7vmin,14px);font-weight:700;letter-spacing:.02em;white-space:nowrap;line-height:1.1;';
      const 弹药 = document.createElement('span');
      弹药.dataset.wheelSlotAmmo = '1';
      弹药.style.cssText = 'font-size:clamp(9px,1.3vmin,11px);font-variant-numeric:tabular-nums;color:var(--外观-字-20);line-height:1;';
      const 后备 = document.createElement('span');
      后备.dataset.wheelBackup = '1';
      后备.style.cssText = 'position:absolute;right:-5px;top:-6px;display:none;padding:0 5px;border-radius:999px;background:var(--外观-面-65);border:1px solid var(--外观-线-43);color:var(--外观-字-01);font-size:10px;font-weight:800;line-height:1.5;';
      项.append(图标, 名称, 弹药, 后备);
      环.appendChild(项);
      this.槽节点.set(索引, { 根: 项, 图标, 名称, 弹药, 后备 });
    }
    根.appendChild(环);
    if (!根.isConnected) document.body.appendChild(根);
    this.根 = 根;
    this.环 = 环;
    this.中心名称 = 中心名称;
    this.中心弹匣 = 中心弹匣;
    根.addEventListener('pointerdown', this.指针按下);
    根.addEventListener('pointermove', this.指针移动);
    根.addEventListener('pointerup', this.指针松开);
    根.addEventListener('pointercancel', this.指针松开);
    return 根;
  }

  打开(数据: Parameters<typeof 构建轮盘视图>[0]): void {
    if (数据.携行 !== undefined) this.携行覆盖 = undefined;
    const 根 = this.挂载();
    if (!根) return;
    this.打开中 = true;
    this.取消中 = false;
    this.指针起点 = null;
    this.指针当前 = null;
    this.数据源 = 数据;
    根.hidden = false;
    根.classList.remove('hidden');
    根.style.display = 'grid';
    this.绑定窗口();
    this.测量();
    this.刷新(数据);
    this.减速();
    this.启动手柄();
  }

  刷新(数据: Parameters<typeof 构建轮盘视图>[0]): void {
    this.数据源 = 数据;
    const 视图 = 构建轮盘视图(this.有效数据(数据));
    this.视图 = 视图;
    for (const 槽 of 视图.槽位) {
      const 节点 = this.槽节点.get(槽.索引);
      if (!节点) continue;
      const 活动 = 槽.选中 && !this.取消中;
      节点.名称.textContent = 槽.拥有 ? 槽.名称 : '';
      节点.弹药.textContent = 槽.拥有 && 槽.弹匣 ? `${槽.弹匣} ${槽.备弹}` : '';
      节点.图标.style.opacity = 槽.拥有 ? '1' : '0.24';
      节点.后备.textContent = 槽.后备 > 0 ? `+${槽.后备}` : '';
      节点.后备.style.display = 槽.后备 > 0 ? 'block' : 'none';
      const 后备模板 = 取文本('战斗.轮盘.后备');
      if (槽.后备 > 0 && 后备模板 !== '战斗.轮盘.后备') {
        const 文案 = 后备模板.replace('{n}', String(槽.后备));
        节点.后备.setAttribute('title', 文案);
        节点.后备.setAttribute('aria-label', 文案);
      } else {
        节点.后备.removeAttribute('title');
        节点.后备.removeAttribute('aria-label');
      }
      节点.根.dataset.weapon = 槽.武器 ?? '';
      节点.根.dataset.owned = 槽.拥有 ? '1' : '0';
      节点.根.dataset.category = 槽.类别;
      节点.根.dataset.active = 活动 ? '1' : '0';
      节点.根.dataset.empty = 槽.拥有 ? '0' : '1';
      节点.根.setAttribute('aria-disabled', 槽.拥有 ? 'false' : 'true');
      节点.根.setAttribute('title', 槽.拥有 ? 槽.名称 : 取文本('战斗.轮盘.未拥有'));
      if (槽.拥有) 节点.根.setAttribute('aria-label', 槽.名称);
      else 节点.根.setAttribute('aria-label', 取文本('战斗.轮盘.未拥有'));
      节点.根.style.opacity = 槽.拥有 ? '1' : '0.55';
      节点.根.style.cursor = 槽.拥有 ? 'pointer' : 'default';
      节点.根.style.borderStyle = 槽.拥有 ? 'solid' : 'dashed';
      节点.根.style.borderColor = 活动 ? 'var(--外观-线-43)' : 'var(--外观-线-51)';
      节点.根.style.background = 活动 ? 'var(--外观-面-65)' : 'var(--外观-面-64)';
      节点.根.style.boxShadow = 活动 ? '0 0 0 3px var(--外观-影-30),0 12px 30px var(--外观-影-30)' : 'none';
      const 半径 = this.半径 * 轮盘半径比例;
      const 缩放 = 活动 ? 1.06 : 1;
      节点.根.style.transform = `translate(-50%,-50%) translate(${槽.方位.横 * 半径}px,${槽.方位.纵 * 半径}px) scale(${缩放})`;
    }
    if (this.中心名称) this.中心名称.textContent = 视图.中心名称;
    if (this.中心弹匣) this.中心弹匣.textContent = 视图.中心弹匣;
    const 签名 = 视图.长枪.map(项 => `${项.武器}:${项.位置}`).join('|');
    if (签名 !== this.上次长枪签名) {
      this.上次长枪签名 = 签名;
      this.回调.可见性?.(视图.长枪);
    }
  }

  private 有效数据(数据: Parameters<typeof 构建轮盘视图>[0]): Parameters<typeof 构建轮盘视图>[0] {
    if (数据.携行 !== undefined || this.携行覆盖 === undefined) return 数据;
    return { ...数据, 携行: this.携行覆盖 };
  }

  private 当前携行(): 携行配置 {
    return this.视图?.携行 ?? 规范携行(this.数据源.拥有表, this.数据源.携行 ?? this.携行覆盖, this.数据源.当前武器);
  }

  选中武器(): string | null {
    const 视图 = this.视图;
    if (!视图 || this.取消中) return null;
    const 槽 = 视图.槽位.find(项 => 项.索引 === 视图.选中);
    if (!槽 || !槽.拥有 || !槽.武器) return null;
    return 槽.武器;
  }

  循环后备(): boolean {
    const 视图 = this.视图;
    if (!视图 || 视图.后备.length === 0) return false;
    const 选中槽 = 视图.槽位.find(项 => 项.索引 === 视图.选中) ?? null;
    let 类别: 武器携行类别 = 选中槽?.类别 ?? 武器携行类别表[视图.后备[0]];
    let 候选 = 视图.后备.filter(编号 => 武器携行类别表[编号] === 类别);
    if (候选.length === 0) {
      类别 = 武器携行类别表[视图.后备[0]];
      候选 = 视图.后备.filter(编号 => 武器携行类别表[编号] === 类别);
    }
    const 槽 = 视图.槽位.find(项 => 项.类别 === 类别 && 项.选中) ?? 视图.槽位.find(项 => 项.类别 === 类别);
    if (!槽 || 候选.length === 0) return false;
    const 旧武器 = 槽.武器;
    if (this.回调.换装) {
      this.回调.换装({ 类别, 旧武器, 新武器: 候选[0] });
      return true;
    }
    let 配置 = this.当前携行();
    if (槽.武器) {
      const 替换 = 替换携行(this.数据源.拥有表, 配置, 槽.武器, 候选[0]);
      if (!替换.ok) return false;
      配置 = 替换.携行;
    } else {
      const 装上 = 装上携行(this.数据源.拥有表, 配置, 候选[0]);
      if (!装上.ok) return false;
      配置 = 装上.携行;
    }
    this.携行覆盖 = 配置;
    this.刷新({ ...this.数据源, 携行: 配置, 选中索引: 槽.索引 });
    return true;
  }

  确认(): void {
    try {
      const 武器 = this.选中武器();
      if (武器) this.回调.选择?.(武器, this.当前携行());
      else this.回调.取消?.();
    } finally {
      this.关闭();
    }
  }

  取消(): void {
    try {
      this.回调.取消?.();
    } finally {
      this.关闭();
    }
  }

  关闭(): void {
    if (!this.根) return;
    this.解绑窗口();
    this.打开中 = false;
    this.根.hidden = true;
    this.根.classList.add('hidden');
    this.根.style.display = 'none';
    this.取消中 = false;
    this.指针起点 = null;
    this.指针当前 = null;
    this.恢复时间();
    this.停止手柄();
    if (this.上次长枪签名 !== '') {
      this.上次长枪签名 = '';
      this.回调.可见性?.([]);
    }
  }

  private 数据源: Parameters<typeof 构建轮盘视图>[0] = { 页签: '武器', 拥有表: {} };

  private 测量(): void {
    if (!this.环) return;
    const 尺寸 = this.环.getBoundingClientRect();
    this.半径 = Math.max(60, Math.min(尺寸.width, 尺寸.height) / 2);
  }

  private readonly 失焦 = () => {
    if (this.打开中) this.取消();
  };

  private readonly 重测 = () => {
    this.测量();
    if (this.视图) this.刷新(this.数据源);
  };

  private 绑定窗口(): void {
    if (typeof window === 'undefined') return;
    window.removeEventListener('blur', this.失焦);
    window.removeEventListener('pagehide', this.失焦);
    window.removeEventListener('resize', this.重测);
    window.addEventListener('blur', this.失焦);
    window.addEventListener('pagehide', this.失焦);
    window.addEventListener('resize', this.重测);
  }

  private 解绑窗口(): void {
    if (typeof window === 'undefined') return;
    window.removeEventListener('blur', this.失焦);
    window.removeEventListener('pagehide', this.失焦);
    window.removeEventListener('resize', this.重测);
  }

  private 指针按下 = (事件: PointerEvent) => {
    if (!this.打开中) return;
    事件.preventDefault?.();
    const 根 = this.根;
    if (!根) return;
    const 框 = 根.getBoundingClientRect();
    this.指针起点 = { x: 事件.clientX - (框.left + 框.width / 2), y: 事件.clientY - (框.top + 框.height / 2) };
    this.指针当前 = this.指针起点;
    this.测量();
  };

  private 指针移动 = (事件: PointerEvent) => {
    if (!this.打开中 || !this.指针起点) return;
    const 根 = this.根;
    if (!根) return;
    const 框 = 根.getBoundingClientRect();
    this.指针当前 = { x: 事件.clientX - (框.left + 框.width / 2), y: 事件.clientY - (框.top + 框.height / 2) };
    this.应用方向(this.指针当前);
  };

  private 指针松开 = () => {
    if (!this.打开中) return;
    const 指针 = this.指针当前 ?? this.指针起点;
    if (!指针) return;
    if (应取消选择(this.向量(指针), this.半径) || this.指针比例(指针) < 0.06) {
      this.取消();
      return;
    }
    this.确认();
  };

  private 指针比例(指针: { x: number; y: number }): number {
    return this.半径 > 0 ? Math.hypot(指针.x, 指针.y) / this.半径 : 0;
  }

  private 向量(指针: { x: number; y: number }): { 横: number; 纵: number } {
    return { 横: 指针.x, 纵: 指针.y };
  }

  应用方向(指针: { x: number; y: number }): void {
    if (!this.视图) return;
    if (应取消选择(this.向量(指针), this.半径)) {
      if (!this.取消中) {
        this.取消中 = true;
        this.刷新(this.数据源);
      }
      return;
    }
    if (this.取消中) {
      this.取消中 = false;
      this.刷新(this.数据源);
    }
    const 索引 = 方向转槽位(this.向量(指针), this.半径);
    if (索引 === null) return;
    const 槽 = this.视图.槽位.find(项 => 项.索引 === 索引);
    if (!槽?.拥有) return;
    if (索引 === this.视图.选中) return;
    this.刷新({ ...this.数据源, 选中索引: 索引 });
  }

  按键(事件: KeyboardEvent): boolean {
    if (!this.打开中) return false;
    const 键 = 事件.code;
    if (键 === 'Tab') {
      事件.preventDefault();
      return true;
    }
    if (键 === 'Escape') {
      事件.preventDefault();
      this.取消();
      return true;
    }
    if (键 === 'KeyR') {
      事件.preventDefault();
      this.循环后备();
      return true;
    }
    if (键 === 'ArrowLeft' || 键 === 'ArrowUp') {
      事件.preventDefault();
      this.移动槽位(-1);
      return true;
    }
    if (键 === 'ArrowRight' || 键 === 'ArrowDown') {
      事件.preventDefault();
      this.移动槽位(1);
      return true;
    }
    if (键 === 'Enter' || 键 === 'NumpadEnter' || 键 === 'Space') {
      事件.preventDefault();
      this.确认();
      return true;
    }
    return false;
  }

  移动槽位(步: 1 | -1): void {
    const 视图 = this.视图;
    if (!视图) return;
    const 起点 = 视图.选中 >= 0 ? 视图.选中 : -1;
    for (let 次 = 1; 次 <= 轮盘参数.槽位数; 次++) {
      const 索引 = ((起点 + 次 * 步) % 轮盘参数.槽位数 + 轮盘参数.槽位数) % 轮盘参数.槽位数;
      const 槽 = 视图.槽位.find(项 => 项.索引 === 索引);
      if (!槽?.拥有) continue;
      this.刷新({ ...this.数据源, 选中索引: 索引 });
      return;
    }
  }

  private 减速(): void {
    if (typeof window === 'undefined') return;
    if (this.上次时间缩放 !== null) return;
    this.上次时间缩放 = 轮盘参数.时间减速比例;
    window.dispatchEvent(new CustomEvent(轮盘时间缩放事件, { detail: { 值: 轮盘参数.时间减速比例 } }));
  }

  private 恢复时间(): void {
    if (typeof window === 'undefined') return;
    if (this.上次时间缩放 === null) return;
    this.上次时间缩放 = null;
    window.dispatchEvent(new CustomEvent(轮盘时间缩放事件, { detail: { 值: 1 } }));
  }

  private 启动手柄(): void {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return;
    if (this.手柄循环) return;
    this.上次手柄方向 = -1;
    this.上次手柄键.clear();
    const 初手柄 = this.取手柄();
    if (初手柄) {
      for (let 索引 = 0; 索引 < (初手柄.buttons?.length ?? 0); 索引++) {
        this.上次手柄键.set(索引, 初手柄.buttons[索引]?.pressed === true);
      }
    }
    const 步 = () => {
      if (!this.打开中) {
        this.手柄循环 = 0;
        return;
      }
      const 手柄 = this.取手柄();
      if (手柄) {
        const 横 = 手柄.axes?.[0] ?? 0;
        const 纵 = 手柄.axes?.[1] ?? 0;
        const 幅度 = Math.hypot(横, 纵);
        if (幅度 > 0.6) {
          const 索引 = 方向转槽位({ 横, 纵 }, 1, 0.35);
          if (索引 !== null && 索引 !== this.上次手柄方向) {
            this.上次手柄方向 = 索引;
            this.刷新({ ...this.数据源, 选中索引: 索引 });
          }
        } else if (幅度 < 0.25) {
          this.上次手柄方向 = -1;
        }
        this.手柄键(手柄, 0, () => this.确认());
        this.手柄键(手柄, 1, () => this.取消());
        this.手柄键(手柄, 3, () => this.循环后备());
        this.手柄键(手柄, 4, () => this.移动槽位(-1));
        this.手柄键(手柄, 5, () => this.移动槽位(1));
        this.手柄键(手柄, 12, () => this.移动槽位(-1));
        this.手柄键(手柄, 13, () => this.移动槽位(1));
      }
      this.手柄循环 = window.requestAnimationFrame(步);
    };
    this.手柄循环 = window.requestAnimationFrame(步);
  }

  private 手柄键(手柄: Gamepad, 索引: number, 动作: () => void): void {
    const 按下 = 手柄.buttons?.[索引]?.pressed === true;
    if (按下 && this.上次手柄键.get(索引) !== true) 动作();
    this.上次手柄键.set(索引, 按下);
  }

  private 取手柄(): Gamepad | null {
    const 列表 = typeof navigator.getGamepads === 'function' ? navigator.getGamepads() : [];
    for (const 手柄 of 列表) if (手柄?.connected) return 手柄;
    return null;
  }

  private 停止手柄(): void {
    if (typeof window !== 'undefined' && this.手柄循环) window.cancelAnimationFrame(this.手柄循环);
    this.手柄循环 = 0;
    this.上次手柄方向 = -1;
    this.上次手柄键.clear();
  }

  销毁(): void {
    this.关闭();
    this.解绑窗口();
    if (this.根) {
      this.根.removeEventListener('pointerdown', this.指针按下);
      this.根.removeEventListener('pointermove', this.指针移动);
      this.根.removeEventListener('pointerup', this.指针松开);
      this.根.removeEventListener('pointercancel', this.指针松开);
      this.根.replaceChildren();
      this.根.remove();
    }
    this.根 = null;
    this.环 = null;
    this.中心名称 = null;
    this.中心弹匣 = null;
    this.槽节点.clear();
    this.视图 = null;
    this.携行覆盖 = undefined;
    if (this.上次长枪签名 !== '') {
      this.上次长枪签名 = '';
      this.回调.可见性?.([]);
    }
  }
}
