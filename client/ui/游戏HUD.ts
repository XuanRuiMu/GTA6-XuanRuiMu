import { 取文本 } from '../locales/index.js';
import { 篮球投篮上限 } from '../../shared/domain/篮球场地.js';
import { 罗盘可见半幅度, 导航到达半径米, 左右转阈值度, 掉头阈值度 } from '../../shared/domain/导航参数.js';
import { 发现注册表, 潜水参数 } from '../../shared/domain/潜水领域.js';
import { 任务目标HUD } from './任务目标HUD.js';
import { 世界交互按键, 当前交互键 } from '../world/js/按键配置.js';
import { 近战提示 } from '../world/js/按键配置.js';
import { 按键显示名 } from '../input/绑定.js';
import { 取绑定版本, 取当前绑定 } from '../input/绑定.js';
import { 动作键显示, 当前设备态 } from '../input/按键文案.js';
import { 读取触屏参数 } from '../input/输入参数.js';
import * as 意图 from '../input/意图.js';
import { 读取字幕设置, 字幕字号表, 字幕背景表, 读取通知偏好 } from './设置数据.js';
import { 读取可访问性偏好, 有效减少动效 } from '../../shared/domain/可访问性偏好.js';
import { 画质输入 } from './画质设置.js';
import type { 任务界面项 } from './任务界面.js';
import { 识别跟踪器, 识别标题键, 识别类别表 as 识别类别顺序, 规范化识别, 判定通缉星态, type 识别类别, type 通缉星态 as 领域通缉星态 } from '../../shared/domain/通缉领域.js';
import { 识别图标 } from './通缉识别图标.js';
import { 取载具铭牌 } from '../../shared/domain/载具铭牌.js';
import type { 资产明细 } from '../gameplay/资产桥.js';
import { 衣柜界面, 换装事件, 读取当前服装 } from './衣柜界面.js';
import { 取区域 } from '../../shared/domain/区域表.js';
import { 投递反馈, 归一化通知偏好, 默认通知偏好, 通知通道清单, 取反馈音效种类, 轻冲击适用, type 反馈类别, type 通知通道, type 反馈投递, type 通知偏好 } from '../../shared/domain/反馈编排.js';
import { 写本地, 读本地, 记录静默异常 } from '../../shared/domain/静默异常.js';
import { 世界飘字 } from '../world/js/世界飘字.js';

export type 游戏模式 = 'explore' | 'driving' | 'wanted' | 'flying' | 'diving' | 'basketball';

export type 脏写样式 = Record<string, unknown> | CSSStyleDeclaration | null;
export type 脏写节点 = {
  textContent?: string | null;
  style?: 脏写样式;
  classList?: { contains(类名: string): boolean; toggle(类名: string, 开?: boolean): unknown; add(类名: string): unknown; remove(类名: string): unknown } | null;
  setAttribute?(名: string, 值: string): unknown;
  getAttribute?(名: string): string | null;
};

export function 写文本(节点: 脏写节点 | null | undefined, 值: string): boolean {
  if (!节点 || 节点.textContent === 值) return false;
  节点.textContent = 值;
  return true;
}

export function 写样式(节点: 脏写节点 | null | undefined, 键: string, 值: string): boolean {
  const 样式 = 节点?.style as Record<string, unknown> | undefined;
  if (!样式 || 样式[键] === 值) return false;
  样式[键] = 值;
  return true;
}

export function 切类(节点: 脏写节点 | null | undefined, 类名: string, 开: boolean): boolean {
  const 表 = 节点?.classList;
  if (!表 || typeof 表.contains !== 'function' || 表.contains(类名) === 开) return false;
  表.toggle(类名, 开);
  return true;
}

export function 写属性(节点: 脏写节点 | null | undefined, 名: string, 值: string): boolean {
  if (!节点 || typeof 节点.getAttribute !== 'function' || typeof 节点.setAttribute !== 'function') return false;
  if (节点.getAttribute(名) === 值) return false;
  节点.setAttribute(名, 值);
  return true;
}

export function 护甲可见(护甲: unknown): boolean {
  const 值 = Number(护甲);
  return Number.isFinite(值) && 值 > 0;
}

export const 反馈层容器id: Readonly<Record<通知通道, string>> = Object.freeze({
  帮助文本: 'hud-help-card',
  滚动播报: 'hud-micro-list',
  弹出提示: 'hud-settlement-card',
  系统错误: 'game-toast'
});

export const 反馈层根id = 'hud-layers';

export const 分层最大条目 = 4;
export const 微列表最大条目 = 3;

export type 分层选项 = {
  世界点?: { x: number; y: number; z: number };
  配色?: string;
  强调?: boolean;
  图标?: string;
  副标题?: string;
  奖励?: string;
  说明?: string;
  联系人键?: string;
  应用?: string;
  应用参数?: string;
};

export type 分层视野 = { 偏好?: 通知偏好; 档位?: unknown; 减少动效?: boolean };

type 微列表留存 = { 节点: HTMLElement; 文本: string; 计数: number; 到: number; 退到: number; 退场: boolean };
type 帮助留存 = { 类别: 反馈类别; 文本: string; 说明: string; 图标: string; 时长: number; 到: number; 退到: number; 节点: HTMLElement | null };

export class 分层通知 {
  private 根: HTMLElement | null = null;
  private readonly 槽 = new Map<通知通道, HTMLElement>();
  private 手机横幅节点: HTMLElement | null = null;
  private 偏好: 通知偏好 = 默认通知偏好;
  private 档位: unknown = 'medium';
  private 减少动效 = false;
  private readonly 微列表 = new Map<string, 微列表留存>();
  private 微列表序号 = 0;
  private 帮助显示中: 帮助留存 | null = null;
  private readonly 帮助队列: 帮助留存[] = [];
  private 结算到 = 0;
  private 结算退到 = 0;
  private 系统条到 = 0;
  private 手机横幅到 = 0;
  private 手机横幅退到 = 0;
  private 脉冲到 = 0;

  设置视野(视野: 分层视野): void {
    if (视野.偏好) this.偏好 = 归一化通知偏好(视野.偏好);
    if (视野.档位 !== undefined) this.档位 = 视野.档位;
    if (视野.减少动效 !== undefined) this.减少动效 = 视野.减少动效 === true;
  }

  允许滚动播报(): boolean {
    return this.偏好.滚动播报;
  }

  挂载(): HTMLElement | null {
    if (typeof document === 'undefined' || !document.body) return null;
    if (this.根 && this.根.isConnected) return this.根;
    const 既有 = document.getElementById(反馈层根id);
    const 根 = 既有 ?? document.createElement('div');
    if (!既有) {
      根.id = 反馈层根id;
      document.body.appendChild(根);
    }
    this.根 = 根;
    for (const 通道 of 通知通道清单) {
      const 编号 = 反馈层容器(通道);
      const 节点 = document.getElementById(编号);
      if (节点) this.槽.set(通道, 节点);
    }
    this.手机横幅节点 = document.getElementById('hud-phone-banner');
    return 根;
  }

  显示(类别: 反馈类别, 文本: string, 选项: 分层选项 = {}, 现在?: number): 反馈投递 | null {
    const 投递 = 投递反馈({ 类别, 偏好: this.偏好, 档位: this.档位, 减少动效: this.减少动效 });
    if (!投递) return null;
    const 内容 = typeof 文本 === 'string' ? 文本 : '';
    this.挂载();
    const 时刻 = Number.isFinite(Number(现在)) ? Number(现在) : (typeof performance === 'undefined' ? Date.now() : performance.now());
    const 时长 = 投递.载体时长毫秒 > 0 ? 投递.载体时长毫秒 : 2400;
    if (投递.载体 === '世界锚定') this.显示世界锚定(投递, 内容, 选项, 时长);
    else if (投递.载体 === '帮助卡') this.显示帮助卡(投递, 内容, 选项, 时刻, 时长);
    else if (投递.载体 === '手机横幅') this.显示手机横幅(内容, 选项, 时刻, 时长);
    else if (投递.载体 === '结算卡') this.显示结算卡(内容, 选项, 时刻, 时长);
    else if (投递.载体 === '系统通知条') this.显示系统条(内容, 时刻, 时长);
    else if (投递.载体 === '小地图脉冲') this.显示小地图脉冲(时刻, 时长);
    else if (投递.载体 === '右上微列表') this.显示微列表(投递, 类别, 内容, 时刻, 时长);
    return 投递;
  }

  private 显示世界锚定(投递: 反馈投递, 内容: string, 选项: 分层选项, 时长: number): void {
    if (!内容) return;
    const 点 = 选项.世界点;
    if (!点 || ![点.x, 点.y, 点.z].every(Number.isFinite)) return;
    const 强调 = 选项.强调 ?? 投递.字体层级 >= 4;
    世界飘字(内容, {
      世界点: 点,
      配色: 选项.配色 ?? 投递.配色,
      强调,
      时长毫秒: 时长,
      图标: 选项.图标
    });
  }

  private 显示帮助卡(投递: 反馈投递, 内容: string, 选项: 分层选项, 时刻: number, 时长: number): void {
    if (!内容) return;
    const 条目: 帮助留存 = {
      类别: 投递.类别,
      文本: 内容,
      说明: 选项.说明 ?? '',
      图标: 选项.图标 ?? '◈',
      时长,
      到: 时刻 + 时长,
      退到: 时刻 + 时长 + 200,
      节点: null
    };
    if (this.帮助显示中) {
      this.帮助队列.push(条目);
      if (this.帮助队列.length > 分层最大条目) this.帮助队列.shift();
      return;
    }
    this.渲染帮助条目(条目);
  }

  private 渲染帮助条目(条目: 帮助留存): void {
    const 槽 = this.槽.get('帮助文本');
    if (!槽) return;
    const 节点 = document.createElement('div');
    节点.className = 'hud-help-item';
    节点.dataset.类别 = 条目.类别;
    const 图标 = document.createElement('span');
    图标.className = 'hud-help-icon';
    图标.textContent = 条目.图标;
    const 体 = document.createElement('div');
    体.className = 'hud-help-body';
    const 标题 = document.createElement('div');
    标题.className = 'hud-help-title';
    标题.textContent = 条目.文本;
    体.appendChild(标题);
    if (条目.说明) {
      const 说明 = document.createElement('div');
      说明.className = 'hud-help-desc';
      说明.textContent = 条目.说明;
      体.appendChild(说明);
    }
    节点.append(图标, 体);
    槽.replaceChildren(节点);
    条目.节点 = 节点;
    this.帮助显示中 = 条目;
  }

  private 显示微列表(投递: 反馈投递, 类别: 反馈类别, 内容: string, 时刻: number, 时长: number): void {
    if (!内容) return;
    const 槽 = this.槽.get('滚动播报');
    if (!槽) return;
    const 到 = 时刻 + 时长;
    const 合并键 = `${类别}\u0000${内容}`;
    const 已有 = 投递.堆叠 === '独立槽' ? undefined : this.微列表.get(合并键);
    if (已有) {
      已有.计数 += 1;
      已有.文本 = 内容;
      已有.到 = 到;
      已有.退到 = 到 + 200;
      已有.退场 = false;
      写文本(已有.节点, `${内容} ×${已有.计数}`);
      切类(已有.节点, 'hud-layer-out', false);
      return;
    }
    if (槽.children.length >= 微列表最大条目) {
      const 最旧 = 槽.children[0] as HTMLElement | undefined;
      最旧?.remove();
      for (const [键, 留存] of this.微列表) if (留存.节点 === 最旧) this.微列表.delete(键);
    }
    const 节点 = document.createElement('div');
    节点.className = 'hud-micro-item';
    节点.dataset.类别 = 类别;
    节点.dataset.配色 = 投递.配色;
    节点.textContent = 投递.堆叠 === '独立槽' ? 内容 : `${内容} ×1`;
    槽.appendChild(节点);
    切类(槽, 'hidden', false);
    const 键 = 投递.堆叠 === '独立槽' ? `${合并键}\u0000${++this.微列表序号}` : 合并键;
    this.微列表.set(键, { 节点, 文本: 内容, 计数: 1, 到, 退到: 到 + 200, 退场: false });
  }

  private 显示结算卡(内容: string, 选项: 分层选项, 时刻: number, 时长: number): void {
    const 槽 = this.槽.get('弹出提示');
    if (!槽) return;
    this.结算到 = 时刻 + 时长;
    this.结算退到 = this.结算到 + 240;
    const 遮罩 = document.createElement('div');
    遮罩.className = 'hud-settlement-backdrop';
    const 卡 = document.createElement('div');
    卡.className = 'hud-settlement-card';
    const 标题 = document.createElement('div');
    标题.className = 'hud-settlement-title';
    标题.textContent = 内容;
    卡.appendChild(标题);
    const 副标题文本 = 选项.副标题 ?? '';
    if (副标题文本) {
      const 副标题 = document.createElement('div');
      副标题.className = 'hud-settlement-subtitle';
      副标题.textContent = 副标题文本;
      卡.appendChild(副标题);
    }
    const 奖励文本 = 选项.奖励 ?? '';
    if (奖励文本) {
      const 奖励 = document.createElement('div');
      奖励.className = 'hud-settlement-reward';
      奖励.textContent = 奖励文本;
      卡.appendChild(奖励);
    }
    槽.replaceChildren(遮罩, 卡);
    切类(槽, '可见', true);
  }

  private 显示系统条(内容: string, 时刻: number, 时长: number): void {
    if (!this.偏好.滚动播报) return;
    const 槽 = this.槽.get('系统错误');
    if (!槽 || !内容) return;
    写文本(槽, 内容);
    切类(槽, 'hidden', false);
    this.系统条到 = 时刻 + 时长;
  }

  private 显示小地图脉冲(时刻: number, 时长: number): void {
    const 脉冲 = typeof document === 'undefined' ? null : document.getElementById('minimap-pulse');
    if (脉冲) {
      脉冲.classList.remove('is-pulse');
      void 脉冲.getBoundingClientRect?.();
      脉冲.classList.add('is-pulse');
    }
    this.脉冲到 = 时刻 + 时长;
  }

