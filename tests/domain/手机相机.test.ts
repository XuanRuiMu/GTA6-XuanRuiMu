import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  镜头滤镜表, 取滤镜, 滤镜像素, 滤镜样式,
  镜头变焦档位, 自拍姿势表, 默认镜头设置, 规整镜头设置,
  相册容量, 相册单张上限, 相册总量上限, 规整相册, 相册可新增, 相册占用, 相册容量文案键, 图片数据可用,
  type 相册条目
} from '../../client/gameplay/手机数据.js';

function 相册记录(序号: number, 图片长度 = 1000): 相册条目 {
  return {
    id: `photo-${序号}`,
    image: `data:image/jpeg;base64,/9j/${'A'.repeat(图片长度)}`,
    createdAt: 1_700_000_000_000 + 序号 * 1000,
    title: '手机.木兰纪元',
    地点键: '地点.海滨',
    x: 序号,
    z: -序号
  };
}

test('相机滤镜_十七种且编号与参数表唯一', () => {
  assert.equal(镜头滤镜表.length, 17);
  assert.equal(new Set(镜头滤镜表.map(项 => 项.编号)).size, 17);
  assert.equal(new Set(镜头滤镜表.map(项 => 项.名称键)).size, 17);
  const 参数指纹 = 镜头滤镜表.map(项 => JSON.stringify(项.参数));
  assert.equal(new Set(参数指纹).size, 17);
});

test('相机滤镜_每种参数组合都产生不同成像', () => {
  const 探针颜色: readonly [number, number, number][] = [[24, 48, 96], [200, 130, 40], [90, 210, 150], [255, 255, 255], [0, 0, 0]];
  const 探针位置 = [{ x: 0, y: 0 }, { x: 0.4, y: -0.6 }, { x: -0.8, y: 0.8 }];
  const 结果 = 镜头滤镜表.map(项 => 探针颜色.map(颜色 => 探针位置.map(位置 => 滤镜像素(项.参数, 颜色, 位置).join('/'))).flat().join('|'));
  assert.equal(new Set(结果).size, 17);
});

test('相机滤镜_原色不改写像素且未知编号回落原色', () => {
  const 原色 = 取滤镜('原色');
  assert.deepEqual(滤镜像素(原色.参数, [10, 20, 30], { x: 0.5, y: -0.5 }), [10, 20, 30]);
  assert.equal(取滤镜('不存在的滤镜').编号, '原色');
  assert.deepEqual(滤镜像素(取滤镜('不存在的滤镜').参数, [10, 20, 30]), [10, 20, 30]);
  assert.equal(滤镜样式('原色'), 'none');
  assert.equal(滤镜样式('不存在'), 'none');
});

test('相机滤镜_预览样式由同一份参数推导', () => {
  assert.ok(滤镜样式('霓虹').includes('hue-rotate(-14deg)'));
  assert.ok(滤镜样式('霓虹').includes('saturate(1.55)'));
  assert.ok(滤镜样式('夜视').includes('grayscale(1)'));
  assert.ok(滤镜样式('反相').includes('invert(1)'));
  for (const 项 of 镜头滤镜表.filter(项 => 项.编号 !== '原色')) assert.notEqual(滤镜样式(项.编号), 'none');
});

test('相机变焦_档位含五倍且设置规整保留合法档位', () => {
  assert.deepEqual([...镜头变焦档位], [1, 2, 5]);
  assert.equal(规整镜头设置({ 变焦: 5 }).变焦, 5);
  assert.equal(规整镜头设置({ 变焦: 2 }).变焦, 2);
  assert.equal(规整镜头设置({ 变焦: 1 }).变焦, 1);
  assert.equal(规整镜头设置({ 变焦: 3 }).变焦, 默认镜头设置.变焦);
  assert.equal(规整镜头设置(null).变焦, 1);
});

