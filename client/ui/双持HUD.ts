import { 武器表, 武器顺序, 是武器编号 } from '../../shared/domain/武器定义.js';
import { 取文本 } from '../locales/index.js';

export const 双持可用武器: readonly string[] = Object.freeze(武器顺序.filter(编号 => 武器表[编号].携行类别 === '手枪'));
export const 双持HUD容器id = 'dual-wield-hud';
export const 副手确认超时毫秒 = 1200;

export type 双持手 = '左' | '右';

type 武器槽数据 = { magazine?: unknown; reserve?: unknown };

export type 副手数据 = { 武器id?: unknown; magazine?: unknown; reserve?: unknown } | null;

export type 双持块 = {
  手: 双持手;
  标签: string;
  弹匣: number;
  备弹: number;
  剪影: string;
  活动: boolean;
  共用弹池: boolean;
};

export type 双持视图数据 = {
  显示: boolean;
  武器名称: string;
  主动手: 双持手;
  块: 双持块[];
  提示: string;
  服务端副手: boolean;
};

function 数值(值: unknown, 回退 = 0): number {
  return typeof 值 === 'number' && Number.isFinite(值) ? 值 : 回退;
}

export function 双持可用(武器: unknown): boolean {
  return typeof 武器 === 'string' && 双持可用武器.includes(武器);
}

export function 双持视图(状态: {
  weapon?: unknown;
  weapons?: Record<string, 武器槽数据 | undefined>;
  主动手?: 双持手;
  副手?: 副手数据;
} = {}): 双持视图数据 {
  const 武器 = typeof 状态.weapon === 'string' ? 状态.weapon : 'fists';
  const 定义 = 是武器编号(武器) ? 武器表[武器] : null;
  const 槽 = 状态.weapons?.[武器];
  const 主动手: 双持手 = 状态.主动手 === '左' ? '左' : '右';
  const 主弹匣 = Math.max(0, Math.floor(数值(槽?.magazine)));
  const 主备弹 = Math.max(0, Math.floor(数值(槽?.reserve)));
  const 副手 = 状态.副手 && typeof 状态.副手 === 'object' ? 状态.副手 : null;
  const 副手匹配 = 副手?.武器id === 武器;
  const 显示 = 副手匹配 && 双持可用(武器) && Boolean(槽);
  const 副弹匣 = 副手匹配 ? Math.max(0, Math.floor(数值(副手?.magazine))) : 主弹匣;
  const 副备弹 = 副手匹配 ? Math.max(0, Math.floor(数值(副手?.reserve))) : 主备弹;
  const 块: 双持块[] = (['左', '右'] as const).map(手 => {
    const 主手 = 手 === 主动手;
    return {
      手,
      标签: 手 === '左' ? 取文本('双持.左手') : 取文本('双持.右手'),
      弹匣: 主手 ? 主弹匣 : 副弹匣,
      备弹: 主手 ? 主备弹 : 副备弹,
      剪影: 武器,
      活动: 主手,
      共用弹池: !副手匹配
    };
  });
  return {
    显示,
    武器名称: 定义 ? 取文本(定义.nameKey) : '',
    主动手,
    块,
    提示: 取文本('双持.提示'),
    服务端副手: 副手匹配
  };
}

export function 主动手反馈(主动手: 双持手): string {
  return 取文本('双持.主动手').replace('{手}', 主动手 === '左' ? 取文本('双持.左手') : 取文本('双持.右手'));
}

