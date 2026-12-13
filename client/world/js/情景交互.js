import { 取文本 } from '../../locales/index.js';
import { 动作键, 按键显示名 } from '../../input/绑定.js';
import { 选取锁定目标, 生成选项, 结算情景, 默认锁定参数 } from '../../../shared/domain/情景交互领域.js';
import { 商店表, 商店顺序, 店内距离 } from '../../../shared/domain/商店实体.js';
import { 情境交互提示 } from '../../ui/情境交互提示.js';
import { 世界飘字 } from './世界飘字.js';

const 收集半径 = 默认锁定参数.最大距离 + 4;
const 刷新毫秒 = 90;
const 恐慌起始秒 = 0;
const 恐慌结束秒 = 1e9;
const 阻塞节点 = ['phone-system', 'fullmap-modal', 'pause-panel', 'settings-panel', 'tutorial-panel', 'social-panel', 'heist-panel', 'wardrobe-panel'];
const 槽按键动作 = Object.freeze({
  平静: '情境平静',
  敌对: '情境敌对',
  额外: '情境额外'
});

let 恐慌编号 = 0;

const 标点键名 = Object.freeze({ Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Minus: '-', Equal: '=' });

function 取有限数(值) {
  const 数 = Number(值);
  return Number.isFinite(数) ? 数 : 0;
}

function 节点可见(编号) {
  const 节点 = document.getElementById(编号);
  return Boolean(节点) && !节点.hidden && !节点.classList.contains('hidden');
}

export class 情景交互 {
  constructor(控制器) {
    this.控制器 = 控制器;
    this.提示 = new 情境交互提示();
    this.锁定中 = false;
    this.目标 = null;
    this.选项 = Object.freeze([]);
    this.上次刷新 = 0;
    this.上次无目标提示 = 0;
    this.手柄锁定 = false;
    this.手柄上次 = { 0: false, 2: false, 3: false };
    this.帧 = 0;
    this.按键按下 = 事件 => this.处理按下(事件);
    this.按键松开 = 事件 => this.处理松开(事件);
    this.失焦 = () => this.解除();
    window.addEventListener('keydown', this.按键按下, true);
    window.addEventListener('keyup', this.按键松开, true);
    window.addEventListener('blur', this.失焦);
    const 每帧 = 现在 => {
      this.帧 = window.requestAnimationFrame(每帧);
      this.推进(现在);
    };
    this.帧 = window.requestAnimationFrame(每帧);
  }

  销毁() {
    window.removeEventListener('keydown', this.按键按下, true);
    window.removeEventListener('keyup', this.按键松开, true);
    window.removeEventListener('blur', this.失焦);
    window.cancelAnimationFrame(this.帧);
    this.提示.销毁();
    this.锁定中 = false;
    this.目标 = null;
  }

  取世界() {
    return window.__leonidaWorld ?? null;
  }

  取自己() {
    const 实体 = this.控制器?.getActiveEntity?.();
    const 位置 = 实体?.position;
    if (!位置 || !Number.isFinite(Number(位置.x)) || !Number.isFinite(Number(位置.z))) return null;
    const 视角 = Number(this.控制器?.取移动基准偏航?.(取有限数(实体.heading)));
    return { x: Number(位置.x), z: Number(位置.z), 朝向: Number.isFinite(视角) ? 视角 : 取有限数(实体.heading) };
  }

  界面可交互() {
    if (!document.body || document.body.classList.contains('game-paused')) return false;
    if (this.控制器?.activeMode !== 'person') return false;
    for (const 编号 of ['entry-screen', 'auth-screen', ...阻塞节点]) if (节点可见(编号)) return false;
    return true;
  }

  槽按键(码) {
    for (const [槽, 动作] of Object.entries(槽按键动作)) {
      if (动作键(动作).includes(码)) return 槽;
    }
    return null;
  }

  处理按下(事件) {
    if (事件.repeat) return;
    if (动作键('情境锁定').includes(事件.code)) {
      if (!this.界面可交互()) return;
      this.锁定中 = true;
      this.上次刷新 = 0;
      return;
    }
    if (!this.锁定中) return;
    const 槽 = this.槽按键(事件.code);
    if (!槽) return;
    事件.preventDefault();
    事件.stopImmediatePropagation();
    this.执行(槽);
  }

  处理松开(事件) {
    if (!动作键('情境锁定').includes(事件.code)) return;
    this.解除();
  }

  解除() {
    this.锁定中 = false;
    this.目标 = null;
    this.选项 = Object.freeze([]);
    this.提示.隐藏();
  }

