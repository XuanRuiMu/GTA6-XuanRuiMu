import { 取文本, 订阅语言变更 } from '../locales/index.js';
import { 创建自绘下拉 } from './自绘下拉.js';
import { 可改键动作, 取动作定义 } from '../input/动作.js';
import {
  动作键,
  按键显示名,
  尝试绑定,
  保存绑定,
  读取绑定,
  恢复默认绑定,
  检测冲突,
  事件键码
} from '../input/绑定.js';
import {
  输入参数范围,
  读取鼠标参数,
  读取触屏参数,
  保存鼠标参数,
  保存触屏参数,
  鼠标灵敏度刻度,
  灵敏度百分比
} from '../input/输入参数.js';

function 建元素(标签名: string, 类名 = ''): HTMLElement {
  const 节点 = document.createElement(标签名);
  if (类名) 节点.className = 类名;
  return 节点;
}

function 建标题(键: string): HTMLHeadingElement {
  const 节点 = document.createElement('h3');
  节点.textContent = 取文本(键);
  return 节点;
}

function 建说明(键: string): HTMLParagraphElement {
  const 节点 = document.createElement('p');
  节点.className = 'settings-note';
  节点.textContent = 取文本(键);
  return 节点;
}

function 开关行(id: string, 键: string, 选中: boolean, 变更: (值: boolean) => void): HTMLLabelElement {
  const 输入 = document.createElement('input');
  输入.id = id;
  输入.type = 'checkbox';
  输入.checked = 选中;
  输入.addEventListener('change', () => 变更(输入.checked));
  const 行 = document.createElement('label');
  行.append(document.createTextNode(取文本(键)), 输入);
  return 行;
}

function 滑块行(选项: { id: string; 键: string; 值: number; 最小: number; 最大: number; 步长: number; 显示: (值: number) => string; 变更: (值: number) => void; 刻度?: string[] }): HTMLLabelElement {
  const 输入 = document.createElement('input');
  输入.id = 选项.id;
  输入.type = 'range';
  输入.min = String(选项.最小);
  输入.max = String(选项.最大);
  输入.step = String(选项.步长);
  输入.value = String(选项.值);
  const 输出 = document.createElement('output');
  输出.className = 'settings-value';
  输出.htmlFor = 选项.id;
  输出.textContent = 选项.显示(选项.值);
  输入.setAttribute('aria-valuetext', 输出.textContent);
  输入.addEventListener('input', () => {
    const 值 = Number(输入.value);
    输出.textContent = 选项.显示(值);
    输入.setAttribute('aria-valuetext', 输出.textContent);
    选项.变更(值);
  });
  const 容器 = 建元素('span', 'settings-slider');
  容器.append(输入, 输出);
  const 行 = document.createElement('label');
  行.append(document.createTextNode(取文本(选项.键)), 容器);
  if (选项.刻度 && 选项.刻度.length > 0) {
    const 刻度栏 = 建元素('span', '输入刻度');
    for (const 文案 of 选项.刻度) {
      const 格 = 建元素('span', '');
      格.textContent = 文案;
      刻度栏.appendChild(格);
    }
    行.appendChild(刻度栏);
  }
  return 行;
}

function 选择行(id: string, 键: string, 选项表: Array<[string, string]>, 当前: string, 变更: (值: string) => void): HTMLLabelElement {
  let 当前值 = 当前;
  const 控件 = 创建自绘下拉({
    编号: id,
    取选项: () => 选项表.map(([值, 文案]) => ({ 值: 值, 文案 })),
    取值: () => 当前值,
    变更: (选择) => { 当前值 = 选择.值; 变更(选择.值); }
  });
  const 行 = document.createElement('label');
  行.append(document.createTextNode(取文本(键)), 控件.触发器);
  return 行;
}

function 保存触屏(部分: Record<string, unknown>): void {
  保存触屏参数({ ...读取触屏参数(), ...部分 });
  window.dispatchEvent(new Event('leonida:输入参数变更'));
}

