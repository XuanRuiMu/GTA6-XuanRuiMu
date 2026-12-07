import { 取文本, 订阅语言变更 } from '../locales/index.js';
import { 按键显示名, 事件键码, 读取绑定, 保存绑定, 恢复默认绑定, 检测冲突 as 检测当前绑定冲突 } from '../input/绑定.js';
import {
  可改键动作列表,
  取动作元数据,
  输入方案版本,
  检测方案冲突,
  尝试改绑,
  追加绑定,
  解除绑定,
  默认方案,
  导出方案,
  导入方案,
  是保留键
} from '../../shared/domain/输入方案.js';
import {
  手柄动作列表,
  手柄动作名称键,
  读取手柄映射,
  保存手柄映射,
  尝试绑定 as 尝试手柄绑定,
  恢复默认映射,
  按键名,
  type 手柄动作
} from './手柄映射.js';
import {
  读取可访问性偏好,
  保存可访问性偏好,
  触屏按钮大小范围,
  触屏透明度范围,
  界面缩放范围,
  震动强度范围,
  色盲模式列表,
  字号档列表,
  字幕背景列表,
  减少动效模式列表,
  持握方式列表,
  type 可访问性偏好
} from '../../shared/domain/可访问性偏好.js';
import { 应用可访问性偏好 } from './主题.js';

export type 输入方案页签 = '键鼠' | '手柄' | '触屏';

export const 输入设备页签: readonly 输入方案页签[] = Object.freeze(['键鼠', '手柄', '触屏']);

export const 键位设置元素 = Object.freeze({
  根类名: '键位设置区块',
  页签类名: '键位设置页签',
  页签按钮类名: '键位设置页签按钮',
  键钮类名: '键位设置键',
  改键类名: '键位设置改键',
  追加类名: '键位设置追加',
  结果文本类名: '键位设置提示'
});

const 提示高亮毫秒 = 1200;
const 手柄轮询毫秒 = 40;

export function 是否正在捕获绑定(): boolean {
  return typeof document !== 'undefined' && document.querySelector(`.${键位设置元素.键钮类名}.is-capturing, .${键位设置元素.改键类名}.is-capturing, .${键位设置元素.追加类名}.is-capturing`) !== null;
}

function 建元素(标签名: string, 类名 = ''): HTMLElement {
  const 节点 = document.createElement(标签名);
  if (类名) 节点.className = 类名;
  return 节点;
}

function 建说明(键: string): HTMLParagraphElement {
  const 节点 = document.createElement('p');
  节点.className = 'settings-note';
  节点.textContent = 取文本(键);
  return 节点;
}

function 绑定按钮文案(键组: readonly string[]): string {
  return 键组.length > 0 ? 键组.map(按键显示名).join(' / ') : 取文本('设置.键位.未绑定');
}

export function 创建键位设置(): HTMLElement {
  const 根 = document.createElement('div');
  根.className = '键位设置区块';
  let 当前页签: 输入方案页签 = '键鼠';
  const 提示 = 建说明('设置.键位.说明') as HTMLParagraphElement;
  提示.className = 'settings-note 键位设置提示';
  提示.setAttribute('role', 'status');
  const 内容 = 建元素('div', '键位设置内容');
  const 页签栏 = 建元素('div', '键位设置页签');
  页签栏.setAttribute('role', 'tablist');

  const 绘制 = (): void => {
    页签栏.replaceChildren(...输入设备页签.map((页签) => {
      const 按钮 = document.createElement('button');
      按钮.type = 'button';
      按钮.className = `键位设置页签按钮${页签 === 当前页签 ? ' is-active' : ''}`;
      按钮.dataset.页签 = 页签;
      按钮.setAttribute('role', 'tab');
      按钮.setAttribute('aria-selected', String(页签 === 当前页签));
      按钮.textContent = 取文本(`设置.键位.页签.${页签}`);
      按钮.addEventListener('click', () => { 当前页签 = 页签; 绘制(); });
      return 按钮;
    }));
    内容.replaceChildren(...构建页面(当前页签, 提示, 绘制));
  };

  根.append(页签栏, 提示, 内容);
  绘制();
  订阅语言变更(绘制);
  return 根;
}

