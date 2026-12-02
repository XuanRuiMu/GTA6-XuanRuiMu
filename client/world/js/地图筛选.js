export const 地图类别定义 = Object.freeze([
  Object.freeze({ 编号: '商店', 图标: 'i-bag', 颜色: '#ffd34d', 标题键: '地图.类别.商店' }),
  Object.freeze({ 编号: '玩法', 图标: 'i-dumbbell', 颜色: '#7ee0ff', 标题键: '地图.类别.玩法' }),
  Object.freeze({ 编号: '收藏', 图标: 'i-gem', 颜色: '#c9a3ff', 标题键: '地图.类别.收藏' }),
  Object.freeze({ 编号: '发现', 图标: 'i-eye', 颜色: '#6fe6c8', 标题键: '地图.类别.发现' }),
  Object.freeze({ 编号: '任务', 图标: 'i-flag', 颜色: '#ff7ab0', 标题键: '地图.类别.任务' })
]);

export const 筛选存储键 = 'leonida.mapFilters';

export function 归一化筛选(原始值) {
  const 状态 = {};
  for (const 类别 of 地图类别定义) 状态[类别.编号] = true;
  let 数据 = 原始值;
  if (typeof 原始值 === 'string') {
    try {
      数据 = JSON.parse(原始值);
    } catch {
      return 状态;
    }
  }
  if (!数据 || typeof 数据 !== 'object' || Array.isArray(数据)) return 状态;
  for (const 类别 of 地图类别定义) {
    if (Object.hasOwn(数据, 类别.编号)) 状态[类别.编号] = 数据[类别.编号] !== false;
  }
  return 状态;
}

export function 读取筛选() {
  try {
    return 归一化筛选(localStorage.getItem(筛选存储键));
  } catch {
    return 归一化筛选(null);
  }
}

export function 保存筛选(状态) {
  try {
    localStorage.setItem(筛选存储键, JSON.stringify(归一化筛选(状态)));
  } catch {}
}

export function 切换筛选(状态, 类别) {
  const 下一 = 归一化筛选(状态);
  if (!Object.hasOwn(下一, 类别)) return 下一;
  下一[类别] = !下一[类别];
  return 下一;
}

export function 设置全部筛选(启用) {
  const 状态 = {};
  for (const 类别 of 地图类别定义) 状态[类别.编号] = Boolean(启用);
  return 状态;
}

export function 启用类别列表(状态) {
  const 规范化 = 归一化筛选(状态);
  return 地图类别定义.filter(类别 => 规范化[类别.编号]).map(类别 => 类别.编号);
}

export function 兴趣点可见(状态, 类别) {
  return 归一化筛选(状态)[类别] === true;
}
