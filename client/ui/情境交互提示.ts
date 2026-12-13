import { 取文本, 订阅语言变更 } from '../locales/index.js';
import { 身份键表, type 情景选项, type 选项槽, type 情景目标 } from '../../shared/domain/情景交互领域.js';

export type 提示状态 = {
  目标: 情景目标;
  距离米: number;
  选项: readonly 情景选项[];
  键帽: Readonly<Record<选项槽, string>>;
};

export type 提示行视图 = { 槽: 选项槽; 键: string; 名称: string; 可用: boolean; 原因: string };

export type 提示视图 = { 名称: string; 身份: string; 距离: string; 行: 提示行视图[] };

export type 取文案函数 = (键: string) => string;

export type 提示选项 = {
  文档?: Document;
  取文案?: 取文案函数;
  容器?: HTMLElement;
};

const 样式表 = `
.情景提示{position:fixed;right:32px;bottom:88px;display:flex;flex-direction:column;gap:8px;align-items:flex-end;pointer-events:none;z-index:64;font-family:inherit}
.情景提示[hidden]{display:none}
.情景提示-目标{display:flex;align-items:center;gap:8px;max-width:320px;padding:6px 12px;border-radius:10px;background:rgba(8,10,16,0.74);border:1px solid rgba(255,255,255,0.18);box-shadow:0 4px 16px rgba(0,0,0,0.45);backdrop-filter:blur(4px);color:#f4f6fb}
.情景提示-身份{font-size:12px;letter-spacing:0.08em;color:rgba(255,255,255,0.62);text-transform:uppercase}
.情景提示-名称{font-size:15px;font-weight:600}
.情景提示-距离{font-size:12px;color:rgba(255,255,255,0.72);font-variant-numeric:tabular-nums}
.情景提示-选项{display:flex;flex-direction:column;gap:6px;min-width:210px;max-width:320px}
.情景提示-项{display:grid;grid-template-columns:auto 1fr;min-width:0;align-items:center;gap:8px;padding:6px 10px;border-radius:9px;background:rgba(8,10,16,0.7);border:1px solid rgba(255,255,255,0.14);color:#f4f6fb}
.情景提示-项[data-槽="平静"]{border-color:rgba(126,214,166,0.42)}
.情景提示-项[data-槽="敌对"]{border-color:rgba(240,120,110,0.44)}
.情景提示-项[data-槽="额外"]{border-color:rgba(126,176,240,0.44)}
.情景提示-项.情景提示-禁用{opacity:0.42}
.情景提示-键{display:grid;place-items:center;min-width:22px;height:22px;padding:0 6px;border-radius:6px;white-space:nowrap;background:rgba(255,255,255,0.14);border:1px solid rgba(255,255,255,0.2);font-size:12px;font-weight:600;font-variant-numeric:tabular-nums}
.情景提示-文字{font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.情景提示-原因{font-size:11px;color:rgba(255,255,255,0.55)}
`;

export function 提示视图(状态: 提示状态, 取文案: 取文案函数 = 取文本): 提示视图 {
  const 距离 = Math.max(0, Math.round(Number(状态.距离米) || 0));
  return {
    名称: 状态.目标.显示名 ?? 取文案(状态.目标.名称键),
    身份: 取文案(身份键表[状态.目标.类别] ?? '情境.身份.路人'),
    距离: 取文案('情境.距离').replace('{距离}', String(距离)).replace('{distance}', String(距离)),
    行: 状态.选项.map((项) => ({
      槽: 项.槽,
      键: 状态.键帽[项.槽] ?? '',
      名称: 取文案(项.名称键),
      可用: 项.可用,
      原因: 项.可用 || !项.原因键 ? '' : 取文案(项.原因键)
    }))
  };
}

export class 情境交互提示 {
  private readonly 文档: Document | null;
  private readonly 取文案: 取文案函数;
  private readonly 根: HTMLElement | null;
  private readonly 名称节点: HTMLElement | null;
  private readonly 身份节点: HTMLElement | null;
  private readonly 距离节点: HTMLElement | null;
  private readonly 行节点表 = new Map<选项槽, { 容器: HTMLElement; 键: HTMLElement; 文字: HTMLElement; 原因: HTMLElement }>();
  private 上次视图 = '';
  private 状态: 提示状态 | null = null;
  private 注销语言: () => void = () => {};

