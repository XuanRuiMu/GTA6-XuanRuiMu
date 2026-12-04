import { 取文本 } from '../locales/index.js';

export const 玩法层编号 = 'play-stage';

const 样式内容 = `
.play-stage { position: fixed; inset: 0; z-index: 22; display: grid; grid-template-columns: minmax(0, 1fr) minmax(240px, 300px); gap: 16px; padding: clamp(14px, 2vw, 28px); background: radial-gradient(ellipse at 30% 20%, var(--外观-面-70), var(--外观-面-11)); color: var(--外观-字-16); font-family: 'Barlow Condensed', 'Inter', system-ui, sans-serif; pointer-events: auto; }
.play-stage.hidden { display: none; }
.play-stage__main { position: relative; display: grid; place-items: center; min-height: 0; border: 1px solid var(--外观-线-51); background: var(--外观-面-26); box-shadow: inset 0 0 60px var(--外观-影-03); overflow: hidden; }
.play-stage__canvas { display: block; max-width: 100%; max-height: 100%; }
.play-stage__side { display: grid; align-content: start; gap: 12px; min-height: 0; overflow: auto; padding-right: 2px; }
.play-stage__head { display: grid; gap: 3px; padding-bottom: 10px; border-bottom: 1px solid var(--外观-面-184); }
.play-stage__title { font: 800 clamp(20px, 2.2vw, 26px)/1.05 'Barlow Condensed', Impact, sans-serif; letter-spacing: .04em; text-transform: uppercase; }
.play-stage__venue { color: var(--vice-cyan, var(--外观-字-90)); font-size: 13px; letter-spacing: .08em; text-transform: uppercase; }
.play-stage__stat { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; font-size: 14px; color: var(--外观-字-17); }
.play-stage__stat strong { color: var(--外观-字-04); font-size: 18px; font-weight: 700; letter-spacing: .02em; }
.play-stage__stat strong.is-warn { color: var(--warn, var(--外观-字-87)); }
.play-stage__stat strong.is-bad { color: var(--bad, var(--外观-字-113)); }
.play-stage__stat strong.is-ok { color: var(--ok, var(--外观-字-99)); }
.play-stage__block { display: grid; gap: 6px; padding: 10px 0; border-top: 1px solid var(--外观-面-180); }
.play-stage__label { font-size: 11px; letter-spacing: .14em; text-transform: uppercase; color: var(--外观-字-18); }
.play-stage__meter { position: relative; height: 12px; border: 1px solid var(--外观-线-49); background: var(--外观-面-14); overflow: hidden; }
.play-stage__meter-fill { position: absolute; inset: 0 auto 0 0; width: 0; background: linear-gradient(90deg, var(--外观-面-160), var(--外观-面-182)); }
.play-stage__meter-tick { position: absolute; top: -2px; bottom: -2px; width: 2px; background: var(--ok, var(--外观-字-99)); }
.play-stage__chips { display: flex; flex-wrap: wrap; gap: 6px; }
.play-stage__chip { padding: 4px 9px; border: 1px solid var(--外观-线-90); background: var(--外观-面-195); font-size: 12px; letter-spacing: .06em; }
.play-stage__chip.is-active { border-color: var(--vice-cyan, var(--外观-字-90)); background: var(--外观-面-159); color: var(--外观-字-04); }
.play-stage__chip.is-open { color: var(--外观-字-19); }
.play-stage__hint { display: grid; gap: 4px; font-size: 12px; color: var(--外观-字-20); }
.play-stage__hint kbd { display: inline-block; min-width: 18px; margin-right: 4px; padding: 1px 5px; border: 1px solid var(--外观-线-95); border-radius: 4px; font: inherit; font-size: 11px; text-align: center; color: var(--外观-字-04); }
.play-stage__banner { position: absolute; left: 50%; top: 12%; transform: translateX(-50%); padding: 8px 18px; border: 1px solid var(--外观-面-191); background: var(--外观-面-15); font-size: clamp(16px, 2vw, 22px); letter-spacing: .1em; text-transform: uppercase; white-space: nowrap; }
.play-stage__banner.is-bad { border-color: var(--外观-线-24); color: var(--bad, var(--外观-字-113)); }
.play-stage__banner.is-ok { border-color: var(--外观-线-37); color: var(--ok, var(--外观-字-99)); }
.play-stage__banner.is-wait { border-color: var(--外观-线-53); color: var(--warn, var(--外观-字-87)); }
.play-stage__banner.hidden { display: none; }
.play-stage__result { position: absolute; inset: auto 0 0 0; display: grid; gap: 8px; padding: 14px 18px; background: linear-gradient(180deg, var(--外观-面-12), var(--外观-面-13) 40%); font-size: 14px; }
.play-stage__result.hidden { display: none; }
.play-stage__result strong { font-size: 20px; letter-spacing: .05em; }
.challenge-panel { position: fixed; z-index: 21; right: clamp(14px, 2vw, 26px); top: clamp(14px, 2vh, 26px); width: min(430px, calc(100vw - 28px)); max-height: min(80vh, 760px); display: grid; grid-template-rows: auto minmax(0, 1fr); border: 1px solid var(--外观-线-48); background: var(--外观-面-30); color: var(--外观-字-16); font-family: 'Barlow Condensed', 'Inter', system-ui, sans-serif; box-shadow: 0 24px 60px var(--外观-影-04); }
.challenge-panel.hidden { display: none; }
.challenge-panel__head { display: grid; gap: 8px; padding: 14px 16px 12px; border-bottom: 1px solid var(--外观-面-203); }
.challenge-panel__title { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; font-size: 19px; letter-spacing: .06em; text-transform: uppercase; }
.challenge-panel__summary { display: flex; gap: 16px; font-size: 13px; color: var(--外观-字-21); }
.challenge-panel__body { overflow: auto; padding: 12px 16px 18px; display: grid; gap: 14px; }
.challenge-group { display: grid; gap: 8px; }
.challenge-group__label { font-size: 11px; letter-spacing: .16em; text-transform: uppercase; color: var(--外观-字-22); }
.challenge-row { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px 10px; padding: 8px 10px; border: 1px solid var(--外观-面-180); background: var(--外观-面-190); }
.challenge-row.is-done { border-color: var(--外观-线-38); background: var(--外观-面-145); }
.challenge-row__name { font-size: 15px; letter-spacing: .03em; }
.challenge-row__state { font-size: 12px; letter-spacing: .1em; text-transform: uppercase; color: var(--外观-字-23); }
.challenge-row.is-done .challenge-row__state { color: var(--ok, var(--外观-字-99)); }
.challenge-row__desc { grid-column: 1 / -1; font-size: 12px; color: var(--外观-字-20); line-height: 1.35; }
.challenge-row__bar { grid-column: 1 / -1; height: 5px; background: var(--外观-面-203); }
.challenge-row__bar span { display: block; height: 100%; background: var(--vice-cyan, var(--外观-字-90)); }
.challenge-row__reward { grid-column: 1 / -1; font-size: 11px; letter-spacing: .06em; color: var(--外观-字-88); }
.challenge-basket { display: grid; gap: 6px; padding: 10px 12px; border: 1px solid var(--外观-面-203); background: var(--外观-面-190); }
.challenge-basket__note { font-size: 11px; color: var(--外观-字-18); line-height: 1.35; }
@media (max-width: 820px) {
  .play-stage { grid-template-columns: minmax(0, 1fr); grid-template-rows: minmax(0, 1fr) auto; }
  .play-stage__side { max-height: 38vh; }
}
`;

