import { 订阅语言变更, 取文本 } from '../locales/index.js';
import { 写本地, 记录静默异常 } from '../../shared/domain/静默异常.js';

type 安装提示 = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string; platform: string }>;
};

const 提示存储键 = 'leonida.addToHome.shown';
const 移动标识 = /Android|iPhone|iPad|iPod|Windows Phone|HarmonyOS|Mobile/i;

let 安装提示事件: 安装提示 | null = null;

export function 捕获安装提示(): void {
  window.addEventListener('beforeinstallprompt', (事件) => {
    事件.preventDefault();
    安装提示事件 = 事件 as 安装提示;
  });
}

export function 是否移动端(): boolean {
  if (移动标识.test(navigator.userAgent)) return true;
  try {
    return window.matchMedia('(pointer: coarse)').matches;
  } catch {
    return false;
  }
}

export function 是否已安装到主屏(): boolean {
  if (window.matchMedia('(display-mode: standalone)').matches) return true;
  return (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

const 是否苹果移动端 = (): boolean =>
  /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1);

const 已提示过 = (): boolean => {
  try {
    return localStorage.getItem(提示存储键) === '1';
  } catch {
    return true;
  }
};

const 标记已提示 = (): void => {
  写本地(提示存储键, '1');
};

function 图例路径(路径: string): SVGSVGElement {
  const 图 = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  图.setAttribute('viewBox', '0 0 24 24');
  图.setAttribute('aria-hidden', 'true');
  const 线 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  线.setAttribute('d', 路径);
  线.setAttribute('fill', 'none');
  线.setAttribute('stroke', 'currentColor');
  线.setAttribute('stroke-width', '1.8');
  线.setAttribute('stroke-linecap', 'round');
  线.setAttribute('stroke-linejoin', 'round');
  图.appendChild(线);
  return 图;
}

function 显示安装说明(): void {
  document.getElementById('主屏安装说明')?.remove();
  const 面板 = document.createElement('div');
  面板.id = '主屏安装说明';
  面板.className = '主屏安装说明';
  面板.setAttribute('role', 'dialog');
  面板.setAttribute('aria-modal', 'true');
  面板.setAttribute('aria-label', 取文本('主屏.说明标题'));

  const 标题 = document.createElement('h2');
  标题.textContent = 取文本('主屏.说明标题');

  const 步骤们 = document.createElement('ol');
  步骤们.className = '主屏安装步骤';
  if (是否苹果移动端()) {
    const 步骤一 = document.createElement('li');
    步骤一.append(图例路径('M12 15V4m0 0 4 4m-4-4L8 8M5 14v5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-5'), document.createTextNode(取文本('主屏.iOS步骤1')));
    const 步骤二 = document.createElement('li');
    步骤二.append(图例路径('M12 5v14M5 12h14'), document.createTextNode(取文本('主屏.iOS步骤2')));
    步骤们.append(步骤一, 步骤二);
  } else {
    const 步骤 = document.createElement('li');
    步骤.append(图例路径('M4 12h16M14 6l6 6-6 6'), document.createTextNode(取文本('主屏.通用说明')));
    步骤们.appendChild(步骤);
  }

  const 关闭 = document.createElement('button');
  关闭.type = 'button';
  关闭.className = '主屏安装说明关闭';
  关闭.textContent = 取文本('主屏.关闭');
  关闭.addEventListener('click', () => 面板.remove());

  面板.append(标题, 步骤们, 关闭);
  document.body.appendChild(面板);
  关闭.focus({ preventScroll: true });
}

export async function 触发安装(): Promise<void> {
  if (是否已安装到主屏()) return;
  const 事件 = 安装提示事件;
  if (!事件) {
    显示安装说明();
    return;
  }
  安装提示事件 = null;
  try {
    await 事件.prompt();
    await 事件.userChoice;
  } catch (错误) { 记录静默异常('主屏安装', '安装提示失败', 错误, { 频控: 1 }); }
}

function 世界已进入(): boolean {
  const 加载层 = document.getElementById('loading-overlay');
  const 入口层 = document.getElementById('entry-screen');
  const 认证层 = document.getElementById('auth-screen');
  if (!加载层 || !加载层.classList.contains('hidden')) return false;
  if (入口层 && !入口层.classList.contains('hidden')) return false;
  if (认证层 && !认证层.classList.contains('hidden')) return false;
  return true;
}

export function 安装主屏提示(): void {
  if (!是否移动端()) return;
  if (是否已安装到主屏()) return;
  if (已提示过()) return;
  if (document.getElementById('主屏安装提示')) return;
  if (!世界已进入()) {
    let 剩余 = 40;
    const 重试 = (): void => {
      if (已提示过() || document.getElementById('主屏安装提示')) return;
      if (世界已进入()) { 安装主屏提示(); return; }
      剩余 -= 1;
      if (剩余 > 0) window.setTimeout(重试, 500);
    };
    window.addEventListener('leonida:world-ready', 重试, { once: true });
    window.addEventListener('leonida:player-ready', 重试, { once: true });
    return;
  }
  标记已提示();

  const 条幅 = document.createElement('aside');
  条幅.id = '主屏安装提示';
  条幅.className = '主屏安装';
  条幅.setAttribute('role', 'region');
  条幅.setAttribute('aria-label', 取文本('主屏.标题'));

  const 文案 = document.createElement('span');
  文案.className = '主屏安装文案';
  文案.textContent = 取文本('主屏.文案');

  const 安装 = document.createElement('button');
  安装.type = 'button';
  安装.className = '主屏安装按钮';
  安装.textContent = 取文本('主屏.按钮');
  安装.addEventListener('click', () => {
    条幅.remove();
    void 触发安装();
  });

  const 关闭 = document.createElement('button');
  关闭.type = 'button';
  关闭.className = '主屏安装关闭';
  关闭.setAttribute('aria-label', 取文本('主屏.关闭'));
  关闭.textContent = '×';
  关闭.addEventListener('click', () => 条幅.remove());

  条幅.append(文案, 安装, 关闭);
  document.body.appendChild(条幅);

  订阅语言变更(() => {
    条幅.setAttribute('aria-label', 取文本('主屏.标题'));
    文案.textContent = 取文本('主屏.文案');
    安装.textContent = 取文本('主屏.按钮');
    关闭.setAttribute('aria-label', 取文本('主屏.关闭'));
  });
}

export function 创建主屏安装内容(): HTMLElement[] {
  if (!是否移动端() || 是否已安装到主屏()) return [];
  const 行 = document.createElement('div');
  行.className = 'settings-account';
  const 标签元素 = document.createElement('span');
  标签元素.setAttribute('data-i18n', '主屏.设置标题');
  标签元素.textContent = 取文本('主屏.设置标题');
  const 按钮元素 = document.createElement('button');
  按钮元素.type = 'button';
  按钮元素.className = 'settings-主屏安装';
  按钮元素.setAttribute('data-i18n', '主屏.按钮');
  按钮元素.textContent = 取文本('主屏.按钮');
  按钮元素.addEventListener('click', () => void 触发安装());
  行.append(标签元素, 按钮元素);
  const 说明 = document.createElement('p');
  说明.className = 'settings-note';
  说明.setAttribute('data-i18n', '主屏.设置说明');
  说明.textContent = 取文本('主屏.设置说明');
  return [行, 说明];
}
