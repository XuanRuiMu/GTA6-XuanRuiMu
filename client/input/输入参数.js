import { 瞄准按钮语义列表, 瞄准模式列表 } from '../../shared/domain/输入方案.js';
import { 写本地, 记录静默异常 } from '../../shared/domain/静默异常.js';

export const 鼠标参数存储键 = 'leonida.input.mouse';
export const 触屏参数存储键 = 'leonida.input.touch';
export const 输入参数版本 = 1;

export const 默认鼠标参数 = Object.freeze({
  鼠标灵敏度: 1,
  反转Y: false,
  指针锁: true,
  瞄准模式: '按住'
});

export const 默认触屏参数 = Object.freeze({
  触屏灵敏度: 1,
  摇杆直径: 124,
  摇杆死区: 0.15,
  摇杆左手: true,
  分屏控制: true,
  双击冲刺: true,
  潜行切换: false,
  长按阈值毫秒: 350,
  长按位移像素: 12,
  瞄准长按毫秒: 180,
  显示瞄准按钮: true,
  瞄准按钮语义: '混合',
  一键开镜开火: false,
  显示交互按钮: true
});

export const 默认输入参数 = Object.freeze({ ...默认鼠标参数, ...默认触屏参数 });

export const 鼠标灵敏度刻度 = Object.freeze([0.2, 1, 3]);
export const 灵敏度三档比例 = Object.freeze([1, 5, 15]);

export const 输入参数范围 = Object.freeze({
  鼠标灵敏度: { 最小: 0.2, 最大: 3, 步长: 0.05 },
  触屏灵敏度: { 最小: 0.2, 最大: 3, 步长: 0.05 },
  摇杆直径: { 最小: 96, 最大: 160, 步长: 4 },
  摇杆死区: { 最小: 0, 最大: 0.3, 步长: 0.01 },
  长按阈值毫秒: { 最小: 150, 最大: 1000, 步长: 10 },
  长按位移像素: { 最小: 4, 最大: 48, 步长: 1 },
  瞄准长按毫秒: { 最小: 120, 最大: 400, 步长: 10 },
  镜头距离倍率: { 最小: 0.45, 最大: 2.4, 步长: 0.08 }
});

export const 镜头距离范围 = 输入参数范围.镜头距离倍率;
export const 镜头距离默认倍率 = 1;
export const 滚轮缩放步长 = 镜头距离范围.步长;

export const 跟随镜头参数默认 = Object.freeze({
  转向速率: 1.2,
  接入角: 0.3,
  让路秒: 0.4
});

export const 跟随镜头参数范围 = Object.freeze({
  转向速率: Object.freeze({ 最小: 0, 最大: 6, 步长: 0.1 }),
  接入角: Object.freeze({ 最小: 0, 最大: Math.PI / 2, 步长: 0.02 }),
  让路秒: Object.freeze({ 最小: 0, 最大: 2, 步长: 0.05 })
});

export const 捏合缩放系数 = 0.004;
export const 手柄缩放系数 = 0.9;
export const 镜头距离逼近速率 = 9;

export function 夹镜头倍率(倍率) {
  const 数 = Number(倍率);
  if (!Number.isFinite(数)) return 镜头距离默认倍率;
  return Math.max(镜头距离范围.最小, Math.min(镜头距离范围.最大, 数));
}

export function 推进镜头倍率(当前, 目标, dt, 速率 = 镜头距离逼近速率) {
  const 现 = 夹镜头倍率(当前);
  const 目 = 夹镜头倍率(目标);
  const 秒 = Number(dt);
  const 速 = Number(速率);
  if (!Number.isFinite(秒) || 秒 <= 0) return 现;
  const 系数 = 1 - Math.exp(-秒 * (Number.isFinite(速) ? Math.max(0, 速) : 镜头距离逼近速率));
  const 新 = 现 + (目 - 现) * 系数;
  return 目 > 现 ? Math.min(目, 新) : Math.max(目, 新);
}

function 夹(值, 键) {
  const 范围 = 输入参数范围[键];
  const 回退 = 默认输入参数[键];
  if (值 === null || 值 === undefined || 值 === '') return 回退;
  const 数 = Number(值);
  if (!Number.isFinite(数)) return 回退;
  return Math.max(范围.最小, Math.min(范围.最大, 数));
}

