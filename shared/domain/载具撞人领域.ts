export const 载具撞人参数 = Object.freeze({
  车体半宽: 0.86,
  车体半长: 2.18,
  人半径: 0.45,
  最低相对速度: 1.8,
  轻撞速度: 6,
  重撞速度: 14,
  致死速度: 30,
  冲量系数: 1.05,
  缓推系数: 0.3,
  侧推系数: 0.18,
  抬升系数: 0.16,
  推力上限: 34,
  抬升上限: 5.4,
  基础伤害: 4,
  每速度伤害: 4.4,
  硬直毫秒基础: 260,
  硬直毫秒每速度: 22,
  硬直毫秒上限: 1500,
  倒地毫秒基础: 1100,
  倒地毫秒每速度: 45,
  倒地毫秒上限: 4000,
  恢复毫秒: 360,
  冷却毫秒: 800,
  冲击衰减每秒: 4.6
});

export type 载具撞人参数类型 = typeof 载具撞人参数;

export type 撞人车体 = {
  id?: string;
  x: number;
  z: number;
  prevX?: number;
  prevZ?: number;
  heading?: number;
  halfW?: number;
  halfL?: number;
  vx?: number;
  vz?: number;
};

export type 被撞人体 = {
  id?: string;
  x: number;
  z: number;
  prevX?: number;
  prevZ?: number;
  radius?: number;
  vx?: number;
  vz?: number;
};

export type 撞人结果 = {
  时间: number;
  深度: number;
  法线X: number;
  法线Z: number;
  接触X: number;
  接触Z: number;
  相对速度: number;
  车速: number;
  方向X: number;
  方向Z: number;
};

export type 撞人反应 = {
  推力X: number;
  推力Y: number;
  推力Z: number;
  速度: number;
  伤害: number;
  硬直毫秒: number;
  倒地毫秒: number;
  方向X: number;
  方向Z: number;
  致死: boolean;
};

export type 撞击状态名 = '站立' | '硬直' | '倒地' | '恢复' | '死亡';

export type 人体撞击状态 = {
  状态: 撞击状态名;
  血量: number;
  硬直到: number;
  倒地直到: number;
  恢复直到: number;
  冲击X: number;
  冲击Y: number;
  冲击Z: number;
  次数: number;
};

function 取数(值: unknown, 兜底: number): number {
  return typeof 值 === 'number' && Number.isFinite(值) ? 值 : 兜底;
}

function 夹(值: number, 低: number, 高: number): number {
  return Math.max(低, Math.min(高, 值));
}

export function 初始化撞击状态(血量 = 100): 人体撞击状态 {
  return { 状态: '站立', 血量: Math.max(0, 取数(血量, 100)), 硬直到: 0, 倒地直到: 0, 恢复直到: 0, 冲击X: 0, 冲击Y: 0, 冲击Z: 0, 次数: 0 };
}

