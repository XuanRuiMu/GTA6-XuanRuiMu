import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { 解码城市高度, 楼顶高度, type 城市高度网格 } from '../../shared/domain/城市高度领域.js';

const 文件 = new URL('../../shared/data/城市高度.bin.gz', import.meta.url);

function 载入(): 城市高度网格 {
  const 压缩 = readFileSync(文件);
  const 原始 = 压缩[0] === 0x1f && 压缩[1] === 0x8b ? gunzipSync(压缩) : 压缩;
  return 解码城市高度(new Uint8Array(原始));
}

export const 城市高度表 = 载入();

export function 取楼顶高度(x: number, z: number, 半径: number): number {
  return 楼顶高度(城市高度表, x, z, 半径);
}
