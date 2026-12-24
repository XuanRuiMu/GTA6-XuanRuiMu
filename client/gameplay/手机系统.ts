import { 取文本, 订阅语言变更 } from '../locales/index.js';
import { 目的地注册表 } from '../../shared/domain/罪恶都市世界.js';
import { 出行地点表, 解析出行地点 } from '../../shared/domain/场所入口.js';
import { 接口地址 } from '../network/接口地址.js';
import { 读取登录凭据 } from '../ui/账号数据.js';
import { 报告会话失效, 响应认证失效 } from '../ui/会话失效.js';
import { 买价文本 as 金额文本 } from '../ui/经济界面.js';
import { 解析资产明细, type 资产窗口 } from './资产桥.js';
import {
  手机存储, 夹, 最近地点, 相册分组, 相册按日分组,
  新闻类别列表, 生成新闻, 筛选新闻, 事件转新闻类别, type 新闻类别, type 新闻条目, type 新闻事件输入,
  估算行程, 规整行程, 行程历史上限, type 行程记录,
  铃声表, 播放合成铃声, type 铃声定义, type 音频上下文接口,
  短信线程表, 短信线程视图, 线程消息列表, 当前线程选项, 推进线程, 规范化线程存档, 取线程存档, type 短信线程存档, type 短信线程定义,
  信件表,
  流水上限, 规整流水, 追加流水, 推断流水种类, type 流水条目,
  规整自定义标记, 新增标记, 删除标记, 自定义标记上限, type 自定义标记,
  规范化好友列表, 建好友行, 默认应用顺序, 规整应用顺序, 移动应用, 移动应用到, 分页应用, 每页应用数, 搜索应用, 聚合通知, 未读通知数, type 好友来源, type 在线玩家, type 好友行, type 通知条目,
  生成短视频, type 短视频条目, 电台视图列表, 镜头滤镜表, 默认镜头设置, 规整镜头设置, 滤镜样式, 取滤镜, 滤镜像素, type 镜头设置,
  相册容量, 相册总量上限, 规整相册, 相册占用, 相册可新增, 图片数据可用, 哈希文本, type 相册条目,
  镜头变焦档位, 自拍姿势表,
  取应用品牌,
  钱包分层, 待领成就现金, 应用未读通知数, 相册容量文案键,
  解析天气快照, 天气展示, 天气文案键,
  规整社交联系人, 追加社交联系人, 社交动态列表, type 社交联系人, type 社交动态,
  公告类别表, 公告表, 筛选公告, type 公告类别,
  杂志期号表, 取杂志期号, 规整编号列表,
  扫车结果表, type 扫车候选, 海报扫描点表, 扫描海报,
  出行服务表, 取出行服务, 计算服务车费, type 出行服务, type 拉黑记录, 规整拉黑, 剩余拉黑毫秒
} from './手机数据.js';
import { 规整邮件状态, 切换集合, 未读信件数, 可见信件, 规整信件状态, type 邮件状态 } from './手机消息.js';
import { 取成就状态 } from './存档.js';
import { 成就注册表 } from '../../shared/domain/成就领域.js';
import { 格式化游戏时钟 } from '../../shared/domain/世界时钟.js';
import { 建节点, 建按钮 as 界面按钮, 建搜索框, 设置文本, 跟随主题 } from './手机前端.js';
import { 手机外壳, type 手机壳快照, type 手机壳应用, type 手机壳宿主, type 手机壳天气 } from '../phone/外壳.js';
import { 最近应用更新, 最近应用移除 } from '../phone/壳逻辑.js';
import { 建应用图标, 建图元 } from '../phone/图标.js';
import * as 意图 from '../input/意图.js';
import { 插值占位符 } from '../input/按键文案.js';
import { 当前按键占位符 } from '../input/绑定.js';
import { 镜头预设 } from '../world/js/摄像机.js';
import { 电台表 } from '../audio/合成参数.js';
import { 任务定义表 } from '../../shared/domain/任务领域.js';
import { 存取参数, 口袋取款上限, 口袋现金上限 } from '../../shared/domain/经济领域.js';
import { 转账参数 } from '../../shared/domain/转账领域.js';
import { 资源地址 } from '../../shared/domain/资源地址.js';
import { 可见兴趣点列表 } from '../world/js/地图兴趣点.js';
import { 地图类别定义, 类别定义, 当前筛选, 应用筛选, 订阅筛选, 切换筛选, 启用类别数量 } from '../world/js/地图筛选.js';
import { 手机应用注册表, 手机页面栈, 手机焦点, 手机手柄, 铃声设置, 银行资产状态, 资讯条目, 计算任务进度, 任务类型键, 银行金额档位, 计算银行档位金额, 银行档位可用, 取款机点位, 最近取款机, 取款校验, 短视频播放器, 判定数据状态, 状态文案键, 状态可重试, type 手机应用编号, type 手机页面, type 手机数据状态, type 取款问题 } from './手机应用.js';
import { 归一化短信, 归并短信, 未读总数, 标记联系人已读, 应当推送, 初始短信, 时间日期, type 短信条目 } from './手机消息.js';
import { 绘制手机地图, 拖动视图, 缩放视图, 钳制视图, 命中标记, 屏幕外标记数量, 世界距离, type 地图视图, type 地图标记, type 地图数据, type 底图绘制器 } from './手机地图.js';
import { 选最近登车候选, type 登车候选 } from '../../shared/domain/登车载具.js';
import { 世界交互按键 } from '../world/js/按键配置.js';
import type { 任务快照项, 完成度明细 } from './世界客户端.js';
import { 写本地, 读本地, 记录静默异常 } from '../../shared/domain/静默异常.js';

function 取状态栏通缉(): HTMLElement | null {
  const 已有 = document.getElementById('phone-wanted');
  if (已有) return 已有;
  const 条 = document.querySelector('.phone-status');
  if (!条) return null;
  const 节点 = document.createElement('span');
  节点.id = 'phone-wanted';
  节点.className = 'phone-wanted';
  节点.setAttribute('aria-live', 'polite');
  条.appendChild(节点);
  return 节点;
}

const 拖动长按毫秒 = 350;
const 取款机提示来源 = '取款机';
const 取款机提示优先级 = 34;

type 相册记录 = 相册条目;
type 铃声存储适配 = { 读取(键: string): string | null; 保存(键: string, 值: string): void };
type 取款机项 = (typeof 取款机点位)[number];
type 取款机状态 = '就绪' | '提交中' | '成功' | '失败' | 取款问题 | '口袋已满' | '口袋不足' | '服务端拒绝' | '离开' | '离线';
type 队伍成员显示 = { id: string; 队长: boolean };
type 队伍显示 = { 队伍id: string; 队长id: string; 成员: 队伍成员显示[]; 成员数: number; 上限: number };
type 队伍邀请显示 = { 编号: string; 队伍id: string; 邀请人id: string; 剩余毫秒: number };
function 解析队伍(value: unknown): 队伍显示 | null {
  if (!value || typeof value !== 'object') return null;
  const 记录 = value as Record<string, unknown>;
  if (typeof 记录.队伍id !== 'string' || typeof 记录.队长id !== 'string' || !Array.isArray(记录.成员)) return null;
  const 成员 = 记录.成员.flatMap(项 => {
    if (!项 || typeof 项 !== 'object') return [];
    const 成员项 = 项 as Record<string, unknown>;
    return typeof 成员项.id === 'string' && 成员项.id.length > 0 ? [{ id: 成员项.id, 队长: 成员项.队长 === true }] : [];
  });
  return { 队伍id: 记录.队伍id, 队长id: 记录.队长id, 成员, 成员数: Number.isSafeInteger(记录.成员数) ? Number(记录.成员数) : 成员.length, 上限: Number.isSafeInteger(记录.上限) ? Number(记录.上限) : 成员.length };
}
function 解析队伍邀请(value: unknown): 队伍邀请显示[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap(项 => {
    if (!项 || typeof 项 !== 'object') return [];
    const 记录 = 项 as Record<string, unknown>;
    if (typeof 记录.编号 !== 'string' || typeof 记录.队伍id !== 'string' || typeof 记录.邀请人id !== 'string') return [];
    return [{ 编号: 记录.编号, 队伍id: 记录.队伍id, 邀请人id: 记录.邀请人id, 剩余毫秒: Number.isFinite(记录.剩余毫秒) ? Number(记录.剩余毫秒) : 0 }];
  });
}
let 转账请求序号 = 0;
function 生成转账请求编号(): string {
  const 随机 = globalThis.crypto?.randomUUID?.();
  if (随机) return 随机.replaceAll('-', '').slice(0, 32);
  转账请求序号 += 1;
  return `${Date.now()}-${转账请求序号}`;
}
type 世界接口 = {
  任务列表?: () => unknown;
  发送动作?: (动作: string, 参数?: Record<string, unknown>) => void;
  银行存款?: (金额: number) => boolean;
  银行取款?: (金额: number) => boolean;
  完成度?: () => 完成度明细 | null;
};
const 短信存储键 = 'leonida.phone.sms';
const 好友刷新间隔毫秒默认 = 10_000;
const 好友空列表重试毫秒默认 = 3_000;
function 取文本或(键: string, 备用 = ''): string {
  const 值 = 取文本(键);
  return 值 === 键 ? 备用 : 值;
}
function 有效任务项(item: unknown): item is 任务快照项 {
  if (!item || typeof item !== 'object') return false;
  const 项 = item as Record<string, unknown>;
  return typeof 项.id === 'string' && 项.id.length > 0
    && typeof 项.titleKey === 'string'
    && typeof 项.descriptionKey === 'string'
    && typeof 项.reward === 'number'
    && typeof 项.status === 'string'
    && Array.isArray(项.steps) && 项.steps.every(步骤 => typeof 步骤 === 'string')
    && typeof 项.step === 'number'
    && (项.类型 === '主线' || 项.类型 === '陌生人' || 项.类型 === '抢劫')
    && typeof 项.章节 === 'number'
    && Array.isArray(项.前置) && 项.前置.every(编号 => typeof 编号 === 'string')
    && typeof 项.前置满足 === 'boolean';
}

let 手机界面样式已加载 = false;
function 确保手机界面样式(): void {
  if (手机界面样式已加载 || typeof document === 'undefined') return;
  手机界面样式已加载 = true;
  void import('../ui/手机界面.css').catch((错误) => {
    手机界面样式已加载 = false;
    记录静默异常('手机', '界面样式加载失败', 错误);
  });
}

function 建照片占位(照片: 相册记录): HTMLElement {
  const 占位 = 建节点('div', 'phone-photo-placeholder');
  占位.dataset.photoPlaceholder = 照片.id;
  占位.style.setProperty('--phone-photo-hue', String(Math.floor(哈希文本(照片.id) / 65536) % 360));
  占位.setAttribute('aria-label', 取文本('手机.相册.占位'));
  const 品牌 = 取应用品牌('photos');
  if (品牌) 占位.appendChild(建应用图标(品牌));
  return 占位;
}

function 建相册图像(照片: 相册记录, 类名: string): HTMLElement {
  const 框 = 建节点('div', `phone-photo-media${类名 ? ` ${类名}` : ''}`);
  框.dataset.photoMedia = 照片.id;
  框.appendChild(建照片占位(照片));
  if (!图片数据可用(照片.image)) return 框;
  const 图 = document.createElement('img');
  图.src = 照片.image;
  图.alt = '';
  图.loading = 'lazy';
  图.decoding = 'async';
  图.addEventListener('load', () => { 框.classList.add('phone-photo-loaded'); });
  图.addEventListener('error', () => { 图.remove(); });
  框.appendChild(图);
  return 框;
}

function 建铃铛图标(): HTMLElement {
  const 图标 = 建图元('svg');
  图标.setAttribute('viewBox', '0 0 24 24');
  图标.setAttribute('class', 'phone-bell-icon');
  图标.setAttribute('aria-hidden', 'true');
  const 路径 = 建图元('path');
  路径.setAttribute('d', 'M12 3a5 5 0 0 0-5 5v3l-2 3h14l-2-3V8a5 5 0 0 0-5-5z');
  路径.setAttribute('fill', 'currentColor');
  图标.appendChild(路径);
  return 图标;
}

function 取状态栏通知(): HTMLElement | null {
  const 已有 = document.getElementById('phone-bell');
  if (已有) return 已有;
  const 条 = document.querySelector('.phone-status');
  if (!条) return null;
  const 节点 = document.createElement('span');
  节点.id = 'phone-bell';
  节点.className = 'phone-bell';
  节点.setAttribute('aria-live', 'polite');
  节点.appendChild(建铃铛图标());
  const 角标 = document.createElement('span');
  角标.className = 'phone-bell-badge';
  角标.hidden = true;
  节点.appendChild(角标);
  条.appendChild(节点);
  return 节点;
}

export class 手机系统 {
  private readonly 外壳: 手机外壳;
  private 最近应用: string[] = [];
  private 截图: 相册记录[] = [];
  private 相册提示 = '';
  private 相册错误 = false;
  private 已结算成就: string[] = [];
  private 钱包结算提示 = '';
  private 待领取现金 = 0;
  private 待领取编号: string[] = [];
  private readonly 注册表 = new 手机应用注册表();
  private readonly 页面栈 = new 手机页面栈();
  private readonly 铃声: 铃声设置;
  private readonly 银行 = new 银行资产状态();
  private 银行在线 = false;
  private 银行操作结果: '' | '成功' | '失败' = '';
  private 焦点 = new 手机焦点(0, () => {});
  private 已暂停 = false;
  private readonly 页面滚动 = new Map<string, number>();
  private readonly 手柄 = new 手机手柄();
  private 手柄帧 = 0;
  private 铃声上下文: AudioContext | null = null;
  private 状态定时器 = 0;
  private 分享状态 = '';
  private readonly 取消语言订阅: () => void;
  private 取消筛选订阅: () => void = () => {};
  private 位置 = { x: 0, z: 0 };
  private 载具候选: 登车候选[] = [];
  private 载具签名 = '';
  private 最近取款机项: { 点位: 取款机项; 距离: number } | null = null;
  private 取款机打开 = false;
  private 取款机状态: 取款机状态 = '就绪';
  private 取款机结果 = '';
  private 取款金额 = '';
  private 短信: 短信条目[] = [];
  private readonly 推送时间: Record<string, number> = {};
  private readonly 任务状态表 = new Map<string, string>();
  private 上次通缉 = 0;
  private 上次现金 = -1;
  private 上次存款 = -1;
  private 地图视图: 地图视图 = { 中心X: 0, 中心Z: 0, 缩放: 0.32 };
  private 地图选中 = '';
  private 地图显示标记 = true;
  private 地图显示自定义 = true;
  private 地图显示好友 = true;
  private 地图筛选: Record<string, boolean> = 当前筛选();
  private 地图底图缓存: { canvas?: HTMLCanvasElement; 键?: string } = {};
  private 地图像素比 = 1;
  private 最近地图标记数 = 0;
  private 地图画布: HTMLCanvasElement | null = null;
  private 地图拖动: { 编号: number; x: number; y: number; 位移: number } | null = null;
  private 待确认取款: { 金额: number; 存款: number; 现金: number; 提交毫秒: number } | null = null;
  private readonly 取款记录: Array<{ 时间: number; 金额: number }> = [];
  private 取款机提示定时 = 0;
  private 短视频: 短视频播放器 | null = null;
  private 短视频定时器 = 0;
  private 短视频上次毫秒 = 0;
  private readonly 短视频互动 = new Map<number, { 点赞: boolean; 评论: string[] }>();
  private readonly 打开 = () => this.切换();
  private readonly 关闭按钮 = () => this.隐藏();
  private readonly 取款机按钮打开 = () => { if (!this.取款机打开 && this.取款机可用()) this.打开取款机(); };
  private readonly 按键 = (event: KeyboardEvent) => {
    if (!this.可见()) return;
    if (this.外壳.处理按键(event)) return;
    const 按键 = event.code;
    if (按键 === 'Escape') {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (this.页面栈.返回()) this.渲染();
      else this.隐藏();
      return;
    }
    if (意图.是(event, '返回')) {
      event.preventDefault();
      event.stopImmediatePropagation();
      this.页面栈.返回();
      this.渲染();
      return;
    }
    if (按键 === 'Tab') {
      const 面板 = document.getElementById('phone-system');
      const 可聚焦 = [...(面板?.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])') || [])]
        .filter(节点 => !节点.hasAttribute('disabled') && 节点.getClientRects().length > 0);
      if (可聚焦.length === 0) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const 当前 = 可聚焦.indexOf(document.activeElement as HTMLElement);
      const 下个 = event.shiftKey
        ? (当前 <= 0 ? 可聚焦.length - 1 : 当前 - 1)
        : (当前 === -1 || 当前 === 可聚焦.length - 1 ? 0 : 当前 + 1);
      可聚焦[下个].focus();
      return;
    }
    const 目标 = event.target as HTMLElement | null;
    if (目标 && (目标.tagName === 'INPUT' || 目标.tagName === 'TEXTAREA' || 目标.tagName === 'SELECT')) return;
    if (['ArrowDown', 'ArrowRight'].includes(按键)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      this.焦点.下();
      this.应用焦点();
      return;
    }
    if (['ArrowUp', 'ArrowLeft'].includes(按键)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      this.焦点.上();
      this.应用焦点();
      return;
    }
    if (意图.是(event, '确认')) {
      event.preventDefault();
      event.stopImmediatePropagation();
      this.焦点.确认();
    }
  };
  private readonly 资产更新 = (event: Event) => {
    this.银行在线 = true;
    const 资产 = (event as CustomEvent<unknown>).detail;
    this.银行.更新(资产);
    const 资产记录 = 解析资产明细(资产);
    const 现金值 = Number(资产记录?.cash);
    const 存款值 = Number(资产记录?.bank);
    if (Number.isSafeInteger(现金值) && Number.isSafeInteger(存款值) && 现金值 >= 0 && 存款值 >= 0) this.记录流水(现金值, 存款值);
    this.结算取款(资产);
    this.推送资产变动(资产);
    if (this.可见()) this.更新银行页面();
    if (this.取款机打开) this.更新取款机面板();
    this.刷新取款机提示();
    this.更新状态栏();
  };
  private readonly 资产离线 = () => {
    this.银行在线 = false;
    this.银行.离线();
    this.待确认取款 = null;
    if (this.可见()) this.渲染();
    if (this.取款机打开) this.关闭取款机('离线');
    else this.刷新取款机提示();
  };
  private readonly 动作被拒 = (event: Event) => {
    const 详情 = (event as CustomEvent<Record<string, unknown>>).detail || {};
    if (详情.action === 'bank:transfer') {
      const 键 = typeof 详情.messageKey === 'string' ? 详情.messageKey : '';
      this.转账提示 = 取文本或(键, 取文本('手机.银行.转账失败'));
      if (this.可见() && this.页面栈.当前().应用 === 'bank') this.渲染();
      return;
    }
    if (详情.action === 'mission:restart') {
      this.好友提示 = 取文本或(typeof 详情.messageKey === 'string' ? 详情.messageKey : '', 取文本('任务.重开.不支持'));
      if (this.可见() && this.页面栈.当前().应用 === 'missions') this.渲染();
      return;
    }
    if (详情.action === 'ride:pay') {
      const 会话 = this.叫车会话;
      if (详情.code === 'RIDE_UNDERPAID' && 会话?.状态 === '到达' && 会话.付费尝试 < 3) {
        会话.付费尝试 += 1;
        this.结算行程(false);
        return;
      }
      this.出行状态 = 取文本或(typeof 详情.messageKey === 'string' ? 详情.messageKey : '', 取文本('手机.出行.支付失败'));
      this.叫车会话 = null;
      this.停止叫车定时();
      if (this.可见() && this.页面栈.当前().应用 === 'travel') this.渲染();
      return;
    }
    if (详情.action !== 'bank:deposit' && 详情.action !== 'bank:withdraw') return;
    this.银行操作结果 = '失败';
    if (详情.action === 'bank:withdraw' && this.待确认取款) {
      this.待确认取款 = null;
      if (this.取款机打开) {
        this.取款机状态 = '服务端拒绝';
        this.取款机结果 = 取文本('取款机.服务端拒绝');
        this.更新取款机面板();
      }
    }
    if (this.可见() && this.页面栈.当前().应用 === 'bank') this.更新银行页面();
  };
  private readonly 位置更新 = (event: Event) => {
    const 详情 = (event as CustomEvent<Record<string, unknown>>).detail || {};
    const x = Number(详情.x);
    const z = Number(详情.z);
    if (!Number.isFinite(x) || !Number.isFinite(z)) return;
    this.位置 = { x, z };
    this.刷新取款机提示();
    if (!this.取款机打开) return;
    if (!this.最近取款机项) this.关闭取款机('离开');
    else this.更新取款机面板();
  };
  private readonly 取款机按键 = (event: KeyboardEvent) => {
    if (event.code !== 'Escape' || !this.取款机打开) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    this.关闭取款机();
  };
  private readonly 取款机动作 = (event: Event) => {
    if ((event as CustomEvent<{ 来源?: unknown }>).detail?.来源 !== 取款机提示来源) return;
    this.取款机按钮打开();
  };
  private readonly 短视频循环 = () => {
    const 播放器 = this.短视频;
    if (!播放器) return;
    const 现在 = performance.now();
    const 增量 = this.短视频上次毫秒 ? Math.max(0, Math.min(1000, 现在 - this.短视频上次毫秒)) : 0;
    this.短视频上次毫秒 = 现在;
    if (播放器.推进(增量)) this.更新短视频舞台();
    else this.更新短视频进度();
  };
  private readonly 任务更新 = (event: Event) => {
    this.推送任务变动(event);
    if (this.可见() && this.页面栈.当前().应用 === 'missions') this.渲染();
  };
  private readonly 世界更新 = (event: Event) => {
    const 详情 = (event as CustomEvent<{ self?: Record<string, unknown>; entities?: Array<Record<string, unknown>>; players?: Array<Record<string, unknown>>; room?: Record<string, unknown> }>).detail;
    const 实体列表 = Array.isArray(详情?.entities) ? 详情.entities : [];
    const 候选 = 实体列表.flatMap(实体 => {
      if (实体?.kind !== 'vehicle' || typeof 实体.id !== 'string') return [];
      const 位置 = 实体.position as { x?: unknown; z?: unknown } | undefined;
      const x = Number(位置?.x);
      const z = Number(位置?.z);
      return Number.isFinite(x) && Number.isFinite(z) ? [{ id: 实体.id, x, z }] : [];
    });
    const 载具签名 = 候选.map(项 => `${项.id}:${项.x.toFixed(1)},${项.z.toFixed(1)}`).join('|');
    const 载具变化 = 载具签名 !== this.载具签名;
    this.载具候选 = 候选;
    this.载具签名 = 载具签名;
    if (载具变化) this.刷新取款机提示();
    const 自我 = 详情?.self;
    const 服务端位置 = 自我?.position as { x?: unknown; z?: unknown } | undefined;
    const x = Number(服务端位置?.x);
    const z = Number(服务端位置?.z);
    if (Number.isFinite(x) && Number.isFinite(z) && (x !== this.位置.x || z !== this.位置.z)) {
      this.位置 = { x, z };
      this.刷新取款机提示();
      if (this.取款机打开) {
        if (!this.最近取款机项) this.关闭取款机('离开');
        else this.更新取款机面板();
      }
    }
    this.队伍 = 解析队伍(详情?.room?.队伍);
    this.队伍邀请 = 解析队伍邀请(详情?.room?.队伍邀请);
    this.在线玩家 = (Array.isArray(详情?.players) ? 详情.players : []).flatMap(玩家 => {
      const id = typeof 玩家?.id === 'string' ? 玩家.id : '';
      const 位置 = 玩家?.position as { x?: unknown; z?: unknown } | undefined;
      const px = Number(位置?.x);
      const pz = Number(位置?.z);
      return id && Number.isFinite(px) && Number.isFinite(pz) ? [{ id, x: px, z: pz }] : [];
    });
    const 现在 = Date.now();
    for (const 玩家 of this.在线玩家) this.同玩[玩家.id] = 现在;
    this.推送通缉(自我);
    if (!this.可见()) return;
    const 当前 = this.页面栈.当前().应用;
    if (当前 === 'map') this.刷新地图画面();
  };
  private 取世界客户端(): 世界接口 | undefined {
    return (window as unknown as { __leonidaWorld?: 世界接口 }).__leonidaWorld;
  }
  private 任务列表(): 任务快照项[] {
    const 列表 = this.取世界客户端()?.任务列表?.();
    return Array.isArray(列表) ? 列表.filter(有效任务项) : [];
  }
  切换标签(方向: number): void {
    const 应用: 手机应用编号[] = [...默认应用顺序] as 手机应用编号[];
    if (!应用.length) return;
    const 当前 = this.页面栈.当前().应用;
    const 位置 = 应用.indexOf(当前);
    const 下一个 = 位置 === -1 ? 0 : (位置 + 方向 + 应用.length) % 应用.length;
    const 编号 = 应用[下一个];
    if (编号 === 'home') return;
    this.页面栈.重置();
    this.页面栈.打开(编号);
    this.渲染();
  }

  private readonly 手柄循环 = () => {
    if (!this.可见()) { this.手柄.重置(); return; }
    const 按键 = navigator.getGamepads?.()[0]?.buttons.map(按钮 => 按钮.pressed) || [];
    const 动作 = this.手柄.更新(按键);
    if (动作 && !this.外壳.处理手柄(动作)) {
      if (动作 === 'up') this.焦点.上();
      if (动作 === 'down') this.焦点.下();
      if (动作 === 'confirm') this.焦点.确认();
      if (动作 === 'back') this.返回();
      if (动作 === '标签左') this.切换标签(-1);
      if (动作 === '标签右') this.切换标签(1);
      if (动作 !== 'back' && 动作 !== '标签左' && 动作 !== '标签右') this.应用焦点();
    }
    this.手柄帧 = requestAnimationFrame(this.手柄循环);
  };

  constructor(选项: { 好友刷新间隔毫秒?: number; 好友空列表重试毫秒?: number } = {}) {
    if (选项.好友刷新间隔毫秒 !== undefined && 选项.好友刷新间隔毫秒 > 0) this.好友刷新间隔毫秒 = 选项.好友刷新间隔毫秒;
    if (选项.好友空列表重试毫秒 !== undefined && 选项.好友空列表重试毫秒 > 0) this.好友空列表重试毫秒 = 选项.好友空列表重试毫秒;
    const 存储: 铃声存储适配 = {
      读取: 键 => 读本地(键),
      保存: (键, 值) => { 写本地(键, 值); },
    };
    this.铃声 = new 铃声设置(存储);
    this.短信铃声 = new 铃声设置(存储, 手机存储.短信铃声);
    try {
      this.截图 = 规整相册(JSON.parse(localStorage.getItem(手机存储.相册) || '[]'));
    } catch { this.截图 = []; }
    this.读取偏好();
    this.读取成就结算();
    this.读取银行资产();
    this.刷新新闻();
    this.取消语言订阅 = 订阅语言变更(() => {
      this.外壳.刷新文案();
      if (this.可见()) this.渲染();
      if (this.取款机打开) this.构建取款机面板();
      else this.刷新取款机提示();
    });
    this.取消筛选订阅 = 订阅筛选((状态: Record<string, boolean>) => {
      this.地图筛选 = 状态;
      if (this.可见() && this.页面栈.当前().应用 === 'map') this.渲染();
    });
    window.addEventListener('leonida:phone', this.打开);
    window.addEventListener('leonida:phone-open', this.手机打开监听);
    window.addEventListener('keydown', this.按键, true);
    window.addEventListener('keydown', this.取款机按键, true);
    window.addEventListener('leonida:world-action', this.取款机动作);
    window.addEventListener('leonida:assets', this.资产更新);
    window.addEventListener('leonida:assets-offline', this.资产离线);
    window.addEventListener('leonida:offline', this.资产离线);
    window.addEventListener('leonida:offline', this.更新状态栏处理);
    window.addEventListener('offline', this.资产离线);
    window.addEventListener('online', this.更新状态栏处理);
    window.addEventListener('leonida:action-rejected', this.动作被拒);
    window.addEventListener('leonida:location', this.位置更新);
    window.addEventListener('leonida:missions', this.任务更新);
    window.addEventListener('leonida:world-snapshot', this.世界更新);
    window.addEventListener('leonida:world-event', this.世界事件);
    this.初始化通讯();
    document.getElementById('phone-close')?.addEventListener('click', this.关闭按钮);
    document.getElementById('atm-hint')?.addEventListener('click', this.取款机按钮打开);
    this.外壳 = new 手机外壳(this.创建壳宿主());
    this.外壳.挂载();
  }

