import { 世界帧间隔边界, 模拟步长边界, 模拟补偿边界 } from '../../../shared/domain/材质族.js';

export const 模拟时钟默认 = Object.freeze({
  步长秒: 模拟步长边界.默认秒,
  最大帧秒: 世界帧间隔边界.上限秒,
  最大补偿步数: 模拟补偿边界.最大补偿步数
});

export function 建模拟时钟(配置 = {}) {
  const 设 = Object.freeze({ ...模拟时钟默认, ...配置 });
  const 状态 = {
    步长秒: 设.步长秒,
    步数: 0,
    补偿步数: 0,
    余量秒: 0,
    alpha: 0,
    丢弃秒: 0,
    帧间隔秒: 0,
    累计秒: 0,
    渲染秒: 0,
    掉帧补偿: false
  };
  let 累加秒 = 0;
  let 累计秒 = 0;

  function 推进(世界秒) {
    const 原 = Number(世界秒);
    const 间隔 = Number.isFinite(原) && 原 > 0 ? Math.min(设.最大帧秒, 原) : 0;
    状态.帧间隔秒 = 间隔;
    累加秒 += 间隔;
    let 步数 = Math.floor(累加秒 / 设.步长秒);
    let 丢弃秒 = 0;
    if (步数 > 设.最大补偿步数) {
      丢弃秒 = 累加秒 - 设.最大补偿步数 * 设.步长秒;
      步数 = 设.最大补偿步数;
      累加秒 = 设.最大补偿步数 * 设.步长秒;
    }
    累加秒 -= 步数 * 设.步长秒;
    if (累加秒 < 0) 累加秒 = 0;
    累计秒 += 步数 * 设.步长秒;
    状态.步数 = 步数;
    状态.补偿步数 = 步数 > 1 ? 步数 - 1 : 0;
    状态.丢弃秒 = 丢弃秒;
    状态.余量秒 = 累加秒;
    状态.alpha = 累加秒 / 设.步长秒;
    状态.累计秒 = 累计秒;
    状态.渲染秒 = 累计秒 + 状态.alpha * 设.步长秒;
    状态.掉帧补偿 = 步数 > 1;
    return 状态;
  }

  function 重置() {
    累加秒 = 0;
    累计秒 = 0;
    状态.步数 = 0;
    状态.补偿步数 = 0;
    状态.余量秒 = 0;
    状态.alpha = 0;
    状态.丢弃秒 = 0;
    状态.帧间隔秒 = 0;
    状态.累计秒 = 0;
    状态.渲染秒 = 0;
    状态.掉帧补偿 = false;
  }

  return {
    推进,
    重置,
    取状态: () => 状态,
    取步长秒: () => 设.步长秒,
    取累计秒: () => 累计秒,
    取动画步长: () => 设.步长秒,
    取插值系数: () => 状态.alpha,
    配置: 设
  };
}

export const 模拟时钟 = 建模拟时钟();

export function 取模拟动画步长(时钟 = 模拟时钟) {
  return 时钟.取动画步长();
}

export function 插值系数(系数) {
  const 数 = Number(系数);
  if (!Number.isFinite(数)) return 0;
  return 数 < 0 ? 0 : 数 > 1 ? 1 : 数;
}

export function 插值坐标(前一, 当前, 系数, 输出) {
  const 比 = 插值系数(系数);
  输出.x = 前一.x + (当前.x - 前一.x) * 比;
  输出.y = 前一.y + (当前.y - 前一.y) * 比;
  输出.z = 前一.z + (当前.z - 前一.z) * 比;
  return 输出;
}

export function 插值角度(前一, 当前, 系数) {
  const 比 = 插值系数(系数);
  let 差 = 当前 - 前一;
  while (差 > Math.PI) 差 -= Math.PI * 2;
  while (差 < -Math.PI) 差 += Math.PI * 2;
  return 前一 + 差 * 比;
}

export const 瞬移阈值米 = 4;

const 瞬移标记集 = new WeakSet();

export function 标记瞬移(实体) {
  if (实体 && typeof 实体 === 'object') 瞬移标记集.add(实体);
  return true;
}

