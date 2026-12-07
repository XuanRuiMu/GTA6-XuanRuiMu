import { 是否在输入框打字 } from './城市配置.js';
import { 读取手柄参数, 摇杆向量, 扳机值, 死区映射 } from '../../ui/手柄参数.js';
import { 读取手柄映射 } from '../../ui/手柄映射.js';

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

function steeringAxis(value, 参数) {
  return 死区映射(axis(value), 参数.摇杆死区);
}

function stick(pad, offset, 参数) {
  return 摇杆向量(axis(pad.axes?.[offset]), axis(pad.axes?.[offset + 1]), 参数);
}

function buttonValue(pad, index, 参数) {
  const button = pad.buttons?.[index];
  const 原值 = Number.isFinite(button?.value) ? Math.max(0, Math.min(1, button.value)) : button?.pressed ? 1 : 0;
  return 扳机值(原值, 参数 ? 参数.扳机死区 : 0);
}

function buttons(pad) {
  return Array.from({ length: BUTTON_COUNT }, (_, i) => Boolean(pad.buttons?.[i]?.pressed) || buttonValue(pad, i) > 0.5);
}

class 手柄控制 {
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
    this.参数 = 读取手柄参数();
    this.映射 = 读取手柄映射();
    this.战斗输入 = callbacks.战斗输入 ?? null;
    this.上次映射读秒 = 0;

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

  清输入() {
    this.controller.clearGamepadInput();
    this.战斗输入?.设置手柄({ 扳机量: 0, 瞄准: false });
  }

  reset() {
    this.revision++;
    this.清输入();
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

  刷新设置(现在) {
    this.参数 = 读取手柄参数();
    if (!(现在 - this.上次映射读秒 < 1000)) {
      this.上次映射读秒 = 现在;
      this.刷新映射();
    }
  }

  刷新映射() {
    this.映射 = 读取手柄映射();
    return { ...this.映射 };
  }

  取映射() {
    return { ...this.映射 };
  }

  取绑定(动作) {
    const 键 = this.映射?.[动作];
    return Number.isInteger(键) ? 键 : null;
  }

  取连接状态() {
    return { connected: this.connected, padIndex: this.padIndex, padId: this.padId };
  }

  update(dt) {
    const pad = this.readPad();
    const connected = Boolean(pad);
    const changedPad = pad ? pad.index !== this.padIndex || pad.id !== this.padId : this.connected;
    if (changedPad) {
      this.清输入();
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
      this.清输入();
      return;
    }

    const pressed = buttons(pad);
    if (this.syncButtons) {
      this.previousButtons = pressed.slice();
      this.suppressedButtons = pressed.slice();
      this.syncButtons = false;
    }
    this.刷新设置(typeof performance !== 'undefined' ? performance.now() : Date.now());
    for (let i = 0; i < BUTTON_COUNT; i++) if (!pressed[i]) this.suppressedButtons[i] = false;
    const edge = (i) => pressed[i] && !this.previousButtons[i] && !this.suppressedButtons[i];
    const held = (i) => pressed[i] && !this.suppressedButtons[i];
    const 映射 = this.映射;
    const 动作边沿 = (动作) => {
      const 键 = 映射[动作];
      return Number.isInteger(键) ? edge(键) : false;
    };
    const 动作按住 = (动作) => {
      const 键 = 映射[动作];
      return Number.isInteger(键) ? held(键) : false;
    };
    if (edge(0) || edge(1) || edge(2)) window.dispatchEvent(new Event('leonida:gamepad-input'));
    const toggleMap = 动作边沿('地图'), togglePause = edge(9), closeMap = edge(1), interact = 动作边沿('上车');
    const cycleMode = Number(Boolean(edge(5))) - Number(Boolean(edge(4)));
    const cycleCamera = edge(3), recenter = edge(11);
    this.previousButtons = pressed;

    const target = document.activeElement;
    const typing = 是否在输入框打字({ target }) || target?.tagName === 'TEXTAREA' || target?.isContentEditable;
    if (!this.focused || document.hidden || (typeof document.hasFocus === 'function' && !document.hasFocus()) || typing) {
      this.suppressedButtons = pressed.slice();
      this.清输入();
      return;
    }

    const revision = this.revision;
    if (toggleMap) {
      this.清输入();
      this.callbacks.onToggleMap?.();
      return;
    }
    if (!this.enabled) {
      this.清输入();
      for (let i = 0; i < BUTTON_COUNT; i++) if (i !== 1 && i !== 8) this.suppressedButtons[i] = pressed[i];
      if (closeMap) this.callbacks.onCloseMap?.();
      return;
    }
    if (togglePause) {
      this.清输入();
      window.dispatchEvent(new CustomEvent('leonida:pause-request'));
      return;
    }
    if (interact) {
      this.清输入();
      window.dispatchEvent(new Event('leonida:gamepad-interact'));
    }
    if (cycleMode) this.callbacks.onCycleMode?.(cycleMode);
    if (revision !== this.revision) return;
    if (cycleCamera) this.callbacks.onCycleCamera?.(1);
    if (revision !== this.revision) return;
    if (recenter) this.camera.resetOrbit();

    const mode = this.controller.activeMode;
    const driving = mode === 'car' || mode === 'cyclist' || mode === 'boat';
    const movement = driving ? { x: steeringAxis(pad.axes?.[0], this.参数), y: 0 } : stick(pad, 0, this.参数);
    const look = stick(pad, 2, this.参数);
    let drive = -movement.y;
    let vertical = 0;
    const 扳机 = (序号) => buttonValue(pad, 序号, this.参数);
    if (this.战斗输入) {
      const 射击键 = 映射.射击;
      const 瞄准键 = 映射.瞄准;
      const 换弹键 = 映射.换弹;
      const 步行 = mode === 'person';
      this.战斗输入.设置手柄({ 扳机量: 步行 && Number.isInteger(射击键) ? 扳机(射击键) : 0, 瞄准: 步行 && Number.isInteger(瞄准键) ? held(瞄准键) : false });
      if (步行 && Number.isInteger(换弹键) && edge(换弹键)) this.战斗输入.换弹();
      this.战斗输入.每帧();
    }
    if (driving) {
      drive = 扳机(7) - 扳机(6);
    } else if (mode === 'helicopter') {
      vertical = 扳机(7) - 扳机(6);
    }
    this.controller.setGamepadInput('forward', Math.max(0, drive));
    this.controller.setGamepadInput('backward', Math.max(0, -drive));
    this.controller.setGamepadInput('left', Math.max(0, -movement.x));
    this.controller.setGamepadInput('right', Math.max(0, movement.x));
    this.controller.setGamepadInput('up', mode === 'person' ? Number(Boolean(动作按住('跳跃'))) : Math.max(0, vertical));
    this.controller.setGamepadInput('down', Math.max(0, -vertical));
    const zoom = Number(Boolean(held(13))) - Number(Boolean(held(12)));
    const 战斗状态 = this.战斗输入 ? this.战斗输入.取状态() : null;
    const 瞄准中 = Boolean(战斗状态?.瞄准) || Boolean(this.controller.正在瞄准?.());
    const 灵敏度 = 瞄准中 ? this.参数.瞄准灵敏度 : this.参数.视角灵敏度;
    this.camera.applyGamepadInput(look.x * 灵敏度, look.y * 灵敏度, zoom, Number.isFinite(dt) ? Math.max(0, Math.min(0.1, dt)) : 0);
  }
}

export { 手柄控制 };