export function 扫掠撞人(车: 撞人车体, 人: 被撞人体, 步长 = 1 / 60, 参数 = 载具撞人参数): 撞人结果 | null {
  const 秒 = 取数(步长, 0);
  if (!(秒 > 0)) return null;
  const 车现X = 取数(车?.x, NaN), 车现Z = 取数(车?.z, NaN);
  const 人现X = 取数(人?.x, NaN), 人现Z = 取数(人?.z, NaN);
  if (![车现X, 车现Z, 人现X, 人现Z].every(Number.isFinite)) return null;
  const 车前X = 取数(车?.prevX, 车现X), 车前Z = 取数(车?.prevZ, 车现Z);
  const 人前X = 取数(人?.prevX, 人现X), 人前Z = 取数(人?.prevZ, 人现Z);
  const 朝向 = 取数(车?.heading, 0);
  const 半宽 = Math.max(0.05, 取数(车?.halfW, 参数.车体半宽));
  const 半长 = Math.max(0.05, 取数(车?.halfL, 参数.车体半长));
  const 半径 = Math.max(0.01, 取数(人?.radius, 参数.人半径));
  const 车速X = 取数(车?.vx, (车现X - 车前X) / 秒);
  const 车速Z = 取数(车?.vz, (车现Z - 车前Z) / 秒);
  const 人速X = 取数(人?.vx, (人现X - 人前X) / 秒);
  const 人速Z = 取数(人?.vz, (人现Z - 人前Z) / 秒);
  const 相对移X = (人现X - 人前X) - (车现X - 车前X);
  const 相对移Z = (人现Z - 人前Z) - (车现Z - 车前Z);
  const 始X = 人前X - 车前X, 始Z = 人前Z - 车前Z;
  const 余X = Math.cos(朝向), 余Z = Math.sin(朝向);
  const 局始X = 始X * 余X - 始Z * 余Z;
  const 局始Z = 始X * 余Z + 始Z * 余X;
  const 局移X = 相对移X * 余X - 相对移Z * 余Z;
  const 局移Z = 相对移X * 余Z + 相对移Z * 余X;
  const 扩X = 半宽 + 半径, 扩Z = 半长 + 半径;
  let 进入 = -Infinity, 离开 = Infinity, 主轴 = 2;
  const 已重叠 = Math.abs(局始X) <= 扩X && Math.abs(局始Z) <= 扩Z;
  for (let 轴 = 0; 轴 < 2; 轴++) {
    const 始 = 轴 === 0 ? 局始X : 局始Z;
    const 移 = 轴 === 0 ? 局移X : 局移Z;
    const 界 = 轴 === 0 ? 扩X : 扩Z;
    if (Math.abs(移) < 1e-9) {
      if (Math.abs(始) > 界) return null;
      continue;
    }
    let 首 = (-界 - 始) / 移, 尾 = (界 - 始) / 移;
    if (首 > 尾) { const 换 = 首; 首 = 尾; 尾 = 换; }
    if (首 > 进入) { 进入 = 首; 主轴 = 轴; }
    if (尾 < 离开) 离开 = 尾;
    if (进入 > 离开) return null;
  }
  if (离开 < 0 || 进入 > 1) return null;
  const 命中时 = 已重叠 ? 0 : 夹(进入, 0, 1);
  const 局部X = 局始X + 局移X * 命中时;
  const 局部Z = 局始Z + 局移Z * 命中时;
  if (Math.abs(局部X) > 扩X + 1e-6 || Math.abs(局部Z) > 扩Z + 1e-6) return null;
  let 法局X = 0, 法局Z = 0;
  if (已重叠) {
    const 余X量 = 扩X - Math.abs(局部X), 余Z量 = 扩Z - Math.abs(局部Z);
    if (余X量 < 余Z量) 法局X = 局部X >= 0 ? 1 : -1;
    else 法局Z = 局部Z >= 0 ? 1 : -1;
  } else if (主轴 === 0) {
    法局X = 局移X > 0 ? -1 : 1;
  } else {
    法局Z = 局移Z > 0 ? -1 : 1;
  }
  const 深度 = Math.min(扩X - Math.abs(局部X), 扩Z - Math.abs(局部Z));
  const 法线X = 法局X * 余X + 法局Z * 余Z;
  const 法线Z = -法局X * 余Z + 法局Z * 余X;
  const 车速 = Math.hypot(车速X, 车速Z);
  const 相对速度 = Math.max(0, (车速X - 人速X) * 法线X + (车速Z - 人速Z) * 法线Z);
  const 方向X = 车速 > 1e-6 ? 车速X / 车速 : 法线X;
  const 方向Z = 车速 > 1e-6 ? 车速Z / 车速 : 法线Z;
  return {
    时间: 命中时,
    深度: Math.max(0, 深度),
    法线X,
    法线Z,
    接触X: 人前X + (人现X - 人前X) * 命中时,
    接触Z: 人前Z + (人现Z - 人前Z) * 命中时,
    相对速度,
    车速,
    方向X,
    方向Z
  };
}

