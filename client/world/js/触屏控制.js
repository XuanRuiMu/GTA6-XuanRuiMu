import { 订阅语言变更, 取文本 } from '../../locales/index.js';
import { 读取失焦释放 } from './输入设置.js';
import { 现在锁竖屏 } from '../../ui/竖屏闸门.js';
import { 开火事件名, 武器可连发 } from '../../ui/战斗输入.js';
import { 读取触屏参数 } from '../../input/输入参数.js';
import { 摇杆向量, 摇杆意图, 夹死区, 是满推 } from '../../input/摇杆.js';
import * as 意图 from '../../input/意图.js';
import { 取动作元数据, 触屏默认绑定, 触屏动作列表, 触屏显示名, 触屏方案存储键 } from '../../../shared/domain/输入方案.js';
import {
  读取可访问性偏好,
  可访问性存储键,
  触屏布局几何,
  触屏按钮像素,
  触屏透明度范围,
  归一化可访问性偏好,
  默认可访问性偏好
} from '../../../shared/domain/可访问性偏好.js';

const 满推冲刺毫秒 = 200;
const 面板编号 = ['settings-panel', 'tutorial-panel', 'phone-system', 'fullmap-modal', 'social-panel', 'pause-panel', 'weapon-wheel', 'entry-screen', 'auth-screen', 'death-screen'];

function 取当前武器() {
  return globalThis.__leonidaWorld?.快照?.self?.weapon ?? null;
}

function 有打开面板() {
  return 面板编号.some(id => {
    const 元素 = document.getElementById(id);
    return Boolean(元素) && !元素.hidden && !元素.classList.contains('hidden');
  });
}

const 近战触控按钮表 = Object.freeze([
  Object.freeze({ 动作: '攻击' }),
  Object.freeze({ 动作: '格挡' }),
  Object.freeze({ 动作: '闪避' }),
  Object.freeze({ 动作: '擒拿' })
]);
const 近战动作 = Object.freeze(近战触控按钮表.map((项) => 项.动作));
const 触屏入口动作 = Object.freeze([...近战动作, '后备箱', '成就面板']);
const 近战意图事件名 = 'leonida:melee-intent';
const 近战按钮类名 = 'touch-melee';
const 面板按钮类名 = 'touch-entry';
const 储物事件名 = 'leonida:vehicle-storage';
const 输入动作事件名 = 'leonida:输入动作';
const 按钮尺寸属性 = '--touch-button-size';
const 按钮透明度属性 = '--touch-button-opacity';

export function 触屏按钮边长(偏好) {
  return 触屏按钮像素(归一化可访问性偏好(偏好));
}

export function 触屏透明度(偏好) {
  const 值 = Number(偏好?.触屏按钮透明度);
  if (!Number.isFinite(值)) return 默认可访问性偏好.触屏按钮透明度;
  return Math.max(触屏透明度范围.最小, Math.min(触屏透明度范围.最大, 值));
}

export function 计算触屏布局(视口宽, 视口高, 偏好) {
  const 按钮大小 = 触屏按钮边长(偏好);
  const 持握 = 偏好?.持握 === '左手' ? '左手' : '右手';
  const 几何 = 触屏布局几何(视口宽, 视口高, 按钮大小, 持握);
  return {
    移动区: 几何.移动区,
    动作区: 几何.动作区,
    按钮大小,
    透明度: 触屏透明度(偏好),
    持握,
    镜像: 几何.移动区.x > 几何.动作区.x
  };
}

function 取键列表(值) {
  if (Array.isArray(值)) return 值.filter((项) => typeof 项 === 'string' && 项.length > 0);
  if (typeof 值 === 'string' && 值.length > 0) return [值];
  return [];
}

export function 归一化触屏方案(原始) {
  const 来源 = 原始 && typeof 原始 === 'object' && !Array.isArray(原始) ? 原始 : {};
  const 表 = 来源.方案 && typeof 来源.方案 === 'object' && !Array.isArray(来源.方案) ? 来源.方案 : 来源;
  const 结果 = {};
  for (const 动作 of 触屏动作列表) {
    const 候选 = 取键列表(表[动作]);
    结果[动作] = 候选.length > 0 ? 候选 : [...(触屏默认绑定[动作] ?? [])];
  }
  return 结果;
}

