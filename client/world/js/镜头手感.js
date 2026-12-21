import { 视角回中默认, 视角注视前瞻, 视角速度前瞻, 视角转弯前瞻, 视角前瞻上限, 镜头设置默认, 镜头设置范围, 归一化镜头设置 } from '../../../shared/domain/视角参数.js';
import { 判定姿态状态 } from './车辆姿态.js';
import { 记录静默异常, 写本地 } from '../../../shared/domain/静默异常.js';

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

export const 弹簧参数默认 = Object.freeze({ 阻尼比: 1, 子步秒: 1 / 240, 吸收距离: 1e-5, 吸收速度: 1e-4 });

export class 弹簧轴 {
  constructor(值 = 0) {
    this.位置 = 有限(值, 0);
    this.速度 = 0;
  }

  设定(值, 速度 = 0) {
    this.位置 = 有限(值, 0);
    this.速度 = 有限(速度, 0);
    return this;
  }

  步进(目标, dt, 角频率, 参数 = 弹簧参数默认) {
    const 目 = 有限(目标, this.位置);
    const 秒 = Math.max(0, 有限(dt, 0));
    const 频率 = Math.max(0, 有限(角频率, 0));
    if (频率 <= 0) return this.设定(目);
    if (秒 <= 0) return this;
    const 阻尼 = Math.max(0.001, 有限(参数.阻尼比, 弹簧参数默认.阻尼比));
    const 子步秒 = Math.max(1 / 960, 有限(参数.子步秒, 弹簧参数默认.子步秒));
    const 子步数 = Math.max(1, Math.ceil(秒 / 子步秒));
    const 步 = 秒 / 子步数;
    const 前差 = this.位置 - 目;
    for (let 序 = 0; 序 < 子步数; 序 += 1) {
      const 加速度 = 频率 * 频率 * (目 - this.位置) - 2 * 阻尼 * 频率 * this.速度;
      this.速度 += 加速度 * 步;
      this.位置 += this.速度 * 步;
    }
    if (前差 * (this.位置 - 目) < 0) return this.设定(目);
    if (Math.abs(this.位置 - 目) < 有限(参数.吸收距离, 弹簧参数默认.吸收距离)
      && Math.abs(this.速度) < 有限(参数.吸收速度, 弹簧参数默认.吸收速度)) return this.设定(目);
    return this;
  }
}

export class 三维弹簧 {
  constructor() {
    this.x = new 弹簧轴();
    this.y = new 弹簧轴();
    this.z = new 弹簧轴();
  }

  设定(x, y, z) {
    this.x.设定(x);
    this.y.设定(y);
    this.z.设定(z);
    return this;
  }

  步进(x, y, z, dt, 角频率, 参数 = 弹簧参数默认) {
    this.x.步进(x, dt, 角频率, 参数);
    this.y.步进(y, dt, 角频率, 参数);
    this.z.步进(z, dt, 角频率, 参数);
    return this;
  }
}

export function 弹簧标量(位置, 速度, 目标, dt, 角频率, 参数 = 弹簧参数默认) {
  const 轴 = new 弹簧轴(位置).设定(位置, 速度);
  轴.步进(目标, dt, 角频率, 参数);
  return { 位置: 轴.位置, 速度: 轴.速度 };
}

export const 速度滤波参数默认 = Object.freeze({ 角频率: 5.0, 纵向滤波角频率: 6.0 });

export const 前瞻参数默认 = Object.freeze({
  基础: 视角注视前瞻,
  速度系数: 视角速度前瞻,
  转弯系数: 视角转弯前瞻,
  上限: 视角前瞻上限,
  转弯参考: 1.4,
  转弯横移系数: 0.9,
  转弯横移上限: 1.6
});

export function 取前瞻偏移(速度, 横摆, 参数 = 前瞻参数默认) {
  const 速 = Math.abs(有限(速度, 0));
  const 转 = Math.abs(有限(横摆, 0)) / Math.max(0.001, 有限(参数.转弯参考, 前瞻参数默认.转弯参考));
  const 值 = 有限(参数.基础, 视角注视前瞻)
    + Math.max(0, 有限(参数.速度系数, 0)) * 速
    + Math.max(0, 有限(参数.转弯系数, 0)) * Math.min(1, 转);
  return Math.min(Math.max(0.5, 有限(参数.上限, 视角前瞻上限)), Math.max(0, 值));
}

export function 取转弯横移(横摆, 参数 = 前瞻参数默认) {
  const 上限 = Math.max(0, 有限(参数.转弯横移上限, 前瞻参数默认.转弯横移上限));
  return Math.max(-上限, Math.min(上限, 有限(横摆, 0) * 有限(参数.转弯横移系数, 前瞻参数默认.转弯横移系数)));
}

export const 车身感参数默认 = Object.freeze({ 纵向系数: 0.022, 纵向上限: 0.5, 横摆系数: 0.12, 横摆上限: 0.35 });

export function 取车身偏移(纵向加速度, 横摆, 输出 = { 前: 0, 右: 0 }, 参数 = 车身感参数默认) {
  const 前上限 = Math.max(0, 有限(参数.纵向上限, 车身感参数默认.纵向上限));
  const 右上限 = Math.max(0, 有限(参数.横摆上限, 车身感参数默认.横摆上限));
  输出.前 = Math.max(-前上限, Math.min(前上限, -有限(纵向加速度, 0) * 有限(参数.纵向系数, 车身感参数默认.纵向系数))) || 0;
  输出.右 = Math.max(-右上限, Math.min(右上限, -有限(横摆, 0) * 有限(参数.横摆系数, 车身感参数默认.横摆系数))) || 0;
  return 输出;
}

