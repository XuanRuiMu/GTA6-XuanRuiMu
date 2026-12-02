const 回调表 = [];
let 派发中 = false;

export function 注册每帧回调(回调) {
  if (typeof 回调 !== 'function') return () => {};
  回调表.push(回调);
  let 已移除 = false;
  return () => {
    if (已移除) return;
    已移除 = true;
    const 位置 = 回调表.indexOf(回调);
    if (位置 >= 0) 回调表.splice(位置, 1);
  };
}

export function 派发每帧(dt, 现在) {
  if (派发中) return;
  派发中 = true;
  try {
    for (const 回调 of 回调表.slice()) {
      try {
        回调(dt, 现在);
      } catch (错误) {
        console.warn('帧回调异常', 错误);
      }
    }
  } finally {
    派发中 = false;
  }
}

export function 回调数量() {
  return 回调表.length;
}

export function 清空每帧回调() {
  回调表.length = 0;
}