function 注入样式(): void {
  if (typeof document === 'undefined' || !document.head) return;
  if (document.getElementById('dual-wield-style')) return;
  const 样式 = document.createElement('style');
  样式.id = 'dual-wield-style';
  样式.textContent = `
#${双持HUD容器id}{position:fixed;right:26px;bottom:156px;z-index:58;display:none;flex-direction:column;gap:6px;padding:9px 12px 10px;min-width:198px;background:rgba(10,14,20,0.72);border:1px solid rgba(255,255,255,0.16);border-radius:10px;color:#f4f8ff;font-family:system-ui,sans-serif;pointer-events:none;backdrop-filter:blur(3px);box-shadow:0 8px 22px rgba(0,0,0,0.42)}
#${双持HUD容器id}[data-visible="1"]{display:flex}
#${双持HUD容器id} .dual-title{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:12px;letter-spacing:.08em;color:#c8d6e6}
#${双持HUD容器id} .dual-badge{padding:1px 7px;border-radius:999px;background:#f0a23c;color:#20160a;font-weight:800;font-size:10px;letter-spacing:.06em}
#${双持HUD容器id} .dual-hands{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#${双持HUD容器id} .dual-hand{display:flex;flex-direction:column;align-items:center;gap:3px;padding:6px 8px;border-radius:8px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);transition:background .12s,border-color .12s}
#${双持HUD容器id} .dual-hand[data-active="1"]{background:rgba(240,162,60,0.18);border-color:#f0a23c}
#${双持HUD容器id} .dual-hand[data-flash="1"]{animation:dual-flash .42s ease-out}
@keyframes dual-flash{0%{background:rgba(240,162,60,0.55)}100%{background:rgba(240,162,60,0.18)}}
#${双持HUD容器id} .dual-silhouette{width:46px;height:22px;background:#e6eef8;clip-path:polygon(0 58%,58% 58%,58% 22%,100% 22%,100% 0,66% 0,66% 44%,0 44%)}
#${双持HUD容器id} .dual-hand[data-hand="左"] .dual-silhouette{transform:scaleX(-1)}
#${双持HUD容器id} .dual-label{font-size:11px;color:#9fb2c6}
#${双持HUD容器id} .dual-ammo{font-variant-numeric:tabular-nums;font-size:17px;font-weight:800;letter-spacing:.02em}
#${双持HUD容器id} .dual-ammo small{font-size:11px;font-weight:650;color:#9fb2c6}
#${双持HUD容器id} .dual-hint{font-size:11px;color:#9fb2c6;text-align:center}
#${双持HUD容器id} .dual-shared{font-size:10px;color:#7f8fa3;text-align:center}
`;
  document.head.appendChild(样式);
}

export class 双持HUD {
  private 容器: HTMLElement | null = null;
  private 标题: HTMLElement | null = null;
  private 手块 = new Map<双持手, HTMLElement>();
  private 弹药节点 = new Map<双持手, HTMLElement>();
  private 提示节点: HTMLElement | null = null;
  private 共用节点: HTMLElement | null = null;
  private 上次主动手: 双持手 | null = null;
  private 闪烁计时: number | null = null;

  挂载(): HTMLElement | null {
    if (typeof document === 'undefined' || !document.body) return null;
    if (this.容器 && this.容器.isConnected) return this.容器;
    注入样式();
    const 容器 = document.createElement('div');
    容器.id = 双持HUD容器id;
    容器.dataset.visible = '0';
    const 标题行 = document.createElement('div');
    标题行.className = 'dual-title';
    const 武器名 = document.createElement('span');
    武器名.dataset.dualWeapon = '1';
    const 徽章 = document.createElement('span');
    徽章.className = 'dual-badge';
    徽章.textContent = 取文本('双持.徽章');
    标题行.append(武器名, 徽章);
    const 手列 = document.createElement('div');
    手列.className = 'dual-hands';
    for (const 手 of ['左', '右'] as const) {
      const 块 = document.createElement('div');
      块.className = 'dual-hand';
      块.dataset.hand = 手;
      块.dataset.active = '0';
      块.dataset.flash = '0';
      const 剪影 = document.createElement('div');
      剪影.className = 'dual-silhouette';
      剪影.dataset.silhouette = 手;
      const 标签 = document.createElement('span');
      标签.className = 'dual-label';
      标签.dataset.dualLabel = 手;
      const 弹药 = document.createElement('span');
      弹药.className = 'dual-ammo';
      弹药.dataset.dualAmmo = 手;
      块.append(剪影, 标签, 弹药);
      手列.appendChild(块);
      this.手块.set(手, 块);
      this.弹药节点.set(手, 弹药);
    }
    const 共用 = document.createElement('div');
    共用.className = 'dual-shared';
    共用.dataset.dualShared = '1';
    共用.textContent = 取文本('双持.共用');
    this.共用节点 = 共用;
    const 提示 = document.createElement('div');
    提示.className = 'dual-hint';
    提示.dataset.dualHint = '1';
    this.提示节点 = 提示;
    容器.append(标题行, 手列, 共用, 提示);
    document.body.appendChild(容器);
    this.容器 = 容器;
    this.标题 = 武器名;
    this.上次主动手 = null;
    return 容器;
  }

