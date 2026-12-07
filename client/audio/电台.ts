import { 电台表, 电台混音, type 电台定义, type 电台流派 } from './合成参数.js';
import { 生成电台曲目, type 曲目信息 } from './合成/音乐.js';
import { 生成说话 } from './合成/共振峰.js';
import { 取文本 } from '../locales/index.js';
import { 哈希种子 } from './合成/随机.js';

export type 电台节目 = Readonly<{
  定义: 电台定义;
  台标: string;
  曲目名: string;
  曲目: 曲目信息;
  台标句: Float32Array;
}>;

export function 电台数量(): number {
  return 电台表.length;
}

export function 取电台定义(编号: number): 电台定义 {
  const 索引 = ((Math.trunc(编号) % 电台表.length) + 电台表.length) % 电台表.length;
  return 电台表[索引];
}

export function 电台编号(编号: number): number {
  return ((Math.trunc(编号) % 电台表.length) + 电台表.length) % 电台表.length;
}

export function 循环电台(当前: number, 步: number): number {
  return 电台编号(当前 + 步);
}

export function 台标文本(定义: 电台定义): string {
  return 取文本(定义.台标键);
}

export function 曲目文本(定义: 电台定义, 曲序: number): string {
  const 键 = 定义.曲目键[((曲序 % 定义.曲目键.length) + 定义.曲目键.length) % 定义.曲目键.length];
  return 取文本(键);
}

export function 电台流派名(定义: 电台定义): 电台流派 {
  return 定义.流派;
}

export function 生成电台节目(定义: 电台定义, 曲序: number, 采样率: number): 电台节目 {
  const 曲目 = 生成电台曲目(定义.流派, 定义.速度, 定义.根音, 定义.种子 + 曲序 * 977, 定义.时长秒, 采样率);
  const 台标句 = 生成说话(电台混音.dj句秒, 采样率, 哈希种子(定义.id, '台标'), 112, 0.45);
  return Object.freeze({
    定义,
    台标: 台标文本(定义),
    曲目名: 曲目文本(定义, 曲序),
    曲目,
    台标句
  });
}
