import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import {
  贴图案据,
  贴图集据,
  贴图族名表,
  图集名表,
  贴图种类名表,
  取贴图相对路径,
  取图集相对路径,
  取图集格UV,
  取图集条目序号,
  族有贴图,
  贴图总字节预算,
  反照率平均亮度区间,
  反照率饱和上限
} from '../../shared/domain/材质族.js';
import { 广告键表 } from '../../client/world/js/广告文案.js';
import { 编码PNG, 周期噪声, 烘焙配方名表 } from '../../scripts/烘焙材质.mjs';
import {
  材质库统计,
  材质库失败表,
  预载材质库,
  取图集贴图,
  释放材质库,
  设置材质库各向异性上限,
  取材质库各向异性上限
} from '../../client/world/js/材质库.js';

const 贴图根 = join(process.cwd(), 'public', 'textures');

type 解码图 = { 宽: number; 高: number; 位深: number; 颜色类型: number; 通道: number; 像素: Buffer };

function 读PNG(路径: string): 解码图 {
  const 缓冲 = readFileSync(路径);
  assert.deepEqual([...缓冲.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], `${路径} 不是 PNG`);
  let 偏移 = 8;
  let 宽 = 0, 高 = 0, 位深 = 0, 颜色类型 = 0;
  const 数据块 = [];
  while (偏移 < 缓冲.length) {
    const 长 = 缓冲.readUInt32BE(偏移);
    const 类型 = 缓冲.toString('ascii', 偏移 + 4, 偏移 + 8);
    const 体 = 缓冲.subarray(偏移 + 8, 偏移 + 8 + 长);
    if (类型 === 'IHDR') {
      宽 = 体.readUInt32BE(0);
      高 = 体.readUInt32BE(4);
      位深 = 体[8];
      颜色类型 = 体[9];
    } else if (类型 === 'IDAT') {
      数据块.push(体);
    } else if (类型 === 'IEND') {
      break;
    }
    偏移 += 12 + 长;
  }
  const 通道 = 颜色类型 === 0 ? 1 : 颜色类型 === 2 ? 3 : 颜色类型 === 6 ? 4 : 0;
  assert.ok(通道 > 0, `${路径} 颜色类型 ${颜色类型} 不支持`);
  const 原 = inflateSync(Buffer.concat(数据块));
  const 行字节 = 宽 * 通道;
  const 像素 = Buffer.alloc(行字节 * 高);
  let 源偏移 = 0;
  for (let y = 0; y < 高; y++) {
    const 滤波 = 原[源偏移++];
    for (let i = 0; i < 行字节; i++) {
      const a = i >= 通道 ? 像素[y * 行字节 + i - 通道] : 0;
      const b = y > 0 ? 像素[(y - 1) * 行字节 + i] : 0;
      const c = i >= 通道 && y > 0 ? 像素[(y - 1) * 行字节 + i - 通道] : 0;
      const 值 = 原[源偏移++];
      let 还原;
      if (滤波 === 0) 还原 = 值;
      else if (滤波 === 1) 还原 = 值 + a;
      else if (滤波 === 2) 还原 = 值 + b;
      else if (滤波 === 3) 还原 = 值 + Math.floor((a + b) / 2);
      else {
        const p = a + b - c;
        const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        还原 = 值 + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
      }
      像素[y * 行字节 + i] = 还原 & 0xff;
    }
  }
  return { 宽, 高, 位深, 颜色类型, 通道, 像素 };
}

function 统计图像(图: 解码图) {  
  const { 宽, 高, 通道, 像素 } = 图;
  let 亮度和 = 0, 饱和和 = 0, 数 = 0;
  for (let i = 0; i < 宽 * 高; i++) {
    const o = i * 通道;
    const r = 像素[o] / 255, g = 通道 >= 3 ? 像素[o + 1] / 255 : r, b = 通道 >= 3 ? 像素[o + 2] / 255 : r;
    亮度和 += r * 0.2126 + g * 0.7152 + b * 0.0722;
    const 最大 = Math.max(r, g, b), 最小 = Math.min(r, g, b);
    饱和和 += 最大 > 1e-6 ? (最大 - 最小) / 最大 : 0;
    数++;
  }
  return { 平均亮度: 亮度和 / 数, 平均饱和: 饱和和 / 数 };
}