export function 确保玩法样式(): void {
  if (document.getElementById('leonida-play-style')) return;
  const 标签 = document.createElement('style');
  标签.id = 'leonida-play-style';
  标签.textContent = 样式内容;
  document.head.appendChild(标签);
}

export function 建元素(标签: string, 类名: string, 文本?: string): HTMLElement {
  const 节点 = document.createElement(标签);
  if (类名) 节点.className = 类名;
  if (文本 !== undefined) 节点.textContent = 文本;
  return 节点;
}

export function 建统计行(标签文本: string, 值文本: string, 修饰 = ''): HTMLElement {
  const 行 = 建元素('div', 'play-stage__stat');
  const 值 = 建元素('strong', 修饰, 值文本);
  行.append(建元素('span', '', 标签文本), 值);
  return 行;
}

export function 建区块标签(键: string): HTMLElement {
  return 建元素('div', 'play-stage__label', 取文本(键));
}

export function 格式化距离(米: number): string {
  const 值 = Number.isFinite(米) ? Math.max(0, 米) : 0;
  return `${值.toFixed(值 >= 100 ? 0 : 1)} m`;
}

export function 格式化毫秒(毫秒: number): string {
  const 值 = Number.isFinite(毫秒) ? Math.max(0, Math.floor(毫秒)) : 0;
  const 分 = Math.floor(值 / 60000);
  const 秒 = Math.floor(值 / 1000) % 60;
  const 毫 = 值 % 1000;
  return `${String(分).padStart(2, '0')}:${String(秒).padStart(2, '0')}.${String(毫).padStart(3, '0')}`;
}

export function 格式化秒(毫秒: number): string {
  const 值 = Number.isFinite(毫秒) ? Math.max(0, 毫秒) : 0;
  return (值 / 1000).toFixed(1);
}

export function 夹取(值: number, 最小: number, 最大: number): number {
  if (!Number.isFinite(值)) return 最小;
  return Math.min(最大, Math.max(最小, 值));
}

const 结果卡编号 = 'play-result-card';

export function 显示结果卡(标题: string, 行: readonly string[]): void {
  if (!document.body) return;
  document.getElementById(结果卡编号)?.remove();
  确保玩法样式();
  const 卡片 = document.createElement('div');
  卡片.id = 结果卡编号;
  卡片.className = 'play-stage__result';
  卡片.style.position = 'fixed';
  卡片.style.left = '50%';
  卡片.style.bottom = '12%';
  卡片.style.transform = 'translateX(-50%)';
  卡片.style.minWidth = '260px';
  卡片.style.zIndex = '23';
  卡片.style.pointerEvents = 'none';
  const 标题节点 = document.createElement('strong');
  标题节点.textContent = 标题;
  卡片.appendChild(标题节点);
  for (const 文本 of 行) {
    const 行节点 = document.createElement('span');
    行节点.textContent = 文本;
    卡片.appendChild(行节点);
  }
  document.body.appendChild(卡片);
  window.setTimeout(() => 卡片.remove(), 6500);
}