export function 计算撞人反应(结果: 撞人结果, 参数 = 载具撞人参数): 撞人反应 {
  const 车速 = Math.max(0, 取数(结果?.车速, 0));
  const 相对 = Math.max(0, 取数(结果?.相对速度, 0));
  const 方向X = 取数(结果?.方向X, 0), 方向Z = 取数(结果?.方向Z, 1);
  const 法线X = 取数(结果?.法线X, 0), 法线Z = 取数(结果?.法线Z, 1);
  if (车速 < 参数.最低相对速度) {
    const 缓推 = Math.min(参数.推力上限, 车速 * 参数.缓推系数);
    return { 推力X: 方向X * 缓推 + 法线X * 车速 * 参数.侧推系数, 推力Y: 0, 推力Z: 方向Z * 缓推 + 法线Z * 车速 * 参数.侧推系数, 速度: 缓推, 伤害: 0, 硬直毫秒: 0, 倒地毫秒: 0, 方向X, 方向Z, 致死: false };
  }
  const 推速 = Math.min(参数.推力上限, 车速 * 参数.冲量系数);
  const 伤害 = 相对 < 参数.轻撞速度 ? 0 : Math.round(参数.基础伤害 + (相对 - 参数.轻撞速度) * 参数.每速度伤害);
  const 硬直毫秒 = Math.round(Math.min(参数.硬直毫秒上限, 参数.硬直毫秒基础 + 相对 * 参数.硬直毫秒每速度));
  const 倒地毫秒 = 相对 < 参数.重撞速度 ? 0 : Math.round(Math.min(参数.倒地毫秒上限, 参数.倒地毫秒基础 + 相对 * 参数.倒地毫秒每速度));
  return {
    推力X: 方向X * 推速 + 法线X * 相对 * 参数.侧推系数,
    推力Y: Math.min(参数.抬升上限, 相对 * 参数.抬升系数),
    推力Z: 方向Z * 推速 + 法线Z * 相对 * 参数.侧推系数,
    速度: 推速,
    伤害,
    硬直毫秒,
    倒地毫秒,
    方向X,
    方向Z,
    致死: 相对 >= 参数.致死速度
  };
}

export function 撞人后状态(当前: 人体撞击状态, 反应: 撞人反应, 现在毫秒: number): 人体撞击状态 {
  const 源 = 当前 ?? 初始化撞击状态();
  if (源.状态 === '死亡') return 源;
  const 现在 = 取数(现在毫秒, 0);
  const 冲击X = 源.冲击X + 取数(反应?.推力X, 0);
  const 冲击Y = Math.max(0, 源.冲击Y + 取数(反应?.推力Y, 0));
  const 冲击Z = 源.冲击Z + 取数(反应?.推力Z, 0);
  if (反应?.致死 === true) return { ...源, 状态: '死亡', 血量: 0, 硬直到: 0, 倒地直到: 0, 恢复直到: 0, 冲击X, 冲击Y, 冲击Z, 次数: 源.次数 + 1 };
  const 硬直 = Math.max(0, 取数(反应?.硬直毫秒, 0));
  const 倒地 = Math.max(0, 取数(反应?.倒地毫秒, 0));
  if (倒地 > 0) return { ...源, 状态: '倒地', 硬直到: 现在 + 硬直, 倒地直到: 现在 + 倒地, 恢复直到: 0, 冲击X, 冲击Y, 冲击Z, 次数: 源.次数 + 1 };
  if (硬直 > 0) return { ...源, 状态: '硬直', 硬直到: 现在 + 硬直, 倒地直到: 0, 恢复直到: 0, 冲击X, 冲击Y, 冲击Z, 次数: 源.次数 + 1 };
  return { ...源, 冲击X, 冲击Y, 冲击Z, 次数: 源.次数 + 1 };
}

export function 施加撞击(当前: 人体撞击状态, 反应: 撞人反应, 现在毫秒: number): 人体撞击状态 {
  const 源 = 当前 ?? 初始化撞击状态();
  if (源.状态 === '死亡') return 源;
  const 血量 = Math.max(0, 源.血量 - Math.max(0, 取数(反应?.伤害, 0)));
  const 后 = 撞人后状态({ ...源, 血量 }, 反应, 现在毫秒);
  if (血量 <= 0) return { ...后, 状态: '死亡', 血量: 0, 硬直到: 0, 倒地直到: 0, 恢复直到: 0 };
  return 后;
}

