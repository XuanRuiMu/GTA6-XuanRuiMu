import type { 台球快照, 台球逐杆明细 } from '../../shared/domain/台球领域.js';
import type { 高尔夫快照 } from '../../shared/domain/高尔夫领域.js';
import type { 竞速快照 } from '../../shared/domain/竞速领域.js';
import type { 挑战定义 } from '../../shared/domain/挑战领域.js';
import type { 篮筐进度 } from '../../shared/domain/篮筐点位.js';
import { 取文本 } from '../locales/index.js';
import { 格式化毫秒 } from './玩法样式.js';

export interface 状态条行 {
  标签: string;
  值: string;
  强调?: boolean;
}

export interface 状态条数据 {
  类型: '台球' | '高尔夫' | '竞速' | '射击靶' | '无人机' | '钓鱼' | '挑战' | '篮筐';
  标题: string;
  行: 状态条行[];
  收尾?: '成功' | '失败' | null;
  备注?: string;
}

const 不可得 = () => 取文本('玩法状态.不可得');

function 行(标签键: string, 值: string, 强调 = false): 状态条行 {
  return { 标签: 取文本(标签键), 值, 强调 };
}

function 花色文本(花色: string): string {
  if (花色 === '全色') return 取文本('玩法状态.花色.全色');
  if (花色 === '花色') return 取文本('玩法状态.花色.花色');
  return 取文本('玩法状态.花色.未定');
}

function 数值(值: unknown, 回退 = 0): number {
  return typeof 值 === 'number' && Number.isFinite(值) ? 值 : 回退;
}

const 方位表 = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'];

function 风向文本(弧度: unknown): string | null {
  if (typeof 弧度 !== 'number' || !Number.isFinite(弧度)) return null;
  const 一圈 = Math.PI * 2;
  const 归一 = ((弧度 % 一圈) + 一圈) % 一圈;
  const 序 = Math.round(归一 / (Math.PI / 4)) % 8;
  return 取文本(`玩法状态.风向.${方位表[序]}`);
}

function 上一杆文本(杆: 台球逐杆明细 | null | undefined): string {
  if (!杆) return 不可得();
  const 段: string[] = [];
  const 进袋 = Array.isArray(杆.进袋) ? 杆.进袋.map(项 => String(项.号)).filter(号 => 号 !== 'undefined') : [];
  if (进袋.length > 0) 段.push(取文本('玩法状态.台球.进袋').replace('{球}', 进袋.join('、')));
  if (杆.空杆) 段.push(取文本('玩法状态.台球.空杆'));
  if (Array.isArray(杆.犯规) && 杆.犯规.length > 0) 段.push(取文本('玩法状态.台球.犯规项').replace('{原因}', 杆.犯规.join('、')));
  return 段.length > 0 ? 段.join(' · ') : 不可得();
}

export function 台球状态条(快照: 台球快照 | null): 状态条数据 | null {
  if (!快照) return null;
  const 我方进球 = 数值(快照.我方进球);
  const 剩余 = Math.max(0, 7 - 我方进球);
  const 结果 = 快照.自由球
    ? 取文本('玩法状态.台球.自由球')
    : 快照.可击球
      ? 取文本('玩法状态.台球.可击球')
      : 取文本('玩法状态.台球.等待');
  const 逐杆 = Array.isArray(快照.逐杆) ? 快照.逐杆 : [];
  const 上一杆 = 快照.上一杆 ?? 逐杆[逐杆.length - 1] ?? null;
  return {
    类型: '台球',
    标题: 取文本('玩法.台球'),
    行: [
      行('玩法状态.台球.花色', `${花色文本(快照.我方花色)} · ${花色文本(快照.对手花色)}`),
      行('玩法状态.台球.剩余球', 取文本('玩法状态.台球.剩余球值').replace('{n}', String(剩余))),
      行('玩法状态.台球.回合', 快照.当前手 === '我' ? 取文本('玩法状态.我方') : 取文本('玩法状态.对手'), true),
      行('玩法状态.台球.结果', 结果, true),
      行('玩法状态.台球.上一杆', 上一杆文本(上一杆)),
      行('玩法状态.台球.犯规', `${数值(快照.我方犯规)} / ${数值(快照.对手犯规)}`),
      行('玩法状态.杆数', String(数值(快照.杆数)))
    ]
  };
}

