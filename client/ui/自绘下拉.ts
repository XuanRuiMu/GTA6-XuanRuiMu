import { 动效曲线令牌, 动效时长令牌, 播放动效 } from './动效偏好.js';

export type 下拉选项 = { 值: string; 文案: string; 代号?: string; 禁用?: boolean };

export type 下拉搜索参数 = {
  占位: string;
  无匹配: string;
  过滤: (选项: 下拉选项, 词: string) => boolean;
};

export type 自绘下拉参数 = {
  编号: string;
  取选项: () => readonly 下拉选项[];
  取值: () => string;
  变更: (选择: 下拉选项) => boolean | void;
  无障碍标签?: () => string;
  禁用?: boolean;
  选中后?: () => void;
  最多显示?: number;
  皮肤?: string;
  搜索?: 下拉搜索参数;
  外部触发器?: HTMLElement;
  遮罩?: boolean;
  最大高上限?: number;
  动效?: boolean;
  宽度下限?: number;
};

export type 自绘下拉控制器 = {
  触发器: HTMLElement;
  已展开(): boolean;
  展开(): void;
  收起(): void;
  刷新(): void;
  设禁用(禁用: boolean): void;
  销毁(): void;
};

export type 锚点矩形 = { 上: number; 下: number; 左: number; 宽: number };
export type 浮层尺寸 = { 宽: number; 高: number };
export type 视口尺寸 = { 宽: number; 高: number };
export type 浮层位置 = { 方向: '上' | '下'; 左: number; 顶: number; 最大高: number };

export const 浮层边距 = 8;
export const 浮层缝隙 = 4;
export const 浮层最小高 = 160;
export const 浮层默认上限 = 320;

export function 计算浮层位置(锚: 锚点矩形, 浮层: 浮层尺寸, 视口: 视口尺寸): 浮层位置 {
  const 下可用 = 视口.高 - 锚.下 - 浮层缝隙 - 浮层边距;
  const 上可用 = 锚.上 - 浮层缝隙 - 浮层边距;
  const 最大高 = Math.min(Math.max(下可用, 上可用, 浮层最小高), 视口.高 - 浮层边距 * 2);
  const 高 = Math.min(浮层.高, 最大高);
  const 左 = Math.max(浮层边距, Math.min(锚.左, 视口.宽 - 浮层.宽 - 浮层边距));
  const 放上 = 上可用 >= 高 && 下可用 < 高;
  const 顶 = 放上 ? 锚.上 - 高 - 浮层缝隙 : 锚.下 + 浮层缝隙;
  return {
    方向: 放上 ? '上' : '下',
    左,
    顶: Math.max(浮层边距, Math.min(顶, 视口.高 - 高 - 浮层边距)),
    最大高
  };
}

export function 选项索引(选项们: readonly 下拉选项[], 值: string): number {
  return 选项们.findIndex(项 => 项.值 === 值);
}

export function 下一个高亮索引(选项们: readonly 下拉选项[], 当前: number, 方向: 1 | -1): number {
  const 总 = 选项们.length;
  if (总 === 0) return -1;
  let 序 = 当前;
  for (let 步 = 0; 步 < 总; 步 += 1) {
    序 = (序 + 方向 + 总) % 总;
    if (!选项们[序]?.禁用) return 序;
  }
  return -1;
}

export function 边界高亮索引(选项们: readonly 下拉选项[], 从末尾: boolean): number {
  if (从末尾) {
    for (let 序 = 选项们.length - 1; 序 >= 0; 序 -= 1) if (!选项们[序].禁用) return 序;
    return -1;
  }
  for (let 序 = 0; 序 < 选项们.length; 序 += 1) if (!选项们[序].禁用) return 序;
  return -1;
}

type 内部下拉 = {
  触发器: HTMLElement;
  浮层元素(): HTMLElement | null;
  遮罩元素(): HTMLElement | null;
  定位(): void;
  关浮层(归还焦点: boolean): void;
};

const 展开集合 = new Set<内部下拉>();
let 外部监听已装 = false;

export function 有展开下拉(): boolean {
  return 展开集合.size > 0;
}

export function 收起全部下拉(): number {
  const 目标们 = [...展开集合];
  for (const 控 of 目标们) 控.关浮层(false);
  return 目标们.length;
}

export function 下拉接管事件(目标: EventTarget | null): boolean {
  if (展开集合.size === 0) return false;
  const 节点 = 目标 as Node | null;
  for (const 控 of 展开集合) {
    if (!节点) return true;
    if (控.触发器.contains(节点) || 控.浮层元素()?.contains(节点) === true) return true;
  }
  return false;
}

