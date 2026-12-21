export type 传送码项 = { 目的地?: string; 抛错?: boolean; 名称?: string | null; 码?: string | null; 消息?: string | null; 是Error?: boolean; 挂原始对象?: boolean };

export type 探针条 = { 阶段?: string; 玩家?: string; 坐定玩法?: boolean; 移动速度?: number; 位移?: number };

export function 判传送错误码(传送码: { 同步?: 传送码项[]; 异步?: 传送码项[] } | null | undefined) {
  const 同步 = Array.isArray(传送码?.同步) ? 传送码.同步 : [];
  const 异步 = Array.isArray(传送码?.异步) ? 传送码.异步 : [];
  const 读到 = [...同步, ...异步].filter(项 => 项 && 项.码);
  if (!读到.length) return { 通过: false, 缺: '传送错误码', 读到: [] };
  const 缺项 = [];
  for (const 项 of 读到) {
    if (项.名称 !== '传送失败') 缺项.push(`${项.目的地 ?? '异步'}:名称不是「传送失败」`);
    if (!['TELEPORT_REQUEST_FAILED', 'TELEPORT_ACTIVE_FAILED'].includes(String(项.码))) 缺项.push(`${项.目的地 ?? '异步'}:码不是 TELEPORT_*`);
    if (!String(项.消息 ?? '').trim()) 缺项.push(`${项.目的地 ?? '异步'}:消息为空`);
    if (/\[object Object\]|native code/.test(String(项.消息 ?? ''))) 缺项.push(`${项.目的地 ?? '异步'}:消息里挂了原始对象`);
  }
  return { 通过: 缺项.length === 0, 缺: 缺项.join('；'), 读到 };
}

export function 判靠近探针(探针记录: 探针条[] | null | undefined, 探针玩家?: string | null) {
  const 记录 = Array.isArray(探针记录) ? 探针记录 : [];
  const 收到 = 记录.filter(条 => 条 && 条.阶段 === '收到');
  const 入库 = 记录.filter(条 => 条 && 条.阶段 === '入库');
  const 积分 = 记录.filter(条 => 条 && 条.阶段 === '积分');
  const 挂载玩家 = [...new Set(收到.map(条 => 条.玩家))].filter(Boolean);
  if (!记录.length) return { 通过: false, 定性: 'probe_not_attached', 收到条数: 0, 入库条数: 0, 积分条数: 0, 挂载玩家 };
  if (!收到.length) return { 通过: false, 定性: 'input_not_received', 收到条数: 0, 入库条数: 0, 积分条数: 0, 挂载玩家 };
  const 身份不符 = 探针玩家 ? 挂载玩家.filter(号 => String(号) !== String(探针玩家)) : [];
  if (身份不符.length) return { 通过: false, 定性: 'probe_identity_mismatch', 收到条数: 收到.length, 入库条数: 入库.length, 积分条数: 积分.length, 挂载玩家, 身份不符 };
  if (!入库.length) return { 通过: false, 定性: 'input_rejected', 收到条数: 收到.length, 入库条数: 0, 积分条数: 积分.length, 挂载玩家 };
  if (!积分.length) return { 通过: false, 定性: 'integration_not_run', 收到条数: 收到.length, 入库条数: 入库.length, 积分条数: 0, 挂载玩家 };
  const 位移 = 积分.map(条 => Number(条.位移) || 0).filter(值 => 值 > 0.0001);
  if (!位移.length) return { 通过: false, 定性: 'integration_zero_move', 收到条数: 收到.length, 入库条数: 入库.length, 积分条数: 积分.length, 挂载玩家 };
  return { 通过: true, 定性: '', 收到条数: 收到.length, 入库条数: 入库.length, 积分条数: 积分.length, 挂载玩家 };
}

export type 音乐页事实 = {
  就绪?: boolean;
  电台行数?: number;
  曲目数?: number;
  曲目缺轨数?: number;
  曲目禁用数?: number;
  状态行?: string;
  每台曲目数?: Record<string, number> | null;
};

export type 音乐页期望 = {
  电台数?: number;
  每台曲目数?: Record<string, number> | null;
};

export type 音乐曲目事实 = {
  按下数?: number;
  开启?: string | null;
  状态行?: string;
};

export function 判音乐页状态(事实: 音乐页事实 | null | undefined, 期望: 音乐页期望 | null | undefined) {
  const 读 = 事实 ?? {};
  const 应到 = 期望 ?? {};
  const 电台行数 = Number(读.电台行数) || 0;
  const 曲目数 = Number(读.曲目数) || 0;
  const 每台曲目数 = 读.每台曲目数 ?? {};
  const 应电台数 = Number(应到.电台数) || 0;
  const 应每台曲目数 = 应到.每台曲目数 ?? {};
  const 应曲目总数 = Object.values(应每台曲目数).reduce((合, 数) => 合 + (Number(数) || 0), 0);
  const 缺项: string[] = [];
  if (读.就绪 !== true) 缺项.push('音乐页没有标 ready');
  if (!应电台数) 缺项.push('期望侧没给出电台数，判据无从比较');
  if (电台行数 !== 应电台数) 缺项.push(`电台行 ${电台行数} 个、应为 ${应电台数} 个`);
  if (曲目数 !== 应曲目总数) 缺项.push(`曲目按钮 ${曲目数} 个、应为 ${应曲目总数} 个（各台曲目数之和）`);
  for (const [台, 应数] of Object.entries(应每台曲目数)) {
    const 实到 = Number(每台曲目数[台]) || 0;
    if (实到 !== 应数) 缺项.push(`第 ${台} 台曲目按钮 ${实到} 个、应为 ${应数} 个`);
  }
  for (const 台 of Object.keys(每台曲目数)) {
    if (!(台 in 应每台曲目数)) 缺项.push(`多出一个不在电台表里的台 ${台}`);
  }
  if ((Number(读.曲目缺轨数) || 0) !== 0) 缺项.push(`${Number(读.曲目缺轨数)} 个曲目按钮没有 data-radio-track`);
  if ((Number(读.曲目禁用数) || 0) !== 0) 缺项.push(`${Number(读.曲目禁用数)} 个曲目按钮被禁用（产品口径：电台曲目全部可播）`);
  if (!String(读.状态行 ?? '').trim()) 缺项.push('状态行是空的');
  return { 通过: 缺项.length === 0, 缺: 缺项.join('；'), 电台行数, 曲目数, 应电台数, 应曲目总数 };
}

export function 判音乐曲目状态(事实: 音乐曲目事实 | null | undefined) {
  const 读 = 事实 ?? {};
  const 按下数 = Number(读.按下数) || 0;
  const 缺项: string[] = [];
  if (按下数 !== 1) 缺项.push(`同时按下的曲目有 ${按下数} 个、应为 1 个`);
  if (读.开启 !== 'true') 缺项.push(`点曲目后 radioOn 应为 true、实测 ${String(读.开启)}`);
  if (!String(读.状态行 ?? '').trim()) 缺项.push('点曲目后状态行是空的');
  return { 通过: 缺项.length === 0, 缺: 缺项.join('；'), 按下数 };
}
