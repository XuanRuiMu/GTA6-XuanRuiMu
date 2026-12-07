import { 取文本 } from '../locales/index.js';
import { 原生任务索引 } from '../../shared/domain/任务数据.js';

export type 任务界面项 = {
  id: string;
  名称: string;
  英文原名: string;
  章节: number;
  章内顺序: number;
  状态: string;
  status: string;
  已完成步骤: number;
  总步骤: number;
  当前步骤: number;
  原型: string;
  步骤描述: string;
  剩余秒: number | null;
  奖励现金: number;
  奖励其他: string[];
  前置: string[];
  前置满足: boolean;
  可接: boolean;
  原生: boolean;
  steps: string[];
  step: number;
  选项: string[];
  titleKey: string;
  descriptionKey: string;
  类型: string;
  reward: number;
};

export type 任务分组 = { 章节: number; 任务: 任务界面项[] };
export type 任务界面动作 = { 接取: (任务id: string) => void; 放弃: () => void; 互动: () => void; 继续: () => void; 攻击: () => void; 抉择: (选项: string) => void };
export type 任务目标项 = { 任务id?: string; 原型?: string; 参数?: Record<string, unknown>; 步骤描述?: string; x?: number; z?: number; 半径?: number };

export type 任务对白字段 = '简报' | '提示' | '成功' | '失败';

export function 任务对白文本(任务id: unknown, 字段: 任务对白字段): string {
  const 定义 = typeof 任务id === 'string' ? 原生任务索引[任务id] : undefined;
  const 键 = 定义?.对白?.[字段];
  return 键 ? 取文本(键) : '';
}

export function 章节名称(章节: number): string {
  return 取文本('任务.章节').replace('{章节}', String(Math.max(0, Math.floor(章节))));
}

export function 状态名称(任务: 任务界面项): string {
  if (任务.状态 === '进行中') return 取文本('任务.进行中');
  if (任务.状态 === '已完成') return 取文本('任务.已完成');
  if (任务.状态 === '失败') return 取文本('任务.失败');
  if (任务.状态 === '已错过') return 取文本('任务.已错过');
  if (任务.状态 === '未解锁') return 取文本('任务.未解锁');
  return 取文本('任务.可接');
}

export function 状态样式(任务: 任务界面项): string {
  if (任务.状态 === '进行中') return 'active';
  if (任务.状态 === '已完成') return 'completed';
  if (任务.状态 === '失败' || 任务.状态 === '已错过') return 'failed';
  return 'available';
}

export function 按章节分组(列表: readonly 任务界面项[]): 任务分组[] {
  const 分组 = new Map<number, 任务界面项[]>();
  for (const 任务 of 列表) {
    const 章节 = Math.max(0, Math.floor(Number.isFinite(任务.章节) ? 任务.章节 : 0));
    const 组 = 分组.get(章节);
    if (组) 组.push(任务);
    else 分组.set(章节, [任务]);
  }
  return [...分组.entries()]
    .sort((左, 右) => 左[0] - 右[0])
    .map(([章节, 任务]) => ({ 章节, 任务: [...任务].sort((左, 右) => 左.章内顺序 - 右.章内顺序) }));
}

export function 任务进度文本(任务: 任务界面项): string {
  return 取文本('任务.目标进度').replace('{当前}', String(Math.max(0, 任务.已完成步骤))).replace('{总数}', String(Math.max(1, 任务.总步骤)));
}

export function 任务奖励文本(任务: 任务界面项): string {
  if (任务.奖励现金 > 0) return `${取文本('任务.奖励')} $${Math.round(任务.奖励现金).toLocaleString('en-US')}`;
  if (任务.奖励其他.length > 0) return `${取文本('任务.奖励')} ${任务.奖励其他.join('、')}`;
  return `${取文本('任务.奖励')} ${取文本('任务.无奖励')}`;
}

export function 任务目标文本(任务: 任务界面项): string {
  if (任务.状态 !== '进行中') return '';
  if (任务.原生 && 任务.步骤描述) return 任务.步骤描述;
  const 步骤 = 任务.steps[Math.min(Math.max(0, 任务.step), Math.max(0, 任务.steps.length - 1))];
  return typeof 步骤 === 'string' ? 取文本(`任务.步骤.${步骤}`) : '';
}

export function 可接取任务(任务: 任务界面项): boolean {
  return 任务.可接 && 任务.状态 !== '进行中' && 任务.状态 !== '已完成';
}

export function 可放弃任务(任务: 任务界面项): boolean {
  return 任务.状态 === '进行中';
}

export function 任务导航点(目标: 任务目标项 | null | undefined, 名称: string): { x: number; z: number; 名称: string } | null {
  if (!目标 || !Number.isFinite(目标.x) || !Number.isFinite(目标.z)) return null;
  return { x: Number(目标.x), z: Number(目标.z), 名称 };
}

export function 任务剩余时间文本(任务: 任务界面项): string {
  if (任务.剩余秒 === null || !Number.isFinite(任务.剩余秒)) return '';
  return 取文本('任务.剩余时间').replace('{秒}', String(Math.max(0, Math.ceil(任务.剩余秒))));
}

function 元素(标签: string, 类名?: string, 文本?: string): HTMLElement {
  const 节点 = document.createElement(标签);
  if (类名) 节点.className = 类名;
  if (文本 !== undefined) 节点.textContent = 文本;
  return 节点;
}

