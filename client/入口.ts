import { 初始化界面 } from './ui/账号界面.js';
import { 已保存登录 } from './ui/账号数据.js';
import { 初始化画质 } from './ui/画质设置.js';
import type { 世界客户端 } from './gameplay/世界客户端.js';
import type { 手机系统 } from './gameplay/手机系统.js';
import type { 多人角色 } from './gameplay/多人角色.js';
import type { 设置与引导 } from './ui/设置与引导.js';
import type { 经济交互 } from './gameplay/经济交互.js';
import './ui/背包界面.css';
import { 有模态面板 } from './ui/模态面板.js';
import { 填充界面, 取文本, 确保语言载入 } from './locales/index.js';
import { 安装手柄震动 } from './ui/手柄震动.js';
import { 安装输入设备切换 } from './ui/输入提示.js';
import { 读取手柄映射 } from './ui/手柄映射.js';
import { 安装竖屏闸门 } from './ui/竖屏闸门.js';
import { 安装设置入口 } from './ui/设置入口.js';
import { 编排画面启动 } from './ui/框架/挂载链.js';
import { 初始化外观, 初始化可访问性 } from './ui/主题.js';
import { 安装桌面版推荐 } from './ui/桌面版推荐.js';
import { 注册离线缓存 } from './ui/离线缓存.js';
import { 捕获安装提示, 安装主屏提示 } from './ui/主屏安装.js';
import './ui/桌面版推荐.css';
import './ui/主屏安装.css';
import * as 意图 from './input/意图.js';
import { 安装键盘输入 } from './input/设备/键盘.js';
import { 族有贴图, 取贴图相对路径, 图集名表, 取图集相对路径, type 贴图族名, type 贴图种类名 } from '../shared/domain/材质族.js';
import { 资源地址 } from '../shared/domain/资源地址.js';
import { 记录静默异常 } from '../shared/domain/静默异常.js';

const 加载编排 = Object.freeze({
  空闲延迟毫秒: 1200,
  街面贴图族: Object.freeze(['沥青', '人行道板'] as const),
  街面贴图种类: Object.freeze(['反照率', '法线'] as const),
  预热图集: true
});

let 世界: 世界客户端 | null = null;
let 世界载入: Promise<世界客户端> | null = null;
let 手机: 手机系统 | null = null;
let 经济入口: 经济交互 | null = null;
let 设置引导: 设置与引导 | null = null;
let 界面载入: Promise<void> | null = null;
let 界面框架载入: Promise<void> | null = null;
let 世界已启动 = false;
let 世界已停止 = false;
let 远端角色: 多人角色 | null = null;
let 暂停来源: 'menu' | 'phone' | 'map' | 'pause' | null = null;

function 确保世界(): Promise<世界客户端> {
  if (世界) return Promise.resolve(世界);
  世界载入 ??= import('./gameplay/世界客户端.js').then((模块) => {
    世界 = new 模块.世界客户端();
    window.__leonidaWorld = 世界;
    return 世界;
  });
  return 世界载入;
}

function 确保游戏界面(): Promise<void> {
  if (界面载入) return 界面载入;
  界面载入 = (async () => {
    const [手机模块, 暂停模块, 失败模块, 经济模块, 设置模块] = await Promise.all([
      import('./gameplay/手机系统.js'),
      import('./ui/暂停菜单.js'),
      import('./ui/任务失败界面.js'),
      import('./gameplay/经济交互.js'),
      import('./ui/设置与引导.js')
    ]);
    手机 = new 手机模块.手机系统();
    const 暂停界面 = new 暂停模块.暂停菜单();
    暂停界面.启动();
    const 失败界面 = new 失败模块.任务失败界面();
    失败界面.启动();
    经济入口 = new 经济模块.经济交互();
    经济入口.启动();
    设置引导 = new 设置模块.设置与引导();
    设置引导.启动();
    window.__leonidaPhone = 手机;
    (window as unknown as { __经济入口?: 经济交互 }).__经济入口 = 经济入口;
    console.info('WORLD_START_阶段', '游戏界面模块已就绪');
  })().catch((错误) => {
    界面载入 = null;
    手机 = null;
    console.error('GAME_UI_MODULE_LOAD_FAILED', 错误);
  });
  return 界面载入;
}

