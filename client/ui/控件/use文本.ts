import { 取文本 } from '../../locales/index.js';
import { 安装语言桥, 语言版本 } from '../框架/语言桥.js';

export function use文本() {
  安装语言桥();
  return (键: string, 参数?: Record<string, string | number>): string => {
    void 语言版本.value;
    return 取文本(键, 参数);
  };
}
