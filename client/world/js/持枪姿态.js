export const 战斗字段 = Object.freeze(['正在瞄准', '正在开枪', '正在换弹', '在掩体', '掩体高度类型', '瞄准俯仰角', '持枪类型', '当前武器后坐力进度']);

export const 空战斗姿态 = Object.freeze({ 正在瞄准: false, 正在开枪: false, 正在换弹: false, 在掩体: false, 掩体高度类型: '无', 瞄准俯仰角: 0, 持枪类型: '无', 当前武器后坐力进度: 0 });

export function 规范化战斗姿态(原始) {
  const 源 = 原始 && typeof 原始 === 'object' ? 原始 : {};
  const 布尔 = 值 => 值 === true;
  const 俯仰 = Number(源.瞄准俯仰角);
  const 后坐 = Number(源.当前武器后坐力进度);
  const 掩体 = 源.掩体高度类型 === '高' || 源.掩体高度类型 === '低' ? 源.掩体高度类型 : '无';
  const 持枪 = ['手枪', '霰弹枪', '步枪'].includes(源.持枪类型) ? 源.持枪类型 : '无';
  return {
    正在瞄准: 布尔(源.正在瞄准),
    正在开枪: 布尔(源.正在开枪),
    正在换弹: 布尔(源.正在换弹),
    在掩体: 布尔(源.在掩体),
    掩体高度类型: 掩体,
    瞄准俯仰角: Number.isFinite(俯仰) ? Math.max(-1, Math.min(1, 俯仰)) : 0,
    持枪类型: 持枪,
    当前武器后坐力进度: Number.isFinite(后坐) ? Math.max(0, Math.min(1, 后坐)) : 0
  };
}

export const 全身抢占状态 = Object.freeze(['受伤', '倒地', '载具', '攀爬', '游泳']);

export function 是否抢占全身(运动状态) {
  return 全身抢占状态.includes(运动状态);
}

export function 上半身动作(战斗姿态, 运动状态) {
  const 姿态 = 规范化战斗姿态(战斗姿态);
  if (姿态.持枪类型 === '无') return 运动状态 === '蹲伏' ? 'crouch' : '';
  if (姿态.正在换弹) return 'reload';
  if (姿态.正在开枪) return 'fire';
  if (姿态.正在瞄准) return 'aim';
  return 运动状态 === '蹲伏' ? 'crouch' : 'idle';
}

export function 分层权重(战斗姿态, 运动状态, 在行进 = true) {
  if (是否抢占全身(运动状态)) return { 上半身: 1, 下半身: 1, 抢占全身: true, 上半身动作: '' };
  const 动作 = 上半身动作(战斗姿态, 运动状态);
  if (!动作) return { 上半身: 0, 下半身: 1, 抢占全身: false, 上半身动作: '' };
  const 姿态 = 规范化战斗姿态(战斗姿态);
  const 基础 = 在行进 ? 0.78 : 0.92;
  const 瞄准加权 = 姿态.正在瞄准 ? 0.16 : 0;
  const 掩体削减 = 姿态.掩体高度类型 === '低' ? -0.12 : 0;
  return {
    上半身: Math.max(0.4, Math.min(1, 基础 + 瞄准加权 + 掩体削减)),
    下半身: 1,
    抢占全身: false,
    上半身动作: 动作
  };
}

export function 权重平滑(当前, 目标, dt, 速率 = 7.5) {
  const 前 = Number.isFinite(当前) ? 当前 : 0;
  const 后 = Number.isFinite(目标) ? 目标 : 0;
  const 步 = Math.max(0, Math.min(0.1, Number.isFinite(dt) ? dt : 0));
  const 追 = Math.max(0, Number.isFinite(速率) ? 速率 : 7.5);
  const 差 = 后 - 前;
  const 变化 = Math.sign(差) * Math.min(Math.abs(差), 追 * 步);
  return 前 + 变化;
}

export function 转身重心偏移(角速度, 速度) {
  const 转速 = Number.isFinite(角速度) ? 角速度 : 0;
  const 行进 = Math.abs(Number.isFinite(速度) ? 速度 : 0);
  const 幅度 = Math.min(1, 行进 / 6);
  const 侧倾 = Math.max(-0.22, Math.min(0.22, -转速 * 0.08 * 幅度));
  const 前后 = Math.max(-0.16, Math.min(0.16, Math.abs(转速) * 0.05 * 幅度));
  return { 侧倾, 前后 };
}

export function 脚部贴地偏移(采样高度, 当前脚高, 地面高度, 上限 = 0.35) {
  const 脚 = Number.isFinite(当前脚高) ? 当前脚高 : 0;
  const 地 = Number.isFinite(地面高度) ? 地面高度 : 0;
  const 采样 = Number.isFinite(采样高度) ? 采样高度 : 地;
  const 差 = 地 - 脚;
  return {
    抬脚: Math.max(0, Math.min(上限, 差)),
    陷入: Math.max(0, Math.min(上限, 脚 - Math.max(地, 采样))),
    坡度: Math.max(-0.6, Math.min(0.6, 采样 - 地))
  };
}

export function 过渡动作(从, 到) {
  if (从 === 到) return 0;
  const 键 = `${从}->${到}`;
  const 表 = { 'run->walk': 0.24, 'walk->run': 0.2, 'walk->idle': 0.3, 'run->idle': 0.36, 'idle->walk': 0.18, 'idle->run': 0.14, 'crouch->idle': 0.28, 'idle->crouch': 0.22 };
  return 表[键] ?? 0.2;
}