  更新(视图: 双持视图数据): void {
    const 容器 = this.挂载();
    if (!容器) return;
    容器.dataset.visible = 视图.显示 ? '1' : '0';
    if (this.标题) this.标题.textContent = 视图.显示 ? 视图.武器名称 : '';
    if (this.提示节点) this.提示节点.textContent = 视图.提示;
    const 独立弹药 = 视图.块.some(块 => !块.共用弹池);
    if (this.共用节点) {
      this.共用节点.style.display = 独立弹药 ? 'none' : 'block';
      this.共用节点.textContent = 取文本('双持.共用');
    }
    const 换手 = this.上次主动手 !== null && this.上次主动手 !== 视图.主动手;
    for (const 块数据 of 视图.块) {
      const 块 = this.手块.get(块数据.手);
      const 弹药 = this.弹药节点.get(块数据.手);
      if (块) {
        块.dataset.active = 块数据.活动 ? '1' : '0';
        块.dataset.flash = 换手 && 块数据.活动 ? '1' : '0';
        const 标签 = 块.children[1];
        if (标签) 标签.textContent = 块数据.标签;
      }
      if (弹药) {
        弹药.textContent = '';
        const 主值 = document.createElement('span');
        主值.dataset.ammoMag = 块数据.手;
        主值.textContent = String(块数据.弹匣);
        const 斜杠 = document.createElement('small');
        斜杠.textContent = ' / ';
        const 备值 = document.createElement('small');
        备值.dataset.ammoReserve = 块数据.手;
        备值.textContent = String(块数据.备弹);
        弹药.append(主值, 斜杠, 备值);
      }
    }
    if (换手) {
      const 活动块 = this.手块.get(视图.主动手);
      if (活动块) {
        if (this.闪烁计时 !== null) window.clearTimeout(this.闪烁计时);
        this.闪烁计时 = window.setTimeout(() => {
          this.闪烁计时 = null;
          if (活动块.dataset.active === '1') 活动块.dataset.flash = '0';
        }, 460);
      }
    }
    this.上次主动手 = 视图.主动手;
  }

  销毁(): void {
    if (this.闪烁计时 !== null) {
      window.clearTimeout(this.闪烁计时);
      this.闪烁计时 = null;
    }
    this.容器?.remove();
    this.容器 = null;
    this.手块.clear();
    this.弹药节点.clear();
    this.标题 = null;
    this.提示节点 = null;
    this.共用节点 = null;
    this.上次主动手 = null;
  }
}

export const 近战HUD容器id = 'melee-hud';

export type 近战状态视图 = {
  显示: boolean;
  标签: string;
  提示: string;
  可处决: boolean;
  体力比例: number;
};