  private 显示手机横幅(内容: string, 选项: 分层选项, 时刻: number, 时长: number): void {
    if (!内容) return;
    this.显示手机通知({ 联系人键: 选项.联系人键, 正文: 内容, 应用: 选项.应用, 应用参数: 选项.应用参数 }, 时刻, 时长);
  }

  显示手机通知(详情: { 编号?: string; 联系人键?: string; 正文键?: string; 正文?: string; 参数?: Record<string, string>; 应用?: string; 应用参数?: string }, 现在?: number, 时长?: number): void {
    const 节点 = this.手机横幅节点 ?? (typeof document === 'undefined' ? null : document.getElementById('hud-phone-banner'));
    if (!节点) return;
    const 时刻 = Number.isFinite(Number(现在)) ? Number(现在) : (typeof performance === 'undefined' ? Date.now() : performance.now());
    const 联系人 = 取文本(详情.联系人键 || '手机.短信.联系人.系统');
    const 正文 = typeof 详情.正文 === 'string' && 详情.正文 ? 详情.正文 : 取文本(详情.正文键 || '', 详情.参数 ?? {});
    节点.replaceChildren();
    const 图标 = document.createElement('span');
    图标.className = 'hud-phone-banner-icon';
    图标.textContent = '✉';
    const 体 = document.createElement('span');
    体.className = 'hud-phone-banner-body';
    const 名 = document.createElement('strong');
    名.className = 'hud-phone-banner-contact';
    名.textContent = 联系人;
    const 文 = document.createElement('span');
    文.className = 'hud-phone-banner-text';
    文.textContent = 正文;
    体.append(名, 文);
    节点.append(图标, 体);
    节点.dataset.应用 = 详情.应用 ?? 'messages';
    节点.dataset.应用参数 = 详情.应用参数 ?? '';
    节点.classList.add('可见');
    document.body.classList.add('phone-banner-on');
    const 持续 = Number.isFinite(Number(时长)) && Number(时长) > 0 ? Number(时长) : 3000;
    this.手机横幅到 = 时刻 + 持续;
    this.手机横幅退到 = this.手机横幅到 + 220;
  }

  每帧(现在?: number): void {
    const 时刻 = Number.isFinite(Number(现在)) ? Number(现在) : (typeof performance === 'undefined' ? Date.now() : performance.now());
    for (const [类别, 留存] of this.微列表) {
      if (!留存.退场 && 时刻 >= 留存.到) {
        留存.退场 = true;
        切类(留存.节点, 'hud-layer-out', true);
      }
      if (留存.退场 && 时刻 >= 留存.退到) {
        留存.节点.remove();
        this.微列表.delete(类别);
      }
    }
    const 微槽 = this.槽.get('滚动播报');
    if (微槽 && 微槽.children.length === 0) 切类(微槽, 'hidden', true);
    if (this.帮助显示中) {
      if (时刻 >= this.帮助显示中.到) 切类(this.帮助显示中.节点, 'hud-layer-out', true);
      if (时刻 >= this.帮助显示中.退到) {
        this.帮助显示中.节点?.remove();
        this.帮助显示中 = null;
        const 下一条 = this.帮助队列.shift();
        if (下一条) {
          下一条.到 = 时刻 + 下一条.时长;
          下一条.退到 = 下一条.到 + 200;
          this.渲染帮助条目(下一条);
        }
      }
    }
    if (this.结算到 && 时刻 >= this.结算到) {
      切类(this.槽.get('弹出提示'), '可见', false);
      this.结算到 = 0;
    }
    if (this.结算退到 && 时刻 >= this.结算退到) {
      this.槽.get('弹出提示')?.replaceChildren();
      this.结算退到 = 0;
    }
    if (this.系统条到 && 时刻 >= this.系统条到) {
      切类(this.槽.get('系统错误'), 'hidden', true);
      this.系统条到 = 0;
    }
    if (this.手机横幅到 && 时刻 >= this.手机横幅到) {
      this.手机横幅节点?.classList.remove('可见');
      if (typeof document !== 'undefined') document.body?.classList.remove('phone-banner-on');
      this.手机横幅到 = 0;
    }
    if (this.手机横幅退到 && 时刻 >= this.手机横幅退到) {
      this.手机横幅节点?.replaceChildren();
      this.手机横幅退到 = 0;
    }
    if (this.脉冲到 && 时刻 >= this.脉冲到) {
      const 脉冲 = typeof document === 'undefined' ? null : document.getElementById('minimap-pulse');
      脉冲?.classList.remove('is-pulse');
      this.脉冲到 = 0;
    }
  }

  清空(): void {
    for (const 留存 of this.微列表.values()) 留存.节点.remove();
    this.微列表.clear();
    this.帮助显示中?.节点?.remove();
    this.帮助显示中 = null;
    this.帮助队列.length = 0;
    this.槽.get('弹出提示')?.replaceChildren();
    this.槽.get('系统错误')?.classList.add('hidden');
    this.手机横幅节点?.classList.remove('可见');
    this.手机横幅节点?.replaceChildren();
    if (typeof document !== 'undefined') document.body?.classList.remove('phone-banner-on');
    this.结算到 = 0;
    this.结算退到 = 0;
    this.系统条到 = 0;
    this.手机横幅到 = 0;
    this.手机横幅退到 = 0;
    this.脉冲到 = 0;
  }

  销毁(): void {
    this.清空();
    this.槽.clear();
    this.根 = null;
    this.手机横幅节点 = null;
  }
}

export function 反馈层容器(通道: 通知通道): string {
  return 反馈层容器id[通道] ?? 反馈层容器id.系统错误;
}
type 武器槽 = { magazine?: unknown; reserve?: unknown };
export type 航点 = { x: number; z: number; name?: string };
type 界面状态 = {
  wantedLevel?: unknown;
  通缉状态?: unknown;
  wantedHeat?: unknown;
  weapons?: Record<string, 武器槽 | undefined>;
  weapon?: string;
  本地模式?: unknown;
  health?: unknown;
  armor?: unknown;
  体力?: unknown;
  focus?: unknown;
  altitude?: unknown;
  headingDeg?: unknown;
  positionX?: unknown;
  positionZ?: unknown;
  最近玩家?: unknown;
  vehicleId?: unknown;
  可登车?: unknown;
  可抢车?: unknown;
  速度?: unknown;
  篮球得分?: unknown;
  篮球剩余毫秒?: unknown;
  篮球进行中?: unknown;
  氧气?: unknown;
  水下发现?: unknown;
  cash?: unknown;
  bank?: unknown;
  通缉识别?: unknown;
  室内?: unknown;
  姿态?: { 瞄准?: unknown } | null;
  抢劫?: { 阶段?: unknown } | null;
  近战?: Record<string, unknown> | null;
  可处决?: unknown;
};

const 载具提示来源 = '载具';
const 玩家提示来源 = '玩家';
const 载具提示优先级 = 33;
const 离开载具提示最大速度 = 1.2;
const 玩家提示优先级 = 15;
const 近战提示来源 = '近战';
const 雷达场景键: Record<雷达场景, string> = { 步行: 'walk', 载具: 'driving', 飞行: 'flying', 水下: 'diving' };
const 雷达场景图标: Record<雷达场景, string> = { 步行: 'i-walk', 载具: 'i-car', 飞行: 'i-heli', 水下: 'i-eye' };
const 星星路径 = 'M12 2.6 14.86 8.4 21.2 9.32 16.6 13.83 17.7 20.15 12 17.15 6.3 20.15 7.4 13.83 2.8 9.32 9.14 8.4Z';
const 罗盘分度: Array<{ 角度: number; 字母: string }> = [
  { 角度: 0, 字母: 'N' },
  { 角度: 45, 字母: '' },
  { 角度: 90, 字母: 'E' },
  { 角度: 135, 字母: '' },
  { 角度: 180, 字母: 'S' },
  { 角度: 225, 字母: '' },
  { 角度: 270, 字母: 'W' },
  { 角度: 315, 字母: '' }
];
const 罗盘可见半幅 = 罗盘可见半幅度;
const 转向路径: Record<string, string> = {
  straight: 'M12 20V5M12 5l-4.6 4.6M12 5l4.6 4.6',
  uturn: 'M7 20v-8a5 5 0 0 1 10 0v4.5M17 16.5l-3.4-3.4M17 16.5l3.4-3.4'
};
const 转向旋转: Record<string, number> = { straight: 0, left: -90, right: 90, uturn: 0 };
const 转向文案键: Record<string, string> = { straight: '导航.直行', left: '导航.左转', right: '导航.右转', uturn: '导航.掉头' };
const 角度归一 = (角度: number): number => ((角度 % 360) + 360) % 360;
const 偏差角 = (目标: number, 当前: number): number => {
  const 差 = 角度归一(目标 - 当前);
  return 差 > 180 ? 差 - 360 : 差;
};
type 世界提示 = { 来源: string; 文本: string; 按键?: string; 优先级?: number; 距离?: number };
type 世界提示发布 = Omit<世界提示, '来源'>;
type 世界提示事件 = { 来源?: string; 提示?: 世界提示 | null };
type 抢劫界面数据 = { 商店: string; 阶段: string; 倒计时: string; 动作: string; 可执行: boolean; 提示: string };
type 玩法界面数据 = { 标题: string; 场地: string; 回合: string; 得分: string; 时间: string; 目标: number; 可提交: boolean };
export const 方位角 = (自: { x: number; z: number }, 至: { x: number; z: number }): number =>
  角度归一(Math.atan2(至.x - 自.x, -(至.z - 自.z)) * 180 / Math.PI);

export const 英尺每米 = 3.280839895;
export const 英尺每英里 = 5280;
export const 距离单位存储键 = 'leonida.distanceUnit';
export const 雷达形状存储键 = 'leonida.radarShape';
export const 雷达视角存储键 = 'leonida.radarView';
export type 距离单位 = '米' | '英尺';
export type 雷达形状 = '圆' | '方';
export type 雷达视角 = '3D' | '2D' | '罗盘';
export type 雷达场景 = '步行' | '载具' | '飞行' | '水下';

export function 归一化距离单位(值: unknown): 距离单位 {
  const 原文 = String(值 ?? '').trim().toLowerCase();
  return 原文 === '英尺' || 原文 === 'feet' || 原文 === 'imperial' ? '英尺' : '米';
}

export function 归一化雷达形状(值: unknown): 雷达形状 {
  const 原文 = String(值 ?? '').trim().toLowerCase();
  return 原文 === '圆' || 原文 === 'circle' ? '圆' : '方';
}

export function 归一化雷达视角(值: unknown): 雷达视角 {
  const 原文 = String(值 ?? '').trim().toLowerCase();
  if (原文 === '3d' || 原文 === '三维') return '3D';
  if (原文 === 'compass' || 原文 === '罗盘') return '罗盘';
  if (原文 === '2d' || 原文 === '二维') return '2D';
  return '3D';
}

export function 读取距离单位(): 距离单位 {
  try { return 归一化距离单位(localStorage.getItem(距离单位存储键)); } catch { return '米'; }
}

export function 读取雷达形状(): 雷达形状 {
  try { return 归一化雷达形状(localStorage.getItem(雷达形状存储键)); } catch { return '方'; }
}

export function 读取雷达视角(): 雷达视角 {
  try { return 归一化雷达视角(localStorage.getItem(雷达视角存储键)); } catch { return '3D'; }
}

export function 保存距离单位(单位: unknown): void {
  写本地(距离单位存储键, 归一化距离单位(单位));
}

export function 保存雷达形状(形状: unknown): void {
  写本地(雷达形状存储键, 归一化雷达形状(形状));
}

export function 保存雷达视角(视角: unknown): void {
  写本地(雷达视角存储键, 归一化雷达视角(视角));
}

export function 派发显示设置(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('leonida:display-settings'));
}

export function 高度读数文本(海拔英尺: unknown, 单位: 距离单位): string {
  const 英尺 = Math.max(0, Number(海拔英尺) || 0);
  const 值 = 单位 === '英尺' ? 英尺 : 英尺 / 英尺每米;
  return String(Math.round(值));
}

export function 雷达场景(模式: 游戏模式): 雷达场景 {
  if (模式 === 'diving') return '水下';
  if (模式 === 'flying') return '飞行';
  if (模式 === 'driving') return '载具';
  return '步行';
}

export function 距离数值文本(米: number, 单位: 距离单位): string {
  const 值 = Math.max(0, Number(米) || 0);
  if (单位 === '英尺') {
    const 英尺 = 值 * 英尺每米;
    return 英尺 < 英尺每英里
      ? 取文本('导航.英尺').replace('{n}', String(Math.round(英尺)))
      : 取文本('导航.英里').replace('{n}', (英尺 / 英尺每英里).toFixed(2));
  }
  return 值 < 1000
    ? 取文本('导航.米').replace('{n}', String(Math.round(值)))
    : 取文本('导航.公里').replace('{n}', (值 / 1000).toFixed(2));
}

export function 距离文本(米: number, 单位: 距离单位 = 读取距离单位()): string {
  return 距离数值文本(米, 单位);
}

export function 武器名称键(武器: unknown): string {
  const 表: Record<string, string> = {
    fists: '武器.拳头',
    pistol: '武器.手枪',
    smg: '武器.冲锋枪',
    shotgun: '武器.霰弹枪',
    rifle: '武器.突击步枪',
    sniper: '武器.狙击步枪',
    grenade: '武器.手雷'
  };
  return 表[String(武器 ?? '')] ?? '';
}

export function 武器名称(武器: unknown): string {
  const 键 = 武器名称键(武器);
  return 键 ? 取文本(键) : '';
}

export type 武器显示输入 = { weapon?: unknown; weapons?: Record<string, 武器槽 | undefined>; 抢劫?: { 阶段?: unknown } | null };
export type 武器显示结果 = { 显示弹药: boolean; 弹药: string; 弹匣: number; 备弹: number; 显示武器名: boolean; 武器名称: string; 显示投掷: boolean; 投掷文字: string; 显示持物: boolean; 持物文字: string };

