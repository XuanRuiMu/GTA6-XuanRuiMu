import { 视角俯仰下限, 视角俯仰上限, 视角指针灵敏度, 夹视角俯仰 } from '../../../shared/domain/视角参数.js';
import { 记录静默异常 } from '../../../shared/domain/静默异常.js';

export const 指针灵敏度 = 视角指针灵敏度;
export const 俯仰下限 = 视角俯仰下限;
export const 俯仰上限 = 视角俯仰上限;

export function 夹俯仰值(俯仰) {
  return 夹视角俯仰(俯仰);
}

export function 转视角角(偏航, 俯仰, dx, dy, 灵敏度 = 指针灵敏度) {
  const 横移 = Number.isFinite(dx) ? dx : 0;
  const 纵移 = Number.isFinite(dy) ? dy : 0;
  const 原偏航 = Number.isFinite(偏航) ? 偏航 : 0;
  const 原俯仰 = Number.isFinite(俯仰) ? 俯仰 : 0;
  const 倍 = Number(灵敏度);
  const 系数 = Number.isFinite(倍) ? 倍 : 指针灵敏度;
  return {
    偏航: 原偏航 - 横移 * 系数,
    俯仰: 夹视角俯仰(原俯仰 + 纵移 * 系数)
  };
}

const 空锁定回调 = (锁定) => { void 锁定; };
const 空事件回调 = (事件) => { void 事件; };

export function 面板打开需释放锁定(面板打开, 锁定元素) {
  return Boolean(面板打开) && Boolean(锁定元素);
}

function 解析灵敏度(灵敏度) {
  if (typeof 灵敏度 === 'function') {
    try {
      const 值 = Number(灵敏度());
      return Number.isFinite(值) ? 值 : 指针灵敏度;
    } catch {
      return 指针灵敏度;
    }
  }
  const 值 = Number(灵敏度);
  return Number.isFinite(值) ? 值 : 指针灵敏度;
}

export function 安装指针锁定({
  画布,
  文档 = globalThis.document,
  取角,
  设角,
  设锁定 = 空锁定回调,
  灵敏度 = 指针灵敏度,
  取增量 = null,
  设锁定请求 = 空事件回调,
  设降级 = 空锁定回调,
  自动请求 = true,
  阻止请求 = null
}) {
  let 已锁定 = false;
  let 已降级 = false;

  const 同步锁定状态 = (锁定) => {
    if (锁定 === 已锁定) return;
    已锁定 = 锁定;
    设锁定(锁定);
  };

  const 标记降级 = (原因) => {
    if (已降级) return;
    已降级 = true;
    同步锁定状态(false);
    设降级(原因);
  };

  const 请求锁定 = (事件) => {
    if (事件?.pointerType === 'touch') return false;
    if (事件 && typeof 事件.button === 'number' && 事件.button !== 0) return false;
    if (已锁定) return false;
    if (typeof 阻止请求 === 'function' && 阻止请求()) return false;
    const 请求 = 画布?.requestPointerLock;
    if (typeof 请求 !== 'function') {
      标记降级('不支持');
      return false;
    }
    设锁定请求(事件);
    try {
      const 结果 = 请求.call(画布);
      if (结果 && typeof 结果.catch === 'function') 结果.catch(() => 标记降级('拒绝'));
    } catch {
      标记降级('异常');
    }
    return true;
  };

  const 锁定变化 = () => {
    同步锁定状态(Boolean(文档) && 文档.pointerLockElement === 画布);
  };

  const 锁定失败 = () => {
    标记降级('失败');
  };

  const 移动 = (事件) => {
    if (!已锁定) return;
    const dx = Number(事件?.movementX) || 0;
    const dy = Number(事件?.movementY) || 0;
    if (dx === 0 && dy === 0) return;
    if (typeof 取增量 === 'function') {
      取增量(dx, dy);
      return;
    }
    const 当前 = 取角 ? 取角() : { 偏航: 0, 俯仰: 0 };
    const 下一个 = 转视角角(当前?.偏航, 当前?.俯仰, dx, dy, 解析灵敏度(灵敏度));
    设角?.(下一个.偏航, 下一个.俯仰);
  };

  const 按下 = (事件) => {
    if (!自动请求) return;
    请求锁定(事件);
  };

  文档?.addEventListener?.('pointerlockchange', 锁定变化);
  文档?.addEventListener?.('pointerlockerror', 锁定失败);
  文档?.addEventListener?.('mousemove', 移动);
  画布?.addEventListener?.('pointerdown', 按下);

  return {
    已锁定: () => 已锁定,
    已降级: () => 已降级,
    请求锁定,
    释放() {
      try {
        文档?.exitPointerLock?.();
      } catch (错误) { 记录静默异常('输入', '退出指针锁失败', 错误, { 频控: 60 }); }
    },
    销毁() {
      文档?.removeEventListener?.('pointerlockchange', 锁定变化);
      文档?.removeEventListener?.('pointerlockerror', 锁定失败);
      文档?.removeEventListener?.('mousemove', 移动);
      画布?.removeEventListener?.('pointerdown', 按下);
      同步锁定状态(false);
    }
  };
}