function 保存鼠标(部分: Record<string, unknown>): void {
  保存鼠标参数({ ...读取鼠标参数(), ...部分 });
  window.dispatchEvent(new Event('leonida:输入参数变更'));
}

export function 是否正在捕获改键(): boolean {
  return typeof document !== 'undefined' && document.querySelector('.输入改键键.is-capturing') !== null;
}

export function 创建输入设置(): HTMLElement {
  const 区块 = document.createElement('div');
  区块.className = '输入设置区块';

  const 绘制 = () => {
    区块.replaceChildren(...构建内容());
  };

  绘制();
  订阅语言变更(绘制);
  return 区块;
}

function 构建内容(): HTMLElement[] {
  const 鼠标 = 读取鼠标参数();
  const 触屏 = 读取触屏参数();
  const 内容: HTMLElement[] = [];

  内容.push(建说明('设置.输入.说明'));

  内容.push(建标题('设置.输入.视角'));
  内容.push(滑块行({
    id: 'settings-input-mouse-sens',
    键: '设置.输入.鼠标灵敏度',
    值: 鼠标.鼠标灵敏度,
    最小: 输入参数范围.鼠标灵敏度.最小,
    最大: 输入参数范围.鼠标灵敏度.最大,
    步长: 输入参数范围.鼠标灵敏度.步长,
    显示: (值) => `${灵敏度百分比(值, '鼠标灵敏度')} %`,
    变更: (值) => 保存鼠标参数({ ...读取鼠标参数(), 鼠标灵敏度: 值 }),
    刻度: 鼠标灵敏度刻度.map((_, 序号) => 取文本(`设置.输入.档位${序号 + 1}`))
  }));
  内容.push(开关行('settings-input-invert-y', '设置.输入.反转Y', 鼠标.反转Y, (值) => 保存鼠标参数({ ...读取鼠标参数(), 反转Y: 值 })));
  内容.push(开关行('settings-input-pointer-lock', '设置.输入.指针锁', 鼠标.指针锁, (值) => 保存鼠标({ 指针锁: 值 })));
  内容.push(选择行(
    'settings-input-aim-mode',
    '设置.输入.瞄准模式',
    [['按住', 取文本('设置.输入.瞄准模式.按住')], ['切换', 取文本('设置.输入.瞄准模式.切换')]],
    鼠标.瞄准模式,
    (值) => 保存鼠标({ 瞄准模式: 值 })
  ));

  内容.push(建标题('设置.输入.触屏'));
  内容.push(滑块行({
    id: 'settings-input-touch-sens',
    键: '设置.输入.触屏灵敏度',
    值: 触屏.触屏灵敏度,
    最小: 输入参数范围.触屏灵敏度.最小,
    最大: 输入参数范围.触屏灵敏度.最大,
    步长: 输入参数范围.触屏灵敏度.步长,
    显示: (值) => `${灵敏度百分比(值, '触屏灵敏度')} %`,
    变更: (值) => 保存触屏({ 触屏灵敏度: 值 })
  }));
  内容.push(滑块行({
    id: 'settings-input-stick-size',
    键: '设置.输入.摇杆大小',
    值: 触屏.摇杆直径,
    最小: 输入参数范围.摇杆直径.最小,
    最大: 输入参数范围.摇杆直径.最大,
    步长: 输入参数范围.摇杆直径.步长,
    显示: (值) => `${Math.round(值)} px`,
    变更: (值) => 保存触屏({ 摇杆直径: 值 })
  }));
  内容.push(滑块行({
    id: 'settings-input-stick-deadzone',
    键: '设置.输入.摇杆死区',
    值: 触屏.摇杆死区,
    最小: 输入参数范围.摇杆死区.最小,
    最大: 输入参数范围.摇杆死区.最大,
    步长: 输入参数范围.摇杆死区.步长,
    显示: (值) => Number(值).toFixed(2),
    变更: (值) => 保存触屏({ 摇杆死区: 值 })
  }));
  内容.push(滑块行({
    id: 'settings-input-longpress-ms',
    键: '设置.输入.长按阈值',
    值: 触屏.长按阈值毫秒,
    最小: 输入参数范围.长按阈值毫秒.最小,
    最大: 输入参数范围.长按阈值毫秒.最大,
    步长: 输入参数范围.长按阈值毫秒.步长,
    显示: (值) => `${Math.round(值)} ms`,
    变更: (值) => 保存触屏({ 长按阈值毫秒: 值 })
  }));
  内容.push(滑块行({
    id: 'settings-input-longpress-px',
    键: '设置.输入.长按位移',
    值: 触屏.长按位移像素,
    最小: 输入参数范围.长按位移像素.最小,
    最大: 输入参数范围.长按位移像素.最大,
    步长: 输入参数范围.长按位移像素.步长,
    显示: (值) => `${Math.round(值)} px`,
    变更: (值) => 保存触屏({ 长按位移像素: 值 })
  }));
  内容.push(选择行(
    'settings-input-stick-hand',
    '设置.输入.摇杆位置',
    [['左', 取文本('设置.输入.摇杆左手')], ['右', 取文本('设置.输入.摇杆右手')]],
    触屏.摇杆左手 ? '左' : '右',
    (值) => 保存触屏({ 摇杆左手: 值 === '左' })
  ));
  内容.push(开关行('settings-input-split', '设置.输入.分屏控制', 触屏.分屏控制, (值) => 保存触屏({ 分屏控制: 值 })));
  内容.push(开关行('settings-input-double-tap', '设置.输入.双击冲刺', 触屏.双击冲刺, (值) => 保存触屏({ 双击冲刺: 值 })));
  内容.push(开关行('settings-input-crouch-toggle', '设置.输入.潜行切换', 触屏.潜行切换, (值) => 保存触屏({ 潜行切换: 值 })));
  内容.push(开关行('settings-input-aim-button', '设置.输入.显示瞄准按钮', 触屏.显示瞄准按钮, (值) => 保存触屏({ 显示瞄准按钮: 值 })));
  内容.push(选择行(
    'settings-input-aim-semantics',
    '设置.输入.瞄准按钮语义',
    [
      ['点击切换', 取文本('设置.输入.瞄准按钮语义.点击切换')],
      ['长按按住', 取文本('设置.输入.瞄准按钮语义.长按按住')],
      ['混合', 取文本('设置.输入.瞄准按钮语义.混合')]
    ],
    触屏.瞄准按钮语义,
    (值) => 保存触屏({ 瞄准按钮语义: 值 })
  ));
  内容.push(开关行('settings-input-ads-fire', '设置.输入.一键开镜开火', 触屏.一键开镜开火, (值) => 保存触屏({ 一键开镜开火: 值 })));
  内容.push(开关行('settings-input-interact-button', '设置.输入.显示交互按钮', 触屏.显示交互按钮, (值) => 保存触屏({ 显示交互按钮: 值 })));

  内容.push(建标题('设置.输入.改键'));
  内容.push(建说明('设置.输入.改键说明'));
  const 冲突提示 = 建说明('设置.输入.改键说明') as HTMLParagraphElement;
  冲突提示.textContent = '';
  冲突提示.className = 'settings-note 输入冲突提示';
  冲突提示.setAttribute('role', 'status');
  内容.push(冲突提示);
  内容.push(建改键表(冲突提示));

  const 恢复 = document.createElement('button');
  恢复.id = 'settings-input-reset';
  恢复.type = 'button';
  恢复.textContent = 取文本('设置.输入.恢复默认');
  恢复.addEventListener('click', () => {
    保存绑定(恢复默认绑定());
    冲突提示.textContent = 取文本('设置.输入.已恢复');
    const 页 = document.getElementById('设置页-控制');
    const 表 = 页?.querySelector('.输入改键表');
    if (表) 表.replaceWith(建改键表(冲突提示));
  });
  内容.push(恢复);

  return 内容;
}

