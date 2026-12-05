export const 损伤阈值 = Object.freeze({
  玻璃: 16,
  保险杠: 30,
  车门: 40,
  引擎盖: 52,
  轮胎: 46,
  引擎: 66,
  报废: 70
});

export const 空车况 = Object.freeze({ 前: 0, 后: 0, 左: 0, 右: 0, 顶: 0, 轮胎爆: false, 引擎受损: false });

export function 判定部位(法线前向, 法线侧向, 触顶, 相对高度 = 0) {
  if (触顶 || 相对高度 >= 0.55) return '顶';
  if (Math.abs(法线前向) >= Math.abs(法线侧向)) return 法线前向 >= 0 ? '前' : '后';
  return 法线侧向 >= 0 ? '左' : '右';
}

export function 施加损伤(车况, 部位, 冲击速度) {
  const 冲击 = Number.isFinite(冲击速度) ? Math.max(0, 冲击速度) : 0;
  const 折算 = Math.min(60, 冲击 * 3.4);
  if (折算 <= 0) return 车况;
  const 下一 = { ...车况 };
  下一[部位] = Math.min(100, 下一[部位] + 折算);
  const 侧向最大 = Math.max(下一.左, 下一.右);
  if (!下一.轮胎爆 && 侧向最大 >= 损伤阈值.轮胎) 下一.轮胎爆 = true;
  if (!下一.引擎受损 && (下一.前 >= 损伤阈值.引擎 || 下一.顶 >= 损伤阈值.引擎)) 下一.引擎受损 = true;
  return 下一;
}

export function 触发项(车况) {
  const 结果 = [];
  if (Math.max(车况.前, 车况.左, 车况.右, 车况.顶) >= 损伤阈值.玻璃) 结果.push('玻璃');
  if (车况.前 >= 损伤阈值.保险杠 || 车况.后 >= 损伤阈值.保险杠) 结果.push('保险杠');
  if (Math.max(车况.左, 车况.右) >= 损伤阈值.车门) 结果.push('车门');
  if (车况.前 >= 损伤阈值.引擎盖) 结果.push('引擎盖');
  if (车况.轮胎爆) 结果.push('轮胎');
  if (车况.引擎受损) 结果.push('引擎');
  return 结果;
}

export function 汇总损伤(车况) {
  return 车况.前 + 车况.后 + 车况.左 + 车况.右 + 车况.顶;
}

export function 平均损伤(车况) {
  const 合计 = 汇总损伤(车况);
  return Number.isFinite(合计) ? 合计 / 5 : 0;
}

export function 应爆炸(车况) {
  if (平均损伤(车况) >= 损伤阈值.报废) return true;
  return Math.max(车况.前, 车况.后, 车况.左, 车况.右, 车况.顶) >= 100;
}

export function 由服务端损伤(损伤) {
  const 源 = 损伤 && typeof 损伤 === 'object' ? 损伤 : {};
  const 换算 = 区域 => {
    const 值 = Number(源[区域]);
    return Number.isFinite(值) && 值 > 0 ? Math.min(100, 值 * 100) : 0;
  };
  const 车况 = { 前: 换算('前'), 后: 换算('后'), 左: 换算('左'), 右: 换算('右'), 顶: 换算('顶'), 轮胎爆: false, 引擎受损: false };
  车况.轮胎爆 = Math.max(车况.左, 车况.右) >= 损伤阈值.轮胎;
  车况.引擎受损 = Math.max(车况.前, 车况.顶) >= 损伤阈值.引擎;
  return 车况;
}

export function 操控修正(车况) {
  const 侧向 = Math.max(车况.左, 车况.右);
  const 偏航 = 车况.轮胎爆 ? (车况.左 >= 车况.右 ? -1 : 1) * (0.22 + Math.min(0.22, 侧向 / 500)) : 0;
  const 引擎比例 = 车况.引擎受损 ? 0.55 : 1;
  const 车体比例 = 1 - Math.min(0.25, 汇总损伤(车况) / 900);
  return { 偏航, 速度上限比例: Math.max(0.35, 引擎比例 * 车体比例) };
}
