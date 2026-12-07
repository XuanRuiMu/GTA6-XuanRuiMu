export const 转账参数 = Object.freeze({
  单笔下限: 1,
  单笔上限: 200000,
  手续费率: 0.02,
  手续费下限: 50,
  手续费上限: 3000,
  余额上限: 1000000000,
  幂等窗口毫秒: 10000,
  频率窗口毫秒: 1000,
  请求编号长度上限: 64,
  流水保留条数: 100
});

export type 转账拒绝码 =
  | 'TRANSFER_INVALID_AMOUNT'
  | 'TRANSFER_INVALID_REQUEST'
  | 'TRANSFER_SELF'
  | 'TRANSFER_TARGET_MISSING'
  | 'TRANSFER_INSUFFICIENT_FUNDS'
  | 'TRANSFER_OVERFLOW'
  | 'TRANSFER_TOO_FREQUENT';

export const 转账拒绝文案键: Readonly<Record<转账拒绝码, string>> = Object.freeze({
  TRANSFER_INVALID_AMOUNT: '转账.拒绝.金额非法',
  TRANSFER_INVALID_REQUEST: '转账.拒绝.请求非法',
  TRANSFER_SELF: '转账.拒绝.不能自转',
  TRANSFER_TARGET_MISSING: '转账.拒绝.对方不存在',
  TRANSFER_INSUFFICIENT_FUNDS: '转账.拒绝.余额不足',
  TRANSFER_OVERFLOW: '转账.拒绝.超出余额上限',
  TRANSFER_TOO_FREQUENT: '转账.拒绝.频率过高'
});

export const 转账失败文案键 = '转账.拒绝.失败';

export type 转账流水条目 = {
  编号: string;
  时间: number;
  方向: '转出' | '转入';
  对手: string;
  金额: number;
  手续费: number;
  余额: number;
};

export type 转账结算成功 = {
  ok: true;
  手续费: number;
  付款余额: number;
  收款余额: number;
  付款流水: 转账流水条目;
  收款流水: 转账流水条目;
};

export type 转账结算 = 转账结算成功 | { ok: false; 码: 转账拒绝码 };

export function 转账金额合法(金额: unknown): 金额 is number {
  return typeof 金额 === 'number' && Number.isSafeInteger(金额) && 金额 >= 转账参数.单笔下限 && 金额 <= 转账参数.单笔上限;
}

export function 转账请求编号合法(请求id: unknown): 请求id is string {
  return typeof 请求id === 'string' && 请求id.length > 0 && 请求id.length <= 转账参数.请求编号长度上限 && !/[\u0000-\u001f\u007f]/.test(请求id);
}

export function 计算转账手续费(金额: number): number {
  if (!转账金额合法(金额)) return 0;
  const 原始 = Math.round(金额 * 转账参数.手续费率);
  return Math.min(转账参数.手续费上限, Math.max(转账参数.手续费下限, 原始));
}

export function 结算转账(输入: {
  付款人id: string;
  收款人id: string;
  金额: number;
  付款余额: number;
  收款余额: number;
  收款存在: boolean;
  请求id: string;
  时间: number;
}): 转账结算 {
  if (!转账金额合法(输入.金额)) return { ok: false, 码: 'TRANSFER_INVALID_AMOUNT' };
  if (!转账请求编号合法(输入.请求id)) return { ok: false, 码: 'TRANSFER_INVALID_REQUEST' };
  if (输入.收款人id === 输入.付款人id) return { ok: false, 码: 'TRANSFER_SELF' };
  if (!输入.收款存在 || 输入.收款人id.length === 0) return { ok: false, 码: 'TRANSFER_TARGET_MISSING' };
  const 手续费 = 计算转账手续费(输入.金额);
  const 总支出 = 输入.金额 + 手续费;
  if (!Number.isSafeInteger(输入.付款余额) || 输入.付款余额 < 0 || 输入.付款余额 < 总支出) return { ok: false, 码: 'TRANSFER_INSUFFICIENT_FUNDS' };
  if (!Number.isSafeInteger(输入.收款余额) || 输入.收款余额 < 0 || 输入.收款余额 + 输入.金额 > 转账参数.余额上限) return { ok: false, 码: 'TRANSFER_OVERFLOW' };
  const 付款余额 = 输入.付款余额 - 总支出;
  const 收款余额 = 输入.收款余额 + 输入.金额;
  const 编号 = `转账:${输入.付款人id}:${输入.请求id}`;
  return {
    ok: true,
    手续费,
    付款余额,
    收款余额,
    付款流水: { 编号, 时间: 输入.时间, 方向: '转出', 对手: 输入.收款人id, 金额: 输入.金额, 手续费, 余额: 付款余额 },
    收款流水: { 编号, 时间: 输入.时间, 方向: '转入', 对手: 输入.付款人id, 金额: 输入.金额, 手续费: 0, 余额: 收款余额 }
  };
}

export function 追加转账流水(列表: readonly 转账流水条目[] | undefined, 条目: 转账流水条目): 转账流水条目[] {
  return [条目, ...(列表 ?? [])].slice(0, 转账参数.流水保留条数);
}
