import { 写本地 } from '../../../shared/domain/静默异常.js';
export const 地图类别定义 = Object.freeze([
  Object.freeze({ 编号: '商店', 图标: 'i-bag', 颜色: '#ffb347', 标题键: '地图.类别.商店', 场所: true }),
  Object.freeze({ 编号: '住宅', 图标: 'i-badge', 颜色: '#a8e05f', 标题键: '地图.类别.住宅', 场所: true }),
  Object.freeze({ 编号: '治安', 图标: 'i-shield', 颜色: '#4f8cff', 标题键: '地图.类别.治安', 场所: true }),
  Object.freeze({ 编号: '医疗', 图标: 'i-heart', 颜色: '#ff6b6b', 标题键: '地图.类别.医疗', 场所: true }),
  Object.freeze({ 编号: '金融', 图标: 'i-golden', 颜色: '#ffd700', 标题键: '地图.类别.金融', 场所: true }),
  Object.freeze({ 编号: '娱乐', 图标: 'i-sound', 颜色: '#ff5fd2', 标题键: '地图.类别.娱乐', 场所: true }),
  Object.freeze({ 编号: '文化', 图标: 'i-camera', 颜色: '#b08cff', 标题键: '地图.类别.文化', 场所: true }),
  Object.freeze({ 编号: '办公', 图标: 'i-focus', 颜色: '#7fb3ff', 标题键: '地图.类别.办公', 场所: true }),
  Object.freeze({ 编号: '工业', 图标: 'i-box', 颜色: '#b9c2cc', 标题键: '地图.类别.工业', 场所: true }),
  Object.freeze({ 编号: '交通', 图标: 'i-car', 颜色: '#5ad1ff', 标题键: '地图.类别.交通', 场所: true }),
  Object.freeze({ 编号: '玩法', 图标: 'i-dumbbell', 颜色: '#7ee0ff', 标题键: '地图.类别.玩法', 场所: false }),
  Object.freeze({ 编号: '收藏', 图标: 'i-gem', 颜色: '#c9a3ff', 标题键: '地图.类别.收藏', 场所: false }),
  Object.freeze({ 编号: '发现', 图标: 'i-eye', 颜色: '#6fe6c8', 标题键: '地图.类别.发现', 场所: false }),
  Object.freeze({ 编号: '任务', 图标: 'i-flag', 颜色: '#ff7ab0', 标题键: '地图.类别.任务', 场所: false })
]);

export const 场所类别定义 = Object.freeze(地图类别定义.filter(类别 => 类别.场所 === true));

const 用途类别表 = Object.freeze({
  商业: '商店',
  住宅: '住宅',
  住宿: '住宅',
  治安: '治安',
  医疗: '医疗',
  金融: '金融',
  娱乐: '娱乐',
  文化: '文化',
  宗教: '文化',
  办公: '办公',
  工业: '工业',
  交通: '交通'
});

export function 场所类别(用途) {
  return Object.hasOwn(用途类别表, 用途) ? 用途类别表[用途] : '商店';
}

export function 类别定义(编号) {
  return 地图类别定义.find(类别 => 类别.编号 === 编号) || null;
}

export const 筛选存储键 = 'leonida.mapFilters';
export const 筛选变更事件 = 'leonida:map-filter';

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
  写本地(筛选存储键, JSON.stringify(归一化筛选(状态)));
}

let 运行时状态 = null;

export function 当前筛选() {
  if (!运行时状态) 运行时状态 = 读取筛选();
  return 运行时状态;
}

export function 应用筛选(状态, 持久化 = true) {
  运行时状态 = 归一化筛选(状态);
  if (持久化) 保存筛选(运行时状态);
  if (typeof globalThis.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
    globalThis.dispatchEvent(new CustomEvent(筛选变更事件, { detail: 运行时状态 }));
  }
  return 运行时状态;
}

export function 订阅筛选(回调) {
  const 处理 = event => 回调(event?.detail ?? 当前筛选());
  if (typeof globalThis.addEventListener === 'function') globalThis.addEventListener(筛选变更事件, 处理);
  return () => {
    if (typeof globalThis.removeEventListener === 'function') globalThis.removeEventListener(筛选变更事件, 处理);
  };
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

export function 启用类别数量(状态) {
  const 规范化 = 归一化筛选(状态);
  return 地图类别定义.reduce((数, 类别) => 数 + (规范化[类别.编号] ? 1 : 0), 0);
}

export function 兴趣点可见(状态, 类别) {
  return 归一化筛选(状态)[类别] === true;
}
