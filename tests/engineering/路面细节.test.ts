import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  像素亮度,
  画面细节指标,
  阴影覆盖占比,
  画面细节达标,
  画面细节下限
} from '../../shared/domain/材质校验.js';
import { 取时段参数, 太阳方向, 雾密度, 天气参数表 } from '../../shared/domain/天气.js';

const 材质源 = readFileSync(new URL('../../client/world/js/TSL材质.js', import.meta.url), 'utf8');
const 光照源 = readFileSync(new URL('../../client/world/js/光照.js', import.meta.url), 'utf8');

function 造图(宽: number, 高: number, 取值: (x: number, y: number) => number): Float32Array {
  const 亮度 = new Float32Array(宽 * 高);
  for (let y = 0; y < 高; y++) {
    for (let x = 0; x < 宽; x++) 亮度[y * 宽 + x] = 取值(x, y);
  }
  return 亮度;
}

const 整幅 = { 左: 0, 右: 1, 上: 0, 下: 1 };

test('画面细节_整片平灰必须判不达标', () => {
  const 平灰 = 造图(96, 96, () => 0.38);
  const 指标 = 画面细节指标(平灰, 96, 96, 整幅);
  assert.equal(指标.局部标准差中位数, 0);
  assert.deepEqual(画面细节达标(指标, 0), ['路面局部对比度', '路面纹理能量', '路面投影像素占比']);
});

test('画面细节_颗粒反照率过对比度与纹理能量下限', () => {
  const 噪 = 造图(96, 96, (x, y) => {
    const h = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
    return 0.34 + (h - Math.floor(h)) * 0.16;
  });
  const 指标 = 画面细节指标(噪, 96, 96, 整幅);
  assert.ok(指标.局部标准差中位数 >= 画面细节下限.局部标准差中位数, `对比度 ${指标.局部标准差中位数}`);
  assert.ok(指标.纹理能量 >= 画面细节下限.纹理能量, `纹理能量 ${指标.纹理能量}`);
});

test('画面细节_半幅投影过投影占比下限', () => {
  const 开 = 造图(64, 64, (x) => (x < 32 ? 0.30 : 0.56));
  const 关 = 造图(64, 64, () => 0.56);
  const 占比 = 阴影覆盖占比(开, 关, 64, 64, 整幅);
  assert.ok(Math.abs(占比 - 0.5) < 0.01, `占比 ${占比}`);
  assert.ok(占比 >= 画面细节下限.投影像素占比);
});

test('画面细节_像素亮度按 Rec709 折算', () => {
  const 亮度 = 像素亮度([255, 255, 255, 255, 0, 0, 0, 255], 4);
  assert.ok(Math.abs(亮度[0] - 1) < 1e-6);
  assert.ok(Math.abs(亮度[1]) < 1e-6);
});

test('路面细节_沥青反照率来自程序化贴图而非照片纹理', () => {
  assert.match(材质源, /function 沥青程序化贴图\(\)/);
  assert.match(材质源, /new THREE\.DataTexture\(数据, 边长, 边长, THREE\.RGBAFormat\)/);
  assert.match(材质源, /const 边长 = 程序化贴图边长/);
  assert.match(材质源, /贴图\.minFilter = THREE\.LinearMipmapLinearFilter/);
  assert.match(材质源, /贴图\.generateMipmaps = true/);
  assert.match(材质源, /贴图\.anisotropy = 各向异性上限/);
  assert.match(材质源, /程序化贴图采样\(positionWorld\.xz\.div\(沥青贴图覆盖米\)\)/);
  assert.doesNotMatch(材质源, /textures\/asphalt-diffuse/);
  assert.doesNotMatch(材质源, /textures\/pavement-diffuse/);
});