  销毁(): void {
    this.外壳.销毁();
    this.清除拖动定时();
    this.取消筛选订阅();
    cancelAnimationFrame(this.手柄帧);
    clearInterval(this.短视频定时器);
    clearInterval(this.电台定时器);
    clearTimeout(this.取款机提示定时);
    this.停止到达监护();
    window.removeEventListener('leonida:phone', this.打开);
    window.removeEventListener('leonida:phone-open', this.手机打开监听);
    window.removeEventListener('keydown', this.按键, true);
    window.removeEventListener('keydown', this.取款机按键, true);
    window.removeEventListener('leonida:world-action', this.取款机动作);
    window.removeEventListener('leonida:assets', this.资产更新);
    window.removeEventListener('leonida:assets-offline', this.资产离线);
    window.removeEventListener('leonida:offline', this.资产离线);
    window.removeEventListener('leonida:offline', this.更新状态栏处理);
    window.removeEventListener('offline', this.资产离线);
    window.removeEventListener('online', this.更新状态栏处理);
    window.removeEventListener('leonida:action-rejected', this.动作被拒);
    window.removeEventListener('leonida:location', this.位置更新);
    window.removeEventListener('leonida:missions', this.任务更新);
    window.removeEventListener('leonida:world-snapshot', this.世界更新);
    window.removeEventListener('leonida:world-event', this.世界事件);
    this.停止铃声();
    this.取消语言订阅();
    this.保存偏好();
  }

  设置暂停(paused: boolean): void {
    this.已暂停 = paused;
    if (paused) this.隐藏();
  }

  private 可交互(): boolean {
    return !!document.getElementById('auth-screen')?.classList.contains('hidden') && !!document.getElementById('entry-screen')?.classList.contains('hidden');
  }

  private 可见(): boolean { return !document.getElementById('phone-system')?.classList.contains('hidden'); }

  private 切换(): void { if (this.可见()) this.隐藏(); else this.显示(); }

  private 显示(): void {
    if (!this.可交互() || this.已暂停) return;
    const 面板 = document.getElementById('phone-system');
    this.页面栈.重置();
    this.银行操作结果 = '';
    this.读取银行资产();
    this.应用页 = 0;
    this.应用关键词 = '';
    this.通知打开 = false;
    确保手机界面样式();
    this.更新状态栏();
    clearInterval(this.状态定时器);
    this.状态定时器 = window.setInterval(() => this.更新状态栏(), 1000);
    this.渲染();
    跟随主题(document.getElementById('phone-system') ?? document.body);
    面板?.classList.remove('hidden');
    this.外壳.显示();
    面板?.focus({ preventScroll: true });
    this.更新通知角标();
    this.手柄.重置();
    cancelAnimationFrame(this.手柄帧);
    this.手柄帧 = requestAnimationFrame(this.手柄循环);
    this.刷新取款机提示();
    window.dispatchEvent(new Event('leonida:menu-open'));
  }

  private 隐藏(): void {
    cancelAnimationFrame(this.手柄帧);
    clearInterval(this.状态定时器);
    this.状态定时器 = 0;
    this.清除拖动定时();
    this.拖动编号 = '';
    this.拖动已移动 = false;
    this.拖动长按 = false;
    this.手柄.重置();
    document.getElementById('phone-system')?.classList.add('hidden');
    this.外壳.隐藏();
    this.已暂停 = false;
    this.停止铃声();
    this.停止短视频();
    this.保存偏好();
    this.刷新取款机提示();
    window.dispatchEvent(new Event('leonida:menu-close'));
  }

  private 保存滚动(键: string = this.页面键()): void {
    const body = document.getElementById('phone-content');
    if (body) this.页面滚动.set(键, body.scrollTop);
  }

  private 页面键(): string {
    const 页面 = this.页面栈.当前();
    return `${页面.应用}:${页面.参数 || ''}`;
  }

  打开到(应用: 手机应用编号, 参数?: string): void {
    if (!this.可见()) this.显示();
    if (!this.可见()) return;
    this.打开应用(应用, 参数);
  }

  private 打开应用(应用: 手机应用编号, 参数?: string): void {
    this.保存滚动();
    if (应用 === 'bank') this.银行操作结果 = '';
    this.最近应用 = 最近应用更新(this.最近应用, 应用);
    this.页面栈.打开(应用, 参数);
    this.渲染();
  }

  private 返回(): void {
    this.保存滚动();
    this.页面栈.返回();
    this.渲染();
  }

