import { 写本地, 删本地, 读本地 } from '../../../shared/domain/静默异常.js';
export function 性能实验(名字, 默认 = true) {
  for (const 前缀 of ['p5.', 'p4.']) {
    const 值 = 读本地(`${前缀}${名字}`);
    if (值 === '0') return false;
    if (值 === '1') return true;
  }
  return 默认;
}

export function 设置性能实验(名字, 开) {
  for (const 前缀 of ['p5.', 'p4.']) {
    if (开 === null) 删本地(`${前缀}${名字}`);
    else 写本地(`${前缀}${名字}`, 开 ? '1' : '0');
  }
}
