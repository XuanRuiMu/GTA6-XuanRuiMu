export const 指针灵敏度 = 0.0022;
export const 俯仰下限 = -0.32;
export const 俯仰上限 = 0.68;

export function 转视角角(偏航, 俯仰, dx, dy, 灵敏度 = 指针灵敏度) {
  const 横移 = Number.isFinite(dx) ? dx : 0;
  const 纵移 = Number.isFinite(dy) ? dy : 0;
  const 原偏航 = Number.isFinite(偏航) ? 偏航 : 0;
  const 原俯仰 = Number.isFinite(俯仰) ? 俯仰 : 0;
  return {
    偏航: 原偏航 - 横移 * 灵敏度,
    俯仰: Math.max(俯仰下限, Math.min(俯仰上限, 原俯仰 + 纵移 * 灵敏度))
  };
}

const 空锁定回调 = (锁定) => { void 锁定; };

export function 安装指针锁定({ 画布, 文档 = globalThis.document, 取角, 设角, 设锁定 = 空锁定回调, 灵敏度 = 指针灵敏度 }) {
  let 已锁定 = false;

  const 同步锁定状态 = (锁定) => {
    if (锁定 === 已锁定) return;
    已锁定 = 锁定;
    设锁定(锁定);
  };

  const 请求锁定 = (事件) => {
    if (事件?.pointerType === 'touch') return;
    if (事件 && typeof 事件.button === 'number' && 事件.button !== 0) return;
    if (已锁定) return;
    const 请求 = 画布?.requestPointerLock;
    if (typeof 请求 !== 'function') return;
    try {
      const 结果 = 请求.call(画布);
      if (结果 && typeof 结果.catch === 'function') 结果.catch(() => 同步锁定状态(false));
    } catch {
      同步锁定状态(false);
    }
  };

  const 锁定变化 = () => {
    同步锁定状态(Boolean(文档) && 文档.pointerLockElement === 画布);
  };

  const 锁定失败 = () => 同步锁定状态(false);

  const 鼠标移动 = (事件) => {
    if (!已锁定) return;
    const 当前 = 取角() || {};
    const 下一个 = 转视角角(当前.偏航, 当前.俯仰, 事件?.movementX, 事件?.movementY, 灵敏度);
    设角(下一个.偏航, 下一个.俯仰);
  };

  画布?.addEventListener('pointerdown', 请求锁定);
  文档?.addEventListener('pointerlockchange', 锁定变化);
  文档?.addEventListener('pointerlockerror', 锁定失败);
  文档?.addEventListener('mousemove', 鼠标移动);

  return {
    已锁定: () => 已锁定,
    请求锁定,
    销毁() {
      画布?.removeEventListener?.('pointerdown', 请求锁定);
      文档?.removeEventListener?.('pointerlockchange', 锁定变化);
      文档?.removeEventListener?.('pointerlockerror', 锁定失败);
      文档?.removeEventListener?.('mousemove', 鼠标移动);
    }
  };
}
