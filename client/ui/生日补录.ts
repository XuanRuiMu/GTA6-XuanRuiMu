import { 取文本 } from '../locales/index.js';
import { 挂载出生日期选择器, 计算周龄, type 出生日期控制器 } from './出生日期选择器.js';
import { 最小注册年龄 } from './认证卡片.js';

export type 生日补录结果 = { 成功: boolean; 文案: string };
export type 生日补录服务 = { 提交(生日: string): Promise<生日补录结果> };
export type 生日补录控制器 = { 打开(成功: () => void): void; 关闭(): void; 已开(): boolean };

export const 补录面板编号 = 'birthday-supplement';
export const 已设置生日错误码表: readonly string[] = ['AUTH_BIRTH_DATE_ALREADY_SET'];

export function 资料生日缺失(资料: unknown): boolean {
  const 数据 = 资料 && typeof 资料 === 'object' ? 资料 as Record<string, unknown> : {};
  const 值 = 数据.sheng_ri;
  return 值 === null || 值 === undefined || 值 === '';
}

export function 补录校验文案(生日: string): string | null {
  const 周龄 = 计算周龄(生日, new Date());
  if (周龄 === null) return 取文本('认证.出生日期无效');
  if (周龄 < 最小注册年龄) return 取文本('认证.未成年');
  return null;
}

export function 补录提交结论(状态码: number | null, 错误码: unknown): '成功' | '已设置' | '失败' {
  if (状态码 !== null && 状态码 < 400) return '成功';
  if (typeof 错误码 === 'string' && 已设置生日错误码表.includes(错误码)) return '已设置';
  return '失败';
}

const 元素 = <T extends HTMLElement = HTMLElement>(编号: string) => document.getElementById(编号) as T | null;