export function 武器显示条件(状态: 武器显示输入 = {}): 武器显示结果 {
  const 武器槽 = 状态.weapons?.[String(状态.weapon || 'fists')];
  const 显示弹药 = Boolean(武器槽 && 状态.weapon !== 'fists');
  const 投掷 = 状态.weapon === 'grenade';
  const 持物 = 状态.抢劫?.阶段 === '赃物' ? 取文本('HUD.持物.赃物') : 投掷 ? 取文本('HUD.持物.手雷') : '';
  return {
    显示弹药,
    弹药: 弹药文本(武器槽),
    弹匣: 显示弹药 ? 弹药分段(武器槽).弹匣 : 0,
    备弹: 显示弹药 ? 弹药分段(武器槽).备弹 : 0,
    显示武器名: 显示弹药,
    武器名称: 显示弹药 ? 武器名称(状态.weapon) : '',
    显示投掷: 投掷,
    投掷文字: 投掷 ? 取文本('HUD.投掷').replace('{键}', 'F') : '',
    显示持物: Boolean(持物),
    持物文字: 持物 ? 取文本('HUD.持物').replace('{物品}', 持物) : ''
  };
}

export function 转向键(偏差: number): 'straight' | 'left' | 'right' | 'uturn' {
  if (Math.abs(偏差) > 掉头阈值度) return 'uturn';
  if (偏差 < -左右转阈值度) return 'left';
  if (偏差 > 左右转阈值度) return 'right';
  return 'straight';
}

const 星态类表: Record<领域通缉星态, string> = { 亮: 'pursuit', 灰: 'grey', 空心: 'hollow', 警告: 'warning', 全灭: 'empty' };

function 建通缉星(数量: number, 类: string): SVGSVGElement[] {
  return Array.from({ length: 6 }, (_, 序号) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('wanted-star', 序号 < 数量 ? `wanted-star-${类}` : 'wanted-star-empty');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 星星路径);
    svg.appendChild(path);
    return svg;
  });
}

export function 通缉星列表按态(等级: unknown, 态: 领域通缉星态): SVGSVGElement[] {
  return 建通缉星(Math.max(0, Math.min(6, Math.floor(Number(等级) || 0))), 星态类表[态] ?? 'pursuit');
}

function 夹百分比(值: unknown): number {
  return Math.max(0, Math.min(100, Number(值) || 0));
}

export const 状态条段数 = 1;
export const HUD静止淡出毫秒 = 8000;
export const 识别退场毫秒 = 500;
export const 雷达呼出毫秒 = 8000;

export function 状态条可见(_战斗: boolean, 血量: unknown, 体力: unknown, 专注: unknown, 瞄准 = false, 专注模式 = false): { 生命: boolean; 体力: boolean; 专注: boolean } {
  const 血 = 夹百分比(血量);
  const 体 = 夹百分比(体力);
  const 专 = 夹百分比(专注);
  const 专注显示 = 专 > 0 && (瞄准 === true || 专注模式 === true);
  return { 生命: 血 < 100 || 体 > 0 || 专注显示, 体力: 体 > 0, 专注: 专注显示 };
}

export function 状态条段填充(值: unknown, 段数: unknown): number[] {
  const 总段 = Math.max(0, Math.floor(Number(段数) || 0));
  if (!总段) return [];
  const 总量 = 夹百分比(值) / 100 * 总段;
  return Array.from({ length: 总段 }, (_, 序号) => Math.max(0, Math.min(1, 总量 - 序号)));
}

export function 罗盘应显示(状态模式: 游戏模式, 通缉: unknown): boolean {
  if (状态模式 === 'flying' || 状态模式 === 'driving') return true;
  return (Number(通缉) || 0) > 0;
}

export function 弹药应显示(显示弹药: boolean, 双持中: boolean): boolean {
  return Boolean(显示弹药) && !双持中;
}

export function 弹药分段(武器槽?: 武器槽): { 弹匣: number; 备弹: number } {
  if (!武器槽 || typeof 武器槽 !== 'object') return { 弹匣: 0, 备弹: 0 };
  return {
    弹匣: Math.max(0, Math.floor(Number(武器槽.magazine) || 0)),
    备弹: Math.max(0, Math.floor(Number(武器槽.reserve) || 0))
  };
}

export function 弹药文本(武器槽?: 武器槽): string {
  if (!武器槽 || typeof 武器槽 !== 'object') return '';
  const 弹匣 = Math.max(0, Math.floor(Number(武器槽.magazine) || 0));
  const 备弹 = Math.max(0, Math.floor(Number(武器槽.reserve) || 0));
  return `${弹匣} ${备弹}`;
}

export function 游戏状态模式(self: { wantedLevel?: unknown; vehicleId?: unknown; 篮球进行中?: unknown }, localMode = 'person'): 游戏模式 {
  if (localMode === 'basketball' || self.篮球进行中 === true) return 'basketball';
  if (localMode === 'helicopter') return 'flying';
  if (localMode === 'diving') return 'diving';
  if (Number(self.wantedLevel) > 0) return 'wanted';
  if (self.vehicleId || localMode === 'car' || localMode === 'cyclist') return 'driving';
  return 'explore';
}

export function 本地交互提示(状态: { 最近玩家?: unknown; vehicleId?: unknown; 可登车?: unknown; 可抢车?: unknown; 速度?: unknown }, 状态模式: 游戏模式 = 'explore'): { 载具: 世界提示发布 | null; 玩家: 世界提示发布 | null } {
  const 速度 = Number(状态.速度);
  const 静止 = !Number.isFinite(速度) || Math.abs(速度) <= 离开载具提示最大速度;
  const 载具文本 = 状态.vehicleId ? (静止 ? '交互.离开载具' : '') : 状态.可抢车 === true ? '交互.抢车' : 状态.可登车 ? '交互.进入载具' : '';
  return {
    载具: !载具文本 || 状态模式 === 'basketball' ? null : { 文本: 取文本(载具文本), 按键: 世界交互按键.交互, 优先级: 载具提示优先级 },
    玩家: 状态.最近玩家 ? { 文本: 取文本('交互.靠近玩家'), 按键: '', 优先级: 玩家提示优先级 } : null
  };
}

export function 近战提示可用(状态: { weapon?: unknown; vehicleId?: unknown; 本地模式?: unknown }, 状态模式: 游戏模式): boolean {
  const 武器 = String(状态.weapon ?? '').trim().toLowerCase();
  if (武器 && 武器 !== 'fists') return false;
  if (状态.vehicleId) return false;
  if (String(状态.本地模式 ?? 'person') !== 'person') return false;
  return 状态模式 === 'explore' || 状态模式 === 'wanted';
}

export function 近战提示文本(可用: boolean): string {
  if (!可用) return '';
  const 键 = 近战提示[0]?.键位?.[0] ?? '';
  const 文案 = 近战提示.map(行 => 取文本(行.动作键)).join(' / ');
  return 键 ? `${文案} [${键}]` : 文案;
}

export function 篮球时间(剩余毫秒: unknown): string {
  const 毫秒 = Math.max(0, Math.min(3599999, Math.floor(Number(剩余毫秒) || 0)));
  return `${String(Math.floor(毫秒 / 60000)).padStart(2, '0')}:${String(Math.floor(毫秒 / 1000) % 60).padStart(2, '0')}.${String(毫秒 % 1000).padStart(3, '0')}`;
}

export const 发现点提示文本 = (编号: string, 距离: number): string =>
  取文本('潜水.发现点')
    .replace('{编号}', 编号)
    .replace('{距离}', String(Math.round(距离)))
    .replace('{id}', 编号)
    .replace('{distance}', String(Math.round(距离)));

export function 坐标文本(x: unknown, y: unknown, z: unknown): string {
  const 有效坐标 = [x, y, z].map(value => Number.isFinite(Number(value)) ? Number(value) : 0);
  return 取文本('坐标.玩家').replace('{x}', 有效坐标[0].toFixed(1)).replace('{y}', 有效坐标[1].toFixed(1)).replace('{z}', 有效坐标[2].toFixed(1));
}

export type 发现清单状态键 = '潜水.已发现' | '潜水.当前可发现' | '潜水.未发现';
export type 发现清单条目 = { 编号: string; 序号: number; 距离: number; 状态键: 发现清单状态键 };

export function 发现清单条目列表(位置: { x: number; z: number }, 已发现: ReadonlySet<string>, 上限 = 8): 发现清单条目[] {
  const 条数 = Math.max(0, Math.floor(上限));
  if (!条数) return [];
  const 横 = Number.isFinite(Number(位置.x)) ? Number(位置.x) : 0;
  const 纵 = Number.isFinite(Number(位置.z)) ? Number(位置.z) : 0;
  return 发现注册表
    .map((点, 序号) => {
      const 距离 = Math.hypot(点.x - 横, 点.z - 纵);
      const 状态键: 发现清单状态键 = 已发现.has(点.id) ? '潜水.已发现' : 距离 <= 潜水参数.发现半径 ? '潜水.当前可发现' : '潜水.未发现';
      return { 编号: 点.id, 序号: 序号 + 1, 距离, 状态键 };
    })
    .sort((甲, 乙) => 甲.距离 - 乙.距离)
    .slice(0, 条数);
}

const 清单折叠存储键 = 'leonida.divingDiscoveriesCollapsed';


function 建立识别容器(): HTMLElement | null {
  const 星 = document.getElementById('wanted-stars');
  if (!星?.parentElement) return null;
  const 既有 = document.getElementById('wanted-heat');
  if (既有) return 既有;
  const 容器 = document.createElement('div');
  容器.id = 'wanted-heat';
  容器.className = 'wanted-heat hidden';
  容器.setAttribute('aria-live', 'polite');
  星.after(容器);
  return 容器;
}

function 建立资产行(): HTMLElement | null {
  const 金钱 = document.getElementById('hud-money');
  if (!金钱?.parentElement) return null;
  const 既有 = document.getElementById('hud-assets');
  if (既有) return 既有;
  const 容器 = document.createElement('div');
  容器.id = 'hud-assets';
  容器.className = 'hud-assets';
  for (const [种类, 文案键] of [['bank', 'HUD.资产.银行'], ['cash', 'HUD.资产.现金']] as const) {
    const 行 = document.createElement('div');
    行.className = `hud-asset hud-asset-${种类}`;
    行.dataset.asset = 种类;
    行.setAttribute('aria-label', 取文本(文案键));
    const 图标 = document.createElement('span');
    图标.className = 'hud-asset-icon';
    图标.setAttribute('aria-hidden', 'true');
    图标.textContent = 种类 === 'bank' ? 'b' : '';
    const 值 = document.createElement('span');
    值.className = 'hud-asset-value';
    值.textContent = '$0';
    行.append(图标, 值);
    容器.appendChild(行);
  }
    金钱.after(容器);
  return 容器;
}

function 资产文本(值: unknown): string {
  const 数 = Number(值);
  return `$${(Number.isFinite(数) ? Math.max(0, Math.round(数)) : 0).toLocaleString('en-US')}`;
}

function 建立雷达呼出按钮(): HTMLButtonElement | null {
  const 地图 = document.getElementById('minimap-card');
  if (!地图?.parentElement) return null;
  const 既有 = document.getElementById('radar-summon-touch');
  if (既有) return 既有 as HTMLButtonElement;
  const 按钮 = document.createElement('button');
  按钮.id = 'radar-summon-touch';
  按钮.type = 'button';
  按钮.className = 'radar-summon-touch hidden';
  按钮.textContent = 取文本('雷达.呼出');
  按钮.setAttribute('aria-label', 取文本('雷达.呼出'));
  地图.after(按钮);
  return 按钮;
}

function 建立载具铭牌(): HTMLElement | null {
  const 地图 = document.getElementById('minimap-card');
  if (!地图?.parentElement) return null;
  const 既有 = document.getElementById('hud-vehicle-name');
  if (既有) return 既有;
  const 容器 = document.createElement('div');
  容器.id = 'hud-vehicle-name';
  容器.className = 'hud-vehicle-name hidden';
  容器.setAttribute('aria-live', 'polite');
  const 厂标 = document.createElement('span');
  厂标.className = 'hud-vehicle-mark';
  厂标.setAttribute('aria-hidden', 'true');
  const 厂牌 = document.createElement('span');
  厂牌.className = 'hud-vehicle-brand';
  const 车型行 = document.createElement('span');
  车型行.className = 'hud-vehicle-model-line';
  const 车型 = document.createElement('span');
  车型.className = 'hud-vehicle-model';
  const 年款 = document.createElement('span');
  年款.className = 'hud-vehicle-year';
  车型行.append(车型, 年款);
  容器.append(厂标, 厂牌, 车型行);
  地图.before(容器);
  return 容器;
}

