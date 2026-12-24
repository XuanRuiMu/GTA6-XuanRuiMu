import { ref } from 'vue';
import { 当前语言, 取文本, 订阅语言变更 } from '../../locales/index.js';

export const 语言版本 = ref(0);

let 已安装 = false;

export function 安装语言桥(): void {
  if (已安装) return;
  已安装 = true;
  订阅语言变更(() => {
    语言版本.value += 1;
  });
}

export function 文本(键: string, 参数?: Record<string, string | number>): string {
  void 语言版本.value;
  return 取文本(键, 参数);
}

export function 当前语言值(): string {
  void 语言版本.value;
  return 当前语言();
}
