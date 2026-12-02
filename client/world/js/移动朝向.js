export function 归一化角(角) {
  if (!Number.isFinite(角)) return 0;
  const 一圈 = Math.PI * 2;
  let 值 = 角 % 一圈;
  if (值 > Math.PI) 值 -= 一圈;
  if (值 < -Math.PI) 值 += 一圈;
  return 值;
}

export function 相机水平前向(偏航) {
  const 角 = Number.isFinite(偏航) ? 偏航 : 0;
  return { x: Math.sin(角), z: Math.cos(角) };
}

export function 按键到移动方向(偏航, 前进) {
  const 量 = Number.isFinite(前进) ? 前进 : 0;
  const 前向 = 相机水平前向(偏航);
  return { x: 前向.x * 量, z: 前向.z * 量 };
}

export function 朝向跟随移动(移动方向, 备用 = 0) {
  if (!Number.isFinite(移动方向?.x) || !Number.isFinite(移动方向?.z)) return 备用;
  if (Math.hypot(移动方向.x, 移动方向.z) < 1e-6) return 备用;
  return Math.atan2(移动方向.x, 移动方向.z);
}

export function 点积(甲, 乙) {
  return 甲.x * 乙.x + 甲.z * 乙.z;
}