function 取风文本(快照: 高尔夫快照): string {
  const 向 = 风向文本(快照.风向弧度);
  const 力 = typeof 快照.风力 === 'number' && Number.isFinite(快照.风力) ? 快照.风力 : null;
  if (!向 || 力 === null) return 不可得();
  return 取文本('玩法状态.高尔夫.风值').replace('{向}', 向).replace('{力}', 力.toFixed(1));
}

export function 高尔夫状态条(快照: 高尔夫快照 | null): 状态条数据 | null {
  if (!快照) return null;
  const 距离 = Math.hypot(数值(快照.球.x) - 数值(快照.洞位.x), 数值(快照.球.z) - 数值(快照.洞位.z));
  const 收尾 = 快照.已退出 && !快照.已进洞 ? '失败' : 快照.已进洞 ? '成功' : null;
  return {
    类型: '高尔夫',
    标题: 取文本('玩法.高尔夫'),
    收尾,
    行: [
      行('玩法状态.高尔夫.洞', 取文本('玩法状态.高尔夫.洞值')
        .replace('{洞}', String(数值(快照.洞序号) + 1))
        .replace('{总数}', String(数值(快照.洞数)))
        .replace('{杆}', String(数值(快照.标准杆)))),
      行('玩法状态.杆数', 取文本('玩法状态.高尔夫.杆数值')
        .replace('{本洞}', String(数值(快照.本洞杆数)))
        .replace('{总}', String(数值(快照.总杆数))), true),
      行('玩法状态.高尔夫.剩余杆', String(数值(快照.剩余杆数))),
      行('玩法状态.高尔夫.距离', 取文本('玩法状态.米').replace('{n}', 距离.toFixed(1))),
      行('玩法状态.高尔夫.地形', 取文本(`高尔夫.球位.${快照.球位}`)),
      行('玩法状态.高尔夫.风', 取风文本(快照)),
      快照.轮到 ? 行('高尔夫.轮到', 取文本('玩法状态.我方')) : 行('高尔夫.轮到', 取文本('玩法状态.对手'))
    ]
  };
}

function 取名次文本(快照: 竞速快照): string {
  const 名次 = 快照.名次;
  const 人数 = 快照.参赛人数;
  if (typeof 名次 !== 'number' || !Number.isFinite(名次) || 名次 <= 0) return 不可得();
  if (typeof 人数 !== 'number' || !Number.isFinite(人数) || 人数 <= 0) return 不可得();
  return 取文本('玩法状态.竞速.名次值').replace('{名}', String(名次)).replace('{总}', String(人数));
}

function 取差距文本(快照: 竞速快照): string {
  const 段: string[] = [];
  if (typeof 快照.前车差距米 === 'number' && Number.isFinite(快照.前车差距米)) {
    段.push(取文本('玩法状态.竞速.前车差').replace('{n}', 快照.前车差距米.toFixed(1)));
  }
  if (typeof 快照.后车差距米 === 'number' && Number.isFinite(快照.后车差距米)) {
    段.push(取文本('玩法状态.竞速.后车差').replace('{n}', 快照.后车差距米.toFixed(1)));
  }
  return 段.join(' · ');
}

export function 竞速状态条(快照: 竞速快照 | null): 状态条数据 | null {
  if (!快照) return null;
  const 倒计时 = 数值(快照.倒计时毫秒);
  const 收尾 = 数值(快照.完成圈数) >= 数值(快照.总圈, 1) ? '成功' : null;
  const 行们: 状态条行[] = [
     行('玩法状态.竞速.圈', 取文本('玩法状态.竞速.圈值')
      .replace('{圈}', String(Math.min(数值(快照.总圈, 1), 数值(快照.完成圈数) + 1)))
      .replace('{总数}', String(数值(快照.总圈, 1))), true),
    行('玩法状态.竞速.检查点', `${数值(快照.检查点)} / ${数值(快照.检查点总数)}`),
    行('玩法状态.竞速.单圈', 格式化毫秒(数值(快照.当前圈毫秒))),
    行('玩法状态.竞速.上次圈', 快照.上次圈毫秒 === null ? 不可得() : 格式化毫秒(数值(快照.上次圈毫秒))),
    行('玩法状态.竞速.最佳圈', 快照.最佳圈毫秒 === null ? 不可得() : 格式化毫秒(数值(快照.最佳圈毫秒))),
    行('玩法状态.竞速.名次', 取名次文本(快照))
  ];
  const 差距 = 取差距文本(快照);
  if (差距) 行们.push(行('玩法状态.竞速.差距', 差距));
  if (倒计时 > 0) 行们.unshift(行('玩法状态.竞速.倒计时', 取文本('玩法状态.竞速.倒计时值').replace('{n}', String(Math.ceil(倒计时 / 1000))), true));
  if (快照.抢跑) 行们.push(行('玩法状态.竞速.抢跑', 取文本('玩法状态.竞速.抢跑提示')));
  if (收尾) 行们.push(行('玩法状态.竞速.终点', 取文本('玩法状态.竞速.终点提示'), true));
  return { 类型: '竞速', 标题: 取文本('玩法.竞速'), 行: 行们, 收尾 };
}