function 平均法线(图: 解码图) {
  const { 宽, 高, 像素 } = 图;
  let rx = 0, ry = 0, rz = 0;
  for (let i = 0; i < 宽 * 高; i++) {
    rx += 像素[i * 3] / 255;
    ry += 像素[i * 3 + 1] / 255;
    rz += 像素[i * 3 + 2] / 255;
  }
  const 数 = 宽 * 高;
  return { x: rx / 数, y: ry / 数, z: rz / 数 };
}

function 接缝强度(图: 解码图) {
  const { 宽, 高, 通道, 像素 } = 图;
  const 列差 = (a: number, b: number) => {
    let 和 = 0;
    for (let y = 0; y < 高; y++) {
      const o1 = (y * 宽 + a) * 通道, o2 = (y * 宽 + b) * 通道;
      和 += Math.abs(像素[o1] - 像素[o2]) + (通道 >= 3 ? Math.abs(像素[o1 + 1] - 像素[o2 + 1]) : 0);
    }
    return 和 / 高;
  };
  const 行差 = (a: number, b: number) => {
    let 和 = 0;
    for (let x = 0; x < 宽; x++) {
      const o1 = (a * 宽 + x) * 通道, o2 = (b * 宽 + x) * 通道;
      和 += Math.abs(像素[o1] - 像素[o2]) + (通道 >= 3 ? Math.abs(像素[o1 + 1] - 像素[o2 + 1]) : 0);
    }
    return 和 / 宽;
  };
  let 列峰 = 0, 行峰 = 0;
  for (let x = 1; x < 宽; x++) 列峰 = Math.max(列峰, 列差(x - 1, x));
  for (let y = 1; y < 高; y++) 行峰 = Math.max(行峰, 行差(y - 1, y));
  return { 列环绕: 列差(0, 宽 - 1), 列峰, 行环绕: 行差(0, 高 - 1), 行峰 };
}

test('材质贴图_每个族引用的贴图文件真实存在且非空', () => {
  const 缺 = [];
  for (const 族 of 贴图族名表) {
    for (const 种类 of 贴图种类名表) {
      if (!族有贴图(族, 种类)) continue;
      const 路径 = join(贴图根, 取贴图相对路径(族, 种类).replace('textures/', ''));
      try {
        if (statSync(路径).size < 256) 缺.push(`${族}/${种类} 过小`);
      } catch {
        缺.push(`${族}/${种类} 缺失`);
      }
    }
  }
  for (const 图集 of 图集名表) {
    const 路径 = join(贴图根, 取图集相对路径(图集).replace('textures/', ''));
    try {
      if (statSync(路径).size < 256) 缺.push(`图集 ${图集} 过小`);
    } catch {
      缺.push(`图集 ${图集} 缺失`);
    }
  }
  assert.deepEqual(缺, []);
});

test('材质贴图_PNG 尺寸与声明一致且颜色类型符合用途', () => {
  for (const 族 of 贴图族名表) {
    for (const 种类 of 贴图种类名表) {
      if (!族有贴图(族, 种类)) continue;
      const 图 = 读PNG(join(贴图根, 取贴图相对路径(族, 种类).replace('textures/', '')));
      const 声明 = 贴图案据[族].尺寸[种类];
      assert.equal(图.宽, 声明, `${族}/${种类} 宽 ${图.宽} 应为 ${声明}`);
      assert.equal(图.高, 声明, `${族}/${种类} 高 ${图.高} 应为 ${声明}`);
      assert.equal(图.位深, 8, `${族}/${种类} 位深应为 8`);
      const 应彩色 = 种类 === '反照率' || 种类 === '法线' || 种类 === '金属AO';
      assert.equal(图.通道, 应彩色 ? 3 : 1, `${族}/${种类} 颜色类型 ${图.颜色类型} 与用途不符`);
    }
  }
  for (const 图集 of 图集名表) {
    const 据 = 贴图集据[图集];
    const 图 = 读PNG(join(贴图根, 取图集相对路径(图集).replace('textures/', '')));
    assert.equal(图.宽, 据.边长);
    assert.equal(图.高, 据.边长);
    assert.equal(图.通道, 4, `${图集} 图集应带透明通道`);
  }
});

