import {
  部件阈值,
  载具部件表,
  由百分区推导部件,
  规范化部件损伤,
  部件操控修正,
  部件音效档,
  部件损伤等级,
  部件汇总,
  空部件损伤,
  车损区域表
} from '../../../shared/domain/车辆损伤.js';

export const 损伤阈值 = Object.freeze({
  玻璃: 部件阈值.玻璃,
  保险杠: 30,
  车门: 40,
  引擎盖: 52,
  轮胎: 部件阈值.轮胎,
  引擎: 部件阈值.发动机,
  报废: 部件阈值.报废
});

export const 空车况 = Object.freeze({
  前: 0, 后: 0, 左: 0, 右: 0, 顶: 0,
  轮胎爆: false,
  引擎受损: false,
  部件: Object.freeze(空部件损伤())
});

export function 判定部位(法线前向, 法线侧向, 触顶, 相对高度 = 0) {
  if (触顶 || 相对高度 >= 0.55) return '顶';
  if (Math.abs(法线前向) >= Math.abs(法线侧向)) return 法线前向 >= 0 ? '前' : '后';
  return 法线侧向 >= 0 ? '左' : '右';
}

function 夹百(值) {
  const 数 = Number(值);
  if (!Number.isFinite(数)) return 0;
  return Math.max(0, Math.min(100, 数));
}

export function 区读数(车况) {
  const 结果 = { 前: 0, 后: 0, 左: 0, 右: 0, 顶: 0 };
  for (const 区域 of 车损区域表) 结果[区域] = 夹百(车况?.[区域]);
  return 结果;
}

export function 部件读数(车况) {
  const 区 = 区读数(车况);
  if (车损区域表.some(区域 => 区[区域] > 0)) return 由百分区推导部件(区);
  const 部件 = 车况?.部件;
  if (部件 && typeof 部件 === 'object' && 载具部件表.some(名 => 部件[名] !== undefined)) return 规范化部件损伤(部件);
  return 空部件损伤();
}

export function 施加损伤(车况, 部位, 冲击速度) {
  const 冲击 = Number.isFinite(冲击速度) ? Math.max(0, 冲击速度) : 0;
  const 折算 = Math.min(60, 冲击 * 3.4);
  if (折算 <= 0) return 车况;
  const 下一 = { ...车况 };
  下一[部位] = Math.min(100, 夹百(下一[部位]) + 折算);
  const 部件 = 由百分区推导部件(区读数(下一));
  下一.部件 = 部件;
  下一.轮胎爆 = 部件.轮胎 >= 部件阈值.轮胎;
  下一.引擎受损 = 部件.发动机 >= 部件阈值.发动机;
  return 下一;
}

export function 触发项(车况) {
  const 结果 = [];
  const 区 = 区读数(车况);
  const 部件 = 部件读数(车况);
  if (部件.玻璃 >= 损伤阈值.玻璃) 结果.push('玻璃');
  if (区.前 >= 损伤阈值.保险杠 || 区.后 >= 损伤阈值.保险杠) 结果.push('保险杠');
  if (Math.max(区.左, 区.右) >= 损伤阈值.车门) 结果.push('车门');
  if (区.前 >= 损伤阈值.引擎盖) 结果.push('引擎盖');
  if (部件.轮胎 >= 损伤阈值.轮胎) 结果.push('轮胎');
  if (部件.发动机 >= 损伤阈值.引擎) 结果.push('引擎');
  return 结果;
}

export function 汇总损伤(车况) {
  const 区 = 区读数(车况);
  return 区.前 + 区.后 + 区.左 + 区.右 + 区.顶;
}

export function 平均损伤(车况) {
  const 合计 = 汇总损伤(车况);
  return Number.isFinite(合计) ? 合计 / 车损区域表.length : 0;
}

export function 应爆炸(车况) {
  if (平均损伤(车况) >= 损伤阈值.报废) return true;
  return Math.max(区读数(车况).前, 区读数(车况).后, 区读数(车况).左, 区读数(车况).右, 区读数(车况).顶) >= 100;
}

function 拼车况(区, 部件) {
  return {
    前: 区.前, 后: 区.后, 左: 区.左, 右: 区.右, 顶: 区.顶,
    轮胎爆: 部件.轮胎 >= 部件阈值.轮胎,
    引擎受损: 部件.发动机 >= 部件阈值.发动机,
    部件
  };
}

export function 由服务端损伤(损伤) {
  const 源 = 损伤 && typeof 损伤 === 'object' ? 损伤 : {};
  const 区 = { 前: 0, 后: 0, 左: 0, 右: 0, 顶: 0 };
  for (const 区域 of 车损区域表) {
    const 值 = Number(源[区域]);
    区[区域] = Number.isFinite(值) && 值 > 0 ? Math.min(100, 值 * 100) : 0;
  }
  return 拼车况(区, 由百分区推导部件(区));
}

export function 由快照损伤(损伤) {
  const 源 = 损伤 && typeof 损伤 === 'object' ? 损伤 : {};
  const 部件 = 规范化部件损伤(源);
  const 区 = { 前: 0, 后: 0, 左: 0, 右: 0, 顶: 0 };
  for (const 区域 of 车损区域表) {
    const 值 = Number(源[区域]);
    区[区域] = Number.isFinite(值) && 值 > 0 ? Math.min(100, 值 > 1 ? 值 : 值 * 100) : 0;
  }
  return 拼车况(区, 部件);
}

export function 快照损伤块(车况) {
  const 区 = 区读数(车况);
  const 块 = {};
  for (const 区域 of 车损区域表) 块[区域] = Math.round(区[区域] * 10) / 10;
  return 块;
}

export function 操控修正(车况) {
  const 修正 = 部件操控修正(部件读数(车况), 区读数(车况));
  return {
    偏航: 修正.偏航,
    速度上限比例: 修正.速度上限比例,
    加速度比例: 修正.加速度比例,
    抓地比例: 修正.抓地比例,
    制动比例: 修正.制动比例,
    转向比例: 修正.转向比例
  };
}

export function 车况音效(车况) {
  return 部件音效档(部件读数(车况));
}

export function 车况等级(车况) {
  const 部件 = 部件读数(车况);
  let 最差 = 0;
  for (const 名 of 载具部件表) 最差 = Math.max(最差, 部件[名]);
  return 部件损伤等级(最差);
}

export function 车况汇总(车况) {
  return 部件汇总(部件读数(车况));
}