  推进(现在) {
    this.同步手柄();
    if (!this.锁定中) return;
    if (!this.界面可交互()) {
      this.解除();
      return;
    }
    if (现在 - this.上次刷新 < 刷新毫秒) return;
    this.上次刷新 = 现在;
    const 自己 = this.取自己();
    if (!自己) {
      this.解除();
      return;
    }
    const 目标 = 选取锁定目标(this.收集目标(自己), 自己);
    if (!目标) {
      if (this.目标) this.提示.隐藏();
      this.目标 = null;
      this.选项 = Object.freeze([]);
      if (现在 - this.上次无目标提示 > 1800) {
        this.上次无目标提示 = 现在;
        世界飘字(取文本('情境.提示.锁定无目标'));
      }
      return;
    }
    const 世界 = this.取世界();
    this.目标 = 目标;
    this.选项 = 生成选项(目标, { 持械: this.有武器(), 已组队: 世界?.队伍状态快照?.() === 'formed' });
    this.提示.显示({ 目标, 距离米: 目标.距离, 选项: this.选项, 键帽: this.键帽() });
  }

  键帽() {
    const 显示 = 动作 => {
      const 键 = 动作键(动作);
      if (键.length === 0) return '';
      return 标点键名[键[0]] ?? 按键显示名(键[0]);
    };
    return { 平静: 显示('情境平静'), 敌对: 显示('情境敌对'), 额外: 显示('情境额外') };
  }

  同步手柄() {
    const 手柄们 = navigator.getGamepads ? navigator.getGamepads() : [];
    let 手柄 = null;
    for (const 项 of 手柄们 ?? []) {
      if (项 && 项.connected && 项.mapping === 'standard') { 手柄 = 项; break; }
    }
    if (!手柄) {
      if (this.手柄锁定) {
        this.手柄锁定 = false;
        this.解除();
      }
      return;
    }
    const 扳机 = 手柄.buttons?.[6];
    const 按下 = Boolean(扳机) && (扳机.pressed === true || 取有限数(扳机.value) > 0.5);
    if (按下 && !this.手柄锁定 && this.界面可交互()) {
      this.锁定中 = true;
      this.上次刷新 = 0;
    }
    if (!按下 && this.手柄锁定) this.解除();
    this.手柄锁定 = 按下;
    if (!this.锁定中) return;
    const 槽表 = [[0, '平静'], [2, '敌对'], [3, '额外']];
    for (const [编号, 槽] of 槽表) {
      const 当前 = 手柄.buttons?.[编号]?.pressed === true;
      if (当前 && !this.手柄上次[编号]) this.执行(槽);
      this.手柄上次[编号] = 当前;
    }
  }

  有武器() {
    const 武器 = this.取世界()?.玩家武器?.();
    return typeof 武器 === 'string' && 武器.length > 0 && 武器 !== 'fists';
  }

  收集目标(自己) {
    const 目标们 = [];
    const 行人 = window.__game?.trafficSystem?.peds ?? [];
    for (const p of 行人) {
      if (!p || p.placed !== true || p.fall) continue;
      const 距离 = Math.hypot(取有限数(p.x) - 自己.x, 取有限数(p.z) - 自己.z);
      if (!(距离 <= 收集半径)) continue;
      目标们.push({ id: `ped:${p.index}`, 类别: '路人', 名称键: '情境.名称.路人', 位置: { x: 取有限数(p.x), z: 取有限数(p.z) }, 恐慌中: 取有限数(p.恐慌事件) > 0 });
    }
    const 世界 = this.取世界();
    for (const 动物 of 世界?.动物列表?.() ?? []) {
      if (!动物 || !Number.isFinite(Number(动物.x)) || !Number.isFinite(Number(动物.z))) continue;
      目标们.push({ id: `animal:${动物.id}`, 服务id: 动物.id, 类别: '动物', 名称键: 动物.名称键 || '情境.名称.动物', 位置: { x: Number(动物.x), z: Number(动物.z) }, 可抚摸: 动物.可抚摸 === true });
    }
    const 自己id = String(window.__leonidaWorld?.快照?.self?.id ?? '');
    for (const 玩家 of window.__leonidaLatestPlayers ?? []) {
      if (!玩家 || typeof 玩家.id !== 'string' || 玩家.id === 自己id) continue;
      const 位置 = 玩家.position;
      if (!位置 || !Number.isFinite(Number(位置.x)) || !Number.isFinite(Number(位置.z))) continue;
      目标们.push({ id: `player:${玩家.id}`, 服务id: 玩家.id, 类别: '同伴', 名称键: '情境.名称.同伴', 显示名: typeof 玩家.displayName === 'string' ? 玩家.displayName : undefined, 位置: { x: Number(位置.x), z: Number(位置.z) } });
    }
    const 警察们 = 世界?.附近警察?.() ?? [];
    for (const [编号, 警] of 警察们.entries()) {
      if (!警 || !Number.isFinite(Number(警.x)) || !Number.isFinite(Number(警.z))) continue;
      目标们.push({ id: `police:${编号}`, 类别: '警察', 名称键: '情境.名称.警察', 位置: { x: Number(警.x), z: Number(警.z) } });
    }
    for (const 店面id of 商店顺序) {
      const 店 = 商店表[店面id];
      if (!店) continue;
      if (店内距离(店, 自己) > 店.radius * 2.2) continue;
      目标们.push({ id: `shop:${店面id}`, 类别: '店员', 名称键: 店.titleKey, 位置: { x: 店.x, z: 店.z }, 店面id });
    }
    if (目标们.length > 0) return 目标们;
    for (const 实体 of 世界?.快照?.entities ?? []) {
      if (!实体 || 实体.kind !== 'vehicle' || typeof 实体.id !== 'string') continue;
      const 位置 = 实体.position;
      if (!位置 || !Number.isFinite(Number(位置.x)) || !Number.isFinite(Number(位置.z))) continue;
      目标们.push({ id: `vehicle:${实体.id}`, 类别: '载具', 名称键: '情境.名称.载具', 位置: { x: Number(位置.x), z: Number(位置.z) } });
    }
    for (const 车 of window.__game?.trafficSystem?.cars ?? []) {
      if (!车 || !Number.isFinite(Number(车.x)) || !Number.isFinite(Number(车.z))) continue;
      const 距离 = Math.hypot(Number(车.x) - 自己.x, Number(车.z) - 自己.z);
      if (!(距离 <= 收集半径)) continue;
      目标们.push({ id: `traffic:${车.slot ?? 0}`, 类别: '载具', 名称键: '情境.名称.载具', 位置: { x: Number(车.x), z: Number(车.z) } });
    }
    return 目标们;
  }

