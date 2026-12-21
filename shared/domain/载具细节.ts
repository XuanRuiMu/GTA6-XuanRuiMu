export type 转向灯侧 = '关' | '左' | '右';

export const 转向灯参数 = Object.freeze({
  闪烁周期秒: 0.8,
  占空比: 0.5,
  自动熄灭秒: 15,
  回位读数: 0.08,
  回位延迟秒: 0.6,
  撞击双闪秒: 6,
  撞击双闪强度: 4,
  迎宾点亮秒: 2.4,
  迎宾芯片闪秒: 0.5,
  迎宾接近米: 5,
  迎宾预警米: 7.5,
  迎宾冷却秒: 8,
  摇窗接近米: 3.2,
  摇窗离开米: 4.5,
  摇窗车速上限: 3.5,
  摇窗时长秒: 0.6
});

export type 灯光细节 = {
  转向: 转向灯侧;
  双闪剩余秒: number;
  已亮秒: number;
  上次读数: number;
  已打角: boolean;
};

export type 灯光输入 = {
  秒: number;
  转向读数?: number;
  撞强度?: number;
};

export function 初始灯光细节(): 灯光细节 {
  return { 转向: '关', 双闪剩余秒: 0, 已亮秒: 0, 上次读数: 0, 已打角: false };
}

function 有限(值: number, 兜底 = 0): number {
  return Number.isFinite(值) ? 值 : 兜底;
}

export function 按转向(状态: 灯光细节, 侧: '左' | '右'): 灯光细节 {
  const 当前 = 状态 ?? 初始灯光细节();
  const 下一 = 当前.转向 === 侧 ? '关' : 侧;
  return { ...当前, 转向: 下一, 已亮秒: 0, 已打角: false, 双闪剩余秒: 下一 === '关' ? 当前.双闪剩余秒 : 0 };
}

export function 按双闪(状态: 灯光细节): 灯光细节 {
  const 当前 = 状态 ?? 初始灯光细节();
  if (当前.双闪剩余秒 > 0) return { ...当前, 双闪剩余秒: 0, 转向: '关', 已亮秒: 0, 已打角: false };
  return { ...当前, 双闪剩余秒: 转向灯参数.撞击双闪秒, 转向: '关', 已亮秒: 0, 已打角: false };
}

export function 推进灯光(状态: 灯光细节, 输入: 灯光输入): 灯光细节 {
  const 当前 = 状态 ?? 初始灯光细节();
  const 步 = Math.max(0, Math.min(0.1, 有限(输入?.秒)));
  if (步 <= 0) return 当前;
  const 读数 = Math.abs(有限(输入?.转向读数 ?? 当前.上次读数));
  let 双闪剩余秒 = Math.max(0, 当前.双闪剩余秒 - 步);
  if (有限(输入?.撞强度 ?? 0) >= 转向灯参数.撞击双闪强度) 双闪剩余秒 = Math.max(双闪剩余秒, 转向灯参数.撞击双闪秒);
  let 转向 = 当前.转向;
  let 已亮秒 = 当前.已亮秒 + 步;
  let 已打角 = 当前.已打角 === true;
  if (转向 !== '关') {
    if (读数 >= 转向灯参数.回位读数 * 2.5) 已打角 = true;
    const 已回位 = 已打角 && 已亮秒 >= 转向灯参数.回位延迟秒 && 读数 <= 转向灯参数.回位读数;
    if (已回位 || 已亮秒 >= 转向灯参数.自动熄灭秒) {
      转向 = '关';
      已亮秒 = 0;
      已打角 = false;
    }
  } else {
    已亮秒 = 0;
    已打角 = 读数 >= 转向灯参数.回位读数 * 2.5;
  }
  return { 转向, 双闪剩余秒, 已亮秒, 上次读数: 读数, 已打角 };
}

export function 闪烁相位(时刻秒: number): boolean {
  const 周期 = 转向灯参数.闪烁周期秒;
  const 归一 = ((有限(时刻秒) / 周期) % 1 + 1) % 1;
  return 归一 < 转向灯参数.占空比;
}

