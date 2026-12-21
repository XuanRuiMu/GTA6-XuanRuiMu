import { 按键名, 默认手柄映射, type 手柄动作, type 手柄映射表 } from './手柄映射.js';
import { 订阅语言变更 } from '../locales/index.js';
import { 取当前绑定 } from '../input/绑定.js';
import { 动作键显示 } from '../input/按键文案.js';
import * as 意图 from '../input/意图.js';

export type 输入设备 = '键盘' | '手柄';

export const 键盘提示动作表: Readonly<Record<string, string>> = Object.freeze({
  射击: '攻击',
  瞄准: '瞄准',
  上车: '上车',
  跳跃: '跳跃',
  换弹: '装填',
  手机: '手机',
  地图: '地图',
  奔跑: '冲刺',
  投掷: '攻击',
  下潜: '下潜',
  上浮: '上浮',
  返回: '返回',
  交互: '交互',
  控场: '控场',
  玩法提交: '玩法提交',
  玩法结算: '玩法结算',
  玩法放弃: '玩法放弃'
});

export function 键盘提示表(): Readonly<Record<string, string>> {
  const 绑定 = 取当前绑定() as Record<string, string[]>;
  const 结果: Record<string, string> = {};
  const 交互动作 = 意图.取交互动作(意图.取上下文());
  for (const [提示动作, 动作] of Object.entries(键盘提示动作表)) {
    const 显示 = 动作键显示(动作 === '交互' ? 交互动作 : 动作, 绑定, '键鼠');
    if (显示) 结果[提示动作] = 显示;
  }
  const 首 = 动作键显示('快捷栏1', 绑定, '键鼠');
  const 末 = 动作键显示('快捷栏9', 绑定, '键鼠');
  if (首 && 末) 结果.切武器 = `${首}-${末}`;
  return Object.freeze(结果);
}

export const 手柄固定提示表: Readonly<Record<string, string>> = Object.freeze({
  投掷: 'RB',
  下潜: 'LS↓',
  上浮: 'LS↑',
  返回: 'B'
});

export function 手柄提示表(映射: 手柄映射表 = 默认手柄映射): Record<string, string> {
  const 结果: Record<string, string> = { ...手柄固定提示表 };
  for (const [动作, 键] of Object.entries(映射)) 结果[动作] = 按键名(Number(键));
  return 结果;
}

export function 提示文本(动作: string, 设备: 输入设备, 映射: 手柄映射表 = 默认手柄映射): string {
  if (设备 === '手柄') return 手柄提示表(映射)[动作] ?? '';
  return 键盘提示表()[动作] ?? '';
}

export function 由事件判定设备(事件: { code?: string; gamepad?: unknown; sourceCapabilities?: unknown } | null | undefined): 输入设备 | null {
  if (!事件) return null;
  if (事件.gamepad) return '手柄';
  const 代码 = String(事件.code ?? '');
  if (!代码) return null;
  if (代码.startsWith('Gamepad')) return '手柄';
  return '键盘';
}

export function 动作键帽(动作: 手柄动作, 设备: 输入设备, 映射: 手柄映射表 = 默认手柄映射): string {
  return 提示文本(动作, 设备, 映射);
}

export function 安装输入设备切换(选项: { 文档?: Document; 取映射?: () => 手柄映射表; 初始?: 输入设备 } = {}): { 当前(): 输入设备; 销毁(): void; 切换(设备: 输入设备): void } {
  const 文档 = 选项.文档 ?? globalThis.document;
  const 取映射 = 选项.取映射 ?? (() => 默认手柄映射);
  let 设备: 输入设备 = 选项.初始 ?? '键盘';

  const 应用 = () => {
    const 根 = 文档?.body;
    if (!根) return;
    根.dataset.输入设备 = 设备;
    for (const 元素 of Array.from(文档.querySelectorAll<HTMLElement>('[data-提示动作]'))) {
      const 动作 = 元素.dataset.提示动作 as 手柄动作;
      if (!动作) continue;
      const 文案 = 提示文本(动作, 设备, 取映射());
      if (文案) 元素.textContent = 文案;
    }
    (globalThis as unknown as { dispatchEvent?: (事件: unknown) => void }).dispatchEvent?.(new CustomEvent('leonida:input-device', { detail: 设备 }));
  };

  const 切换 = (下一个: 输入设备) => {
    if (下一个 === 设备) return;
    设备 = 下一个;
    应用();
  };

  const 键盘事件 = (事件: Event) => {
    const 判定 = 由事件判定设备(事件 as { code?: string; gamepad?: unknown });
    if (判定) 切换(判定);
  };
  const 手柄事件 = () => 切换('手柄');

  文档?.addEventListener?.('keydown', 键盘事件, true);
  const 全局 = globalThis as unknown as { addEventListener?: (类型: string, 函数: () => void) => void; removeEventListener?: (类型: string, 函数: () => void) => void };
  全局.addEventListener?.('gamepadconnected', 手柄事件);
  全局.addEventListener?.('leonida:gamepad-input', 手柄事件);
  应用();
  const 注销语言变更 = 订阅语言变更(应用);

  return {
    当前: () => 设备,
    切换,
    销毁() {
      注销语言变更();
      文档?.removeEventListener?.('keydown', 键盘事件, true);
      全局.removeEventListener?.('gamepadconnected', 手柄事件);
      全局.removeEventListener?.('leonida:gamepad-input', 手柄事件);
    }
  };
}
