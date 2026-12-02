import { 玩法定义表 } from '../../../shared/domain/玩法领域.js';
import { 世界交互按键 } from './按键配置.js';
import { 取文本或 } from './抢劫交互.js';

const 场地半径 = 8;
const 蓄力周期 = 1400;
const 阻碍界面 = ['phone-system', 'fullmap-modal', 'pause-panel', 'settings-panel', 'tutorial-panel', 'social-panel'];
function 输入中(event) {
  const 标签 = event.target?.tagName;
  return 标签 === 'INPUT' || 标签 === 'TEXTAREA' || 标签 === 'SELECT';
}

export function 玩法名称(定义) {
  return 取文本或(定义.titleKey, 定义.id);
}

export function 场地名称(场地) {
  return 取文本或(场地.titleKey, 场地.id);
}

export function 查找最近玩法场地(位置) {
  if (!位置) return null;
  let 最近 = null;
  for (const 定义 of Object.values(玩法定义表)) {
    for (const 场地 of 定义.场地) {
      const 距离 = Math.hypot(位置.x - 场地.x, 位置.z - 场地.z);
      if (距离 > 场地半径) continue;
      if (!最近 || 距离 < 最近.距离) 最近 = { 定义, 场地, 距离 };
    }
  }
  return 最近;
}

export function 玩法回合文本(回合, 总数) {
  const 总 = Math.max(1, Math.floor(Number(总数) || 0));
  const 当前 = Math.max(0, Math.floor(Number(回合) || 0));
  return `${Math.min(总, 当前 < 总 ? 当前 + 1 : 总)}/${总}`;
}

export function 玩法剩余时间(毫秒) {
  const 总毫秒 = Math.max(0, Math.min(3599999, Math.floor(Number(毫秒) || 0)));
  return `${String(Math.floor(总毫秒 / 60000)).padStart(2, '0')}:${String(Math.floor(总毫秒 / 1000) % 60).padStart(2, '0')}`;
}

export function 构建玩法面板(快照) {
  if (!快照) return null;
  const 定义 = 玩法定义表[快照.玩法id];
  if (!定义) return null;
  const 场地 = 定义.场地.find(项 => 项.id === 快照.场地id) || null;
  const 回合 = Math.max(0, Math.floor(Number(快照.回合) || 0));
  return {
    标题: 玩法名称(定义),
    场地: 场地 ? 场地名称(场地) : String(快照.场地id),
    回合: 玩法回合文本(回合, 定义.回合数),
    得分: String(Math.max(0, Math.floor(Number(快照.得分) || 0))),
    时间: 玩法剩余时间(快照.剩余毫秒),
    目标: Math.max(0, Math.min(1, Number(快照.目标) || 0)),
    可提交: 回合 < 定义.回合数
  };
}

export class 玩法交互 {
  constructor(控制器) {
    this.控制器 = 控制器;
    this.位置 = { x: 0, y: 0, z: 0 };
    this.玩法 = null;
    this.抢劫 = null;
    this.载具 = '';
    this.最近场地 = null;
    this.蓄力中 = false;
    this.蓄力进度 = 0;
    this.蓄力方向 = 1;
    this.上次时间 = 0;
    this.帧编号 = 0;
    this.提示来源 = '';
    this.触屏动作 = null;
    this.触屏按钮 = document.getElementById('play-charge-touch');
    this.出招按钮 = document.getElementById('play-strike');
    this.结算按钮 = document.getElementById('play-finish');
    this.放弃按钮 = document.getElementById('play-abort');
    this.计量条 = document.getElementById('play-meter');
    this.充能条 = document.getElementById('play-charge');
    this.按键处理 = event => this.处理按下(event);
    this.按键松开处理 = event => this.处理松开(event);
    this.刷新处理 = () => this.刷新();
    this.触屏处理 = event => this.处理触屏(event);
    this.触屏蓄力开始 = event => this.触屏开始(event);
    this.触屏蓄力结束 = event => this.触屏结束(event);
    this.结算点击 = () => this.结算();
    this.放弃点击 = () => this.放弃();
    this.动画 = now => this.处理帧(now);
    window.addEventListener('keydown', this.按键处理, true);
    window.addEventListener('keyup', this.按键松开处理, true);
    window.addEventListener('leonida:location', this.刷新处理);
    window.addEventListener('leonida:world-snapshot', this.刷新处理);
    window.addEventListener('leonida:world-action', this.触屏处理);
    this.绑定蓄力按钮(this.触屏按钮);
    this.绑定蓄力按钮(this.出招按钮);
    this.结算按钮?.addEventListener('click', this.结算点击);
    this.放弃按钮?.addEventListener('click', this.放弃点击);
    this.定时器 = window.setInterval(this.刷新处理, 200);
    this.刷新();
  }