function 确保界面框架(): Promise<void> {
  if (界面框架载入) return 界面框架载入;
  界面框架载入 = import('./ui/框架/界面挂载.js')
    .then((模块) => 模块.挂载界面框架())
    .catch((错误) => { 界面框架载入 = null; throw 错误; });
  return 界面框架载入;
}

function 等待界面框架(): Promise<void> {
  return 确保界面框架().catch((错误) => { 记录静默异常('界面', '界面框架预取失败', 错误, { 频控: 1 }); });
}

function 空闲执行(回调: () => void): void {
  const 空闲 = (window as unknown as { requestIdleCallback?: (任务: () => void, 选项?: { timeout: number }) => number }).requestIdleCallback;
  if (typeof 空闲 === 'function') 空闲(回调, { timeout: 加载编排.空闲延迟毫秒 });
  else setTimeout(回调, 加载编排.空闲延迟毫秒);
}

function 添加预取链接(地址: string, 类型: string): void {
  if (document.querySelector(`link[data-预取="${地址}"]`)) return;
  const 链接 = document.createElement('link');
  链接.rel = 'prefetch';
  链接.href = 地址;
  链接.setAttribute('as', 类型);
  链接.setAttribute('fetchpriority', 'low');
  链接.setAttribute('data-预取', 地址);
  document.head.append(链接);
}

function 预取街面资源(): void {
  空闲执行(() => {
    for (const 族 of 加载编排.街面贴图族) {
      for (const 种类 of 加载编排.街面贴图种类) {
        if (!族有贴图(族 as 贴图族名, 种类 as 贴图种类名)) continue;
        添加预取链接(资源地址(取贴图相对路径(族 as 贴图族名, 种类 as 贴图种类名)), 'image');
      }
    }
    if (!加载编排.预热图集) return;
    for (const 图集 of 图集名表) 添加预取链接(资源地址(取图集相对路径(图集)), 'image');
  });
}

async function 装载世界叠加层(): Promise<void> {
  const [投掷模块, 标记模块] = await Promise.all([import('./world/js/投掷弧线.js'), import('./world/js/画面标记.js')]);
  投掷模块.安装投掷弧线();
  标记模块.安装画面标记();
}

async function 装载远端角色(scene: import('three/webgpu').Scene): Promise<void> {
  if (远端角色) return;
  const { 多人角色: 类 } = await import('./gameplay/多人角色.js');
  if (远端角色) return;
  远端角色 = new 类(scene);
  window.__leonidaRemotePlayers = 远端角色;
}

初始化可访问性();
初始化外观();
捕获安装提示();
安装桌面版推荐();
安装主屏提示();
注册离线缓存();
安装手柄震动(() => {
  const pads = navigator.getGamepads?.() ?? [];
  for (const pad of pads) if (pad?.connected && pad.vibrationActuator) return pad.vibrationActuator;
  return null;
});
安装输入设备切换({ 取映射: () => 读取手柄映射() });

window.addEventListener('leonida:world-ready', () => {
  const scene = window.__game?.scene;
  if (!scene) return;
  void 装载远端角色(scene).catch((错误) => console.error('REMOTE_PLAYERS_LOAD_FAILED', 错误));
  void 装载世界叠加层();
});

