import { 取动作定义, 快捷栏序号, 快捷栏动作 } from '../动作.js';
import { 命中动作 } from '../意图.js';
import * as 意图 from '../意图.js';
import { 读取触屏参数 } from '../输入参数.js';
import { 记录静默异常 } from '../../../shared/domain/静默异常.js';

const 双击窗口毫秒 = 250;

export function 是输入目标(目标) {
  if (!目标 || typeof 目标 !== 'object') return false;
  const 标签 = typeof 目标.tagName === 'string' ? 目标.tagName.toUpperCase() : '';
  if (标签 === 'INPUT' || 标签 === 'TEXTAREA' || 标签 === 'SELECT') return true;
  return 目标.isContentEditable === true;
}

export function 安装键盘输入(选项 = {}) {
  const 窗口 = 选项.窗口 ?? (typeof window === 'undefined' ? null : window);
  const 文档 = 选项.文档 ?? (typeof document === 'undefined' ? null : globalThis.document);
  const 全局 = globalThis;
  if (!窗口 || 全局.__leonida键盘输入) return 全局.__leonida键盘输入 ?? null;

  const 按下记录 = new Map();
  let 上次前进时刻 = Number.NEGATIVE_INFINITY;
  let 潜行锁 = false;
  let 冲刺锁 = false;

  const 清空 = () => {
    按下记录.clear();
    潜行锁 = false;
    冲刺锁 = false;
    意图.清源(意图.输入源.键盘);
    意图.清源(意图.输入源.双击);
  };

  const 取双击冲刺 = () => 读取触屏参数().双击冲刺 === true;
  const 取潜行切换 = () => 读取触屏参数().潜行切换 === true;

  const 按下 = (事件) => {
    if (意图.是输入法事件(事件)) return;
    const 动作 = 命中动作(事件);
    if (!动作) return;
    if (是输入目标(事件.target)) return;
    if (动作 === '潜行' && 取潜行切换()) {
      if (事件.repeat) return;
      潜行锁 = !潜行锁;
      意图.设(意图.输入源.键盘, '潜行', 潜行锁 ? 1 : 0);
      按下记录.set(事件.code, '潜行');
      推导冲刺();
      return;
    }
    if (动作 === '冲刺' && 事件.repeat) return;
    按下记录.set(事件.code, 动作);
    const 定义 = 取动作定义(动作);
    if (定义 && 定义.类别 === '按住') {
      意图.设(意图.输入源.键盘, 动作, 1);
    }
    if (动作 === '前进' && !事件.repeat) {
      const 时刻 = Number.isFinite(Number(事件.timeStamp)) ? Number(事件.timeStamp) : Date.now();
      if (取双击冲刺() && 时刻 - 上次前进时刻 <= 双击窗口毫秒) 冲刺锁 = true;
      上次前进时刻 = 时刻;
      推导冲刺();
    }
    if (!事件.repeat) {
      意图.推入边沿(动作);
      if (快捷栏动作.includes(动作)) 意图.设栏位(快捷栏序号(动作));
      try {
        窗口.dispatchEvent(new CustomEvent('leonida:输入动作', { detail: { 动作, 栏位: 意图.取栏位() } }));
      } catch (错误) { 记录静默异常('输入', '输入动作派发失败', 错误, { 频控: 300 }); }
    }
  };

  const 推导冲刺 = () => {
    if (冲刺锁) 意图.设(意图.输入源.双击, '冲刺', 1);
    else 意图.清源(意图.输入源.双击);
  };

  const 松开 = (事件) => {
    const 码 = typeof 事件?.code === 'string' ? 事件.code : '';
    if (!码) return;
    const 动作 = 按下记录.get(码);
    按下记录.delete(码);
    if (!动作) return;
    if (动作 === '潜行' && 取潜行切换()) return;
    意图.清动作(意图.输入源.键盘, 动作);
    if (动作 === '前进' || 动作 === '冲刺') {
      冲刺锁 = false;
      意图.清源(意图.输入源.双击);
      if (意图.按下('前进')) {
        意图.设(意图.输入源.键盘, '前进', 1);
      }
    }
  };

  const 失焦 = () => 清空();
  const 可见性 = () => {
    if (文档 && 文档.hidden) 清空();
  };

  窗口.addEventListener('keydown', 按下);
  窗口.addEventListener('keyup', 松开);
  if (文档) {
    文档.addEventListener('compositionend', 清空);
  }
  if (选项.安全清理 === undefined || 选项.安全清理 === true) {
    窗口.addEventListener('blur', 失焦);
    窗口.addEventListener('pagehide', 失焦);
    if (文档) 文档.addEventListener('visibilitychange', 可见性);
  }

  const 句柄 = {
    松开所有: 清空,
    销毁() {
      窗口.removeEventListener('keydown', 按下);
      窗口.removeEventListener('keyup', 松开);
      窗口.removeEventListener('blur', 失焦);
      窗口.removeEventListener('pagehide', 失焦);
      if (文档) {
        文档.removeEventListener('visibilitychange', 可见性);
        文档.removeEventListener('compositionend', 清空);
      }
      清空();
    }
  };
  全局.__leonida键盘输入 = 句柄;
  return 句柄;
}
