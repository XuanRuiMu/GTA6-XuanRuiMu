const 有限 = (值, 回退 = 0) => (Number.isFinite(Number(值)) ? Number(值) : 回退);
const 夹 = (值, 低, 高) => Math.max(低, Math.min(高, 有限(值, 低)));

export const 肩位清单 = Object.freeze(['右', '左']);
export const 肩位符号表 = Object.freeze({ 右: 1, 左: -1, 中: 0 });

export function 肩位符号(肩位) {
  const 符号 = 肩位符号表[肩位];
  return Number.isFinite(符号) ? 符号 : 1;
}

export function 切换肩位(肩位) {
  return 肩位 === '左' ? '右' : '左';
}

export function 平滑曲线(比例) {
  const 比 = 夹(比例, 0, 1);
  return 比 * 比 * (3 - 2 * 比);
}

export const 瞄准参数默认 = Object.freeze({
  过渡秒: 0.24,
  视野收窄: 11,
  距离收窄: 0.16,
  肩位常规: 0.26,
  肩位瞄准: 0.82,
  肩位抬升: 0.16
});

export function 瞄准过渡(进度, 目标, dt, 过渡秒 = 瞄准参数默认.过渡秒) {
  const 当前 = 夹(进度, 0, 1);
  const 末 = 目标 === true || 目标 === 1 ? 1 : 0;
  const 秒 = Math.max(0.016, 有限(过渡秒, 瞄准参数默认.过渡秒));
  const 步 = Math.max(0, 有限(dt, 0)) / 秒;
  if (当前 < 末) return Math.min(末, 当前 + 步);
  if (当前 > 末) return Math.max(末, 当前 - 步);
  return 末;
}

export function 瞄准视野(基础视野, 进度, 收窄 = 瞄准参数默认.视野收窄) {
  const 基 = 夹(基础视野, 20, 120);
  return 基 - 夹(收窄, 0, 30) * 平滑曲线(进度);
}

export function 瞄准距离缩放(进度, 收窄 = 瞄准参数默认.距离收窄) {
  return 1 - 夹(收窄, 0, 0.6) * 平滑曲线(进度);
}

export function 肩位幅度(瞄准进度, 常规 = 瞄准参数默认.肩位常规, 瞄准幅度 = 瞄准参数默认.肩位瞄准) {
  const 小 = 夹(常规, 0, 3);
  const 大 = 夹(瞄准幅度, 0, 3);
  return 小 + (大 - 小) * 平滑曲线(瞄准进度);
}

export function 肩位横移量(肩位, 幅度) {
  return 肩位符号(肩位) * 夹(幅度, 0, 3);
}

export const 跟随参数默认 = Object.freeze({
  基础速率: 9.0,
  最低速率: 4.2,
  速度参考: 28,
  转向参考: 1.7,
  速度权重: 0.25
});

export function 跟随速率(速度, 转向率, 参数 = 跟随参数默认) {
  const 速 = 夹(Math.abs(有限(速度, 0)) / Math.max(0.001, 参数.速度参考), 0, 1);
  const 转 = 夹(Math.abs(有限(转向率, 0)) / Math.max(0.001, 参数.转向参考), 0, 1);
  const 混合 = 夹(转 + 速 * 夹(参数.速度权重, 0, 1), 0, 1);
  return 参数.基础速率 - (参数.基础速率 - 参数.最低速率) * 平滑曲线(混合);
}

export const 高度参数默认 = Object.freeze({ 升速率: 16, 降速率: 5.5 });

export function 高度跟随(当前高度, 目标高度, dt, 升速率 = 高度参数默认.升速率, 降速率 = 高度参数默认.降速率) {
  const 现 = 有限(当前高度, 0);
  const 目 = 有限(目标高度, 现);
  const 上升 = 目 > 现;
  const 速 = Math.max(0.01, 有限(上升 ? 升速率 : 降速率, 1));
  const 系数 = 1 - Math.exp(-Math.max(0, 有限(dt, 0)) * 速);
  const 新 = 现 + (目 - 现) * 系数;
  return 上升 ? Math.min(目, 新) : Math.max(目, 新);
}

export function 贴地相机高度(期望高度, 地面高度, 间距 = 0.55) {
  const 地 = 有限(地面高度, 0);
  return Math.max(有限(期望高度, 0), 地 + 夹(间距, 0.2, 4));
}