export interface 射击靶快照视图 {
  回合?: unknown;
  发射数?: unknown;
  剩余发数?: unknown;
  得分?: unknown;
  命中数?: unknown;
  剩余毫秒?: unknown;
  记录?: unknown;
}

export function 射击靶状态条(快照: 射击靶快照视图 | null): 状态条数据 | null {
  if (!快照) return null;
  const 发射数 = 数值(快照.发射数);
  const 记录 = Array.isArray(快照.记录) ? 快照.记录 : [];
  const 上一发 = 记录.length > 0 ? (记录[记录.length - 1] as { 环数?: unknown }) : null;
  const 上一环 = 上一发 && typeof 上一发.环数 === 'number' ? 上一发.环数 : null;
  const 行们: 状态条行[] = [
    行('玩法状态.射击靶.回合', 取文本('玩法状态.射击靶.回合值').replace('{n}', String(Math.min(3, 数值(快照.回合, 1)))).replace('{总数}', '3'), true),
    行('玩法状态.射击靶.剩余发数', String(数值(快照.剩余发数))),
    行('玩法状态.射击靶.命中', `${数值(快照.命中数)} / ${发射数}`),
    行('玩法状态.射击靶.上一发', 上一环 === null ? 不可得() : 上一环 > 0 ? 取文本('玩法状态.射击靶.环数').replace('{n}', String(上一环)) : 取文本('玩法状态.射击靶.脱靶')),
    行('玩法状态.射击靶.总分', String(数值(快照.得分)))
  ];
  const 剩余 = 数值(快照.剩余毫秒);
  if (剩余 > 0) 行们.push(行('玩法状态.射击靶.限时', 格式化毫秒(剩余)));
  return { 类型: '射击靶', 标题: 取文本('玩法.射击靶'), 行: 行们 };
}

export interface 无人机快照视图 {
  高度?: unknown;
  速度?: unknown;
  环数?: unknown;
  总环数?: unknown;
  下一个环?: unknown;
  剩余毫秒?: unknown;
  失控?: unknown;
}

export function 无人机状态条(快照: 无人机快照视图 | null): 状态条数据 | null {
  if (!快照) return null;
  const 下一个 = 快照.下一个环 && typeof 快照.下一个环 === 'object' ? (快照.下一个环 as { 序号?: unknown }) : null;
  const 行们: 状态条行[] = [
    行('玩法状态.无人机.环数', `${数值(快照.环数)} / ${数值(快照.总环数, 5)}`, true),
    行('玩法状态.无人机.下一个环', 下一个 ? 取文本('玩法状态.无人机.环号').replace('{n}', String(数值(下一个.序号) + 1)) : 取文本('玩法状态.无人机.全穿')),
    行('玩法状态.无人机.高度', 取文本('玩法状态.米').replace('{n}', String(数值(快照.高度)))),
    行('玩法状态.无人机.速度', 取文本('玩法状态.无人机.速度值').replace('{n}', String(数值(快照.速度))))
  ];
  const 剩余 = 数值(快照.剩余毫秒);
  if (剩余 > 0) 行们.push(行('玩法状态.无人机.限时', 格式化毫秒(剩余)));
  if (typeof 快照.失控 === 'string' && 快照.失控.length > 0) 行们.push(行('玩法状态.无人机.失控', 取文本('玩法状态.无人机.失控原因').replace('{原因}', 快照.失控)));
  return { 类型: '无人机', 标题: 取文本('玩法.无人机'), 行: 行们 };
}