test('路面细节_路面材质含颗粒斑块车辙油带法线粗糙度', () => {
  const 路面段 = 材质源.slice(材质源.indexOf('function 创建路面材质'), 材质源.indexOf('function 创建路面标线材质'));
  assert.match(路面段, /沥青颗粒/);
  assert.match(路面段, /沥青斑驳/);
  assert.match(路面段, /沥青大斑/);
  assert.match(路面段, /const 车辙 = max\(/);
  assert.match(路面段, /const 油带 = max\(/);
  assert.match(路面段, /const 沥青粒高 = 程序化贴图采样\(/);
  assert.match(路面段, /const 沥青粗样 = 程序化贴图采样\(/);
  assert.match(路面段, /mat\.normalNode = Fn\(/);
  assert.match(路面段, /mat\.roughnessNode = Fn\(/);
  assert.match(路面段, /patchCover/);
});

test('路面细节_人行道有板缝与污渍且改用程序化颗粒', () => {
  const 人行道段 = 材质源.slice(材质源.indexOf('function 创建人行道材质'), 材质源.indexOf('function 创建路缘石材质'));
  assert.match(人行道段, /joints\.mul\(0\.85\)/);
  assert.match(人行道段, /const stain = smoothstep\(/);
  assert.match(人行道段, /铺装颗粒/);
  assert.match(人行道段, /const 铺装粒高 = 程序化贴图采样\(/);
});

test('路面细节_太阳方向由天气域时段参数给出且横切街道', () => {
  const 白天 = 取时段参数('白天');
  assert.equal(白天.太阳高度角, 58);
  assert.equal(白天.太阳方位角, 118);
  const 与街道夹角 = Math.abs(((白天.太阳方位角 - 180 + 540) % 360) - 180);
  assert.ok(与街道夹角 > 15, `白天方位角 ${白天.太阳方位角} 与街道同轴，夹角 ${与街道夹角}`);
  const 方向 = 太阳方向(白天);
  const 长度 = Math.hypot(方向.x, 方向.y, 方向.z);
  assert.ok(Math.abs(长度 - 1) < 1e-6, `方向未归一 ${长度}`);
  assert.ok(方向.y > 0 && 方向.y < 1, `高度角投影 ${方向.y}`);
  assert.match(光照源, /太阳方向\(参数\)/);
  assert.doesNotMatch(光照源, /skyDirection\(/);
});

test('路面细节_阴影相机偏移按太阳高度换算且不除零', () => {
  assert.match(光照源, /const SHADOW_RANGE = 550;/);
  assert.match(光照源, /const 太阳高度 = Math\.max\(SHADOW_MIN_SUN_Y, Math\.abs\(light\.position\.y\)\)/);
  assert.match(光照源, /const extra = Math\.ceil\(this\.阴影范围米 \/ 太阳高度\)/);
  assert.doesNotMatch(光照源, /elements\[9\]/);
});

test('路面细节_雾密度由天气能见度推导且晴天低于远景糊白阈值', () => {
  assert.match(光照源, /const 雾 = 雾密度\(参数\.能见度米\) \* this\.雾密度倍率/);
  assert.doesNotMatch(光照源, /fogDensity: /);
  const 晴 = 雾密度(天气参数表.晴.能见度米);
  const 雷雨 = 雾密度(天气参数表.雷雨.能见度米);
  assert.ok(晴 <= 2e-4, `晴天雾密度 ${晴}`);
  assert.ok(雷雨 > 晴 * 5, `雷雨 ${雷雨} 与晴 ${晴} 的比值不足 5`);
  assert.ok(雾密度(天气参数表.大雨.能见度米) > 雾密度(天气参数表.小雨.能见度米), '能见度越低雾越浓');
});

test('立面细节_楼层横带与窗洞阴影提对比', () => {
  const 立面段 = 材质源.slice(材质源.indexOf('function 创建战前建筑材质'), 材质源.indexOf('function 创建立面砌块'));
  assert.match(立面段, /const 层横带 = 滤波器脉冲\(fract\(gridV\)/);
  assert.match(立面段, /isSillUnderShadow\.mul\(0\.52\)/);
  const 反射 = 立面段.match(/const glassCol = mix\(upperGlassBase, 天空反射, ([^\n]*)\)/);
  assert.ok(反射, '未找到窗玻璃反射混合');
  assert.ok(/fresnel\.mul\(0\.30\)\.add\(0\.24\)/.test(反射[1]), `反射占比 ${反射[1]}`);
});