export class 游戏HUD {
  private readonly 星星容器 = document.getElementById('wanted-stars');
  private readonly 识别容器 = 建立识别容器();
  private readonly 资产行 = 建立资产行();
  private readonly 快捷容器 = document.getElementById('wanted-quick');
  private readonly 小地图 = document.getElementById('minimap-card');
  private readonly 铭牌容器 = 建立载具铭牌();
  private readonly 雷达呼出按钮 = 建立雷达呼出按钮();
  private readonly 交互 = document.getElementById('interaction-hints');
  private readonly 罗盘 = document.getElementById('compass-strip');
  private readonly 罗盘字母 = document.getElementById('compass-letters');
  private readonly 罗盘航点 = document.getElementById('compass-waypoint');
  private readonly 罗盘航点距离 = document.getElementById('compass-waypoint-distance');
  private readonly 导航横幅 = document.getElementById('nav-banner');
  private readonly 导航箭头 = document.getElementById('nav-arrow');
  private readonly 导航文字 = document.getElementById('nav-maneuver');
  private readonly 导航距离 = document.getElementById('nav-distance');
  private readonly 图内距离 = document.getElementById('minimap-distance');
  private readonly 高度带 = document.getElementById('radar-altitude');
  private readonly 篮球区域 = document.getElementById('basketball-hud');
  private readonly 潜水区域 = document.getElementById('diving-hud');
  private readonly 氧气条 = document.getElementById('dive-oxygen-fill');
  private readonly 氧气值 = document.getElementById('dive-oxygen-value');
  private readonly 发现点容器 = document.getElementById('dive-dots');
  private readonly 清单区域 = document.getElementById('dive-discoveries');
  private readonly 清单标题 = document.getElementById('dive-discovery-toggle');
  private readonly 清单计数 = document.getElementById('dive-discovery-count');
  private readonly 清单列表 = document.getElementById('dive-discovery-list');
  private 清单折叠 = false;
  private readonly 玩家状态 = document.getElementById('player-status');
  private readonly 专注薄条 = document.getElementById('radar-focus-fill');
  private readonly 专注薄条框 = document.getElementById('radar-focus-bar');
  private readonly 护甲行 = document.querySelector<HTMLElement>('.status-row[data-status="armor"]');
  private readonly 准星 = document.getElementById('aim-reticle');
  private readonly 生命行 = document.querySelector<HTMLElement>('.status-row[data-status="health"]');
  private readonly 体力行 = document.querySelector<HTMLElement>('.status-row[data-status="stamina"]');
  private readonly 专注行 = document.querySelector<HTMLElement>('.status-row[data-status="focus"]');
  private readonly 状态段表 = new Map<string, HTMLElement[]>();
  private readonly 弹药节点 = document.getElementById('hud-ammo');
  private 双持中 = false;
  private readonly 弹匣节点 = document.getElementById('hud-ammo-mag');
  private readonly 备弹节点 = document.getElementById('hud-ammo-reserve');
  private readonly 武器节点 = document.getElementById('weapon-silhouette');
  private readonly 武器名称节点 = document.getElementById('hud-weapon-name');
  private readonly 投掷区域 = document.getElementById('hud-throw');
  private readonly 投掷文字 = document.getElementById('hud-throw-text');
  private readonly 警察区域 = document.getElementById('hud-police');
  private readonly 警察文字 = document.getElementById('hud-police-text');
  private readonly 持物区域 = document.getElementById('hud-carry');
  private readonly 持物文字 = document.getElementById('hud-carry-text');
  private readonly 雷达模式区域 = document.getElementById('radar-mode');
  private readonly 雷达模式文字 = document.getElementById('radar-mode-text');
  private readonly 区域标签 = document.getElementById('hud-region');
  private readonly 区域名 = document.getElementById('hud-region-name');
  private 当前区域: string | null = null;
  private 区域提示到 = 0;
  private readonly 雷达模式图标 = document.querySelector<SVGUseElement>('#radar-mode use');
  private readonly 高度单位节点 = document.getElementById('flight-altitude-unit');
  private 雷达形状: 雷达形状 = 读取雷达形状();
  private 雷达视角: 雷达视角 = 读取雷达视角();
  private 雷达呼出到 = 0;
  private 载具车型 = '';
  private 上次铭牌签名 = '';
  private 距离单位: 距离单位 = 读取距离单位();
  private 上次状态: 界面状态 = {};
  private 上次模式: 游戏模式 = 'explore';
  private 上次通缉 = 0;
  private 待脉冲通缉星 = false;
  private readonly 拍照 = new 拍照模式();
  private HUD活跃到 = 0;
  private 活跃签名 = '';
  private readonly 唤醒HUD = () => {
    this.HUD活跃到 = performance.now() + HUD静止淡出毫秒;
    document.body.dataset.hud活跃 = '1';
  };
  private readonly 高度读数 = document.getElementById('flight-altitude-value');
  private readonly 篮球得分节点 = document.getElementById('basketball-score');
  private readonly 篮球总数字点 = document.getElementById('basketball-score-total');
  private readonly 篮球时间节点 = document.getElementById('basketball-time');
  private readonly 世界提示区域 = document.getElementById('world-hint');
  private readonly 世界提示文字 = document.getElementById('world-hint-text');
  private readonly 世界提示按键 = document.getElementById('world-hint-key');
  private readonly 世界提示触屏 = document.getElementById('world-action-touch') as HTMLButtonElement | null;
  private readonly 商店状态区域 = document.getElementById('store-status');
  private readonly 抢劫区域 = document.getElementById('robbery-hud');
  private readonly 抢劫店名 = document.getElementById('robbery-shop');
  private readonly 抢劫阶段 = document.getElementById('robbery-phase');
  private readonly 抢劫倒计时 = document.getElementById('robbery-timer');
  private readonly 抢劫提示 = document.getElementById('robbery-help');
  private readonly 抢劫动作按钮 = document.getElementById('robbery-action') as HTMLButtonElement | null;
  private readonly 抢劫动作文字 = document.getElementById('robbery-action-text');
  private readonly 玩法区域 = document.getElementById('play-hud');
  private readonly 玩法标题 = document.getElementById('play-title');
  private readonly 玩法场地 = document.getElementById('play-venue');
  private readonly 玩法回合标签 = document.getElementById('play-round-label');
  private readonly 玩法回合 = document.getElementById('play-round');
  private readonly 玩法得分标签 = document.getElementById('play-score-label');
  private readonly 玩法得分 = document.getElementById('play-score');
  private readonly 玩法时间 = document.getElementById('play-time');
  private readonly 玩法目标 = document.getElementById('play-target');
  private readonly 玩法计量条 = document.getElementById('play-meter');
  private readonly 玩法提交按钮 = document.getElementById('play-strike') as HTMLButtonElement | null;
  private readonly 玩结算按钮 = document.getElementById('play-finish') as HTMLButtonElement | null;
  private readonly 玩放弃按钮 = document.getElementById('play-abort') as HTMLButtonElement | null;
  private readonly 玩提交标签 = document.getElementById('play-strike-label');
  private readonly 玩结算标签 = document.getElementById('play-finish-label');
  private readonly 玩放弃标签 = document.getElementById('play-abort-label');
  private readonly 世界提示表 = new Map<string, 世界提示>();
  private 当前世界提示: 世界提示 | null = null;
  private 提示键缓存: { 签名: string; 文案: string } | null = null;
  private 近战可用 = false;
  private readonly 分层 = new 分层通知();
  private readonly 手机横幅节点 = document.getElementById('hud-phone-banner');
  private readonly 状态条缓存 = new Map<string, number[]>();
  private 罗盘签名 = '';
  private 上次准星状态 = '';
  private readonly 世界交互键 = (event: KeyboardEvent) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    const 目标 = event.target as HTMLElement | null;
    if (目标 && (目标.tagName === 'INPUT' || 目标.tagName === 'TEXTAREA' || 目标.tagName === 'SELECT')) return;
    if (意图.有打开面板()) return;
    if (!意图.是按下(event, '交互') && !意图.是世界动词(意图.命中动作(event))) return;
    const 提示 = this.当前世界提示;
    if (!提示 || 提示.按键 !== 世界交互按键.交互) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    window.dispatchEvent(new CustomEvent('leonida:world-action', { detail: { 来源: 提示.来源 } }));
  };
  private readonly 载具动作监听 = (event: Event) => {
    const 来源 = (event as CustomEvent<{ 来源?: unknown }>).detail?.来源;
    if (来源 !== 载具提示来源) return;
    window.dispatchEvent(new Event('leonida:vehicle'));
  };
  private readonly 触屏长按交互 = () => {
    if (意图.有打开面板()) return;
    const 提示 = this.当前世界提示;
    if (!提示 || 提示.按键 !== 世界交互按键.交互) return;
    window.dispatchEvent(new CustomEvent('leonida:world-action', { detail: { 来源: 提示.来源 } }));
  };
  private readonly 世界提示监听 = (event: Event) => {
    const 详情 = (event as CustomEvent<世界提示事件>).detail;
    const 来源 = typeof 详情?.来源 === 'string' ? 详情.来源 : '';
    if (!来源) return;
    const 提示 = 详情.提示;
    if (!提示) this.世界提示表.delete(来源);
    else this.世界提示表.set(来源, { ...提示, 来源 });
    this.渲染世界提示();
  };
  private readonly 触屏提示点击 = () => {
    if (!this.当前世界提示) return;
    window.dispatchEvent(new CustomEvent('leonida:world-action', { detail: { 来源: this.当前世界提示.来源 } }));
  };
  private readonly 手柄交互 = () => {
    if (this.当前世界提示) {
      window.dispatchEvent(new CustomEvent('leonida:world-action', { detail: { 来源: this.当前世界提示.来源 } }));
      return;
    }
    window.dispatchEvent(new Event('leonida:vehicle'));
  };
  private readonly 近战命中监听 = (事件: Event) => {
    const 详情 = (事件 as CustomEvent<{ 招式?: unknown; 段?: unknown; 击倒?: unknown; 我方?: unknown; x?: unknown; y?: unknown; z?: unknown; 伤害?: unknown }>).detail;
    if (详情?.我方 !== true) return;
    const 世界点 = { x: Number(详情.x), y: Number(详情.y) + 1.9, z: Number(详情.z) };
    const 伤害 = Number(详情.伤害);
    const 重击 = String(详情.招式) === '重击';
    if (Number.isFinite(伤害) && 伤害 > 0) {
      window.dispatchEvent(new CustomEvent('leonida:damage-number', {
        detail: { 世界点, 伤害, 档位: 重击 ? '黄' : '白', 部位: '躯干', 击杀: 详情.击倒 === true }
      }));
    }
    if (详情.击倒 === true) {
      this.显示分层('击倒', 取文本('战斗.近战.倒地'), { 世界点, 配色: '红', 强调: true });
      return;
    }
    const 类别 = 重击 ? '重击命中' : '轻击命中';
    const 反馈 = (window as unknown as { __game?: { 射击反馈?: { 命中标记?(档位: string, 部位?: string): void } } }).__game?.射击反馈;
    try { 反馈?.命中标记?.('白', '躯干'); } catch (错误) { 记录静默异常('界面', '近战命中标记失败', 错误, { 频控: 60 }); }
    this.显示分层(类别, '', { 世界点, 配色: 重击 ? '金' : '白' });
  };
  private readonly 近战格挡监听 = (事件: Event) => {
    const 详情 = (事件 as CustomEvent<{ 完美?: unknown; x?: unknown; y?: unknown; z?: unknown }>).detail;
    if (详情?.完美 === true) return;
    const 世界点 = { x: Number(详情?.x), y: Number(详情?.y) + 1.9, z: Number(详情?.z) };
    this.显示分层('被格挡', 取文本('战斗.近战.格挡中'), { 世界点, 配色: '蓝' });
  };
  private readonly 完美格挡监听 = (事件: Event) => {
    const 详情 = (事件 as CustomEvent<{ x?: unknown; y?: unknown; z?: unknown }>).detail;
    const 世界点 = { x: Number(详情?.x), y: Number(详情?.y) + 1.9, z: Number(详情?.z) };
    this.显示分层('完美格挡', 取文本('战斗.完美格挡'), { 世界点, 配色: '白金', 强调: true });
  };
  private readonly 反馈监听 = (事件: Event) => {
    const 投递 = (事件 as CustomEvent<{ 投递?: 反馈投递 }>).detail?.投递;
    if (!投递) return;
    const 音频 = (window as unknown as { __game?: { audioSystem?: { 单次?(kind: string, 位置: null, 选项?: Record<string, unknown>): unknown } } }).__game?.audioSystem;
    const 种类 = 取反馈音效种类(投递.音效id);
    if (种类 && typeof 音频?.单次 === 'function') {
      try { 音频.单次(种类, null, { intensity: 0.9 }); } catch (错误) { 记录静默异常('界面', '反馈音效失败', 错误, { 频控: 60 }); }
    }
    if (投递.顿帧毫秒 > 0) {
      window.dispatchEvent(new CustomEvent('leonida:time-scale', { detail: { 值: 0.05 } }));
      window.setTimeout(() => window.dispatchEvent(new CustomEvent('leonida:time-scale', { detail: { 值: 1 } })), 投递.顿帧毫秒);
    }
    if (轻冲击适用(投递.类别) || 投递.类别 === '受击') return;
    if (投递.镜头.震动 > 0) {
      const 相机 = (window as unknown as { __game?: { cameraSystem?: { 震动分级?(种类: string, 强度?: number): void } } }).__game?.cameraSystem;
      if (typeof 相机?.震动分级 === 'function') {
        try { 相机.震动分级('碰撞', Number(投递.镜头.震动) || 0); } catch (错误) { 记录静默异常('界面', '反馈镜头失败', 错误, { 频控: 60 }); }
      }
    }
  };
  private readonly 动作被拒监听 = (事件: Event) => {
    const 详情 = (事件 as CustomEvent<{ action?: unknown; 原因?: unknown }>).detail;
    if (详情?.action !== 'combat:shoot' || 详情?.原因 !== '弹匣为空') return;
    const 弹药 = this.弹药节点;
    if (!弹药) return;
    弹药.classList.remove('hud-ammo-empty');
    void 弹药.getBoundingClientRect?.();
    弹药.classList.add('hud-ammo-empty');
    window.setTimeout(() => 弹药.classList.remove('hud-ammo-empty'), 320);
  };
  private readonly 手机通知监听 = (事件: Event) => {
    const 详情 = (事件 as CustomEvent<{ 编号?: string; 联系人键?: string; 正文键?: string; 参数?: Record<string, string>; 应用?: string; 应用参数?: string }>).detail;
    if (!详情) return;
    if (!this.分层.允许滚动播报()) return;
    this.分层.显示手机通知(详情);
  };
  private readonly 手机横幅点击 = () => {
    const 节点 = this.手机横幅节点;
    if (!节点) return;
    window.dispatchEvent(new CustomEvent('leonida:phone-open', { detail: { 应用: 节点.dataset.应用 || 'messages', 应用参数: 节点.dataset.应用参数 || '' } }));
  };
  private readonly 显示设置监听 = () => this.应用显示设置();
  private readonly 输入参数监听 = () => {
    const 提示 = this.当前世界提示;
    if (this.世界提示触屏) this.世界提示触屏.hidden = !提示?.按键 || !读取触屏参数().显示交互按钮;
    if (提示) this.渲染世界提示();
  };
  private readonly 抢劫界面监听 = (event: Event) => {
    const 数据 = (event as CustomEvent<抢劫界面数据 | null>).detail;
    if (!this.抢劫区域) return;
    if (!数据) {
      this.抢劫区域.classList.add('hidden');
      return;
    }
    this.抢劫区域.classList.remove('hidden');
    if (this.抢劫店名) this.抢劫店名.textContent = 数据.商店;
    if (this.抢劫阶段) this.抢劫阶段.textContent = 数据.阶段;
    if (this.抢劫倒计时) this.抢劫倒计时.textContent = 数据.倒计时;
    if (this.抢劫提示) this.抢劫提示.textContent = 数据.提示;
    if (this.抢劫动作按钮) {
      this.抢劫动作按钮.hidden = !数据.动作;
      this.抢劫动作按钮.disabled = !数据.可执行;
    }
    if (this.抢劫动作文字) this.抢劫动作文字.textContent = 数据.动作;
  };
  private readonly 抢劫动作点击 = () => {
    if (!this.抢劫动作按钮 || this.抢劫动作按钮.disabled) return;
    window.dispatchEvent(new CustomEvent('leonida:world-action', { detail: { 来源: '抢劫' } }));
  };
  private readonly 玩法界面监听 = (event: Event) => {
    const 数据 = (event as CustomEvent<玩法界面数据 | null>).detail;
    if (!this.玩法区域) return;
    if (!数据) {
      this.玩法区域.classList.add('hidden');
      this.玩法计量条?.classList.add('hidden');
      if (this.玩法提交按钮) this.玩法提交按钮.disabled = true;
      return;
    }
    this.玩法区域.classList.remove('hidden');
    this.玩法计量条?.classList.remove('hidden');
    if (this.玩法标题) this.玩法标题.textContent = 数据.标题;
    if (this.玩法场地) this.玩法场地.textContent = 数据.场地;
    if (this.玩法回合标签) this.玩法回合标签.textContent = 取文本('玩法.回合');
    if (this.玩法回合) this.玩法回合.textContent = 数据.回合;
    if (this.玩法得分标签) this.玩法得分标签.textContent = 取文本('玩法.得分');
    if (this.玩法得分) this.玩法得分.textContent = 数据.得分;
    if (this.玩法时间) this.玩法时间.textContent = 数据.时间;
    if (this.玩法目标) this.玩法目标.style.left = `${Math.max(0, Math.min(1, 数据.目标)) * 100}%`;
    if (this.玩法提交按钮) this.玩法提交按钮.disabled = !数据.可提交;
    if (this.玩结算按钮) this.玩结算按钮.disabled = false;
    if (this.玩放弃按钮) this.玩放弃按钮.disabled = false;
    if (this.玩提交标签) this.玩提交标签.textContent = 取文本('玩法.提交');
    if (this.玩结算标签) this.玩结算标签.textContent = 取文本('玩法.结算');
    if (this.玩放弃标签) this.玩放弃标签.textContent = 取文本('玩法.放弃');
  };
  private readonly 商店状态监听 = (event: Event) => {
    const 数据 = (event as CustomEvent<{ 文本?: string } | null>).detail;
    if (!this.商店状态区域) return;
    const 文本 = typeof 数据?.文本 === 'string' ? 数据.文本 : '';
    if (!文本) {
      this.商店状态区域.classList.add('hidden');
      return;
    }
    this.商店状态区域.textContent = 文本;
    this.商店状态区域.classList.remove('hidden');
  };
  private readonly 导航路径 = this.导航箭头?.querySelector('path');
  private readonly 罗盘字母项: HTMLElement[] = [];
  private readonly 识别 = new 识别跟踪器();
  private readonly 衣柜 = new 衣柜界面();
  private 上次武器 = '';
  private 上次载具Id = '';
  private 上次服装 = 读取当前服装();
  private 上次帧毫秒 = 0;
  private 上次识别签名 = '';
  private 上次资产签名 = '';
  private 上次现金: number | null = null;
  private 现金差值节点: HTMLElement | null = null;
  private 现金差值计时 = 0;
  private 航点: 航点 | null = null;
  private readonly 目标HUD = new 任务目标HUD();
  private 字幕设置 = 读取字幕设置();
  private readonly 字幕设置监听 = () => this.应用字幕设置();
  private readonly 通知设置监听 = (事件?: Event) => {
    const 详情 = (事件 as CustomEvent | undefined)?.detail;
    if (详情 && typeof 详情 === 'object') {
      this.设置通知视野({ 偏好: 归一化通知偏好(详情), 档位: 画质输入().档位, 减少动效: 有效减少动效(读取可访问性偏好()) });
    }
    this.应用通知视野();
  };
  private readonly 可访问性监听 = () => this.应用通知视野();
  private readonly 通缉事件 = (event: Event) => {
    const 详情 = (event as CustomEvent<{ type?: unknown; payload?: Record<string, unknown> }>).detail;
    const 类型 = typeof 详情?.type === 'string' ? 详情.type : '';
    if (类型 === 'police:arrest') {
      this.显示通知(取文本('战斗.被捕'), '平字');
      return;
    }
    if (类型 === 'wanted:cleared') { this.识别.重置(); return; }
    if (类型 === 'rob:progress' && 详情?.payload?.事件 === '监控完成') { this.识别.消除('摧毁监控'); this.渲染识别(this.上次状态); return; }
    if (类型 === 'mod:installed' && 详情?.payload?.类别 === '涂装') { this.识别.消除('喷漆'); this.渲染识别(this.上次状态); return; }
    if (类型 === 'wanted:changed') {
      const 犯罪 = typeof 详情?.payload?.crime === 'string' ? 详情.payload.crime : '';
      if (犯罪 && 犯罪 !== 'evade') {
        this.识别.记犯罪(犯罪 as Parameters<识别跟踪器['记犯罪']>[0], true);
        if (String(this.上次状态.最近玩家 ?? '').trim()) this.识别.记同伙();
      }
      return;
    }
    if (类型 === 'wanted:inevitable') return;
  };
  private readonly 资产监听 = (event: Event) => {
    const 明细 = (event as CustomEvent<资产明细>).detail ?? {};
    const 签名 = `${资产文本(明细.bank)}|${资产文本(明细.cash)}`;
    if (签名 === this.上次资产签名) return;
    this.上次资产签名 = 签名;
    const 银行 = this.资产行?.querySelector<HTMLElement>('[data-asset="bank"] .hud-asset-value');
    const 现金 = this.资产行?.querySelector<HTMLElement>('[data-asset="cash"] .hud-asset-value');
    if (银行) 银行.textContent = 资产文本(明细.bank);
    if (现金) 现金.textContent = 资产文本(明细.cash);
    const 现金数 = Number(明细.cash);
    const 上次现金 = this.上次现金;
    if (上次现金 !== null && Number.isFinite(现金数) && Number.isFinite(上次现金) && 现金数 !== 上次现金) this.显示现金差值(现金数 - 上次现金);
    this.上次现金 = Number.isFinite(现金数) ? 现金数 : null;
  };

  private 显示现金差值(差值: number): void {
    const 行 = this.资产行?.querySelector<HTMLElement>('[data-asset="cash"]');
    if (!行 || !Number.isFinite(差值) || 差值 === 0) return;
    this.现金差值节点?.remove();
    if (this.现金差值计时) window.clearTimeout(this.现金差值计时);
    const 节点 = document.createElement('span');
    节点.className = `hud-cash-delta ${差值 > 0 ? 'is-plus' : 'is-minus'}`;
    节点.textContent = `${差值 > 0 ? '+' : '-'}${资产文本(Math.abs(差值))}`;
    行.appendChild(节点);
    this.现金差值节点 = 节点;
    this.现金差值计时 = window.setTimeout(() => {
      节点.remove();
      if (this.现金差值节点 === 节点) this.现金差值节点 = null;
      this.现金差值计时 = 0;
    }, 2000);
  }
  private readonly 衣柜监听 = () => {
    this.衣柜.打开();
  };
  private readonly 换装监听 = (event: Event) => {
    const 详情 = (event as CustomEvent<{ 变化?: unknown }>).detail;
    if (详情?.变化 === false) return;
    this.识别.消除('换装');
    this.渲染识别(this.上次状态);
  };
  private readonly 航点监听 = (event: Event) => {
    const detail = (event as CustomEvent<航点 | null>).detail;
    this.航点 = detail && typeof detail.x === 'number' && typeof detail.z === 'number' ? { x: Number(detail.x), z: Number(detail.z), name: typeof detail.name === 'string' ? detail.name : undefined } : null;
  };
  private readonly 快照监听 = (event: Event) => {
    const 详情 = (event as CustomEvent<{ self?: Record<string, unknown>; entities?: Array<Record<string, unknown>> }>).detail;
    const 载具id = String(详情?.self?.vehicleId ?? '').trim();
    const 实体 = 载具id && Array.isArray(详情?.entities) ? 详情.entities.find(项 => 项 && String(项.id ?? '') === 载具id) : null;
    this.载具车型 = 实体 ? String(实体.variant ?? '') : '';
    if (Object.keys(this.上次状态).length) this.渲染载具铭牌(this.上次状态);
  };
  private readonly 雷达召唤键 = (event: KeyboardEvent) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.code !== 'ArrowUp') return;
    if (意图.有打开面板()) return;
    this.呼出雷达();
  };
  private readonly 雷达召唤 = () => this.呼出雷达();
  private readonly 雷达视角变更 = (event: Event) => {
    const 视角 = (event as CustomEvent<unknown>).detail;
    this.设置雷达视角(视角);
  };

  设置雷达视角(视角: unknown): void {
    const 归一 = 归一化雷达视角(视角);
    if (归一 === this.雷达视角) return;
    this.雷达视角 = 归一;
    保存雷达视角(归一);
    this.应用雷达外观();
    if (Object.keys(this.上次状态).length) this.更新(this.上次状态, this.上次模式);
  }

  呼出雷达(): void {
    this.雷达呼出到 = performance.now() + 雷达呼出毫秒;
    if (!Object.keys(this.上次状态).length) return;
    this.渲染雷达可见(this.上次状态);
    this.渲染载具铭牌(this.上次状态);
  }

  constructor() {
    window.addEventListener('leonida:feedback', this.反馈监听);
    window.addEventListener('leonida:action-rejected', this.动作被拒监听);
    window.addEventListener('leonida:phone-notification', this.手机通知监听);
    this.手机横幅节点?.addEventListener('click', this.手机横幅点击);
    window.addEventListener('leonida:waypoint', this.航点监听);
    window.addEventListener('leonida:world-snapshot', this.快照监听);
    window.addEventListener('keydown', this.雷达召唤键, true);
    this.雷达呼出按钮?.addEventListener('click', this.雷达召唤);
    window.addEventListener('leonida:radar-summon', this.雷达召唤);
    window.addEventListener('leonida:radar-view', this.雷达视角变更);
    if (this.罗盘字母) {
      this.罗盘字母.replaceChildren(...罗盘分度.map(({ 角度, 字母 }) => {
        const 项 = document.createElement('span');
        项.className = `compass-letter ${字母 ? 'compass-letter-major' : 'compass-letter-minor'}`;
        项.dataset.angle = String(角度);
        项.textContent = 字母 || '·';
        return 项;
      }));
      this.罗盘字母项.push(...this.罗盘字母.querySelectorAll<HTMLElement>('.compass-letter'));
    }
    const 初始航点 = (window as { __leonidaWaypoint?: 航点 | null }).__leonidaWaypoint;
    if (初始航点) this.航点 = 初始航点;
    this.清单折叠 = 读本地(清单折叠存储键) === '1';
    this.清单区域?.classList.toggle('dive-discoveries-collapsed', this.清单折叠);
    this.清单标题?.addEventListener('click', () => this.设置清单折叠(!this.清单折叠));
    this.同步清单标题();
    window.addEventListener('leonida:world-hint', this.世界提示监听);
    window.addEventListener('leonida:world-event', this.通缉事件);
    window.addEventListener('leonida:assets', this.资产监听);
    window.addEventListener(换装事件, this.换装监听);
    window.addEventListener('leonida:衣柜', this.衣柜监听);
    this.衣柜.挂载();
    window.addEventListener('keydown', this.世界交互键, true);
    window.addEventListener('pointerdown', this.世界交互键 as EventListener, true);
    window.addEventListener('leonida:触屏长按', this.触屏长按交互);
    window.addEventListener('leonida:world-action', this.载具动作监听);
    window.addEventListener('leonida:gamepad-interact', this.手柄交互);
    window.addEventListener('leonida:抢劫界面', this.抢劫界面监听);
    window.addEventListener('leonida:玩法界面', this.玩法界面监听);
    window.addEventListener('leonida:商店状态', this.商店状态监听);
    this.世界提示触屏?.addEventListener('click', this.触屏提示点击);
    this.抢劫动作按钮?.addEventListener('click', this.抢劫动作点击);
    window.addEventListener('leonida:display-settings', this.显示设置监听);
    window.addEventListener('leonida:输入参数变更', this.输入参数监听);
    window.addEventListener('leonida:subtitle-settings', this.字幕设置监听);
    window.addEventListener('leonida:notification-settings', this.通知设置监听);
    window.addEventListener('leonida:accessibility-change', this.可访问性监听);
    
    
    window.addEventListener('leonida:melee-hit', this.近战命中监听);
    window.addEventListener('leonida:melee-blocked', this.近战格挡监听);
    window.addEventListener('leonida:melee-perfect', this.完美格挡监听);
    this.应用字幕设置();
    this.应用通知视野();
    this.目标HUD.启动();
    this.应用显示设置();
    this.建立状态段();
    this.分层.挂载();
    window.addEventListener('keydown', this.唤醒HUD, true);
    window.addEventListener('pointerdown', this.唤醒HUD, true);
    window.addEventListener('wheel', this.唤醒HUD, { capture: true, passive: true });
    window.addEventListener('leonida:gamepad-interact', this.唤醒HUD);
    window.addEventListener('leonida:输入动作', this.唤醒HUD);
    this.唤醒HUD();
    this.拍照.启动();
    (window as unknown as { __leonidaPhoto?: 拍照模式 }).__leonidaPhoto = this.拍照;
  }

  private 建立状态段(): void {
    for (const 行 of Array.from(document.querySelectorAll<HTMLElement>('.status-row[data-status]'))) {
      const 状态键 = 行.dataset.status ?? '';
      const 轨道 = 行.querySelector<HTMLElement>('.status-track');
      if (!状态键 || !轨道) continue;
      const 段们 = Array.from({ length: 状态条段数 }, () => {
        const 段 = document.createElement('span');
        段.className = 'status-seg';
        const 填 = document.createElement('span');
        填.className = 'status-seg-fill';
        段.appendChild(填);
        return 段;
      });
      轨道.replaceChildren(...段们);
      this.状态段表.set(状态键, 段们);
    }
  }

  private 设置状态条(状态键: string, 值: number): void {
    const 段们 = this.状态段表.get(状态键);
    if (!段们) return;
    const 填充 = 状态条段填充(值, 段们.length);
    const 上次 = this.状态条缓存.get(状态键);
    if (上次 && 上次.length === 填充.length && 上次.every((项, 序) => 项 === 填充[序])) return;
    this.状态条缓存.set(状态键, 填充);
    段们.forEach((段, 序号) => {
      const 填 = 段.firstElementChild as HTMLElement | null;
      写样式(填, 'transform', `scaleX(${填充[序号] ?? 0})`);
    });
  }

  应用显示设置(): void {
    this.雷达形状 = 读取雷达形状();
    this.雷达视角 = 读取雷达视角();
    this.距离单位 = 读取距离单位();
    this.应用雷达外观();
    this.同步高度单位();
    if (Object.keys(this.上次状态).length) this.更新(this.上次状态, this.上次模式);
  }

  private 应用雷达外观(): void {
    this.小地图?.classList.toggle('radar-circle', this.雷达形状 === '圆');
    this.小地图?.classList.toggle('radar-square', this.雷达形状 === '方');
    if (this.小地图) this.小地图.dataset.雷达视角 = this.雷达视角;
    if (typeof document !== 'undefined') document.body.dataset.雷达形状 = this.雷达形状;
  }

  private 渲染雷达可见(状态: 界面状态): void {
    const 室内 = Boolean(状态.室内);
    const 呼出 = performance.now() < this.雷达呼出到;
    const 显示 = this.雷达视角 !== '罗盘' && (!室内 || 呼出);
    this.小地图?.classList.toggle('radar-hidden', !显示);
    this.雷达呼出按钮?.classList.toggle('hidden', 显示);
    if (!显示) this.铭牌容器?.classList.add('hidden');
  }

  private 渲染载具铭牌(状态: 界面状态): void {
    const 容器 = this.铭牌容器;
    if (!容器) return;
    const 载具id = String(状态.vehicleId ?? '').trim();
    if (!载具id || this.雷达视角 === '罗盘' || this.小地图?.classList.contains('radar-hidden')) {
      容器.classList.add('hidden');
      this.上次铭牌签名 = '';
      return;
    }
    const 铭牌 = 取载具铭牌(this.载具车型);
    const 厂牌 = 铭牌?.厂牌 ?? '';
    const 车型 = 铭牌?.车型 ?? 取文本('车辆.未知');
    const 年款 = 铭牌 ? String(铭牌.年款) : '';
    const 签名 = `${厂牌}|${车型}|${年款}`;
    if (签名 !== this.上次铭牌签名) {
      this.上次铭牌签名 = 签名;
      const 厂标 = 容器.querySelector<HTMLElement>('.hud-vehicle-mark');
      const 厂牌节点 = 容器.querySelector<HTMLElement>('.hud-vehicle-brand');
      const 车型节点 = 容器.querySelector<HTMLElement>('.hud-vehicle-model');
      const 年款节点 = 容器.querySelector<HTMLElement>('.hud-vehicle-year');
      if (厂标) 厂标.textContent = 厂牌.slice(0, 1).toUpperCase();
      if (厂牌节点) 厂牌节点.textContent = 厂牌.toUpperCase();
      if (车型节点) 车型节点.textContent = 车型;
      if (年款节点) 年款节点.textContent = 年款;
      容器.setAttribute('aria-label', [厂牌, 车型, 年款].filter(Boolean).join(' '));
    }
    容器.classList.remove('hidden');
  }

  private 同步高度单位(): void {
    if (!this.高度单位节点) return;
    const 文案 = 取文本(this.距离单位 === '英尺' ? '仪表.高度单位' : '仪表.高度单位米');
    if (this.高度单位节点.textContent !== 文案) this.高度单位节点.textContent = 文案;
  }

  设置双持(开启: boolean): void {
    const 值 = Boolean(开启);
    if (值 === this.双持中) return;
    this.双持中 = 值;
    if (Object.keys(this.上次状态).length) this.更新(this.上次状态, this.上次模式);
  }

  显示通知(文本: string, 变体: '普通' | '平字' = '普通'): void {
    if (!文本) return;
    this.唤醒HUD();
    this.显示分层(变体 === '平字' ? '任务' : '受击', 文本);
  }

  显示分层(类别: 反馈类别, 文本: string, 选项: 分层选项 = {}): 反馈投递 | null {
    const 投递 = this.分层.显示(类别, 文本, 选项);
    if (!投递) return null;
    this.唤醒HUD();
    if (类别 === '抢车成功' || 类别 === '通缉变化') this.待脉冲通缉星 = true;
    window.dispatchEvent(new CustomEvent('leonida:feedback', { detail: { 投递, 文本, 选项 } }));
    return 投递;
  }

  设置通知视野(视野: 分层视野): void {
    this.分层.设置视野(视野);
  }

  private 渲染世界提示(): void {
    this.唤醒HUD();
    let 最佳: 世界提示 | null = null;
    for (const 提示 of this.世界提示表.values()) {
      if (!最佳) { 最佳 = 提示; continue; }
      const 优 = (提示.优先级 ?? 0) - (最佳.优先级 ?? 0);
      if (优 > 0 || (优 === 0 && (提示.距离 ?? Infinity) < (最佳.距离 ?? Infinity))) 最佳 = 提示;
    }
    if (意图.有打开面板()) 最佳 = null;
    const 近战文案 = 最佳 ? '' : 近战提示文本(this.近战可用);
    if (!最佳 && 近战文案) 最佳 = { 来源: 近战提示来源, 文本: 近战文案, 按键: '' };
    this.当前世界提示 = 最佳;
    window.dispatchEvent(new CustomEvent('leonida:世界提示状态', { detail: { 有交互: Boolean(最佳 && 最佳.按键 && 最佳.按键 === 世界交互按键.交互) } }));
    if (!this.世界提示区域) return;
    if (!最佳) {
      this.世界提示区域.classList.add('hidden');
      if (this.世界提示触屏) this.世界提示触屏.hidden = true;
      return;
    }
    this.世界提示区域.classList.remove('hidden');
    if (this.世界提示文字) this.世界提示文字.textContent = 最佳.文本;
    if (this.世界提示按键) {
      const 键文 = 最佳.按键 ? this.提示键文案(最佳.按键) : '';
      this.世界提示按键.textContent = 键文;
      this.世界提示按键.classList.toggle('hidden', !键文);
    }
    if (this.世界提示触屏) {
      this.世界提示触屏.hidden = !最佳.按键 || !读取触屏参数().显示交互按钮;
      this.世界提示触屏.textContent = 最佳.文本;
    }
  }

  private 提示键文案(码: string): string {
    const 触屏 = 当前设备态() === '触屏';
    const 上下文 = 意图.取上下文();
    const 交战码 = 码 === 世界交互按键.交互 && 上下文.has('战斗') ? 当前交互键(上下文) : '';
    const 签名 = `${码}|${取绑定版本()}|${触屏}|${交战码}`;
    if (this.提示键缓存?.签名 === 签名) return this.提示键缓存.文案;
    let 文案 = 按键显示名(码);
    if (码 === 世界交互按键.交互 && 触屏) 文案 = 动作键显示('交互', 取当前绑定() as Record<string, string[]>, '触屏') || 按键显示名(码);
    else if (交战码) 文案 = 按键显示名(交战码) || 按键显示名(码);
    this.提示键缓存 = { 签名, 文案 };
    return 文案;
  }

  private 设置清单折叠(折叠: boolean): void {
    this.清单折叠 = 折叠;
    this.清单区域?.classList.toggle('dive-discoveries-collapsed', 折叠);
    写本地(清单折叠存储键, 折叠 ? '1' : '0');
    this.同步清单标题();
  }

  private 同步清单标题(): void {
    if (!this.清单标题) return;
    const 标签 = 取文本(this.清单折叠 ? '潜水.清单展开' : '潜水.清单折叠');
    if (this.清单标题.getAttribute('aria-label') !== 标签) this.清单标题.setAttribute('aria-label', 标签);
    if (this.清单标题.getAttribute('title') !== 标签) this.清单标题.setAttribute('title', 标签);
    const 展开 = String(!this.清单折叠);
    if (this.清单标题.getAttribute('aria-expanded') !== 展开) this.清单标题.setAttribute('aria-expanded', 展开);
  }

  显示字幕(说话人: string, 正文: string, 持续毫秒 = 0, 来源 = '任务'): void {
    if (!正文) return;
    this.唤醒HUD();
    window.dispatchEvent(new CustomEvent('leonida:subtitle', { detail: { 说话人, 正文, 持续毫秒, 来源 } }));
  }

  应用通知视野(): void {
    const 减少 = 有效减少动效(读取可访问性偏好());
    this.设置通知视野({ 偏好: 读取通知偏好(), 档位: 画质输入().档位, 减少动效: 减少 });
    if (typeof document !== 'undefined' && document.documentElement?.dataset) {
      if (减少) document.documentElement.dataset.reduceMotion = 'reduce';
      else delete document.documentElement.dataset.reduceMotion;
    }
  }

  脉冲通缉星(): void {
    const 容器 = this.星星容器;
    if (!容器) return;
    const 星们 = Array.from(容器.querySelectorAll<SVGElement>('.wanted-star')).filter(星 => !星.classList.contains('wanted-star-empty'));
    if (!星们.length) return;
    for (const 星 of 星们) 星.classList.remove('wanted-star-pulse');
    void 容器.getBoundingClientRect();
    for (const 星 of 星们) 星.classList.add('wanted-star-pulse');
  }

  应用字幕设置(): void {
    this.字幕设置 = 读取字幕设置();
    const 根 = document.documentElement.style;
    根.setProperty('--subtitle-size', 字幕字号表[this.字幕设置.大小]);
    根.setProperty('--subtitle-bg', 字幕背景表[this.字幕设置.背景]);
    document.body.dataset.字幕背景 = this.字幕设置.背景;
  }

  设置任务目标(任务: 任务界面项 | null): void {
    this.目标HUD.更新(任务);
  }

  显示任务完成(任务名: string, 金额: number): void {
    this.目标HUD.显示完成(任务名, 金额);
  }

  更新(状态: 界面状态 = {}, 状态模式: 游戏模式 = 'explore'): void {
    this.上次状态 = 状态;
    this.上次模式 = 状态模式;
    this.近战可用 = 近战提示可用(状态, 状态模式);
    const 现在 = performance.now();
    if (document.body.dataset.gameState !== 状态模式) document.body.dataset.gameState = 状态模式;
    切类(this.篮球区域, 'hidden', 状态模式 !== 'basketball');
    切类(this.玩家状态, 'hidden', 状态模式 === 'basketball');
    切类(this.潜水区域, 'hidden', 状态模式 !== 'diving');
    const 氧气 = Math.max(0, Math.min(60, Number(状态.氧气) || 0));
    写样式(this.氧气条, 'transform', `scaleX(${氧气 / 60})`);
    写文本(this.氧气值, String(Math.ceil(氧气)));
    if (this.发现点容器 && 状态模式 === 'diving') {
      const 已发现 = new Set(Array.isArray(状态.水下发现) ? 状态.水下发现.map(String) : []);
      const 位置 = { x: Number(状态.positionX) || 0, z: Number(状态.positionZ) || 0 };
      const 附近 = 发现注册表.filter(点 => !已发现.has(点.id)).map(点 => ({ 点, 距离: Math.hypot(点.x - 位置.x, 点.z - 位置.z) })).sort((甲, 乙) => 甲.距离 - 乙.距离).slice(0, 3);
      this.发现点容器.replaceChildren(...附近.map(({ 点, 距离 }, 序号) => {
        const 圆点 = document.createElement('span');
        圆点.className = `dive-dot${序号 === 0 ? ' active' : ''}`;
        圆点.title = 发现点提示文本(点.id, 距离);
        return 圆点;
      }));
      this.渲染发现清单(状态);
    }
    const 飞行 = 状态模式 === 'flying';
    const 通缉 = Math.max(0, Math.min(6, Math.floor(Number(状态.wantedLevel) || 0)));
    切类(document.body, 'wanted-active', 通缉 > 0);
    切类(this.小地图, 'wanted', 通缉 > 0);
    const 场景 = 雷达场景(状态模式);
    const 常显雷达 = 状态模式 === 'driving' || 状态模式 === 'flying' || 状态模式 === 'wanted' || 状态模式 === 'diving';
    if (this.小地图) {
      if (this.小地图.dataset.雷达场景 !== 雷达场景键[场景]) this.小地图.dataset.雷达场景 = 雷达场景键[场景];
      切类(this.小地图, 'radar-circle', this.雷达形状 === '圆');
      切类(this.小地图, 'radar-square', this.雷达形状 === '方');
      切类(this.小地图, 'radar-dynamic', !常显雷达);
      if (this.小地图.dataset.雷达视角 !== this.雷达视角) this.小地图.dataset.雷达视角 = this.雷达视角;
    }
    this.渲染雷达可见(状态);
    this.渲染载具铭牌(状态);
    if (this.雷达模式文字) {
      const 文案 = 取文本(`雷达.场景.${场景}`);
      if (this.雷达模式文字.textContent !== 文案) this.雷达模式文字.textContent = 文案;
    }
    写属性(this.雷达模式图标, 'href', `#${雷达场景图标[场景]}`);
    this.渲染区域(状态);
    if (通缉 !== this.上次通缉) this.显示分层('通缉变化', '');
    写文本(this.警察文字, 通缉 > 0 ? 取文本('HUD.警察追捕').replace('{星}', String(通缉)) : '');
    切类(this.警察区域, 'hidden', 通缉 === 0);
    const 星描述 = 状态.通缉识别 !== undefined ? 规范化识别(状态.通缉识别) : this.识别.描述;
    const 星态 = 判定通缉星态(typeof 状态.通缉状态 === 'string' ? 状态.通缉状态 : null, 通缉, 星描述);
    if (this.星星容器 && (this.星星容器.dataset.level !== String(通缉) || this.星星容器.dataset.通缉态 !== 星态)) {
      this.星星容器.dataset.level = String(通缉);
      this.星星容器.dataset.通缉态 = 星态;
      this.星星容器.replaceChildren(...通缉星列表按态(通缉, 星态));
    }
    if (this.待脉冲通缉星) {
      this.待脉冲通缉星 = false;
      this.脉冲通缉星();
    }
    切类(this.星星容器, 'hidden', 通缉 === 0);
    切类(this.快捷容器, 'hidden', 通缉 === 0);
    this.同步识别(状态, 通缉);
    this.上次通缉 = 通缉;
    const 罗盘可见 = this.雷达视角 === '罗盘' || 罗盘应显示(状态模式, 通缉);
    切类(this.罗盘, 'hidden', !罗盘可见);
    if (罗盘可见) this.渲染罗盘(Number(状态.headingDeg) || 0, 状态);
    切类(this.高度带, 'hidden', !飞行);
    const 血量 = Math.max(0, Math.min(100, Number(状态.health) || 0));
    const 护甲 = Math.max(0, Math.min(100, Number(状态.armor) || 0));
    const 体力 = Math.max(0, Math.min(100, Number(状态.体力) || 0));
    const 专注 = Math.max(0, Math.min(100, Number(状态.focus) || 0));
    const 战斗 = 通缉 > 0 || 状态模式 === 'wanted';
    const 瞄准 = 状态.姿态?.瞄准 === true;
    const 条可见 = 状态条可见(战斗, 血量, 体力, 专注, 瞄准);
    this.设置状态条('health', 血量);
    切类(this.生命行, 'hidden', !条可见.生命);
    切类(this.生命行, 'status-armor-ring', 护甲 > 0);
    this.设置状态条('armor', 护甲);
    切类(this.护甲行, 'hidden', !护甲可见(护甲));
    this.设置状态条('stamina', 体力);
    切类(this.体力行, 'hidden', !条可见.体力);
    this.设置状态条('focus', 专注);
    写样式(this.专注薄条, 'width', `${专注}%`);
    切类(this.专注薄条框, 'hidden', !条可见.专注);
    切类(this.专注行, 'hidden', !条可见.专注 || 状态模式 === 'diving');
    切类(document.body, 'player-injured', 血量 < 40);
    const 武器视图 = 武器显示条件(状态);
    if (this.弹药节点) {
      写文本(this.弹匣节点, String(武器视图.弹匣));
      写文本(this.备弹节点, String(武器视图.备弹));
      写属性(this.弹药节点, 'aria-label', 武器视图.弹药);
      切类(this.弹药节点, 'hidden', !弹药应显示(武器视图.显示弹药, this.双持中));
    }
    切类(this.武器节点, 'hidden', !武器视图.显示弹药);
    if (this.武器名称节点) {
      写文本(this.武器名称节点, 武器视图.武器名称);
      切类(this.武器名称节点, 'hidden', !武器视图.显示武器名);
    }
    切类(this.投掷区域, 'hidden', !武器视图.显示投掷);
    写文本(this.投掷文字, 武器视图.投掷文字);
    切类(this.持物区域, 'hidden', !武器视图.显示持物);
    写文本(this.持物文字, 武器视图.持物文字);
    切类(this.雷达模式区域, 'hidden', 状态模式 === 'basketball');
    this.刷新本地候选(状态, 状态模式);
    切类(this.交互, 'hidden', true);
    写文本(this.高度读数, 高度读数文本(状态.altitude, this.距离单位));
    this.同步高度单位();
    写文本(this.篮球得分节点, String(Math.max(0, Math.min(篮球投篮上限, Math.floor(Number(状态.篮球得分) || 0)))));
    写文本(this.篮球总数字点, `/ ${篮球投篮上限}`);
    写文本(this.篮球时间节点, 篮球时间(状态.篮球剩余毫秒));
    this.渲染准星(状态, 状态模式, 瞄准);
    this.分层.每帧(现在);
    this.渲染导航(Number(状态.headingDeg) || 0, { x: Number(状态.positionX) || 0, z: Number(状态.positionZ) || 0 }, 状态模式);
    this.刷新HUD活跃(状态, 状态模式);
  }

  private 渲染准星(状态: 界面状态, 状态模式: 游戏模式, 瞄准: boolean): void {
    if (!this.准星) return;
    const 停用 = 状态模式 === 'driving' || 状态模式 === 'flying' || 状态模式 === 'basketball';
    const 空手 = String(状态.weapon ?? 'fists') === 'fists';
    const 形态 = 停用 ? '隐藏' : 瞄准 ? '瞄准' : 空手 ? '空手' : '隐藏';
    if (形态 === this.上次准星状态) return;
    this.上次准星状态 = 形态;
    this.准星.dataset.状态 = 形态;
  }




  private 同步识别(状态: 界面状态, 通缉: number): void {
    const 现在 = performance.now();
    const 步长 = this.上次帧毫秒 > 0 ? Math.min(0.25, Math.max(0, (现在 - this.上次帧毫秒) / 1000)) : 0;
    this.上次帧毫秒 = 现在;
    if (通缉 === 0) {
      this.识别.重置();
      this.渲染识别(状态);
      return;
    }
    if (状态.通缉识别 !== undefined && this.上次通缉 !== 通缉) {
      const 服务端 = 规范化识别(状态.通缉识别);
      for (const 类别 of 识别类别顺序) this.识别.描述[类别] = Math.max(this.识别.描述[类别], 服务端[类别]);
    }
    const 有人相伴 = String(状态.最近玩家 ?? '').trim().length > 0;
    this.识别.推进(步长, 有人相伴 ? 0 : Infinity);
    const 服装 = 读取当前服装();
    if (服装 !== this.上次服装) { this.识别.消除('换装'); this.上次服装 = 服装; }
    const 武器 = String(状态.weapon ?? '');
    if (this.上次武器 && 武器 && 武器 !== this.上次武器) this.识别.消除('换枪');
    if (武器) this.上次武器 = 武器;
    const 载具 = String(状态.vehicleId ?? '');
    if (this.上次载具Id && 载具 && 载具 !== this.上次载具Id) this.识别.消除('换车');
    if (载具) this.上次载具Id = 载具;
    this.渲染识别(状态);
  }

  private 渲染识别(状态: 界面状态): void {
    const 容器 = this.识别容器;
    if (!容器) return;
    const 通缉 = Math.max(0, Math.min(6, Math.floor(Number(状态.wantedLevel) || 0)));
    const 类别们 = 通缉 > 0 ? this.识别.列表() : [];
    const 签名 = 类别们.join('|');
    if (签名 === this.上次识别签名) return;
    this.上次识别签名 = 签名;
    const 目标 = new Set(类别们);
    const 现有 = new Set<string>();
    for (const 节点 of Array.from(容器.querySelectorAll<SVGSVGElement>('.wanted-heat-icon'))) {
      const 类别 = 节点.dataset.识别 ?? '';
      if (!目标.has(类别 as 识别类别)) {
        this.安排识别退场(节点);
        continue;
      }
      节点.classList.remove('wanted-heat-leaving');
      现有.add(类别);
    }
    for (const 类别 of 类别们) {
      if (现有.has(类别)) continue;
      容器.querySelector(`.wanted-heat-icon.wanted-heat-leaving[data-识别="${类别}"]`)?.remove();
      const 节点 = 识别图标(类别, 取文本(识别标题键[类别]));
      节点.classList.add('wanted-heat-enter');
      容器.appendChild(节点);
    }
    const 有余 = Boolean(容器.querySelector('.wanted-heat-icon:not(.wanted-heat-leaving)'));
    容器.classList.toggle('hidden', !有余 && !容器.querySelector('.wanted-heat-leaving'));
  }

  private 安排识别退场(节点: SVGSVGElement): void {
    if (节点.classList.contains('wanted-heat-leaving')) return;
    节点.classList.add('wanted-heat-leaving');
    节点.setAttribute('aria-hidden', 'true');
    window.setTimeout(() => {
      if (!节点.classList.contains('wanted-heat-leaving')) return;
      节点.remove();
      if (this.识别容器 && !this.识别容器.querySelector('.wanted-heat-icon')) this.识别容器.classList.add('hidden');
    }, 识别退场毫秒);
  }

  private 渲染区域(状态: 界面状态): void {
    if (!this.区域标签 || !this.区域名) return;
    const 区域 = 取区域(Number(状态.positionX) || 0, Number(状态.positionZ) || 0);
    if (!区域) {
      this.区域标签.classList.add('hidden');
      this.当前区域 = null;
      return;
    }
    const 文案 = 取文本(区域.地名键);
    this.区域标签.classList.remove('hidden');
    if (this.当前区域 !== 区域.id) {
      const 首次 = this.当前区域 === null;
      this.当前区域 = 区域.id;
      this.区域提示到 = performance.now() + 4000;
      this.区域名.textContent = 文案;
      this.区域标签.classList.add('跨区');
      if (!首次) this.显示分层('区域变化', '');
    } else if (performance.now() > this.区域提示到) {
      this.区域标签.classList.remove('跨区');
    }
  }

  private 刷新HUD活跃(状态: 界面状态, 状态模式: 游戏模式): void {
    const 现在 = performance.now();
    const 弹药 = 状态.weapons?.[String(状态.weapon || 'fists')];
    const 签名 = [
      状态.health, 状态.armor, 状态.体力, 状态.focus,
      状态.wantedLevel, 状态.wantedHeat, 状态.通缉状态,
      状态.vehicleId, 状态.weapon, 弹药?.magazine, 弹药?.reserve,
      状态.氧气, 状态.篮球得分, 状态.cash, 状态.抢劫?.阶段,
      状态模式, 状态.positionX, 状态.positionZ
    ].join('|');
    const 常显 = 状态模式 === 'driving' || 状态模式 === 'flying' || 状态模式 === 'wanted' || 状态模式 === 'diving';
    if (签名 !== this.活跃签名 || 常显) {
      this.活跃签名 = 签名;
      this.HUD活跃到 = 现在 + HUD静止淡出毫秒;
    }
    const 活跃 = 现在 < this.HUD活跃到 ? '1' : '0';
    if (document.body.dataset.hud活跃 !== 活跃) document.body.dataset.hud活跃 = 活跃;
  }

  private 刷新本地候选(状态: 界面状态, 状态模式: 游戏模式): void {
    const 提示 = 本地交互提示(状态, 状态模式);
    this.发布提示(载具提示来源, 提示.载具);
    this.发布提示(玩家提示来源, 提示.玩家);
  }

  private 发布提示(来源: string, 提示: 世界提示发布 | null): void {
    window.dispatchEvent(new CustomEvent('leonida:world-hint', { detail: { 来源, 提示 } }));
  }

  private 渲染发现清单(状态: 界面状态): void {
    const 已发现 = new Set(Array.isArray(状态.水下发现) ? 状态.水下发现.map(String) : []);
    const 总数 = 发现注册表.length;
    const 已发现数 = 发现注册表.reduce((计数, 点) => 计数 + (已发现.has(点.id) ? 1 : 0), 0);
    if (this.清单计数) {
      this.清单计数.textContent = `${已发现数}/${总数}`;
      this.清单计数.setAttribute('aria-label', `${取文本('潜水.已发现')} ${已发现数}/${总数}`);
    }
    this.同步清单标题();
    if (!this.清单列表) return;
    const 位置 = { x: Number(状态.positionX) || 0, z: Number(状态.positionZ) || 0 };
    const 可见条目 = 发现清单条目列表(位置, 已发现);
    if (!可见条目.length) {
      const 空项 = document.createElement('li');
      空项.className = 'dive-discovery dive-discoveries-empty';
      空项.textContent = 取文本('潜水.清单空');
      this.清单列表.replaceChildren(空项);
      return;
    }
    this.清单列表.replaceChildren(...可见条目.map(条目 => {
      const 项 = document.createElement('li');
      项.className = 'dive-discovery';
      if (条目.状态键 === '潜水.已发现') 项.classList.add('dive-discovery-found');
      if (条目.状态键 === '潜水.当前可发现') 项.classList.add('dive-discovery-in-range');
      项.title = 发现点提示文本(条目.编号, 条目.距离);
      const 编号 = document.createElement('span');
      编号.className = 'dive-discovery-label';
      编号.textContent = 取文本('潜水.清单项').replace('{序号}', String(条目.序号).padStart(2, '0')).replace('{总数}', String(总数)).replace('{距离}', String(Math.round(条目.距离)));
      const 状态标签 = document.createElement('span');
      状态标签.className = 'dive-discovery-state';
      状态标签.textContent = 取文本(条目.状态键);
      项.append(编号, 状态标签);
      return 项;
    }));
  }

  private 渲染罗盘(朝向: number, 状态: 界面状态): void {
    if (!this.罗盘字母 || !this.罗盘) return;
    const 签名 = `${朝向.toFixed(1)}|${Number(状态.positionX) || 0}|${Number(状态.positionZ) || 0}|${this.航点 ? `${this.航点.x}|${this.航点.z}` : ''}`;
    if (签名 === this.罗盘签名) return;
    this.罗盘签名 = 签名;
    for (const 项 of this.罗盘字母项) {
      const 偏差 = 偏差角(Number(项.dataset.angle) || 0, 朝向);
      const 可见 = Math.abs(偏差) <= 罗盘可见半幅;
      项.style.opacity = 可见 ? '1' : '0';
      项.style.left = `${50 + 偏差 / 罗盘可见半幅 * 50}%`;
    }
    const 位置 = { x: Number(状态.positionX) || 0, z: Number(状态.positionZ) || 0 };
    if (this.航点 && this.罗盘航点) {
      const 偏差 = 偏差角(方位角(位置, this.航点), 朝向);
      const 可见 = Math.abs(偏差) <= 罗盘可见半幅;
      this.罗盘航点.classList.toggle('hidden', !可见);
      this.罗盘航点.style.left = `${50 + 偏差 / 罗盘可见半幅 * 50}%`;
      if (this.罗盘航点距离) this.罗盘航点距离.textContent = 距离文本(Math.hypot(this.航点.x - 位置.x, this.航点.z - 位置.z));
    } else {
      this.罗盘航点?.classList.add('hidden');
    }
  }

  private 渲染导航(朝向: number, 位置: { x: number; z: number }, 状态模式: 游戏模式): void {
    const 有航点 = Boolean(this.航点) && 状态模式 !== 'basketball';
    if (!有航点 || !this.航点) {
      this.导航横幅?.classList.add('hidden');
      this.图内距离?.classList.add('hidden');
      return;
    }
    const 距离 = Math.hypot(this.航点.x - 位置.x, this.航点.z - 位置.z);
    const 到达 = 距离 < 导航到达半径米;
    this.图内距离?.classList.toggle('hidden', 到达);
    if (到达) return;
    const 偏差 = 偏差角(方位角(位置, this.航点), 朝向);
    const 转向 = 转向键(偏差);
    this.导航横幅?.classList.toggle('hidden', 转向 === 'straight');
    if (this.导航文字) this.导航文字.textContent = 取文本(转向文案键[转向] || '导航.直行');
    if (this.导航距离) this.导航距离.textContent = 距离文本(距离);
    if (this.图内距离) this.图内距离.textContent = 距离文本(距离);
    if (this.导航箭头) {
      this.导航路径?.setAttribute('d', 转向路径[转向] || 转向路径.straight);
      this.导航箭头.style.transform = `rotate(${转向旋转[转向] || 0}deg)`;
    }
  }
}