function 建改键表(冲突提示: HTMLElement): HTMLTableElement {
  const 表 = document.createElement('table');
  表.className = 'settings-table 输入改键表';
  const 体 = document.createElement('tbody');

  let 捕获中: string | null = null;
  let 捕获按钮: HTMLButtonElement | null = null;

  const 停止监听 = () => {
    window.removeEventListener('keydown', 捕获, true);
    window.removeEventListener('pointerdown', 捕获, true);
  };

  const 停止捕获 = () => {
    停止监听();
    捕获按钮?.classList.remove('is-capturing');
    捕获中 = null;
    捕获按钮 = null;
  };

  const 重建 = () => {
    const 新表 = 建改键表(冲突提示);
    表.replaceWith(新表);
  };

  const 标记冲突 = (动作: string) => {
    const 行 = 表.querySelector(`[data-动作="${动作}"]`);
    if (!行) return;
    行.classList.add('is-conflict');
    window.setTimeout(() => 行.classList.remove('is-conflict'), 1200);
  };

  const 捕获 = (事件: Event) => {
    if (!捕获中) return;
    事件.preventDefault();
    事件.stopImmediatePropagation();
    const 动作 = 捕获中;
    const 码 = 事件键码(事件);
    if (!码 || 码 === 'Escape') {
      停止捕获();
      重建();
      return;
    }
    const 结果 = 尝试绑定(读取绑定(), 动作, [码]);
    停止捕获();
    if (!结果.成功) {
      const 冲突名 = 结果.冲突动作 ? 取文本(取动作定义(结果.冲突动作)?.名称键 ?? '') : '';
      冲突提示.textContent = 取文本('设置.输入.冲突').replace('{动作}', 冲突名);
      标记冲突(动作);
      重建();
      return;
    }
    保存绑定(结果.绑定);
    冲突提示.textContent = 取文本('设置.输入.已绑定')
      .replace('{动作}', 取文本(取动作定义(动作)?.名称键 ?? ''))
      .replace('{键}', 按键显示名(码));
    重建();
  };

  const 开始捕获 = (动作: string, 按钮: HTMLButtonElement) => {
    if (捕获中) 停止捕获();
    捕获中 = 动作;
    捕获按钮 = 按钮;
    按钮.classList.add('is-capturing');
    按钮.textContent = 取文本('设置.输入.按下新键');
    window.addEventListener('keydown', 捕获, true);
    window.addEventListener('pointerdown', 捕获, true);
  };

  const 冲突动作集 = new Set<string>();
  for (const 项 of 检测冲突(读取绑定())) {
    冲突动作集.add(项.动作);
    冲突动作集.add(项.冲突动作);
  }

  for (const 动作 of 可改键动作) {
    const 定义 = 取动作定义(动作);
    if (!定义) continue;
    const 行 = document.createElement('tr');
    行.dataset.动作 = 动作;
    const 名称 = document.createElement('th');
    名称.scope = 'row';
    名称.textContent = 取文本(定义.名称键);
    const 单元 = document.createElement('td');
    const 键钮 = document.createElement('button');
    键钮.type = 'button';
    键钮.className = '输入改键键';
    键钮.id = `settings-bind-${动作}`;
    键钮.textContent = 动作键(动作).map(按键显示名).join(' / ') || '—';
    if (冲突动作集.has(动作)) 键钮.classList.add('is-conflict');
    键钮.addEventListener('click', () => 开始捕获(动作, 键钮));
    单元.appendChild(键钮);
    行.append(名称, 单元);
    体.appendChild(行);
  }
  表.appendChild(体);
  return 表;
}
