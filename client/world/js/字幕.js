import { 取文本, 订阅语言变更 } from '../../locales/index.js';
import { 读取字幕设置, 字幕可见, 字幕字号表, 字幕背景表 } from '../../ui/设置数据.js';
import { 规划字幕, 字幕分行, 字幕规则, 字幕优先级权重 } from '../../../shared/domain/演出脚本.js';
import { 字幕字号像素表, 字幕背景列表, 可访问性存储键 } from '../../../shared/domain/可访问性偏好.js';

export const 字幕层编号 = '演出字幕层';
export const 字幕样式表编号 = '演出字幕样式表';
export const 字幕样式路径 = '../../styles/字幕.css';
export const 字幕来源 = { 任务: '任务', 世界: '世界' };
export const 字幕字号属性 = '--subtitle-font-size';
export const 字幕背景属性 = 'data-subtitle-background';

const 活动字幕实例 = new Set();
let 全局字幕监听 = null;

function 确保全局字幕监听() {
  if (全局字幕监听 || typeof window === 'undefined' || !window.addEventListener) return;
  全局字幕监听 = (事件) => {
    const 详情 = 事件?.detail;
    if (!详情) return;
    for (const 实例 of 活动字幕实例) 实例.接收临时字幕(详情);
  };
  window.addEventListener('leonida:subtitle', 全局字幕监听);
}

export function 解析字幕外观(根, 设置) {
  const 根字号 = Number.parseFloat(String(根?.style?.getPropertyValue?.(字幕字号属性) ?? ''));
  const 字号 = Number.isFinite(根字号) && 根字号 > 0
    ? `${根字号}px`
    : 字幕字号表[设置?.大小] ?? 字幕字号表.小;
  const 根背景 = 根?.getAttribute?.(字幕背景属性);
  const 背景 = 字幕背景列表.includes(根背景)
    ? 根背景
    : (设置?.背景 && 字幕背景列表.includes(设置.背景) ? 设置.背景 : '无');
  return { 字号, 字号像素: 字幕字号像素表[设置?.大小] ?? 字幕字号像素表.中, 背景, 背景色: 字幕背景表[背景] ?? 字幕背景表.无 };
}

export class 字幕系统 {
  constructor(选项 = {}) {
    this.文档 = 选项.文档 ?? (typeof document !== 'undefined' ? document : null);
    this.窗口 = 选项.窗口 ?? (typeof window !== 'undefined' ? window : null);
    this.设置 = 读取字幕设置();
    this.队列 = [];
    this.时钟 = 0;
    this.显示中 = null;
    this.容器 = null;
    this.说话人节点 = null;
    this.文本节点 = null;
    this.已启动 = false;
    this.退订语言 = null;
    this.设置监听 = null;
    this.语音时长 = typeof 选项.语音时长 === 'function' ? 选项.语音时长 : null;
    this.播报 = typeof 选项.播报 === 'function' ? 选项.播报 : null;
    this.播报记录 = null;
  }

  确保样式() {
    const 文档 = this.文档;
    if (!文档?.head || 文档.getElementById(字幕样式表编号)) return;
    const 链接 = 文档.createElement('link');
    链接.id = 字幕样式表编号;
    链接.rel = 'stylesheet';
    链接.href = new URL(字幕样式路径, import.meta.url).href;
    文档.head.appendChild(链接);
  }

  确保容器() {
    const 文档 = this.文档;
    if (!文档?.body) return null;
    if (this.容器?.isConnected) return this.容器;
    this.确保样式();
    const 层 = 文档.getElementById(字幕层编号) ?? 文档.createElement('div');
    层.id = 字幕层编号;
    层.className = '演出字幕层 隐藏';
    层.setAttribute('role', 'status');
    层.setAttribute('aria-live', 'polite');
    const 行 = 文档.createElement('div');
    行.className = '演出字幕行';
    const 说话人 = 文档.createElement('span');
    说话人.className = '演出字幕说话人';
    const 文本 = 文档.createElement('span');
    文本.className = '演出字幕文本';
    行.append(说话人, 文本);
    if (!层.isConnected) {
      层.appendChild(行);
      文档.body.appendChild(层);
    }
    this.容器 = 层;
    this.说话人节点 = 说话人;
    this.文本节点 = 文本;
    this.应用样式();
    return this.容器;
  }

  启动() {
    if (this.已启动) return;
    this.已启动 = true;
    活动字幕实例.add(this);
    确保全局字幕监听();
    this.退订语言 = 订阅语言变更(() => this.语言变更());
    if (this.窗口?.addEventListener) {
      this.设置监听 = () => {
        this.设置 = 读取字幕设置();
        this.应用样式();
        if (!字幕可见(this.设置, 字幕来源.任务)) this.隐藏();
        else if (this.显示中) this.显示项(this.显示中);
      };
      this.窗口.addEventListener('leonida:subtitle-settings', this.设置监听);
      this.可访问性监听 = () => this.应用样式();
      this.窗口.addEventListener('leonida:accessibility-change', this.可访问性监听);
      this.存储监听 = (事件) => {
        if (事件?.key === 可访问性存储键) this.应用样式();
      };
      this.窗口.addEventListener('storage', this.存储监听);
    }
  }