export const 拍照参数 = Object.freeze({
  拖拽偏航每像素: 0.004,
  拖拽俯仰每像素: 0.003,
  方向键偏航每秒: 1.1,
  方向键俯仰每秒: 0.7,
  俯仰下限: -1.15,
  俯仰上限: 1.15,
  镜头每格: 0.08,
  镜头下限: 0.5,
  镜头上限: 2.2
});

type 拍照相机 = { orbitYawOffset: number; orbitPitchOffset: number; 目标镜距倍率: number };
type 拍照窗口 = { __game?: { cameraSystem?: 拍照相机 } };

export type 拍照记录 = { 数据: string; 字节数: number; 生成时刻: number };

const 夹 = (值: number, 下限: number, 上限: number): number => Math.max(下限, Math.min(上限, 值));

export function 截图文件名(时刻: number): string {
  const 值 = Number.isFinite(时刻) ? Math.max(0, Math.floor(时刻)) : 0;
  return `leonida-${值}.png`;
}

export function 截图字节数(数据: string): number {
  if (typeof 数据 !== 'string' || !数据.startsWith('data:')) return 0;
  const 逗号 = 数据.indexOf(',');
  if (逗号 < 0) return 0;
  const 正文 = 数据.slice(逗号 + 1);
  if (!正文) return 0;
  const 填充 = 正文.endsWith('==') ? 2 : 正文.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((正文.length * 3) / 4) - 填充);
}