async function 启动世界(): Promise<void> {
  if (世界已启动 || !已保存登录()) return;
  console.info('WORLD_START_阶段', '客户端启动');
  let 客户端: 世界客户端;
  try {
    客户端 = await 确保世界();
  } catch (错误) {
    console.error('WORLD_CLIENT_LOAD_FAILED', 错误);
    globalThis.dispatchEvent(new CustomEvent('leonida:world-failed', { detail: { code: 'WORLD_CLIENT_LOAD_FAILED' } }));
    return;
  }
  if (世界已停止) { 客户端.启动(); return; }
  世界已启动 = true;
  try {
    客户端.启动();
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
const 启动画面 = 编排画面启动({
  确保框架: 确保界面框架,
  确保游戏界面,
  启动世界: () => { void 启动世界(); return Promise.resolve(); },
  记录错误: (标签, 错误) => console.error(标签, 错误)
});
window.addEventListener('leonida:authenticated', () => {
  世界已停止 = false;
  void 启动画面();
});
let 手机待打开 = false;
window.addEventListener('leonida:phone', () => {
  if (手机) return;
  手机待打开 = true;
  等待界面框架().then(() => 确保游戏界面()).then(() => {
    if (!手机待打开 || !手机) return;
    手机待打开 = false;
    window.dispatchEvent(new Event('leonida:phone'));
  });
});
let 设置待打开 = false;
window.addEventListener('leonida:settings', () => {
  if (设置引导) return;
  设置待打开 = true;
  等待界面框架().then(() => 确保游戏界面()).then(() => {
    if (!设置待打开 || !设置引导) return;
    设置待打开 = false;
    window.dispatchEvent(new Event('leonida:settings'));
  });
});
初始化界面();
初始化画质();
预取街面资源();
空闲执行(() => { void 确保界面框架().then(() => 确保游戏界面()).catch((错误) => { 记录静默异常('界面', '界面框架预取失败', 错误, { 频控: 1 }); }); });

function 设置暂停(来源: 'menu' | 'phone' | 'map' | 'pause', 暂停: boolean): void {
  if (暂停) 暂停来源 = 来源;
  else if (暂停来源 === 来源) 暂停来源 = null;
  世界?.设置暂停(暂停来源 !== null);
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
  if (有模态面板(document, ['pause-panel', 'weapon-wheel'])) return;
  const 暂停 = 目标 ?? !document.body.classList.contains('game-paused');
  panel.classList.toggle('hidden', !暂停);
  document.body.classList.toggle('game-paused', 暂停);
  设置暂停('pause', 暂停);
  手机?.设置暂停(暂停);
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
  if (意图.是(event, '开伞')) { window.dispatchEvent(new Event('leonida:parachute')); return; }
  if (意图.是(event, '组队')) window.dispatchEvent(new CustomEvent('leonida:player-action', { detail: 世界?.组队状态 === 'invited' ? 'team:accept' : 'team:invite' }));
});
const 启动 = async () => {
  await 确保语言载入();
  填充界面();
  document.getElementById('btn-phone')?.addEventListener('click', () => window.dispatchEvent(new Event('leonida:phone')));
  document.getElementById('pause-map')?.addEventListener('click', () => { 切换暂停(false); window.dispatchEvent(new Event('leonida:map-request')); });
  document.getElementById('phone-close')?.addEventListener('click', () => window.dispatchEvent(new Event('leonida:menu-close')));
};
const 开始启动 = (): void => { void 启动(); };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', 开始启动, { once: true }); else 开始启动();

declare global {
  interface Window { __leonidaWorld?: 世界客户端; __leonidaPhone?: 手机系统; __leonidaServerVehicleCount?: number; __leonidaWeaponCatalog?: string[]; __game?: { scene?: import('three/webgpu').Scene; mapSystem?: { waypoint?: { x: number; z: number; name: string } | null }; controllerManager?: { keys: Record<string, boolean>; activeMode?: string; setMode?(mode: string): void; teleportActiveTo?(x: number, z: number, heading?: number, y?: number): void; 设置服务器载具?(vehicleId: string | null, seat?: string, mode?: string, 型号?: string | null): void; 设置服务器游泳?(游泳: boolean): void; 设置服务器跳伞?(跳伞: boolean): void; 设置服务器潜水?(潜水: boolean): void; 同步服务器高度?(y: number): void; 同步服务器位置?(position: { x: number; y: number; z: number }, heading?: number): void; 服务器载具移动输入?(): { 横: number; 纵: number; 速度: number } | null; getActiveEntity?(): { heading: number; speed?: number; label?: string; position?: { x: number; y: number; z: number } } } }; __leonidaRemotePlayers?: 多人角色; __leonidaLatestPlayers?: Array<Record<string, unknown>>; __leonidaSelfId?: string }
}
