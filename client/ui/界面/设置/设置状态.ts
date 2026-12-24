export const 设置标签定义 = [
  { 编号: '显示', 标题键: '设置.标签.显示', 图标: '#i-eye' },
  { 编号: '画面', 标题键: '设置.标签.画面', 图标: '#i-camera' },
  { 编号: '音量', 标题键: '设置.标签.音量', 图标: '#i-sound' },
  { 编号: '控制', 标题键: '设置.标签.控制', 图标: '#i-walk' },
  { 编号: '游戏', 标题键: '设置.标签.游戏', 图标: '#i-twilight' },
  { 编号: '无障碍', 标题键: '设置.标签.无障碍', 图标: '#i-focus' },
  { 编号: '账号', 标题键: '设置.标签.账号', 图标: '#i-badge' },
  { 编号: '反馈', 标题键: '设置.标签.反馈', 图标: '#i-chat' },
  { 编号: '关于', 标题键: '设置.标签.关于', 图标: '#i-box' }
] as const;

export type 设置标签编号 = (typeof 设置标签定义)[number]['编号'];

export const 版本号 = '0.1.0';

export type 设置窗口模式状态 = { 可用: string[]; 当前: string; 就绪: boolean };
export type 设置手柄状态 = { 已连接: boolean; 名称: string };
export type 设置画质建议 = { 建议档位?: string | null; p50毫秒?: number } | null;

export const 设置状态 = {
  当前标签: '显示' as 设置标签编号,
  首次打开已挂载: false,
  撤销可用: false,
  反馈未读: 0,
  说明标题键: null as string | null,
  说明键: null as string | null,
  恢复提示键: '',
  窗口模式: { 可用: [], 当前: '', 就绪: false } as 设置窗口模式状态,
  手柄状态: { 已连接: false, 名称: '' } as 设置手柄状态,
  画质建议: null as 设置画质建议,
  文字缩放: 1,
  对比度: false,
  读屏: true,
  引导开启: true
};

const 订阅者 = new Set<() => void>();

export function 订阅设置状态(回调: () => void): () => void {
  订阅者.add(回调);
  return () => { 订阅者.delete(回调); };
}

export function 通知设置状态(): void {
  for (const 回调 of 订阅者) 回调();
}

export function 设置当前标签(编号: 设置标签编号): void {
  设置状态.当前标签 = 编号;
  通知设置状态();
}

export function 标记首次打开已挂载(): void {
  if (设置状态.首次打开已挂载) return;
  设置状态.首次打开已挂载 = true;
  通知设置状态();
}

export function 设置撤销可用(可用: boolean): void {
  if (设置状态.撤销可用 === 可用) return;
  设置状态.撤销可用 = 可用;
  通知设置状态();
}

export function 设置反馈未读(数: number): void {
  if (设置状态.反馈未读 === 数) return;
  设置状态.反馈未读 = 数;
  通知设置状态();
}

export function 设置说明(标题键: string | null, 说明键: string | null): void {
  设置状态.说明标题键 = 标题键;
  设置状态.说明键 = 说明键;
  通知设置状态();
}

export function 设置恢复提示(键: string): void {
  if (设置状态.恢复提示键 === 键) return;
  设置状态.恢复提示键 = 键;
  通知设置状态();
}

export function 设置窗口模式状态(状态: 设置窗口模式状态): void {
  设置状态.窗口模式 = 状态;
  通知设置状态();
}

export function 设置手柄状态(状态: 设置手柄状态): void {
  设置状态.手柄状态 = 状态;
  通知设置状态();
}

export function 设置画质建议(建议: 设置画质建议): void {
  设置状态.画质建议 = 建议;
  通知设置状态();
}

export function 设置文字缩放值(值: number): void {
  if (设置状态.文字缩放 === 值) return;
  设置状态.文字缩放 = 值;
  通知设置状态();
}

export function 设置对比度值(值: boolean): void {
  if (设置状态.对比度 === 值) return;
  设置状态.对比度 = 值;
  通知设置状态();
}

export function 设置读屏值(值: boolean): void {
  if (设置状态.读屏 === 值) return;
  设置状态.读屏 = 值;
  通知设置状态();
}

export function 设置引导开启(开启: boolean): void {
  if (设置状态.引导开启 === 开启) return;
  设置状态.引导开启 = 开启;
  通知设置状态();
}

export type 设置动作表 = {
  关闭设置: () => void;
  显示引导: () => void;
  关闭引导: () => void;
  采纳画质建议: () => boolean;
  设置窗口模式: (模式: string) => void;
  设置文字缩放: (缩放: unknown) => void;
  设置对比度: (开启: boolean) => void;
  设置读屏: (开启: boolean) => void;
  退出登录: () => void;
  销毁反馈: () => void;
  挂载反馈: (容器: HTMLElement) => void;
};

let 动作表: Partial<设置动作表> = {};

export function 注册设置动作(动作: Partial<设置动作表>): void {
  动作表 = { ...动作表, ...动作 };
}

export function 取设置动作(): Partial<设置动作表> {
  return 动作表;
}

export function 清空设置动作(): void {
  动作表 = {};
}
