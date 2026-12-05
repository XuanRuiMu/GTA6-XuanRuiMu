import { 订阅语言变更, 取文本 } from '../../locales/index.js';
import { 读取失焦释放 } from './输入设置.js';
import { 现在锁竖屏 } from '../../ui/竖屏闸门.js';
import { 开火事件名, 武器可连发 } from '../../ui/战斗输入.js';
import { 读取触屏参数 } from '../../input/输入参数.js';
import { 摇杆向量, 摇杆意图, 夹死区, 是满推 } from '../../input/摇杆.js';
import * as 意图 from '../../input/意图.js';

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

const 按键动作 = Object.freeze({
  up: '跳跃',
  down: '下降',
  crouch: '潜行',
  attack: '攻击'
});

class 触屏控制 {
  constructor(controllerManager) {
    this.controller = controllerManager;
    this.root = document.getElementById('touch-controls');
    this.stick = document.getElementById('touch-stick');
    this.knob = document.getElementById('touch-stick-knob');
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
    if (this.root) {
      this.root.style.setProperty('--摇杆直径', `${参数.摇杆直径}px`);
      this.root.classList.toggle('摇杆右手', 参数.摇杆左手 === false);
    }
    if (this.stick) {
      this.stick.style.width = `${参数.摇杆直径}px`;
      this.stick.style.height = `${参数.摇杆直径}px`;
    }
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

  setMode(mode) {
    if (!['person', 'car', 'cyclist', 'helicopter', 'boat'].includes(mode)) return;
    this.reset();
    this.当前模式 = mode;
    this.应用按键文案();
  }

  应用按键文案() {
    const mode = this.当前模式;
    if (!this.root || !mode) return;
    const labels = { up: mode === 'helicopter' ? 取文本('触控.上升') : 取文本('触控.跳跃'), down: 取文本('触控.下降'), crouch: 取文本('触控.潜行'), attack: 取文本('触控.攻击') };
    for (const button of this.buttons) {
      const action = button.getAttribute('data-touch-action');
      button.hidden = (action === 'up' && mode !== 'person' && mode !== 'helicopter') || (action === 'down' && mode !== 'helicopter');
      if (labels[action]) {
        button.setAttribute('aria-label', labels[action]);
        const label = this.root.querySelector(`[data-touch-label="${action}"]`);
        if (label) label.textContent = labels[action];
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
    const 动作 = 按键动作[action];
    if (!动作) return;
    if (action === 'attack') {
      this.同步攻击(pressed);
      return;
    }
    意图.设(意图.输入源.触屏, 动作, pressed ? 1 : 0);
  }

  设置战斗输入(总线) {
    this.战斗输入 = 总线;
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