  销毁() {
    window.removeEventListener('keydown', this.按键处理, true);
    window.removeEventListener('keyup', this.按键松开处理, true);
    window.removeEventListener('leonida:location', this.刷新处理);
    window.removeEventListener('leonida:world-snapshot', this.刷新处理);
    window.removeEventListener('leonida:world-action', this.触屏处理);
    this.结算按钮?.removeEventListener('click', this.结算点击);
    this.放弃按钮?.removeEventListener('click', this.放弃点击);
    window.clearInterval(this.定时器);
    if (this.帧编号) cancelAnimationFrame(this.帧编号);
    this.帧编号 = 0;
    this.设置提示(null);
    this.发布界面(null);
  }

  绑定蓄力按钮(按钮) {
    if (!按钮) return;
    按钮.addEventListener('pointerdown', this.触屏蓄力开始);
    for (const 类型 of ['pointerup', 'pointercancel', 'lostpointercapture']) 按钮.addEventListener(类型, this.触屏蓄力结束);
  }

  触屏开始(event) {
    if (event.button !== undefined && event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.currentTarget?.setPointerCapture) {
      try { event.currentTarget.setPointerCapture(event.pointerId); } catch {}
    }
    this.开始蓄力();
  }

  触屏结束(event) {
    if (event.type === 'pointerup') event.preventDefault();
    this.结束蓄力();
  }

  取客户端() {
    return window.__leonidaWorld;
  }

  同步状态() {
    const 客户端 = this.取客户端();
    this.玩法 = 客户端?.玩法状态?.() || null;
    this.抢劫 = 客户端?.抢劫状态?.() || null;
    this.载具 = 客户端?.载具编号?.() || '';
  }

  读取位置() {
    const 实体 = this.控制器?.getActiveEntity?.();
    const 位置 = 实体?.position;
    if (位置 && Number.isFinite(位置.x) && Number.isFinite(位置.z)) this.位置 = { x: Number(位置.x), y: Number(位置.y) || 0, z: Number(位置.z) };
  }

  界面可交互() {
    if (!document.body || document.body.classList.contains('game-paused')) return false;
    for (const 编号 of ['entry-screen', 'auth-screen']) {
      const 节点 = document.getElementById(编号);
      if (节点 && !节点.classList.contains('hidden')) return false;
    }
    for (const 编号 of 阻碍界面) {
      const 节点 = document.getElementById(编号);
      if (节点 && !节点.classList.contains('hidden')) return false;
    }
    return true;
  }

  可开始() {
    return Boolean(this.最近场地) && !this.抢劫 && !this.载具 && this.控制器?.activeMode === 'person' && this.界面可交互();
  }

  刷新() {
    this.读取位置();
    this.同步状态();
    const 可交互 = this.界面可交互();
    const 面板 = this.玩法 ? 构建玩法面板(this.玩法) : null;
    if (面板 && 可交互) {
      this.发布界面(面板);
      this.设置提示(null);
      this.最近场地 = null;
      this.提示来源 = '';
      this.触屏动作 = null;
      if (this.计量条) this.计量条.classList.remove('hidden');
      if (this.触屏按钮) {
        this.触屏按钮.hidden = !面板.可提交;
        this.触屏按钮.textContent = 取文本或('玩法.提交', '提交');
      }
      if (this.出招按钮) this.出招按钮.disabled = !面板.可提交;
      return;
    }
    this.发布界面(null);
    this.停止蓄力(false);
    if (this.计量条) this.计量条.classList.add('hidden');
    if (this.触屏按钮) this.触屏按钮.hidden = true;
    if (this.出招按钮) this.出招按钮.disabled = true;
    this.最近场地 = this.抢劫 || this.载具 || this.控制器?.activeMode !== 'person' ? null : 查找最近玩法场地(this.位置);
    if (可交互 && this.最近场地) {
      const 名称 = 玩法名称(this.最近场地.定义);
      const 提示文本 = `${取文本或('玩法.开始', '按 E 开始')}${名称}`;
      this.设置提示({ 文本: 提示文本, 按键: 世界交互按键.交互, 优先级: 20 });
      this.提示来源 = '玩法';
      this.触屏动作 = () => this.开始玩法(this.最近场地);
    } else {
      this.设置提示(null);
      this.提示来源 = '';
      this.触屏动作 = null;
    }
  }