test('材质贴图_反照率不饱和不过曝，玻璃不出反照率', () => {
  const 违规 = [];
  for (const 族 of 贴图族名表) {
    if (!族有贴图(族, '反照率')) {
      assert.equal(贴图案据[族].尺寸.反照率, 0, `${族} 无反照率时尺寸应为 0`);
      continue;
    }
    const 统计 = 统计图像(读PNG(join(贴图根, 取贴图相对路径(族, '反照率').replace('textures/', ''))));
    if (统计.平均亮度 < 反照率平均亮度区间[0] || 统计.平均亮度 > 反照率平均亮度区间[1]) 违规.push(`${族} 平均亮度 ${统计.平均亮度.toFixed(3)}`);
    if (统计.平均饱和 > 反照率饱和上限) 违规.push(`${族} 平均饱和 ${统计.平均饱和.toFixed(3)}`);
  }
  assert.deepEqual(违规, []);
});

test('材质贴图_法线图平均向量接近 0.5,0.5,1 且切线不朝内', () => {
  for (const 族 of 贴图族名表) {
    if (!族有贴图(族, '法线')) continue;
    const 均 = 平均法线(读PNG(join(贴图根, 取贴图相对路径(族, '法线').replace('textures/', ''))));
    assert.ok(Math.abs(均.x - 0.5) < 0.04, `${族} 法线平均 x ${均.x.toFixed(3)}`);
    assert.ok(Math.abs(均.y - 0.5) < 0.04, `${族} 法线平均 y ${均.y.toFixed(3)}`);
    assert.ok(均.z > 0.82, `${族} 法线平均 z ${均.z.toFixed(3)} 过低`);
    assert.ok(均.z <= 1.0, `${族} 法线平均 z ${均.z.toFixed(3)} 越界`);
    if (贴图案据[族].法线强度 >= 0.2) assert.ok(均.z < 0.999, `${族} 声明了法线强度 ${贴图案据[族].法线强度} 却近乎平坦`);
  }
});

test('材质贴图_贴图可无缝平铺，环绕接缝不超过内部相邻列', () => {
  for (const 族 of 贴图族名表) {
    if (!族有贴图(族, '反照率')) continue;
    const 缝 = 接缝强度(读PNG(join(贴图根, 取贴图相对路径(族, '反照率').replace('textures/', ''))));
    assert.ok(缝.列环绕 <= 缝.列峰 * 1.05, `${族} 列环绕接缝 ${缝.列环绕.toFixed(1)} 超过列内最大相邻差 ${缝.列峰.toFixed(1)}`);
    assert.ok(缝.行环绕 <= 缝.行峰 * 1.05, `${族} 行环绕接缝 ${缝.行环绕.toFixed(1)} 超过行内最大相邻差 ${缝.行峰.toFixed(1)}`);
  }
});

test('材质贴图_图集尺寸与条目数一致，招牌条目全部来自既有文案表', () => {
  for (const 图集 of 图集名表) {
    const 据 = 贴图集据[图集];
    assert.equal(据.列 * 据.行, 据.条目.length, `${图集} 格数 ${据.列}x${据.行} 与条目 ${据.条目.length} 不符`);
    assert.equal(据.边长 % 据.列, 0, `${图集} 边长应能被列数整除`);
    assert.equal(据.边长 / 据.列, 据.单格像素, `${图集} 单格像素与边长/列数不符`);
  }
  const 招牌键 = new Set(Object.keys(广告键表));
  for (const 条目 of 贴图集据.招牌.条目) assert.ok(招牌键.has(条目), `招牌图集条目 ${条目} 不在广告键表`);
  for (const 图集 of 图集名表) {
    const uv = 取图集格UV(图集, 0);
    assert.equal(uv[3], 1 / 贴图集据[图集].行);
    assert.equal(取图集条目序号(图集, 贴图集据[图集].条目[1]), 1);
  }
  assert.equal(取图集格UV('招牌', 4)[1], 1 - 2 * (1 / 3));
});