export function 渲染任务界面(容器: HTMLElement, 列表: readonly 任务界面项[], 动作: 任务界面动作): void {
  容器.replaceChildren();
  if (列表.length === 0) {
    容器.appendChild(元素('div', 'mission-empty', 取文本('任务.暂无任务')));
    return;
  }
  const 当前任务 = 列表.find((任务) => 任务.状态 === '进行中');
  const 名称表 = new Map(列表.map((任务) => [任务.id, 任务.名称]));
  for (const 组 of 按章节分组(列表)) {
    const 章 = 元素('div', 'mission-chapter');
    const 标题 = 元素('span', 'mission-chapter-title', 章节名称(组.章节));
    const 计数 = 元素('span', 'mission-chapter-count', `${组.任务.filter((任务) => 任务.状态 === '已完成').length}/${组.任务.length}`);
    章.append(标题, 计数);
    容器.appendChild(章);
    for (const 任务 of 组.任务) {
      const 是否当前 = 当前任务?.id === 任务.id;
      const 卡片 = document.createElement('div');
      卡片.className = `mission-entry ${状态样式(任务)}${是否当前 ? ' active' : ''}`;
      卡片.dataset.missionId = 任务.id;
      卡片.dataset.状态 = 任务.状态;

      const 头 = 元素('div', 'mission-head');
      头.append(元素('span', 'mission-title', 任务.名称), 元素('span', `mission-badge ${状态样式(任务)}`, 状态名称(任务)));

      const 描述 = 元素('p', 'mission-desc', 取文本(任务.descriptionKey));
      const 元信息 = 元素('div', 'mission-meta');
      元信息.append(元素('span', '', 任务进度文本(任务)), 元素('span', '', 任务奖励文本(任务)));
      if (任务.剩余秒 !== null) 元信息.appendChild(元素('span', 'mission-timer', 任务剩余时间文本(任务)));

      卡片.append(头, 描述, 元信息);
      const 简报 = 任务.原生 ? 任务对白文本(任务.id, '简报') : '';
      if (简报) 卡片.appendChild(元素('p', 'mission-brief-line', 简报));
      const 目标文本 = 任务目标文本(任务);
      if (目标文本) 卡片.appendChild(元素('div', 'mission-objective', `${取文本('任务.当前目标')}：${目标文本}`));
      if (任务.状态 !== '已完成' && 任务.前置.length > 0) {
        const 前置 = 元素('div', 'mission-objective', `${取文本('任务.前置')}：${任务.前置.map((编号) => 名称表.get(编号) ?? 编号).join('、')}${任务.前置满足 ? '' : ` · ${取文本('任务.前置未满足')}`}`);
        if (!任务.前置满足) 前置.style.color = '#ff6b6b';
        卡片.appendChild(前置);
      }

      const 操作 = 元素('div', 'mission-actions');
      if (可接取任务(任务)) {
        const 按钮 = document.createElement('button');
        按钮.type = 'button';
        按钮.className = 'mission-action accept';
        按钮.textContent = 取文本('任务.接取');
        按钮.addEventListener('click', () => 动作.接取(任务.id));
        操作.appendChild(按钮);
      }
      if (可放弃任务(任务)) {
        const 按钮 = document.createElement('button');
        按钮.type = 'button';
        按钮.className = 'mission-action abort';
        按钮.textContent = 取文本('任务.放弃');
        按钮.addEventListener('click', () => 动作.放弃());
        操作.appendChild(按钮);
      }
      if (任务.原生 && 任务.状态 === '进行中') {
        if (['交互', '对话', '拾取', '支付', '改装', '侦察', '拍照', '放置', '护送', '跟随', '制伏'].includes(任务.原型)) {
          const 按钮 = document.createElement('button');
          按钮.type = 'button';
          按钮.className = 'mission-action interact';
          按钮.textContent = 取文本('任务.互动');
          按钮.addEventListener('click', () => 动作.互动());
          操作.appendChild(按钮);
        } else if (任务.原型 === '清场') {
          const 按钮 = document.createElement('button');
          按钮.type = 'button';
          按钮.className = 'mission-action attack';
          按钮.textContent = 取文本('任务.攻击');
          按钮.addEventListener('click', () => 动作.攻击());
          操作.appendChild(按钮);
        } else if (任务.原型 === '过场') {
          const 按钮 = document.createElement('button');
          按钮.type = 'button';
          按钮.className = 'mission-action confirm';
          按钮.textContent = 取文本('任务.继续');
          按钮.addEventListener('click', () => 动作.继续());
          操作.appendChild(按钮);
        } else if (任务.原型 === '抉择') {
          for (const 选项 of 任务.选项) {
            const 按钮 = document.createElement('button');
            按钮.type = 'button';
            按钮.className = 'mission-action choose';
            按钮.textContent = 取文本(选项);
            按钮.addEventListener('click', () => 动作.抉择(选项));
            操作.appendChild(按钮);
          }
        }
      }
      if (操作.childElementCount > 0) 卡片.appendChild(操作);
      容器.appendChild(卡片);
    }
  }
}

export function 目标变化文案(前一: unknown, 后一: unknown): string {
  const 前 = typeof 前一 === 'string' ? 前一.trim() : '';
  const 后 = typeof 后一 === 'string' ? 后一.trim() : '';
  if (!后 || 前 === 后) return '';
  return 取文本('演出.新目标').replace('{目标}', 后);
}