function 装外部监听(): void {
  if (外部监听已装) return;
  外部监听已装 = true;
  document.addEventListener('pointerdown', (事件: PointerEvent) => {
    for (const 控 of [...展开集合]) {
      const 目标 = 事件.target as Node | null;
      if (目标 && (控.浮层元素()?.contains(目标) === true || 控.触发器.contains(目标))) continue;
      const 点在遮罩 = 目标 === 控.遮罩元素();
      if (点在遮罩) 事件.preventDefault();
      控.关浮层(点在遮罩);
    }
  }, true);
  window.addEventListener('scroll', () => { for (const 控 of 展开集合) 控.定位(); }, true);
  window.addEventListener('resize', () => { for (const 控 of 展开集合) 控.定位(); });
}

export function 创建自绘下拉(参数: 自绘下拉参数): 自绘下拉控制器 {
  const 皮肤 = 参数.皮肤 ?? '自绘下拉';
  const 列表编号 = `${参数.编号}-列表`;
  const 浮层编号 = `${参数.编号}-浮层`;
  const 最大高上限 = 参数.最大高上限 ?? 浮层默认上限;

  const 无障碍标签 = 参数.无障碍标签;
  const 最多显示 = 参数.最多显示 ?? 200;
  let 浮层: HTMLElement | null = null;
  let 遮罩: HTMLElement | null = null;
  let 列表: HTMLElement | null = null;
  let 搜索框: HTMLInputElement | null = null;
  let 值文: HTMLElement | null = null;
  let 搜索词 = '';
  let 选项们: 下拉选项[] = [];
  let 选项元素们: HTMLElement[] = [];
  let 高亮索引 = -1;
  let 已开 = false;
  let 已销毁 = false;

  const 触发器 = 参数.外部触发器 ?? 建触发器();

  function 建触发器(): HTMLButtonElement {
    const 钮 = document.createElement('button');
    钮.type = 'button';
    钮.id = 参数.编号;
    钮.className = `${皮肤}-触发器`;
    const 文本 = document.createElement('span');
    文本.className = `${皮肤}-值`;
    值文 = 文本;
    const 箭头 = document.createElement('span');
    箭头.className = `${皮肤}-箭头`;
    箭头.setAttribute('aria-hidden', 'true');
    钮.append(文本, 箭头);
    return 钮;
  }

  触发器.setAttribute('role', 'combobox');
  触发器.setAttribute('aria-haspopup', 'listbox');
  触发器.setAttribute('aria-expanded', 'false');
  触发器.setAttribute('aria-controls', 列表编号);

  function 设禁用(禁用: boolean): void {
    触发器.setAttribute('aria-disabled', String(禁用));
    const 可写 = 触发器 as HTMLButtonElement;
    if ('disabled' in 可写) 可写.disabled = 禁用;
  }
  设禁用(参数.禁用 === true);

  const 点击处理 = (事件: MouseEvent): void => {
    if (参数.外部触发器) 事件.stopPropagation();
    if (已开) 关浮层(false); else 展开();
  };

  const 按键处理 = (事件: KeyboardEvent): void => {
    if (事件.key === 'Escape' && 已开) {
      关浮层(true);
      事件.preventDefault();
      事件.stopPropagation();
      return;
    }
    if (!已开) {
      if (事件.key === 'ArrowDown' || 事件.key === 'ArrowUp') {
        展开();
        事件.preventDefault();
      }
      return;
    }
    switch (事件.key) {
      case 'ArrowDown':
        高亮移动(1);
        事件.preventDefault();
        break;
      case 'ArrowUp':
        高亮移动(-1);
        事件.preventDefault();
        break;
      case 'Home': {
        const 序 = 边界高亮索引(选项们, false);
        if (序 >= 0) 高亮设(序);
        事件.preventDefault();
        break;
      }
      case 'End': {
        const 序 = 边界高亮索引(选项们, true);
        if (序 >= 0) 高亮设(序);
        事件.preventDefault();
        break;
      }
      case 'Enter': {
        const 项 = 选项们[高亮索引];
        if (项 && !项.禁用) 选中(项);
        事件.preventDefault();
        break;
      }
      case ' ': {
        if (事件.target === 搜索框) break;
        const 项 = 选项们[高亮索引];
        if (项 && !项.禁用) 选中(项);
        事件.preventDefault();
        break;
      }
      case 'Tab':
        关浮层(false);
        break;
      default:
        break;
    }
  };

  触发器.addEventListener('click', 点击处理);
  触发器.addEventListener('keydown', 按键处理);

  function 建浮层(): void {
    const 新浮层 = document.createElement('div');
    新浮层.id = 浮层编号;
    新浮层.className = `${皮肤}-浮层`;
    if (参数.搜索) {
      const 搜 = document.createElement('input');
      搜.type = 'text';
      搜.className = `${皮肤}-搜索`;
      搜.autocomplete = 'off';
      搜.placeholder = 参数.搜索.占位;
      搜.setAttribute('aria-label', 参数.搜索.占位);
      搜.setAttribute('aria-controls', 列表编号);
      搜.addEventListener('input', () => { 搜索词 = 搜.value; 渲染选项(); });
      新浮层.appendChild(搜);
      搜索框 = 搜;
    }
    const 新列表 = document.createElement('div');
    新列表.id = 列表编号;
    新列表.className = `${皮肤}-列表`;
    新列表.setAttribute('role', 'listbox');
    const 标签文本 = 无障碍标签?.();
    if (标签文本) 新列表.setAttribute('aria-label', 标签文本);
    新浮层.appendChild(新列表);
    新浮层.addEventListener('keydown', 按键处理);
    浮层 = 新浮层;
    列表 = 新列表;
    if (参数.遮罩) {
      const 新遮罩 = document.createElement('div');
      新遮罩.className = `${皮肤}-遮罩`;
      遮罩 = 新遮罩;
    } else {
      遮罩 = null;
    }
  }

  function 渲染选项(): void {
    if (!列表) return;
    const 全部 = 参数.取选项();
    const 词 = 搜索词.trim();
    const 命中 = 词 === '' ? [...全部] : 全部.filter(项 => 参数.搜索 ? 参数.搜索.过滤(项, 词) : false);
    const 候选 = 命中.slice(0, 最多显示);
    选项们 = [...候选];
    选项元素们 = [];
    const 当前值 = 参数.取值();
    const 子们: HTMLElement[] = [];
    候选.forEach((项, 序) => {
      const 元素 = document.createElement('div');
      元素.className = `${皮肤}-选项`;
      元素.id = `${参数.编号}-选项-${序}`;
      元素.setAttribute('role', 'option');
      元素.setAttribute('aria-selected', String(项.值 === 当前值));
      if (项.禁用) 元素.setAttribute('aria-disabled', 'true');
      if (项.代号 === undefined) {
        元素.textContent = 项.文案;
      } else {
        const 号 = document.createElement('span');
        号.className = `${皮肤}-选项-号`;
        号.textContent = 项.代号;
        const 名 = document.createElement('span');
        名.className = `${皮肤}-选项-名`;
        名.textContent = 项.文案;
        元素.append(号, 名);
      }
      元素.addEventListener('click', () => { if (!项.禁用) 选中(项); });
      元素.addEventListener('pointerenter', () => { 高亮设(序, false); });
      子们.push(元素);
      选项元素们.push(元素);
    });
    列表.replaceChildren(...子们);
    if (候选.length === 0 && 参数.搜索) {
      const 空 = document.createElement('p');
      空.className = `${皮肤}-空`;
      空.textContent = 参数.搜索.无匹配;
      列表.appendChild(空);
    }
  }

  function 高亮设(序: number, 滚动 = true): void {
    高亮索引 = 序;
    选项元素们.forEach((元素, 位) => { 元素.classList.toggle(`${皮肤}-高亮`, 位 === 序); });
    const 目标 = 选项元素们[序] ?? null;
    if (!目标) {
      触发器.removeAttribute('aria-activedescendant');
      搜索框?.removeAttribute('aria-activedescendant');
      return;
    }
    触发器.setAttribute('aria-activedescendant', 目标.id);
    搜索框?.setAttribute('aria-activedescendant', 目标.id);
    if (滚动) 目标.scrollIntoView({ block: 'nearest' });
  }

  function 高亮移动(方向: 1 | -1): void {
    const 序 = 下一个高亮索引(选项们, 高亮索引, 方向);
    if (序 >= 0) 高亮设(序);
  }

  function 选中(项: 下拉选项): void {
    if (参数.变更(项) === false) {
      刷新();
      return;
    }
    更新触发器显示();
    关浮层(true);
    参数.选中后?.();
  }

  function 定位(): void {
    if (!浮层) return;
    const 盒 = 触发器.getBoundingClientRect();
    const 视宽 = document.documentElement.clientWidth;
    const 视高 = document.documentElement.clientHeight;
    const 位置 = 计算浮层位置(
      { 上: 盒.top, 下: 盒.bottom, 左: 盒.left, 宽: 盒.width },
      { 宽: 浮层.offsetWidth, 高: 浮层.offsetHeight },
      { 宽: 视宽, 高: 视高 }
    );
    浮层.style.left = `${位置.左}px`;
    浮层.style.top = `${位置.顶}px`;
    浮层.style.maxHeight = `${Math.min(最大高上限, 位置.最大高)}px`;
    if (参数.宽度下限 !== undefined) 浮层.style.width = `${Math.max(盒.width, 参数.宽度下限)}px`;
    浮层.dataset.方向 = 位置.方向;
  }

  function 播放进场(): void {
    if (!浮层) return;
    const 动画 = 播放动效(浮层, [
      { opacity: '0', transform: 'translateY(-4px) scale(.97)' },
      { opacity: '1', transform: 'none' }
    ], { duration: 动效时长令牌.下拉进场, easing: 动效曲线令牌.弹出 });
    if (!动画) return;
    浮层.classList.add(`${皮肤}-动效`);
    void 动画.finished.then(() => { 动画.cancel(); }, () => { 动画.cancel(); });
  }

  function 播放退场(元素: HTMLElement, 完成: () => void): void {
    const 动画 = 播放动效(元素, [
      { opacity: '1', transform: 'none' },
      { opacity: '0', transform: 'translateY(-2px) scale(.98)' }
    ], { duration: 动效时长令牌.下拉退场, easing: 动效曲线令牌.退场 });
    if (!动画) {
      完成();
      return;
    }
    void 动画.finished.then(() => { 动画.cancel(); 完成(); }, () => { 动画.cancel(); 完成(); });
  }

  function 展开(): void {
    if (已开 || 已销毁) return;
    for (const 其他 of [...展开集合]) 其他.关浮层(false);
    已开 = true;
    展开集合.add(内部);
    装外部监听();
    建浮层();
    if (遮罩) document.body.appendChild(遮罩);
    if (浮层) document.body.appendChild(浮层);
    触发器.setAttribute('aria-expanded', 'true');
    渲染选项();
    定位();
    const 序 = 选项索引(选项们, 参数.取值());
    高亮设(序 >= 0 ? 序 : 边界高亮索引(选项们, false), false);
    if (参数.动效 !== false) 播放进场();
    搜索框?.focus();
  }

  function 关浮层(归还焦点: boolean): void {
    if (!已开) return;
    已开 = false;
    展开集合.delete(内部);
    触发器.setAttribute('aria-expanded', 'false');
    触发器.removeAttribute('aria-activedescendant');
    const 旧浮层 = 浮层;
    const 旧遮罩 = 遮罩;
    浮层 = null;
    列表 = null;
    搜索框 = null;
    选项元素们 = [];
    选项们 = [];
    高亮索引 = -1;
    搜索词 = '';
    const 清理 = (): void => {
      旧浮层?.remove();
      旧遮罩?.remove();
    };
    if (旧浮层 && 参数.动效 !== false) 播放退场(旧浮层, 清理); else 清理();
    if (归还焦点) 触发器.focus();
  }

  function 更新触发器显示(): void {
    if (参数.外部触发器 || !值文) return;
    const 值 = 参数.取值();
    const 项 = 参数.取选项().find(候选 => 候选.值 === 值);
    值文.textContent = 项 ? 项.文案 : 值;
  }

  function 刷新(): void {
    更新触发器显示();
    if (!已开) return;
    渲染选项();
    const 序 = 选项索引(选项们, 参数.取值());
    高亮设(序 >= 0 ? 序 : 边界高亮索引(选项们, false), false);
    定位();
  }

  function 销毁(): void {
    if (已销毁) return;
    已销毁 = true;
    关浮层(false);
    触发器.removeEventListener('click', 点击处理);
    触发器.removeEventListener('keydown', 按键处理);
  }

  const 内部: 内部下拉 = {
    触发器,
    浮层元素: () => 浮层,
    遮罩元素: () => 遮罩,
    定位,
    关浮层
  };

  更新触发器显示();

  return {
    触发器,
    已展开: () => 已开,
    展开,
    收起: () => { 关浮层(false); },
    刷新,
    设禁用,
    销毁
  };
}