export interface 钓鱼快照视图 {
  阶段?: unknown;
  张力?: unknown;
  距离?: unknown;
  结果?: unknown;
  鱼种?: unknown;
  剩余毫秒?: unknown;
}

const 钓鱼阶段键: Record<string, string> = {
  待抛竿: '玩法状态.钓鱼.阶段.待抛竿',
  等咬钩: '玩法状态.钓鱼.阶段.等咬钩',
  咬钩窗口: '玩法状态.钓鱼.阶段.咬钩窗口',
  收线: '玩法状态.钓鱼.阶段.收线',
  结束: '玩法状态.钓鱼.阶段.结束'
};

export function 钓鱼状态条(快照: 钓鱼快照视图 | null): 状态条数据 | null {
  if (!快照) return null;
  const 阶段 = typeof 快照.阶段 === 'string' ? 快照.阶段 : '待抛竿';
  const 阶段键 = 钓鱼阶段键[阶段] ?? '玩法状态.钓鱼.阶段.待抛竿';
  const 鱼获 = 快照.鱼种 && typeof 快照.鱼种 === 'object' ? (快照.鱼种 as { 名称key?: unknown; 体重克?: unknown }) : null;
  const 行们: 状态条行[] = [
    行('玩法状态.钓鱼.阶段', 取文本(阶段键), true),
    行('玩法状态.钓鱼.张力', 取文本('玩法状态.钓鱼.张力值').replace('{n}', String(Math.round(数值(快照.张力) * 100)))),
    行('玩法状态.钓鱼.距离', 取文本('玩法状态.钓鱼.距离值').replace('{n}', 数值(快照.距离).toFixed(1)))
  ];
  if (鱼获 && typeof 鱼获.名称key === 'string') 行们.push(行('玩法状态.钓鱼.鱼种', 取文本(鱼获.名称key)));
  const 剩余 = 数值(快照.剩余毫秒);
  if (剩余 > 0) 行们.push(行('玩法状态.钓鱼.限时', 格式化毫秒(剩余)));
  const 收尾 = 快照.结果 === '钓获' ? '成功' : 快照.结果 === '断线' || 快照.结果 === '脱钩' ? '失败' : null;
  return { 类型: '钓鱼', 标题: 取文本('玩法.钓鱼'), 行: 行们, 收尾 };
}

export function 挑战状态条(定义: 挑战定义 | null, 已完成: boolean, 剩余毫秒: number | null, 已失败 = false): 状态条数据 | null {
  if (!定义) return null;
  const 收尾 = 已失败 ? '失败' : 已完成 ? '成功' : null;
  const 行们: 状态条行[] = [
    行('玩法状态.挑战.条件', 定义.判定条件, true),
    行('玩法状态.挑战.状态', 已完成 ? 取文本('玩法状态.已完成') : 已失败 ? 取文本('玩法状态.失败') : 取文本('玩法状态.进行中'))
  ];
  if (剩余毫秒 !== null && Number.isFinite(剩余毫秒)) {
    行们.push(行('玩法状态.挑战.剩余时间', 格式化毫秒(Math.max(0, Math.floor(剩余毫秒)))));
  }
  return { 类型: '挑战', 标题: 定义.名称 || 定义.id, 行: 行们, 收尾 };
}

export function 篮筐状态条(进度: 篮筐进度 | null, 本次命中: boolean | null = null, 连续命中 = 0): 状态条数据 | null {
  if (!进度) return null;
  const 总数 = Math.max(1, 数值(进度.总数, 100));
  const 已进 = 数值(进度.已进数);
  const 达标 = 数值(进度.达标数);
  const 行们: 状态条行[] = [
    行('玩法状态.篮筐.序号', 取文本('玩法状态.篮筐.序号值').replace('{n}', String(Math.min(总数, 已进 + 1))).replace('{总数}', String(总数)), true),
    行('玩法状态.篮筐.本次', 本次命中 === null ? 不可得() : 本次命中 ? 取文本('玩法状态.篮筐.命中') : 取文本('玩法状态.篮筐.未中'), true),
    行('玩法状态.篮筐.累计', 取文本('玩法状态.篮筐.累计值').replace('{已进}', String(已进)).replace('{达标}', String(达标)).replace('{总数}', String(总数))),
    行('玩法状态.篮筐.连续', String(Math.max(0, 数值(连续命中))))
  ];
  return {
    类型: '篮筐',
    标题: 取文本('玩法.篮筐'),
    行: 行们,
    收尾: 进度.是否达标 ? '成功' : null,
    备注: 取文本('篮筐.派生说明')
  };
}