export const 遮挡参数默认 = Object.freeze({
  采样数: 12,
  余量: 0.08,
  进速: 15,
  退速: 2.2,
  侧向: 0.45,
  最小距离: 0.9
});

export function 扇面遮挡比例(起点, 终点, 命中, 选项 = {}) {
  if (typeof 命中 !== 'function' || !起点 || !终点) return 0;
  const 采样数 = Math.max(1, Math.min(64, Math.round(有限(选项.采样数, 遮挡参数默认.采样数))));
  const 余量 = 夹(选项.余量 ?? 遮挡参数默认.余量, 0, 0.5);
  const 侧向源 = Array.isArray(选项.侧向偏移) && 选项.侧向偏移.length ? 选项.侧向偏移 : [0];
  const 起Y = 有限(起点.y, 0);
  const dx = 有限(终点.x, 起点.x) - 有限(起点.x, 0);
  const dy = 有限(终点.y, 起Y) - 起Y;
  const dz = 有限(终点.z, 起点.z) - 有限(起点.z, 0);
  const 水平 = Math.hypot(dx, dz);
  const 法X = 水平 > 1e-6 ? dz / 水平 : 0;
  const 法Z = 水平 > 1e-6 ? -dx / 水平 : 0;
  let 最大 = 0;
  for (const 偏 of 侧向源) {
    const 偏量 = 有限(偏, 0);
    for (let i = 1; i <= 采样数; i++) {
      const t = i / 采样数;
      if (命中(有限(起点.x, 0) + dx * t + 法X * 偏量 * t, 起Y + dy * t, 有限(起点.z, 0) + dz * t + 法Z * 偏量 * t)) {
        const 比例 = Math.min(1, 1 - t + 余量);
        if (比例 > 最大) 最大 = 比例;
        break;
      }
    }
  }
  return 最大;
}

export function 遮挡逼近(当前遮挡, 目标遮挡, dt, 进速 = 遮挡参数默认.进速, 退速 = 遮挡参数默认.退速) {
  const 现 = 夹(当前遮挡, 0, 1);
  const 目 = 夹(目标遮挡, 0, 1);
  const 速 = Math.max(0.01, 有限(目 > 现 ? 进速 : 退速, 1));
  const 系数 = 1 - Math.exp(-Math.max(0, 有限(dt, 0)) * 速);
  return 现 + (目 - 现) * 系数;
}

export const 震动分级表 = Object.freeze({
  开枪: Object.freeze({ 峰值: 0.045, 时长: 0.26 }),
  擦碰: Object.freeze({ 峰值: 0.07, 时长: 0.24 }),
  落地: Object.freeze({ 峰值: 0.12, 时长: 0.32 }),
  碰撞: Object.freeze({ 峰值: 0.16, 时长: 0.38 }),
  爆炸: Object.freeze({ 峰值: 0.3, 时长: 0.85 })
});

export const 震动种类清单 = Object.freeze(Object.keys(震动分级表));

export function 分级震动(种类, 强度 = 1) {
  const 定义 = 震动分级表[种类] ?? 震动分级表.碰撞;
  const 强 = 夹(强度, 0, 1);
  return { 峰值: Math.round(定义.峰值 * 强 * 1000) / 1000, 时长: 定义.时长 };
}

export function 震动叠加(现峰值, 新峰值) {
  return Math.max(夹(现峰值, 0, 0.35), 夹(新峰值, 0, 0.35));
}

export const 回中参数默认 = Object.freeze({ 静止起算秒: 2.4, 过渡秒: 1.2, 回中速率: 1.35, 俯仰目标: 0.09, 偏航目标: 0 });

export function 回中权重(静止秒, 起算秒 = 回中参数默认.静止起算秒, 过渡秒 = 回中参数默认.过渡秒) {
  const 秒 = Math.max(0, 有限(静止秒, 0));
  const 起 = Math.max(0, 有限(起算秒, 回中参数默认.静止起算秒));
  if (秒 <= 起) return 0;
  return 平滑曲线(Math.min(1, (秒 - 起) / Math.max(0.05, 有限(过渡秒, 1.2))));
}

export function 回中逼近(当前角, 目标角, dt, 速率 = 回中参数默认.回中速率) {
  const 现 = 有限(当前角, 0);
  const 目 = 有限(目标角, 0);
  const 系数 = 1 - Math.exp(-Math.max(0, 有限(dt, 0)) * Math.max(0, 有限(速率, 0)));
  return 现 + (目 - 现) * 系数;
}