  执行(槽) {
    const 选项 = this.选项.find(项 => 项.槽 === 槽);
    if (!选项) return;
    if (!选项.动作 || !选项.可用) {
      if (选项.原因键) 世界飘字(取文本(选项.原因键));
      return;
    }
    const 目标 = this.目标;
    const 结算 = 结算情景(选项.动作, 目标, { 随机值: Math.random() });
    this.施加(结算, 目标);
  }

  施加(结算, 目标) {
    let 文案 = 取文本(结算.提示键);
    if (目标) {
      const 名称 = 目标.显示名 ?? 取文本(目标.名称键);
      文案 = 文案.replace('{名称}', 名称).replace('{商店}', 名称);
    }
    if (结算.效果 === '恐慌' || 结算.效果 === '回骂') {
      const 中心 = 目标?.位置 ?? this.取自己();
      if (中心) this.恐慌注入(中心, 结算.半径, 结算.持续秒);
    } else if (结算.效果 === '平静') {
      const 中心 = 目标?.位置 ?? this.取自己();
      if (中心) this.平息(中心, 结算.半径);
    }
    if (结算.服务端动作) this.发送服务端(结算.服务端动作);
    世界飘字(文案);
    window.dispatchEvent(new CustomEvent('leonida:情景交互', { detail: { 动作: 结算.动作, 效果: 结算.效果, 目标: 目标?.id ?? null } }));
  }

  发送服务端(动作) {
    const 世界 = this.取世界();
    if (!世界) return;
    try {
      if (动作.类型 === 'rob:start') {
        const 成功 = 世界.开始抢劫?.(动作.载荷.商店id) === true;
        if (!成功) 世界飘字(取文本('情境.结果.抢劫.失败'));
        return;
      }
      if (动作.类型 === 'animal:interact') {
        世界.动物互动?.(动作.载荷.动物id, 动作.载荷.互动);
        return;
      }
      if (动作.类型 === 'player:interact') {
        世界.发送动作?.('player:interact', { targetId: 动作.载荷.目标, action: 动作.载荷.动作 });
        return;
      }
      if (动作.类型 === 'room:leave') {
        世界.发送动作?.('room:leave');
      }
    } catch (错误) {
      console.error('情景交互_服务端动作失败', 动作.类型, 错误);
    }
  }

  取恐慌行人(中心, 半径) {
    const 行人 = window.__game?.trafficSystem?.peds ?? [];
    const 命中 = [];
    for (const p of 行人) {
      if (!p || p.placed !== true || p.fall) continue;
      if (Math.hypot(取有限数(p.x) - 中心.x, 取有限数(p.z) - 中心.z) > 半径) continue;
      命中.push(p);
    }
    return 命中;
  }

  恐慌注入(中心, 半径, 持续秒) {
    const 命中 = this.取恐慌行人(中心, 半径);
    if (命中.length === 0) return 0;
    恐慌编号 += 1;
    const 编号 = 恐慌编号;
    for (const p of 命中) {
      p.恐慌事件 = 编号;
      p.恐慌起始 = 恐慌起始秒;
      p.恐慌结束 = 恐慌结束秒;
      p.恐慌激活 = 0;
      p.恐慌X = 中心.x;
      p.恐慌Z = 中心.z;
      p.恐慌跳 = 0;
      p.恐慌传播到 = 0;
      p.恐慌折返At = 0;
      p.restTime = 恐慌起始秒;
      p.socialTime = 恐慌起始秒;
    }
    const 结束毫秒 = Math.max(600, 取有限数(持续秒) * 1000);
    window.setTimeout(() => this.平息(中心, 半径 + 4), 结束毫秒);
    return 命中.length;
  }

  平息(中心, 半径) {
    let 数 = 0;
    for (const p of this.取恐慌行人(中心, 半径)) {
      if (!(取有限数(p.恐慌事件) > 0)) continue;
      p.恐慌结束 = 0;
      p.恐慌激活 = 0;
      p.恐慌传播到 = 0;
      数 += 1;
    }
    return 数;
  }
}