export function 推进撞击状态(当前: 人体撞击状态, dt秒: number, 现在毫秒: number, 参数 = 载具撞人参数): 人体撞击状态 {
  const 源 = 当前 ?? 初始化撞击状态();
  const 秒 = Math.max(0, 取数(dt秒, 0));
  const 现在 = 取数(现在毫秒, 0);
  const 衰减 = Math.exp(-Math.max(0, 参数.冲击衰减每秒) * 秒);
  if (源.状态 === '死亡') return { ...源, 冲击X: 源.冲击X * 衰减, 冲击Y: Math.max(0, 源.冲击Y * 衰减 - 9.8 * 秒), 冲击Z: 源.冲击Z * 衰减 };
  const 下一步: 人体撞击状态 = { ...源, 冲击X: 源.冲击X * 衰减, 冲击Y: Math.max(0, 源.冲击Y * 衰减 - 9.8 * 秒), 冲击Z: 源.冲击Z * 衰减 };
  if (源.状态 === '硬直' && 现在 >= 源.硬直到) {
    if (源.倒地直到 > 现在) return { ...下一步, 状态: '倒地' };
    return { ...下一步, 状态: '恢复', 恢复直到: 现在 + 参数.恢复毫秒 };
  }
  if (源.状态 === '倒地' && 现在 >= 源.倒地直到) return { ...下一步, 状态: '恢复', 恢复直到: 现在 + 参数.恢复毫秒 };
  if (源.状态 === '恢复' && 现在 >= 源.恢复直到) return { ...下一步, 状态: '站立' };
  return 下一步;
}

export function 推进被撞位移(x: number, y: number, z: number, 状态: 人体撞击状态, dt秒: number) {
  const 秒 = Math.max(0, 取数(dt秒, 0));
  return {
    x: 取数(x, 0) + 取数(状态?.冲击X, 0) * 秒,
    y: Math.max(0, 取数(y, 0) + 取数(状态?.冲击Y, 0) * 秒),
    z: 取数(z, 0) + 取数(状态?.冲击Z, 0) * 秒
  };
}

export function 可再次撞(现在毫秒: number, 冷却到毫秒: number): boolean {
  return 取数(现在毫秒, 0) >= 取数(冷却到毫秒, -Infinity);
}

export function 下次冷却(现在毫秒: number, 参数 = 载具撞人参数): number {
  return 取数(现在毫秒, 0) + Math.max(0, 参数.冷却毫秒);
}

export const 街面行人参数 = Object.freeze({
  倒地秒: 2.6,
  重伤秒: 10,
  重伤倒地秒: 4,
  尸体秒: 12,
  被撞冷却毫秒: 800,
  最低推速: 0.2
});

export type 街面行人档位 = '无' | '倒地' | '重伤' | '致死';

export type 街面行人阶段 = '行走' | '倒地' | '重伤' | '死亡';

export type 街面行人身体 = {
  阶段: 街面行人阶段;
  生命: number;
  阶段到: number;
  撞击: 人体撞击状态;
};

export function 街面撞人档位(相对速度: unknown, 参数 = 载具撞人参数): 街面行人档位 {
  const 速度 = 取数(相对速度, 0) + 1e-6;
  if (!(速度 >= 参数.轻撞速度)) return '无';
  if (速度 >= 参数.致死速度) return '致死';
  if (速度 >= 参数.重撞速度) return '重伤';
  return '倒地';
}

export function 初始化街面行人身体(生命 = 100): 街面行人身体 {
  return { 阶段: '行走', 生命: Math.max(0, 取数(生命, 100)), 阶段到: Number.NEGATIVE_INFINITY, 撞击: 初始化撞击状态(生命) };
}