function 构建页面(页签: 输入方案页签, 提示: HTMLElement, 重绘: () => void): HTMLElement[] {
  if (页签 === '手柄') return 构建手柄页(提示, 重绘);
  if (页签 === '触屏') return 构建触屏页();
  return 构建键鼠页(提示, 重绘);
}

function 构建键鼠页(提示: HTMLElement, 重绘: () => void): HTMLElement[] {
  const 绑定 = 读取绑定() as Record<string, string[]>;
  const 冲突集 = new Set<string>();
  for (const 项 of 检测当前绑定冲突(绑定)) {
    冲突集.add(项.动作);
    冲突集.add(项.冲突动作);
  }
  const 表 = document.createElement('table');
  表.className = 'settings-table 键位设置表';
  const 体 = document.createElement('tbody');
  for (const 动作 of 可改键动作列表) {
    const 定义 = 取动作元数据(动作);
    if (!定义) continue;
    const 行 = document.createElement('tr');
    行.dataset.动作 = 动作;
    const 名称 = document.createElement('th');
    名称.scope = 'row';
    名称.textContent = 取文本(定义.名称键);
    const 单元 = document.createElement('td');
    单元.className = '键位设置键列';
    for (const 码 of 绑定[动作] ?? []) {
      const 键钮 = document.createElement('button');
      键钮.type = 'button';
      键钮.className = '键位设置键';
      键钮.dataset.绑定动作 = 动作;
      键钮.dataset.绑定键 = 码;
      键钮.textContent = 按键显示名(码);
      键钮.title = 取文本('设置.键位.解除绑定');
      键钮.addEventListener('click', () => {
        const 结果 = 解除绑定(读取绑定(), 动作, 码);
        if (!结果.成功) return;
        保存绑定(结果.方案);
        提示.textContent = 取文本('设置.键位.已解除').replace('{键}', 按键显示名(码));
        重绘();
      });
      单元.appendChild(键钮);
    }
    const 改键 = document.createElement('button');
    改键.type = 'button';
    改键.className = '键位设置改键';
    改键.id = `键位设置-${动作}`;
    改键.textContent = 绑定按钮文案(绑定[动作] ?? []);
    改键.addEventListener('click', () => 开始捕获键盘(动作, 改键, 提示, 重绘, false));
    单元.appendChild(改键);
    const 追加 = document.createElement('button');
    追加.type = 'button';
    追加.className = '键位设置追加';
    追加.textContent = 取文本('设置.键位.添加绑定');
    追加.addEventListener('click', () => 开始捕获键盘(动作, 追加, 提示, 重绘, true));
    单元.appendChild(追加);
    if (冲突集.has(动作)) 行.classList.add('is-conflict');
    行.append(名称, 单元);
    体.appendChild(行);
  }
  表.appendChild(体);

  const 操作 = 建元素('div', '键位设置操作');
  const 恢复 = document.createElement('button');
  恢复.type = 'button';
  恢复.id = '键位设置-恢复默认';
  恢复.textContent = 取文本('设置.键位.恢复默认');
  恢复.addEventListener('click', () => {
    保存绑定(恢复默认绑定());
    提示.textContent = 取文本('设置.键位.已恢复');
    重绘();
  });
  操作.appendChild(恢复);

  const 导出 = document.createElement('button');
  导出.type = 'button';
  导出.textContent = 取文本('设置.键位.导出');
  const 导入 = document.createElement('button');
  导入.type = 'button';
  导入.textContent = 取文本('设置.键位.导入');
  const 文本域 = document.createElement('textarea');
  文本域.className = '键位设置导入文本';
  文本域.setAttribute('aria-label', 取文本('设置.键位.导入导出'));
  导出.addEventListener('click', () => {
    文本域.value = 导出方案(读取绑定());
    提示.textContent = 取文本('设置.键位.已导出');
  });
  导入.addEventListener('click', () => {
    const 结果 = 导入方案(文本域.value);
    if (!结果.成功) {
      提示.textContent = 取文本('设置.键位.导入失败');
      return;
    }
    保存绑定(结果.方案);
    提示.textContent = 取文本('设置.键位.已导入');
    重绘();
  });
  操作.append(导出, 导入);
  return [表, 操作, 文本域, 建说明('设置.键位.保留键说明')];
}