export function 近战状态视图(自己: Record<string, unknown> | null | undefined, 附近可处决 = false): 近战状态视图 {
  const 近战 = (自己?.近战 ?? {}) as Record<string, unknown>;
  const 阶段 = typeof 近战.阶段 === 'string' ? 近战.阶段 : '待机';
  const 体力 = Number(自己?.体力);
  const 体力比例 = Number.isFinite(体力) ? Math.max(0, Math.min(1, 体力 / 100)) : 1;
  const 被擒 = 近战.被擒 === true;
  const 倒地 = 近战.倒地 === true;
  const 可处决 = 附近可处决;
  const 标签键: Record<string, string> = {
    格挡: '战斗.近战.格挡中',
    闪避: '战斗.近战.闪避中',
    擒拿: '战斗.近战.擒拿中',
    锁喉: '战斗.近战.锁喉中',
    被擒: '战斗.近战.被擒',
    倒地: '战斗.近战.倒地',
    硬直: '战斗.近战.硬直',
    处决: '战斗.近战.处决中',
    挥招: '战斗.近战.出招',
    待机: ''
  };
  const 反击 = 近战.可反击 === true;
  const 标签 = 反击 ? 取文本('战斗.近战.反击窗口') : 取文本(标签键[阶段] ?? '');
  const 提示键 = 可处决 ? '战斗.处决.提示' : 被擒 ? '战斗.近战.挣脱提示' : 倒地 ? '战斗.近战.倒地提示' : '';
  const 提示 = 提示键 ? 取文本(提示键) : '';
  return {
    显示: Boolean(标签) || Boolean(提示),
    标签,
    提示,
    可处决,
    体力比例
  };
}

export class 近战状态HUD {
  private 容器: HTMLElement | null = null;
  private 标签节点: HTMLElement | null = null;
  private 提示节点: HTMLElement | null = null;
  private 体力条: HTMLElement | null = null;

  挂载(): HTMLElement | null {
    if (typeof document === 'undefined' || !document.body) return null;
    if (this.容器 && this.容器.isConnected) return this.容器;
    const 容器 = document.createElement('div');
    容器.id = 近战HUD容器id;
    容器.dataset.visible = '0';
    容器.style.cssText = `position:fixed;left:50%;bottom:184px;transform:translateX(-50%);z-index:57;display:none;flex-direction:column;align-items:center;gap:6px;padding:8px 14px;min-width:180px;background:var(--外观-面-65);border:1px solid var(--外观-线-99);border-radius:10px;color:var(--外观-字-01);font-family:'Barlow Condensed','Inter',system-ui,sans-serif;pointer-events:none;box-shadow:0 8px 22px var(--外观-影-30);`;
    const 标签 = document.createElement('div');
    标签.dataset.meleeLabel = '1';
    标签.style.cssText = 'font-size:13px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;';
    const 提示 = document.createElement('div');
    提示.dataset.meleePrompt = '1';
    提示.style.cssText = 'font-size:12px;letter-spacing:.06em;color:var(--外观-字-21);';
    const 条 = document.createElement('div');
    条.style.cssText = 'width:100%;height:4px;background:var(--外观-面-191);border-radius:2px;overflow:hidden;';
    const 填充 = document.createElement('span');
    填充.dataset.meleeStamina = '1';
    填充.style.cssText = 'display:block;height:100%;width:100%;background:var(--外观-字-24);';
    条.appendChild(填充);
    容器.append(标签, 提示, 条);
    document.body.appendChild(容器);
    this.容器 = 容器;
    this.标签节点 = 标签;
    this.提示节点 = 提示;
    this.体力条 = 填充;
    return 容器;
  }

  更新(视图: 近战状态视图): void {
    const 容器 = this.挂载();
    if (!容器) return;
    容器.dataset.visible = 视图.显示 ? '1' : '0';
    容器.style.display = 视图.显示 ? 'flex' : 'none';
    if (this.标签节点) this.标签节点.textContent = 视图.标签;
    if (this.提示节点) {
      this.提示节点.textContent = 视图.提示;
      this.提示节点.style.display = 视图.提示 ? 'block' : 'none';
    }
    if (this.体力条) this.体力条.style.width = `${Math.round(视图.体力比例 * 100)}%`;
  }

  销毁(): void {
    this.容器?.remove();
    this.容器 = null;
    this.标签节点 = null;
    this.提示节点 = null;
    this.体力条 = null;
  }
}