export function 灯光相位(状态: 灯光细节, 时刻秒: number): { 左: boolean; 右: boolean; 双闪: boolean } {
  const 亮 = 闪烁相位(时刻秒);
  const 双闪 = (状态?.双闪剩余秒 ?? 0) > 0;
  if (双闪) return { 左: 亮, 右: 亮, 双闪: true };
  const 转向 = 状态?.转向 ?? '关';
  return { 左: 转向 === '左' && 亮, 右: 转向 === '右' && 亮, 双闪: false };
}

export type 迎宾灯状态 = {
  点亮剩余秒: number;
  冷却剩余秒: number;
  已接近: boolean;
};

export type 迎宾灯输入 = {
  距离: number;
  在车: boolean;
  秒: number;
};

export function 初始迎宾灯(): 迎宾灯状态 {
  return { 点亮剩余秒: 0, 冷却剩余秒: 0, 已接近: false };
}

export function 推进迎宾灯(状态: 迎宾灯状态, 输入: 迎宾灯输入): 迎宾灯状态 {
  const 当前 = 状态 ?? 初始迎宾灯();
  const 步 = Math.max(0, Math.min(0.1, 有限(输入?.秒)));
  const 距离 = 有限(输入?.距离, Number.POSITIVE_INFINITY);
  const 在车 = 输入?.在车 === true;
  const 接近 = !在车 && 距离 <= 转向灯参数.迎宾接近米;
  let 点亮剩余秒 = Math.max(0, 当前.点亮剩余秒 - 步);
  let 冷却剩余秒 = Math.max(0, 当前.冷却剩余秒 - 步);
  let 已接近 = 当前.已接近;
  if (接近 && !已接近 && 冷却剩余秒 <= 0) {
    点亮剩余秒 = 转向灯参数.迎宾点亮秒 - 步;
    冷却剩余秒 = 转向灯参数.迎宾冷却秒;
    已接近 = true;
  }
  if (!接近 && 距离 > 转向灯参数.迎宾预警米) 已接近 = false;
  if (在车) {
    已接近 = true;
    点亮剩余秒 = 0;
  }
  return { 点亮剩余秒, 冷却剩余秒, 已接近 };
}

export function 迎宾灯强度(状态: 迎宾灯状态): number {
  const 剩余 = 有限(状态?.点亮剩余秒);
  if (剩余 <= 0) return 0;
  const 总 = 转向灯参数.迎宾点亮秒;
  const 已过 = 总 - 剩余;
  const 淡入 = Math.min(1, 已过 / 0.25);
  const 淡出 = Math.min(1, 剩余 / 0.5);
  return Math.max(0, Math.min(1, 淡入 * 淡出));
}

export function 摇窗目标(距离: number, 车速: number): boolean {
  const 距 = Math.abs(有限(距离, Number.POSITIVE_INFINITY));
  const 速 = Math.abs(有限(车速));
  if (速 > 转向灯参数.摇窗车速上限) return false;
  return 距 <= 转向灯参数.摇窗接近米;
}

export function 摇窗保持(距离: number, 车速: number): boolean {
  const 距 = Math.abs(有限(距离, Number.POSITIVE_INFINITY));
  const 速 = Math.abs(有限(车速));
  if (速 > 转向灯参数.摇窗车速上限) return false;
  return 距 <= 转向灯参数.摇窗离开米;
}

export function 推进摇窗(进度: number, 目标: boolean, 秒: number): number {
  const 当前 = Math.max(0, Math.min(1, 有限(进度)));
  const 步 = Math.max(0, Math.min(0.1, 有限(秒)));
  if (步 <= 0) return 当前;
  const 速度 = 步 / 转向灯参数.摇窗时长秒;
  return 目标 ? Math.min(1, 当前 + 速度) : Math.max(0, 当前 - 速度);
}