export class 拍照模式 {
  private 层: HTMLElement | null = null;
  private 状态: HTMLElement | null = null;
  private 相机: 拍照相机 | null = null;
  private 备份: { 偏航: number; 俯仰: number; 镜距: number } | null = null;
  private readonly 隐藏表: Array<{ 元素: HTMLElement; 原显示: string }> = [];
  private readonly 按键集 = new Set<string>();
  private 拖拽: { x: number; y: number } | null = null;
  private 帧 = 0;
  private 上次时刻 = 0;
  激活 = false;
  最近照片: 拍照记录 | null = null;

  启动(): void {
    if (this.层) return;
    this.建层();
    window.addEventListener('leonida:photo-mode', this.切换);
    window.addEventListener('keydown', this.按键, true);
    window.addEventListener('keyup', this.抬键, true);
    window.addEventListener('blur', this.清键);
  }

  切换 = (): void => {
    if (this.激活) this.退出();
    else this.进入();
  };

  进入(): void {
    if (this.激活) return;
    const 相机 = (window as unknown as 拍照窗口).__game?.cameraSystem;
    if (!相机) return;
    this.相机 = 相机;
    this.备份 = { 偏航: 相机.orbitYawOffset, 俯仰: 相机.orbitPitchOffset, 镜距: 相机.目标镜距倍率 };
    this.激活 = true;
    this.最近照片 = null;
    this.设状态('');
    this.隐藏界面();
    this.层?.classList.remove('hidden');
    document.body.classList.add('拍照模式');
    document.body.classList.add('game-paused');
    window.dispatchEvent(new Event('leonida:menu-open'));
    this.上次时刻 = performance.now();
    this.帧 = window.requestAnimationFrame(this.循环);
    this.层?.querySelector<HTMLButtonElement>('#photo-shutter')?.focus({ preventScroll: true });
  }

