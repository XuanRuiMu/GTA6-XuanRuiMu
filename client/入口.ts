import { 初始化界面 } from './ui/账号界面.js';
import { 初始化画质 } from './ui/画质设置.js';
import { 世界客户端 } from './gameplay/世界客户端.js';
import { 手机系统 } from './gameplay/手机系统.js';
import { 多人角色 } from './gameplay/多人角色.js';
import { 设置与引导 } from './ui/设置与引导.js';
import { 暂停菜单 } from './ui/暂停菜单.js';
import { 任务失败界面 } from './ui/任务失败界面.js';
import { 经济交互 } from './gameplay/经济交互.js';
import { 填充界面, 取文本 } from './locales/index.js';
import { 安装投掷弧线 } from './world/js/投掷弧线.js';
import { 安装画面标记 } from './world/js/画面标记.js';
import { 安装手柄震动 } from './ui/手柄震动.js';
import { 安装输入设备切换 } from './ui/输入提示.js';
import { 读取手柄映射 } from './ui/手柄映射.js';
import { 安装竖屏闸门 } from './ui/竖屏闸门.js';
import { 安装设置入口 } from './ui/设置入口.js';
import { 初始化外观 } from './ui/主题.js';
import * as 意图 from './input/意图.js';
import { 安装键盘输入 } from './input/设备/键盘.js';

初始化外观();
const 玩法系统 = () => (window.__game as unknown as { worldInteractions?: { 玩法?: { 可登车优先?: () => boolean } } } | undefined)?.worldInteractions?.玩法 ?? null;
window.addEventListener('keydown', event => {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
  if (!意图.是按下(event, '交互')) return;
  if (!玩法系统()?.可登车优先?.()) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  window.dispatchEvent(new Event('leonida:vehicle'));
}, true);
const 世界 = new 世界客户端();
const 手机 = new 手机系统();
let 世界已启动 = false;
let 世界已停止 = false;
window.__leonidaWorld = 世界;
window.__leonidaPhone = 手机;
let 远端角色: 多人角色 | null = null;
安装手柄震动(() => {
  const pads = navigator.getGamepads?.() ?? [];
  for (const pad of pads) if (pad?.connected && pad.vibrationActuator) return pad.vibrationActuator;
  return null;
});
安装输入设备切换({ 取映射: () => 读取手柄映射() });

window.addEventListener('leonida:world-ready', () => {
  const scene = window.__game?.scene;
  if (scene && !远端角色) { 远端角色 = new 多人角色(scene); window.__leonidaRemotePlayers = 远端角色; }
  if (scene) { 安装投掷弧线(); 安装画面标记(); }
});

async function 启动世界(): Promise<void> {
  if (世界已启动 || !localStorage.getItem('leonida.token') && !sessionStorage.getItem('leonida.token')) return;
  if (世界已停止) { 世界.启动(); return; }
  世界已启动 = true;
  console.info('WORLD_START_阶段', '客户端启动');
  try {
    世界.启动();
  } catch (错误) {
    世界已启动 = false;
    console.error('WORLD_CLIENT_START_FAILED', 错误);
    globalThis.dispatchEvent(new CustomEvent('leonida:world-failed', { detail: { code: 'WORLD_CLIENT_START_FAILED' } }));
    return;
  }
  try {
    console.info('WORLD_START_阶段', '导入渲染模块');
    const { 启动世界渲染 } = await import('./world/js/主入口.js');
    console.info('WORLD_START_阶段', '渲染模块已导入');
    await 启动世界渲染();
    console.info('WORLD_START_阶段', '渲染完成');
  } catch (错误) {
    console.error('WORLD_MODULE_LOAD_FAILED', 错误);
    globalThis.dispatchEvent(new CustomEvent('leonida:world-failed', { detail: { code: 'WORLD_MODULE_LOAD_FAILED' } }));
  }
}