  constructor(选项: 提示选项 = {}) {
    this.文档 = 选项.文档 ?? (typeof document === 'undefined' ? null : document);
    this.取文案 = 选项.取文案 ?? 取文本;
    const 文档 = this.文档;
    if (!文档?.body) {
      this.根 = null; this.名称节点 = null; this.身份节点 = null; this.距离节点 = null;
      return;
    }
    this.安装样式(文档);
    const 容器 = 选项.容器 ?? 文档.body;
    const 根 = 文档.createElement('div');
    根.className = '情景提示';
    根.hidden = true;
    根.setAttribute('role', 'status');
    根.setAttribute('aria-live', 'polite');
    const 目标 = 文档.createElement('div');
    目标.className = '情景提示-目标';
    const 身份 = 文档.createElement('span');
    身份.className = '情景提示-身份';
    const 名称 = 文档.createElement('span');
    名称.className = '情景提示-名称';
    const 距离 = 文档.createElement('span');
    距离.className = '情景提示-距离';
    目标.append(身份, 名称, 距离);
    const 列表 = 文档.createElement('div');
    列表.className = '情景提示-选项';
    for (const 槽 of ['平静', '敌对', '额外'] as const) {
      const 项 = 文档.createElement('div');
      项.className = '情景提示-项';
      项.dataset.槽 = 槽;
      const 键 = 文档.createElement('span');
      键.className = '情景提示-键';
      const 文字区 = 文档.createElement('span');
      文字区.className = '情景提示-文字';
      const 文字 = 文档.createElement('span');
      const 原因 = 文档.createElement('span');
      原因.className = '情景提示-原因';
      文字区.append(文字, 原因);
      项.append(键, 文字区);
      列表.appendChild(项);
      this.行节点表.set(槽, { 容器: 项, 键, 文字, 原因 });
    }
    根.append(目标, 列表);
    容器.appendChild(根);
    this.根 = 根;
    this.名称节点 = 名称;
    this.身份节点 = 身份;
    this.距离节点 = 距离;
    this.注销语言 = 订阅语言变更(() => { if (this.状态) this.显示(this.状态); });
  }

  private 安装样式(文档: Document): void {
    if (文档.getElementById('情景交互提示样式')) return;
    const 样式 = 文档.createElement('style');
    样式.id = '情景交互提示样式';
    样式.textContent = 样式表;
    文档.head?.appendChild(样式);
  }

  显示(状态: 提示状态): void {
    this.状态 = 状态;
    if (!this.根 || !this.名称节点 || !this.身份节点 || !this.距离节点) return;
    const 视图 = 提示视图(状态, this.取文案);
    const 签名 = JSON.stringify(视图);
    if (签名 === this.上次视图) {
      this.根.hidden = false;
      return;
    }
    this.上次视图 = 签名;
    this.名称节点.textContent = 视图.名称;
    this.身份节点.textContent = 视图.身份;
    this.距离节点.textContent = 视图.距离;
    for (const 行 of 视图.行) {
      const 节点 = this.行节点表.get(行.槽);
      if (!节点) continue;
      节点.键.textContent = 行.键;
      节点.文字.textContent = 行.名称;
      节点.原因.textContent = 行.原因 ? ` · ${行.原因}` : '';
      节点.容器.classList.toggle('情景提示-禁用', !行.可用);
      节点.容器.setAttribute('aria-disabled', 行.可用 ? 'false' : 'true');
    }
    this.根.hidden = false;
  }

  隐藏(): void {
    this.状态 = null;
    if (this.根) this.根.hidden = true;
  }

  可见(): boolean {
    return Boolean(this.根) && this.根?.hidden === false;
  }

  销毁(): void {
    this.注销语言();
    this.根?.remove();
    this.行节点表.clear();
    this.状态 = null;
  }
}
