import { 记录静默异常 } from '../../../shared/domain/静默异常.js';
const 回调表 = [];
let 派发中 = false;
let 存活数 = 0;
let 待清理数 = 0;

export function 注册每帧回调(回调) {
  if (typeof 回调 !== 'function') return () => {};
  const 条目 = { 回调, 已移除: false };
  回调表.push(条目);
  存活数 += 1;
  let 已注销 = false;
  return () => {
    if (已注销) return;
    已注销 = true;
    条目.已移除 = true;
    存活数 -= 1;
    if (派发中) {
      待清理数 += 1;
      return;
    }
    const 位置 = 回调表.indexOf(条目);
    if (位置 >= 0) 回调表.splice(位置, 1);
  };
}

function 压缩回调表() {
  if (待清理数 <= 0) return;
  待清理数 = 0;
  let 写 = 0;
  for (let 读 = 0; 读 < 回调表.length; 读 += 1) {
    const 条目 = 回调表[读];
    if (条目.已移除) continue;
    回调表[写] = 条目;
    写 += 1;
  }
  回调表.length = 写;
}

export function 派发每帧(dt, 现在, 帧状态) {
  if (派发中) return;
  派发中 = true;
  const 本帧条目数 = 回调表.length;
  try {
    for (let 序 = 0; 序 < 本帧条目数; 序 += 1) {
      const 条目 = 回调表[序];
      if (!条目 || 条目.已移除) continue;
      try {
        条目.回调(dt, 现在, 帧状态);
      } catch (错误) {
        记录静默异常('帧回调', '回调异常', 错误, { 频控: 600, 字段: { 序号: 序 } });
      }
    }
  } finally {
    派发中 = false;
    压缩回调表();
  }
}

export function 回调数量() {
  return 存活数;
}

export function 清空每帧回调() {
  回调表.length = 0;
  存活数 = 0;
  待清理数 = 0;
}