export function 取瞬移标记(实体) {
  return !!实体 && typeof 实体 === 'object' && 瞬移标记集.has(实体);
}

export function 清除瞬移标记(实体) {
  if (实体 && typeof 实体 === 'object') 瞬移标记集.delete(实体);
}

export function 位置跳变(前态, 位置, 阈值米 = 瞬移阈值米) {
  if (!前态 || !前态.有效 || !位置) return false;
  const 横 = Number(位置.x) - Number(前态.x);
  const 竖 = Number(位置.y) - Number(前态.y);
  const 纵 = Number(位置.z) - Number(前态.z);
  if (!Number.isFinite(横) || !Number.isFinite(竖) || !Number.isFinite(纵)) return false;
  return Math.hypot(横, 竖, 纵) > 阈值米;
}

export function 应用实体渲染插值(实体, 前态, 系数) {
  if (!实体 || !实体.mesh || !实体.position) return false;
  const 位置 = 实体.position;
  const 横 = Number(位置.x);
  const 竖 = Number(位置.y);
  const 纵 = Number(位置.z);
  if (!Number.isFinite(横) || !Number.isFinite(竖) || !Number.isFinite(纵)) return false;
  const 当前朝向 = Number(实体.heading);
  const 瞬移 = 取瞬移标记(实体);
  if (瞬移 || 位置跳变(前态, 位置)) {
    清除瞬移标记(实体);
    实体.mesh.position.set(横, 竖, 纵);
    if (Number.isFinite(当前朝向)) 实体.mesh.rotation.y = 当前朝向;
    return false;
  }
  if (!前态 || !前态.有效) return false;
  const 比 = 插值系数(系数);
  实体.mesh.position.set(
    前态.x + (横 - 前态.x) * 比,
    前态.y + (竖 - 前态.y) * 比,
    前态.z + (纵 - 前态.z) * 比
  );
  if (前态.朝向有效 && Number.isFinite(当前朝向)) {
    实体.mesh.rotation.y = 插值角度(前态.朝向, 当前朝向, 比);
  }
  return true;
}

export function 取帧推进秒(帧) {
  if (!帧) return 0;
  const 步数 = Number(帧.步数) || 0;
  const 步长 = Number(帧.步长秒) || 0;
  return 步数 > 0 ? 步数 * 步长 : 0;
}

export const 刷新间隔回退毫秒 = 1000 / 60;

export function 量化帧率间隔(帧间隔毫秒, vsync毫秒) {
  const 间隔 = Number(帧间隔毫秒);
  if (!Number.isFinite(间隔) || 间隔 <= 0) return 0;
  const 基 = Number(vsync毫秒);
  const 有效基 = Number.isFinite(基) && 基 > 0 ? 基 : 刷新间隔回退毫秒;
  const 倍数 = Math.max(1, Math.ceil(间隔 / 有效基 - 0.05));
  return 倍数 * 有效基;
}

export function 估算刷新间隔(采样毫秒) {
  if (!Array.isArray(采样毫秒) || 采样毫秒.length === 0) return 刷新间隔回退毫秒;
  const 有效 = 采样毫秒.filter(值 => Number.isFinite(值) && 值 >= 2 && 值 <= 40).sort((a, b) => a - b);
  if (有效.length === 0) return 刷新间隔回退毫秒;
  return 有效[Math.floor(有效.length / 2)];
}

export function 采样刷新间隔(采样数 = 16, 超时毫秒 = 500) {
  return new Promise((resolve) => {
    if (typeof requestAnimationFrame !== 'function') { resolve(刷新间隔回退毫秒); return; }
    const 采样 = [];
    let 上次 = 0;
    let 完成 = false;
    const 结束 = () => {
      if (完成) return;
      完成 = true;
      clearTimeout(定时);
      resolve(估算刷新间隔(采样));
    };
    const 定时 = setTimeout(结束, 超时毫秒);
    const 步 = (时刻) => {
      if (完成) return;
      if (上次 > 0) 采样.push(时刻 - 上次);
      上次 = 时刻;
      if (采样.length >= 采样数) 结束();
      else requestAnimationFrame(步);
    };
    requestAnimationFrame(步);
  });
}
