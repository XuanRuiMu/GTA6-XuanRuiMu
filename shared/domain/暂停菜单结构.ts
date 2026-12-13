export type 暂停页签编号 = '主角' | '地图' | '简报' | '进度';

export type 暂停页签定义项 = Readonly<{
  编号: 暂停页签编号;
  按钮id: string;
  页面id: string;
  标题键: string;
}>;

export const 暂停页签定义: readonly 暂停页签定义项[] = Object.freeze([
  Object.freeze({ 编号: '主角' as const, 按钮id: 'pause-profile', 页面id: 'pause-page-主角', 标题键: '暂停.主角' }),
  Object.freeze({ 编号: '地图' as const, 按钮id: 'pause-map', 页面id: 'pause-page-地图', 标题键: '暂停.地图' }),
  Object.freeze({ 编号: '简报' as const, 按钮id: 'pause-brief', 页面id: 'pause-page-简报', 标题键: '暂停.简报' }),
  Object.freeze({ 编号: '进度' as const, 按钮id: 'pause-progress', 页面id: 'pause-page-进度', 标题键: '暂停.进度' })
] as const);

export const 暂停页签标题键 = (编号: 暂停页签编号): string => {
  const 定义 = 暂停页签定义.find(项 => 项.编号 === 编号) ?? 暂停页签定义[0];
  return 定义.标题键;
};

export function 下一个暂停页签(编号: unknown, 偏移: unknown): 暂停页签编号 {
  const 总数 = 暂停页签定义.length;
  const 序号 = 暂停页签定义.findIndex(定义 => 定义.编号 === String(编号));
  const 步 = Number.isFinite(Number(偏移)) ? Math.trunc(Number(偏移)) : 0;
  const 起点 = 序号 >= 0 ? 序号 : 0;
  return 暂停页签定义[((起点 + 步) % 总数 + 总数) % 总数].编号;
}

export type 主菜单归属 = Readonly<Record<string, 暂停页签编号>>;

export const 主菜单页签归属: 主菜单归属 = Object.freeze({
  地图: '地图',
  游戏: '进度',
  商店: '进度',
  帮助: '进度',
  摄影棚: '进度',
  设置: '进度',
  重试检查点: '简报',
  重启任务: '简报',
  退出: '进度'
});
