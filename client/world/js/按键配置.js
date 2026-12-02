export const 潜水按键 = Object.freeze({
  下潜: 'KeyR',
  上浮: 'KeyX',
  出入水: 'KeyF'
});

export const 世界交互按键 = Object.freeze({
  交互: 'KeyE',
  玩法提交: 'Space',
  玩法结算: 'KeyF',
  玩法放弃: 'KeyQ'
});

export const 键位提示 = Object.freeze([
  Object.freeze({ 动作键: '设置.移动', 键位: Object.freeze(['W', 'A', 'S', 'D']) }),
  Object.freeze({ 动作键: '设置.视角', 键位: Object.freeze(['🖱']) }),
  Object.freeze({ 动作键: '设置.跳跃', 键位: Object.freeze(['SPACE']) }),
  Object.freeze({ 动作键: '设置.下蹲', 键位: Object.freeze(['C']) }),
  Object.freeze({ 动作键: '设置.冲刺', 键位: Object.freeze(['SHIFT']) }),
  Object.freeze({ 动作键: '设置.交互', 键位: Object.freeze(['E']) }),
  Object.freeze({ 动作键: '设置.武器', 键位: Object.freeze(['TAB']) }),
  Object.freeze({ 动作键: '设置.手机', 键位: Object.freeze(['↑']) }),
  Object.freeze({ 动作键: '设置.地图', 键位: Object.freeze(['M']) }),
  Object.freeze({ 动作键: '设置.暂停', 键位: Object.freeze(['ESC']) })
]);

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
  Object.freeze({ 动作键: '设置.跳跃', 键位: Object.freeze(['↑']) })
]);
