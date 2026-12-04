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

export function 相机水平右向(偏航) {
  const 前向 = 相机水平前向(偏航);
  return { x: -前向.z, z: 前向.x };
}

export function 相机相对方向(偏航, 横, 纵) {
  const 横量 = Number.isFinite(横) ? 横 : 0;
  const 纵量 = Number.isFinite(纵) ? 纵 : 0;
  const 前向 = 相机水平前向(偏航);
  const 右向 = 相机水平右向(偏航);
  return { x: 前向.x * 纵量 + 右向.x * 横量, z: 前向.z * 纵量 + 右向.z * 横量 };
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

export function 推进移动基准(状态, 选项) {
  const 相机偏航 = Number.isFinite(Number(选项?.相机偏航)) ? Number(选项.相机偏航) : 0;
  const 有输入 = 选项?.有输入 === true;
  const 拖拽量 = Math.abs(数(选项?.拖拽量));
  const 阈值 = Math.max(1e-9, 数(选项?.阈值 ?? 12));
  const 原基准 = Number.isFinite(Number(状态?.基准偏航)) ? Number(状态.基准偏航) : 相机偏航;
  const 累计 = Math.max(0, 数(状态?.累计拖拽));
  const 原上帧有输入 = 状态?.上帧有输入 === true;
  if (!有输入) return { 基准偏航: 相机偏航, 累计拖拽: 0, 上帧有输入: false };
  if (!原上帧有输入) return { 基准偏航: 相机偏航, 累计拖拽: 0, 上帧有输入: true };
  const 新累计 = 累计 + 拖拽量;
  if (新累计 >= 阈值) return { 基准偏航: 相机偏航, 累计拖拽: 0, 上帧有输入: true };
  return { 基准偏航: 原基准, 累计拖拽: 新累计, 上帧有输入: true };
}

function 数(值) {
  const 数 = Number(值);
  return Number.isFinite(数) ? 数 : 0;
}

function 夹01(值) {
  return Math.max(0, Math.min(1, 数(值)));
}

function 逼近(当前, 目标, 步进) {
  const 差 = 目标 - 当前;
  if (Math.abs(差) <= 步进) return 目标;
  return 当前 + Math.sign(差) * 步进;
}

function 夹差(值, 上限) {
  return Math.max(-上限, Math.min(上限, 值));
}

export function 推进移动(选项) {
  const dt = 数(选项?.dt);
  const 速度x0 = 数(选项?.速度?.x);
  const 速度z0 = 数(选项?.速度?.z);
  const 原朝向 = 数(选项?.朝向);
  if (!(dt > 0)) return { 速度x: 速度x0, 速度z: 速度z0, 朝向: 原朝向, 前向速度: 0 };
  const 前进 = 夹01(选项?.输入?.前进);
  const 后退 = 夹01(选项?.输入?.后退);
  const 左移 = 夹01(选项?.输入?.左移);
  const 右移 = 夹01(选项?.输入?.右移);
  const 输入X = 右移 - 左移;
  const 输入Y = 前进 - 后退;
  const 长度 = Math.hypot(输入X, 输入Y);
  const 上限 = Math.max(0, 数(选项?.速度上限));
  const 加速度 = Math.max(0, 数(选项?.加速度 ?? 40));
  const 摩擦 = Math.max(0, 数(选项?.摩擦 ?? 40));
  const 转身速率 = Math.max(0, 数(选项?.转身速率 ?? 2.6));

  let 目标X = 0;
  let 目标Z = 0;
  if (长度 > 1e-4) {
    const 方向 = 相机相对方向(选项?.相机偏航, 输入X / 长度, 输入Y / 长度);
    const 幅度 = Math.min(1, 长度);
    目标X = 方向.x * 上限 * 幅度;
    目标Z = 方向.z * 上限 * 幅度;
  }

  const 步进 = (长度 > 1e-4 ? 加速度 : 摩擦) * dt;
  const 速度x = 逼近(速度x0, 目标X, 步进);
  const 速度z = 逼近(速度z0, 目标Z, 步进);

  let 朝向 = 原朝向;
  if (长度 > 1e-4) {
    const 目标朝向 = 朝向跟随移动({ x: 速度x, z: 速度z }, 原朝向);
    const 前向占比 = Math.abs(输入Y) / 长度;
    朝向 += 夹差(归一化角(目标朝向 - 原朝向), 转身速率 * dt * 前向占比);
  }

  return {
    速度x,
    速度z,
    朝向,
    前向速度: 速度x * Math.sin(朝向) + 速度z * Math.cos(朝向)
  };
}
