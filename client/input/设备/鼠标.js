import { 安装指针锁定, 面板打开需释放锁定 } from '../../world/js/指针视角.js';
import { 读取鼠标参数, 读取触屏参数, 滚轮缩放步长, 捏合缩放系数 } from '../输入参数.js';
import { 鼠标视角增量, 触屏视角增量 } from '../灵敏度.js';
import { 取动作定义 } from '../动作.js';
import { 滚轮键码, 解析 as 解析键 } from '../绑定.js';
import * as 意图 from '../意图.js';
import { 取文本 } from '../../locales/index.js';
import { 记录静默异常 } from '../../../shared/domain/静默异常.js';

function 显示提示(文本) {
  if (typeof document === 'undefined' || !document.body) return;
  let 元素 = document.getElementById('输入锁定提示');
  if (!元素) {
    元素 = document.createElement('div');
    元素.id = '输入锁定提示';
    元素.className = '输入锁定提示';
    元素.setAttribute('role', 'status');
    document.body.appendChild(元素);
  }
  元素.textContent = 文本;
  元素.classList.add('is-visible');
  clearTimeout(显示提示.计时);
  显示提示.计时 = setTimeout(() => 元素?.classList.remove('is-visible'), 2500);
}

export function 分屏挡住视角(clientX, 宽, 摇杆左手) {
  const 宽值 = Number(宽);
  const 横 = Number(clientX);
  if (!Number.isFinite(宽值) || 宽值 <= 0 || !Number.isFinite(横)) return false;
  return 摇杆左手 === false ? 横 > 宽值 / 2 : 横 < 宽值 / 2;
}