  入队(条目) {
    if (!条目 || typeof 条目 !== 'object') return null;
    const 原键 = typeof 条目.键 === 'string' ? 条目.键 : '';
    const 原文 = typeof 条目.文本 === 'string' ? 条目.文本 : '';
    if (!原键 && !原文) return null;
    this.启动();
    const 来源 = 条目.来源 ?? 字幕来源.任务;
    if (!字幕可见(this.设置, 来源)) return null;
    const 文本 = 原文.length > 0 ? 原文 : 取文本(原键);
    if (!文本) return null;
    const 键 = 原键 || `临时:${文本.slice(0, 24)}`;
    const 音频秒 = Number.isFinite(条目.音频秒)
      ? Number(条目.音频秒)
      : (原键 && this.语音时长 ? this.语音时长(原键) : undefined);
    const 规划 = 规划字幕(this.队列, {
      键,
      说话人: 条目.说话人 ?? '',
      优先级: 条目.优先级 && 字幕优先级权重[条目.优先级] !== undefined ? 条目.优先级 : '普通',
      文本,
      音频秒
    }, this.时钟);
    this.队列 = [...规划.队列];
    return 规划.队列[规划.队列.length - 1] ?? null;
  }

  接收临时字幕(详情) {
    if (!详情 || typeof 详情 !== 'object') return null;
    const 正文 = typeof 详情.正文 === 'string' ? 详情.正文 : '';
    if (!正文) return null;
    const 持续毫秒 = Number(详情.持续毫秒);
    return this.入队({
      键: '',
      文本: 正文,
      说话人: typeof 详情.说话人 === 'string' ? 详情.说话人 : '',
      优先级: '普通',
      来源: 详情.来源 === 字幕来源.世界 ? 字幕来源.世界 : 字幕来源.任务,
      音频秒: Number.isFinite(持续毫秒) && 持续毫秒 > 0 ? 持续毫秒 / 1000 : undefined
    });
  }

  入队批(条目表) {
    const 结果 = [];
    for (const 条目 of Array.isArray(条目表) ? 条目表 : []) {
      const 项 = this.入队(条目);
      if (项) 结果.push(项);
    }
    return 结果;
  }

  每帧(dt) {
    const 步长 = Math.max(0, Number(dt) || 0);
    this.时钟 += 步长;
    this.队列 = this.队列.filter((项) => 项.结束秒 > this.时钟 - 0.5);
    const 当前 = this.队列.find((项) => 项.开始秒 <= this.时钟 && 项.结束秒 > this.时钟) ?? null;
    if (!当前) {
      if (this.显示中) this.隐藏();
      return;
    }
    if (this.显示中?.键 !== 当前.键 || this.显示中?.开始秒 !== 当前.开始秒) this.显示项(当前);
  }

  显示项(项) {
    const 容器 = this.确保容器();
    if (!容器 || !this.文本节点) return;
    this.显示中 = 项;
    this.文本节点.textContent = 字幕分行(项.文本).join('\n');
    this.文本节点.style.whiteSpace = 'pre-line';
    if (this.说话人节点) {
      const 名 = this.设置.说话人名 && 项.说话人 ? 取文本(项.说话人) : '';
      this.说话人节点.textContent = 名;
      this.说话人节点.style.display = 名 ? '' : 'none';
    }
    容器.classList.remove('隐藏');
    const 播报键 = `${项.键}:${项.开始秒}`;
    if (this.播报 && 项.优先级 === '高' && this.播报记录 !== 播报键) {
      this.播报记录 = 播报键;
      this.播报(项.键);
    }
  }

  隐藏() {
    this.显示中 = null;
    this.容器?.classList.add('隐藏');
  }

  应用样式() {
    const 容器 = this.容器;
    if (!容器) return;
    const 外观 = 解析字幕外观(this.文档?.documentElement ?? null, this.设置);
    容器.style.setProperty('--演出字幕字号', 外观.字号);
    容器.dataset.背景 = 外观.背景;
    容器.dataset.大小 = this.设置.大小;
    const 行 = 容器.firstElementChild;
    if (行) 行.style.background = 外观.背景色;
    容器.setAttribute('data-出现毫秒', String(字幕规则.淡入毫秒));
    容器.setAttribute('data-退场毫秒', String(字幕规则.淡出毫秒));
  }

  语言变更() {
    this.应用样式();
    if (this.显示中 && !this.显示中.键.startsWith('临时:')) {
      const 文本 = 取文本(this.显示中.键);
      if (文本) {
        this.显示中 = Object.freeze({ ...this.显示中, 文本 });
        this.显示项(this.显示中);
      }
    }
  }

  当前文本() {
    return this.显示中?.文本 ?? '';
  }

  清空() {
    this.队列 = [];
    this.隐藏();
  }

  销毁() {
    活动字幕实例.delete(this);
    this.退订语言?.();
    this.退订语言 = null;
    if (this.设置监听) this.窗口?.removeEventListener?.('leonida:subtitle-settings', this.设置监听);
    if (this.可访问性监听) this.窗口?.removeEventListener?.('leonida:accessibility-change', this.可访问性监听);
    if (this.存储监听) this.窗口?.removeEventListener?.('storage', this.存储监听);
    this.设置监听 = null;
    this.可访问性监听 = null;
    this.存储监听 = null;
    this.容器?.remove?.();
    this.容器 = null;
    this.队列 = [];
    this.显示中 = null;
  }
}
