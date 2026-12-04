import { 俯仰下限, 俯仰上限 } from '../world/js/指针视角.js';
import { 默认鼠标参数, 默认触屏参数, 输入参数范围 } from './输入参数.js';

export const 鼠标基础灵敏度 = 0.0035;
export const 触屏基础灵敏度 = 0.0045;
export { 俯仰下限, 俯仰上限 };

export function 灵敏度倍率(值, 回退 = 1) {
  const 数 = Number(值);
  if (!Number.isFinite(数)) return 回退;
  const 范围 = 输入参数范围.鼠标灵敏度;
  return Math.max(范围.最小, Math.min(范围.最大, 数));
}

export function 角度位移(像素, 倍率, 基础 = 鼠标基础灵敏度) {
  const 位移 = Number(像素);
  if (!Number.isFinite(位移)) return 0;
  const 基 = Number.isFinite(Number(基础)) ? Number(基础) : 鼠标基础灵敏度;
  return 位移 * 基 * 灵敏度倍率(倍率);
}

export function 夹俯仰(俯仰) {
  const 数 = Number(俯仰);
  if (!Number.isFinite(数)) return 0;
  return Math.max(俯仰下限, Math.min(俯仰上限, 数));
}

export function 鼠标视角增量(dx, dy, 参数) {
  const 设定 = 参数 ?? 默认鼠标参数;
  const 纵向 = 设定.反转Y === true ? -1 : 1;
  return {
    偏航: -角度位移(dx, 设定.鼠标灵敏度, 鼠标基础灵敏度),
    俯仰: 角度位移(dy, 设定.鼠标灵敏度, 鼠标基础灵敏度) * 纵向
  };
}

export function 触屏视角增量(dx, dy, 参数) {
  const 设定 = 参数 ?? 默认触屏参数;
  const 纵向 = 设定.反转Y === true ? -1 : 1;
  return {
    偏航: -角度位移(dx, 设定.触屏灵敏度, 触屏基础灵敏度),
    俯仰: 角度位移(dy, 设定.触屏灵敏度, 触屏基础灵敏度) * 纵向
  };
}

export function 三档转角(位置像素, 基础 = 鼠标基础灵敏度) {
  return [0.2, 1, 3].map((倍率) => 角度位移(位置像素, 倍率, 基础));
}