function 开始捕获键盘(动作: string, 按钮: HTMLButtonElement, 提示: HTMLElement, 重绘: () => void, 追加: boolean): void {
  const 停止 = (): void => {
    按钮.classList.remove('is-capturing');
    window.removeEventListener('keydown', 捕获, true);
    window.removeEventListener('pointerdown', 捕获, true);
  };
  const 捕获 = (事件: Event): void => {
    事件.preventDefault();
    事件.stopImmediatePropagation();
    const 码 = 事件键码(事件);
    停止();
    if (!码 || 码 === 'Escape') return;
    if (是保留键(码)) {
      提示.textContent = 取文本('设置.键位.保留键').replace('{键}', 按键显示名(码));
      return;
    }
    const 当前 = 读取绑定();
    const 结果 = 追加 ? 追加绑定(当前, 动作, 码) : 尝试改绑(当前, 动作, [码]);
    if (!结果.成功) {
      const 冲突名 = 结果.冲突动作 ? 取文本(取动作元数据(结果.冲突动作)?.名称键 ?? '') : '';
      提示.textContent = 结果.原因 === '重复'
        ? 取文本('设置.键位.重复')
        : 取文本('设置.键位.冲突').replace('{动作}', 冲突名);
      return;
    }
    保存绑定(结果.方案);
    提示.textContent = 追加
      ? 取文本('设置.键位.已追加').replace('{键}', 按键显示名(码))
      : 取文本('设置.键位.已绑定').replace('{动作}', 取文本(取动作元数据(动作)?.名称键 ?? '')).replace('{键}', 按键显示名(码));
    重绘();
  };
  按钮.classList.add('is-capturing');
  按钮.textContent = 取文本('设置.键位.按下新键');
  window.addEventListener('keydown', 捕获, true);
  window.addEventListener('pointerdown', 捕获, true);
}

function 构建手柄页(提示: HTMLElement, 重绘: () => void): HTMLElement[] {
  const 映射 = 读取手柄映射();
  const 表 = document.createElement('table');
  表.className = 'settings-table 键位设置表';
  const 体 = document.createElement('tbody');
  for (const 动作 of 手柄动作列表) {
    const 行 = document.createElement('tr');
    const 名称 = document.createElement('th');
    名称.scope = 'row';
    名称.textContent = 取文本(手柄动作名称键[动作]);
    const 单元 = document.createElement('td');
    const 键钮 = document.createElement('button');
    键钮.type = 'button';
    键钮.className = '键位设置键';
    键钮.dataset.绑定动作 = 动作;
    键钮.textContent = 按键名(映射[动作]);
    键钮.addEventListener('click', () => 开始捕获手柄(动作, 键钮, 提示, 重绘));
    单元.appendChild(键钮);
    行.append(名称, 单元);
    体.appendChild(行);
  }
  表.appendChild(体);
  const 操作 = 建元素('div', '键位设置操作');
  const 恢复 = document.createElement('button');
  恢复.type = 'button';
  恢复.textContent = 取文本('设置.键位.恢复默认');
  恢复.addEventListener('click', () => {
    保存手柄映射(恢复默认映射());
    提示.textContent = 取文本('设置.键位.已恢复');
    重绘();
  });
  操作.appendChild(恢复);
  return [表, 操作];
}