test('相机自拍_至少三种姿势且非法姿势回落默认', () => {
  assert.ok(自拍姿势表.length >= 3);
  assert.equal(new Set(自拍姿势表.map(项 => 项.编号)).size, 自拍姿势表.length);
  assert.ok(自拍姿势表.every(项 => 项.名称键.length > 0 && 项.动作键.length > 0));
  for (const 项 of 自拍姿势表) assert.equal(规整镜头设置({ 姿势: 项.编号 }).姿势, 项.编号);
  assert.equal(规整镜头设置({ 姿势: '不存在' }).姿势, 默认镜头设置.姿势);
  assert.equal(规整镜头设置({ 前置: true }).前置, true);
  assert.equal(规整镜头设置({ 前置: 'yes' }).前置, false);
});

test('相册容量_三十二格且按时间倒序保留最新', () => {
  assert.equal(相册容量, 32);
  const 原始 = Array.from({ length: 40 }, (_, 序号) => 相册记录(序号));
  const 结果 = 规整相册(原始);
  assert.equal(结果.length, 32);
  assert.equal(结果[0].id, 'photo-39');
  assert.equal(结果[31].id, 'photo-8');
  assert.equal(规整相册([]).length, 0);
  assert.equal(规整相册(null).length, 0);
});

test('相册容量_非法条目被拒且字段规整', () => {
  const 合法 = 规整相册([
    { ...相册记录(1), 变焦: 5, 滤镜: '霓虹', 姿势: '比心', 前置: true },
    { id: '', image: 'x', createdAt: 0, title: '', 地点键: '' },
    { ...相册记录(2), image: 'https://example.com/a.jpg' }
  ]);
  assert.equal(合法.length, 1);
  assert.equal(合法[0].变焦, 5);
  assert.equal(合法[0].滤镜, '霓虹');
  assert.equal(合法[0].姿势, '比心');
  assert.equal(合法[0].前置, true);
  assert.equal(合法[0].地点键, '地点.海滨');
});

test('相册溢出_满格拒绝而非静默丢照片', () => {
  const 满格 = Array.from({ length: 相册容量 }, (_, 序号) => 相册记录(序号));
  assert.deepEqual(相册可新增(满格, 1000), { ok: false, 原因: '已满' });
  assert.deepEqual(相册可新增([], 相册单张上限 + 1), { ok: false, 原因: '单张过大' });
  const 大图 = [相册记录(1, 相册单张上限), 相册记录(2, 相册单张上限), 相册记录(3, 相册单张上限)];
  assert.deepEqual(相册可新增(大图, 1000), { ok: false, 原因: '空间不足' });
  assert.deepEqual(相册可新增([相册记录(1)], 1000), { ok: true });
  assert.equal(相册占用(大图), 大图.reduce((合计, 项) => 合计 + 项.image.length, 0));
  assert.ok(相册总量上限 < 相册单张上限 * 相册容量);
});

test('相册容量文案_未满与满格给出不同文案键', () => {
  assert.equal(相册容量文案键(0), '手机.相册.容量');
  assert.equal(相册容量文案键(31), '手机.相册.容量');
  assert.equal(相册容量文案键(32), '手机.相册.已满');
  assert.equal(相册容量文案键(99), '手机.相册.已满');
});

test('图片数据_只认可解码的 JPEG PNG WebP 前缀', () => {
  assert.equal(图片数据可用('data:image/jpeg;base64,/9j/4AAQSkZJRg'), true);
  assert.equal(图片数据可用(`data:image/png;base64,iVBORw0KGgo${'A'.repeat(8)}`), true);
  assert.equal(图片数据可用('data:image/webp;base64,UklGRgAAAABXRUJQ'), true);
  assert.equal(图片数据可用('data:image/jpeg;base64,AAAAAAAA'), false);
  assert.equal(图片数据可用('data:image/svg+xml;base64,PHN2Zy'), false);
  assert.equal(图片数据可用('https://example.com/a.jpg'), false);
  assert.equal(图片数据可用(null), false);
});
