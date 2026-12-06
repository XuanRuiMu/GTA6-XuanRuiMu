import { 订阅语言变更, 取文本 } from '../locales/index.js';
import { 桌面版下载地址 } from './桌面版地址.js';

const 提示存储键 = 'leonida.desktopPromo.shown';

const 是否桌面壳 = (): boolean => {
  try {
    return Boolean((globalThis as { __GTA6桌面?: unknown }).__GTA6桌面);
  } catch {
    return false;
  }
};

const 是否本地地址 = (): boolean => {
  const 主机 = window.location.hostname;
  return (
    window.location.protocol === 'file:' ||
    主机 === 'localhost' ||
    主机 === '127.0.0.1' ||
    主机 === '::1' ||
    主机 === '[::1]' ||
    主机.endsWith('.localhost')
  );
};

const 是否移动端标识 = (): boolean =>
  /Android|iPhone|iPad|iPod|Windows Phone|HarmonyOS|Mobile/i.test(navigator.userAgent);

const 是否已提示 = (): boolean => {
  try {
    return localStorage.getItem(提示存储键) === '1';
  } catch {
    return true;
  }
};

const 标记已提示 = (): void => {
  try {
    localStorage.setItem(提示存储键, '1');
  } catch {}
};

export function 应推荐桌面版(): boolean {
  if (是否桌面壳()) return false;
  if (是否本地地址()) return false;
  if (是否移动端标识()) return false;
  try {
    if (!window.matchMedia('(pointer: fine)').matches) return false;
    if (!window.matchMedia('(hover: hover)').matches) return false;
    if (window.matchMedia('(pointer: coarse)').matches) return false;
  } catch {
    return false;
  }
  return window.innerWidth >= 1024;
}

export function 安装桌面版推荐(): void {
  if (!应推荐桌面版()) return;
  if (是否已提示()) return;
  const 原有 = document.getElementById('desktop-promo');
  if (原有) return;
  标记已提示();

  const 条幅 = document.createElement('aside');
  条幅.id = 'desktop-promo';
  条幅.className = '桌面版推荐';
  条幅.setAttribute('role', 'region');
  条幅.setAttribute('aria-live', 'polite');
  条幅.setAttribute('aria-label', 取文本('桌面版.标题'));

  const 文案 = document.createElement('span');
  文案.className = '桌面版推荐文案';
  文案.textContent = 取文本('桌面版.文案');

  const 下载 = document.createElement('a');
  下载.className = '桌面版推荐下载';
  下载.href = 桌面版下载地址;
  下载.target = '_blank';
  下载.rel = 'noopener noreferrer';
  下载.textContent = 取文本('桌面版.下载');

  const 关闭 = document.createElement('button');
  关闭.type = 'button';
  关闭.className = '桌面版推荐关闭';
  关闭.setAttribute('aria-label', 取文本('桌面版.关闭'));
  关闭.textContent = '×';
  关闭.addEventListener('click', () => 条幅.remove());

  条幅.append(文案, 下载, 关闭);
  document.body.appendChild(条幅);

  订阅语言变更(() => {
    条幅.setAttribute('aria-label', 取文本('桌面版.标题'));
    文案.textContent = 取文本('桌面版.文案');
    下载.textContent = 取文本('桌面版.下载');
    关闭.setAttribute('aria-label', 取文本('桌面版.关闭'));
  });
}
