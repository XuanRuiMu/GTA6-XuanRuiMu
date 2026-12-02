import { isTypingInField } from './city-config.js';

const DEAD_ZONE = 0.15;
const BUTTON_COUNT = 17;
const 面板编号 = ['settings-panel', 'tutorial-panel', 'phone-system', 'fullmap-modal', 'social-panel', 'pause-panel', 'weapon-wheel', 'entry-screen', 'auth-screen', 'death-screen'];

function 有打开面板() {
  return 面板编号.some(id => {
    const 元素 = document.getElementById(id);
    return Boolean(元素) && !元素.hidden && !元素.classList.contains('hidden');
  });
}

function axis(value) {
  return Number.isFinite(value) ? Math.max(-1, Math.min(1, value)) : 0;
}

function steeringAxis(value) {
  const v = axis(value);
  return Math.sign(v) * Math.max(0, (Math.abs(v) - DEAD_ZONE) / (1 - DEAD_ZONE));
}

function stick(pad, offset) {
  const x = axis(pad.axes?.[offset]), y = axis(pad.axes?.[offset + 1]);
  const distance = Math.hypot(x, y);
  const strength = Math.max(0, (Math.min(distance, 1) - DEAD_ZONE) / (1 - DEAD_ZONE));
  return distance ? { x: x / distance * strength, y: y / distance * strength } : { x: 0, y: 0 };
}

function buttonValue(pad, index) {
  const button = pad.buttons?.[index];
  return Number.isFinite(button?.value) ? Math.max(0, Math.min(1, button.value)) : button?.pressed ? 1 : 0;
}

function buttons(pad) {
  return Array.from({ length: BUTTON_COUNT }, (_, i) => Boolean(pad.buttons?.[i]?.pressed) || buttonValue(pad, i) > 0.5);
}

class GamepadControls {
  constructor(controllerManager, cameraSystem, callbacks = {}) {
    this.controller = controllerManager;
    this.camera = cameraSystem;
    this.callbacks = callbacks;
    this.connected = false;
    this.enabled = true;
    this.padIndex = null;
    this.padId = null;
    this.previousButtons = [];
    this.suppressedButtons = [];
    this.syncButtons = true;
    this.revision = 0;
    this.focused = typeof document.hasFocus !== 'function' || document.hasFocus();
    this.冻结 = 有打开面板();
    this.连接键 = '';

    window.addEventListener('blur', () => {
      this.focused = false;
      this.reset();
    });
    window.addEventListener('focus', () => {
      this.focused = true;
      this.reset();
    });
    window.addEventListener('pagehide', () => this.reset());
    window.addEventListener('leonida:input-freeze', (event) => {
      this.冻结 = Boolean(event.detail);
      this.reset();
    });
    window.addEventListener('gamepadconnected', () => this.同步连接状态());
    window.addEventListener('gamepaddisconnected', () => this.同步连接状态());
    document.addEventListener('visibilitychange', () => this.reset());
  }

  同步连接状态() {
    const pad = this.readPad();
    this.padIndex = pad ? pad.index : null;
    this.padId = pad ? pad.id : null;
    this.发布连接(Boolean(pad), pad);
    this.reset();
  }

  面板可见(id) {
    const 元素 = document.getElementById(id);
    return Boolean(元素) && !元素.hidden && !元素.classList.contains('hidden');
  }

  发布连接(connected, pad) {
    const id = pad?.id || '';
    const key = `${connected ? '1' : '0'}:${id}`;
    if (key === this.连接键) return;
    this.连接键 = key;
    window.dispatchEvent(new CustomEvent('leonida:gamepad-state', { detail: { connected, id, mapping: pad?.mapping || '' } }));
  }

  readPad() {
    try {
      if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return null;
      const pads = navigator.getGamepads();
      let first = null;
      for (let i = 0; i < (pads?.length || 0); i++) {
        const pad = pads[i];
        if (!pad?.connected || pad.mapping !== 'standard') continue;
        if (pad.index === this.padIndex && pad.id === this.padId) return pad;
        if (!first) first = pad;
      }
      return first;
    } catch {
      return null;
    }
  }

  reset() {
    this.revision++;
    this.controller.clearGamepadInput();
    const pad = this.readPad();
    if (pad && pad.index === this.padIndex && pad.id === this.padId) {
      this.previousButtons = buttons(pad);
      this.suppressedButtons = this.previousButtons.slice();
      this.syncButtons = false;
    } else {
      this.syncButtons = true;
    }
  }

  setEnabled(enabled) {
    enabled = Boolean(enabled);
    if (enabled === this.enabled) return;
    this.enabled = enabled;
    this.reset();
  }