export function 安装鼠标输入(选项 = {}) {
  const 画布 = 选项.画布;
  const 文档 = 选项.文档 ?? (typeof document === 'undefined' ? null : document);
  if (!画布 || !文档) return null;
  const 全局 = globalThis;
  if (全局.__leonida鼠标输入) return 全局.__leonida鼠标输入;

  const 指针表 = new Map();

  const 分屏挡住了 = (事件) => {
    if (事件.pointerType !== 'touch') return false;
    const 参数 = 读取触屏参数();
    if (参数.分屏控制 !== true) return false;
    const 宽 = typeof window === 'undefined' ? 0 : window.innerWidth || 0;
    return 分屏挡住视角(事件.clientX, 宽, 参数.摇杆左手);
  };
  let 拖拽中 = false;
  let 已降级 = false;
  let 面板占据 = 意图.有打开面板();

  const 锁定控制器 = 安装指针锁定({
    画布,
    文档,
    取增量: (dx, dy) => {
      const 增量 = 鼠标视角增量(dx, dy, 读取鼠标参数());
      意图.视角累加(意图.输入源.键盘, 增量.偏航, 增量.俯仰);
    },
    设锁定: (锁定) => {
      if (锁定 && 面板占据) {
        console.error('[指针锁定] 面板打开时不得持有指针锁定');
        锁定控制器.释放();
        return;
      }
      选项.设锁定?.(锁定);
      文档.body?.classList?.toggle('pointer-locked', 锁定);
      文档.body?.classList?.toggle('pointer-lock-fallback', 已降级 && !锁定);
      if (!锁定 && 已降级) 显示提示(取文本('输入.锁定提示'));
    },
    设锁定请求: (事件) => 意图.标记锁定请求(事件),
    设降级: () => {
      已降级 = true;
      文档.body?.classList?.add('pointer-lock-fallback');
      显示提示(取文本('输入.锁定提示'));
    },
    阻止请求: () => 面板占据
  });

  const 同步面板占据 = () => {
    const 打开 = 意图.有打开面板();
    if (打开 === 面板占据) return;
    面板占据 = 打开;
    if (面板打开需释放锁定(打开, 文档.pointerLockElement)) 锁定控制器.释放();
    window.dispatchEvent(new CustomEvent('leonida:panel-state', { detail: 打开 }));
  };

  const 面板观察器 = typeof MutationObserver === 'function' && 文档.body
    ? new MutationObserver(() => 同步面板占据())
    : null;
  面板观察器?.observe(文档.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'hidden'] });

  const 按键释放 = (事件) => {
    if (事件.code !== 'Escape' || !锁定控制器.已锁定()) return;
    锁定控制器.释放();
  };
  文档.addEventListener?.('keydown', 按键释放, true);

 画布.style.touchAction = 'none';

  画布.addEventListener('pointerdown', (事件) => {
    if (锁定控制器.已锁定()) return;
    if (事件.button !== 0 || 指针表.size >= 2) return;
    if (分屏挡住了(事件)) return;
    if (指针表.size && (事件.pointerType !== 'touch' || 指针表.values().next().value.type !== 'touch')) return;
    事件.preventDefault();
    指针表.set(事件.pointerId, { x: 事件.clientX, y: 事件.clientY, type: 事件.pointerType });
    try { 画布.setPointerCapture(事件.pointerId); } catch (错误) { 记录静默异常('输入', '指针捕获失败', 错误, { 频控: 300 }); }
    拖拽中 = true;
    意图.设活跃源(意图.输入源.键盘);
  });

  画布.addEventListener('pointermove', (事件) => {
    const 指针 = 指针表.get(事件.pointerId);
    if (!指针) return;
    事件.preventDefault();
    const dx = 事件.clientX - 指针.x;
    const dy = 事件.clientY - 指针.y;
    const 双指 = 指针表.size === 2 ? [...指针表.values()] : null;
    const 原距 = 双指 ? Math.hypot(双指[0].x - 双指[1].x, 双指[0].y - 双指[1].y) : 0;
    指针.x = 事件.clientX;
    指针.y = 事件.clientY;
    if (双指) {
      const 距 = Math.hypot(双指[0].x - 双指[1].x, 双指[0].y - 双指[1].y);
      if (原距 > 1 && 距 > 1) 意图.视角累加(意图.输入源.键盘, 0, 0, (原距 - 距) * 捏合缩放系数);
      return;
    }
    const 增量 = 事件.pointerType === 'touch'
      ? 触屏视角增量(dx, dy, 读取触屏参数())
      : 鼠标视角增量(dx, dy, 读取鼠标参数());
    意图.视角累加(意图.输入源.键盘, 增量.偏航, 增量.俯仰);
    if (增量.偏航 !== 0 || 增量.俯仰 !== 0) window.dispatchEvent(new CustomEvent('leonida:视角拖拽'));
  });

  const 释放 = (id) => {
    if (!指针表.delete(id)) return;
    拖拽中 = 指针表.size > 0;
    if (画布.hasPointerCapture(id)) 画布.releasePointerCapture(id);
  };
  for (const 类型 of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    画布.addEventListener(类型, (事件) => 释放(事件.pointerId));
  }

  const 清空指针 = () => {
    指针表.clear();
    拖拽中 = false;
  };
  const 失焦 = () => {
    清空指针();
    意图.清源(意图.输入源.键盘);
  };
  const 可见性 = () => {
    if (文档.hidden) 失焦();
  };

  画布.addEventListener('wheel', (事件) => {
    if (意图.有打开面板()) return;
    const 码 = 滚轮键码(事件);
    const 动作 = 码 ? 解析键(码, 意图.取上下文()) : null;
    const 方向 = Number(取动作定义(动作)?.缩放方向);
    if (!Number.isFinite(方向)) return;
    事件.preventDefault();
    意图.视角累加(意图.输入源.键盘, 0, 0, 方向 * 滚轮缩放步长);
  }, { passive: false });

  window.addEventListener('blur', 失焦);
  文档.addEventListener('visibilitychange', 可见性);

  const 句柄 = {
    已锁定: () => 锁定控制器.已锁定(),
    已降级: () => 已降级,
    已拖拽: () => 拖拽中,
    清空指针,
    销毁() {
      锁定控制器.销毁();
      面板观察器?.disconnect();
      文档.removeEventListener?.('keydown', 按键释放, true);
      清空指针();
      window.removeEventListener('blur', 失焦);
      文档.removeEventListener('visibilitychange', 可见性);
      全局.__leonida鼠标输入 = null;
    }
  };
  全局.__leonida鼠标输入 = 句柄;
  return 句柄;
}