export function 读取触屏方案(存储) {
  try {
    const 文本 = 存储 && typeof 存储.读取 === 'function'
      ? 存储.读取(触屏方案存储键)
      : globalThis.localStorage?.getItem(触屏方案存储键) ?? null;
    return 归一化触屏方案(文本 ? JSON.parse(文本) : null);
  } catch {
    return 归一化触屏方案(null);
  }
}

export function 取触屏绑定(动作, 方案) {
  const 表 = 方案 ?? 读取触屏方案();
  return Array.isArray(表?.[动作]) ? 表[动作] : [];
}

export function 构建触屏入口表(方案) {
  const 表 = 方案 ?? 读取触屏方案();
  return Object.freeze(触屏入口动作.map((动作) => Object.freeze({
    动作,
    标签键: 取动作元数据(动作)?.名称键 ?? '',
    绑定: Object.freeze(取触屏绑定(动作, 表)),
    图标: 触屏显示名[动作] ?? '',
    近战: 近战动作.includes(动作)
  })));
}

export function 触屏入口标签(项) {
  return 项.标签键 ? 取文本(项.标签键) : '';
}

const 按键动作 = Object.freeze({
  up: '跳跃',
  down: '下降',
  crouch: '潜行',
  attack: '攻击'
});

const 载具模式 = Object.freeze(['car', 'cyclist', 'helicopter', 'boat']);

const 可访问性变更事件名 = 'leonida:accessibility-change';

class 触屏控制 {
  constructor(controllerManager) {
    this.controller = controllerManager;
    this.root = document.getElementById('touch-controls');
    this.stick = document.getElementById('touch-stick');
    this.knob = document.getElementById('touch-stick-knob');
    if (this.root) this.挂载触屏入口();
    this.buttons = this.root ? [...this.root.querySelectorAll('[data-touch-action]')] : [];
    this.buttonPointers = new Map();
    this.当前模式 = null;
    this.stickPointer = null;
    this.满推起始 = 0;
    this.冲刺中 = false;
    this.enabled = true;
    this.available = false;
    this.touchSeen = false;
    this.冻结 = 有打开面板();
    this.onAvailabilityChange = null;
    this.战斗输入 = null;
    this.media = window.matchMedia('(pointer: coarse)');
    this.竖屏媒体 = window.matchMedia('(orientation: portrait)');
    this.hintStack = document.getElementById('touch-hint-stack');

    订阅语言变更(() => this.应用按键文案());

    if (!this.root || !this.stick || !this.knob) return;

    this.应用布局参数();
    this.竖屏媒体.addEventListener('change', () => this.刷新提示());
    window.addEventListener('orientationchange', () => this.刷新提示());
    window.addEventListener('leonida:输入参数变更', () => this.应用布局参数());
    window.addEventListener(可访问性变更事件名, () => this.应用布局参数());
    window.addEventListener('storage', (事件) => {
      if (事件.key === 可访问性存储键) this.应用布局参数();
    });
    window.addEventListener('resize', () => this.应用可访问性(读取可访问性偏好()));

    this.stick.addEventListener('pointerdown', (event) => {
      if (!this.canInteract() || event.button !== 0 || this.stickPointer !== null || this.buttonPointers.has(event.pointerId)) return;
      event.preventDefault();
      event.stopPropagation();
      const rect = this.stick.getBoundingClientRect();
      this.stickCenter = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      this.stickRadius = Math.max(24, Math.min(rect.width, rect.height) / 2);
      this.stickPointer = event.pointerId;
      try { this.stick.setPointerCapture(event.pointerId); } catch {}
      this.stick.classList.add('is-pressed');
      this.moveStick(event);
    });
    this.stick.addEventListener('pointermove', (event) => {
      if (event.pointerId !== this.stickPointer) return;
      event.preventDefault();
      event.stopPropagation();
      this.moveStick(event);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      this.stick.addEventListener(type, (event) => this.releaseStick(event.pointerId));
    }

    for (const button of this.buttons) {
      const action = button.getAttribute('data-touch-action');
      button.addEventListener('pointerdown', (event) => {
        if (!this.canInteract() || button.hidden || event.button !== 0 || this.buttonPointers.has(event.pointerId) || event.pointerId === this.stickPointer) return;
        event.preventDefault();
        event.stopPropagation();
        this.buttonPointers.set(event.pointerId, { button, action });
        try { button.setPointerCapture(event.pointerId); } catch {}
        this.updateButton(button, action);
      });
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        button.addEventListener(type, (event) => this.releaseButton(event.pointerId));
      }
    }

    for (const 槽 of this.root.querySelectorAll('[data-hotbar-slot]')) {
      槽.addEventListener('pointerdown', (event) => {
        if (!this.canInteract() || event.button !== 0) return;
        event.preventDefault();
        event.stopPropagation();
        const 序号 = Number(槽.getAttribute('data-hotbar-slot'));
        if (!Number.isFinite(序号)) return;
        意图.设栏位(序号);
        this.刷新快捷栏();
        window.dispatchEvent(new CustomEvent('leonida:输入动作', { detail: { 动作: `快捷栏${意图.取栏位()}`, 栏位: 意图.取栏位() } }));
      });
    }

    document.getElementById('touch-map')?.addEventListener('click', () => window.dispatchEvent(new Event('leonida:map-request')));
    document.getElementById('touch-pause')?.addEventListener('click', () => window.dispatchEvent(new CustomEvent('leonida:pause-request', { detail: true })));
    document.getElementById('touch-crouch')?.addEventListener('click', () => this.切换潜行());

    this.media.addEventListener('change', () => this.updateAvailability());
    document.addEventListener('pointerdown', (event) => {
      if (event.pointerType !== 'touch' || this.touchSeen) return;
      this.touchSeen = true;
      this.updateAvailability();
    }, { capture: true, passive: true });
    window.addEventListener('blur', () => { if (读取失焦释放()) this.reset(); });
    window.addEventListener('pagehide', () => this.reset());
    window.addEventListener('resize', () => { this.reset(); this.刷新提示(); });
    window.addEventListener('leonida:input-freeze', (event) => {
      this.冻结 = Boolean(event.detail);
      if (this.冻结) this.reset();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.reset();
    });

    this.setMode(controllerManager.activeMode || 'car');
    this.updateAvailability();
    this.刷新快捷栏();
  }