test('材质贴图_族表无重复基名无重复键，配方覆盖全部族', () => {
  const 基名 = new Set();
  for (const 族 of 贴图族名表) {
    const 据 = 贴图案据[族];
    assert.ok(据.基名.length > 0, `${族} 基名为空`);
    assert.ok(!基名.has(据.基名), `${族} 基名 ${据.基名} 重复`);
    基名.add(据.基名);
    assert.ok(据.平铺米 > 0, `${族} 平铺米必须为正`);
    assert.ok(据.法线强度 > 0 && 据.法线强度 <= 1, `${族} 法线强度越界`);
    assert.ok(据.粗糙度[0] < 据.粗糙度[1], `${族} 粗糙度区间未递增`);
    assert.match(据.底色调, /^#[0-9a-f]{6}$/i, `${族} 底色调格式`);
  }
  assert.equal(new Set(贴图族名表).size, 贴图族名表.length);
  assert.deepEqual([...烘焙配方名表].sort(), [...贴图族名表].sort());
});

test('材质贴图_总字节数在 12 MB 预算内', () => {
  const 文件 = readdirSync(贴图根).filter((名) => 名.endsWith('.png'));
  const 总量 = 文件.reduce((和, 名) => 和 + statSync(join(贴图根, 名)).size, 0);
  assert.ok(总量 > 0);
  assert.ok(总量 <= 贴图总字节预算, `贴图总量 ${(总量 / 1024 / 1024).toFixed(2)} MB 超过预算`);
});

test('材质贴图_烘焙确定性与 PNG 编码稳定', () => {
  assert.equal(周期噪声(0.13, 0.77, 16, 7), 周期噪声(0.13, 0.77, 16, 7));
  assert.notEqual(周期噪声(0.13, 0.77, 16, 7), 周期噪声(0.13, 0.77, 16, 8));
  assert.ok(Math.abs(周期噪声(1 + 0.13, 0.77, 16, 7) - 周期噪声(0.13, 0.77, 16, 7)) < 1e-12);
  const 画 = () => {
    const 数据 = new Uint8Array(48 * 48 * 3);
    for (let y = 0; y < 48; y++) {
      for (let x = 0; x < 48; x++) {
        const 值 = Math.round(周期噪声(x / 48, y / 48, 8, 3) * 255);
        const o = (y * 48 + x) * 3;
        数据[o] = 值;
        数据[o + 1] = 值;
        数据[o + 2] = 值;
      }
    }
    return 编码PNG(48, 48, 3, 数据);
  };
  const 甲 = createHash('sha256').update(画()).digest('hex');
  const 乙 = createHash('sha256').update(画()).digest('hex');
  assert.equal(甲, 乙);
});

test('材质库_占位贴图与真实贴图共用同一套可过滤采样', () => {
  预载材质库();
  取图集贴图(图集名表[0]);
  try {
    const 统计 = 材质库统计();
    assert.ok(统计.图集数 >= 1);
    assert.equal(统计.占位可过滤, true);
  } finally {
    释放材质库();
  }
});

test('材质贴图_材质库各向异性不超过渲染器上限与 8', () => {
  assert.equal(设置材质库各向异性上限(64), 8);
  assert.equal(设置材质库各向异性上限(4), 4);
  assert.equal(设置材质库各向异性上限(0), 8);
  assert.equal(取材质库各向异性上限(), 8);
  const 统计 = 材质库统计();
  assert.equal(统计.族数, 贴图族名表.length);
  assert.equal(统计.图集数, 0);
  assert.equal(统计.各向异性, 8);
  assert.deepEqual(统计.图集条目数.map((项) => 项.条目), 图集名表.map((名) => 贴图集据[名].条目.length));
  assert.deepEqual(材质库失败表(), []);
});