  退出(): void {
    if (!this.激活) return;
    this.激活 = false;
    window.cancelAnimationFrame(this.帧);
    this.帧 = 0;
    this.按键集.clear();
    this.拖拽 = null;
    if (this.相机 && this.备份) {
      this.相机.orbitYawOffset = this.备份.偏航;
      this.相机.orbitPitchOffset = this.备份.俯仰;
      this.相机.目标镜距倍率 = this.备份.镜距;
    }
    this.相机 = null;
    this.备份 = null;
    还原界面(this.隐藏表);
    this.层?.classList.add('hidden');
    document.body.classList.remove('拍照模式');
    document.body.classList.remove('game-paused');
    window.dispatchEvent(new Event('leonida:menu-close'));
  }

  快门(): 拍照记录 | null {
    const 画布 = document.querySelector<HTMLCanvasElement>('#canvas-container canvas');
    if (!画布) { this.设状态(取文本('拍照.失败')); return null; }
    let 数据 = '';
    try { 数据 = 画布.toDataURL('image/png'); } catch { 数据 = ''; }
    if (!数据.startsWith('data:image/')) { this.设状态(取文本('拍照.失败')); return null; }
    const 记录: 拍照记录 = { 数据, 字节数: 截图字节数(数据), 生成时刻: Date.now() };
    this.最近照片 = 记录;
    const 链接 = document.createElement('a');
    链接.href = 数据;
    链接.download = 截图文件名(记录.生成时刻);
    链接.rel = 'noopener';
    链接.click();
    this.设状态(取文本('拍照.已保存'));
    return 记录;
  }

