import * as 意图 from '../input/意图.js';
import { 取文本 } from '../locales/index.js';
import { 任务目标文本, 任务对白文本, 目标变化文案, type 任务界面项 } from './任务界面.js';

export type 目标HUD内容 = { 任务名: string; 目标: string; 进度: string };

export const 目标召回毫秒 = 6000;
export const 目标完成毫秒 = 2500;

export function 目标HUD内容(任务: 任务界面项 | null | undefined): 目标HUD内容 | null {
  if (!任务) return null;
  const 目标 = 任务目标文本(任务);
  if (!目标) return null;
  const 总步骤 = Math.max(1, Math.floor(任务.总步骤));
  const 已完成 = Math.max(0, Math.min(总步骤, Math.floor(任务.已完成步骤)));
  const 进度 = 总步骤 > 1 ? 取文本('目标.进度').replace('{当前}', String(已完成)).replace('{总数}', String(总步骤)) : '';
  return { 任务名: 任务.名称, 目标, 进度 };
}

export function 目标提示台词(任务: 任务界面项 | null | undefined): string {
  if (!任务 || !任务.原生) return '';
  return 任务对白文本(任务.id, '提示');
}

export function 奖励飘字(金额: unknown): string {
  const 数值 = Math.max(0, Math.floor(Number(金额) || 0));
  return 数值 > 0 ? 取文本('目标.奖励').replace('{金额}', 数值.toLocaleString('en-US')) : '';
}

export class 任务目标HUD {
  private readonly 区域 = document.getElementById('objective-hud');
  private readonly 名称节点 = document.getElementById('objective-name');
  private readonly 目标节点 = document.getElementById('objective-line');
  private readonly 进度节点 = document.getElementById('objective-progress');
  private readonly 奖励节点 = document.getElementById('objective-reward');
  private 当前任务: 任务界面项 | null = null;
  private 内容: 目标HUD内容 | null = null;
  private 完成计时 = 0;
  private 完成闪现 = false;
  private readonly 召回监听 = (event: KeyboardEvent) => {
    if (!意图.是按下(event, '召回目标') || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
    this.召回();
  };

  启动(): void {
    window.addEventListener('keydown', this.召回监听);
  }

  停止(): void {
    window.removeEventListener('keydown', this.召回监听);
    window.clearTimeout(this.完成计时);
  }

  更新(任务: 任务界面项 | null): void {
    this.当前任务 = 任务;
    if (this.完成闪现) return;
    const 内容 = 目标HUD内容(任务);
    if (!内容) {
      this.内容 = null;
      this.区域?.classList.add('hidden');
      if (this.奖励节点) this.奖励节点.classList.add('hidden');
      return;
    }
    const 变化 = !this.内容 || this.内容.任务名 !== 内容.任务名 || this.内容.目标 !== 内容.目标 || this.内容.进度 !== 内容.进度;
    this.内容 = 内容;
    if (this.名称节点) this.名称节点.textContent = 内容.任务名;
    if (this.目标节点) this.目标节点.textContent = 内容.目标;
    if (this.进度节点) this.进度节点.textContent = 内容.进度;
    if (this.奖励节点) this.奖励节点.classList.add('hidden');
    this.区域?.classList.remove('hidden');
    if (变化) this.闪烁();
  }

  显示完成(任务名: string, 金额: unknown): void {
    const 名称 = 任务名 || this.内容?.任务名 || '';
    if (this.名称节点) this.名称节点.textContent = 名称 ? `✓ ${名称}` : '✓';
    if (this.目标节点) this.目标节点.textContent = 取文本('目标.完成');
    if (this.进度节点) this.进度节点.textContent = '';
    const 飘字 = 奖励飘字(金额);
    if (this.奖励节点) {
      this.奖励节点.textContent = 飘字;
      this.奖励节点.classList.toggle('hidden', !飘字);
    }
    this.区域?.classList.remove('hidden');
    this.闪烁();
    this.完成闪现 = true;
    window.clearTimeout(this.完成计时);
    this.完成计时 = window.setTimeout(() => {
      this.完成闪现 = false;
      this.更新(this.当前任务);
    }, 目标完成毫秒);
  }

  召回(): void {
    if (!this.内容) return;
    this.区域?.classList.remove('hidden');
    this.闪烁();
    window.clearTimeout(this.完成计时);
    this.完成计时 = window.setTimeout(() => this.更新(this.当前任务), 目标召回毫秒);
  }

  显示中(): boolean {
    return this.完成闪现;
  }

  private 闪烁(): void {
    const 区域 = this.区域;
    if (!区域) return;
    区域.classList.remove('objective-hud-flash');
    区域.getBoundingClientRect();
    区域.classList.add('objective-hud-flash');
  }
}

export function 目标变化提示(前一: unknown, 后一: unknown): string {
  return 目标变化文案(前一, 后一);
}
