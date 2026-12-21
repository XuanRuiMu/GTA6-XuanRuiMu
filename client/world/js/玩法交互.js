import { 玩法定义表 } from '../../../shared/domain/玩法领域.js';
import { 选最近登车候选 } from '../../../shared/domain/登车载具.js';
import { 世界交互按键 } from './按键配置.js';
import { 动作键, 当前按键占位符 } from '../../input/绑定.js';
import * as 意图 from '../../input/意图.js';
import { 取文本 } from '../../locales/index.js';
import { 取文本或 } from './抢劫交互.js';
import { 台球界面 } from '../../ui/台球界面.js';
import { 高尔夫界面 } from '../../ui/高尔夫界面.js';
import { 竞速界面 } from '../../ui/竞速界面.js';
import { 电子游戏界面 } from '../../ui/电子游戏界面.js';
import { 挑战注册表 } from '../../../shared/domain/挑战领域.js';
import { 挑战面板 } from '../../ui/挑战面板.js';
import { 台球状态条, 高尔夫状态条, 竞速状态条, 射击靶状态条, 无人机状态条, 钓鱼状态条, 挑战状态条, 篮筐状态条, 渲染状态条, 取状态条容器, 注入状态条样式 } from '../../ui/玩法状态条.js';
import { 显示结果卡, 格式化毫秒 } from '../../ui/玩法样式.js';
import { 成就面板, 成就角标 } from '../../ui/成就面板.js';
import { 取成就状态, 取完成度快照, 成就实例 } from '../../gameplay/存档.js';
import { 记录静默异常 } from '../../../shared/domain/静默异常.js';

const 场地半径 = 8;
const 蓄力周期 = 1400;
const 阻碍界面 = ['phone-system', 'fullmap-modal', 'pause-panel', 'settings-panel', 'tutorial-panel', 'social-panel'];
const 方向键 = { get 左() { return 动作键('左移'); }, get 右() { return 动作键('右移'); } };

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

export function 提取登车候选(实体们) {
  if (!Array.isArray(实体们)) return [];
  const 候选 = [];
  for (const 实体 of 实体们) {
    if (!实体 || 实体.kind !== 'vehicle' || typeof 实体.id !== 'string' || !实体.position) continue;
    const x = Number(实体.position.x);
    const z = Number(实体.position.z);
    if (!Number.isFinite(x) || !Number.isFinite(z)) continue;
    候选.push({ id: 实体.id, x, z });
  }
  return 候选;
}