安装竖屏闸门();
安装设置入口();
window.addEventListener('leonida:authenticated', () => { 世界已停止 = false; void 启动世界(); });
初始化界面();
初始化画质();
const 暂停界面 = new 暂停菜单();
暂停界面.启动();
const 失败界面 = new 任务失败界面();
失败界面.启动();
const 经济入口 = new 经济交互();
经济入口.启动();
(window as unknown as { __经济入口?: 经济交互 }).__经济入口 = 经济入口;
const 设置引导 = new 设置与引导();
设置引导.启动();
let 暂停来源: 'menu' | 'phone' | 'map' | 'pause' | null = null;
function 设置暂停(来源: 'menu' | 'phone' | 'map' | 'pause', 暂停: boolean): void {
  if (暂停) 暂停来源 = 来源;
  else if (暂停来源 === 来源) 暂停来源 = null;
  世界.设置暂停(暂停来源 !== null);
}
window.addEventListener('leonida:menu-open', () => 设置暂停('menu', true));
window.addEventListener('leonida:menu-close', () => 设置暂停('menu', false));
window.addEventListener('leonida:map-open', () => 设置暂停('map', true));
window.addEventListener('leonida:map-close', () => 设置暂停('map', false));
function 游戏中(): boolean {
  return document.getElementById('entry-screen')?.classList.contains('hidden') === true && document.getElementById('auth-screen')?.classList.contains('hidden') === true;
}
function 切换暂停(目标?: boolean): void {
  const panel = document.getElementById('pause-panel');
  if (!panel || !游戏中()) return;
  for (const id of ['phone-system', 'fullmap-modal', 'settings-panel', 'tutorial-panel', 'social-panel']) {
    const 面板 = document.getElementById(id);
    if (面板 && !面板.classList.contains('hidden')) return;
  }
  const 暂停 = 目标 ?? !document.body.classList.contains('game-paused');
  panel.classList.toggle('hidden', !暂停);
  document.body.classList.toggle('game-paused', 暂停);
  设置暂停('pause', 暂停);
  手机.设置暂停(暂停);
  window.dispatchEvent(new CustomEvent('leonida:pause-shown', { detail: 暂停 }));
  const status = document.getElementById('hud-status');
  if (status) status.textContent = 取文本(暂停 ? '暂停.已暂停' : '在线');
  window.dispatchEvent(new Event(暂停 ? 'leonida:map-open' : 'leonida:map-close'));
}
window.addEventListener('leonida:pause-request', event => 切换暂停((event as CustomEvent<boolean | undefined>).detail));
安装键盘输入();
window.addEventListener('keydown', event => {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
  if (意图.是(event, '手机')) { event.preventDefault(); window.dispatchEvent(new Event('leonida:phone')); return; }
  if (意图.是(event, '武器轮盘')) { event.preventDefault(); window.dispatchEvent(new Event('leonida:weapon-wheel')); return; }
  if (意图.是(event, '装填')) { window.dispatchEvent(new Event('leonida:reload')); return; }
  if (意图.是(event, '交互')) { window.dispatchEvent(new Event('leonida:vehicle')); return; }
  if (意图.是(event, '开伞')) { window.dispatchEvent(new Event('leonida:parachute')); return; }
  if (意图.是(event, '组队')) window.dispatchEvent(new CustomEvent('leonida:player-action', { detail: 世界.组队状态 === 'invited' ? 'team:accept' : 'team:invite' }));
});
const 启动 = () => {
  填充界面();
  document.getElementById('btn-phone')?.addEventListener('click', () => window.dispatchEvent(new Event('leonida:phone')));
  document.getElementById('pause-map')?.addEventListener('click', () => { 切换暂停(false); window.dispatchEvent(new Event('leonida:map-request')); });
  document.getElementById('phone-close')?.addEventListener('click', () => window.dispatchEvent(new Event('leonida:menu-close')));
  document.getElementById('respawn-button')?.addEventListener('click', () => window.__leonidaWorld?.发送动作('player:respawn'));
  document.getElementById('social-close')?.addEventListener('click', () => { document.getElementById('social-panel')?.classList.add('hidden'); window.dispatchEvent(new Event('leonida:map-close')); });
};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', 启动, { once: true }); else 启动();

declare global {
  interface Window { __leonidaWorld?: 世界客户端; __leonidaPhone?: 手机系统; __leonidaServerVehicleCount?: number; __leonidaWeaponCatalog?: string[]; __game?: { scene?: import('three/webgpu').Scene; mapSystem?: { waypoint?: { x: number; z: number; name: string } | null }; controllerManager?: { keys: Record<string, boolean>; activeMode?: string; setMode?(mode: string): void; teleportActiveTo?(x: number, z: number, heading?: number, y?: number): void; 设置服务器载具?(vehicleId: string | null, seat?: string, mode?: string, 型号?: string | null): void; 设置服务器游泳?(游泳: boolean): void; 设置服务器跳伞?(跳伞: boolean): void; 设置服务器潜水?(潜水: boolean): void; 同步服务器高度?(y: number): void; 同步服务器位置?(position: { x: number; y: number; z: number }, heading?: number): void; 服务器载具移动输入?(): { 横: number; 纵: number; 速度: number } | null; getActiveEntity?(): { heading: number; speed?: number; label?: string; position?: { x: number; y: number; z: number } } } }; __leonidaRemotePlayers?: 多人角色; __leonidaLatestPlayers?: Array<Record<string, unknown>>; __leonidaSelfId?: string }
}