export function 施加街面撞击(
  当前: 街面行人身体,
  反应: 撞人反应,
  档位: 街面行人档位,
  现在毫秒: number,
  参数 = 载具撞人参数
): 街面行人身体 {
  const 源 = 当前 ?? 初始化街面行人身体();
  if (源.阶段 === '死亡') return 源;
  const 现在 = 取数(现在毫秒, 0);
  const 冲击X = 源.撞击.冲击X + 取数(反应?.推力X, 0);
  const 冲击Y = Math.max(0, 源.撞击.冲击Y + 取数(反应?.推力Y, 0));
  const 冲击Z = 源.撞击.冲击Z + 取数(反应?.推力Z, 0);
  const 伤害 = Math.max(0, 取数(反应?.伤害, 0));
  const 生命 = Math.max(0, 源.生命 - 伤害);
  if (档位 === '致死' || 生命 <= 0) {
    const 死亡 = { ...源.撞击, 状态: '死亡' as const, 血量: 0, 硬直到: 0, 倒地直到: 0, 恢复直到: 0, 冲击X, 冲击Y, 冲击Z, 次数: 源.撞击.次数 + 1 };
    return { 阶段: '死亡', 生命: 0, 阶段到: 现在 + 街面行人参数.尸体秒 * 1000, 撞击: 死亡 };
  }
  const 倒地毫秒 = Math.max(参数.倒地毫秒基础, Math.round(取数(反应?.倒地毫秒, 0)));
  if (档位 === '重伤') {
    const 撞击 = { ...源.撞击, 状态: '倒地' as const, 血量: 生命, 硬直到: 现在 + Math.max(0, 取数(反应?.硬直毫秒, 0)), 倒地直到: 现在 + 倒地毫秒, 恢复直到: 0, 冲击X, 冲击Y, 冲击Z, 次数: 源.撞击.次数 + 1 };
    return { 阶段: '重伤', 生命, 阶段到: 现在 + 街面行人参数.重伤秒 * 1000, 撞击 };
  }
  if (档位 === '倒地') {
    const 撞击 = { ...源.撞击, 状态: '倒地' as const, 血量: 生命, 硬直到: 现在 + Math.max(0, 取数(反应?.硬直毫秒, 0)), 倒地直到: 现在 + 倒地毫秒, 恢复直到: 0, 冲击X, 冲击Y, 冲击Z, 次数: 源.撞击.次数 + 1 };
    return { 阶段: '倒地', 生命, 阶段到: 现在 + 街面行人参数.倒地秒 * 1000, 撞击 };
  }
  return { ...源, 生命, 撞击: { ...源.撞击, 血量: 生命, 冲击X, 冲击Y, 冲击Z, 次数: 源.撞击.次数 + 1 } };
}

export function 推进街面行人身体(当前: 街面行人身体, dt秒: number, 现在毫秒: number, 参数 = 载具撞人参数): 街面行人身体 {
  const 源 = 当前 ?? 初始化街面行人身体();
  const 秒 = Math.max(0, 取数(dt秒, 0));
  const 现在 = 取数(现在毫秒, 0);
  const 衰减 = Math.exp(-Math.max(0, 参数.冲击衰减每秒) * 秒);
  const 撞击 = { ...源.撞击, 冲击X: 源.撞击.冲击X * 衰减, 冲击Y: Math.max(0, 源.撞击.冲击Y * 衰减 - 9.8 * 秒), 冲击Z: 源.撞击.冲击Z * 衰减 };
  if (源.阶段 === '死亡') return { ...源, 撞击 };
  if (现在 < 源.阶段到) return { ...源, 撞击 };
  if (源.阶段 === '重伤') return { 阶段: '倒地', 生命: 源.生命, 阶段到: 现在 + 街面行人参数.重伤倒地秒 * 1000, 撞击: { ...撞击, 状态: '倒地', 倒地直到: 现在 + 街面行人参数.重伤倒地秒 * 1000 } };
  if (源.阶段 === '倒地') return { 阶段: '行走', 生命: 源.生命, 阶段到: Number.NEGATIVE_INFINITY, 撞击: { ...撞击, 状态: '站立', 硬直到: 0, 倒地直到: 0, 恢复直到: 0 } };
  return { ...源, 撞击 };
}

export function 街面行人可回收(身体: 街面行人身体, 现在毫秒: number): boolean {
  return 身体?.阶段 === '死亡' && 取数(现在毫秒, 0) >= 取数(身体.阶段到, Infinity);
}
