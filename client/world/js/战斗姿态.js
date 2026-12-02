import { 计算战斗姿态, 归类持枪, 后坐力进度 } from '../../../shared/domain/战斗姿态.js';

export const 战斗姿态字段 = Object.freeze(['正在瞄准', '正在开枪', '正在换弹', '在掩体', '掩体高度类型', '瞄准俯仰角', '持枪类型', '当前武器后坐力进度']);

export const 空战斗姿态 = Object.freeze({ 正在瞄准: false, 正在开枪: false, 正在换弹: false, 在掩体: false, 掩体高度类型: '无', 瞄准俯仰角: 0, 持枪类型: '无', 当前武器后坐力进度: 0 });

function 取数(值, 保底) {
  const 数 = Number(值);
  return Number.isFinite(数) ? 数 : 保底;
}

export function 取战斗姿态(输入 = {}) {
  const 现在 = 取数(输入.现在, Date.now());
  const 自身 = 输入.快照?.self ?? 输入.self ?? null;
  return 计算战斗姿态({
    快照: 自身 ? { self: 自身 } : null,
    现在,
    上次开火: 取数(输入.上次开火 ?? 自身?.lastFireAt, Number.NEGATIVE_INFINITY),
    换弹到: 取数(输入.换弹到 ?? 自身?.reloadUntil, 0),
    开枪中: 输入.开枪中 === true,
    仰角: 取数(输入.仰角, 0)
  });
}

export { 归类持枪, 后坐力进度 };
