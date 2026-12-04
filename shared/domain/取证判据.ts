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