export function 挂载生日补录(服务: 生日补录服务): 生日补录控制器 {
  let 根: HTMLElement | null = null;
  let 生日: 出生日期控制器 | null = null;
  let 成功回调: (() => void) | null = null;
  let 提交中 = false;

  function 填文案(): void {
    if (!根) return;
    const 标题 = 元素('rz-bu-title');
    const 说明 = 元素('rz-bu-note');
    const 提示 = 元素('rz-bu-hint');
    const 钮 = 元素<HTMLButtonElement>('rz-bu-submit');
    const 组 = 元素('rz-bu-birth');
    if (标题) 标题.textContent = 取文本('认证.生日补录标题');
    if (说明) 说明.textContent = 取文本('认证.生日补录说明');
    if (提示) 提示.textContent = 取文本('认证.年龄说明');
    if (钮) 钮.textContent = 取文本('认证.生日补录提交');
    if (组) 组.setAttribute('aria-label', 取文本('认证.出生日期'));
  }

  function 构建(): HTMLElement {
    const 层 = document.createElement('div');
    层.id = 补录面板编号;
    层.className = 'rz-模';
    层.setAttribute('role', 'dialog');
    层.setAttribute('aria-modal', 'true');
    层.setAttribute('aria-labelledby', 'rz-bu-title');
    const 窗 = document.createElement('div');
    窗.className = 'rz-窗 窄';
    const 窗头 = document.createElement('div');
    窗头.className = 'rz-窗头 无框';
    const 标题 = document.createElement('h2');
    标题.id = 'rz-bu-title';
    标题.className = 'rz-窗题';
    窗头.append(标题);
    const 说明 = document.createElement('p');
    说明.id = 'rz-bu-note';
    说明.className = 'rz-补-说明';
    const 组 = document.createElement('div');
    组.className = 'rz-组 上浮';
    const 行 = document.createElement('div');
    行.className = 'rz-行';
    const 主位 = document.createElement('div');
    主位.id = 'rz-bu-birth';
    主位.className = 'rz-主位 rz-生日位';
    主位.setAttribute('role', 'group');
    const 生日段 = (编号: string, 类名: string, 占位: string, 上限: number): HTMLInputElement => {
      const 输入 = document.createElement('input');
      输入.id = 编号;
      输入.className = 类名;
      输入.type = 'text';
      输入.setAttribute('role', 'spinbutton');
      输入.inputMode = 'numeric';
      输入.autocomplete = 'off';
      输入.placeholder = 占位;
      输入.maxLength = 上限;
      输入.setAttribute('aria-required', 'true');
      return 输入;
    };
    const 生日隔 = (): HTMLElement => {
      const 隔 = document.createElement('span');
      隔.className = 'rz-生日隔';
      隔.setAttribute('aria-hidden', 'true');
      隔.textContent = '-';
      return 隔;
    };
    const 生日行 = document.createElement('div');
    生日行.className = 'rz-生日';
    生日行.append(生日段('rz-bu-birth-nian', 'rz-生日段 rz-生日年', 'YYYY', 4), 生日隔(), 生日段('rz-bu-birth-yue', 'rz-生日段', 'MM', 2), 生日隔(), 生日段('rz-bu-birth-ri', 'rz-生日段', 'DD', 2));
    const 浮标 = document.createElement('label');
    浮标.className = 'rz-浮';
    浮标.setAttribute('for', 'rz-bu-birth-nian');
    主位.append(生日行, 浮标);
    const 历钮 = document.createElement('button');
    历钮.id = 'rz-bu-cal';
    历钮.className = 'rz-历钮';
    历钮.type = 'button';
    历钮.setAttribute('aria-haspopup', 'dialog');
    历钮.setAttribute('aria-expanded', 'false');
    const 图 = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    图.setAttribute('viewBox', '0 0 24 24');
    图.setAttribute('aria-hidden', 'true');
    图.setAttribute('focusable', 'false');
    const 框 = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    框.setAttribute('x', '3');
    框.setAttribute('y', '5');
    框.setAttribute('width', '18');
    框.setAttribute('height', '16');
    框.setAttribute('rx', '2');
    const 路 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    路.setAttribute('d', 'M3 10h18M8 3v4M16 3v4');
    图.append(框, 路);
    历钮.append(图);
    行.append(主位, 历钮);
    const 提示 = document.createElement('p');
    提示.id = 'rz-bu-hint';
    提示.className = 'rz-提示';
    组.append(行, 提示);
    const 错误行 = document.createElement('p');
    错误行.id = 'rz-bu-error';
    错误行.className = 'rz-补-错误';
    错误行.setAttribute('role', 'alert');
    错误行.hidden = true;
    const 窗脚 = document.createElement('div');
    窗脚.className = 'rz-窗脚';
    const 提交钮 = document.createElement('button');
    提交钮.id = 'rz-bu-submit';
    提交钮.className = 'rz-主钮';
    提交钮.type = 'button';
    窗脚.append(提交钮);
    窗.append(窗头, 说明, 组, 错误行, 窗脚);
    层.append(窗);
    document.body.append(层);
    生日 = 挂载出生日期选择器({
      段: {
        年: 元素<HTMLInputElement>('rz-bu-birth-nian') as HTMLInputElement,
        月: 元素<HTMLInputElement>('rz-bu-birth-yue') as HTMLInputElement,
        日: 元素<HTMLInputElement>('rz-bu-birth-ri') as HTMLInputElement
      },
      组: 元素('rz-bu-birth') as HTMLElement,
      日历钮: 元素<HTMLButtonElement>('rz-bu-cal') as HTMLButtonElement,
      编号前缀: 'rz-bu-birth'
    });
    层.addEventListener('keydown', 事件 => {
      if (事件.key !== 'Escape') return;
      事件.preventDefault();
      事件.stopPropagation();
      生日?.关闭浮层();
    });
    元素('rz-bu-submit')?.addEventListener('click', () => { void 提交(); });
    元素<HTMLInputElement>('rz-bu-birth-nian')?.focus();
    return 层;
  }

  function 显示错误(文案: string): void {
    const 行 = 元素('rz-bu-error');
    if (!行) return;
    行.textContent = 文案;
    行.hidden = false;
  }

  function 同步钮(): void {
    const 钮 = 元素<HTMLButtonElement>('rz-bu-submit');
    if (!钮) return;
    钮.disabled = 提交中;
    钮.textContent = 提交中 ? 取文本('认证.生日补录进行中') : 取文本('认证.生日补录提交');
  }

  function 关闭(): void {
    if (!根) return;
    根.classList.remove('开');
    根.hidden = true;
    生日?.关闭浮层();
    成功回调 = null;
  }

  async function 提交(): Promise<void> {
    if (提交中 || !生日) return;
    const 值 = 生日.取值();
    const 校验 = 补录校验文案(值);
    if (校验) { 显示错误(校验); return; }
    提交中 = true;
    同步钮();
    const 结果 = await 服务.提交(值);
    提交中 = false;
    同步钮();
    if (!结果.成功) { 显示错误(结果.文案); return; }
    const 回调 = 成功回调;
    关闭();
    回调?.();
  }

  return {
    打开(成功: () => void): void {
      if (!根) 根 = 构建();
      else 填文案();
      成功回调 = 成功;
      const 错误行 = 元素('rz-bu-error');
      if (错误行) { 错误行.hidden = true; 错误行.textContent = ''; }
      同步钮();
      根.hidden = false;
      根.classList.add('开');
      生日?.回显();
      元素<HTMLInputElement>('rz-bu-birth-nian')?.focus();
    },
    关闭(): void { 关闭(); },
    已开(): boolean {
      return Boolean(根 && !根.hidden);
    }
  };
}