function 开始捕获手柄(动作: 手柄动作, 按钮: HTMLButtonElement, 提示: HTMLElement, 重绘: () => void): void {
  const 原 = 按钮.textContent;
  按钮.classList.add('is-capturing');
  按钮.textContent = 取文本('设置.键位.按下手柄键');
  let 计时 = 0;
  const 停 = (): void => {
    if (计时) window.clearInterval(计时);
    计时 = 0;
    按钮.classList.remove('is-capturing');
    按钮.textContent = 原;
  };
  const 检查 = (): void => {
    const pads = navigator.getGamepads?.() ?? [];
    for (const pad of pads) {
      if (!pad?.connected) continue;
      for (let 序 = 0; 序 < (pad.buttons?.length ?? 0); 序 += 1) {
        if (!pad.buttons[序]?.pressed) continue;
        停();
        const 结果 = 尝试手柄绑定(读取手柄映射(), 动作, 序);
        if (!结果.成功) {
          提示.textContent = 取文本('设置.键位.冲突').replace('{动作}', 取文本(手柄动作名称键[结果.冲突动作 ?? 动作]));
          return;
        }
        保存手柄映射(结果.映射);
        提示.textContent = 取文本('设置.键位.已绑定').replace('{动作}', 取文本(手柄动作名称键[动作])).replace('{键}', 按键名(序));
        重绘();
        return;
      }
    }
  };
  计时 = window.setInterval(检查, 手柄轮询毫秒);
  window.setTimeout(停, 提示高亮毫秒 * 2);
}

function 保存并应用(部分: Partial<可访问性偏好>): 可访问性偏好 {
  const 下一个 = 保存可访问性偏好({ ...读取可访问性偏好(), ...部分 });
  应用可访问性偏好(下一个);
  return 下一个;
}

function 建选择行(id: string, 键: string, 选项: readonly string[], 前缀: string, 当前: string, 变更: (值: string) => void): HTMLLabelElement {
  const 选择 = document.createElement('select');
  选择.id = id;
  for (const 值 of 选项) {
    const 项 = document.createElement('option');
    项.value = 值;
    项.textContent = 取文本(`${前缀}.${值}`);
    if (值 === 当前) 项.selected = true;
    选择.appendChild(项);
  }
  选择.addEventListener('change', () => 变更(选择.value));
  const 行 = document.createElement('label');
  行.append(document.createTextNode(取文本(键)), 选择);
  return 行;
}