export function 渲染状态条(容器: HTMLElement | null, 数据: 状态条数据 | null): void {
  if (!容器) return;
  if (!数据) {
    容器.classList.add('hidden');
    容器.replaceChildren();
    return;
  }
  容器.classList.remove('hidden');
  容器.dataset.类型 = 数据.类型;
  容器.dataset.收尾 = 数据.收尾 ?? '';
  const 标题 = document.createElement('div');
  标题.className = 'playstatus-title';
  标题.textContent = 数据.标题;
  const 列表 = document.createElement('dl');
  列表.className = 'playstatus-rows';
  for (const 项 of 数据.行) {
    const 标签 = document.createElement('dt');
    标签.textContent = 项.标签;
    const 值 = document.createElement('dd');
    值.textContent = 项.值;
    if (项.强调) 值.dataset.强调 = '1';
    列表.append(标签, 值);
  }
  容器.replaceChildren(标题, 列表);
  if (数据.收尾) {
    const 收尾 = document.createElement('div');
    收尾.className = `playstatus-result playstatus-${数据.收尾}`;
    收尾.textContent = 取文本(数据.收尾 === '成功' ? '玩法状态.成功' : '玩法状态.失败');
    容器.appendChild(收尾);
  }
  if (数据.备注) {
    const 备注 = document.createElement('div');
    备注.className = 'playstatus-note';
    备注.textContent = 数据.备注;
    容器.appendChild(备注);
  }
}

const 样式 = `
.play-status{position:fixed;left:clamp(12px,1.6vw,24px);top:clamp(96px,14vh,150px);min-width:210px;max-width:min(320px,38vw);padding:10px 12px;border-radius:10px;background:rgba(8,12,18,.72);border:1px solid rgba(140,200,255,.22);color:#eaf3ff;font:600 13px/1.35 'Barlow Condensed','Overpass',sans-serif;letter-spacing:.02em;pointer-events:none;z-index:45}
.play-status.hidden{display:none}
.playstatus-title{font-size:14px;font-weight:800;letter-spacing:.08em;color:#ffd34d;margin-bottom:6px}
.playstatus-rows{display:grid;grid-template-columns:auto 1fr;gap:2px 10px;margin:0}
.playstatus-rows dt{color:rgba(214,232,255,.72);font-weight:600;min-height:22px;display:flex;align-items:center}
.playstatus-rows dd{margin:0;text-align:right;font-weight:700;min-height:22px;display:flex;align-items:center;justify-content:flex-end}
.playstatus-rows dd[data-强调='1']{color:#7ee0ff}
.playstatus-result{margin-top:8px;padding:6px 8px;border-radius:8px;text-align:center;font-weight:800;letter-spacing:.1em;min-height:44px;display:flex;align-items:center;justify-content:center}
.playstatus-成功{background:rgba(64,190,120,.22);color:#a8ffcd;border:1px solid rgba(110,235,170,.45)}
.playstatus-失败{background:rgba(200,60,70,.22);color:#ffc2c7;border:1px solid rgba(255,140,150,.45)}
.playstatus-note{margin-top:6px;font-size:11px;line-height:1.3;color:rgba(214,232,255,.6)}
@media (max-width:720px){.play-status{left:8px;right:8px;max-width:none;top:auto;bottom:calc(96px + env(safe-area-inset-bottom))}}
`;

export function 注入状态条样式(): void {
  if (typeof document === 'undefined' || !document.head) return;
  if (document.getElementById('play-status-style')) return;
  const 节点 = document.createElement('style');
  节点.id = 'play-status-style';
  节点.textContent = 样式;
  document.head.appendChild(节点);
}

export function 取状态条容器(): HTMLElement | null {
  if (typeof document === 'undefined' || !document.body) return null;
  const 已有 = document.getElementById('play-status');
  if (已有) return 已有;
  const 容器 = document.createElement('section');
  容器.id = 'play-status';
  容器.className = 'play-status hidden';
  容器.setAttribute('aria-live', 'polite');
  document.body.appendChild(容器);
  return 容器;
}