  update(dt) {
    const pad = this.readPad();
    const connected = Boolean(pad);
    const changedPad = pad ? pad.index !== this.padIndex || pad.id !== this.padId : this.connected;
    if (changedPad) {
      this.controller.clearGamepadInput();
      this.padIndex = pad ? pad.index : null;
      this.padId = pad ? pad.id : null;
      this.syncButtons = true;
      this.发布连接(connected, pad);
    }
    this.connected = connected;
    if (!pad) return;

    if (this.冻结) {
      const pressed = buttons(pad);
      if (this.syncButtons) {
        this.previousButtons = pressed.slice();
        this.suppressedButtons = pressed.slice();
        this.syncButtons = false;
      }
      const 失焦 = !this.focused || document.hidden || (typeof document.hasFocus === 'function' && !document.hasFocus());
      const edge = (i) => pressed[i] && !this.previousButtons[i] && !this.suppressedButtons[i];
      if (!失焦 && edge(9) && this.面板可见('pause-panel')) {
        window.dispatchEvent(new CustomEvent('leonida:pause-request', { detail: false }));
      } else if (!失焦 && this.面板可见('pause-panel') && (edge(12) || edge(13) || edge(14) || edge(15))) {
        const 方向 = edge(14) ? '左' : edge(15) ? '右' : edge(12) ? '上' : '下';
        window.dispatchEvent(new CustomEvent('leonida:pause-nav', { detail: { 方向 } }));
      } else if (!失焦 && this.面板可见('pause-panel') && edge(0)) {
        window.dispatchEvent(new Event('leonida:pause-confirm'));
      } else if (!失焦 && edge(1)) {
        window.dispatchEvent(new Event('leonida:back-request'));
      } else if (!失焦 && edge(8) && this.面板可见('fullmap-modal')) {
        this.callbacks.onToggleMap?.();
      }
      this.previousButtons = pressed;
      this.suppressedButtons = pressed.slice();
      this.controller.clearGamepadInput();
      return;
    }

    const pressed = buttons(pad);
    if (this.syncButtons) {
      this.previousButtons = pressed.slice();
      this.suppressedButtons = pressed.slice();
      this.syncButtons = false;
    }
    for (let i = 0; i < BUTTON_COUNT; i++) if (!pressed[i]) this.suppressedButtons[i] = false;
    const edge = (i) => pressed[i] && !this.previousButtons[i] && !this.suppressedButtons[i];
    const held = (i) => pressed[i] && !this.suppressedButtons[i];
    const toggleMap = edge(8), togglePause = edge(9), closeMap = edge(1), interact = edge(2);
    const cycleMode = Number(Boolean(edge(5))) - Number(Boolean(edge(4)));
    const cycleCamera = edge(3), recenter = edge(11);
    this.previousButtons = pressed;

    const target = document.activeElement;
    const typing = isTypingInField({ target }) || target?.tagName === 'TEXTAREA' || target?.isContentEditable;
    if (!this.focused || document.hidden || (typeof document.hasFocus === 'function' && !document.hasFocus()) || typing) {
      this.suppressedButtons = pressed.slice();
      this.controller.clearGamepadInput();
      return;
    }

    const revision = this.revision;
    if (toggleMap) {
      this.controller.clearGamepadInput();
      this.callbacks.onToggleMap?.();
      return;
    }
    if (!this.enabled) {
      this.controller.clearGamepadInput();
      for (let i = 0; i < BUTTON_COUNT; i++) if (i !== 1 && i !== 8) this.suppressedButtons[i] = pressed[i];
      if (closeMap) this.callbacks.onCloseMap?.();
      return;
    }
    if (togglePause) {
      this.controller.clearGamepadInput();
      window.dispatchEvent(new CustomEvent('leonida:pause-request'));
      return;
    }
    if (interact) {
      this.controller.clearGamepadInput();
      window.dispatchEvent(new Event('leonida:gamepad-interact'));
    }
    if (cycleMode) this.callbacks.onCycleMode?.(cycleMode);
    if (revision !== this.revision) return;
    if (cycleCamera) this.callbacks.onCycleCamera?.(1);
    if (revision !== this.revision) return;
    if (recenter) this.camera.resetOrbit();

    const mode = this.controller.activeMode;
    const driving = mode === 'car' || mode === 'cyclist' || mode === 'boat';
    const movement = driving ? { x: steeringAxis(pad.axes?.[0]), y: 0 } : stick(pad, 0);
    const look = stick(pad, 2);
    let drive = -movement.y;
    let vertical = 0;
    if (driving) {
      drive = buttonValue(pad, 7) - buttonValue(pad, 6);
    } else if (mode === 'helicopter') {
      vertical = buttonValue(pad, 7) - buttonValue(pad, 6);
    }
    this.controller.setGamepadInput('forward', Math.max(0, drive));
    this.controller.setGamepadInput('backward', Math.max(0, -drive));
    this.controller.setGamepadInput('left', Math.max(0, -movement.x));
    this.controller.setGamepadInput('right', Math.max(0, movement.x));
    this.controller.setGamepadInput('up', mode === 'person' ? Number(Boolean(held(0))) : Math.max(0, vertical));
    this.controller.setGamepadInput('down', Math.max(0, -vertical));
    const zoom = Number(Boolean(held(13))) - Number(Boolean(held(12)));
    this.camera.applyGamepadInput(look.x, look.y, zoom, Number.isFinite(dt) ? Math.max(0, Math.min(0.1, dt)) : 0);
  }
}

export { GamepadControls };
