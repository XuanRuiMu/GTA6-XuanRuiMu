import { 动作键, 按键显示名, 取当前绑定 } from '../../input/绑定.js';
import { 取动作定义 } from '../../input/动作.js';

function 按键(动作) {
  const 键 = 动作键(动作);
  return 键.length > 0 ? 键[0] : '';
}

function 动作文案(动作) {
  return 取动作定义(动作)?.名称键 ?? '';
}

function 提示行(动作) {
  const 键 = 动作键(动作).map(按键显示名);
  return Object.freeze({ 动作键: 动作文案(动作), 动作, 键位: Object.freeze(键) });
}

const 键盘显示动作 = ['前进', '后退', '左移', '右移', '跳跃', '潜行', '冲刺', '交互', '攻击', '武器轮盘', '背包', '手机', '地图', '暂停', '视角左转', '视角右转', '事件介入', '事件报警'];

export const 潜水按键 = Object.freeze({
  get 下潜() { return 按键('下潜'); },
  get 上浮() { return 按键('上浮'); },
  get 出入水() { return 按键('出入水'); }
});

export const 世界交互按键 = Object.freeze({
  get 交互() { return 按键('交互'); },
  get 事件介入() { return 按键('事件介入'); },
  get 背包() { return 按键('背包'); },
  get 事件报警() { return 按键('事件报警'); },
  get 玩法提交() { return 按键('玩法提交'); },
  get 玩法结算() { return 按键('玩法结算'); },
  get 玩法放弃() { return 按键('玩法放弃'); }
});

export function 生成键位提示() {
  const 行 = [Object.freeze({ 动作键: '设置.视角', 动作: '视角', 键位: Object.freeze(['🖱']) })];
  for (const 动作 of 键盘显示动作) 行.push(提示行(动作));
  return 行;
}

export const 键位提示 = Object.freeze(生成键位提示());

export function 生成近战提示() {
  const 攻击键 = Object.freeze(动作键('攻击').map(按键显示名));
  return Object.freeze([
    Object.freeze({ 动作键: '设置.近战轻击', 动作: '攻击', 键位: 攻击键, 长按: false }),
    Object.freeze({ 动作键: '设置.近战重击', 动作: '攻击', 键位: 攻击键, 长按: true })
  ]);
}

export const 近战提示 = 生成近战提示();

export const 手柄提示 = Object.freeze([
  Object.freeze({ 动作键: '设置.移动', 键位: Object.freeze(['L']) }),
  Object.freeze({ 动作键: '设置.视角', 键位: Object.freeze(['R']) }),
  Object.freeze({ 动作键: '设置.跳跃', 键位: Object.freeze(['A']) }),
  Object.freeze({ 动作键: '设置.交互', 键位: Object.freeze(['X']) }),
  Object.freeze({ 动作键: '设置.暂停', 键位: Object.freeze(['START']) }),
  Object.freeze({ 动作键: '设置.地图', 键位: Object.freeze(['BACK']) })
]);

export const 触屏提示 = Object.freeze([
  Object.freeze({ 动作键: '设置.移动', 键位: Object.freeze(['◎']) }),
  Object.freeze({ 动作键: '设置.视角', 键位: Object.freeze(['↔']) }),
  Object.freeze({ 动作键: '设置.跳跃', 键位: Object.freeze(['↑']) }),
  Object.freeze({ 动作键: '设置.潜行', 键位: Object.freeze(['⇩']) }),
  Object.freeze({ 动作键: '设置.快捷栏', 键位: Object.freeze(['1–9']) })
]);

export function 当前键显示(动作) {
  const 绑定 = 取当前绑定();
  return (绑定[动作] ?? []).map(按键显示名);
}