  private readonly 循环 = (时刻: number): void => {
    if (!this.激活) return;
    const 秒 = Math.max(0, Math.min(0.1, (时刻 - this.上次时刻) / 1000));
    this.上次时刻 = 时刻;
    const 相机 = this.相机;
    if (相机) {
      const 偏航方向 = Number(this.按键集.has('ArrowLeft')) - Number(this.按键集.has('ArrowRight'));
      const 俯仰方向 = Number(this.按键集.has('ArrowUp')) - Number(this.按键集.has('ArrowDown'));
      if (偏航方向 !== 0) 相机.orbitYawOffset += 偏航方向 * 拍照参数.方向键偏航每秒 * 秒;
      if (俯仰方向 !== 0) 相机.orbitPitchOffset = 夹(相机.orbitPitchOffset + 俯仰方向 * 拍照参数.方向键俯仰每秒 * 秒, 拍照参数.俯仰下限, 拍照参数.俯仰上限);
    }
    this.帧 = window.requestAnimationFrame(this.循环);
  };

  private readonly 按键 = (事件: KeyboardEvent): void => {
    if (!this.激活) return;
    if (事件.code === 'Escape') {
      事件.preventDefault();
      事件.stopImmediatePropagation();
      this.退出();
      return;
    }
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(事件.code)) {
      事件.preventDefault();
      事件.stopImmediatePropagation();
      this.按键集.add(事件.code);
    }
  };

  private readonly 抬键 = (事件: KeyboardEvent): void => {
    this.按键集.delete(事件.code);
  };

  private readonly 清键 = (): void => {
    this.按键集.clear();
    this.拖拽 = null;
  };

  private readonly 按下 = (事件: PointerEvent): void => {
    if (!this.激活 || 事件.button !== 0) return;
    if (事件.target instanceof HTMLElement && 事件.target.closest('button')) return;
    this.拖拽 = { x: 事件.clientX, y: 事件.clientY };
  };

  private readonly 移动 = (事件: PointerEvent): void => {
    if (!this.激活 || !this.拖拽 || !this.相机) return;
    const 横 = 事件.clientX - this.拖拽.x;
    const 纵 = 事件.clientY - this.拖拽.y;
    this.拖拽 = { x: 事件.clientX, y: 事件.clientY };
    this.相机.orbitYawOffset += 横 * 拍照参数.拖拽偏航每像素;
    this.相机.orbitPitchOffset = 夹(this.相机.orbitPitchOffset + 纵 * 拍照参数.拖拽俯仰每像素, 拍照参数.俯仰下限, 拍照参数.俯仰上限);
  };

  private readonly 松开 = (): void => {
    this.拖拽 = null;
  };

  private readonly 滚轮 = (事件: WheelEvent): void => {
    if (!this.激活 || !this.相机) return;
    事件.preventDefault();
    const 方向 = 事件.deltaY < 0 ? -1 : 1;
    this.相机.目标镜距倍率 = 夹(this.相机.目标镜距倍率 + 方向 * 拍照参数.镜头每格, 拍照参数.镜头下限, 拍照参数.镜头上限);
  };

  private 建层(): void {
    const 层 = document.createElement('section');
    层.id = 'photo-layer';
    层.className = 'photo-layer hidden';
    层.setAttribute('role', 'dialog');
    层.setAttribute('aria-modal', 'true');
    层.setAttribute('aria-label', 取文本('拍照.标题'));
    const 顶 = document.createElement('div');
    顶.className = 'photo-top';
    const 标题 = document.createElement('strong');
    标题.textContent = 取文本('拍照.标题');
    顶.appendChild(标题);
    const 底 = document.createElement('div');
    底.className = 'photo-bottom';
    const 快门 = document.createElement('button');
    快门.id = 'photo-shutter';
    快门.type = 'button';
    快门.className = 'photo-shutter';
    快门.textContent = 取文本('拍照.快门');
    快门.setAttribute('aria-label', 取文本('拍照.快门'));
    快门.addEventListener('click', () => { this.快门(); });
    const 退出按钮 = document.createElement('button');
    退出按钮.id = 'photo-exit';
    退出按钮.type = 'button';
    退出按钮.className = 'photo-exit';
    退出按钮.textContent = 取文本('拍照.退出');
    退出按钮.addEventListener('click', () => this.退出());
    const 状态 = document.createElement('p');
    状态.id = 'photo-status';
    状态.className = 'photo-status';
    状态.setAttribute('role', 'status');
    this.状态 = 状态;
    底.append(快门, 退出按钮, 状态);
    层.append(顶, 底);
    层.addEventListener('pointerdown', this.按下);
    层.addEventListener('pointermove', this.移动);
    层.addEventListener('pointerup', this.松开);
    层.addEventListener('pointercancel', this.松开);
    层.addEventListener('wheel', this.滚轮, { passive: false });
    const 样式 = document.createElement('style');
    样式.id = 'photo-style';
    样式.textContent = `
      .photo-layer { position: fixed; inset: 0; z-index: 62; display: grid; align-content: space-between; padding: 22px; background: transparent; color: var(--外观-字-01); font-family: 'Barlow Condensed', Impact, sans-serif; cursor: grab; }
      .photo-layer.hidden { display: none; }
      .photo-layer:active { cursor: grabbing; }
      .photo-top { display: flex; justify-content: space-between; align-items: center; }
      .photo-top strong { font-size: 18px; letter-spacing: .18em; text-transform: uppercase; text-shadow: 0 2px 10px var(--外观-影-12); }
      .photo-bottom { display: flex; align-items: center; gap: 14px; justify-self: center; }
      .photo-shutter, .photo-exit { min-height: 46px; min-width: 132px; border-radius: 999px; border: 1px solid var(--外观-线-108); background: var(--外观-面-31); color: var(--外观-字-01); font: 700 14px/1 'Barlow Condensed', Impact, sans-serif; letter-spacing: .14em; text-transform: uppercase; cursor: pointer; }
      .photo-shutter { background: var(--外观-粉); border-color: var(--外观-面-92); color: var(--外观-字-反); }
      .photo-shutter:hover { background: var(--外观-粉-深); }
      .photo-exit:hover { background: var(--外观-面-191); }
      .photo-shutter:focus-visible, .photo-exit:focus-visible { outline: 3px solid var(--外观-焦点环); outline-offset: 2px; }
      .photo-status { min-width: 120px; margin: 0; font-size: 13px; letter-spacing: .08em; color: var(--外观-字-69); }
    `;
    document.head.appendChild(样式);
    document.body.appendChild(层);
    this.层 = 层;
  }

  private 隐藏界面(): void {
    还原界面(this.隐藏表);
    for (const 子 of Array.from(document.body.children)) {
      if (!(子 instanceof HTMLElement)) continue;
      if (子.id === 'canvas-container' || 子.id === 'photo-layer' || 子.id === 'loading-overlay') continue;
      if (子.tagName === 'SCRIPT' || 子.tagName === 'STYLE' || 子.tagName === 'LINK') continue;
      if (子.classList.contains('hidden')) continue;
      this.隐藏表.push({ 元素: 子, 原显示: 子.style.display });
      子.style.display = 'none';
    }
  }

  private 设状态(文字: string): void {
    if (this.状态) this.状态.textContent = 文字;
  }
}

function 还原界面(表: Array<{ 元素: HTMLElement; 原显示: string }>): void {
  while (表.length > 0) {
    const 项 = 表.pop();
    if (项) 项.元素.style.display = 项.原显示;
  }
}