export const 翻覆参数默认 = Object.freeze({
  进速: 6.5,
  退速: 3.2,
  抬升: 1.15,
  后退: 0.12,
  注视抬升: 0.3,
  临翻比例: 0.35,
  锁定阈值: 0.25
});

export function 取翻覆目标(横滚, 俯仰, 参数 = 翻覆参数默认) {
  const 状态 = 判定姿态状态(有限(横滚, 0), 有限(俯仰, 0));
  if (状态 === '翻覆') return 1;
  if (状态 === '临翻') return 夹(参数.临翻比例, 0, 1);
  return 0;
}

export const 扶正回正参数默认 = Object.freeze({ 角速度: 3.8, 时长: 0.5 });

export function 扶正回正步(夹角, dt, 参数 = 扶正回正参数默认) {
  const 角 = 有限(夹角, 0);
  const 秒 = Math.max(0, 有限(dt, 0));
  const 步 = Math.max(0, 有限(参数.角速度, 扶正回正参数默认.角速度)) * 秒;
  if (Math.abs(角) <= 步) return 0;
  return 角 - Math.sign(角) * 步;
}

export function 翻覆逼近(当前进度, 目标进度, dt, 参数 = 翻覆参数默认) {
  const 现 = 夹(当前进度, 0, 1);
  const 目 = 夹(目标进度, 0, 1);
  const 速 = Math.max(0.01, 有限(目 > 现 ? 参数.进速 : 参数.退速, 1));
  const 系数 = 1 - Math.exp(-Math.max(0, 有限(dt, 0)) * 速);
  const 新 = 现 + (目 - 现) * 系数;
  const 结果 = 目 > 现 ? Math.min(目, 新) : Math.max(目, 新);
  return Math.abs(目 - 结果) < 1e-9 ? 目 : 结果;
}

export const 前馈参数默认 = Object.freeze({ 弹簧增益: 2.2, 转弯截止: 2, 视线占比: 0.6, 最低倍率: 0.01 });

export function 弹簧角频率(跟随速率值, 跟随速度倍率 = 1, 参数 = 前馈参数默认) {
  const 基 = Math.max(0, 有限(跟随速率值, 跟随参数默认.基础速率));
  const 倍 = Math.max(0, 有限(跟随速度倍率, 1));
  return Math.max(有限(参数.最低倍率, 0.01), 基 * Math.max(0, 有限(参数.弹簧增益, 前馈参数默认.弹簧增益)) * 倍);
}

export function 速度前馈秒数(角频率, 横摆, 参数 = 前馈参数默认) {
  const 频 = Math.max(0.01, 有限(角频率, 1));
  const 截止 = Math.max(0.001, 有限(参数.转弯截止, 前馈参数默认.转弯截止));
  const 转 = Math.min(1, Math.abs(有限(横摆, 0)) / 截止);
  return (2 / 频) * (1 - 转);
}

export const 遮挡采样参数默认 = Object.freeze({
  静止间隔: 0.1,
  移动间隔: 0.05,
  遮挡间隔: 0.033,
  突变阈值: 0.12,
  突变间隔: 1 / 60,
  移动速度: 1
});

export function 遮挡采样间隔(当前遮挡, 新遮挡, 速度, 参数 = 遮挡采样参数默认) {
  const 现 = 夹(当前遮挡, 0, 1);
  const 新 = 夹(新遮挡, 0, 1);
  if (Math.abs(新 - 现) > Math.max(0, 有限(参数.突变阈值, 遮挡采样参数默认.突变阈值))) {
    return Math.max(0, 有限(参数.突变间隔, 遮挡采样参数默认.突变间隔));
  }
  if (现 > 0.01 || 新 > 0.01) return Math.max(0, 有限(参数.遮挡间隔, 遮挡采样参数默认.遮挡间隔));
  return Math.abs(有限(速度, 0)) > Math.max(0, 有限(参数.移动速度, 遮挡采样参数默认.移动速度))
    ? Math.max(0, 有限(参数.移动间隔, 遮挡采样参数默认.移动间隔))
    : Math.max(0, 有限(参数.静止间隔, 遮挡采样参数默认.静止间隔));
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

export const 回中参数默认 = 视角回中默认;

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

export const 镜头设置存储键 = 'leonida.camera';

function 读存储(存储, 键) {
  try {
    if (存储 && typeof 存储.读取 === 'function') return 存储.读取(键);
    return globalThis.localStorage?.getItem(键) ?? null;
  } catch {
    return null;
  }
}

function 写存储(存储, 键, 值) {
  try {
    if (存储 && typeof 存储.保存 === 'function') 存储.保存(键, 值);
    else 写本地(键, 值);
  } catch (错误) {
    记录静默异常('镜头', '设置保存失败', 错误);
  }
}

export function 读取镜头设置(存储) {
  const 文本 = 读存储(存储, 镜头设置存储键);
  if (!文本) return 归一化镜头设置();
  try { return 归一化镜头设置(JSON.parse(文本)); } catch { return 归一化镜头设置(); }
}

export function 保存镜头设置(补丁, 存储) {
  const 设置 = 归一化镜头设置({ ...读取镜头设置(存储), ...(补丁 && typeof 补丁 === 'object' ? 补丁 : {}) });
  写存储(存储, 镜头设置存储键, JSON.stringify(设置));
  try {
    const 窗 = globalThis.window;
    if (窗 && typeof 窗.dispatchEvent === 'function' && typeof Event === 'function') {
      窗.dispatchEvent(new Event('leonida:镜头设置变更'));
    }
  } catch (错误) { 记录静默异常('镜头', '设置事件派发失败', 错误, { 频控: 60 }); }
  return 设置;
}

export const 镜头设置默认值 = 镜头设置默认;
export const 镜头设置范围表 = 镜头设置范围;
