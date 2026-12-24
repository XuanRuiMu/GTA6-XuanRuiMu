import { 订阅语言变更, 取文本 } from '../locales/index.js';
import { 桌面版下载地址 } from './桌面版地址.js';
import { 应显示横幅, 解析关闭记忆, 关闭记录, 横幅关闭键, 横幅旧键, type 横幅条件 } from './桌面版横幅策略.js';
import { 写本地 } from '../../shared/domain/静默异常.js';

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

const 读指针条件 = (): { 精细指针: boolean; 悬停指针: boolean; 粗指针: boolean } => {
  try {
    return {
      精细指针: window.matchMedia('(pointer: fine)').matches,
      悬停指针: window.matchMedia('(hover: hover)').matches,
      粗指针: window.matchMedia('(pointer: coarse)').matches
    };
  } catch {
    return { 精细指针: false, 悬停指针: false, 粗指针: false };
  }
};

const 取横幅条件 = (): 横幅条件 => ({
  桌面壳: 是否桌面壳(),
  本地地址: 是否本地地址(),
  移动端: 是否移动端标识(),
  ...读指针条件(),
  视口宽: window.innerWidth
});

const 读关闭记忆 = (): string | null => {
  try {
    return localStorage.getItem(横幅关闭键) ?? localStorage.getItem(横幅旧键);
  } catch {
    return '1';
  }
};

const 记录关闭 = (): void => {
  写本地(横幅关闭键, 关闭记录(Date.now()));
};

export function 应推荐桌面版(): boolean {
  return 应显示横幅(取横幅条件(), 解析关闭记忆(读关闭记忆()), Date.now());
}

export function 安装桌面版推荐(): void {
  if (!应推荐桌面版()) return;
  if (document.getElementById('desktop-promo')) return;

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
  下载.title = 取文本('桌面版.下载');

  const 关闭 = document.createElement('button');
  关闭.type = 'button';
  关闭.className = '桌面版推荐关闭';
  关闭.setAttribute('aria-label', 取文本('桌面版.关闭'));
  关闭.title = 取文本('桌面版.关闭');
  关闭.textContent = '×';
  关闭.addEventListener('click', () => {
    记录关闭();
    条幅.remove();
  });

  条幅.append(文案, 下载, 关闭);
  document.body.appendChild(条幅);

  window.addEventListener(
    'leonida:world-ready',
    () => {
      条幅.remove();
    },
    { once: true }
  );

  订阅语言变更(() => {
    if (!条幅.isConnected) return;
    条幅.setAttribute('aria-label', 取文本('桌面版.标题'));
    文案.textContent = 取文本('桌面版.文案');
    下载.textContent = 取文本('桌面版.下载');
    下载.title = 取文本('桌面版.下载');
    关闭.setAttribute('aria-label', 取文本('桌面版.关闭'));
    关闭.title = 取文本('桌面版.关闭');
  });
}