export function 可登车优先(输入) {
  const { 位置, 实体们, 抢劫, 载具, 模式, 在室内 } = 输入 ?? {};
  if (抢劫 || 载具 || 在室内 === true) return false;
  if (模式 !== 'person') return false;
  if (!位置 || !Number.isFinite(位置.x) || !Number.isFinite(位置.z)) return false;
  return Boolean(选最近登车候选(位置, 提取登车候选(实体们)));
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

const 实时玩法类型 = new Set(['射击靶', '无人机', '钓鱼']);
const 实时玩法提示 = {
  射击靶: { 键: '玩法.射击靶.提示', 文本: '左键开火，F 结束，Q 放弃' },
  无人机: { 键: '玩法.无人机.提示', 文本: 'WASD 飞行，空格上升，Shift 下降，F 结束，Q 放弃' },
  钓鱼: { 键: '玩法.钓鱼.提示', 文本: '按住左键收线，F 结束，Q 放弃' }
};
const 拉线间隔毫秒 = 420;
const 拉线力度 = 0.75;

export function 玩法界面类型(快照) {
  if (!快照 || typeof 快照 !== 'object') return null;
  const 类型 = 快照.类型;
  if (类型 === '台球' || 类型 === '高尔夫' || 类型 === '竞速' || 类型 === '电子游戏') return 类型;
  return null;
}

export function 结果文案(载荷) {
  if (!载荷 || typeof 载荷 !== 'object') return null;
  const 玩法id = 载荷.玩法id;
  const 行 = [];
  if (玩法id === '竞速') {
    const 档 = 载荷.成绩档;
    const 档键 = 档 === '金牌' ? '竞速.成绩档.金牌' : 档 === '银牌' ? '竞速.成绩档.银牌' : 档 === '铜牌' ? '竞速.成绩档.铜牌' : 档 === '完赛' ? '竞速.成绩档.完赛' : '竞速.成绩档.未完成';
    行.push(`${取文本('竞速.成绩档')}：${取文本或(档键, 档键)}`);
    const 圈 = Number(载荷.完成圈数) || 0;
    const 总 = Number(载荷.总圈) || 0;
    行.push(`${取文本('竞速.圈数')}：${圈} / ${总}`);
    if (typeof 载荷.最佳圈毫秒 === 'number' && 载荷.最佳圈毫秒 > 0) 行.push(`${取文本('竞速.最佳圈速')}：${格式化毫秒(载荷.最佳圈毫秒)}`);
    if (typeof 载荷.总毫秒 === 'number' && 载荷.总毫秒 > 0) 行.push(`${取文本('玩法.结果.用时')}：${格式化毫秒(载荷.总毫秒)}`);
    return { 标题: 取文本(载荷.完赛 ? '玩法.胜利' : '玩法.失败'), 行 };
  }
  if (玩法id === '高尔夫' || 玩法id === '迷你高尔夫' || 玩法id === '传统高尔夫') {
    行.push(`${取文本('高尔夫.总杆数')}：${Number(载荷.杆数) || 0}`);
    if (typeof 载荷.杆差 === 'number') 行.push(`${取文本('高尔夫.杆差')}：${载荷.杆差 > 0 ? '+' : ''}${载荷.杆差}`);
    if (typeof 载荷.用时毫秒 === 'number' && 载荷.用时毫秒 > 0) 行.push(`${取文本('玩法.结果.用时')}：${格式化毫秒(载荷.用时毫秒)}`);
    return { 标题: 取文本(载荷.胜利 ? '玩法.胜利' : '玩法.失败'), 行 };
  }
  if (玩法id === '台球') {
    行.push(`${取文本('台球.得分')}：${Number(载荷.得分) || 0}`);
    if (typeof 载荷.现金 === 'number') 行.push(`${取文本('玩法.结果.现金')}：${Math.max(0, Math.floor(载荷.现金)).toLocaleString('en-US')}`);
    return { 标题: 取文本(载荷.胜利 ? '玩法.胜利' : '玩法.失败'), 行 };
  }
  return null;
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
    this.原始自身 = null;
    this.原始玩法 = null;
    this.玩法签名 = '';
    this.上次拉线 = -Infinity;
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
    this.台球 = new 台球界面({ 放置: (x, z) => this.取客户端()?.发送动作?.('play:place', { x, z }), 击球: (角度, 力度) => this.取客户端()?.发送动作?.('play:shot', { angle: 角度, power: 力度 }) });
    this.电子游戏 = new 电子游戏界面();
    this.高尔夫 = new 高尔夫界面({ 击球: (角度, 力度, 杆) => this.取客户端()?.发送动作?.('play:shot', { angle: 角度, power: 力度, club: 杆 }) });
    this.竞速 = new 竞速界面();
    this.挑战 = new 挑战面板();
    this.成就 = new 成就面板({ 领取处理: (id, 奖励) => this.领取成就(id, 奖励) });
    this.成就角标 = new 成就角标();
    注入状态条样式();
    this.状态条容器 = 取状态条容器();
    this.挑战挂载();
    this.成就挂载();
    this.界面类型 = null;
    this.触屏按钮 = document.getElementById('play-charge-touch');
    this.出招按钮 = document.getElementById('play-strike');
    this.结算按钮 = document.getElementById('play-finish');
    this.放弃按钮 = document.getElementById('play-abort');
    this.计量条 = document.getElementById('play-meter');
    this.充能条 = document.getElementById('play-charge');
    this.按键处理 = event => this.处理按下(event);
    意图.注册上下文(() => (this.界面类型 || this.玩法 ? ['玩法'] : []));
    this.按键松开处理 = event => this.处理松开(event);
    this.指针处理 = event => this.处理指针(event, true);
    this.指针松开处理 = event => this.处理指针(event, false);
    this.刷新处理 = () => this.刷新();
    this.快照处理 = event => { this.原始自身 = event.detail?.self ?? null; this.刷新(); };
    this.结果处理 = event => this.播报结果(event.detail);
    this.成就拒绝处理 = event => this.成就结算失败(event.detail);
    this.触屏处理 = event => this.处理触屏(event);
    this.触屏蓄力开始 = event => this.触屏开始(event);
    this.触屏蓄力结束 = event => this.触屏结束(event);
    this.结算点击 = () => this.结算();
    this.放弃点击 = () => this.放弃();
    this.成就面板开关 = () => this.成就.切换();
    this.动画 = now => this.处理帧(now);
    this.帧循环 = () => this.步进();
    window.addEventListener('keydown', this.按键处理, true);
    window.addEventListener('keyup', this.按键松开处理, true);
    window.addEventListener('pointerdown', this.指针处理, true);
    window.addEventListener('pointerup', this.指针松开处理, true);
    window.addEventListener('leonida:location', this.刷新处理);
    window.addEventListener('leonida:world-snapshot', this.快照处理);
    window.addEventListener('leonida:world-action', this.触屏处理);
    window.addEventListener('leonida:world-event', this.结果处理);
    window.addEventListener('leonida:action-rejected', this.成就拒绝处理);
    window.addEventListener('leonida:achievement-panel', this.成就面板开关);
    this.绑定蓄力按钮(this.触屏按钮);
    this.绑定蓄力按钮(this.出招按钮);
    this.结算按钮?.addEventListener('click', this.结算点击);
    this.放弃按钮?.addEventListener('click', this.放弃点击);
    this.定时器 = window.setInterval(this.刷新处理, 200);
    this.刷新();
  }

  挑战挂载() {
    if (!document.body) return;
    this.挑战.挂载(document.body);
    this.挑战.设置(null, null);
  }

  成就挂载() {
    if (!document.body) return;
    this.成就.挂载(document.body);
    this.成就.设置(取成就状态());
    this.成就角标?.挂载(document.body);
  }

  领取成就(id, 奖励) {
    if (!奖励 || typeof 奖励 !== 'object') return false;
    const 客户端 = this.取客户端();
    if (typeof 客户端?.发送动作 !== 'function') return false;
    客户端.发送动作('achievement:claim', { id });
    return true;
  }

  成就结算成功(载荷) {
    const id = String(载荷?.id ?? '');
    if (!id) return;
    成就实例.领取(id);
    this.成就.设置(取成就状态());
    this.成就.结算结果(id, true);
  }

  成就结算失败(详情) {
    if (!详情 || 详情.action !== 'achievement:claim') return;
    this.成就.结算失败();
  }

  销毁() {
    window.removeEventListener('keydown', this.按键处理, true);
    window.removeEventListener('keyup', this.按键松开处理, true);
    window.removeEventListener('pointerdown', this.指针处理, true);
    window.removeEventListener('pointerup', this.指针松开处理, true);
    window.removeEventListener('leonida:location', this.刷新处理);
    window.removeEventListener('leonida:world-snapshot', this.快照处理);
    window.removeEventListener('leonida:world-action', this.触屏处理);
    window.removeEventListener('leonida:world-event', this.结果处理);
    window.removeEventListener('leonida:action-rejected', this.成就拒绝处理);
    window.removeEventListener('leonida:achievement-panel', this.成就面板开关);
    this.结算按钮?.removeEventListener('click', this.结算点击);
    this.放弃按钮?.removeEventListener('click', this.放弃点击);
    window.clearInterval(this.定时器);
    window.clearInterval(this.帧循环定时器);
    if (this.帧编号) cancelAnimationFrame(this.帧编号);
    this.帧编号 = 0;
    this.台球.关闭();
    this.高尔夫.关闭();
    this.竞速.关闭();
    this.挑战.关闭();
    this.成就.关闭();
    this.成就角标?.销毁();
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
      try { event.currentTarget.setPointerCapture(event.pointerId); } catch (错误) { 记录静默异常('输入', '指针捕获失败', 错误, { 频控: 300 }); }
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

  手机面板可见() {
    const 手机 = document.getElementById('phone-system');
    return Boolean(手机) && !手机.classList.contains('hidden');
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

  可登车优先() {
    if (this.挑战.可见()) return false;
    if (!this.界面可交互()) return false;
    this.读取位置();
    return 可登车优先({
      位置: this.位置,
      实体们: this.取客户端()?.快照?.entities,
      抢劫: this.抢劫,
      载具: this.载具,
      模式: this.控制器?.activeMode ?? null,
      在室内: this.室内中()
    });
  }

  室内中() {
    const 室内 = globalThis.__game?.室内;
    return Boolean(室内 && typeof 室内.在室内 === 'function' && 室内.在室内());
  }

  可开始() {
    return Boolean(this.最近场地) && !this.抢劫 && !this.载具 && !this.可登车优先() && this.控制器?.activeMode === 'person' && this.界面可交互() && !this.挑战.可见();
  }

  刷新() {
    this.读取位置();
    this.同步状态();
    this.同步挑战();
    this.同步原始玩法();
    const 可交互 = this.界面可交互();
    const 类型 = this.原始玩法 ? 玩法界面类型(this.原始玩法) : null;
    this.更新状态条(类型, this.原始玩法);
    if (类型) {
      this.进入引擎界面(类型, this.原始玩法);
      this.设置提示(null);
      this.最近场地 = null;
      this.提示来源 = '';
      this.触屏动作 = null;
      return;
    }
    this.关闭引擎界面();
    if (this.玩法 && 实时玩法类型.has(this.玩法.类型)) {
      this.发布界面(null);
      this.停止蓄力(false);
      if (this.计量条) this.计量条.classList.add('hidden');
      if (this.触屏按钮) this.触屏按钮.hidden = true;
      if (this.出招按钮) this.出招按钮.disabled = true;
      const 提示 = 实时玩法提示[this.玩法.类型];
      this.设置提示({ 文本: 取文本或(提示.键, 提示.文本), 按键: 世界交互按键.交互, 优先级: 20 });
      this.提示来源 = '玩法';
      this.触屏动作 = this.玩法.类型 === '钓鱼' ? () => this.拉线() : null;
      this.最近场地 = null;
      return;
    }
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
        this.触屏按钮.textContent = 取文本('玩法.提交');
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
    if (this.可开始()) {
      const 名称 = 玩法名称(this.最近场地.定义);
      const 提示文本 = `${取文本('玩法.开始', 当前按键占位符())}${名称}`;
      this.设置提示({ 文本: 提示文本, 按键: 世界交互按键.交互, 优先级: 20 });
      this.提示来源 = '玩法';
      this.触屏动作 = () => this.开始玩法(this.最近场地);
    } else {
      this.设置提示(null);
      this.提示来源 = '';
      this.触屏动作 = null;
    }
  }

  同步原始玩法() {
    const 原始 = this.原始自身;
    const 玩法 = 原始 && typeof 原始.玩法 === 'object' ? 原始.玩法 : null;
    this.原始玩法 = 玩法;
    if (!玩法) { this.玩法签名 = ''; return; }
    this.玩法签名 = JSON.stringify(玩法);
  }

  播报结果(事件) {
    if (!事件) return;
    if (事件.type === 'achievement:claimed') { this.成就结算成功(事件.payload); return; }
    if (事件.type !== 'play:finished') return;
    const 文案 = 结果文案(事件.payload);
    if (!文案) return;
    显示结果卡(文案.标题, 文案.行);
  }

  同步挑战() {
    this.成就?.设置(取成就状态());
    const 客户端 = this.取客户端();
    const 原始 = 客户端?.挑战状态?.();
    if (!原始) return;
    const 状态 = { 挑战完成: Array.isArray(原始.挑战完成) ? 原始.挑战完成 : [], 金牌: Array.isArray(原始.金牌) ? 原始.金牌 : [], 奖励已发: [] };
    this.挑战.设置(状态, 客户端?.篮筐进度?.() ?? null, 取完成度快照({
      任务列表: () => 客户端?.任务列表?.() ?? [],
      挑战状态: () => 原始,
      收藏列表: () => 客户端?.收藏列表?.() ?? []
    }));
  }

  更新状态条(类型, 快照) {
    const 容器 = this.状态条容器 || 取状态条容器();
    this.状态条容器 = 容器;
    if (类型 === '台球') 渲染状态条(容器, 台球状态条(快照));
    else if (类型 === '高尔夫') 渲染状态条(容器, 高尔夫状态条(快照));
    else if (类型 === '竞速') 渲染状态条(容器, 竞速状态条(快照));
    else if (快照 && 快照.类型 === '射击靶') 渲染状态条(容器, 射击靶状态条(快照));
    else if (快照 && 快照.类型 === '无人机') 渲染状态条(容器, 无人机状态条(快照));
    else if (快照 && 快照.类型 === '钓鱼') 渲染状态条(容器, 钓鱼状态条(快照));
    else if (this.挑战.可见()) {
      const 状态 = this.取客户端()?.挑战状态?.() ?? null;
      const 定义 = 挑战注册表.find(项 => !状态?.挑战完成?.includes(项.id)) ?? 挑战注册表[0] ?? null;
      渲染状态条(容器, 挑战状态条(定义, Boolean(定义 && 状态?.挑战完成?.includes(定义.id)), null));
    }
    else if (this.控制器?.activeMode === 'basketball') 渲染状态条(容器, 篮筐状态条(this.取客户端()?.篮筐进度?.() ?? null));
    else 渲染状态条(容器, null);
  }

  进入引擎界面(类型, 快照) {
    if (this.界面类型 === 类型) {
      if (this.已渲染签名 !== this.玩法签名) {
        this.已渲染签名 = this.玩法签名;
        this.更新引擎界面(类型, 快照);
      }
      return;
    }
    this.关闭引擎界面();
    const 容器 = document.body;
    if (!容器) return;
    if (类型 === '台球') this.台球.打开(容器);
    else if (类型 === '高尔夫') this.高尔夫.打开(容器);
    else if (类型 === '电子游戏') {
      this.电子游戏.打开(容器, {
        输入: (移动, 开火) => this.取客户端()?.发送动作?.('play:arcade', { x: 移动, fire: 开火 }),
        结算: () => this.结算(),
        放弃: () => this.放弃()
      });
    } else this.竞速.打开(容器);
    this.界面类型 = 类型;
    this.已渲染签名 = this.玩法签名;
    this.启动帧循环();
    this.更新引擎界面(类型, 快照);
  }

  更新引擎界面(类型, 快照) {
    if (类型 === '台球') this.台球.更新(快照);
    else if (类型 === '高尔夫') this.高尔夫.更新(快照);
    else if (类型 === '电子游戏') this.电子游戏.更新(快照);
    else this.竞速.更新(快照);
  }

  关闭引擎界面() {
    if (this.界面类型 === '台球') this.台球.关闭();
    else if (this.界面类型 === '高尔夫') this.高尔夫.关闭();
    else if (this.界面类型 === '电子游戏') this.电子游戏.关闭();
    else if (this.界面类型 === '竞速') this.竞速.关闭();
    if (this.界面类型) {
      this.界面类型 = null;
      this.已渲染签名 = '';
      window.clearInterval(this.帧循环定时器);
      this.帧循环定时器 = 0;
    }
  }

  启动帧循环() {
    if (this.帧循环定时器) return;
    this.帧循环定时器 = window.setInterval(this.帧循环, 33);
  }

  步进() {
    if (!this.界面类型) return;
    const 增量 = 33;
    if (this.界面类型 === '台球') this.台球.蓄力推进(增量);
    else if (this.界面类型 === '高尔夫') this.高尔夫.蓄力推进(增量);
  }

  处理指针(event, 按下) {
    const 动作 = 意图.命中动作(event);
    if (!动作) return;
    if (意图.是交互动作(动作) && this.触屏动作) return;
    if (按下) this.处理按下(event);
    else this.处理松开(event);
  }

  处理按下(event) {
    if (输入中(event)) return;
    if (意图.是按下(event, '挑战面板') && !this.界面类型 && !this.手机面板可见()) {
      event.preventDefault();
      event.stopImmediatePropagation();
      this.挑战.切换();
      return;
    }
    if (event.code === 'Escape' && this.挑战.可见()) {
      event.preventDefault();
      event.stopImmediatePropagation();
      this.挑战.关闭();
      return;
    }
    if (!this.界面可交互()) return;
    if (this.界面类型) {
      this.引擎按键按下(event);
      return;
    }
    if (this.玩法) {
      if (this.玩法.类型 === '钓鱼') {
        if (意图.是(event, '交互') || 意图.是(event, '战斗交互') || 意图.是(event, '玩法提交')) {
          event.preventDefault();
          event.stopImmediatePropagation();
          this.拉线();
        } else if (意图.是(event, '玩法结算')) {
          event.preventDefault();
          event.stopImmediatePropagation();
          this.结算();
        } else if (意图.是(event, '玩法放弃')) {
          event.preventDefault();
          event.stopImmediatePropagation();
          this.放弃();
        }
        return;
      }
      if (this.玩法.类型 === '射击靶' || this.玩法.类型 === '无人机') {
        if (意图.是(event, '玩法结算')) {
          event.preventDefault();
          event.stopImmediatePropagation();
          this.结算();
        } else if (意图.是(event, '玩法放弃')) {
          event.preventDefault();
          event.stopImmediatePropagation();
          this.放弃();
        }
        return;
      }
      if (意图.是(event, '玩法提交') || 意图.是(event, '交互') || 意图.是(event, '战斗交互')) {
        if (event.repeat) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        this.开始蓄力();
        return;
      }
      if (意图.是(event, '玩法结算')) {
        event.preventDefault();
        event.stopImmediatePropagation();
        this.结算();
        return;
      }
      if (意图.是(event, '玩法放弃')) {
        event.preventDefault();
        event.stopImmediatePropagation();
        this.放弃();
      }
      return;
    }
    if ((!意图.是按下(event, '交互') && !意图.是按下(event, '战斗交互')) || !this.可开始()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    this.开始玩法(this.最近场地);
  }

  引擎按键按下(event) {
    if (typeof event.code !== 'string') return;
    const 键 = event.code;
    if (意图.是(event, '玩法放弃')) {
      event.preventDefault();
      event.stopImmediatePropagation();
      this.放弃();
      return;
    }
    if (this.界面类型 === '台球') {
      if (方向键.左.includes(键)) { event.preventDefault(); event.stopImmediatePropagation(); this.台球.调整角度(-0.05); return; }
      if (方向键.右.includes(键)) { event.preventDefault(); event.stopImmediatePropagation(); this.台球.调整角度(0.05); return; }
      if (意图.是(event, '玩法提交')) {
        if (event.repeat) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        if (this.台球.是否放置模式()) this.台球.处理点击();
        else this.台球.开始蓄力();
      }
      return;
    }
    if (this.界面类型 === '电子游戏') {
      if (意图.是(event, '玩法结算')) {
        event.preventDefault();
        event.stopImmediatePropagation();
        this.结算();
        return;
      }
      const 消耗 = this.电子游戏.按键按下(键, 方向键.左, 方向键.右, [世界交互按键.玩法提交, 世界交互按键.交互]);
      if (消耗) {
        event.preventDefault();
        event.stopImmediatePropagation();
        this.电子游戏.发送输入();
      }
      return;
    }
    if (this.界面类型 === '高尔夫') {
      if (方向键.左.includes(键)) { event.preventDefault(); event.stopImmediatePropagation(); this.高尔夫.调整角度(-0.03); return; }
      if (方向键.右.includes(键)) { event.preventDefault(); event.stopImmediatePropagation(); this.高尔夫.调整角度(0.03); return; }
      const 杆号 = ['快捷栏1', '快捷栏2', '快捷栏3', '快捷栏4'].findIndex((动作) => 动作键(动作).includes(键));
      if (杆号 >= 0) {
        event.preventDefault();
        event.stopImmediatePropagation();
        this.高尔夫.设杆(['木杆', '铁杆', '挖起杆', '推杆'][杆号]);
        return;
      }
      if (意图.是(event, '玩法提交')) {
        if (event.repeat) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        this.高尔夫.开始蓄力();
      }
      return;
    }
  }

  处理松开(event) {
    if (this.界面类型 === '台球') {
      if (!意图.是(event, '玩法提交')) return;
      const 结果 = this.台球.松开蓄力();
      if (!结果) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      this.台球.动作.击球?.(结果.角度, 结果.力度);
      return;
    }
    if (this.界面类型 === '高尔夫') {
      if (!意图.是(event, '玩法提交')) return;
      const 结果 = this.高尔夫.松开蓄力();
      if (!结果) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      this.高尔夫.动作.击球?.(结果.角度, 结果.力度, 结果.杆);
      return;
    }
    if (this.界面类型 === '电子游戏') {
      if (typeof event.code !== 'string') return;
      if (this.电子游戏.按键松开(event.code, 方向键.左, 方向键.右, [世界交互按键.玩法提交, 世界交互按键.交互])) {
        event.preventDefault();
        event.stopImmediatePropagation();
        this.电子游戏.发送输入();
      }
      return;
    }
    if (!this.玩法 || !this.蓄力中) return;
    if (!意图.是(event, '玩法提交') && !意图.是(event, '交互') && !意图.是(event, '战斗交互')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    this.结束蓄力();
  }

  处理触屏(event) {
    if (event.detail?.来源 !== this.提示来源 || !this.触屏动作) return;
    this.触屏动作();
  }

  拉线() {
    if (!this.玩法 || this.玩法.类型 !== '钓鱼') return;
    const 现在 = performance.now();
    if (现在 - this.上次拉线 < 拉线间隔毫秒) return;
    this.上次拉线 = 现在;
    this.取客户端()?.提交玩法?.(拉线力度);
  }

  开始玩法(场地) {
    if (!场地) return;
    this.取客户端()?.开始玩法?.(场地.定义.id, 场地.场地.id);
  }

  结算() {
    if (!this.玩法 && !this.界面类型) return;
    this.取客户端()?.结算玩法?.();
  }

  放弃() {
    if (!this.玩法 && !this.界面类型) return;
    this.取客户端()?.放弃玩法?.();
  }

  开始蓄力() {
    if (this.界面类型 === '台球') { this.台球.开始蓄力(); return; }
    if (this.界面类型 === '高尔夫') { this.高尔夫.开始蓄力(); return; }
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
