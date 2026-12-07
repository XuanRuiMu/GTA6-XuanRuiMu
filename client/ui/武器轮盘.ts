import { 取文本 } from '../locales/index.js';
import { 武器表, 是武器编号 } from '../../shared/domain/武器定义.js';
import {
  轮盘页签表, 轮盘参数, 页签槽位, 方向转槽位, 跨页签方向, 应取消选择, 槽位可选, 槽位弹药显示,
  页签偏移, 角度弧度, 规范页签, 弹簧缩放, type 轮盘页签
} from '../../shared/domain/轮盘几何.js';

export const 轮盘容器id = 'weapon-wheel';
export const 轮盘半径比例 = 0.36;
export const 轮盘中心死区像素 = 34;
export const 轮盘时间缩放事件 = 'leonida:time-scale';

export type 武器槽数据 = { magazine?: unknown; reserve?: unknown };

export type 轮盘槽视图 = {
  索引: number;
  武器: string | null;
  名称: string;
  拥有: boolean;
  弹匣: string;
  备弹: string;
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
  提示: string;
};

export function 构建轮盘视图(输入: {
  页签: unknown;
  拥有表: Record<string, unknown>;
  武器数据?: Record<string, 武器槽数据 | undefined>;
  当前武器?: unknown;
  选中索引?: number | null;
}): 轮盘视图 {
  const 页签 = 规范页签(输入.页签);
  const 选中 = typeof 输入.选中索引 === 'number' && Number.isFinite(输入.选中索引) ? Math.max(0, Math.min(轮盘参数.槽位数 - 1, Math.floor(输入.选中索引))) : -1;
  const 槽位 = 页签槽位(页签).map(项 => {
    const 武器 = 项.武器;
    const 定义 = 武器 && 是武器编号(武器) ? 武器表[武器] : null;
    const 弹药 = 槽位弹药显示(页签, 项.索引, 输入.武器数据 ?? {});
    const 方位 = { 横: Math.cos(角度弧度(项.索引)), 纵: Math.sin(角度弧度(项.索引)) };
    return {
      索引: 项.索引,
      武器,
      名称: 定义 ? 取文本(定义.nameKey) : '',
      拥有: 槽位可选(页签, 项.索引, 输入.拥有表),
      弹匣: 弹药.显示 ? 弹药.主 : '',
      备弹: 弹药.显示 ? 弹药.副 : '',
      选中: 项.索引 === 选中,
      方位
    };
  });
  const 当前 = typeof 输入.当前武器 === 'string' && 是武器编号(输入.当前武器) ? 输入.当前武器 : null;
  const 当前槽 = 当前 ? 输入.武器数据?.[当前] : undefined;
  const 中心弹药 = 当前 && 当前 !== 'fists' ? `${Math.max(0, Math.floor(Number(当前槽?.magazine) || 0))} / ${Math.max(0, Math.floor(Number(当前槽?.reserve) || 0))}` : '';
  return {
    页签,
    页签列表: 轮盘页签表,
    页签序: 轮盘页签表.indexOf(页签),
    槽位,
    选中,
    中心名称: 当前 ? 取文本(武器表[当前].nameKey) : 取文本('战斗.轮盘.空手'),
    中心弹匣: 中心弹药,
    提示: 取文本('战斗.轮盘.提示')
  };
}

export function 页签文案(页签: unknown): string {
  return 规范页签(页签) === '投掷物' ? 取文本('战斗.轮盘.投掷物') : 取文本('战斗.轮盘.武器');
}

type 轮盘回调 = {
  选择?(武器: string): void;
  取消?(): void;
  页签?(页签: 轮盘页签): void;
};

type 槽节点 = { 根: HTMLElement; 名称: HTMLElement; 弹药: HTMLElement };