  private 渲染(): void {
    const title = document.getElementById('phone-title');
    const body = document.getElementById('phone-content');
    if (!title || !body) return;
    const 页面键 = this.页面键();
    const 同页 = this.已渲染页面 === 页面键;
    if (this.已渲染页面 && !同页) this.保存滚动(this.已渲染页面);
    this.已渲染页面 = 页面键;
    const 页面 = this.页面栈.当前();
    const 元数据 = 页面.应用 === 'home' ? undefined : this.注册表.获取(页面.应用);
    const 标题键 = 元数据?.标题键 || '手机.手机品牌';
    title.textContent = 页面.应用 === 'home' ? 取文本('手机.手机品牌') : 取文本(标题键);
    if (页面.应用 !== 'shorts') this.停止短视频();
    if (页面.应用 !== 'music' && this.电台定时器) { clearInterval(this.电台定时器); this.电台定时器 = 0; }
    const 原焦点 = 同页 ? this.焦点.当前() : 0;
    this.清除拖动定时();
    body.replaceChildren();
    if (页面.应用 !== 'ringtones') delete body.dataset.callState;
    this.焦点 = new 手机焦点(0, () => {});
    const 可选按钮: HTMLButtonElement[] = [];
    const 创建按钮 = (文本: string, 动作: () => void, 类名 = ''): HTMLButtonElement => {
      const 按钮 = document.createElement('button');
      按钮.type = 'button';
      按钮.textContent = 文本;
      按钮.className = 类名;
      按钮.tabIndex = -1;
      按钮.addEventListener('click', 动作);
      body.appendChild(按钮);
      if (!按钮.disabled) 可选按钮.push(按钮);
      return 按钮;
    };
    const 启用按钮 = (按钮: HTMLButtonElement): void => {
      if (!按钮.disabled && !可选按钮.includes(按钮)) 可选按钮.push(按钮);
    };
    const 页面创建按钮: typeof 创建按钮 = (文本, 动作, 类名) => {
      const 按钮 = 创建按钮(文本, 动作, 类名);
      启用按钮(按钮);
      return 按钮;
    };
    if (页面.应用 === 'home') this.渲染首页(页面创建按钮, body);
    else {
      if (页面.应用 === 'photos') this.渲染相册(页面创建按钮, body);
      if (页面.应用 === 'friends') this.渲染好友(页面创建按钮, body);
      if (页面.应用 === 'missions') this.渲染任务(页面创建按钮, body);
      if (页面.应用 === 'travel') this.渲染出行(页面创建按钮, body);
      if (页面.应用 === 'camera') this.渲染镜头(页面创建按钮, body);
      if (页面.应用 === 'news') this.渲染新闻(页面, 页面创建按钮, body);
      if (页面.应用 === 'ringtones') this.渲染铃声(页面创建按钮, body);
      if (页面.应用 === 'bank') this.渲染银行(页面创建按钮, body);
      if (页面.应用 === 'shorts') this.渲染社交(页面创建按钮, body);
      if (页面.应用 === 'music') this.渲染音乐(body);
      if (页面.应用 === 'map') this.渲染地图(页面创建按钮, body);
      if (页面.应用 === 'messages') this.渲染短信(页面, 页面创建按钮, body);
      if (页面.应用 === 'mail') this.渲染邮件(页面, 页面创建按钮, body);
      if (页面.应用 === 'weather') this.渲染天气(body);
      if (页面.应用 === 'bulletin') this.渲染公告(页面, 页面创建按钮, body);
      if (页面.应用 === 'magazine') this.渲染杂志(页面, 页面创建按钮, body);
      if (页面.应用 === 'waink') this.渲染WAiNK(页面创建按钮, body);
      const 返回按钮 = 页面创建按钮(取文本('返回'), () => this.返回(), 'phone-back');
      返回按钮.dataset.phoneAction = 'back';
      启用按钮(返回按钮);
    }
    for (const 按钮 of body.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')) if (按钮.dataset.phoneAux !== '1') 启用按钮(按钮);
    this.焦点 = new 手机焦点(可选按钮.length, 序号 => 可选按钮[序号]?.click());
    if (原焦点 > 0) this.焦点.设置(原焦点);
    for (const [序号, 按钮] of 可选按钮.entries()) {
      按钮.addEventListener('pointerenter', () => { this.焦点.设置(序号); this.应用焦点(); });
    }
    body.scrollTop = this.页面滚动.get(页面键) || 0;
    this.应用焦点();
    this.外壳.同步页面({ 应用: 页面.应用, 标题: title.textContent || '' });
  }

  private 初始化通讯(): void {
    const 已存 = 归一化短信(this.读取本地(手机存储.短信));
    this.短信 = 已存.length ? 已存 : 初始短信(Date.now());
    if (!已存.length) this.保存短信();
    this.线程存档 = 规范化线程存档(this.读取本地(手机存储.短信线程));
    this.邮件状态 = 规整邮件状态(this.读取本地(手机存储.邮件状态存储));
    if (!this.邮件状态.已读.length) {
      const 旧已读 = this.读取本地(手机存储.邮件);
      this.邮件状态.已读 = Array.isArray(旧已读) ? 旧已读.filter(项 => typeof 项 === 'string') as string[] : [];
    }
  }

  private 读取本地(键: string): unknown {
    try { return JSON.parse(localStorage.getItem(键) || 'null'); } catch { return null; }
  }

  private 写入本地(键: string, 值: unknown): void {
    写本地(键, JSON.stringify(值));
  }

  private 保存短信(): void {
    this.写入本地(短信存储键, this.短信);
  }


  private 推送短信(种类: string, 联系人键: string, 正文键: string, 参数: Record<string, string>, 现在 = Date.now()): void {
    if (!应当推送(this.推送时间[种类], 现在)) return;
    this.推送时间[种类] = 现在;
    const 编号 = `sms-${种类}-${现在}`;
    this.短信.push({ 编号, 联系人键, 正文键, 参数, 时间: 现在, 已读: false });
    if (this.短信.length > 80) this.短信.splice(0, this.短信.length - 80);
    this.保存短信();
    this.播放短信提示();
    window.dispatchEvent(new CustomEvent('leonida:phone-notification', {
      detail: { 编号, 联系人键, 正文键, 参数, 应用: 'messages', 应用参数: 联系人键 }
    }));
    if (this.可见()) {
      const 当前 = this.页面栈.当前().应用;
      if (当前 === 'messages' || 当前 === 'home') this.渲染();
    }
  }

  private 推送任务变动(event: Event): void {
    const 列表 = (event as CustomEvent<unknown>).detail;
    if (!Array.isArray(列表)) return;
    const 现在 = Date.now();
    for (const 项 of 列表) {
      if (!项 || typeof 项 !== 'object') continue;
      const 记录 = 项 as { id?: unknown; status?: unknown; titleKey?: unknown };
      if (typeof 记录.id !== 'string' || typeof 记录.status !== 'string') continue;
      const 上次 = this.任务状态表.get(记录.id);
      this.任务状态表.set(记录.id, 记录.status);
      if (上次 === undefined) continue;
      const 名称 = 取文本或(typeof 记录.titleKey === 'string' ? 记录.titleKey : '', 记录.id);
      if (上次 !== 'active' && 记录.status === 'active') this.推送短信('任务开始', '手机.短信.联系人.布莱恩', '手机.短信.任务开始', { 任务: 名称, 预览: 名称 }, 现在);
      if (上次 !== 'completed' && 记录.status === 'completed') this.推送短信('任务完成', '手机.短信.联系人.卡尔', '手机.短信.任务完成', { 任务: 名称, 预览: 名称 }, 现在);
    }
  }

  private 推送通缉(自我: unknown): void {
    if (!自我 || typeof 自我 !== 'object') return;
    const 等级 = Math.max(0, Math.min(6, Math.floor(Number((自我 as { wantedLevel?: unknown }).wantedLevel) || 0)));
    const 上次 = this.上次通缉;
    this.上次通缉 = 等级;
    if (等级 > 0 && 等级 !== 上次) {
      const 星级 = String(等级);
      this.推送短信(`通缉:${星级}`, '手机.短信.联系人.系统', '手机.短信.通缉', { 等级: 星级, 预览: 星级 });
    }
  }

  private 推送资产变动(资产: unknown): void {
    const 记录 = 解析资产明细(资产);
    const 现金 = Number(记录?.cash);
    const 存款 = Number(记录?.bank);
    if (!Number.isSafeInteger(现金) || !Number.isSafeInteger(存款) || 现金 < 0 || 存款 < 0) return;
    const 首次 = this.上次现金 < 0 && this.上次存款 < 0;
    const 变化 = 首次 ? 0 : (现金 - this.上次现金) + (存款 - this.上次存款);
    this.上次现金 = 现金;
    this.上次存款 = 存款;
    if (首次 || 变化 === 0) return;
    const 金额 = `${变化 > 0 ? '+' : '-'}${金额文本(Math.abs(变化))}`;
    this.推送短信('银行变动', '手机.短信.联系人.银行', '手机.短信.银行变动', { 金额, 预览: 金额 });
  }

  private 地图标记表(): 地图标记[] {
    const 结果: 地图标记[] = [];
    for (const 点 of 可见兴趣点列表(this.地图筛选)) {
      const 类别 = 类别定义(点.类别);
      if (!类别) continue;
      结果.push({ 类别: 点.类别, 编号: `${点.类别}:${点.id}`, 名称键: 点.名称键, 颜色: 类别.颜色, 场所: 类别.场所 === true, x: 点.x, z: 点.z });
    }
    if (this.地图显示自定义) {
      for (const 标记 of this.自定义标记) 结果.push({ 类别: '自定义', 编号: `自定义:${标记.编号}`, 名称键: 标记.名称, 颜色: '#ff5aa5', x: 标记.x, z: 标记.z });
    }
    if (this.地图显示好友) {
      const 名字表 = new Map(this.建好友行数据().filter(项 => !项.已屏蔽).map(项 => [项.id, 项.名称]));
      for (const 玩家 of this.在线玩家) 结果.push({ 类别: '好友', 编号: `好友:${玩家.id}`, 名称键: 名字表.get(玩家.id) ?? 玩家.id, 颜色: '#62e6e2', x: 玩家.x, z: 玩家.z });
    }
    this.最近地图标记数 = 结果.length;
    return 结果;
  }

  private 建地图数据(): 地图数据 {
    const 实体 = (window as { __game?: { controllerManager?: { getActiveEntity?: () => { position?: { x?: number; z?: number }; heading?: number } | null } } }).__game?.controllerManager?.getActiveEntity?.() ?? null;
    const 玩家x = Number(实体?.position?.x);
    const 玩家z = Number(实体?.position?.z);
    const 航点 = (globalThis as { __leonidaWaypoint?: { x: number; z: number } | null }).__leonidaWaypoint ?? null;
    return {
      标记: this.地图显示标记 ? this.地图标记表() : [],
      玩家: Number.isFinite(玩家x) && Number.isFinite(玩家z) ? { x: 玩家x, z: 玩家z, 朝向: Number(实体?.heading) || 0 } : null,
      航点,
      选中: this.地图选中,
      显示标记: this.地图显示标记
    };
  }

  private 绘制地图底图(): 底图绘制器 {
    return (上下文, 参数) => {
      const 地图系统 = (window as { __game?: { mapSystem?: { 绘制底图到?: (上下文: CanvasRenderingContext2D, 参数: Record<string, unknown>) => boolean } } }).__game?.mapSystem;
      if (!地图系统?.绘制底图到) return false;
      return 地图系统.绘制底图到(上下文, { ...参数, 缓存: this.地图底图缓存, 标签: true, 像素比: this.地图像素比 || 1 });
    };
  }

  private 刷新地图画面(): void {
    const 画布 = this.地图画布;
    if (!画布 || !画布.isConnected) return;
    const 宽 = Math.max(160, Math.round(画布.clientWidth || 0));
    const 高 = Math.max(140, Math.round(画布.clientHeight || 0));
    const 比例 = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    if (画布.width !== Math.round(宽 * 比例) || 画布.height !== Math.round(高 * 比例)) {
      画布.width = Math.round(宽 * 比例);
      画布.height = Math.round(高 * 比例);
    }
    const 上下文 = 画布.getContext('2d');
    if (!上下文) return;
    this.地图像素比 = 比例;
    上下文.setTransform(比例, 0, 0, 比例, 0, 0);
    const 数据 = this.建地图数据();
    绘制手机地图(上下文, 宽, 高, this.地图视图, 数据, this.绘制地图底图());
    画布.dataset.兴趣点 = String(数据.标记.length);
  }

  private 地图缩放(倍率: number): void {
    const 画布 = this.地图画布;
     this.地图视图 = 缩放视图(this.地图视图, 倍率, null, 画布?.clientWidth || 320, 画布?.clientHeight || 280);
    this.刷新地图画面();
  }

  private 地图居中玩家(): void {
    const 数据 = this.建地图数据();
    if (数据.玩家) this.地图视图 = 钳制视图({ ...this.地图视图, 中心X: 数据.玩家.x, 中心Z: 数据.玩家.z });
    this.刷新地图画面();
  }

  private 设置航点(标记: 地图标记 | null): void {
    const 详情 = 标记 ? { x: 标记.x, z: 标记.z, name: 取文本或(标记.名称键, 标记.编号) } : null;
    (globalThis as { __leonidaWaypoint?: unknown }).__leonidaWaypoint = 详情;
    globalThis.dispatchEvent(new CustomEvent('leonida:waypoint', { detail: 详情 }));
    if (this.可见() && this.页面栈.当前().应用 === 'map') this.渲染();
  }

  private 渲染地图(_创建按钮: (文本: string, 动作: () => void, 类名?: string) => HTMLButtonElement, body: HTMLElement): void {
      const 画布 = document.createElement('canvas');
      画布.className = 'phone-map-canvas';
      画布.dataset.phoneMap = '1';
      画布.setAttribute('role', 'img');
      画布.setAttribute('aria-label', 取文本('手机.地图.画布'));
      body.appendChild(画布);
      this.地图画布 = 画布;
      const 取尺寸 = () => ({ 宽: 画布.clientWidth || 320, 高: 画布.clientHeight || 280 });
      画布.addEventListener('pointerdown', (事件: PointerEvent) => {
        this.地图拖动 = { 编号: 事件.pointerId, x: 事件.clientX, y: 事件.clientY, 位移: 0 };
        画布.setPointerCapture?.(事件.pointerId);
      });
      画布.addEventListener('pointermove', (事件: PointerEvent) => {
        const 拖动 = this.地图拖动;
        if (!拖动 || 拖动.编号 !== 事件.pointerId) return;
        const 位移X = 事件.clientX - 拖动.x;
        const 位移Y = 事件.clientY - 拖动.y;
        if (!位移X && !位移Y) return;
        拖动.位移 += Math.abs(位移X) + Math.abs(位移Y);
        拖动.x = 事件.clientX;
        拖动.y = 事件.clientY;
        this.地图视图 = 拖动视图(this.地图视图, 位移X, 位移Y);
        this.刷新地图画面();
      });
      const 结束拖动 = (事件: PointerEvent) => {
        const 拖动 = this.地图拖动;
        this.地图拖动 = null;
        if (!拖动 || 拖动.编号 !== 事件.pointerId) return;
        if (拖动.位移 > 6) return;
        const 矩形 = 画布.getBoundingClientRect();
        const 尺寸 = 取尺寸();
        const 命中 = 命中标记(this.建地图数据().标记, this.地图视图, 尺寸.宽, 尺寸.高, { x: 事件.clientX - 矩形.left, y: 事件.clientY - 矩形.top });
        this.地图选中 = 命中 ? 命中.编号 : '';
        this.渲染();
      };
      画布.addEventListener('pointerup', 结束拖动);
      画布.addEventListener('pointercancel', () => { this.地图拖动 = null; });
      画布.addEventListener('wheel', (事件: WheelEvent) => {
        事件.preventDefault();
        const 矩形 = 画布.getBoundingClientRect();
        const 尺寸 = 取尺寸();
        this.地图视图 = 缩放视图(this.地图视图, 事件.deltaY < 0 ? 1.18 : 1 / 1.18, { x: 事件.clientX - 矩形.left, y: 事件.clientY - 矩形.top }, 尺寸.宽, 尺寸.高);
        this.刷新地图画面();
      }, { passive: false });
      requestAnimationFrame(() => this.刷新地图画面());
      const 工具 = 建节点('div', 'phone-map-tools');
      const 放大 = 界面按钮('＋', () => this.地图缩放(1.45), 'phone-map-zoom');
      放大.dataset.phoneMapAction = 'in';
      放大.setAttribute('aria-label', 取文本('手机.地图.放大'));
      const 缩小 = 界面按钮('－', () => this.地图缩放(1 / 1.45), 'phone-map-zoom');
      缩小.dataset.phoneMapAction = 'out';
      缩小.setAttribute('aria-label', 取文本('手机.地图.缩小'));
      const 居中 = 界面按钮(取文本('手机.地图.居中'), () => this.地图居中玩家(), 'phone-map-center');
      居中.dataset.phoneMapAction = 'center';
      const 图层 = 界面按钮(this.地图显示标记 ? 取文本('手机.地图.隐藏标记') : 取文本('手机.地图.显示标记'), () => {
        this.地图显示标记 = !this.地图显示标记;
        this.渲染();
      }, 'phone-map-layer');
      图层.dataset.phoneMapAction = 'layer';
      工具.append(放大, 缩小, 居中, 图层);
      body.appendChild(工具);
      const 筛选条 = 建节点('div', 'phone-segment phone-map-filters');
      筛选条.setAttribute('role', 'group');
      筛选条.setAttribute('aria-label', 取文本('地图.筛选'));
      for (const 类别 of 地图类别定义) {
        const 按钮 = 界面按钮(取文本或(类别.标题键, 类别.编号), () => {
          应用筛选(切换筛选(this.地图筛选, 类别.编号));
        }, 'phone-segment-item');
        按钮.dataset.mapFilter = 类别.编号;
        按钮.setAttribute('aria-pressed', String(this.地图筛选[类别.编号] !== false));
        筛选条.appendChild(按钮);
      }
      for (const [编号, 键] of [['自定义', '手机.地图.自定义'], ['好友', '手机.地图.好友']] as const) {
        const 按钮 = 界面按钮(取文本(键), () => {
          if (编号 === '自定义') this.地图显示自定义 = !this.地图显示自定义;
          else this.地图显示好友 = !this.地图显示好友;
          this.渲染();
        }, 'phone-segment-item');
        按钮.dataset.mapLayer = 编号;
        按钮.setAttribute('aria-pressed', String(编号 === '自定义' ? this.地图显示自定义 : this.地图显示好友));
        筛选条.appendChild(按钮);
      }
      body.appendChild(筛选条);
      const 数据 = this.建地图数据();
      const 信息 = 建节点('p', 'phone-map-info');
      const 屏外 = 屏幕外标记数量(数据.标记, this.地图视图, 画布.clientWidth || 320, 画布.clientHeight || 280);
      信息.textContent = 取文本('手机.地图.统计').split('{标记}').join(String(数据.标记.length)).split('{入口}').join(String(启用类别数量(this.地图筛选))).split('{屏外}').join(String(屏外));
      信息.dataset.mapPoiCount = String(this.最近地图标记数);
      body.appendChild(信息);
      const 工具行 = 建节点('div', 'phone-map-marker-tools');
      const 放置 = 界面按钮(取文本('手机.地图.放置标记'), () => {
        const 名称 = 取文本('手机.地图.标记名').split('{数}').join(String(this.自定义标记.length + 1));
        this.自定义标记 = 新增标记(this.自定义标记, { 编号: `mark-${Date.now()}`, 名称, x: this.地图视图.中心X, z: this.地图视图.中心Z, 时间: Date.now() });
        this.保存偏好();
        this.渲染();
      }, 'phone-map-add');
      放置.dataset.phoneMapAction = 'add';
      放置.disabled = this.自定义标记.length >= 自定义标记上限;
      工具行.appendChild(放置);
      body.appendChild(工具行);
      if (this.自定义标记.length) {
        const 列表 = 建节点('div', 'phone-map-custom');
        for (const 标记 of this.自定义标记.slice(0, 6)) {
          const 行 = 建节点('div', 'phone-map-custom-row');
          行.dataset.customMarker = 标记.编号;
          const 定位 = 界面按钮(`${标记.名称} · ${Math.round(标记.x)}, ${Math.round(标记.z)}`, () => {
            this.地图选中 = `自定义:${标记.编号}`;
            this.地图视图 = 钳制视图({ ...this.地图视图, 中心X: 标记.x, 中心Z: 标记.z });
            this.渲染();
          }, 'phone-map-custom-focus');
          定位.dataset.customMarker = 标记.编号;
          const 删 = 界面按钮(取文本('删除'), () => {
            this.自定义标记 = 删除标记(this.自定义标记, 标记.编号);
            this.保存偏好();
            this.渲染();
          }, 'phone-map-custom-delete');
          删.dataset.customMarkerDelete = 标记.编号;
          行.append(定位, 删);
          列表.appendChild(行);
        }
        body.appendChild(列表);
      }
      const 选中标记 = 数据.标记.find(标记 => 标记.编号 === this.地图选中) ?? null;
      if (选中标记) {
        const 卡片 = 建节点('div', 'phone-map-selected');
        卡片.append(
          建节点('strong', '', 取文本或(选中标记.名称键, 选中标记.编号)),
          建节点('span', '', 地图类别定义.find(定义 => 定义.编号 === 选中标记.类别) ? 取文本或(地图类别定义.find(定义 => 定义.编号 === 选中标记.类别)!.标题键, 选中标记.类别) : 选中标记.类别),
          建节点('span', '', 数据.玩家 ? `${Math.round(世界距离(数据.玩家, 选中标记))} m` : '')
        );
        body.appendChild(卡片);
        const 设点 = 界面按钮(取文本('手机.地图.设为航点'), () => this.设置航点(选中标记), 'phone-map-waypoint');
        设点.dataset.phoneMapAction = 'waypoint';
        设点.dataset.phoneTarget = 选中标记.编号;
      }
      if (数据.航点) {
        const 清点 = 界面按钮(取文本('手机.地图.清除航点'), () => { this.地图选中 = ''; this.设置航点(null); }, 'phone-map-clear');
        清点.dataset.phoneMapAction = 'clear';
      }
      const 列表 = 建节点('div', 'phone-map-list');
      const 附近 = [...数据.标记]
        .map(标记 => ({ 标记, 距离: 数据.玩家 ? 世界距离(数据.玩家, 标记) : 0 }))
        .sort((甲, 乙) => 甲.距离 - 乙.距离)
        .slice(0, 6);
      for (const { 标记, 距离 } of 附近) {
        const 条目 = 界面按钮(`${取文本或(标记.名称键, 标记.编号)} · ${Math.round(距离)} m`, () => {
          this.地图选中 = 标记.编号;
          this.地图视图 = 钳制视图({ ...this.地图视图, 中心X: 标记.x, 中心Z: 标记.z });
          this.渲染();
        }, 'phone-map-nearby');
        条目.dataset.phoneTarget = 标记.编号;
        列表.appendChild(条目);
      }
      body.appendChild(列表);
  }

  private 短信正文(条目: 短信条目): string {
    return 取文本(条目.正文键, 条目.参数);
  }

  private 渲染短信(页面: 手机页面, _创建按钮: (文本: string, 动作: () => void, 类名?: string) => HTMLButtonElement, body: HTMLElement): void {
    const 参数 = 页面.参数 || '';
    if (参数.startsWith('thread:')) {
      const 定义 = 短信线程表.find(项 => 项.编号 === 参数.slice('thread:'.length));
      if (定义) { this.渲染线程(定义, body); return; }
      body.appendChild(建节点('p', 'phone-empty-hint', 取文本('手机.短信.无会话')));
      return;
    }
    if (参数) {
      const 会话 = 归并短信(this.短信).find(项 => 项.联系人键 === 参数) ?? null;
      if (!会话) {
        body.appendChild(建节点('p', 'phone-empty-hint', 取文本('手机.短信.无会话')));
        return;
      }
      body.appendChild(建节点('h3', 'phone-chat-title', 取文本或(参数, 参数)));
      const 对话 = 建节点('div', 'phone-chat');
      for (const 条目 of 会话.条目) {
        const 泡 = 建节点('div', `phone-bubble${条目.已读 ? '' : ' phone-bubble-unread'}`);
        泡.appendChild(建节点('p', '', this.短信正文(条目)));
        const 照片 = 条目.参数.照片 ? this.截图.find(项 => 项.id === 条目.参数.照片) : undefined;
        if (照片) {
          泡.appendChild(建相册图像(照片, 'phone-bubble-photo'));
        }
        泡.appendChild(建节点('span', 'phone-bubble-time', 时间日期(条目.时间)));
        对话.appendChild(泡);
      }
      body.appendChild(对话);
      const 删除会话 = 界面按钮(取文本('手机.短信.删除会话'), () => {
        this.短信 = this.短信.filter(项 => 项.联系人键 !== 参数);
        this.保存短信();
        this.打开应用('messages');
      }, 'phone-msg-delete');
      删除会话.dataset.phoneContactDelete = 参数;
      body.appendChild(删除会话);
      this.短信 = 标记联系人已读(this.短信, 参数);
      this.保存短信();
      return;
    }
    body.appendChild(建搜索框(取文本('手机.搜索'), this.线程关键词, 值 => {
      this.线程关键词 = 值;
      this.渲染();
    }));
    const 列表 = 建节点('div', 'phone-msg-list');
    const 线程视图 = 短信线程视图(this.线程存档)
      .filter(项 => !this.线程关键词.trim() || 取文本(项.定义.联系人键).includes(this.线程关键词) || 取文本(项.最后正文键).includes(this.线程关键词))
      .sort((甲, 乙) => 乙.未读 - 甲.未读);
    for (const 项 of 线程视图) {
      const 行 = 界面按钮('', () => this.打开应用('messages', `thread:${项.定义.编号}`), 'phone-msg-row');
      行.dataset.phoneThread = 项.定义.编号;
      行.append(
        建节点('strong', '', 取文本或(项.定义.联系人键, 项.定义.联系人键)),
        建节点('span', 'phone-msg-preview', 取文本(项.最后正文键)),
        建节点('span', 'phone-msg-time', 取文本(`手机.短信.类别.${项.定义.类别}`))
      );
      if (项.未读 > 0) {
        const 角标 = 建节点('span', 'phone-msg-unread', 项.未读 > 99 ? '99+' : String(项.未读));
        角标.setAttribute('aria-label', `${取文本('手机.未读')} ${项.未读}`);
        行.appendChild(角标);
      }
      列表.appendChild(行);
    }
    const 会话列表 = 归并短信(this.短信).filter(项 => !this.线程关键词.trim() || this.短信正文(项.条目[项.条目.length - 1]).includes(this.线程关键词));
    for (const 会话 of 会话列表) {
      const 行 = 界面按钮('', () => this.打开应用('messages', 会话.联系人键), 'phone-msg-row');
      行.dataset.phoneContact = 会话.联系人键;
      行.append(
        建节点('strong', '', 取文本或(会话.联系人键, 会话.联系人键)),
        建节点('span', 'phone-msg-preview', this.短信正文(会话.条目[会话.条目.length - 1])),
        建节点('span', 'phone-msg-time', 时间日期(会话.最后时间))
      );
      if (会话.未读 > 0) {
        const 角标 = 建节点('span', 'phone-msg-unread', 会话.未读 > 99 ? '99+' : String(会话.未读));
        角标.setAttribute('aria-label', `${取文本('手机.未读')} ${会话.未读}`);
        行.appendChild(角标);
      }
      列表.appendChild(行);
    }
    body.appendChild(列表);
  }

  private 渲染线程(定义: 短信线程定义, body: HTMLElement): void {
    body.appendChild(建节点('h3', 'phone-chat-title', 取文本或(定义.联系人键, 定义.联系人键)));
    body.appendChild(建节点('p', 'phone-chat-category', 取文本(`手机.短信.类别.${定义.类别}`)));
    const 对话 = 建节点('div', 'phone-chat');
    for (const 消息 of 线程消息列表(定义, this.线程存档)) {
      const 泡 = 建节点('div', `phone-bubble${消息.来自 === '我' ? ' phone-bubble-me' : ''}`);
      泡.appendChild(建节点('p', '', this.线程正文(消息.正文键, 消息.参数)));
      对话.appendChild(泡);
    }
    body.appendChild(对话);
    const 选项 = 当前线程选项(定义, this.线程存档);
    if (选项.length) {
      const 回复区 = 建节点('div', 'phone-replies');
      for (const [序号, 选项项] of 选项.entries()) {
        const 按钮 = 界面按钮(取文本或(选项项.文本键, 选项项.文本键), () => this.回复线程(定义, 序号), 'phone-reply');
        按钮.dataset.phoneReply = String(序号);
        回复区.appendChild(按钮);
      }
      body.appendChild(回复区);
    } else {
      body.appendChild(建节点('p', 'phone-chat-done', 取文本('手机.短信.线程结束')));
    }
    const 状态 = 取线程存档(this.线程存档, 定义.编号);
    if (状态.已读阶段 < 状态.阶段 + 1) {
      this.线程存档 = { ...this.线程存档, [定义.编号]: { ...状态, 已读阶段: 状态.阶段 + 1 } };
      this.保存线程();
    }
  }

  private 回复线程(定义: 短信线程定义, 选项序号: number): void {
    const 结果 = 推进线程(定义, this.线程存档, 选项序号);
    this.线程存档 = 结果.表;
    this.保存线程();
    const 动作 = 结果.选项?.动作;
    if (动作?.种类 === '任务') this.取世界客户端()?.发送动作?.('mission:accept', { missionId: 动作.任务id });
    if (动作?.种类 === '导航') {
      const 目的地 = 目的地注册表.find(项 => 项.id === 动作.目的地id);
      if (目的地) {
        const 详情 = { x: 目的地.x, z: 目的地.z, name: 取文本(目的地.titleKey) };
        (globalThis as { __leonidaWaypoint?: unknown }).__leonidaWaypoint = 详情;
        globalThis.dispatchEvent(new CustomEvent('leonida:waypoint', { detail: 详情 }));
      }
    }
    this.渲染();
  }



  private 渲染邮件(页面: 手机页面, _创建按钮: (文本: string, 动作: () => void, 类名?: string) => HTMLButtonElement, body: HTMLElement): void {
    const 编号 = 页面.参数 || '';
    const 信件 = 信件表.find(项 => 项.编号 === 编号) ?? null;
    if (编号 && 信件) {
      const article = 建节点('article', 'phone-mail-detail');
      article.dataset.mailId = 信件.编号;
      article.append(
        建节点('h3', 'phone-mail-title', 取文本(信件.标题键)),
        建节点('p', 'phone-mail-from', `${取文本('手机.邮件.发件人')}：${取文本(信件.发件人键)}`),
        建节点('p', 'phone-mail-body', this.线程正文(信件.正文键, 信件.参数 ?? {}))
      );
      if (信件.附件) {
        const 附件 = 建节点('section', 'phone-mail-attachment');
        附件.dataset.attachment = 信件.附件.种类;
        附件.appendChild(建节点('h4', '', 取文本('手机.邮件.附件')));
        if (信件.附件.种类 === '照片') {
          const 图 = document.createElement('img');
          图.src = 资源地址('textures/asphalt-diffuse.jpg');
          图.alt = 取文本(信件.附件.名称键);
          附件.appendChild(图);
        } else {
          附件.appendChild(建节点('p', '', `${取文本(信件.附件.名称键)} · ${金额文本(信件.附件.数值)}`));
        }
        附件.appendChild(建节点('span', '', 取文本(信件.附件.名称键)));
        article.appendChild(附件);
      }
      const 操作 = 建节点('div', 'phone-mail-actions');
      const 归档 = 界面按钮(取文本(this.邮件状态.归档.includes(信件.编号) ? '手机.邮件.取消归档' : '手机.邮件.归档'), () => {
        this.邮件状态 = { ...this.邮件状态, 归档: 切换集合(this.邮件状态.归档, 信件.编号) };
        this.保存邮件状态();
        this.渲染();
      }, 'phone-mail-archive');
      归档.dataset.mailAction = 'archive';
      归档.dataset.mailId = 信件.编号;
      const 删除 = 界面按钮(取文本('删除'), () => {
        this.邮件状态 = { ...this.邮件状态, 已删: [...new Set([...this.邮件状态.已删, 信件.编号])] };
        this.保存邮件状态();
        this.打开应用('mail');
      }, 'phone-mail-delete');
      删除.dataset.mailAction = 'delete';
      删除.dataset.mailId = 信件.编号;
      const 未读 = 界面按钮(取文本('手机.邮件.标记未读'), () => {
        this.邮件状态 = { ...this.邮件状态, 已读: this.邮件状态.已读.filter(项 => 项 !== 信件.编号) };
        this.保存邮件状态();
        this.渲染();
      }, 'phone-mail-unread-action');
      未读.dataset.mailAction = 'unread';
      操作.append(归档, 删除, 未读);
      article.appendChild(操作);
      body.appendChild(article);
      if (!this.邮件状态.已读.includes(信件.编号)) {
        this.邮件状态 = { ...this.邮件状态, 已读: [...this.邮件状态.已读, 信件.编号] };
        this.保存邮件状态();
      }
      return;
    }
    const 分段 = 建节点('div', 'phone-segment');
    for (const 视图 of ['收件', '归档'] as const) {
      const 按钮 = 界面按钮(取文本(`手机.邮件.${视图}`), () => {
        this.邮件视图 = 视图;
        this.渲染();
      }, 'phone-segment-item');
      按钮.dataset.mailView = 视图;
      按钮.setAttribute('aria-selected', String(this.邮件视图 === 视图));
      分段.appendChild(按钮);
    }
    body.appendChild(分段);
    const 全部编号 = 信件表.map(项 => 项.编号);
    const 可见 = 可见信件(全部编号, this.邮件状态, this.邮件视图 === '归档');
    const 列表 = 建节点('div', 'phone-mail-list');
    if (!可见.length) 列表.appendChild(建节点('p', 'phone-empty-hint', 取文本('手机.邮件.空')));
    for (const 编号值 of 可见) {
      const 信件项 = 信件表.find(项 => 项.编号 === 编号值);
      if (!信件项) continue;
      const 行 = 界面按钮('', () => this.打开应用('mail', 信件项.编号), 'phone-mail-row');
      行.dataset.phoneMail = 信件项.编号;
      行.append(
        建节点('strong', '', 取文本(信件项.标题键)),
        建节点('span', 'phone-mail-preview', 取文本(信件项.发件人键)),
        建节点('span', 'phone-mail-category', 取文本(`手机.邮件.类别.${信件项.类别}`))
      );
      if (信件项.附件) 行.appendChild(建节点('span', 'phone-mail-attach', 取文本('手机.邮件.附件')));
      if (!this.邮件状态.已读.includes(信件项.编号)) {
        const 点 = 建节点('span', 'phone-mail-unread');
        点.setAttribute('aria-label', 取文本('手机.未读'));
        行.appendChild(点);
      }
      列表.appendChild(行);
    }
    body.appendChild(列表);
  }

  private 清除拖动定时(): void {
    if (this.拖动定时) { window.clearTimeout(this.拖动定时); this.拖动定时 = 0; }
  }

  private 渲染首页(_创建按钮: (文本: string, 动作: () => void, 类名?: string) => HTMLButtonElement, body: HTMLElement): void {
    确保手机界面样式();
    const 注册 = this.注册表.列表();
    const 搜索 = 建搜索框(取文本('手机.搜索'), this.应用关键词, 值 => {
      this.应用关键词 = 值;
      this.应用页 = 0;
      this.渲染();
    });
    搜索.dataset.phoneSearch = '1';
    搜索.tabIndex = -1;
    搜索.setAttribute('aria-hidden', 'true');
    body.appendChild(搜索);
    const 条目 = 注册.map(应用 => {
      const 品牌 = 取应用品牌(应用.编号);
      const 标题 = 品牌 ? 取文本(品牌.品牌键) : 取文本(应用.标题键);
      return { 编号: 应用.编号 as string, 标题: 标题 || 应用.编号, 摘要: `${取文本(应用.摘要键) || 应用.编号} ${取文本(应用.标题键)}` };
    });
    const 命中 = this.应用关键词.trim() ? new Set(搜索应用(条目, this.应用关键词).map(项 => 项.编号)) : null;
    const 顺序 = this.应用顺序.filter(编号 => !命中 || 命中.has(编号));
    const 页列表 = 分页应用(顺序, 每页应用数);
    const 页码 = Math.max(0, Math.min(this.应用页, 页列表.length - 1));
    this.应用页 = 页码;
    const 网格 = 建节点('div', 'phone-grid');
    网格.dataset.phonePage = String(页码);
    网格.dataset.phonePages = String(页列表.length);
    网格.dataset.phoneCount = String(顺序.length);
    for (const 编号 of 页列表[页码] ?? []) {
      const 应用 = 注册.find(项 => 项.编号 === 编号);
      if (!应用) continue;
      const 目标序号 = this.应用顺序.indexOf(编号);
      const 按钮 = 界面按钮('', () => {
        const 拦截 = this.拖动已移动 || this.拖动长按;
        this.拖动已移动 = false;
        this.拖动长按 = false;
        if (!拦截) this.打开应用(应用.编号);
      }, 'phone-app');
      按钮.style.setProperty('--phone-app-hue', String(应用.色相));
      按钮.dataset.phoneApp = 应用.编号;
      const 品牌 = 取应用品牌(应用.编号);
      const 品牌文字 = 品牌 ? 取文本(品牌.品牌键) : 取文本(应用.标题键);
      const 说明文字 = 品牌 ? 取文本(品牌.说明键) : 取文本(应用.摘要键);
      if (品牌) {
        const 图标 = 建应用图标(品牌);
        按钮.appendChild(图标);
        按钮.dataset.phoneBrand = 品牌文字;
        按钮.dataset.phoneShape = 品牌.图标.形态;
      }
      按钮.append(建节点('strong', '', 品牌文字 || 应用.编号), 建节点('span', '', 说明文字 || 应用.编号));
      按钮.setAttribute('aria-label', `${品牌文字 || 应用.编号} · ${说明文字 || ''}`);
      const 角标数 = this.应用角标(应用.编号);
      if (角标数 > 0) {
        const 角标 = 建节点('span', 'phone-app-badge', 角标数 > 99 ? '99+' : String(角标数));
        角标.setAttribute('aria-label', `${取文本('手机.未读')} ${角标数}`);
        按钮.appendChild(角标);
      }
      按钮.addEventListener('pointerdown', () => {
        this.清除拖动定时();
        this.拖动编号 = '';
        this.拖动已移动 = false;
        this.拖动长按 = false;
        this.拖动定时 = window.setTimeout(() => {
          this.拖动定时 = 0;
          this.拖动编号 = 应用.编号;
          this.拖动长按 = true;
        }, 拖动长按毫秒);
      });
      按钮.addEventListener('pointerenter', () => {
        if (!this.拖动编号 || this.拖动编号 === 应用.编号) return;
        this.应用顺序 = 移动应用到(this.应用顺序, this.拖动编号, 目标序号);
        this.拖动已移动 = true;
        this.保存偏好();
      });
      按钮.addEventListener('pointerleave', () => {
        if (!this.拖动长按) this.清除拖动定时();
      });
      按钮.addEventListener('pointerup', () => {
        this.清除拖动定时();
        const 拖动 = this.拖动编号;
        this.拖动编号 = '';
        if (!拖动 || !this.拖动已移动) return;
        this.渲染();
      });
      按钮.addEventListener('pointercancel', () => {
        this.清除拖动定时();
        this.拖动编号 = '';
        this.拖动已移动 = false;
        this.拖动长按 = false;
      });
      网格.appendChild(按钮);
    }
    body.appendChild(网格);
    if (!顺序.length) body.appendChild(建节点('p', 'phone-empty-hint', 取文本('手机.搜索无结果')));
    if (页列表.length > 1) {
      const 翻页 = 建节点('div', 'phone-pager');
      const 上一页 = 界面按钮('‹', () => { this.应用页 = Math.max(0, 页码 - 1); this.渲染(); }, 'phone-pager-step');
      上一页.dataset.phonePager = 'prev';
      上一页.dataset.phoneAux = '1';
      上一页.setAttribute('aria-label', 取文本('手机.主屏.上一页'));
      上一页.disabled = 页码 === 0;
      const 指示 = 建节点('span', 'phone-pager-dots', `${页码 + 1} / ${页列表.length}`);
      指示.setAttribute('aria-label', 取文本('手机.主屏.页码').split('{页}').join(String(页码 + 1)).split('{总}').join(String(页列表.length)));
      const 下一页 = 界面按钮('›', () => { this.应用页 = Math.min(页列表.length - 1, 页码 + 1); this.渲染(); }, 'phone-pager-step');
      下一页.dataset.phonePager = 'next';
      下一页.dataset.phoneAux = '1';
      下一页.setAttribute('aria-label', 取文本('手机.主屏.下一页'));
      下一页.disabled = 页码 === 页列表.length - 1;
      翻页.append(上一页, 指示, 下一页);
      body.appendChild(翻页);
    }
    const 重排 = 界面按钮(取文本(this.重排模式 ? '手机.主屏.完成重排' : '手机.主屏.重排'), () => {
      this.重排模式 = !this.重排模式;
      this.渲染();
    }, 'phone-reorder');
    重排.dataset.phoneReorder = String(this.重排模式);
    重排.dataset.phoneAux = '1';
    重排.setAttribute('aria-pressed', String(this.重排模式));
    body.appendChild(重排);
    if (this.重排模式) {
      const 排列表 = 建节点('div', 'phone-reorder-list');
      for (const 编号 of 顺序) {
        const 应用 = 注册.find(项 => 项.编号 === 编号);
        if (!应用) continue;
        const 行 = 建节点('div', 'phone-reorder-row');
        行.appendChild(建节点('span', '', 取文本(应用.标题键) || 应用.编号));
        const 上移 = 界面按钮('▲', () => { this.应用顺序 = 移动应用(this.应用顺序, 编号, -1); this.保存偏好(); this.渲染(); }, 'phone-reorder-step');
        上移.dataset.phoneMove = '-1';
        上移.dataset.phoneMoveApp = 编号;
        const 下移 = 界面按钮('▼', () => { this.应用顺序 = 移动应用(this.应用顺序, 编号, 1); this.保存偏好(); this.渲染(); }, 'phone-reorder-step');
        下移.dataset.phoneMove = '1';
        下移.dataset.phoneMoveApp = 编号;
        行.append(上移, 下移);
        排列表.appendChild(行);
      }
      body.appendChild(排列表);
    }
    const 通知数 = 未读通知数(this.建通知条目());
    const 通知按钮 = 界面按钮('', () => {
      this.通知打开 = !this.通知打开;
      this.渲染();
    }, 'phone-notify');
    通知按钮.appendChild(建铃铛图标());
    通知按钮.appendChild(建节点('span', 'phone-notify-label', `${取文本('手机.通知中心')}${通知数 ? ` · ${通知数}` : ''}`));
    通知按钮.dataset.phoneNotify = String(通知数);
    通知按钮.dataset.phoneAux = '1';
    通知按钮.setAttribute('aria-expanded', String(this.通知打开));
    body.appendChild(通知按钮);
    if (this.通知打开) this.渲染通知列表(body);
  }

  private 渲染通知列表(body: HTMLElement): void {
    const 通知 = this.建通知条目();
    const 区 = 建节点('section', 'phone-notifications');
    const 头 = 建节点('h4', 'phone-notifications-title', 取文本('手机.通知中心'));
    区.appendChild(头);
    if (!通知.length) {
      区.appendChild(建节点('p', 'phone-empty-hint', 取文本('手机.通知.空')));
      body.appendChild(区);
      return;
    }
    const 全部 = 界面按钮(取文本('手机.通知.全部已读'), () => {
      this.通知已读 = [...new Set([...this.通知已读, ...通知.map(项 => 项.编号)])];
      this.保存偏好();
      this.渲染();
    }, 'phone-notify-read');
    区.appendChild(全部);
    for (const 项 of 通知.slice(0, 24)) {
      const 按钮 = 界面按钮('', () => this.打开通知(项), 'phone-notification');
      按钮.dataset.notifyApp = 项.应用;
      按钮.dataset.notifyId = 项.编号;
      const 品牌 = 取应用品牌(项.应用);
      if (品牌) {
        const 图标区 = 建节点('span', 'phone-notification-icon');
        图标区.appendChild(建应用图标(品牌));
        按钮.appendChild(图标区);
      }
      按钮.append(建节点('strong', '', 项.标题), 建节点('span', 'phone-notification-body', 项.正文 || 取文本(`手机.通知.${项.类别}`)));
      if (!项.已读) 按钮.appendChild(建节点('span', 'phone-notification-unread', '•'));
      区.appendChild(按钮);
    }
    body.appendChild(区);
  }

  private 渲染出行(_创建按钮: (文本: string, 动作: () => void) => HTMLButtonElement, body: HTMLElement): void {
    const 服务条 = 建节点('div', 'phone-segment phone-ride-services');
    服务条.setAttribute('role', 'tablist');
    for (const 服务 of 出行服务表) {
      const 按钮 = 界面按钮(取文本(服务.名称键), () => {
        this.出行方式值 = 服务.编号;
        this.保存偏好();
        this.渲染();
      }, 'phone-segment-item');
      按钮.dataset.rideService = 服务.编号;
      按钮.setAttribute('aria-selected', String(服务.编号 === this.出行方式值));
      服务条.appendChild(按钮);
    }
    body.appendChild(服务条);
    const 服务 = 取出行服务(this.出行方式值);
    const 拉黑剩余 = 剩余拉黑毫秒(this.拉黑);
    if (服务.可拉黑 && 拉黑剩余 > 0) {
      const 提示 = 建节点('p', 'phone-share-status', 取文本('手机.出行.拉黑中').split('{分钟}').join(String(Math.ceil(拉黑剩余 / 60000))));
      提示.dataset.rideBan = '1';
      body.appendChild(提示);
    }
    if (this.出行状态) body.appendChild(建节点('p', 'phone-share-status', this.出行状态));
    const 终点 = 解析出行地点(this.出行目的地);
    if (终点) {
      const 估算 = 估算行程(this.位置, 终点, 服务.加价);
      const 车费 = 计算服务车费(服务, 估算);
      const 卡片 = 建节点('section', 'phone-ride-summary');
      卡片.dataset.rideSummary = 终点.id;
      卡片.append(
        建节点('h4', '', 取文本(终点.titleKey)),
        建节点('p', '', `${取文本(服务.名称键)} · ${取文本('手机.出行.车费')} ${金额文本(车费)} · ${取文本('手机.出行.时间')} ${估算.分钟} min · ${估算.距离米} m`),
        建节点('small', 'phone-ride-channel', `${取文本('手机.出行.渠道')} ${取文本(服务.渠道 === 'BuckMe' ? '手机.出行.渠道.BuckMe' : '手机.出行.渠道.现金')}`)
      );
      const 会话 = this.叫车会话;
      const 下单键 = 会话?.状态 === '到达' ? '手机.出行.已到达' : 会话 && (会话.状态 === '派车' || 会话.状态 === '在途') ? '手机.出行.叫车中' : '手机.出行.下单';
      const 下单 = 界面按钮(取文本(下单键), () => this.叫车(终点.id), 'phone-ride-order');
      下单.dataset.rideOrder = 终点.id;
      下单.disabled = Boolean(会话 && (会话.状态 === '派车' || 会话.状态 === '在途')) || (服务.可拉黑 && 拉黑剩余 > 0);
      卡片.appendChild(下单);
      body.appendChild(卡片);
    }
    if (this.叫车会话) {
      const 会话 = this.叫车会话;
      const 进度 = 建节点('section', 'phone-ride-progress');
      进度.dataset.rideStatus = 会话.状态;
      进度.dataset.rideSlot = String(会话.车槽);
      进度.dataset.rideDistance = String(Math.round(会话.距离米));
      进度.dataset.rideFare = String(会话.车费);
      进度.append(
        建节点('h4', '', 取文本(`手机.出行.状态.${会话.状态}`)),
        建节点('p', '', `${取文本('手机.出行.来车距离')} ${Math.round(会话.距离米)} m${会话.剩余毫秒 > 0 && 会话.状态 !== '到达' ? ` · ${Math.ceil(会话.剩余毫秒 / 1000)}s` : ''}`),
        建节点('small', 'phone-ride-fare', `${取文本('手机.出行.应付')} ${金额文本(会话.车费 + (会话.跳过费 || 0))}`)
      );
      if (会话.状态 === '无车') {
        const 重派 = 界面按钮(取文本('手机.出行.重新派车'), () => this.叫车(会话.目的地id), 'phone-ride-order');
        重派.dataset.rideRetry = '1';
        进度.appendChild(重派);
      }
      if (会话.状态 === '到达') {
        const 跳过 = 界面按钮(
          取文本('手机.出行.跳过行程').split('{车费}').join(金额文本(会话.跳过费)),
          () => this.结算行程(true),
          'phone-ride-skip'
        );
        跳过.dataset.rideSkip = '1';
        if (会话.跳过费 > 0) 进度.appendChild(跳过);
        const 支付 = 界面按钮(
          取文本('手机.出行.支付车费').split('{车费}').join(金额文本(会话.车费)),
          () => this.结算行程(false),
          'phone-ride-pay'
        );
        支付.dataset.ridePay = '1';
        进度.appendChild(支付);
      }
      body.appendChild(进度);
    }
    const 列表 = 建节点('div', 'phone-travel-destinations');
    for (const 目的地 of 出行地点表) {
      const 估算 = 估算行程(this.位置, 目的地, 服务.加价);
      const 车费 = 计算服务车费(服务, 估算);
      const 按钮 = 界面按钮(`${取文本(目的地.titleKey)} · ${金额文本(车费)} · ${估算.分钟} min`, () => {
        this.出行目的地 = 目的地.id;
        this.渲染();
      }, 'phone-travel-row');
      按钮.dataset.rideDest = 目的地.id;
      if (目的地.id === this.出行目的地) 按钮.setAttribute('aria-current', 'true');
      列表.appendChild(按钮);
    }
    body.appendChild(列表);
    const 模式行 = 建节点('div', 'phone-travel-modes');
    for (const [模式, 键名] of [['person', '模式.步行'], ['car', '模式.驾驶'], ['cyclist', '模式.骑行'], ['helicopter', '模式.飞行'], ['boat', '模式.航行']] as const) {
      const 按钮 = 界面按钮(取文本(键名), () => {
        this.隐藏();
        window.dispatchEvent(new CustomEvent('leonida:mode-set', { detail: 模式 }));
      }, 'phone-travel-mode');
      按钮.dataset.travelMode = 模式;
      模式行.appendChild(按钮);
    }
    body.appendChild(模式行);
    body.dataset.phoneTravelCount = '4';
    if (this.出行历史.length) {
      const 历史 = 建节点('section', 'phone-ride-history');
      历史.appendChild(建节点('h4', '', 取文本('手机.出行.历史')));
      for (const 记录 of this.出行历史.slice(0, 6)) {
        历史.appendChild(建节点('p', 'phone-ride-record', `${时间日期(记录.时间)} · ${取文本(记录.目的地键)} · ${金额文本(记录.车费)} · ${取文本(取出行服务(记录.方式).名称键)}`));
      }
      body.appendChild(历史);
    }
  }

  private 叫车(目的地id: string): void {
    this.清除预约();
    const 目的地 = 目的地注册表.find(项 => 项.id === 目的地id);
    if (!目的地) return;
    const 服务 = 取出行服务(this.出行方式值);
    if (服务.可拉黑 && 剩余拉黑毫秒(this.拉黑) > 0) {
      this.出行状态 = 取文本('手机.出行.拉黑中').split('{分钟}').join(String(Math.ceil(剩余拉黑毫秒(this.拉黑) / 60000)));
      this.渲染();
      return;
    }
    const 估算 = 估算行程(this.位置, 目的地, 服务.加价);
    const 车费 = 计算服务车费(服务, 估算);
    const 可用 = 服务.渠道 === 'BuckMe' ? this.银行.可见存款() : this.银行.可见金额();
    if (可用 !== null && 可用 < 车费) {
      this.出行状态 = 取文本('手机.出行.余额不足');
      this.渲染();
      return;
    }
    this.叫车会话 = { 服务: 服务.编号, 目的地id, 目的地键: 目的地.titleKey, 车费, 跳过费: 服务.跳过费, 分钟: 估算.分钟, 车槽: -1, 状态: '派车', 距离米: Number.POSITIVE_INFINITY, 剩余毫秒: 90000, 上次距离: Number.POSITIVE_INFINITY, 缩短毫秒: 0, 付费尝试: 0, 搜索次数: 0, 排除车槽: [], 排除时刻: {}, 上车点: { x: this.位置.x, z: this.位置.z }, 到达时刻: 0 };
    this.出行状态 = '';
    this.查找来车();
    this.启动叫车定时();
    this.渲染();
  }

  private 取交通系统(): { cars?: unknown[]; network?: { edges?: unknown[] }; 取可接管车辆?: (点: { x: number; z: number }) => unknown } | undefined {
    return (globalThis as unknown as { __game?: { trafficSystem?: { cars?: unknown[]; network?: { edges?: unknown[] }; 取可接管车辆?: (点: { x: number; z: number }) => unknown } } }).__game?.trafficSystem;
  }

  private 查找来车(): boolean {
    const 会话 = this.叫车会话;
    if (!会话) return false;
    const 车表 = this.取交通系统()?.cars;
    if (!Array.isArray(车表)) return false;
    let 最佳: Record<string, unknown> | null = null;
    let 最佳距 = Infinity;
    for (const 原始 of 车表) {
      if (!原始 || typeof 原始 !== 'object') continue;
      const 车 = 原始 as Record<string, unknown>;
      const 边 = 车.edge as { sx?: number; sz?: number; dx?: number; dz?: number; rx?: number; rz?: number; len?: number } | null;
      if (!边 || !Number.isFinite(边.sx) || !Number.isFinite(边.sz)) continue;
      if (会话.服务 === 'bus' && 车.bodyType !== 'bus' && 车.bus !== true) continue;
      if (会话.服务 !== 'bus' && 车.bodyType !== 'taxi') continue;
      const x = Number(车.x);
      const z = Number(车.z);
      if (!Number.isFinite(x) || !Number.isFinite(z)) continue;
      const 槽号 = Number(车.slot);
      const 现在毫秒 = Date.now();
      if (会话.排除车槽.some(旧 => 旧 === 槽号 && 现在毫秒 - (会话.排除时刻[旧] ?? 0) < 120000)) continue;
      const 距车 = Math.hypot(x - this.位置.x, z - this.位置.z);
      const 分数 = 距车 + (Number(车.speed) > 1 ? 0 : 200);
      if (分数 < 最佳距) { 最佳距 = 分数; 最佳 = 车; }
    }
    if (!最佳 || 最佳距 > 250) return false;
    最佳.预约 = { 目标: { x: this.位置.x, z: this.位置.z }, 阶段: '前往' };
    const 槽 = Number(最佳.slot);
    会话.车槽 = Number.isInteger(槽) ? 槽 : -1;
    会话.状态 = '在途';
    会话.距离米 = 最佳距;
    会话.上次距离 = Number.POSITIVE_INFINITY;
    会话.缩短毫秒 = 0;
    return true;
  }

  private 清除预约(): void {
    const 会话 = this.叫车会话;
    if (!会话 || 会话.车槽 < 0) return;
    const 车表 = this.取交通系统()?.cars;
    if (!Array.isArray(车表)) return;
    const 车 = 车表.map(项 => 项 as Record<string, unknown>).find(项 => Number(项.slot) === 会话.车槽);
    if (车) 车.预约 = null;
  }

  private 取消会话(原因键: string): void {
    if (!this.叫车会话) return;
    this.清除预约();
    this.叫车会话 = null;
    this.停止叫车定时();
    this.停止到达监护();
    this.出行状态 = 取文本(原因键);
    if (this.可见() && this.页面栈.当前().应用 === 'travel') this.渲染();
  }

  private 启动到达监护(): void {
    if (this.到达监护定时) return;
    this.到达监护定时 = window.setInterval(() => this.推进到达监护(), 1000);
  }

  private 停止到达监护(): void {
    if (!this.到达监护定时) return;
    window.clearInterval(this.到达监护定时);
    this.到达监护定时 = 0;
  }

  private 推进到达监护(): void {
    const 会话 = this.叫车会话;
    if (!会话 || 会话.状态 !== '到达') { this.停止到达监护(); return; }
    if (Date.now() - 会话.到达时刻 >= 60000) { this.取消会话('手机.出行.已超时'); return; }
    if (Math.hypot(this.位置.x - 会话.上车点.x, this.位置.z - 会话.上车点.z) > 80) { this.取消会话('手机.出行.已离开'); return; }
    const 车表 = this.取交通系统()?.cars;
    const 车 = Array.isArray(车表) ? 车表.map(项 => 项 as Record<string, unknown>).find(项 => Number(项.slot) === 会话.车槽) : undefined;
    if (!车 || !车.edge) { this.取消会话('手机.出行.车辆离开'); return; }
  }

  private 启动叫车定时(): void {
    if (this.叫车定时) return;
    this.叫车定时 = window.setInterval(() => this.推进叫车(), 400);
  }

  private 停止叫车定时(): void {
    if (this.叫车会话 && this.叫车会话.状态 !== '到达') this.清除预约();
    if (!this.叫车定时) return;
    window.clearInterval(this.叫车定时);
    this.叫车定时 = 0;
  }

  private 推进叫车(): void {
    const 会话 = this.叫车会话;
    if (!会话) { this.停止叫车定时(); return; }
    会话.剩余毫秒 = Math.max(0, 会话.剩余毫秒 - 400);
    const 车表预 = this.取交通系统()?.cars;
    const 预约车 = Array.isArray(车表预) && 会话.车槽 >= 0 ? 车表预.map(项 => 项 as Record<string, unknown>).find(项 => Number(项.slot) === 会话.车槽) : undefined;
    const 预约态预 = (预约车?.预约 ?? null) as Record<string, unknown> | null;
    const 现目标 = 预约态预 && typeof 预约态预.目标 === 'object' && 预约态预.目标 ? (预约态预.目标 as Record<string, unknown>) : null;
    if (预约态预 && 现目标 && Number.isFinite(Number(现目标.x)) && Math.hypot(Number(现目标.x) - this.位置.x, Number(现目标.z) - this.位置.z) > 15) {
      现目标.x = this.位置.x;
      现目标.z = this.位置.z;
      会话.上车点 = { x: this.位置.x, z: this.位置.z };
      预约态预.路线 = null;
      预约态预.调度毫秒 = null;
    }
    if (会话.状态 === '派车') {
      会话.搜索次数 += 1;
      if (!this.查找来车() && 会话.搜索次数 >= 3) {
        会话.状态 = '无车';
        this.停止叫车定时();
      }
    }
    const 车表 = this.取交通系统()?.cars;
    const 车 = Array.isArray(车表) ? 车表.map(项 => 项 as Record<string, unknown>).find(项 => Number(项.slot) === 会话.车槽) : undefined;
    const 预约态 = (车?.预约 ?? null) as Record<string, unknown> | null;
    if (车 && 车.edge) {
      const 距离 = Math.hypot(Number(车.x) - this.位置.x, Number(车.z) - this.位置.z);
      if (Number.isFinite(距离)) {
        if (会话.状态 === '在途' && 距离 < 会话.上次距离 - 0.5) 会话.缩短毫秒 = 0;
        else if (会话.状态 === '在途' && !预约态?.停等) 会话.缩短毫秒 += 400;
        会话.上次距离 = 会话.距离米;
        会话.距离米 = 距离;
      }
      if (会话.状态 === '在途' && (会话.距离米 <= 12 || (预约态?.阶段 === '停车' && Number(车.speed) < 1 && 会话.距离米 <= 30))) { 会话.状态 = '到达'; 会话.到达时刻 = Date.now(); this.启动到达监护(); }
      if (会话.状态 === '在途' && (会话.剩余毫秒 <= 0 || 会话.缩短毫秒 > 45000)) 会话.状态 = '失败';
    } else if (会话.状态 === '在途') {
      会话.状态 = '失败';
    }
    if (会话.状态 === '失败' && 会话.剩余毫秒 > 0) { this.清除预约(); if (会话.车槽 >= 0) { 会话.排除车槽 = [...new Set([...会话.排除车槽, 会话.车槽])].slice(-8); 会话.排除时刻[会话.车槽] = Date.now(); } 会话.状态 = '派车'; 会话.车槽 = -1; 会话.缩短毫秒 = 0; 会话.上次距离 = Number.POSITIVE_INFINITY; this.查找来车(); }
    if (会话.状态 === '到达') this.停止叫车定时();
    else if (会话.剩余毫秒 <= 0) { this.取消会话('手机.出行.派车失败'); return; }
    if (this.可见()) this.渲染();
  }

  private 结算行程(跳过: boolean): void {
    const 会话 = this.叫车会话;
    if (!会话 || 会话.状态 !== '到达') return;
    this.清除预约();
    const 服务 = 取出行服务(会话.服务);
    const 实付下限 = 会话.车费 + (跳过 ? 会话.跳过费 : 0);
    const 费用 = Math.min(200000, Math.ceil(实付下限 * (1.1 + 会话.付费尝试 * 2) / 5) * 5);
    const 世界 = this.取世界客户端() as (世界接口 & { 发送动作?: (动作: string, 参数?: Record<string, unknown>) => void }) | undefined;
    if (typeof 世界?.发送动作 !== 'function') {
      this.出行状态 = 取文本('手机.出行.离线');
      this.渲染();
      return;
    }
    const 发送动作 = 世界.发送动作.bind(世界);
    this.出行状态 = 取文本('手机.出行.等待服务端');
    this.渲染();
    const 令牌 = 会话;
    window.setTimeout(() => {
      if (this.叫车会话 !== 令牌 || this.叫车会话?.状态 !== '到达') return;
      发送动作('ride:pay', { 服务: 会话.服务, 金额: 费用, 目的地id: 会话.目的地id, 跳过, 渠道: 服务.渠道 });
    }, 260);
  }

  private 渲染社交(_创建按钮: (文本: string, 动作: () => void, 类名?: string) => HTMLButtonElement, body: HTMLElement): void {
    const 页签 = 建节点('div', 'phone-segment phone-social-tabs');
    页签.setAttribute('role', 'tablist');
    for (const [键, 文案键] of [['动态', '手机.社交.动态'], ['视频', '手机.社交.视频']] as const) {
      const 按钮 = 界面按钮(取文本(文案键), () => {
        this.社交页签 = 键;
        this.渲染();
      }, 'phone-segment-item');
      按钮.dataset.socialTab = 键;
      按钮.setAttribute('aria-selected', String(this.社交页签 === 键));
      页签.appendChild(按钮);
    }
    body.appendChild(页签);
    if (this.社交状态) body.appendChild(建节点('p', 'phone-share-status', this.社交状态));
    if (this.社交页签 === '视频') {
      this.渲染短视频(body);
      return;
    }
    const 动态列表 = 社交动态列表();
    const 列表 = 建节点('div', 'phone-social-feed');
    列表.dataset.socialCount = String(动态列表.length);
    列表.dataset.socialContacts = String(this.社交联系人.length);
    for (const 动态 of 动态列表) {
      const 卡片 = 建节点('article', 'phone-social-post');
      卡片.dataset.socialPost = 动态.编号;
      const 头部 = 建节点('header', 'phone-social-head');
      头部.append(
        建节点('strong', '', 取文本或(动态.作者键, 动态.作者键)),
        建节点('span', 'phone-social-handle', 动态.句柄),
        建节点('small', '', 时间日期(动态.时间))
      );
      卡片.appendChild(头部);
      卡片.appendChild(建节点('p', 'phone-social-body', 取文本或(动态.正文键, 动态.正文键)));
      if (动态.话题.length) 卡片.appendChild(建节点('p', 'phone-social-tags', 动态.话题.join('  ')));
      const 互动 = 建节点('div', 'phone-social-meta');
      互动.append(
        建节点('span', 'phone-social-likes', `♡ ${动态.点赞基数 >= 1000 ? `${(动态.点赞基数 / 1000).toFixed(1)}K` : String(动态.点赞基数)}`),
        建节点('span', 'phone-social-comments', `💬 ${动态.评论键.length}`)
      );
      卡片.appendChild(互动);
      for (const 评论键 of 动态.评论键.slice(0, 2)) {
        卡片.appendChild(建节点('small', 'phone-social-comment', 取文本或(评论键, 评论键)));
      }
      const 动作 = 建节点('div', 'phone-social-actions');
      if (动态.联系人) {
        const 已加 = this.社交联系人.some(项 => 项.编号 === 动态.联系人?.编号);
        const 加 = 界面按钮(取文本(已加 ? '手机.社交.已是联系人' : '手机.社交.加联系人'), () => this.添加社交联系人(动态), 'phone-social-contact');
        加.dataset.socialContact = 动态.联系人.编号;
        加.disabled = 已加;
        动作.appendChild(加);
      }
      if (动态.活动) {
        const 标 = 界面按钮(取文本('手机.社交.标注活动'), () => this.标注地点(动态.活动 as string, 取文本或(动态.地点键, 动态.地点键)), 'phone-social-mark');
        标.dataset.socialMark = 动态.活动;
        动作.appendChild(标);
      }
      if (动作.children.length) 卡片.appendChild(动作);
      列表.appendChild(卡片);
    }
    body.appendChild(列表);
    if (this.社交联系人.length) {
      const 联系人区 = 建节点('section', 'phone-social-contacts');
      联系人区.appendChild(建节点('h4', '', 取文本('手机.社交.联系人列表')));
      for (const 联系人 of this.社交联系人.slice(0, 8)) {
        联系人区.appendChild(建节点('p', '', `${取文本或(联系人.名称键, 联系人.名称键)} · ${联系人.句柄}`));
      }
      body.appendChild(联系人区);
    }
  }

  private 添加社交联系人(动态: 社交动态): void {
    if (!动态.联系人) return;
    this.社交联系人 = 追加社交联系人(this.社交联系人, { 编号: 动态.联系人.编号, 名称键: 动态.联系人.名称键, 句柄: 动态.句柄, 时间: Date.now() });
    this.保存偏好();
    this.社交状态 = 取文本('手机.社交.已加联系人').split('{名称}').join(取文本或(动态.联系人.名称键, 动态.联系人.名称键));
    this.渲染();
  }

  private 标注地点(地点id: string, 名称: string): void {
    const 目的地 = 目的地注册表.find(项 => 项.id === 地点id);
    if (!目的地) return;
    if (this.自定义标记.length >= 自定义标记上限) {
      this.社交状态 = 取文本('手机.地图.标记已满');
      this.渲染();
      return;
    }
    this.自定义标记 = 新增标记(this.自定义标记, { 编号: `mark-${Date.now()}`, 名称, x: 目的地.x, z: 目的地.z, 时间: Date.now() });
    this.保存偏好();
    const 提示 = 取文本('手机.社交.已标注').split('{名称}').join(名称);
    this.社交状态 = 提示;
    this.情报状态 = 提示;
    this.渲染();
  }

  private 渲染天气(body: HTMLElement): void {
    const 世界 = (window as unknown as { __leonidaWorld?: { 快照?: { room?: { 区域天气?: unknown } } } }).__leonidaWorld;
    const 快照 = 解析天气快照(世界?.快照?.room?.区域天气);
    const 相机区域 = (globalThis as unknown as { __game?: { 区域天气?: { 相机区域?: unknown } } }).__game?.区域天气?.相机区域;
    const 展示 = 天气展示(快照, this.位置, typeof 相机区域 === 'string' ? 相机区域 : undefined);
    const 区 = 建节点('section', 'phone-weather');
    if (!展示) {
      区.dataset.weatherState = '离线';
      区.append(
        建节点('h3', 'phone-weather-city', 取文本('手机.天气.离线')),
        建节点('p', 'phone-empty-hint', 取文本('手机.天气.等待'))
      );
      body.appendChild(区);
      return;
    }
    区.dataset.weatherState = '就绪';
    区.dataset.weatherCurrent = 展示.当前天气;
    区.dataset.weatherNext = 展示.次日天气;
    区.dataset.weatherHigh = String(展示.最高温);
    区.dataset.weatherLow = String(展示.最低温);
    区.dataset.weatherHumidity = String(展示.湿度);
    区.dataset.weatherRain = String(展示.降水概率);
    const 当前 = 建节点('div', 'phone-weather-now');
    当前.dataset.weatherNow = 展示.当前天气;
    当前.append(
      建节点('strong', '', 取文本(天气文案键(展示.当前天气))),
      建节点('span', 'phone-weather-temp', `${展示.最高温}° / ${展示.最低温}°`),
      建节点('small', 'phone-weather-place', 取文本或(展示.区域键, 展示.区域键))
    );
    区.appendChild(当前);
    const 指标 = 建节点('dl', 'phone-weather-metrics');
    for (const [标签键, 值] of [
      ['手机.天气.湿度', `${展示.湿度}%`],
      ['手机.天气.风', `${展示.风速} m/s · ${展示.风向度}°`],
      ['手机.天气.降水', `${展示.降水概率}%`]
    ] as const) {
      const 行 = 建节点('div', 'phone-weather-metric');
      行.append(建节点('dt', '', 取文本(标签键)), 建节点('dd', '', 值));
      指标.appendChild(行);
    }
    区.appendChild(指标);
    const 预报 = 建节点('div', 'phone-weather-forecast');
    预报.dataset.weatherForecast = 展示.次日天气;
    预报.append(
      建节点('h4', '', 取文本('手机.天气.次日')),
      建节点('p', 'phone-weather-tomorrow', `${取文本(天气文案键(展示.次日天气))} · ${取文本('手机.天气.降水')} ${展示.次日降水概率}%`),
      建节点('small', '', 取文本('手机.天气.次日说明'))
    );
    if (展示.飓风) 预报.appendChild(建节点('p', 'phone-weather-hurricane', 取文本('手机.天气.飓风')));
    区.appendChild(预报);
    if (this.情报状态) 区.appendChild(建节点('p', 'phone-share-status', this.情报状态));
    const 刷新 = 界面按钮(取文本('手机.天气.刷新'), () => { this.情报状态 = ''; this.渲染(); }, 'phone-weather-refresh');
    刷新.dataset.weatherRefresh = '1';
    区.appendChild(刷新);
    body.appendChild(区);
  }

  private 渲染公告(页面: 手机页面, _创建按钮: (文本: string, 动作: () => void, 类名?: string) => HTMLButtonElement, body: HTMLElement): void {
    const 详情 = 页面.参数 ? 公告表.find(项 => 项.编号 === 页面.参数) : undefined;
    if (详情) {
      const 区 = 建节点('section', 'phone-bulletin-detail');
      区.dataset.bulletinDetail = 详情.编号;
      区.append(
        建节点('h3', '', 取文本或(详情.标题键, 详情.标题键)),
        建节点('small', 'phone-bulletin-source', 取文本或(详情.来源键, 详情.来源键)),
        建节点('p', '', 取文本或(详情.正文键, 详情.正文键))
      );
      if (详情.地点id) {
        const 标 = _创建按钮(取文本('手机.公告.标注'), () => this.标注地点(详情.地点id as string, 取文本或(详情.标题键, 详情.标题键)), 'phone-bulletin-mark');
        标.dataset.bulletinMark = 详情.编号;
        标.appendChild(建节点('span', 'phone-bulletin-marker', ''));
        区.appendChild(标);
      }
      if (this.情报状态) 区.appendChild(建节点('p', 'phone-share-status', this.情报状态));
      body.appendChild(区);
      return;
    }
    const 筛选条 = 建节点('div', 'phone-segment phone-bulletin-filters');
    for (const 类别 of ['全部', ...公告类别表.map(项 => 项.类别)] as const) {
      const 标题键 = 类别 === '全部' ? '手机.公告.类别.全部' : (公告类别表.find(项 => 项.类别 === 类别)?.标题键 ?? 类别);
      const 按钮 = _创建按钮(取文本(标题键), () => {
        this.公告类别 = 类别 as typeof this.公告类别;
        this.渲染();
      }, 'phone-segment-item');
      按钮.dataset.bulletinCategory = 类别;
      按钮.setAttribute('aria-pressed', String(this.公告类别 === 类别));
      筛选条.appendChild(按钮);
    }
    body.appendChild(筛选条);
    const 列表 = 筛选公告(公告表, this.公告类别);
    const 区 = 建节点('div', 'phone-bulletin-list');
    区.dataset.bulletinCount = String(列表.length);
    for (const 条目 of 列表) {
      const 卡 = _创建按钮('', () => this.打开应用('bulletin', 条目.编号), 'phone-bulletin-row');
      卡.dataset.bulletin = 条目.编号;
      卡.append(
        建节点('strong', '', 取文本或(条目.标题键, 条目.标题键)),
        建节点('span', '', 取文本或(条目.来源键, 条目.来源键)),
        建节点('small', '', this.公告已读.includes(条目.编号) ? 取文本('手机.公告.已读') : 取文本(公告类别表.find(项 => 项.类别 === 条目.类别)?.标题键 ?? 条目.类别))
      );
      区.appendChild(卡);
    }
    body.appendChild(区);
  }

  private 渲染杂志(页面: 手机页面, _创建按钮: (文本: string, 动作: () => void, 类名?: string) => HTMLButtonElement, body: HTMLElement): void {
    const [期号id, 文章id] = (页面.参数 ?? '').split('/');
    const 期号 = 期号id ? 取杂志期号(期号id) : undefined;
    if (期号) {
      const 文章 = 文章id ? 期号.目录.find(项 => 项.编号 === 文章id) : undefined;
      if (文章) {
        const 区 = 建节点('section', 'phone-magazine-article');
        区.dataset.magazineArticle = 文章.编号;
        区.append(
          建节点('h3', '', 取文本或(文章.标题键, 文章.标题键)),
          建节点('small', '', `${取文本或(期号.名称键, 期号.名称键)} · ${期号.期号}`),
          建节点('p', '', 取文本或(文章.正文键, 文章.正文键))
        );
        if (文章.情报) {
          const 情报 = 建节点('div', 'phone-magazine-intel');
          情报.dataset.magazineIntel = 文章.情报.地点id ?? 文章.情报.电台id ?? '';
          情报.append(建节点('strong', '', 取文本('手机.杂志.情报')), 建节点('p', '', 取文本或(文章.情报.标题键, 文章.情报.标题键)));
          if (文章.情报.地点id) {
            const 标 = _创建按钮(取文本('手机.杂志.标注'), () => this.标注地点(文章.情报?.地点id as string, 取文本或(文章.情报?.标题键 ?? '', '')), 'phone-magazine-mark');
            标.dataset.magazineMark = 文章.情报.地点id;
            情报.appendChild(标);
          } else if (文章.情报.电台id) {
            情报.appendChild(建节点('small', 'phone-magazine-radio', 取文本('手机.杂志.调频').split('{台}').join(取文本(电台表.find(台 => 台.id === 文章.情报?.电台id)?.台标键 ?? ''))));
          }
          区.appendChild(情报);
        }
        if (this.情报状态) 区.appendChild(建节点('p', 'phone-share-status', this.情报状态));
        body.appendChild(区);
        return;
      }
      const 目录 = 建节点('div', 'phone-magazine-toc');
      目录.dataset.magazineIssue = 期号.编号;
      目录.appendChild(建节点('h3', '', 取文本或(期号.名称键, 期号.名称键)));
      for (const 项 of 期号.目录) {
        const 按钮 = _创建按钮(取文本或(项.标题键, 项.标题键), () => this.打开应用('magazine', `${期号.编号}/${项.编号}`), 'phone-magazine-toc-row');
        按钮.dataset.magazineToc = 项.编号;
        目录.appendChild(按钮);
      }
      body.appendChild(目录);
      return;
    }
    const 区 = 建节点('div', 'phone-magazine-covers');
    区.dataset.magazineCount = String(杂志期号表.length);
    for (const 期 of 杂志期号表) {
      const 封面 = _创建按钮('', () => this.打开应用('magazine', 期.编号), 'phone-magazine-cover');
      封面.dataset.magazineCover = 期.编号;
      封面.style.setProperty('--phone-magazine-hue', String(期.封面色相));
      封面.append(
        建节点('strong', '', 取文本或(期.名称键, 期.名称键)),
        建节点('span', '', 期.期号),
        建节点('small', '', 期.目录.map(项 => 取文本或(项.标题键, 项.标题键)).join(' · '))
      );
      区.appendChild(封面);
    }
    body.appendChild(区);
  }

  private 渲染WAiNK(_创建按钮: (文本: string, 动作: () => void, 类名?: string) => HTMLButtonElement, body: HTMLElement): void {
    const 区 = 建节点('section', 'phone-waink');
    const 候选表 = this.取扫车候选();
    const 车库 = this.取车库();
    const 已登记 = new Set((车库?.车位 ?? []).filter(项 => 项.已装追踪器).map(项 => 项.载具id));
    const 结果 = 扫车结果表(候选表, 已登记);
    区.dataset.wainkScan = String(结果.length);
    区.dataset.wainkPosters = String(this.海报扫描.length);
    区.appendChild(建节点('h3', 'phone-waink-brand', 取文本('手机.WAiNK')));
    区.appendChild(建节点('p', 'phone-waink-hint', 取文本('手机.WAiNK.说明')));
    if (!结果.length) {
      区.appendChild(建节点('p', 'phone-empty-hint', 取文本('手机.WAiNK.无车')));
    }
    for (const 项 of 结果) {
      const 卡 = 建节点('article', 'phone-waink-car');
      卡.dataset.wainkCar = 项.编号;
      卡.dataset.wainkModel = 项.型号;
      卡.append(
        建节点('strong', '', 取文本或(项.车种键, 项.型号)),
        建节点('span', '', `${取文本('手机.WAiNK.锁')} ${取文本(项.锁 === '已锁' ? '手机.WAiNK.已锁' : '手机.WAiNK.未锁')}`),
        建节点('span', '', `${取文本('手机.WAiNK.追踪器')} ${取文本(项.追踪器 ? '手机.WAiNK.有追踪器' : '手机.WAiNK.无追踪器')}`),
        建节点('span', '', `${取文本('手机.WAiNK.售价')} ${金额文本(项.售价)}`),
        建节点('span', '', `${取文本('手机.WAiNK.登记费')} ${金额文本(项.登记费)}`),
        建节点('small', '', `${Math.round(项.距离米)} m`)
      );
      区.appendChild(卡);
    }
    const 车库区 = 建节点('section', 'phone-waink-garage');
    if (车库 && 车库.车位.length) {
      车库区.appendChild(建节点('h4', '', 取文本('手机.WAiNK.我的车库')));
      for (const 车 of 车库.车位.slice(0, 6)) {
        const 行 = 建节点('div', 'phone-waink-garage-row');
        行.dataset.wainkGarage = 车.载具id;
        行.append(
          建节点('span', '', `${车.车型名} · ${取文本(车.已装追踪器 ? '手机.WAiNK.有追踪器' : '手机.WAiNK.无追踪器')}`),
          建节点('small', '', `${取文本('手机.WAiNK.登记费')} ${金额文本(车.登记费)}`)
        );
        if (!车.已装追踪器) {
          const 登记 = 界面按钮(取文本('手机.WAiNK.登记'), () => this.登记载具(车.载具id), 'phone-waink-register');
          登记.dataset.wainkRegister = 车.载具id;
          行.appendChild(登记);
        }
        车库区.appendChild(行);
      }
    } else {
      车库区.appendChild(建节点('p', 'phone-empty-hint', 取文本('手机.WAiNK.车库空')));
    }
    区.appendChild(车库区);
    const 海报区 = 建节点('div', 'phone-waink-posters');
    海报区.appendChild(建节点('h4', '', 取文本('手机.WAiNK.海报')));
    for (const 点 of 海报扫描点表) {
      const 已 = this.海报扫描.includes(点.编号);
      const 扫 = 界面按钮(`${取文本或(点.名称键, 点.名称键)} · ${取文本(已 ? '手机.WAiNK.已扫描' : '手机.WAiNK.扫描')}`, () => this.扫描海报点(点.编号), 'phone-waink-poster');
      扫.dataset.wainkPoster = 点.编号;
      扫.disabled = 已;
      海报区.appendChild(扫);
    }
    区.appendChild(海报区);
    const 刷新 = 界面按钮(取文本('手机.WAiNK.刷新'), () => { this.情报状态 = ''; this.渲染(); }, 'phone-waink-refresh');
    刷新.dataset.wainkRefresh = '1';
    区.appendChild(刷新);
    if (this.情报状态) 区.appendChild(建节点('p', 'phone-share-status', this.情报状态));
    body.appendChild(区);
  }

  private 取扫车候选(): 扫车候选[] {
    const 交通 = this.取交通系统();
    const 直接 = typeof 交通?.取可接管车辆 === 'function' ? 交通.取可接管车辆(this.位置) : [];
    const 列表 = Array.isArray(直接) ? [...直接 as 扫车候选[]] : [];
    const 车表 = Array.isArray(交通?.cars) ? 交通.cars as Array<Record<string, unknown>> : [];
    for (const 车 of 车表) {
      if (!车 || typeof 车 !== 'object' || !车.edge) continue;
      const x = Number(车.x);
      const z = Number(车.z);
      if (!Number.isFinite(x) || !Number.isFinite(z)) continue;
      const 距离 = Math.hypot(x - this.位置.x, z - this.位置.z);
      if (距离 > 250) continue;
      const 编号 = `traffic:${Number(车.slot)}`;
      if (列表.some(项 => 项.id === 编号)) continue;
      列表.push({ id: 编号, x, z, 有司机: 车.已下车 !== true, 行驶中: Number(车.speed) > 1, 型号: typeof 车.bodyType === 'string' ? 车.bodyType : 'sedan', 距离 });
    }
    return 列表;
  }

  private 取车库(): { 现金: number; 上限: number; 车位: Array<{ 载具id: string; 车型名: string; 车种: string; 状态: string; 状态文本: string; 改装摘要: string; 已投保: boolean; 已装追踪器: boolean; 售价: number; 登记费: number }> } | null {
    const 世界 = this.取世界客户端() as (世界接口 & { 车库快照?: () => unknown }) | undefined;
    const 原始 = 世界?.车库快照?.();
    if (!原始 || typeof 原始 !== 'object') return null;
     return 原始 as { 现金: number; 上限: number; 车位: Array<{ 载具id: string; 车型名: string; 车种: string; 状态: string; 状态文本: string; 改装摘要: string; 已投保: boolean; 已装追踪器: boolean; 售价: number; 登记费: number }> };
  }

  private 登记载具(载具id: string): void {
    const 世界 = this.取世界客户端() as (世界接口 & { 登记载具?: (id: string) => boolean }) | undefined;
    const 成功 = 世界?.登记载具?.(载具id) === true;
    this.情报状态 = 取文本(成功 ? '手机.WAiNK.登记已提交' : '手机.WAiNK.登记失败');
    this.渲染();
  }

  private 扫描海报点(编号: string): void {
    const 结果 = 扫描海报(this.海报扫描, 编号);
    if (!结果.ok) {
      this.情报状态 = 取文本('手机.WAiNK.扫描失败');
      this.渲染();
      return;
    }
    this.海报扫描 = [...结果.已扫描];
    this.保存偏好();
    const 台 = 电台表.find(项 => 项.id === 结果.电台id);
    this.情报状态 = 取文本('手机.WAiNK.解锁').split('{台}').join(台 ? 取文本(台.台标键) : '');
    this.渲染();
  }

  private 渲染镜头(_创建按钮: (文本: string, 动作: () => void) => HTMLButtonElement, body: HTMLElement): void {
    const 设置 = this.镜头设置值;
    const 预览 = 建节点('div', 'phone-lens-preview');
    预览.dataset.lensFilter = 设置.滤镜;
    预览.dataset.lensZoom = String(设置.变焦);
    预览.dataset.lensSelfie = String(设置.前置);
    预览.style.filter = 滤镜样式(设置.滤镜);
    if (设置.网格) 预览.classList.add('phone-lens-grid');
    if (设置.前置) 预览.classList.add('phone-lens-front');
    预览.setAttribute('role', 'img');
    预览.setAttribute('aria-label', 取文本('手机.镜头.预览'));
    const 变焦标签 = 建节点('span', 'phone-lens-zoom', 取文本('手机.镜头.变焦档').split('{倍}').join(String(设置.变焦)));
    变焦标签.dataset.lensZoomLabel = String(设置.变焦);
    const 滤镜标签 = 建节点('span', 'phone-lens-filter', 取文本(取滤镜(设置.滤镜).名称键));
    滤镜标签.dataset.lensFilterLabel = 设置.滤镜;
    预览.append(变焦标签, 滤镜标签);
    if (设置.前置) {
      const 姿势 = 自拍姿势表.find(项 => 项.编号 === 设置.姿势) ?? 自拍姿势表[0];
      const 姿势标签 = 建节点('span', 'phone-lens-pose', 取文本(姿势.名称键));
      姿势标签.dataset.lensPose = 姿势.编号;
      预览.appendChild(姿势标签);
    }
    const 水印品牌 = 取应用品牌('camera');
    if (水印品牌) {
      const 水印 = 建应用图标(水印品牌);
      水印.classList.add('phone-lens-watermark');
      预览.appendChild(水印);
    }
    body.appendChild(预览);
    const 开关行 = 建节点('div', 'phone-segment');
    const 翻转 = 界面按钮(取文本(设置.前置 ? '手机.镜头.前置' : '手机.镜头.后置'), () => {
      this.镜头设置值 = { ...设置, 前置: !设置.前置 };
      this.保存偏好();
      this.通知自拍();
      this.渲染();
    }, 'phone-segment-item');
    翻转.dataset.lensFlip = '1';
    翻转.setAttribute('aria-pressed', String(设置.前置));
    开关行.appendChild(翻转);
    for (const 倍 of 镜头变焦档位) {
      const 按钮 = 界面按钮(取文本('手机.镜头.变焦档').split('{倍}').join(String(倍)), () => {
        this.镜头设置值 = { ...设置, 变焦: 倍 };
        this.保存偏好();
        this.渲染();
      }, 'phone-segment-item');
      按钮.dataset.lensZoom = String(倍);
      按钮.setAttribute('aria-selected', String(倍 === 设置.变焦));
      开关行.appendChild(按钮);
    }
    const 网格 = 界面按钮(取文本('手机.镜头.网格'), () => {
      this.镜头设置值 = { ...设置, 网格: !设置.网格 };
      this.保存偏好();
      this.渲染();
    }, 'phone-segment-item');
    网格.dataset.lensGrid = '1';
    网格.setAttribute('aria-pressed', String(设置.网格));
    开关行.appendChild(网格);
    body.appendChild(开关行);
    if (设置.前置) {
      const 姿势行 = 建节点('div', 'phone-segment phone-selfie-poses');
      for (const 姿势 of 自拍姿势表) {
        const 按钮 = 界面按钮(取文本(姿势.名称键), () => {
          this.镜头设置值 = { ...设置, 姿势: 姿势.编号 };
          this.保存偏好();
          this.通知自拍();
          this.渲染();
        }, 'phone-segment-item');
        按钮.dataset.lensPose = 姿势.编号;
        按钮.setAttribute('aria-selected', String(姿势.编号 === 设置.姿势));
        姿势行.appendChild(按钮);
      }
      body.appendChild(姿势行);
    }
    const 滤镜行 = 建节点('div', 'phone-segment phone-lens-filters');
    for (const 滤镜 of 镜头滤镜表) {
      const 按钮 = 界面按钮(取文本(滤镜.名称键), () => {
        this.镜头设置值 = { ...设置, 滤镜: 滤镜.编号 };
        this.保存偏好();
        this.渲染();
      }, 'phone-segment-item');
      按钮.dataset.lensFilter = 滤镜.编号;
      按钮.setAttribute('aria-selected', String(滤镜.编号 === 设置.滤镜));
      滤镜行.appendChild(按钮);
    }
    body.appendChild(滤镜行);
    const 定时行 = 建节点('div', 'phone-segment');
    for (const 秒 of [0, 3, 10]) {
      const 按钮 = 界面按钮(秒 === 0 ? 取文本('手机.镜头.关闭定时') : 取文本('手机.镜头.定时').split('{秒}').join(String(秒)), () => {
        this.镜头设置值 = { ...设置, 定时秒: 秒 };
        this.保存偏好();
        this.渲染();
      }, 'phone-segment-item');
      按钮.dataset.lensTimer = String(秒);
      按钮.setAttribute('aria-selected', String(秒 === 设置.定时秒));
      定时行.appendChild(按钮);
    }
    body.appendChild(定时行);
    const 有画布 = !!document.querySelector('#canvas-container canvas');
    const 相册已满 = this.截图.length >= 相册容量;
    const 拍 = 界面按钮(取文本('手机.拍照'), () => {
      const 延迟 = 设置.定时秒 * 1000;
      if (延迟 > 0) window.setTimeout(() => this.拍摄照片(), 延迟);
      else this.拍摄照片();
    }, 'phone-lens-shutter');
    拍.dataset.phoneCapture = '1';
    拍.disabled = !有画布 || 相册已满;
    body.append(拍);
    const 相册 = 界面按钮(取文本('手机.镜头.打开相册'), () => this.打开应用('photos'), 'phone-lens-album');
    相册.dataset.lensAlbum = '1';
    body.append(相册);
    if (相册已满) body.appendChild(建节点('p', 'phone-share-status', 取文本('手机.相册.已满说明').split('{容量}').join(String(相册容量))));
    if (this.相册提示) body.appendChild(建节点('p', 'phone-share-status', this.相册提示));
    const 当前 = (window as { __game?: { cameraSystem?: { activePresetId?: string } } }).__game?.cameraSystem?.activePresetId || 'chase';
    const 预设区 = 建节点('section', 'phone-lens-presets');
    预设区.appendChild(建节点('h4', '', 取文本('手机.镜头.机位')));
    for (const 预设 of 镜头预设) {
      const 名称 = 取文本(`相机.${预设.id}`);
      const 显示名称 = 名称 === `相机.${预设.id}` ? 预设.name : 名称;
      const 按钮 = 界面按钮(`${显示名称}${预设.id === 当前 ? ' · ' + 取文本('手机.铃声.已选') : ''}`, () => {
        window.dispatchEvent(new CustomEvent('leonida:camera-set', { detail: 预设.id }));
        this.渲染();
      }, 'phone-lens-preset');
      按钮.dataset.cameraPreset = 预设.id;
      预设区.appendChild(按钮);
    }
    body.appendChild(预设区);
    body.dataset.phoneCameraCount = String(镜头预设.length);
    body.dataset.phoneFilterCount = String(镜头滤镜表.length);
    body.dataset.phoneZoomCount = String(镜头变焦档位.length);
  }

  private 通知自拍(): void {
    const 姿势 = 自拍姿势表.find(项 => 项.编号 === this.镜头设置值.姿势) ?? 自拍姿势表[0];
    window.dispatchEvent(new CustomEvent('leonida:camera-selfie', {
      detail: { 前置: this.镜头设置值.前置, 姿势: 姿势.编号, 动作键: 姿势.动作键, 变焦: this.镜头设置值.变焦, 滤镜: this.镜头设置值.滤镜 }
    }));
  }

  private 渲染相册(_创建按钮: (文本: string, 动作: () => void, 类名?: string) => HTMLButtonElement, body: HTMLElement): void {
    const 照片编号 = this.页面栈.当前().参数 || '';
    if (照片编号) { this.渲染照片详情(照片编号, body); return; }
    const 有画布 = !!document.querySelector('#canvas-container canvas');
    const 已满 = this.截图.length >= 相册容量;
    const 拍 = 界面按钮(取文本('手机.拍照'), () => this.拍摄照片(), 'phone-capture');
    拍.dataset.phoneCapture = '1';
    拍.disabled = !有画布 || 已满;
    body.appendChild(拍);
    if (this.分享状态) body.appendChild(建节点('p', 'phone-share-status', this.分享状态));
    if (this.相册错误) body.appendChild(建节点('p', 'phone-share-status', 取文本('手机.相册保存失败')));
    const 容量区 = 建节点('section', 'phone-album-capacity');
    容量区.dataset.phoneAlbumCount = String(this.截图.length);
    容量区.dataset.phoneAlbumCapacity = String(相册容量);
    容量区.dataset.phoneAlbumBytes = String(相册占用(this.截图));
    容量区.dataset.phoneAlbumLimit = String(相册总量上限);
    const 容量文字 = 取文本(相册容量文案键(this.截图.length)).split('{已用}').join(String(this.截图.length)).split('{容量}').join(String(相册容量));
    const 容量标题 = 建节点('strong', 'phone-album-count', 容量文字);
    容量标题.setAttribute('aria-live', 'polite');
    容量区.appendChild(容量标题);
    const 格子 = 建节点('div', 'phone-album-slots');
    格子.setAttribute('role', 'list');
    for (let 序号 = 0; 序号 < 相册容量; 序号++) {
      const 格 = 建节点('span', 'phone-album-slot');
      格.dataset.phoneAlbumSlot = String(序号 + 1);
      if (序号 < this.截图.length) 格.setAttribute('aria-current', 'true');
      格.setAttribute('aria-label', `${取文本('手机.相册.格')} ${序号 + 1}`);
      格子.appendChild(格);
    }
    容量区.appendChild(格子);
    body.appendChild(容量区);
    if (已满) body.appendChild(建节点('p', 'phone-share-status', 取文本('手机.相册.已满说明').split('{容量}').join(String(相册容量))));
    if (this.相册提示) body.appendChild(建节点('p', 'phone-share-status', this.相册提示));
    const 状态块 = this.建状态块(this.数据状态(this.截图.length), '手机.暂无照片', () => this.重连世界(), '手机.相册保存失败');
    if (状态块) body.appendChild(状态块);
    if (!this.截图.length) return;
    const 分段 = 建节点('div', 'phone-segment');
    for (const 方式 of ['地点', '时间'] as const) {
      const 按钮 = 界面按钮(取文本(`手机.相册.按${方式}`), () => {
        this.相册分组方式 = 方式;
        this.渲染();
      }, 'phone-segment-item');
      按钮.dataset.photoGroup = 方式;
      按钮.setAttribute('aria-selected', String(this.相册分组方式 === 方式));
      分段.appendChild(按钮);
    }
    body.appendChild(分段);
    const 分组 = this.相册分组方式 === '时间' ? 相册按日分组([...this.截图].map(项 => ({ ...项, 地点键: 项.地点键 || '地点.罪恶都市', x: 项.x ?? 0, z: 项.z ?? 0 }))) : 相册分组([...this.截图].map(项 => ({ ...项, 地点键: 项.地点键 || '地点.罪恶都市', x: 项.x ?? 0, z: 项.z ?? 0 })));
    for (const 组 of 分组) {
      const 区 = 建节点('section', 'phone-photo-group');
      区.dataset.photoGroup = 组.地点键;
      区.appendChild(建节点('h4', 'phone-photo-group-title', `${this.相册分组方式 === '时间' ? 组.地点键 : 取文本或(组.地点键, 组.地点键)} · ${组.条目.length}`));
      const 网格 = 建节点('div', 'phone-gallery');
      for (const 照片 of 组.条目) {
        const 图 = 建节点('figure', 'phone-photo');
        图.setAttribute('aria-label', 取文本或(照片.地点键 || '地点.罪恶都市', 照片.title));
        const 缩略 = 建相册图像(照片, '');
        const 打开 = 界面按钮(时间日期(照片.createdAt), () => this.打开应用('photos', 照片.id), 'phone-photo-open');
        打开.dataset.phonePhoto = 照片.id;
        const 删 = 界面按钮(取文本('删除'), () => this.删除照片(照片.id), 'phone-photo-delete');
        删.dataset.phonePhotoDelete = 照片.id;
        const 分 = 界面按钮(取文本('手机.分享'), () => this.分享照片到短信(照片), 'phone-photo-share');
        分.dataset.phonePhotoShare = 照片.id;
        图.append(缩略, 打开, 删, 分);
        网格.appendChild(图);
      }
      区.appendChild(网格);
      body.appendChild(区);
    }
  }

  private 渲染照片详情(编号: string, body: HTMLElement): void {
    const 照片 = this.截图.find(项 => 项.id === 编号);
    if (!照片) {
      body.appendChild(建节点('p', 'phone-empty-hint', 取文本('手机.照片缺失')));
      return;
    }
    const 区 = 建节点('section', 'phone-photo-detail');
    区.appendChild(建相册图像(照片, ''));
    区.appendChild(建节点('h3', 'phone-photo-title', 取文本或(照片.地点键 || '地点.罪恶都市', 照片.title)));
    区.appendChild(建节点('p', 'phone-photo-meta', `${时间日期(照片.createdAt)} · ${Math.round(照片.x ?? 0)}, ${Math.round(照片.z ?? 0)}`));
    if (照片.滤镜) 区.appendChild(建节点('p', 'phone-photo-meta', `${取文本('手机.镜头.滤镜')} · ${取文本(取滤镜(照片.滤镜).名称键)}`));
    if (照片.变焦) 区.appendChild(建节点('p', 'phone-photo-meta', 取文本('手机.镜头.变焦档').split('{倍}').join(String(照片.变焦))));
    if (照片.前置) {
      const 姿势 = 自拍姿势表.find(项 => 项.编号 === 照片.姿势);
      区.appendChild(建节点('p', 'phone-photo-meta', 取文本('手机.镜头.自拍').split('{姿势}').join(姿势 ? 取文本(姿势.名称键) : 取文本('手机.镜头.姿势.微笑'))));
    }
    const 删 = 界面按钮(取文本('删除'), () => this.删除照片(编号), 'phone-photo-delete');
    删.dataset.phonePhotoDelete = 编号;
    const 分 = 界面按钮(取文本('手机.分享'), () => this.分享照片到短信(照片), 'phone-photo-share');
    分.dataset.phonePhotoShare = 编号;
    const 回 = 界面按钮(取文本('手机.返回列表'), () => this.打开应用('photos'), 'phone-photo-back');
    区.append(删, 分, 回);
    body.appendChild(区);
  }

  private 拍摄照片(): void {
    const 画布 = document.querySelector<HTMLCanvasElement>('#canvas-container canvas');
    if (!画布) { this.相册错误 = true; this.相册提示 = ''; this.渲染(); return; }
    if (this.截图.length >= 相册容量) {
      this.相册提示 = 取文本('手机.相册.已满说明').split('{容量}').join(String(相册容量));
      this.渲染();
      return;
    }
    let 图片: string;
    try { 图片 = this.应用滤镜拍照(画布); } catch (错误) { 记录静默异常('手机', '截图失败', 错误); this.相册错误 = true; this.渲染(); return; }
    const 检查 = 相册可新增(this.截图, 图片.length);
    if (!检查.ok) {
      this.相册提示 = 检查.原因 === '单张过大' ? 取文本('手机.相册.单张过大') : 取文本('手机.相册.空间不足');
      this.渲染();
      return;
    }
    const 地点 = 最近地点(this.位置.x, this.位置.z);
    const 记录: 相册记录 = {
      id: crypto.randomUUID(),
      image: 图片,
      createdAt: Date.now(),
      title: 取文本('手机.木兰纪元'),
      地点键: 地点.键,
      x: this.位置.x,
      z: this.位置.z,
      滤镜: this.镜头设置值.滤镜,
      变焦: this.镜头设置值.变焦,
      ...(this.镜头设置值.前置 ? { 前置: true, 姿势: this.镜头设置值.姿势 } : {})
    };
    this.截图 = [记录, ...this.截图].slice(0, 相册容量);
    this.相册提示 = '';
    this.相册错误 = !this.保存相册();
    this.通知自拍();
    this.渲染();
  }

  private 应用滤镜拍照(画布: HTMLCanvasElement): string {
    const 宽 = 画布.width || 640;
    const 高 = 画布.height || 360;
    const 目标 = document.createElement('canvas');
    目标.width = 宽;
    目标.height = 高;
    const 上下文 = 目标.getContext('2d');
    if (!上下文) return 画布.toDataURL('image/jpeg', 0.82);
    const 倍 = Math.max(1, Math.min(5, Number(this.镜头设置值.变焦) || 1));
    const 裁宽 = Math.max(1, Math.floor(宽 / 倍));
    const 裁高 = Math.max(1, Math.floor(高 / 倍));
    const 起X = Math.floor((宽 - 裁宽) / 2);
    const 起Y = Math.floor((高 - 裁高) / 2);
    上下文.save();
    if (this.镜头设置值.前置) {
      上下文.translate(宽, 0);
      上下文.scale(-1, 1);
    }
    上下文.drawImage(画布, 起X, 起Y, 裁宽, 裁高, 0, 0, 宽, 高);
    上下文.restore();
    if (this.镜头设置值.滤镜 !== '原色') {
      const 参数 = 取滤镜(this.镜头设置值.滤镜).参数;
      const 像素 = 上下文.getImageData(0, 0, 宽, 高);
      const 数据 = 像素.data;
      for (let 序号 = 0; 序号 < 数据.length; 序号 += 4) {
        const 位置序号 = 序号 / 4;
        const x = ((位置序号 % 宽) / Math.max(1, 宽 - 1)) * 2 - 1;
        const y = (Math.floor(位置序号 / 宽) / Math.max(1, 高 - 1)) * 2 - 1;
        const 颜色 = 滤镜像素(参数, [数据[序号], 数据[序号 + 1], 数据[序号 + 2]], { x, y });
        数据[序号] = 颜色[0];
        数据[序号 + 1] = 颜色[1];
        数据[序号 + 2] = 颜色[2];
      }
      上下文.putImageData(像素, 0, 0);
    }
    return 目标.toDataURL('image/jpeg', 0.82);
  }

  private 删除照片(编号: string): void {
    this.截图 = this.截图.filter(项 => 项.id !== 编号);
    this.相册提示 = '';
    this.相册错误 = !this.保存相册();
    if (this.页面栈.当前().应用 === 'photos') this.渲染();
  }

  private 分享照片到短信(照片: 相册记录): void {
    this.短信.push({
      编号: `sms-photo-${照片.id}`,
      联系人键: '手机.短信.联系人.曼迪',
      正文键: '手机.短信.照片分享',
      参数: { 照片: 照片.id, 地点: 取文本或(照片.地点键 || '地点.罪恶都市', ''), 预览: 取文本('手机.短信.照片分享.预览') },
      时间: Date.now(),
      已读: true
    });
    if (this.短信.length > 80) this.短信.splice(0, this.短信.length - 80);
    this.保存短信();
    this.分享状态 = 取文本('手机.分享成功');
    if (this.页面栈.当前().应用 === 'photos') this.渲染();
  }


  private 数据状态(数量: number): 手机数据状态 {
    return 判定数据状态({ 已连接: this.银行在线, 数量 });
  }

  private 建状态块(状态: 手机数据状态, 空文案键: string, 重试?: () => void, 失败文案键?: string): HTMLElement | null {
    if (状态 === '就绪') return null;
    const 块 = document.createElement('div');
    块.className = `phone-empty phone-empty-${状态}`;
    块.dataset.phoneState = 状态;
    const 图标 = document.createElement('span');
    图标.className = 'phone-empty-icon';
    图标.setAttribute('aria-hidden', 'true');
    图标.textContent = 状态 === '加载中' ? '⋯' : 状态 === '失败' ? '!' : '○';
    const 文字 = document.createElement('p');
    文字.textContent = 状态 === '失败' && 失败文案键 ? 取文本或(失败文案键, 空文案键) : 取文本或(状态文案键(状态, 空文案键), 空文案键);
    const 提示 = document.createElement('span');
    提示.className = 'phone-empty-hint';
    提示.textContent = 取文本('手机.空状态提示');
    块.append(图标, 文字, 提示);
    if (状态 === '加载中') {
      const 骨架 = document.createElement('div');
      骨架.className = 'phone-skeleton';
      骨架.setAttribute('aria-hidden', 'true');
      for (let 条 = 0; 条 < 3; 条++) 骨架.appendChild(document.createElement('i'));
      块.appendChild(骨架);
    }
    if (重试 && 状态可重试(状态)) {
      const 按钮 = document.createElement('button');
      按钮.type = 'button';
      按钮.className = 'phone-retry';
      按钮.textContent = 取文本('手机.重试');
      按钮.addEventListener('click', 重试);
      块.appendChild(按钮);
    }
    return 块;
  }

  private 重连世界(): void {
    const 世界 = (window as { __leonidaWorld?: { 停止?: () => void; 启动?: () => void } }).__leonidaWorld;
    世界?.停止?.();
    世界?.启动?.();
    this.渲染();
  }

  private 保存相册(): boolean {
    return 写本地(手机存储.相册, JSON.stringify(this.截图));
  }

  private 渲染好友(_创建按钮: (文本: string, 动作: () => void, 类名?: string) => HTMLButtonElement, body: HTMLElement): void {
    this.请求好友();
    const 行 = this.建好友行数据();
    if (this.好友提示) body.appendChild(建节点('p', 'phone-share-status', this.好友提示));
    const 可见行 = 行.filter(项 => !项.已屏蔽);
    const 状态块 = this.建状态块(判定数据状态({ 已连接: this.银行在线, 数量: 行.length }), '好友.暂无', () => this.重连世界());
    if (状态块) body.appendChild(状态块);
    const 队伍区块 = this.建队伍区块(行);
    if (队伍区块) body.appendChild(队伍区块);
    if (!行.length) return;
    const 在线数 = 可见行.filter(项 => 项.在线).length;
    body.appendChild(建节点('p', 'phone-friend-summary', 取文本('手机.好友.摘要').split('{在线}').join(String(在线数)).split('{总数}').join(String(可见行.length))));
    const 列表 = 建节点('div', 'phone-friend-list');
    for (const 项 of 行) {
      const 行节点 = 建节点('div', `phone-friend${项.在线 ? ' online' : ''}${项.已屏蔽 ? ' blocked' : ''}`);
      行节点.dataset.playerId = 项.id;
      const 主 = 界面按钮('', () => this.打开应用('messages'), 'phone-friend-main');
      主.append(建节点('strong', '', 项.名称), 建节点('span', 'phone-friend-state', 取文本(项.在线 ? '在线' : '离线')));
      主.appendChild(建节点('span', 'phone-friend-region', 项.在线 ? `${取文本或(项.区域键, 项.区域键)}${项.距离米 >= 0 ? ` · ${项.距离米} m` : ''}` : ''));
      if (项.最近同玩分钟 !== null) 主.appendChild(建节点('span', 'phone-friend-coplay', 取文本('手机.好友.最近同玩').split('{分钟}').join(String(项.最近同玩分钟))));
      行节点.appendChild(主);
      const 操作 = 建节点('div', 'phone-friend-actions');
      const 邀请 = 界面按钮(取文本('手机.好友.邀请'), () => this.邀请好友(项), 'phone-friend-invite');
      邀请.dataset.friendInvite = 项.id;
      邀请.disabled = !项.在线 || 项.已屏蔽;
      操作.appendChild(邀请);
      const 屏蔽 = 界面按钮(取文本(项.已屏蔽 ? '手机.好友.取消屏蔽' : '手机.好友.屏蔽'), () => this.切换屏蔽(项.id), 'phone-friend-block');
      屏蔽.dataset.friendBlock = 项.id;
      屏蔽.setAttribute('aria-pressed', String(项.已屏蔽));
      操作.appendChild(屏蔽);
      行节点.appendChild(操作);
      列表.appendChild(行节点);
    }
    body.appendChild(列表);
  }

  private 渲染任务(_创建按钮: (文本: string, 动作: () => void) => HTMLButtonElement, body: HTMLElement): void {
    const missions = this.任务列表();
    const 状态块 = this.建状态块(this.数据状态(missions.length), '任务.暂无任务', () => this.重连世界());
    if (状态块) body.appendChild(状态块);
    if (!missions.length) return;
    const 筛选键: Array<'全部' | '进行中' | '可接' | '已完成'> = ['全部', '进行中', '可接', '已完成'];
    const 分段 = 建节点('div', 'phone-segment');
    for (const 键 of 筛选键) {
      const 按钮 = 界面按钮(取文本(`手机.任务.筛选.${键}`), () => {
        this.任务筛选 = 键;
        this.渲染();
      }, 'phone-segment-item');
      按钮.dataset.missionFilter = 键;
      按钮.setAttribute('aria-selected', String(this.任务筛选 === 键));
      分段.appendChild(按钮);
    }
    body.appendChild(分段);
    const 匹配 = (状态: string): boolean => this.任务筛选 === '全部'
      || (this.任务筛选 === '进行中' && 状态 === 'active')
      || (this.任务筛选 === '可接' && 状态 === 'available')
      || (this.任务筛选 === '已完成' && 状态 === 'completed');
    const 显示 = missions.filter(任务 => 匹配(任务.status));
    if (!显示.length) body.appendChild(建节点('p', 'phone-empty-hint', 取文本('手机.任务.筛选空')));
    for (const mission of 显示) {
      const card = document.createElement('article');
      card.className = `mission-entry${mission.status === 'active' ? ' active' : ''}${mission.status === 'completed' ? ' completed' : ''}`;
      card.dataset.missionId = mission.id;
      const head = document.createElement('div');
      head.className = 'mission-head';
      const title = document.createElement('span');
      title.className = 'mission-title';
      title.textContent = 取文本(mission.titleKey);
      const badges = document.createElement('span');
      badges.style.display = 'inline-flex';
      badges.style.gap = '6px';
      const typeBadge = document.createElement('span');
      typeBadge.className = 'mission-badge';
      typeBadge.textContent = 取文本(任务类型键(mission.类型));
      const statusBadge = document.createElement('span');
      statusBadge.className = `mission-badge ${mission.status}`;
      statusBadge.textContent = 取文本(mission.status === 'active' ? '任务.进行中' : mission.status === 'completed' ? '任务.已完成' : '任务.接取');
      badges.append(typeBadge, statusBadge);
      head.append(title, badges);
      card.appendChild(head);

      const desc = document.createElement('p');
      desc.className = 'mission-desc';
      desc.textContent = 取文本(mission.descriptionKey);
      card.appendChild(desc);

      const 难度 = Math.max(1, Math.min(5, Math.ceil(mission.reward / 3000)));
      const meta = document.createElement('div');
      meta.className = 'mission-meta';
      meta.dataset.missionMeta = '1';
      meta.append(
        建节点('span', '', 金额文本(mission.reward)),
        建节点('span', 'mission-difficulty', '★'.repeat(难度))
      );
      card.appendChild(meta);

      const progress = 计算任务进度(mission.status, mission.step, mission.steps.length);
      const 进度行 = document.createElement('div');
      进度行.className = 'mission-meta';
      进度行.textContent = `${mission.章节 > 0 ? 取文本('任务.章节').split('{章节}').join(String(mission.章节)) : ''} ${取文本('任务.目标进度').split('{当前}').join(String(progress.当前)).split('{总数}').join(String(progress.总数))}`.trim();
      card.appendChild(进度行);

      if (mission.前置.length) {
        const 前置 = document.createElement('div');
        前置.className = 'mission-meta';
        前置.textContent = `${取文本('任务.前置')}：${this.前置任务名称(mission.前置)}${mission.前置满足 ? '' : ` · ${取文本('任务.前置未满足')}`}`;
        if (!mission.前置满足) 前置.style.color = '#ff6b6b';
        card.appendChild(前置);
      }

      if (mission.status === 'active') {
        const 当前步骤 = mission.steps[mission.step];
        if (当前步骤) {
          const objective = document.createElement('div');
          objective.className = 'mission-objective';
          objective.textContent = `${取文本('任务.当前目标')}：${取文本(`任务.步骤.${当前步骤}`)}`;
          card.appendChild(objective);
        }
        const hint = document.createElement('div');
        hint.className = 'mission-objective';
        hint.textContent = 取文本('任务.自动推进');
        card.appendChild(hint);
        card.appendChild(this.任务操作按钮('✕', () => this.取世界客户端()?.发送动作?.('mission:abort')));
      } else if (mission.status === 'completed') {
        const done = document.createElement('div');
        done.className = 'mission-objective';
        done.textContent = 取文本('任务.无法重复完成');
        card.appendChild(done);
        card.appendChild(this.任务操作按钮(取文本('手机.任务.重玩'), () => this.取世界客户端()?.发送动作?.('mission:restart', { missionId: mission.id })));
      } else if (mission.前置满足) {
        card.appendChild(this.任务操作按钮(取文本('任务.接取'), () => this.取世界客户端()?.发送动作?.('mission:accept', { missionId: mission.id })));
      }
      body.appendChild(card);
    }
  }
  private 任务操作按钮(文本: string, 动作: () => void): HTMLButtonElement {
    const 按钮 = document.createElement('button');
    按钮.type = 'button';
    按钮.tabIndex = -1;
    按钮.textContent = 文本;
    按钮.addEventListener('click', 动作);
    return 按钮;
  }
  private 前置任务名称(前置: readonly string[]): string {
    return 前置.map(编号 => 取文本(任务定义表[编号]?.titleKey ?? 编号)).join(', ');
  }

  private 渲染新闻(页面: 手机页面, _创建按钮: (文本: string, 动作: () => void, 类名?: string) => HTMLButtonElement, body: HTMLElement): void {
    const 参数 = 页面.参数 || '';
    if (参数) {
      const 条目 = this.新闻.find(项 => 项.编号 === 参数);
      const 编辑 = 条目 ? null : 资讯条目.find(候选 => 候选.编号 === 参数);
      if (条目) {
        const article = 建节点('article', 'phone-article');
        const 图 = document.createElement('img');
        图.src = 资源地址(条目.图片);
        图.alt = 取文本(条目.标题键);
        article.append(
          图,
          建节点('span', 'phone-news-category', 取文本(新闻类别列表.find(项 => 项.类别 === 条目.类别)?.标题键 ?? '手机.新闻.分类.随机')),
          建节点('h3', '', 取文本(条目.标题键)),
          建节点('p', '', this.线程正文(条目.正文键, 条目.参数)),
          建节点('small', 'phone-news-meta', `${取文本或(条目.地点键, 条目.地点键)} · ${时间日期(条目.时间)}`)
        );
        body.appendChild(article);
        return;
      }
      if (编辑) {
        const article = 建节点('article', 'phone-article');
        article.append(建节点('h3', '', 取文本(编辑.标题键)), 建节点('p', '', 取文本(编辑.正文键)));
        body.appendChild(article);
        return;
      }
      const 缺失 = 建节点('div', 'phone-empty phone-empty-空');
      缺失.append(建节点('span', 'phone-empty-icon', '○'), 建节点('p', '', 取文本('手机.新闻缺失')));
      const 返回 = 界面按钮(取文本('手机.返回列表'), () => this.打开应用('news'), 'phone-retry');
      缺失.appendChild(返回);
      body.appendChild(缺失);
      return;
    }
    body.appendChild(建搜索框(取文本('手机.搜索'), this.新闻关键词, 值 => {
      this.新闻关键词 = 值;
      this.渲染();
    }));
    const 类别条 = 建节点('div', 'phone-segment');
    for (const 类别 of ['全部', ...新闻类别列表.map(项 => 项.类别)] as Array<新闻类别 | '全部'>) {
      const 按钮 = 界面按钮(类别 === '全部' ? 取文本('手机.新闻.分类.全部') : 取文本(新闻类别列表.find(项 => 项.类别 === 类别)?.标题键 ?? '手机.新闻.分类.随机'), () => {
        this.新闻类别 = 类别;
        this.渲染();
      }, 'phone-segment-item');
      按钮.dataset.newsCategory = 类别;
      按钮.setAttribute('aria-selected', String(this.新闻类别 === 类别));
      类别条.appendChild(按钮);
    }
    body.appendChild(类别条);
    const 编辑区 = 建节点('section', 'phone-news-editorial');
    编辑区.appendChild(建节点('h4', '', 取文本('手机.新闻.编辑精选')));
    for (const 条目 of 资讯条目) {
      const 按钮 = 界面按钮(取文本(条目.标题键), () => this.打开应用('news', 条目.编号), 'phone-news-row');
      按钮.dataset.newsId = 条目.编号;
      编辑区.appendChild(按钮);
    }
    body.appendChild(编辑区);
    const 筛选后 = 筛选新闻(this.新闻, this.新闻类别, this.新闻关键词, 取文本, 键 => 取文本或(键, 键));
    const 现场 = 建节点('section', 'phone-news-live');
    现场.appendChild(建节点('h4', '', 取文本('手机.新闻.现场')));
    if (!筛选后.length) 现场.appendChild(建节点('p', 'phone-empty-hint', 取文本('手机.新闻.空')));
    for (const 条目 of 筛选后) {
      const 按钮 = 界面按钮('', () => this.打开应用('news', 条目.编号), 'phone-news-row');
      按钮.dataset.newsId = 条目.编号;
      按钮.dataset.newsCategory = 条目.类别;
      按钮.append(
        建节点('strong', '', 取文本(条目.标题键)),
        建节点('span', 'phone-news-category', 取文本(新闻类别列表.find(项 => 项.类别 === 条目.类别)?.标题键 ?? '手机.新闻.分类.随机')),
        建节点('small', 'phone-news-meta', `${取文本或(条目.地点键, 条目.地点键)} · ${时间日期(条目.时间)}`)
      );
      现场.appendChild(按钮);
    }
    body.appendChild(现场);
  }

  private 线程正文(正文键: string, 参数: Record<string, string>): string {
    return 插值占位符(取文本或(正文键, 正文键), 参数);
  }

  private 渲染铃声(_创建按钮: (文本: string, 动作: () => void) => HTMLButtonElement, body: HTMLElement): void {
    delete body.dataset.callState;
    body.appendChild(建节点('p', 'phone-hint', 取文本('手机.铃声.说明')));
    const 建分组 = (标题键: string, 设置: 铃声设置, 属性名: string, 提示键: string): HTMLElement => {
      const 区 = 建节点('section', 'phone-ringtone-group');
      区.dataset.ringtoneGroup = 属性名;
      区.appendChild(建节点('h4', '', 取文本(标题键)));
      for (const 定义 of 铃声表) {
        const 已选 = 设置.当前() === 定义.编号;
        const 按钮 = 界面按钮('', () => {
          if (!设置.设置(定义.编号)) return;
          this.试听铃声(定义);
          if (属性名 === '来电') window.dispatchEvent(new CustomEvent('leonida:ringtone-changed', { detail: 定义.编号 }));
          this.渲染();
        }, 'phone-radio');
        按钮.dataset.ringtone = 定义.编号;
        按钮.dataset.ringtoneSlot = 属性名;
        按钮.setAttribute('role', 'radio');
        按钮.setAttribute('aria-checked', String(已选));
        按钮.append(
          建节点('span', 'phone-radio-dot'),
          建节点('strong', '', 取文本(定义.名称键)),
          建节点('span', 'phone-ringtone-state', 取文本(已选 ? '手机.铃声.已选' : '手机.铃声.未选择'))
        );
        区.appendChild(按钮);
      }
      const 试听 = 界面按钮(取文本(提示键), () => this.试听铃声(设置.当前定义()), 'phone-ringtone-play');
      试听.dataset.ringtonePlay = 属性名;
      区.appendChild(试听);
      return 区;
    };
    body.appendChild(建分组('手机.铃声.来电分组', this.铃声, '来电', '手机.铃声试听'));
    body.appendChild(建分组('手机.铃声.短信分组', this.短信铃声, '短信', '手机.短信铃声试听'));
    const 来电 = 界面按钮(取文本('手机.来电'), () => { body.dataset.callState = 'ringing'; this.渲染来电(body); }, 'phone-call-test');
    来电.dataset.phoneCall = '1';
    body.appendChild(来电);
  }

  private 试听铃声(定义: 铃声定义 = this.铃声.当前定义()): void {
    this.停止铃声();
    try {
      const 上下文 = (this.铃声上下文 ??= new AudioContext()) as unknown as 音频上下文接口;
      const 停止 = 播放合成铃声(上下文, 定义, 0.12);
      this.停止试听 = () => {
        停止();
        this.停止试听 = null;
      };
    } catch (错误) { 记录静默异常('手机', '铃声试听失败', 错误); }
  }

  private 停止铃声(): void {
    this.停止试听?.();
    this.停止试听 = null;
  }

  private 渲染来电(body: HTMLElement): void {
    body.replaceChildren();
    const 返回按钮 = document.createElement('button');
    返回按钮.type = 'button';
    返回按钮.textContent = 取文本('返回');
    返回按钮.dataset.phoneAction = 'back';
    返回按钮.addEventListener('click', () => this.返回());
    if (body.dataset.callState === 'answered' || body.dataset.callState === 'ended') {
      const 状态 = document.createElement('p');
      状态.textContent = body.dataset.callState === 'answered' ? 取文本('手机.接听') : 取文本('手机.挂断');
      body.append(状态, 返回按钮);
      this.外壳.刷新状态(this.构造壳快照());
      return;
    }
    const 标题 = document.createElement('h3');
    标题.textContent = 取文本('手机.来电提示');
    const 接听 = document.createElement('button');
    接听.type = 'button';
    接听.textContent = 取文本('手机.接听');
    接听.addEventListener('click', () => { this.停止铃声(); body.dataset.callState = 'answered'; this.渲染来电(body); this.应用焦点(); });
    const 挂断 = document.createElement('button');
    挂断.type = 'button';
    挂断.textContent = 取文本('手机.挂断');
    挂断.addEventListener('click', () => { this.停止铃声(); body.dataset.callState = 'ended'; this.渲染来电(body); this.应用焦点(); });
    body.append(标题, 接听, 挂断, 返回按钮);
    this.试听铃声();
    this.外壳.刷新状态(this.构造壳快照());
  }


  private readonly 更新状态栏处理 = () => this.更新状态栏();

  private 更新状态栏(): void {
    const 时间 = document.getElementById('phone-time');
    const 电量 = document.getElementById('phone-battery');
    const 信号 = document.getElementById('phone-signal');
    const 通缉 = 取状态栏通缉();
    if (时间) {
      const 分钟 = Number((globalThis as { __leonidaGameMinute?: number }).__leonidaGameMinute);
      设置文本(时间, 格式化游戏时钟(Number.isFinite(分钟) ? 分钟 : 0));
    }
    if (信号) 设置文本(信号, this.银行在线 ? 取文本('手机.在线') : 取文本('手机.离线'));
    if (通缉) 设置文本(通缉, this.上次通缉 > 0 ? '★'.repeat(this.上次通缉) : '');
    const 电池 = (navigator as Navigator & { getBattery?: () => Promise<{ level: number; charging: boolean }> }).getBattery;
    if (电量 && 电池) 电池.call(navigator).then(状态 => { if (电量.isConnected) 设置文本(电量, `${Math.round(状态.level * 100)}%${状态.charging ? '⚡' : ''}`); }).catch((错误) => { 记录静默异常('手机', '电量读取失败', 错误, { 频控: 60 }); });
    this.更新通知角标();
    if (this.可见()) this.外壳.刷新状态(this.构造壳快照());
  }

  private 更新通知角标(): void {
    if (!this.可见()) return;
    const 节点 = 取状态栏通知();
    if (!节点) return;
    const 数量 = 未读通知数(this.建通知条目());
    const 角标 = 节点.querySelector<HTMLElement>('.phone-bell-badge');
    节点.dataset.phoneUnread = String(数量);
    节点.setAttribute('aria-label', `${取文本('手机.通知中心')} ${数量}`);
    if (角标) {
      角标.hidden = 数量 === 0;
      角标.textContent = 数量 > 99 ? '99+' : String(数量);
    }
  }

  private 读取银行资产(): void {
    const 资产 = (window as unknown as 资产窗口).__leonidaSelfAssets;
    if (!this.银行在线 || !资产) { this.银行.离线(); return; }
    else this.银行.更新(资产);
  }

  private 渲染银行(_创建按钮: (文本: string, 动作: () => void) => HTMLButtonElement, body: HTMLElement): void {
      const 状态 = this.银行.状态();
      const 面板 = document.createElement('section');
      面板.className = `phone-bank phone-state-${状态}`;
      面板.dataset.phoneBank = '1';
      const 标题 = document.createElement('h3');
      标题.textContent = 取文本('手机.银行.标题');
      const 资产 = document.createElement('dl');
      资产.className = 'phone-bank-assets';
      this.刷新待领取();
      const 现金 = this.银行.可见金额();
      const 存款 = this.银行.可见存款();
      const 钱包 = 钱包分层(现金 ?? 0, 存款 ?? 0, this.待领取现金);
      面板.dataset.walletCash = String(钱包.现金);
      面板.dataset.walletBank = String(钱包.银行);
      面板.dataset.walletPending = String(钱包.待领取);
      面板.dataset.walletTotal = String(钱包.总资产);
      for (const [名称键, 值, 类名] of [['银行.现金', 现金, 'cash'], ['银行.余额', 存款, 'bank'], ['手机.钱包.待领取', this.银行在线 ? this.待领取现金 : null, 'pending']] as const) {
        const 项 = document.createElement('div');
        项.className = `phone-bank-asset ${类名}`;
        项.append(建节点('dt', '', 取文本(名称键)), 建节点('dd', '', 值 === null ? '—' : 金额文本(值)));
        资产.appendChild(项);
      }
      const 合计 = 建节点('div', 'phone-bank-total');
      合计.dataset.walletTotal = String(钱包.总资产);
      合计.append(建节点('dt', '', 取文本('手机.钱包.总资产')), 建节点('dd', '', this.银行在线 ? 金额文本(钱包.总资产) : '—'));
      资产.appendChild(合计);
      const 结算 = 界面按钮(取文本('手机.钱包.结算'), () => this.结算待领取(), 'phone-wallet-claim');
      结算.dataset.walletClaim = String(this.待领取编号.length);
      结算.disabled = !this.银行在线 || this.待领取编号.length === 0;
      资产.appendChild(结算);
      if (this.钱包结算提示) 资产.appendChild(建节点('p', 'phone-share-status', this.钱包结算提示));
      const 状态行 = document.createElement('p');
      状态行.setAttribute('role', 'status');
      状态行.textContent = this.银行状态文案();
      const 上限 = document.createElement('p');
      上限.className = 'phone-bank-limit';
      上限.textContent = 取文本('银行.单笔上限提示').split('{金额}').join(金额文本(存取参数.单笔上限));
      const 口袋提示 = 建节点('p', 'phone-hint', 取文本('银行.口袋上限').replace('{金额}', 金额文本(口袋现金上限)));
      口袋提示.dataset.bankPocket = '1';
      const 操作区 = 建节点('div', 'phone-bank-actions');
      for (const [动作, 标题键] of [['deposit', '银行.存款'], ['withdraw', '银行.取款']] as const) {
        const 组 = document.createElement('section');
        组.className = 'phone-bank-group';
        组.appendChild(建节点('h4', '', 取文本(标题键)));
        const 行 = 建节点('div', 'phone-bank-tiers');
        for (const 档位 of 银行金额档位) {
          const 按钮 = document.createElement('button');
          按钮.type = 'button';
          按钮.tabIndex = -1;
          按钮.dataset.bankAction = 动作;
          按钮.dataset.bankTier = String(档位);
          按钮.addEventListener('click', () => {
            const 可用 = 动作 === 'deposit' ? this.银行.可见金额() : this.取款可用();
            const 金额 = 计算银行档位金额(档位, 可用 ?? 0, 存取参数.单笔上限);
            if (!银行档位可用(金额, 可用 ?? 0)) return;
            this.执行银行操作(动作, 金额);
          });
          行.appendChild(按钮);
        }
        组.appendChild(行);
        操作区.appendChild(组);
      }
      const 目标标签 = document.createElement('label');
      目标标签.textContent = 取文本('手机.银行.目标');
      const 目标输入 = document.createElement('input');
      目标输入.type = 'number';
      目标输入.min = '0';
      目标输入.max = '1000000000';
      目标输入.step = '100';
      let 已存目标 = 0;
      已存目标 = Number(读本地(手机存储.银行目标) || 0);
      目标输入.value = String(Number.isFinite(已存目标) ? 已存目标 : 0);
      const 目标说明 = 建节点('p', 'phone-hint', 取文本('手机.银行.目标说明'));
      const 保存目标 = 界面按钮(取文本('手机.银行.保存目标'), () => {
        const 金额 = Number(目标输入.value);
        if (!Number.isSafeInteger(金额) || 金额 < 0 || 金额 > 1000000000) return;
        目标说明.textContent = 写本地(手机存储.银行目标, String(金额)) ? 取文本('手机.银行.目标说明') : 取文本('手机.分享失败');
      }, 'phone-bank-goal');
      保存目标.dataset.bankGoal = '1';
      const 刷新 = 界面按钮(取文本('手机.银行.刷新'), () => {
        this.读取银行资产();
        this.渲染();
      }, 'phone-bank-refresh');
      刷新.dataset.bankRefresh = '1';
      面板.append(标题, 资产, 状态行, 上限, 口袋提示, 操作区, 目标标签, 目标输入, 目标说明, 保存目标, 刷新);
      body.appendChild(面板);
      this.同步银行按钮(面板);
      const 流水区 = 建节点('section', 'phone-ledger');
      流水区.dataset.ledgerCount = String(this.流水.length);
      流水区.appendChild(建节点('h4', '', 取文本('手机.银行.流水')));
      if (!this.流水.length) 流水区.appendChild(建节点('p', 'phone-empty-hint', 取文本('手机.银行.流水空')));
      for (const 条目 of this.流水.slice(0, 流水上限)) {
        const 行 = 建节点('div', 'phone-ledger-row');
        行.dataset.ledgerKind = 条目.种类;
        行.append(
          建节点('span', '', 时间日期(条目.时间)),
          建节点('span', '', 取文本(`银行.流水.${条目.种类}`)),
          建节点('strong', '', 金额文本(条目.金额))
        );
        流水区.appendChild(行);
      }
      body.appendChild(流水区);
      const 转账区 = 建节点('section', 'phone-transfer');
      转账区.appendChild(建节点('h4', '', 取文本('手机.银行.转账')));
      转账区.appendChild(建节点('p', 'phone-hint', 取文本('手机.银行.转账说明')));
      if (this.转账提示) 转账区.appendChild(建节点('p', 'phone-share-status', this.转账提示));
      for (const 玩家 of this.在线玩家.slice(0, 5)) {
        const 名字 = this.建好友行数据().find(项 => 项.id === 玩家.id)?.名称 ?? 玩家.id;
        const 行 = 建节点('div', 'phone-transfer-row');
        行.dataset.transferTarget = 玩家.id;
        行.appendChild(建节点('span', '', 名字));
        const 金额输入 = document.createElement('input');
        金额输入.type = 'number';
        金额输入.min = String(转账参数.单笔下限);
        金额输入.max = String(转账参数.单笔上限);
        金额输入.step = '1';
        金额输入.placeholder = 取文本('手机.银行.转账金额');
        金额输入.dataset.transferAmount = 玩家.id;
        行.appendChild(金额输入);
        const 按钮 = 界面按钮(取文本('手机.银行.转账'), () => this.执行转账(玩家.id, 金额输入.value), 'phone-transfer-submit');
        按钮.dataset.transferSubmit = 玩家.id;
        行.appendChild(按钮);
        转账区.appendChild(行);
      }
      if (!this.在线玩家.length) 转账区.appendChild(建节点('p', 'phone-empty-hint', 取文本('手机.银行.无在线玩家')));
      body.appendChild(转账区);
  }
  private 取款可用(): number {
    return 口袋取款上限({ 现金: this.银行.可见金额() ?? 0, 银行: this.银行.可见存款() ?? 0 });
  }
  private 同步银行按钮(面板: HTMLElement): void {
    const 状态 = this.银行.状态();
    for (const 按钮 of 面板.querySelectorAll<HTMLButtonElement>('[data-bank-action]')) {
      const 动作 = 按钮.dataset.bankAction === 'withdraw' ? 'withdraw' : 'deposit';
      const 档位 = (按钮.dataset.bankTier === '全部' ? '全部' : Number(按钮.dataset.bankTier)) as 银行金额档位;
      const 可用 = 动作 === 'deposit' ? this.银行.可见金额() : this.取款可用();
      const 金额 = 计算银行档位金额(档位, 可用 ?? 0, 存取参数.单笔上限);
      按钮.textContent = `${动作 === 'deposit' ? 取文本('银行.存款按钮') : 取文本('银行.取款按钮')} ${金额文本(金额)}`;
      按钮.disabled = 状态 !== 'ready' || !银行档位可用(金额, 可用 ?? 0);
    }
  }
  private 执行银行操作(动作: 'deposit' | 'withdraw', 金额: number): void {
    const 客户端 = this.取世界客户端();
    const 成功 = 动作 === 'deposit' ? 客户端?.银行存款?.(金额) : 客户端?.银行取款?.(金额);
    this.银行操作结果 = 成功 === true ? '成功' : '失败';
    if (this.可见()) this.更新银行页面();
  }
  private 银行状态文案(): string {
    const 状态 = this.银行.状态();
    if (状态 === 'offline') return 取文本('手机.银行.离线');
    if (状态 === 'error') return 取文本('手机.银行.错误');
    if (this.银行操作结果 === '成功') return 取文本('银行.操作成功');
    if (this.银行操作结果 === '失败') return 取文本('银行.操作失败');
    return 取文本('手机.银行.ATM已连接');
  }


  private 短视频列表(): Array<{ 编号: string; 标题键: string; 正文键: string; 图片: string; 来源键: string; 时长毫秒: number; 类别: string; 地点键: string; 点赞基数: number }> {
    return 生成短视频(this.新闻种子, this.事件日志, Date.now())
      .map((项: 短视频条目) => ({ 编号: 项.编号, 标题键: 项.标题键, 正文键: 项.正文键, 图片: 项.图片, 来源键: '手机.短视频.来源.事件', 时长毫秒: 项.时长毫秒, 类别: 项.类别, 地点键: 项.地点键, 点赞基数: 项.点赞基数 }));
  }

  private 渲染短视频(body: HTMLElement): void {
    const 列表 = this.短视频列表();
    if (!列表.length) {
      const 空区块 = 建节点('section', 'phone-shorts');
      空区块.setAttribute('aria-label', 取文本('界面.短视频播放器'));
      空区块.appendChild(建节点('p', 'phone-hint', 取文本('手机.短视频.空')));
      body.appendChild(空区块);
      this.停止短视频();
      return;
    }
    if (!this.短视频 || this.短视频帧数 !== 列表.length) {
      this.短视频 = new 短视频播放器(列表.length);
      this.短视频帧数 = 列表.length;
    }
    const 区块 = 建节点('section', 'phone-shorts');
    区块.setAttribute('aria-label', 取文本('界面.短视频播放器'));
    区块.dataset.shortCount = String(列表.length);
    const 舞台 = 建节点('figure', 'phone-shorts-stage');
    const 图 = document.createElement('img');
    图.className = 'phone-shorts-image';
    图.loading = 'lazy';
    图.addEventListener('error', () => {
      图.remove();
      舞台.appendChild(建节点('p', '', 取文本('手机.媒体加载失败')));
    });
    const 字幕 = 建节点('figcaption', '');
    const 标题 = 建节点('h3', 'phone-shorts-title');
    const 正文 = 建节点('p', 'phone-shorts-text');
    const 来源 = 建节点('small', 'phone-shorts-source');
    const 账号行 = 建节点('div', 'phone-shorts-account');
    账号行.append(建节点('span', 'phone-shorts-avatar'), 来源);
    字幕.append(标题, 正文, 账号行);
    舞台.append(图, 字幕);
    区块.appendChild(舞台);
    const 计数行 = 建节点('div', 'phone-shorts-counts');
    const 赞数 = 建节点('span', 'phone-shorts-like-count');
    const 评数 = 建节点('span', 'phone-shorts-comment-count');
    计数行.append(赞数, 评数);
    区块.appendChild(计数行);
    const 控件 = 建节点('div', 'phone-shorts-controls');
    const 上一帧 = 界面按钮(取文本('手机.短视频.上一帧'), () => {
      this.短视频?.上一帧();
      this.更新短视频舞台();
    }, 'phone-shorts-prev');
    上一帧.dataset.shortsAction = 'prev';
    const 暂停 = 界面按钮(this.短视频?.播放中() ? 取文本('手机.短视频.暂停') : 取文本('手机.短视频.继续'), () => {
      const 播放中 = this.短视频?.切换() ?? false;
      暂停.textContent = 取文本(播放中 ? '手机.短视频.暂停' : '手机.短视频.继续');
    }, 'phone-shorts-toggle');
    暂停.dataset.shortsAction = 'toggle';
    const 下一帧 = 界面按钮(取文本('手机.短视频.下一帧'), () => {
      this.短视频?.下一帧();
      this.更新短视频舞台();
    }, 'phone-shorts-next');
    下一帧.dataset.shortsAction = 'next';
    控件.append(上一帧, 暂停, 下一帧);
    区块.appendChild(控件);
    const 轨道 = 建节点('span', 'phone-shorts-track');
    轨道.setAttribute('role', 'progressbar');
    轨道.appendChild(建节点('span', 'phone-shorts-fill'));
    const 序号 = 建节点('span', 'phone-shorts-index');
    const 元 = 建节点('div', 'phone-shorts-meta');
    元.append(序号, 轨道);
    区块.appendChild(元);
    const 互动 = 建节点('div', 'phone-shorts-actions');
    const 点赞 = 界面按钮(取文本('手机.短视频.点赞'), () => this.切换点赞(), 'phone-shorts-like');
    点赞.dataset.shortsAction = 'like';
    const 分享 = 界面按钮(取文本('手机.分享'), () => void this.分享短视频(列表[this.短视频?.帧序号() ?? 0]), 'phone-shorts-share');
    分享.dataset.shortsAction = 'share';
    const 评论输入 = document.createElement('input');
    评论输入.type = 'text';
    评论输入.maxLength = 80;
    评论输入.placeholder = 取文本('手机.短视频.评论');
    评论输入.setAttribute('aria-label', 取文本('手机.短视频.评论'));
    const 发送 = 界面按钮(取文本('手机.短视频.发送'), () => {
      const 文本 = 评论输入.value.trim().slice(0, 80);
      if (!文本) return;
      this.短视频互动记录(this.短视频?.帧序号() ?? 0).评论.push(文本);
      评论输入.value = '';
      this.刷新短视频互动();
    }, 'phone-shorts-send');
    发送.dataset.shortsAction = 'send';
    互动.append(点赞, 分享, 评论输入, 发送);
    区块.appendChild(互动);
    if (this.短视频分享状态) 区块.appendChild(建节点('p', 'phone-share-status', this.短视频分享状态));
    const 评论 = 建节点('ul', 'phone-shorts-comments');
    区块.appendChild(评论);
    body.appendChild(区块);
    this.刷新短视频互动();
    this.更新短视频舞台();
    this.开始短视频();
  }

  private 切换点赞(): void {
    const 播放器 = this.短视频;
    if (!播放器) return;
    const 记录 = this.短视频互动记录(播放器.帧序号());
    记录.点赞 = !记录.点赞;
    this.刷新短视频互动();
  }

  private 分享短视频(项: { 标题键: string; 正文键: string } | undefined): void {
    if (!项) return;
    const 文本 = `${取文本(项.标题键)} — ${取文本(项.正文键)}`;
    try {
      if (navigator.clipboard?.writeText) void navigator.clipboard.writeText(文本);
      this.短视频分享状态 = 取文本('手机.分享成功');
    } catch { this.短视频分享状态 = 取文本('手机.分享失败'); }
    this.渲染();
  }

  private 短视频互动记录(帧: number): { 点赞: boolean; 评论: string[] } {
    const 已存 = this.短视频互动.get(帧);
    if (已存) return 已存;
    const 新建 = { 点赞: false, 评论: [] as string[] };
    this.短视频互动.set(帧, 新建);
    return 新建;
  }

  private 刷新短视频互动(): void {
    const 播放器 = this.短视频;
    if (!播放器) return;
    const 记录 = this.短视频互动记录(播放器.帧序号());
    const 按钮 = document.querySelector<HTMLButtonElement>('#phone-content .phone-shorts-like');
    if (按钮) 按钮.setAttribute('aria-pressed', String(记录.点赞));
    const 基数 = this.短视频列表()[播放器.帧序号()]?.点赞基数 ?? 0;
    设置文本(document.querySelector<HTMLElement>('#phone-content .phone-shorts-like-count'), `♡ ${基数 + (记录.点赞 ? 1 : 0)}`);
    设置文本(document.querySelector<HTMLElement>('#phone-content .phone-shorts-comment-count'), `💬 ${记录.评论.length}`);
    const 列表 = document.querySelector<HTMLUListElement>('#phone-content .phone-shorts-comments');
    if (!列表) return;
    列表.replaceChildren(...记录.评论.map(文本 => 建节点('li', '', 文本)));
  }

  private 开始短视频(): void {
    if (!this.短视频) this.短视频 = new 短视频播放器(this.短视频列表().length);
    this.短视频上次毫秒 = performance.now();
    if (this.短视频定时器) return;
    this.短视频定时器 = window.setInterval(this.短视频循环, 200);
  }

  private 停止短视频(): void {
    if (!this.短视频定时器) return;
    clearInterval(this.短视频定时器);
    this.短视频定时器 = 0;
  }

  private 更新短视频进度(): void {
    const 播放器 = this.短视频;
    const 轨道 = document.querySelector<HTMLElement>('#phone-content .phone-shorts-track');
    if (播放器 && 轨道) {
      const 百分比 = Math.round(播放器.进度() * 100);
      轨道.setAttribute('aria-valuenow', String(百分比));
      轨道.setAttribute('aria-valuetext', `${百分比}%`);
      const 填充 = document.querySelector<HTMLElement>('#phone-content .phone-shorts-fill');
      if (填充) 填充.style.width = `${百分比}%`;
    }
    const 总数 = this.短视频列表().length;
    设置文本(document.querySelector<HTMLElement>('#phone-content .phone-shorts-index'), 播放器 ? 取文本('手机.短视频.进度').split('{当前}').join(String(播放器.帧序号() + 1)).split('{总数}').join(String(总数)) : '');
    const 按钮 = document.querySelector<HTMLButtonElement>('#phone-content .phone-shorts-toggle');
    if (播放器 && 按钮) 按钮.textContent = 取文本(播放器.播放中() ? '手机.短视频.暂停' : '手机.短视频.继续');
  }

  private 更新短视频舞台(): void {
    const 播放器 = this.短视频;
    if (!播放器) return;
    const 列表 = this.短视频列表();
    const 条目 = 列表[播放器.帧序号()];
    if (!条目) return;
    const 图 = document.querySelector<HTMLImageElement>('#phone-content .phone-shorts-image');
    if (图) { 图.src = 资源地址(条目.图片); 图.alt = 取文本(条目.标题键); }
    设置文本(document.querySelector<HTMLElement>('#phone-content .phone-shorts-title'), 取文本(条目.标题键));
    设置文本(document.querySelector<HTMLElement>('#phone-content .phone-shorts-text'), 取文本(条目.正文键));
    设置文本(document.querySelector<HTMLElement>('#phone-content .phone-shorts-source'), `${取文本(条目.来源键)} · ${取文本或(条目.地点键, 条目.地点键)}`);
    this.刷新短视频互动();
    this.更新短视频进度();
  }

  private 取款机可用(): boolean {
    if (this.已暂停 || !this.最近取款机项) return false;
    for (const 编号 of ['entry-screen', 'auth-screen', 'phone-system', 'fullmap-modal', 'pause-panel', 'settings-panel', 'tutorial-panel', 'social-panel']) {
      const 节点 = document.getElementById(编号);
      if (节点 && !节点.classList.contains('hidden')) return false;
    }
    const 模式 = (window as { __game?: { controllerManager?: { activeMode?: string } } }).__game?.controllerManager?.activeMode;
    return 模式 === undefined || 模式 === 'person';
  }

  private 刷新取款机提示(): void {
    this.最近取款机项 = 最近取款机(this.位置);
    const 项 = this.最近取款机项;
    const 可提示 = Boolean(this.银行在线 && 项 && this.取款机可用() && !选最近登车候选(this.位置, this.载具候选));
    const 文本 = 可提示 && 项 ? 取文本('取款机.靠近', { ...当前按键占位符(), 名称: 取文本(项.点位.名称键) }) : '';
    this.发布取款机提示(文本, 项?.距离);
    const 提示 = document.getElementById('atm-hint');
    if (!提示) return;
    if (可提示) { 提示.classList.add('hidden'); return; }
    if (提示.dataset.来源 === '临时') return;
    提示.classList.add('hidden');
  }

  private 发布取款机提示(文本: string, 距离?: unknown): void {
    const 远 = Number(距离);
    window.dispatchEvent(new CustomEvent('leonida:world-hint', { detail: { 来源: 取款机提示来源, 提示: 文本 ? { 文本, 按键: 世界交互按键.交互, 优先级: 取款机提示优先级, 距离: Number.isFinite(远) ? 远 : undefined } : null } }));
  }

  private 显示取款机提示(文案: string): void {
    const 提示 = document.getElementById('atm-hint');
    if (!提示) return;
    clearTimeout(this.取款机提示定时);
    this.停止到达监护();
    提示.dataset.来源 = '临时';
    提示.textContent = 文案;
    提示.setAttribute('aria-label', 文案);
    提示.classList.remove('hidden');
    this.取款机提示定时 = window.setTimeout(() => { 提示.dataset.来源 = ''; this.刷新取款机提示(); }, 2600);
  }

  private 打开取款机(): void {
    if (!this.最近取款机项) return;
    this.取款机打开 = true;
    this.取款机状态 = '就绪';
    this.取款机结果 = '';
    this.取款金额 = '';
    this.构建取款机面板();
    document.getElementById('atm-panel')?.classList.remove('hidden');
    window.dispatchEvent(new Event('leonida:atm-open'));
  }

  private 关闭取款机(状态: 取款机状态 = '就绪'): void {
    this.取款机打开 = false;
    this.取款金额 = '';
    this.待确认取款 = null;
    document.getElementById('atm-panel')?.classList.add('hidden');
    if (状态 === '离开') this.显示取款机提示(取文本('取款机.离开'));
    if (状态 === '离线') this.显示取款机提示(取文本('取款机.离线'));
    window.dispatchEvent(new Event('leonida:atm-close'));
  }

  private 构建取款机面板(): void {
    const 面板 = document.getElementById('atm-panel');
    if (!面板) return;
    面板.replaceChildren();
    const 卡片 = document.createElement('section');
    卡片.className = 'atm-card';
    const 头 = document.createElement('header');
    头.className = 'atm-head';
    const 标题 = document.createElement('h2');
    标题.textContent = 取文本('取款机.标题');
    const 关闭 = document.createElement('button');
    关闭.type = 'button';
    关闭.className = 'atm-close';
    关闭.textContent = 取文本('取款机.关闭');
    关闭.addEventListener('click', () => this.关闭取款机());
    头.append(标题, 关闭);
    const 地点 = document.createElement('p');
    地点.className = 'atm-place';
    const 资产 = document.createElement('dl');
    const 现金名 = document.createElement('dt');
    现金名.textContent = 取文本('银行.现金');
    const 现金值 = document.createElement('dd');
    现金值.dataset.atmCash = '';
    const 存款名 = document.createElement('dt');
    存款名.textContent = 取文本('银行.余额');
    const 存款值 = document.createElement('dd');
    存款值.dataset.atmBank = '';
    资产.append(现金名, 现金值, 存款名, 存款值);
    const 限额 = document.createElement('p');
    限额.className = 'atm-note';
    限额.textContent = `${取文本('银行.单笔上限提示').replace('{金额}', 金额文本(存取参数.单笔上限))} · ${取文本('取款机.每分钟上限').replace('{金额}', 金额文本(存取参数.窗口金额上限))}`;
    const 标签 = document.createElement('label');
    标签.textContent = 取文本('取款机.金额');
    const 输入 = document.createElement('input');
    输入.type = 'number';
    输入.min = '0';
    输入.max = String(存取参数.单笔上限);
    输入.step = '100';
    输入.value = this.取款金额;
    输入.dataset.atmAmount = '';
    输入.addEventListener('input', () => { this.取款金额 = 输入.value; });
    标签.appendChild(输入);
    const 档位 = document.createElement('div');
    档位.className = 'atm-tiers';
    for (const 值 of [100, 1000, 10000, '全部'] as const) {
      const 按钮 = document.createElement('button');
      按钮.type = 'button';
      按钮.textContent = 值 === '全部' ? 取文本('取款机.全部') : 金额文本(值);
      按钮.addEventListener('click', () => {
        const 金额 = 值 === '全部' ? Math.min(this.取款可用(), 存取参数.单笔上限) : 值;
        this.取款金额 = String(金额);
        输入.value = String(金额);
      });
      档位.appendChild(按钮);
    }
    const 状态 = document.createElement('p');
    状态.className = 'atm-status';
    状态.setAttribute('role', 'status');
    状态.dataset.atmStatus = '';
    const 提交 = document.createElement('button');
    提交.type = 'button';
    提交.className = 'atm-submit';
    提交.textContent = 取文本('取款机.确认');
    提交.addEventListener('click', () => this.提交取款());
    卡片.append(头, 地点, 资产, 限额, 标签, 档位, 状态, 提交);
    面板.appendChild(卡片);
    this.更新取款机面板();
  }

  private 更新取款机面板(): void {
    const 面板 = document.getElementById('atm-panel');
    if (!面板) return;
    const 项 = this.最近取款机项;
    const 地点 = 面板.querySelector<HTMLElement>('.atm-place');
    if (地点) 地点.textContent = 项 ? `${取文本(项.点位.名称键)} · ${取文本('取款机.距离').replace('{距离}', 项.距离.toFixed(1))}` : 取文本('取款机.离开');
    const 现金 = 面板.querySelector<HTMLElement>('[data-atm-cash]');
    const 存款 = 面板.querySelector<HTMLElement>('[data-atm-bank]');
    const 现金数 = this.银行.可见金额();
    const 存款数 = this.银行.可见存款();
    if (现金) 现金.textContent = 现金数 === null ? '—' : 金额文本(现金数);
    if (存款) 存款.textContent = 存款数 === null ? '—' : 金额文本(存款数);
    const 状态 = 面板.querySelector<HTMLElement>('[data-atm-status]');
    if (状态) 状态.textContent = this.取款机文案();
    const 提交 = 面板.querySelector<HTMLButtonElement>('.atm-submit');
    if (提交) 提交.disabled = this.取款机状态 === '提交中' || this.银行.状态() !== 'ready';
  }

  private 取款机文案(): string {
    if (this.取款机状态 === '提交中') return 取文本('取款机.提交中');
    if (this.取款机状态 === '成功' || this.取款机状态 === '失败' || this.取款机状态 === '服务端拒绝') return this.取款机结果;
    if (this.取款机状态 === '金额无效' || this.取款机状态 === '单笔超限' || this.取款机状态 === '余额不足' || this.取款机状态 === '窗口超限' || this.取款机状态 === '口袋已满' || this.取款机状态 === '口袋不足') return this.取款机结果;
    if (this.取款机状态 === '离开') return 取文本('取款机.离开');
    if (this.取款机状态 === '离线') return 取文本('取款机.离线');
    return 取文本('取款机.就绪');
  }

  private 取款机问题文案(问题: 取款问题): string {
    if (问题 === '单笔超限') return 取文本('取款机.单笔超限').replace('{金额}', 金额文本(存取参数.单笔上限));
    if (问题 === '余额不足') return 取文本('取款机.余额不足');
    if (问题 === '窗口超限') return 取文本('取款机.窗口超限');
    return 取文本('取款机.金额无效');
  }

  private 提交取款(): void {
    if (this.取款机状态 === '提交中') return;
    if (!this.最近取款机项) {
      this.取款机状态 = '离开';
      this.更新取款机面板();
      return;
    }
    const 金额 = Number(this.取款金额);
    const 存款 = this.银行.可见存款() ?? 0;
    const 检查 = 取款校验(金额, 存款, this.取款记录, Date.now());
    if (!检查.ok) {
      this.取款机状态 = 检查.问题;
      this.取款机结果 = this.取款机问题文案(检查.问题);
      this.更新取款机面板();
      return;
    }
    const 可用 = this.取款可用();
    if (检查.金额 > 可用) {
      this.取款机状态 = 可用 === 0 ? '口袋已满' : '口袋不足';
      this.取款机结果 = 可用 === 0 ? 取文本('取款机.口袋已满').replace('{金额}', 金额文本(口袋现金上限)) : 取文本('取款机.口袋不足').replace('{金额}', 金额文本(可用));
      this.更新取款机面板();
      return;
    }
    if (this.取世界客户端()?.银行取款?.(检查.金额) !== true) {
      this.取款机状态 = '失败';
      this.取款机结果 = 取文本('取款机.失败');
      this.更新取款机面板();
      return;
    }
    this.待确认取款 = { 金额: 检查.金额, 存款, 现金: this.银行.可见金额() ?? 0, 提交毫秒: Date.now() };
    this.取款机状态 = '提交中';
    this.更新取款机面板();
  }

  private 结算取款(资产: unknown): void {
    const 待 = this.待确认取款;
    if (!待) return;
    const 记录 = 资产 && typeof 资产 === 'object' ? 资产 as Record<string, unknown> : {};
    const 现金 = 记录.cash;
    const 存款 = 记录.bank;
    if (!Number.isSafeInteger(现金) || !Number.isSafeInteger(存款)) return;
    if (存款 === 待.存款 && 现金 === 待.现金) {
      if (Date.now() - 待.提交毫秒 >= 2000) {
        this.待确认取款 = null;
        this.取款机状态 = '失败';
        this.取款机结果 = 取文本('取款机.失败');
        this.更新取款机面板();
      }
      return;
    }
    if (存款 === 待.存款 - 待.金额 && 现金 === 待.现金 + 待.金额) {
      this.取款记录.push({ 时间: Date.now(), 金额: 待.金额 });
      this.待确认取款 = null;
      this.取款机状态 = '成功';
      this.取款机结果 = 取文本('取款机.成功').replace('{金额}', 金额文本(待.金额));
    } else {
      this.待确认取款 = null;
      this.取款机状态 = '失败';
      this.取款机结果 = 取文本('取款机.失败');
    }
    this.更新取款机面板();
  }

  private 渲染音乐(body: HTMLElement): void {
    const 信息 = this.电台信息();
    const 品牌 = 取应用品牌('music');
    const 面板 = 建节点('section', 'phone-music');
    body.dataset.phoneMusic = 'ready';
    body.dataset.phoneWaink = '1';
    面板.dataset.radioOn = String(Boolean(信息));
    const 标题 = 建节点('h3', 'phone-waink-brand', 品牌 ? 取文本(品牌.品牌键) : 取文本('手机.音乐.标题'));
    标题.dataset.wainkBrand = 品牌?.品牌键 ?? '';
    const 状态行 = 建节点('p', 'phone-radio-status', 信息 ? `${信息.台标} · ${信息.曲目} · ${信息.流派}` : 取文本('手机.音乐.未开启'));
    const 轨道 = 建节点('span', 'phone-radio-progress');
    轨道.setAttribute('role', 'progressbar');
    轨道.appendChild(建节点('span', 'phone-radio-fill'));
    面板.append(标题, 状态行, 轨道);
    const 列表 = 建节点('div', 'phone-radio-list');
    for (const 电台 of 电台视图列表(this.电台收藏)) {
      const 行 = 建节点('div', 'phone-radio-row');
      const 选台 = 界面按钮(`${取文本(电台.台标键)} · ${电台.流派}`, () => this.切换电台(电台.编号), 'phone-radio-pick');
      选台.dataset.radioStation = String(电台.编号);
      选台.setAttribute('aria-pressed', String(信息?.编号 === 电台.编号));
      const 收藏 = 界面按钮(电台.收藏 ? '★' : '☆', () => {
        this.电台收藏 = 切换集合(this.电台收藏.map(String), String(电台.编号)).map(Number);
        this.保存偏好();
        this.渲染();
      }, 'phone-radio-fav');
      收藏.dataset.radioFav = String(电台.编号);
      收藏.setAttribute('aria-pressed', String(电台.收藏));
      行.append(选台, 收藏);
      列表.appendChild(行);
      const 曲目区 = 建节点('ol', 'phone-waink-tracks');
      const 曲目列表 = 电台表[电台.编号]?.曲目键 ?? [];
      for (const 曲目键 of 曲目列表) {
        const 项 = 建节点('li', 'phone-waink-track');
        const 曲名 = 取文本(曲目键);
        const 播放 = 界面按钮(曲名, () => this.切换电台(电台.编号), 'phone-waink-track-play');
        播放.dataset.radioStation = String(电台.编号);
        播放.dataset.radioTrack = 曲目键;
        播放.setAttribute('aria-pressed', String(Boolean(信息 && 信息.编号 === 电台.编号 && 信息.曲目 === 曲名)));
        if (信息 && 信息.编号 === 电台.编号 && 信息.曲目 === 曲名) 项.setAttribute('aria-current', 'true');
        项.appendChild(播放);
        曲目区.appendChild(项);
      }
      列表.appendChild(曲目区);
    }
    面板.appendChild(列表);
    const 音量 = document.createElement('input');
    音量.type = 'range';
    音量.min = '0';
    音量.max = '1';
    音量.step = '0.05';
    音量.value = String(this.音量);
    音量.setAttribute('aria-label', 取文本('音乐.音量'));
    音量.addEventListener('input', () => {
      this.音量 = Math.max(0, Math.min(1, Number(音量.value)));
      window.dispatchEvent(new CustomEvent('leonida:radio-volume', { detail: this.音量 }));
      this.保存偏好();
    });
    面板.appendChild(音量);
    const 关闭 = 界面按钮(取文本('手机.音乐.关闭电台'), () => {
      window.dispatchEvent(new CustomEvent('leonida:radio-off'));
      this.渲染();
    }, 'phone-radio-off');
    关闭.dataset.radioOff = '1';
    面板.appendChild(关闭);
    body.appendChild(面板);
    if (!this.电台开始毫秒) this.电台开始毫秒 = Date.now();
    if (!this.电台定时器) this.电台定时器 = window.setInterval(() => this.更新电台进度(), 800);
  }

  private 更新银行页面(): void {
    if (this.页面栈.当前().应用 !== 'bank') return;
    const body = document.getElementById('phone-content');
    if (!body) return;
    const 面板 = body.querySelector<HTMLElement>('.phone-bank');
    if (!面板) return;
    const 状态 = this.银行.状态();
    面板.className = `phone-bank phone-state-${状态}`;
    const 金额 = 面板.querySelectorAll('dd');
    const 现金 = this.银行.可见金额();
    const 存款 = this.银行.可见存款();
    if (金额[0]) 金额[0].textContent = 现金 === null ? '—' : 金额文本(现金);
    if (金额[1]) 金额[1].textContent = 存款 === null ? '—' : 金额文本(存款);
    this.刷新待领取();
    const 钱包 = 钱包分层(现金 ?? 0, 存款 ?? 0, this.待领取现金);
    if (金额[2]) 金额[2].textContent = this.银行在线 ? 金额文本(钱包.待领取) : '—';
    const 合计 = 面板.querySelector<HTMLElement>('.phone-bank-total dd');
    if (合计) 合计.textContent = this.银行在线 ? 金额文本(钱包.总资产) : '—';
    面板.dataset.walletPending = String(钱包.待领取);
    面板.dataset.walletTotal = String(钱包.总资产);
    const 结算按钮 = 面板.querySelector<HTMLButtonElement>('.phone-wallet-claim');
    if (结算按钮) {
      结算按钮.dataset.walletClaim = String(this.待领取编号.length);
      结算按钮.disabled = !this.银行在线 || this.待领取编号.length === 0;
    }
    const 消息 = 面板.querySelector('[role="status"]');
    if (消息) 消息.textContent = this.银行状态文案();
    this.同步银行按钮(面板);
  }

  private 结算待领取(): void {
    if (!this.银行在线) { this.钱包结算提示 = 取文本('手机.钱包.离线'); this.渲染(); return; }
    this.刷新待领取();
    const 编号 = this.待领取编号;
    if (!编号.length) { this.钱包结算提示 = 取文本('手机.钱包.无可结算'); this.渲染(); return; }
    const 世界 = this.取世界客户端();
    if (!世界?.发送动作) { this.钱包结算提示 = 取文本('手机.钱包.离线'); this.渲染(); return; }
    for (const id of 编号) 世界.发送动作('achievement:claim', { id });
    this.已结算成就 = [...new Set([...this.已结算成就, ...编号])].slice(-512);
    this.保存成就结算();
    this.刷新待领取();
    this.钱包结算提示 = 取文本('手机.钱包.结算中');
    this.渲染();
  }

  private 应用焦点(): void {
    const body = document.getElementById('phone-content');
    if (!body) return;
    const 按钮 = [...body.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')].filter(项 => 项.dataset.phoneAux !== '1');
    this.焦点.设置数量(按钮.length);
    for (const 候选 of 按钮) {
     候选.classList.remove('phone-focused');
      候选.style.outline = '';
      候选.setAttribute('aria-current', 'false');
    }
    const 当前 = 按钮[this.焦点.当前()];
    if (!当前) return;
    当前.classList.add('phone-focused');
    当前.style.outline = '2px solid #fff';
    当前.style.outlineOffset = '2px';
    当前.setAttribute('aria-current', 'true');
    当前.focus({ preventScroll: true });
    当前.scrollIntoView({ block: 'nearest' });
  }

  private 新闻: 新闻条目[] = [];
  private 新闻类别: 新闻类别 | '全部' = '全部';
  private 新闻关键词 = '';
  private 事件日志: 新闻事件输入[] = [];
  private readonly 新闻种子 = Math.floor(Date.now() / 60000) % 100000;
  private 线程存档: Record<string, 短信线程存档> = {};
  private 线程关键词 = '';
  private readonly 短信铃声: 铃声设置;
  private 邮件状态: 邮件状态 = { 已读: [], 归档: [], 已删: [] };
  private 邮件视图: '收件' | '归档' = '收件';
  private 流水: 流水条目[] = [];
  private 自定义标记: 自定义标记[] = [];
  private 好友: 好友来源[] = [];
  private 好友请求时刻 = 0;
  private 好友请求中 = false;
  private 好友上次失败 = false;
  private 好友刷新间隔毫秒 = 好友刷新间隔毫秒默认;
  private 好友空列表重试毫秒 = 好友空列表重试毫秒默认;
  private 好友提示 = '';
  private 屏蔽: string[] = [];
  private 同玩: Record<string, number> = {};
  private 在线玩家: 在线玩家[] = [];
  private 队伍: 队伍显示 | null = null;
  private 队伍邀请: 队伍邀请显示[] = [];
  private 转账提示 = '';
  private 应用顺序: string[] = [...默认应用顺序];
  private 应用页 = 0;
  private 应用关键词 = '';
  private 通知已读: string[] = [];
  private 通知打开 = false;
  private 镜头设置值: 镜头设置 = { ...默认镜头设置 };
  private 出行方式值: 'taxi' | 'zhaowo' | 'rydeme' | 'bus' = 'taxi';
  private 出行目的地 = '';
  private 出行状态 = '';
  private 出行历史: 行程记录[] = [];
  private 社交页签: '动态' | '视频' = '视频';
  private 社交联系人: 社交联系人[] = [];
  private 社交状态 = '';
  private 公告类别: 公告类别 | '全部' = '全部';
  private 公告已读: string[] = [];
  private 杂志已读: string[] = [];
  private 海报扫描: string[] = [];
  private 情报状态 = '';
  private 拉黑: 拉黑记录 | null = null;
  private 叫车会话: { 服务: 出行服务['编号']; 目的地id: string; 目的地键: string; 车费: number; 跳过费: number; 分钟: number; 车槽: number; 状态: '派车' | '在途' | '到达' | '失败' | '无车'; 距离米: number; 剩余毫秒: number; 上次距离: number; 缩短毫秒: number; 付费尝试: number; 搜索次数: number; 排除车槽: number[]; 排除时刻: Record<number, number>; 上车点: { x: number; z: number }; 到达时刻: number } | null = null;
  private 叫车定时 = 0;
  private 到达监护定时 = 0;
  private 电台收藏: number[] = [];
  private 电台开始毫秒 = 0;
  private 电台定时器 = 0;
  private 音量 = 0.5;
  private 停止试听: (() => void) | null = null;
  private 任务筛选: '全部' | '进行中' | '可接' | '已完成' = '全部';
  private 拖动编号 = '';
  private 相册分组方式: '地点' | '时间' = '地点';
  private 拖动已移动 = false;
  private 拖动长按 = false;
  private 拖动定时 = 0;
  private 重排模式 = false;
  private 短视频分享状态 = '';
  private readonly 手机打开监听 = (事件: Event) => {
    const 详情 = (事件 as CustomEvent<{ 应用?: unknown; 应用参数?: unknown }>).detail;
    const 应用 = typeof 详情?.应用 === 'string' ? 详情.应用 : '';
    if (!应用) return;
    this.打开到(应用 as 手机应用编号, typeof 详情?.应用参数 === 'string' ? 详情.应用参数 : undefined);
  };
  private readonly 世界事件 = (event: Event) => {
    const 详情 = (event as CustomEvent<{ type?: unknown; actorId?: unknown; payload?: Record<string, unknown> }>).detail;
    if (!详情 || typeof 详情.type !== 'string') return;
    const 类型 = 详情.type;
    const 载荷 = 详情.payload ?? {};
    const x = Number(载荷.x);
    const z = Number(载荷.z);
    const 地点键 = Number.isFinite(x) && Number.isFinite(z) ? 最近地点(x, z).键 : '';
    if (类型 === 'player:died' && this.叫车会话?.状态 === '到达') { this.取消会话('手机.出行.已离开'); return; }
    if (类型 === 'room:invite') this.推送短信('好友邀请', '手机.短信.联系人.系统', '提示.好友邀请', { 预览: 取文本('提示.好友邀请') });
    else if (类型 === 'team:invited') {
      const 名字 = typeof 载荷.name === 'string' && 载荷.name ? 载荷.name : 'PLAYER';
      this.推送短信('组队邀请', '手机.短信.联系人.系统', '提示.组队邀请', { name: 名字, 预览: 取文本('提示.组队邀请', { name: 名字 }) });
    }
    else if (类型 === 'team:formed') this.推送短信('组队成功', '手机.短信.联系人.系统', '提示.组队成功', { 预览: 取文本('提示.组队成功') });
    const 新闻变化 = Boolean(事件转新闻类别(类型) || 类型 === 'player:died');
    if (新闻变化) this.追加事件({ type: 类型, 时间: Date.now(), 地点键 });
    const 自己id = (window as { __leonidaSelfId?: string }).__leonidaSelfId;
    const 本人事件 = typeof 详情.actorId !== 'string' || !自己id || 详情.actorId === 自己id;
    if (类型 === 'achievement:claimed' && typeof 载荷.id === 'string' && 载荷.id.length > 0 && 本人事件) {
      this.已结算成就 = [...new Set([...this.已结算成就, 载荷.id])].slice(-512);
      this.保存成就结算();
      this.刷新待领取();
      this.钱包结算提示 = 取文本('手机.钱包.已结算');
      if (this.可见() && this.页面栈.当前().应用 === 'bank') this.渲染();
    }
    if (类型 === 'ride:paid' && 本人事件 && this.叫车会话?.状态 === '到达') {
      const 会话 = this.叫车会话;
      const 服务端金额 = Number(载荷.金额);
      this.出行历史 = [{ 时间: Date.now(), 目的地键: 会话.目的地键, 方式: 会话.服务, 车费: Number.isSafeInteger(服务端金额) && 服务端金额 > 0 ? 服务端金额 : 会话.车费, 分钟: 会话.分钟 }, ...this.出行历史].slice(0, 行程历史上限);
      this.保存偏好();
      this.叫车会话 = null;
      this.停止到达监护();
      this.出行状态 = 取文本('手机.出行.已支付');
      if (this.可见() && this.页面栈.当前().应用 === 'travel') this.渲染();
      return;
    }
    if (新闻变化) this.刷新新闻();
    if (!this.可见()) return;
    const 当前 = this.页面栈.当前();
    if (类型 === 'economy:transfer' && 当前.应用 === 'bank') { this.转账提示 = 取文本('手机.银行.转账成功'); this.渲染(); return; }
    if ((类型 === 'team:joined' || 类型 === 'team:left' || 类型 === 'team:kicked' || 类型 === 'team:leader' || 类型 === 'team:disbanded' || 类型 === 'team:invited') && 当前.应用 === 'friends') { this.渲染(); return; }
    if (!新闻变化) return;
    if (当前.应用 === 'news' && !当前.参数) this.渲染();
    else if (当前.应用 === 'shorts') this.渲染();
  };
  private 追加事件(记录: 新闻事件输入): void {
    this.事件日志 = [记录, ...this.事件日志].slice(0, 60);
  }

  private 刷新新闻(): void {
    this.新闻 = 生成新闻(this.新闻种子, this.事件日志, Date.now());
  }

  private 读取偏好(): void {
    this.应用顺序 = 规整应用顺序(this.读取本地(手机存储.应用顺序), [...默认应用顺序]);
    this.屏蔽 = 规整信件状态(this.读取本地(手机存储.屏蔽));
    this.通知已读 = 规整信件状态(this.读取本地(手机存储.通知已读));
    this.流水 = 规整流水(this.读取本地(手机存储.银行流水));
    this.自定义标记 = 规整自定义标记(this.读取本地(手机存储.地图标记));
    this.出行历史 = 规整行程(this.读取本地(手机存储.行程历史));
    this.镜头设置值 = 规整镜头设置(this.读取本地(手机存储.镜头));
    const 同玩 = this.读取本地(手机存储.同玩);
    this.同玩 = 同玩 && typeof 同玩 === 'object' ? Object.fromEntries(Object.entries(同玩 as Record<string, unknown>).filter(([, 值]) => typeof 值 === 'number' && Number.isFinite(值)).map(([键, 值]) => [键, Number(值)])) : {};
    const 电台 = this.读取本地(手机存储.音乐收藏);
    this.电台收藏 = Array.isArray(电台) ? 电台.filter(项 => Number.isSafeInteger(项) && Number(项) >= 0 && Number(项) < 8).map(Number) : [];
    const 音量 = Number(this.读取本地(手机存储.音量));
    this.音量 = Number.isFinite(音量) && 音量 >= 0 && 音量 <= 1 ? 音量 : 0.5;
    this.社交联系人 = 规整社交联系人(this.读取本地(手机存储.社交联系人));
    this.公告已读 = 规整编号列表(this.读取本地(手机存储.公告已读));
    this.杂志已读 = 规整编号列表(this.读取本地(手机存储.杂志已读));
    this.海报扫描 = 规整编号列表(this.读取本地(手机存储.海报扫描));
    const 服务 = this.读取本地(手机存储.出行服务);
    this.出行方式值 = 出行服务表.some(项 => 项.编号 === 服务) ? 服务 as typeof this.出行方式值 : 'taxi';
    this.拉黑 = 规整拉黑(this.读取本地(手机存储.拉黑));
  }

  private 保存偏好(): void {
    this.写入本地(手机存储.应用顺序, this.应用顺序);
    this.写入本地(手机存储.屏蔽, this.屏蔽);
    this.写入本地(手机存储.通知已读, this.通知已读);
    this.写入本地(手机存储.银行流水, this.流水);
    this.写入本地(手机存储.地图标记, this.自定义标记);
    this.写入本地(手机存储.行程历史, this.出行历史);
    this.写入本地(手机存储.镜头, this.镜头设置值);
    this.写入本地(手机存储.同玩, this.同玩);
    this.写入本地(手机存储.音乐收藏, this.电台收藏);
    this.写入本地(手机存储.音量, this.音量);
    this.写入本地(手机存储.社交联系人, this.社交联系人);
    this.写入本地(手机存储.公告已读, this.公告已读);
    this.写入本地(手机存储.杂志已读, this.杂志已读);
    this.写入本地(手机存储.海报扫描, this.海报扫描);
    this.写入本地(手机存储.出行服务, this.出行方式值);
    this.写入本地(手机存储.拉黑, this.拉黑);
  }

  private 读取成就结算(): void {
    const 原始 = this.读取本地(手机存储.成就结算);
    this.已结算成就 = Array.isArray(原始) ? 原始.filter(项 => typeof 项 === 'string' && 项.length > 0 && 项.length <= 64).slice(-512) as string[] : [];
    this.刷新待领取();
  }

  private 保存成就结算(): void {
    this.已结算成就 = [...new Set(this.已结算成就)].slice(-512);
    this.写入本地(手机存储.成就结算, this.已结算成就);
  }

  private 刷新待领取(): void {
    const 待领 = 待领成就现金(取成就状态());
    const 已结算 = new Set(this.已结算成就);
    const 编号 = 待领.编号.filter(id => !已结算.has(id));
    let 现金 = 0;
    for (const id of 编号) {
      const 定义 = 成就注册表.find(项 => 项.id === id);
      现金 += Math.max(0, Math.floor(Number(定义?.奖励.现金) || 0));
    }
    this.待领取编号 = 编号;
    this.待领取现金 = Math.min(现金, 1000000000);
  }

  private 保存线程(): void {
    this.写入本地(手机存储.短信线程, this.线程存档);
  }

  private 保存邮件状态(): void {
    this.写入本地(手机存储.邮件状态存储, this.邮件状态);
  }

  private 应用角标(编号: string): number {
    if (编号 === 'messages') return 未读总数(this.短信) + 短信线程视图(this.线程存档).reduce((合计, 项) => 合计 + 项.未读, 0);
    if (编号 === 'mail') return 未读信件数(信件表.map(项 => 项.编号), this.邮件状态);
    if (编号 === 'news') return 应用未读通知数(this.建通知条目(), 'news');
    return 0;
  }

  private 建通知条目(): 通知条目[] {
    const 线程 = 短信线程视图(this.线程存档).filter(项 => 项.未读 > 0).map(项 => ({ 编号: 项.定义.编号, 标题: 取文本或(项.定义.联系人键, 项.定义.联系人键), 预览: 取文本(项.最后正文键) }));
    const 动态 = this.短信.filter(项 => !项.已读).slice(-5).map(项 => ({ 编号: 项.编号, 标题: 取文本或(项.联系人键, 项.联系人键), 预览: this.短信正文(项) }));
    const 任务 = this.任务列表().filter(项 => 项.status === 'available' && 项.前置满足).slice(0, 5).map(项 => ({ id: 项.id, 标题: 取文本(项.titleKey) }));
    const 好友 = this.好友.filter(项 => 项.在线 && !this.屏蔽.includes(项.id)).slice(0, 5).map(项 => ({ id: 项.id, 名称: 项.名称 }));
    const 新闻 = this.新闻.slice(0, 3).map(项 => ({ 编号: 项.编号, 标题: 取文本(项.标题键) }));
    return 聚合通知({ 短信: [...线程, ...动态], 任务, 好友, 新闻, 已读: this.通知已读 });
  }

  private 打开通知(项: 通知条目): void {
    this.通知已读 = [...new Set([...this.通知已读, 项.编号])];
    this.通知打开 = false;
    this.保存偏好();
    if (项.应用 === 'messages' && 项.参数) {
      const 线程 = 短信线程表.find(候选 => 候选.编号 === 项.参数);
      if (线程) this.打开应用('messages', `thread:${线程.编号}`);
      else this.打开应用('messages');
      return;
    }
    this.打开应用(项.应用 as 手机应用编号, 项.应用 === 'news' ? 项.参数 : undefined);
  }

  private 播放短信提示(): void {
    try {
      const 上下文 = (this.铃声上下文 ??= new AudioContext()) as unknown as 音频上下文接口;
      const 停止 = 播放合成铃声(上下文, this.短信铃声.当前定义(), 0.1);
      window.setTimeout(停止, 4000);
    } catch (错误) { 记录静默异常('手机', '短信提示音失败', 错误); }
  }

  private DOM好友(): 好友来源[] {
    const 来源 = document.getElementById('friend-list');
    const 行 = 来源?.querySelectorAll('.friend-row') || [];
    const 在线词 = 取文本('在线');
    const 离线词 = 取文本('离线');
    const 结果: 好友来源[] = [];
    for (const 节点 of 行) {
      const 原文 = (节点.textContent || '').trim();
      if (!原文) continue;
      const 在线 = 原文.includes(在线词);
      const 名称 = 原文.replace(在线词, '').replace(离线词, '').trim();
      const 编号 = (节点 as HTMLElement).dataset?.playerId || 名称;
      if (!名称) continue;
      结果.push({ id: 编号, 名称, 在线 });
    }
    return 结果;
  }

  private 请求好友(): void {
    if (this.好友请求中) return;
    const 凭据 = 读取登录凭据();
    if (!凭据?.token) return;
    const 间隔 = this.好友.length && !this.好友上次失败 ? this.好友刷新间隔毫秒 : this.好友空列表重试毫秒;
    if (this.好友请求时刻 !== 0 && Date.now() - this.好友请求时刻 < 间隔) return;
    this.好友请求时刻 = Date.now();
    this.好友请求中 = true;
    try {
      void fetch(接口地址('好友/列表'), { headers: { authorization: `Bearer ${凭据.token}` } })
      .then(响应 => {
        if (响应认证失效(响应.status)) 报告会话失效();
        return 响应.ok ? 响应.json() : null;
      })
      .then((数据: unknown) => {
        if (数据 === null) { this.好友上次失败 = true; return; }
        this.好友上次失败 = false;
        this.好友 = 规范化好友列表(数据).map(项 => ({ ...项, 名称: 项.名称 || 取文本('好友.未知玩家') }));
      })
      .catch(() => { this.好友上次失败 = true; })
      .finally(() => {
        this.好友请求中 = false;
        if (this.可见() && this.页面栈.当前().应用 === 'friends') this.渲染();
      });
    } catch {
      this.好友请求中 = false;
      this.好友上次失败 = true;
    }
  }

  private 建好友行数据(): 好友行[] {
    const 来源 = this.好友.length === 0 && !读取登录凭据()?.token ? this.DOM好友() : this.好友;
    return 建好友行(来源, this.在线玩家, this.位置 ? this.位置 : null, this.屏蔽, this.同玩, Date.now());
  }

  private 执行转账(目标id: string, 原始金额: string): void {
    const 金额 = Number(原始金额);
    if (!Number.isSafeInteger(金额) || 金额 <= 0) {
      this.转账提示 = 取文本('转账.拒绝.金额非法');
      this.渲染();
      return;
    }
    this.取世界客户端()?.发送动作?.('bank:transfer', { targetId: 目标id, amount: 金额, requestId: 生成转账请求编号() });
    this.转账提示 = 取文本('手机.银行.转账已提交').split('{金额}').join(String(金额));
    this.渲染();
  }

  private 建队伍区块(好友行: readonly 好友行[]): HTMLElement | null {
    if (!this.队伍 && !this.队伍邀请.length) return null;
    const 区块 = 建节点('section', 'phone-team');
    if (this.队伍) {
      const 名称表 = new Map(好友行.map(项 => [项.id, 项.名称]));
      const 成员名 = this.队伍.成员.map(项 => `${名称表.get(项.id) ?? 项.id}${项.队长 ? 取文本('手机.队伍.队长标记') : ''}`).join(' · ');
      区块.appendChild(建节点('h4', '', 取文本('手机.队伍.标题')));
      区块.appendChild(建节点('p', 'phone-hint', 取文本('手机.队伍.成员').split('{成员}').join(成员名).split('{数量}').join(String(this.队伍.成员数)).split('{上限}').join(String(this.队伍.上限))));
      const 操作 = 建节点('div', 'phone-friend-actions');
      操作.appendChild(界面按钮(取文本('手机.队伍.离开'), () => this.队伍操作('room:leave'), 'phone-team-leave'));
      for (const 成员 of this.队伍.成员) {
        if (成员.id === this.队伍.队长id) continue;
        const 行按钮 = 建节点('div', 'phone-team-member');
        行按钮.dataset.teamMember = 成员.id;
        if (this.是队长()) 行按钮.appendChild(界面按钮(取文本('手机.队伍.踢出'), () => this.队伍操作('room:kick', { targetId: 成员.id }), 'phone-team-kick'));
        行按钮.appendChild(界面按钮(取文本('手机.队伍.转让'), () => this.队伍操作('room:transfer', { targetId: 成员.id }), 'phone-team-transfer'));
        操作.appendChild(行按钮);
      }
      区块.appendChild(操作);
    }
    for (const 邀请 of this.队伍邀请) {
      const 行 = 建节点('div', 'phone-team-invite');
      行.dataset.teamInvite = 邀请.编号;
      行.appendChild(建节点('span', '', 取文本('手机.队伍.受到邀请').split('{名称}').join(邀请.邀请人id)));
      行.appendChild(界面按钮(取文本('手机.队伍.接受'), () => this.队伍操作('room:accept', { inviteId: 邀请.编号 }), 'phone-team-accept'));
      行.appendChild(界面按钮(取文本('手机.队伍.拒绝'), () => this.队伍操作('room:decline', { inviteId: 邀请.编号 }), 'phone-team-decline'));
      区块.appendChild(行);
    }
    return 区块;
  }

  private 是队长(): boolean {
    const 自我 = String((window as { __leonidaSelfId?: unknown }).__leonidaSelfId ?? '');
    return Boolean(this.队伍 && 自我 && this.队伍.队长id === 自我);
  }

  private 队伍操作(动作: string, 参数: Record<string, unknown> = {}): void {
    this.取世界客户端()?.发送动作?.(动作, 参数);
    this.渲染();
  }

  private 邀请好友(行: 好友行): void {
    this.取世界客户端()?.发送动作?.('room:invite', { targetId: 行.id });
    this.好友提示 = 取文本('手机.好友.已邀请').replace('{名称}', 行.名称);
    this.渲染();
  }

  private 切换屏蔽(编号: string): void {
    const 行 = this.建好友行数据().find(项 => 项.id === 编号);
    this.屏蔽 = 切换集合(this.屏蔽, 编号);
    this.好友提示 = this.屏蔽.includes(编号)
      ? 取文本('手机.好友.已屏蔽').replace('{名称}', 行?.名称 ?? 编号)
      : 取文本('手机.好友.已取消屏蔽').replace('{名称}', 行?.名称 ?? 编号);
    this.保存偏好();
    this.渲染();
  }

  private 记录流水(现金: number, 存款: number): void {
    if (this.上次现金 < 0 && this.上次存款 < 0) return;
    const 现金变化 = 现金 - this.上次现金;
    const 存款变化 = 存款 - this.上次存款;
    const 种类 = 推断流水种类(现金变化, 存款变化);
    if (!种类) return;
    const 金额 = Math.abs(现金变化 || 存款变化);
    this.流水 = 追加流水(this.流水, { 时间: Date.now(), 种类, 金额, 余额: 现金 + 存款 });
    this.写入本地(手机存储.银行流水, this.流水);
  }

  private 创建壳宿主(): 手机壳宿主 {
    return {
      打开应用: (编号: string) => {
        const 应用 = this.注册表.列表().find(项 => 项.编号 === 编号);
        if (应用) this.打开应用(应用.编号);
      },
      回主屏: () => { this.页面栈.重置(); this.渲染(); },
      返回: () => this.返回(),
      关闭: () => this.隐藏(),
      取快照: () => this.构造壳快照(),
      取应用清单: () => this.壳应用清单(),
      移除最近应用: (编号: string) => { this.最近应用 = 最近应用移除(this.最近应用, 编号); },
      标记通知已读: (编号: string) => {
        this.通知已读 = [...new Set([...this.通知已读, 编号])];
        this.保存偏好();
        if (this.可见()) this.渲染();
      },
      全部通知已读: () => {
        const 编号 = this.建通知条目().map(项 => 项.编号);
        this.通知已读 = [...new Set([...this.通知已读, ...编号])];
        this.保存偏好();
        if (this.可见()) this.渲染();
      },
      设置音量: (值: number) => {
        this.音量 = 值;
        this.保存偏好();
        window.dispatchEvent(new CustomEvent('leonida:radio-volume', { detail: 值 }));
      },
      停止电台: () => {
        window.dispatchEvent(new CustomEvent('leonida:radio-off'));
        if (this.可见() && this.页面栈.当前().应用 === 'music') this.渲染();
      }
    };
  }

  private 壳应用清单(): 手机壳应用[] {
    return this.注册表.列表().map(应用 => {
      const 品牌 = 取应用品牌(应用.编号);
      const 标题 = 取文本(应用.标题键) || 应用.编号;
      const 品牌名 = 品牌 ? 取文本(品牌.品牌键) : 标题;
      return {
        编号: 应用.编号 as string,
        标题,
        品牌: 品牌名 || 标题,
        色相: 应用.色相,
        搜索: `${取文本(应用.摘要键)} ${品牌 ? 取文本(品牌.说明键) : ''} ${应用.编号}`
      };
    });
  }

  private 构造天气视图(): 手机壳天气 {
    try {
      const 世界 = (window as unknown as { __leonidaWorld?: { 快照?: { room?: { 区域天气?: unknown } } } }).__leonidaWorld;
      const 快照 = 解析天气快照(世界?.快照?.room?.区域天气);
      const 相机区域 = (globalThis as unknown as { __game?: { 区域天气?: { 相机区域?: unknown } } }).__game?.区域天气?.相机区域;
      const 展示 = 天气展示(快照, this.位置, typeof 相机区域 === 'string' ? 相机区域 : undefined);
      if (!展示) return { 在线: false, 地点: '', 天气: '', 温度: '', 次日: '' };
      return {
        在线: true,
        地点: 取文本(展示.区域键),
        天气: 取文本(天气文案键(展示.当前天气)),
        温度: `${展示.最高温}° / ${展示.最低温}°`,
        次日: 取文本(天气文案键(展示.次日天气))
      };
    } catch {
      return { 在线: false, 地点: '', 天气: '', 温度: '', 次日: '' };
    }
  }

  private 构造壳快照(): 手机壳快照 {
    const 页面 = this.页面栈.当前();
    const body = document.getElementById('phone-content');
    const 来电状态 = body?.dataset.callState;
    const 来电 = 页面.应用 === 'ringtones' && (来电状态 === 'ringing' || 来电状态 === 'answered')
      ? { 名称: 取文本('手机.来电提示'), 状态: (来电状态 === 'answered' ? '接听' : '来电') as '来电' | '接听' }
      : null;
    const 信息 = this.电台信息();
    const 条目 = this.建通知条目();
    return {
      应用: 页面.应用,
      标题: document.getElementById('phone-title')?.textContent ?? '',
      来电,
      电台: 信息 ? { 台标: 信息.台标, 曲目: 信息.曲目 } : null,
      通知: 条目.map(项 => ({ 编号: 项.编号, 应用: 项.应用, 标题: 项.标题, 正文: 项.正文, 已读: 项.已读 })),
      通知数: 未读通知数(条目),
      游戏分钟: Number((globalThis as { __leonidaGameMinute?: number }).__leonidaGameMinute) || 0,
      在线: this.银行在线,
      天气: this.构造天气视图(),
      最近应用: this.最近应用,
      音量: this.音量
    };
  }

  private 电台信息(): { 开启: boolean; 编号: number; 台标: string; 曲目: string; 流派: string } | null {
    type 电台引擎 = { audioSystem?: { 电台信息?: () => { 开启: boolean; 编号: number; 台标: string; 曲目: string; 流派: string } | null } };
    const 引擎 = ((window as { __game?: 电台引擎 }).__game ?? (globalThis as { __game?: 电台引擎 }).__game)?.audioSystem;
    const 信息 = 引擎?.电台信息?.();
    return 信息 && 信息.开启 ? 信息 : null;
  }

  private 切换电台(编号: number): void {
    window.dispatchEvent(new CustomEvent('leonida:radio-set', { detail: 编号 }));
    this.电台开始毫秒 = Date.now();
    this.渲染();
  }

  private 更新电台进度(): void {
    const 轨道 = document.querySelector<HTMLElement>('#phone-content .phone-radio-progress');
    if (!轨道) return;
    const 信息 = this.电台信息();
    if (!信息) return;
    const 百分比 = Math.round(夹((Date.now() - this.电台开始毫秒) / 16000, 0, 1) * 100);
    轨道.setAttribute('aria-valuenow', String(百分比));
    const 填充 = 轨道.querySelector<HTMLElement>('.phone-radio-fill');
    if (填充) 填充.style.width = `${百分比}%`;
  }
  private 短视频帧数 = 0;
  private 已渲染页面 = '';
}