  应用布局参数() {
    const 参数 = 读取触屏参数();
    this.死区 = 夹死区(参数.摇杆死区);
    if (this.root) this.root.style.setProperty('--摇杆直径', `${参数.摇杆直径}px`);
    if (this.stick) {
      this.stick.style.width = `${参数.摇杆直径}px`;
      this.stick.style.height = `${参数.摇杆直径}px`;
    }
    this.应用可访问性(读取可访问性偏好());
  }

  应用可访问性(偏好) {
    if (!this.root) return null;
    const 布局 = 计算触屏布局(this.视口宽(), this.视口高(), 偏好);
    this.root.style.setProperty(按钮尺寸属性, `${布局.按钮大小}px`);
    this.root.style.setProperty(按钮透明度属性, String(布局.透明度));
    this.root.style.setProperty('--触屏移动区x', `${布局.移动区.x}px`);
    this.root.style.setProperty('--触屏动作区x', `${布局.动作区.x}px`);
    this.root.classList.toggle('摇杆右手', 布局.镜像);
    this.root.setAttribute('data-handedness', 布局.持握);
    for (const 按钮 of this.root.querySelectorAll('.touch-action')) {
      按钮.style.width = `var(${按钮尺寸属性}, ${布局.按钮大小}px)`;
      按钮.style.height = `var(${按钮尺寸属性}, ${布局.按钮大小}px)`;
      按钮.style.opacity = `var(${按钮透明度属性}, ${布局.透明度})`;
    }
    return 布局;
  }

  视口宽() {
    return Number(globalThis.window?.innerWidth) || Number(this.root?.ownerDocument?.defaultView?.innerWidth) || 0;
  }

  视口高() {
    return Number(globalThis.window?.innerHeight) || Number(this.root?.ownerDocument?.defaultView?.innerHeight) || 0;
  }

  切换潜行() {
    const 当前 = 意图.取('潜行') > 0;
    意图.设(意图.输入源.触屏, '潜行', 当前 ? 0 : 1);
  }

  刷新快捷栏() {
    const 选中 = 意图.取栏位();
    for (const 槽 of this.root?.querySelectorAll('[data-hotbar-slot]') ?? []) {
      const 序号 = Number(槽.getAttribute('data-hotbar-slot'));
      槽.classList.toggle('is-active', 序号 === 选中);
      槽.setAttribute('aria-pressed', String(序号 === 选中));
    }
  }

  canInteract() {
    return this.enabled && this.available && !this.冻结 && !document.hidden;
  }

