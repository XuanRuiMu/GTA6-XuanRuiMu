import { 取文本, 订阅语言变更 } from '../locales/index.js';
import { 记录静默异常 } from '../../shared/domain/静默异常.js';

export type 音乐状态 = 'missing' | 'ready' | 'error';
export type 音乐条目 = { id: string; titleKey: string; source: string; license: string; sha256: string | null; duration: string | null; path: string | null; status: 音乐状态 };

export const 音乐目录: readonly 音乐条目[] = Object.freeze([
  Object.freeze({ id: 'terran-up-the-night', titleKey: '音乐.Terran', source: 'docs/MUSIC_SOURCES.md', license: '未取得再分发许可', sha256: null, duration: null, path: null, status: 'missing' as const }),
  Object.freeze({ id: 'wings-of-liberty', titleKey: '音乐.Wings', source: 'docs/MUSIC_SOURCES.md', license: '未取得再分发许可', sha256: null, duration: '07:15', path: null, status: 'missing' as const }),
  Object.freeze({ id: 'a-siege-of-worlds', titleKey: '音乐.Siege', source: 'docs/MUSIC_SOURCES.md', license: 'all rights reserved', sha256: null, duration: '12:05', path: null, status: 'missing' as const })
]);

export class 音乐播放器 {
  private readonly 音频 = new Audio();
  private readonly 容器: HTMLElement;
  private 当前编号 = '';
  private 音量 = 0.5;
  private 已销毁 = false;
  private readonly 取消语言订阅: () => void;

  constructor(容器: HTMLElement) {
    this.容器 = 容器;
    this.音频.preload = 'none';
    this.音频.volume = this.音量;
    this.取消语言订阅 = 订阅语言变更(() => this.渲染());
    this.渲染();
  }

  渲染(): void {
    if (this.已销毁) return;
    this.容器.replaceChildren();
    for (const 曲目 of 音乐目录) {
      const 按钮 = document.createElement('button');
      按钮.type = 'button';
      按钮.dataset.track = 曲目.id;
      按钮.disabled = 曲目.status !== 'ready' || !曲目.path;
      按钮.textContent = `${取文本(曲目.titleKey)}：${取文本(`音乐.${曲目.status}`)}`;
      按钮.addEventListener('click', () => void this.播放(曲目));
      this.容器.appendChild(按钮);
    }
    const 音量 = document.createElement('input');
    音量.type = 'range';
    音量.min = '0';
    音量.max = '1';
    音量.step = '0.05';
    音量.value = String(this.音量);
    音量.setAttribute('aria-label', 取文本('音乐.音量'));
    音量.addEventListener('input', () => { this.音量 = Number(音量.value); this.音频.volume = this.音量; });
    this.容器.appendChild(音量);
  }

  private async 播放(曲目: 音乐条目): Promise<void> {
    if (!曲目.path || 曲目.status !== 'ready' || this.已销毁) return;
    if (this.当前编号 === 曲目.id && !this.音频.paused) { this.音频.pause(); return; }
    this.音频.pause();
    this.当前编号 = 曲目.id;
    this.音频.src = 曲目.path;
    this.音频.volume = this.音量;
    try { await this.音频.play(); } catch (错误) {
      if (this.已销毁) return;
      this.容器.dataset.audioError = 曲目.id;
      const 提示 = document.createElement('p');
      提示.textContent = 取文本('音乐.error');
      this.容器.appendChild(提示);
      记录静默异常('音乐', '播放失败', 错误, { 字段: { 曲目: 曲目.id } });
    }
  }

  销毁(): void {
    this.已销毁 = true;
    this.音频.pause();
    this.音频.removeAttribute('src');
    this.音频.load();
    this.容器.replaceChildren();
    this.取消语言订阅();
  }
}