  处理按下(event) {
    if (输入中(event) || !this.界面可交互()) return;
    if (this.玩法) {
      if (event.code === 世界交互按键.玩法提交 || event.code === 世界交互按键.交互) {
        if (event.repeat) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        this.开始蓄力();
        return;
      }
      if (event.code === 世界交互按键.玩法结算) {
        event.preventDefault();
        event.stopImmediatePropagation();
        this.结算();
        return;
      }
      if (event.code === 世界交互按键.玩法放弃) {
        event.preventDefault();
        event.stopImmediatePropagation();
        this.放弃();
      }
      return;
    }
    if (event.code !== 世界交互按键.交互 || event.repeat || !this.可开始()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    this.开始玩法(this.最近场地);
  }

  处理松开(event) {
    if (!this.玩法 || !this.蓄力中) return;
    if (event.code !== 世界交互按键.玩法提交 && event.code !== 世界交互按键.交互) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    this.结束蓄力();
  }

  处理触屏(event) {
    if (event.detail?.来源 !== this.提示来源 || !this.触屏动作) return;
    this.触屏动作();
  }

  开始玩法(场地) {
    if (!场地) return;
    this.取客户端()?.开始玩法?.(场地.定义.id, 场地.场地.id);
  }

  结算() {
    if (!this.玩法) return;
    this.取客户端()?.结算玩法?.();
  }

  放弃() {
    if (!this.玩法) return;
    this.取客户端()?.放弃玩法?.();
  }

  开始蓄力() {
    if (!this.玩法 || this.蓄力中) return;
    const 面板 = 构建玩法面板(this.玩法);
    if (!面板?.可提交) return;
    this.蓄力中 = true;
    this.蓄力进度 = 0;
    this.蓄力方向 = 1;
    this.上次时间 = 0;
    if (this.计量条) this.计量条.classList.remove('hidden');
    if (this.充能条) this.充能条.style.width = '0%';
    if (this.触屏按钮) this.触屏按钮.classList.add('is-pressed');
    this.启动帧();
  }

  结束蓄力() {
    if (!this.蓄力中) return;
    const 提交值 = Math.max(0, Math.min(1, this.蓄力进度));
    this.停止蓄力(true);
    if (this.玩法 && 构建玩法面板(this.玩法)?.可提交) this.取客户端()?.提交玩法?.(提交值);
  }

  停止蓄力(重置进度) {
    this.蓄力中 = false;
    if (重置进度) this.蓄力进度 = 0;
    if (this.帧编号) cancelAnimationFrame(this.帧编号);
    this.帧编号 = 0;
    this.上次时间 = 0;
    if (this.充能条) this.充能条.style.width = '0%';
    if (this.计量条) this.计量条.setAttribute('aria-valuenow', '0');
    if (this.触屏按钮) this.触屏按钮.classList.remove('is-pressed');
  }

  启动帧() {
    if (this.帧编号) return;
    this.帧编号 = requestAnimationFrame(this.动画);
  }

  处理帧(now) {
    this.帧编号 = 0;
    if (!this.蓄力中 || !this.玩法) return;
    if (!this.上次时间) this.上次时间 = now;
    const 间隔 = Math.max(0, now - this.上次时间);
    this.上次时间 = now;
    this.蓄力进度 += (this.蓄力方向 * 间隔) / 蓄力周期;
    if (this.蓄力进度 >= 1) {
      this.蓄力进度 = 1;
      this.蓄力方向 = -1;
    }
    if (this.蓄力进度 <= 0) {
      this.蓄力进度 = 0;
      this.蓄力方向 = 1;
    }
    if (this.充能条) this.充能条.style.width = `${this.蓄力进度 * 100}%`;
    if (this.计量条) this.计量条.setAttribute('aria-valuenow', String(Math.round(this.蓄力进度 * 100)));
    this.帧编号 = requestAnimationFrame(this.动画);
  }

  设置提示(提示) {
    window.dispatchEvent(new CustomEvent('leonida:world-hint', { detail: { 来源: '玩法', 提示 } }));
  }

  发布界面(数据) {
    window.dispatchEvent(new CustomEvent('leonida:玩法界面', { detail: 数据 }));
  }
}