function 布尔(值, 回退) {
  if (值 === null || 值 === undefined || 值 === '') return 回退;
  if (typeof 值 === 'string') return 值 !== '0' && 值 !== 'false';
  return 值 === true;
}

function 枚举(值, 列表, 回退) {
  return typeof 值 === 'string' && 列表.includes(值) ? 值 : 回退;
}

export function 归一化鼠标参数(原) {
  const 源 = 原 && typeof 原 === 'object' ? 原 : {};
  return {
    鼠标灵敏度: 夹(源.鼠标灵敏度, '鼠标灵敏度'),
    反转Y: 布尔(源.反转Y, 默认鼠标参数.反转Y),
    指针锁: 布尔(源.指针锁, 默认鼠标参数.指针锁),
    瞄准模式: 枚举(源.瞄准模式, 瞄准模式列表, 默认鼠标参数.瞄准模式)
  };
}

export function 归一化触屏参数(原) {
  const 源 = 原 && typeof 原 === 'object' ? 原 : {};
  return {
    触屏灵敏度: 夹(源.触屏灵敏度, '触屏灵敏度'),
    摇杆直径: 夹(源.摇杆直径, '摇杆直径'),
    摇杆死区: 夹(源.摇杆死区, '摇杆死区'),
    摇杆左手: 布尔(源.摇杆左手, 默认触屏参数.摇杆左手),
    分屏控制: 布尔(源.分屏控制, 默认触屏参数.分屏控制),
    双击冲刺: 布尔(源.双击冲刺, 默认触屏参数.双击冲刺),
    潜行切换: 布尔(源.潜行切换, 默认触屏参数.潜行切换),
    长按阈值毫秒: 夹(源.长按阈值毫秒, '长按阈值毫秒'),
    长按位移像素: 夹(源.长按位移像素, '长按位移像素'),
    瞄准长按毫秒: 夹(源.瞄准长按毫秒, '瞄准长按毫秒'),
    显示瞄准按钮: 布尔(源.显示瞄准按钮, 默认触屏参数.显示瞄准按钮),
    瞄准按钮语义: 枚举(源.瞄准按钮语义, 瞄准按钮语义列表, 默认触屏参数.瞄准按钮语义),
    一键开镜开火: 布尔(源.一键开镜开火, 默认触屏参数.一键开镜开火),
    显示交互按钮: 布尔(源.显示交互按钮, 默认触屏参数.显示交互按钮)
  };
}

export function 归一化输入参数(原) {
  return { ...归一化鼠标参数(原), ...归一化触屏参数(原) };
}

function 读取文本(存储, 键) {
  try {
    if (存储 && typeof 存储.读取 === 'function') return 存储.读取(键);
    return globalThis.localStorage?.getItem(键) ?? null;
  } catch {
    return null;
  }
}

function 写入文本(存储, 键, 值) {
  try {
    if (存储 && typeof 存储.保存 === 'function') 存储.保存(键, 值);
    else 写本地(键, 值);
  } catch (错误) {
    记录静默异常('输入', '参数保存失败', 错误);
  }
}

function 解析(文本) {
  if (!文本) return null;
  try {
    return JSON.parse(文本);
  } catch {
    return null;
  }
}

export function 读取鼠标参数(存储) {
  return 归一化鼠标参数(解析(读取文本(存储, 鼠标参数存储键)));
}

export function 读取触屏参数(存储) {
  return 归一化触屏参数(解析(读取文本(存储, 触屏参数存储键)));
}

export function 读取输入参数(存储) {
  return { ...读取鼠标参数(存储), ...读取触屏参数(存储) };
}

export function 保存鼠标参数(参数, 存储) {
  const 归一 = 归一化鼠标参数(参数);
  写入文本(存储, 鼠标参数存储键, JSON.stringify({ 版本: 输入参数版本, ...归一 }));
  return 归一;
}

export function 保存触屏参数(参数, 存储) {
  const 归一 = 归一化触屏参数(参数);
  写入文本(存储, 触屏参数存储键, JSON.stringify({ 版本: 输入参数版本, ...归一 }));
  return 归一;
}

export function 灵敏度百分比(倍率, 键 = '鼠标灵敏度') {
  return Math.round(夹(倍率, 键) * 100);
}