  updateAvailability() {
    const available = this.media.matches || this.touchSeen;
    const changed = available !== this.available;
    if (changed) this.reset();
    this.available = available;
    document.body.classList.toggle('touch-enabled', available);
    this.root.hidden = !this.enabled || !available;
    this.刷新提示();
    if (changed && typeof this.onAvailabilityChange === 'function') this.onAvailabilityChange(available);
  }

  刷新提示() {
    const 显示 = Boolean(this.root) && !this.root.hidden && !现在锁竖屏();
    if (this.hintStack) this.hintStack.hidden = !显示;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) this.reset();
    if (this.root) this.root.hidden = !this.enabled || !this.available;
    this.刷新提示();
  }

  挂载触屏入口() {
    const 容器 = this.root.querySelector('.touch-actions');
    if (!容器) return;
    for (const 项 of 构建触屏入口表()) {
      if (容器.querySelector(`[data-touch-action="${项.动作}"]`)) continue;
      const 标签 = 触屏入口标签(项);
      const 按钮 = document.createElement('button');
      按钮.className = `touch-action ${项.近战 ? 近战按钮类名 : 面板按钮类名}`;
      按钮.type = 'button';
      按钮.setAttribute('data-touch-action', 项.动作);
      按钮.setAttribute('data-touch-binding', 项.绑定.join('/'));
      按钮.setAttribute('aria-pressed', 'false');
      按钮.setAttribute('aria-label', 标签);
      按钮.innerHTML = `<span aria-hidden="true">${项.图标}</span><span data-touch-label="${项.动作}"></span>`;
      容器.appendChild(按钮);
    }
  }

  转发近战(事件) {
    window.dispatchEvent(new CustomEvent(近战意图事件名, { detail: 事件 }));
  }

  近战闪避方向() {
    if (意图.取('前进') > 0.25 && 意图.取('后退') === 0) return '前';
    if (意图.取('左移') > 0.25 && 意图.取('右移') === 0) return '左';
    if (意图.取('右移') > 0.25 && 意图.取('左移') === 0) return '右';
    return '后';
  }

  setMode(mode) {
    if (!['person', 'car', 'cyclist', 'helicopter', 'boat'].includes(mode)) return;
    this.reset();
    this.当前模式 = mode;
    this.应用按键文案();
  }

  应用按键文案() {
    const mode = this.当前模式;
    if (!this.root || !mode) return;
    const 方案 = 读取触屏方案();
    const 入口表 = 构建触屏入口表(方案);
    const labels = { up: mode === 'helicopter' ? 取文本('触控.上升') : 取文本('触控.跳跃'), down: 取文本('触控.下降'), crouch: 取文本('触控.潜行') };
    for (const 项 of 入口表) labels[项.动作] = 触屏入口标签(项);
    const 入口动作 = new Set(入口表.map((项) => 项.动作));
    for (const button of this.buttons) {
      const action = button.getAttribute('data-touch-action');
      const 动作 = 按键动作[action] ?? action;
      const 绑定 = 入口动作.has(动作) ? 取触屏绑定(动作, 方案) : [];
      const 标签 = labels[action] ?? labels[动作] ?? '';
      const 近战 = 近战动作.includes(动作);
      button.hidden = (action === 'up' && mode !== 'person' && mode !== 'helicopter')
        || (action === 'down' && mode !== 'helicopter')
        || (近战 && mode !== 'person')
        || (动作 === '后备箱' && !载具模式.includes(mode));
      button.setAttribute('data-touch-binding', 绑定.join('/'));
      if (标签) {
        button.setAttribute('aria-label', 绑定.length > 0 ? `${标签} · ${绑定.join('/')}` : 标签);
        button.title = 绑定.length > 0 ? `${标签} · ${绑定.join('/')}` : 标签;
        const label = this.root.querySelector(`[data-touch-label="${action}"]`);
        if (label) label.textContent = 标签;
      }
    }
  }

  moveStick(event) {
    const dx = event.clientX - this.stickCenter.x;
    const dy = event.clientY - this.stickCenter.y;
    const 向量 = 摇杆向量(dx, dy, this.stickRadius, this.死区);
    const 分量 = 摇杆意图(向量);
    this.knob.style.setProperty('--stick-x', `${向量.x * this.stickRadius}px`);
    this.knob.style.setProperty('--stick-y', `${-向量.y * this.stickRadius}px`);
    意图.设(意图.输入源.触屏, '前进', 分量.前进);
    意图.设(意图.输入源.触屏, '后退', 分量.后退);
    意图.设(意图.输入源.触屏, '左移', 分量.左移);
    意图.设(意图.输入源.触屏, '右移', 分量.右移);
    this.推导满推冲刺(向量);
  }

  推导满推冲刺(向量) {
    if (!是满推(向量) || 分量为空(向量)) {
      this.满推起始 = 0;
      if (this.冲刺中) {
        this.冲刺中 = false;
        意图.清动作(意图.输入源.触屏, '冲刺');
      }
      return;
    }
    if (!this.满推起始) this.满推起始 = performance.now();
    if (!this.冲刺中 && performance.now() - this.满推起始 >= 满推冲刺毫秒) {
      this.冲刺中 = true;
      意图.设(意图.输入源.触屏, '冲刺', 1);
    }
  }

  releaseCapture(element, pointerId) {
    if (element.hasPointerCapture(pointerId)) element.releasePointerCapture(pointerId);
  }

  releaseStick(pointerId) {
    if (pointerId !== this.stickPointer || this.stickPointer === null) return;
    this.stickPointer = null;
    this.releaseCapture(this.stick, pointerId);
    this.stick.classList.remove('is-pressed');
    this.knob.style.setProperty('--stick-x', '0px');
    this.knob.style.setProperty('--stick-y', '0px');
    this.满推起始 = 0;
    this.冲刺中 = false;
    for (const 动作 of ['前进', '后退', '左移', '右移', '冲刺']) 意图.清动作(意图.输入源.触屏, 动作);
  }

  updateButton(button, action) {
    const held = [...this.buttonPointers.values()];
    const pressed = held.some((pointer) => pointer.button === button);
    button.classList.toggle('is-pressed', pressed);
    button.setAttribute('aria-pressed', String(pressed));
    if (action === '格挡') {
      this.转发近战({ 类型: '格挡', 按住: pressed });
      return;
    }
    if (action === '后备箱') {
      if (pressed) this.切换储物();
      return;
    }
    if (action === '成就面板') {
      if (pressed) this.派发输入动作('成就面板');
      return;
    }
    const 动作 = 按键动作[action];
    if (!动作) return;
    if (action === 'attack') {
      this.同步攻击(pressed);
      return;
    }
    if (!pressed) return;
    if (action === '闪避') {
      this.转发近战({ 类型: '闪避', 方向: this.近战闪避方向() });
      return;
    }
    if (action === '擒拿') {
      this.转发近战({ 类型: '擒拿' });
      return;
    }
    意图.设(意图.输入源.触屏, 动作, pressed ? 1 : 0);
  }

  设置战斗输入(总线) {
    this.战斗输入 = 总线;
  }

  切换储物() {
    const 世界 = globalThis.__leonidaWorld;
    if (世界?.载具储物快照?.()) {
      window.dispatchEvent(new CustomEvent(储物事件名, { detail: { 关闭: true } }));
      return;
    }
    const 载具id = 世界?.载具编号?.();
    if (typeof 载具id === 'string' && 载具id.length > 0) window.dispatchEvent(new CustomEvent(储物事件名, { detail: { 载具id } }));
  }

  派发输入动作(动作) {
    window.dispatchEvent(new CustomEvent(输入动作事件名, { detail: { 动作, 栏位: 意图.取栏位() } }));
  }

  同步攻击(按下) {
    const 总线 = this.战斗输入;
    if (总线 && typeof 总线.设置键鼠 === 'function') {
      总线.设置键鼠({ 射击: 按下 === true });
      return;
    }
    if (!按下) return;
    const 武器 = 取当前武器();
    const 事件名 = 开火事件名(武器);
    if (事件名) window.dispatchEvent(new CustomEvent(事件名, { detail: { held: 武器可连发(武器) } }));
  }

  releaseButton(pointerId) {
    const pointer = this.buttonPointers.get(pointerId);
    if (!pointer) return;
    this.buttonPointers.delete(pointerId);
    this.releaseCapture(pointer.button, pointerId);
    this.updateButton(pointer.button, pointer.action);
  }

  reset() {
    this.releaseStick(this.stickPointer);
    for (const pointerId of this.buttonPointers.keys()) this.releaseButton(pointerId);
    for (const button of this.buttons) {
      button.classList.remove('is-pressed');
      button.setAttribute('aria-pressed', 'false');
    }
    意图.清源(意图.输入源.触屏);
  }
}

function 分量为空(向量) {
  return (Number(向量?.x) || 0) === 0 && (Number(向量?.y) || 0) === 0;
}

export { 触屏控制 };