export class 武器轮盘 {
  private 根: HTMLElement | null = null;
  private 环: HTMLElement | null = null;
  private 中心: HTMLElement | null = null;
  private 中心名称: HTMLElement | null = null;
  private 中心弹匣: HTMLElement | null = null;
  private 提示节点: HTMLElement | null = null;
  private 页签节点 = new Map<轮盘页签, HTMLElement>();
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
  private 上次页签方向 = 0;
  private 打开中 = false;
  private 上次时间缩放: number | null = null;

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
    return this.视图?.页签 ?? '武器';
  }

  挂载(): HTMLElement | null {
    if (typeof document === 'undefined' || !document.body) return null;
    if (this.根 && this.根.isConnected) return this.根;
    const 根 = document.getElementById(轮盘容器id) ?? document.createElement('section');
    根.id = 轮盘容器id;
    根.className = 'weapon-wheel leonida-wheel';
    根.classList.add('hidden');
    if (!(根 instanceof HTMLElement)) return null;
    根.hidden = true;
    根.setAttribute('role', 'dialog');
    根.setAttribute('aria-label', 取文本('战斗.轮盘'));
    根.replaceChildren();
    根.style.cssText = `position:fixed;inset:0;z-index:40;display:none;place-items:center;background:var(--外观-面-19);font-family:'Barlow Condensed','Inter',system-ui,sans-serif;color:var(--外观-字-01);touch-action:none;`;
    const 环 = document.createElement('div');
    环.className = 'leonida-wheel-ring';
    环.style.cssText = `position:relative;width:min(72vmin,560px);height:min(72vmin,560px);border-radius:50%;background:radial-gradient(circle at 50% 50%,var(--外观-面-26),var(--外观-面-30));border:1px solid var(--外观-线-51);box-shadow:0 24px 80px var(--外观-影-04),inset 0 0 60px var(--外观-影-03);`;
    const 中心 = document.createElement('div');
    中心.className = 'leonida-wheel-center';
    中心.style.cssText = `position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:grid;justify-items:center;gap:4px;min-width:132px;padding:12px 14px;border-radius:14px;background:var(--外观-面-65);border:1px solid var(--外观-线-99);text-align:center;`;
    const 中心名称 = document.createElement('span');
    中心名称.dataset.wheelCenter = '1';
    中心名称.style.cssText = 'font-size:19px;font-weight:800;letter-spacing:.04em;';
    const 中心弹匣 = document.createElement('span');
    中心弹匣.dataset.wheelAmmo = '1';
    中心弹匣.style.cssText = 'font-size:13px;font-variant-numeric:tabular-nums;color:var(--外观-字-21);';
    中心.append(中心名称, 中心弹匣);
    环.appendChild(中心);
    for (let 索引 = 0; 索引 < 轮盘参数.槽位数; 索引++) {
      const 项 = document.createElement('div');
      项.className = 'leonida-wheel-slot';
      项.dataset.slot = String(索引);
      项.style.cssText = `position:absolute;left:50%;top:50%;display:grid;justify-items:center;gap:2px;width:96px;padding:8px 6px;border-radius:12px;background:var(--外观-面-65);border:2px solid var(--外观-线-51);transform:translate(-50%,-50%);transition:transform ${轮盘参数.弹簧毫秒}ms cubic-bezier(.22,1.4,.36,1),border-color .12s,box-shadow .12s;text-align:center;`;
      const 名称 = document.createElement('span');
      名称.dataset.wheelName = '1';
      名称.style.cssText = 'font-size:14px;font-weight:700;letter-spacing:.02em;white-space:nowrap;';
      const 弹药 = document.createElement('span');
      弹药.dataset.wheelSlotAmmo = '1';
      弹药.style.cssText = 'font-size:11px;font-variant-numeric:tabular-nums;color:var(--外观-字-20);';
      项.append(名称, 弹药);
      环.appendChild(项);
      this.槽节点.set(索引, { 根: 项, 名称, 弹药 });
    }
    const 标签行 = document.createElement('div');
    标签行.className = 'leonida-wheel-tabs';
    标签行.style.cssText = 'position:absolute;left:50%;top:calc(50% + min(36vmin,280px) + 14px);transform:translateX(-50%);display:flex;gap:10px;';
    for (const 页签 of 轮盘页签表) {
      const 钮 = document.createElement('span');
      钮.dataset.wheelTab = 页签;
      钮.style.cssText = 'padding:4px 14px;border-radius:999px;border:1px solid var(--外观-线-51);font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:var(--外观-字-19);';
      钮.textContent = 页签文案(页签);
      标签行.appendChild(钮);
      this.页签节点.set(页签, 钮);
    }
    根.append(环, 标签行);
    const 提示 = document.createElement('div');
    提示.dataset.wheelHint = '1';
    提示.style.cssText = 'position:absolute;left:50%;bottom:calc(50% - min(36vmin,280px) - 22px);transform:translateX(-50%);font-size:12px;color:var(--外观-字-20);letter-spacing:.04em;';
    根.appendChild(提示);
    if (!根.isConnected) document.body.appendChild(根);
    this.根 = 根;
    this.环 = 环;
    this.中心 = 中心;
    this.中心名称 = 中心名称;
    this.中心弹匣 = 中心弹匣;
    this.提示节点 = 提示;
    根.addEventListener('pointerdown', this.指针按下);
    根.addEventListener('pointermove', this.指针移动);
    根.addEventListener('pointerup', this.指针松开);
    根.addEventListener('pointercancel', this.指针松开);
    return 根;
  }

  打开(数据: Parameters<typeof 构建轮盘视图>[0]): void {
    const 根 = this.挂载();
    if (!根) return;
    this.打开中 = true;
    this.数据源 = 数据;
    根.hidden = false;
    根.classList.remove('hidden');
    根.style.display = 'grid';
    this.测量();
    this.刷新(数据);
    this.减速();
    this.启动手柄();
  }

  刷新(数据: Parameters<typeof 构建轮盘视图>[0]): void {
    const 视图 = 构建轮盘视图(数据);
    this.视图 = 视图;
    for (const 槽 of 视图.槽位) {
      const 节点 = this.槽节点.get(槽.索引);
      if (!节点) continue;
      节点.名称.textContent = 槽.名称;
      节点.弹药.textContent = 槽.拥有 && 槽.弹匣 ? `${槽.弹匣}${槽.备弹 ? ` ${槽.备弹}` : ''}` : 槽.武器 && !槽.拥有 ? 取文本('战斗.轮盘.未拥有') : '';
      节点.根.dataset.weapon = 槽.武器 ?? '';
      节点.根.dataset.owned = 槽.拥有 ? '1' : '0';
      节点.根.dataset.active = 槽.选中 && !this.取消中 ? '1' : '0';
      节点.根.style.opacity = 槽.拥有 ? '1' : '0.34';
      节点.根.style.borderColor = 槽.选中 && !this.取消中 ? 'var(--外观-线-43)' : 'var(--外观-线-51)';
      节点.根.style.boxShadow = 槽.选中 && !this.取消中 ? '0 0 0 4px var(--外观-影-30)' : 'none';
      const 缩放 = 槽.选中 && !this.取消中 ? 弹簧缩放(1) : 弹簧缩放(0);
      节点.根.style.transform = `translate(-50%,-50%) translate(${槽.方位.横 * this.半径 * 轮盘半径比例}px,${槽.方位.纵 * this.半径 * 轮盘半径比例}px) scale(${缩放})`;
    }
    if (this.中心名称) this.中心名称.textContent = 视图.中心名称;
    if (this.中心弹匣) this.中心弹匣.textContent = 视图.中心弹匣;
    if (this.提示节点) this.提示节点.textContent = this.取消中 ? 取文本('战斗.轮盘.取消') : 视图.提示;
    for (const [页签, 节点] of this.页签节点) {
      const 活动 = 页签 === 视图.页签;
      节点.style.color = 活动 ? 'var(--外观-字-01)' : 'var(--外观-字-19)';
      节点.style.borderColor = 活动 ? 'var(--外观-线-43)' : 'var(--外观-线-51)';
      节点.style.background = 活动 ? 'var(--外观-面-65)' : 'transparent';
    }
    if (this.中心) this.中心.dataset.tab = String(视图.页签序);
  }

  选中武器(): string | null {
    const 视图 = this.视图;
    if (!视图 || this.取消中) return null;
    const 槽 = 视图.槽位.find(项 => 项.索引 === 视图.选中);
    if (!槽 || !槽.拥有 || !槽.武器) return null;
    return 槽.武器;
  }

  确认(): void {
    const 武器 = this.选中武器();
    if (武器) this.回调.选择?.(武器);
    else this.取消();
    this.关闭();
  }

  取消(): void {
    this.回调.取消?.();
    this.关闭();
  }

  关闭(): void {
    if (!this.根) return;
    this.打开中 = false;
    this.根.hidden = true;
    this.根.classList.add('hidden');
    this.根.style.display = 'none';
    this.取消中 = false;
    this.指针起点 = null;
    this.指针当前 = null;
    this.恢复时间();
    this.停止手柄();
  }

  切页签(步: 1 | -1): void {
    if (!this.视图) return;
    const 下一 = 页签偏移(this.视图.页签, 步);
    const 首个可选 = 页签槽位(下一).find(项 => 项.武器 && 槽位可选(下一, 项.索引, this.数据源.拥有表));
    this.回调.页签?.(下一);
    this.刷新({ ...this.数据源, 页签: 下一, 选中索引: 首个可选?.索引 ?? 0 });
  }

  private 数据源: Parameters<typeof 构建轮盘视图>[0] = { 页签: '武器', 拥有表: {} };

  private 测量(): void {
    if (!this.环) return;
    const 尺寸 = this.环.getBoundingClientRect();
    this.半径 = Math.max(120, Math.min(尺寸.width, 尺寸.height) / 2);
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
    const 页签方向 = 跨页签方向(this.向量(指针), this.半径);
    if (页签方向 !== null && 页签方向 !== this.上次页签方向) {
      this.上次页签方向 = 页签方向;
      this.切页签(页签方向);
      return;
    }
    if (页签方向 === null) this.上次页签方向 = 0;
    const 索引 = 方向转槽位(this.向量(指针), this.半径);
    if (索引 === null || 索引 === this.视图.选中) return;
    this.刷新({ ...this.数据源, 选中索引: 索引 });
  }

  设置数据源(数据: Parameters<typeof 构建轮盘视图>[0]): void {
    this.数据源 = 数据;
  }

  按键(事件: KeyboardEvent): boolean {
    if (!this.打开中) return false;
    const 键 = 事件.code;
    if (键 === 'Escape') {
      事件.preventDefault();
      this.取消();
      return true;
    }
    if (键 === 'ArrowRight' || 键 === 'ArrowLeft') {
      事件.preventDefault();
      this.切页签(键 === 'ArrowRight' ? 1 : -1);
      return true;
    }
    if (键 === 'ArrowUp' || 键 === 'ArrowDown') {
      事件.preventDefault();
      this.移动槽位(键 === 'ArrowUp' ? -1 : 1);
      return true;
    }
    if (键 === 'Enter' || 键 === 'Space') {
      事件.preventDefault();
      this.确认();
      return true;
    }
    return false;
  }

  移动槽位(步: 1 | -1): void {
    if (!this.视图) return;
    const 起点 = this.视图.选中 >= 0 ? this.视图.选中 : 0;
    for (let 次 = 1; 次 <= 轮盘参数.槽位数; 次++) {
      const 索引 = (起点 + 次 * 步 + 轮盘参数.槽位数) % 轮盘参数.槽位数;
      const 槽 = this.视图.槽位.find(项 => 项.索引 === 索引);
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
    const 步 = () => {
      if (!this.打开中) {
        this.手柄循环 = 0;
        return;
      }
      const 手柄 = this.取手柄();
      if (手柄) {
        const 横 = 手柄.axes?.[0] ?? 0;
        const 纵 = 手柄.axes?.[1] ?? 0;
        if (Math.hypot(横, 纵) > 0.35) {
          const 索引 = 方向转槽位({ 横, 纵 }, 1, 0.35);
          if (索引 !== null && 索引 !== this.上次手柄方向) {
            this.上次手柄方向 = 索引;
            this.刷新({ ...this.数据源, 选中索引: 索引 });
          }
        } else {
          this.上次手柄方向 = -1;
        }
        this.手柄键(手柄, 0, () => this.确认());
        this.手柄键(手柄, 1, () => this.取消());
        this.手柄键(手柄, 4, () => this.切页签(-1));
        this.手柄键(手柄, 5, () => this.切页签(1));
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
    if (this.根) {
      this.根.removeEventListener('pointerdown', this.指针按下);
      this.根.removeEventListener('pointermove', this.指针移动);
      this.根.removeEventListener('pointerup', this.指针松开);
      this.根.removeEventListener('pointercancel', this.指针松开);
      this.根.replaceChildren();
    }
    this.根 = null;
    this.环 = null;
    this.槽节点.clear();
    this.页签节点.clear();
    this.视图 = null;
  }
}