function 构建触屏页(): HTMLElement[] {
  const 偏好 = 读取可访问性偏好();
  const 内容: HTMLElement[] = [建说明('设置.键位.触屏说明')];

  const 大小行 = document.createElement('label');
  const 大小输入 = document.createElement('input');
  大小输入.type = 'range';
  大小输入.id = '键位设置-触屏大小';
  大小输入.min = String(触屏按钮大小范围.最小);
  大小输入.max = String(触屏按钮大小范围.最大);
  大小输入.step = String(触屏按钮大小范围.步长);
  大小输入.value = String(偏好.触屏按钮大小);
  const 大小输出 = document.createElement('output');
  大小输出.textContent = `${偏好.触屏按钮大小} px`;
  大小输入.addEventListener('input', () => {
    const 值 = Number(大小输入.value);
    大小输出.textContent = `${值} px`;
    const 下一个 = 保存可访问性偏好({ ...读取可访问性偏好(), 触屏按钮大小: 值 });
    大小输入.value = String(下一个.触屏按钮大小);
    大小输出.textContent = `${下一个.触屏按钮大小} px`;
  });
  大小行.append(document.createTextNode(取文本('设置.键位.触屏按钮大小')), 大小输入, 大小输出);

  const 透明行 = document.createElement('label');
  const 透明输入 = document.createElement('input');
  透明输入.type = 'range';
  透明输入.id = '键位设置-触屏透明度';
  透明输入.min = String(触屏透明度范围.最小);
  透明输入.max = String(触屏透明度范围.最大);
  透明输入.step = String(触屏透明度范围.步长);
  透明输入.value = String(偏好.触屏按钮透明度);
  const 透明输出 = document.createElement('output');
  透明输出.textContent = 偏好.触屏按钮透明度.toFixed(2);
  透明输入.addEventListener('input', () => {
    const 值 = Number(透明输入.value);
    透明输出.textContent = 值.toFixed(2);
    const 下一个 = 保存可访问性偏好({ ...读取可访问性偏好(), 触屏按钮透明度: 值 });
    透明输入.value = String(下一个.触屏按钮透明度);
    透明输出.textContent = 下一个.触屏按钮透明度.toFixed(2);
  });
  透明行.append(document.createTextNode(取文本('设置.键位.触屏透明度')), 透明输入, 透明输出);

  const 持握行 = document.createElement('label');
  const 持握选择 = document.createElement('select');
  持握选择.id = '键位设置-持握';
  for (const 方式 of 持握方式列表) {
    const 项 = document.createElement('option');
    项.value = 方式;
    项.textContent = 取文本(`设置.键位.持握.${方式}`);
    if (方式 === 偏好.持握) 项.selected = true;
    持握选择.appendChild(项);
  }
  持握选择.addEventListener('change', () => {
    保存可访问性偏好({ ...读取可访问性偏好(), 持握: 持握选择.value });
  });
  持握行.append(document.createTextNode(取文本('设置.键位.持握')), 持握选择);

  const 缩放行 = document.createElement('label');
  const 缩放输入 = document.createElement('input');
  缩放输入.type = 'range';
  缩放输入.id = '键位设置-界面缩放';
  缩放输入.min = String(界面缩放范围.最小);
  缩放输入.max = String(界面缩放范围.最大);
  缩放输入.step = String(界面缩放范围.步长);
  缩放输入.value = String(偏好.界面缩放);
  const 缩放输出 = document.createElement('output');
  缩放输出.textContent = `${Math.round(偏好.界面缩放 * 100)}%`;
  缩放输入.addEventListener('input', () => {
    const 下一个 = 保存并应用({ 界面缩放: Number(缩放输入.value) });
    缩放输入.value = String(下一个.界面缩放);
    缩放输出.textContent = `${Math.round(下一个.界面缩放 * 100)}%`;
  });
  缩放行.append(document.createTextNode(取文本('设置.无障碍.界面缩放')), 缩放输入, 缩放输出);

  const 震动行 = document.createElement('label');
  const 震动输入 = document.createElement('input');
  震动输入.type = 'range';
  震动输入.id = '键位设置-震动强度';
  震动输入.min = String(震动强度范围.最小);
  震动输入.max = String(震动强度范围.最大);
  震动输入.step = String(震动强度范围.步长);
  震动输入.value = String(偏好.震动强度);
  const 震动输出 = document.createElement('output');
  震动输出.textContent = `${Math.round(偏好.震动强度 * 100)}%`;
  震动输入.addEventListener('input', () => {
    const 下一个 = 保存并应用({ 震动强度: Number(震动输入.value) });
    震动输入.value = String(下一个.震动强度);
    震动输出.textContent = `${Math.round(下一个.震动强度 * 100)}%`;
  });
  震动行.append(document.createTextNode(取文本('设置.无障碍.震动强度')), 震动输入, 震动输出);

  const 色盲行 = 建选择行('键位设置-色盲', '设置.无障碍.色盲', 色盲模式列表, '设置.无障碍.色盲', 偏好.色盲模式, (值) => { 保存并应用({ 色盲模式: 值 as 可访问性偏好['色盲模式'] }); });
  const 动效行 = 建选择行('键位设置-减少动效', '设置.无障碍.减少动效', 减少动效模式列表, '设置.无障碍.减少动效', 偏好.减少动效, (值) => { 保存并应用({ 减少动效: 值 as 可访问性偏好['减少动效'] }); });
  const 字号行 = 建选择行('键位设置-字幕字号', '设置.无障碍.字幕字号', 字号档列表, '设置.无障碍.字幕字号', 偏好.字幕字号, (值) => { 保存并应用({ 字幕字号: 值 as 可访问性偏好['字幕字号'] }); });
  const 背景行 = 建选择行('键位设置-字幕背景', '设置.无障碍.字幕背景', 字幕背景列表, '设置.无障碍.字幕背景', 偏好.字幕背景, (值) => { 保存并应用({ 字幕背景: 值 as 可访问性偏好['字幕背景'] }); });

  内容.push(大小行, 透明行, 持握行, 缩放行, 震动行, 色盲行, 动效行, 字号行, 背景行);
  return 内容;
}

export const 键位设置版本 = 输入方案版本;

export function 导出默认方案(): string {
  return 导出方案(默认方案());
}

export function 方案冲突数量(方案: Record<string, unknown>): number {
  return 检测方案冲突(方案).length;
}
