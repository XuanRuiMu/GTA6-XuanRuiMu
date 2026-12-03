import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 是本项目残留, 描述端口占用, 应回收, 内存够不够, 检查验收前提, 最小可用内存吉字节 } from '../../scripts/浏览器守则.mjs';
import { readFileSync } from 'node:fs';

test('浏览器守则_本项目残留认得本项目 vite 与世界服务', () => {
  assert.equal(是本项目残留('C:\\node.exe C:\\Users\\xuanr\\Desktop\\玄锐暮工作区\\GTA6内测版\\node_modules\\vite\\bin\\vite.js --port 5175'), true);
  assert.equal(是本项目残留('node --import tsx server/网络/世界服务.ts'), true);
  assert.equal(是本项目残留('node C:\\x\\GTA6内测版\\scripts\\浏览器验收.mjs'), true);
});

test('浏览器守则_别人的服务不算本项目残留', () => {
  assert.equal(是本项目残留('node D:\\和我恋爱吧\\server.js'), false);
  assert.equal(是本项目残留('node D:\\lianaiba\\server.js'), false);
  assert.equal(是本项目残留(''), false);
  assert.equal(是本项目残留('C:\\Windows\\System32\\svchost.exe'), false);
});

test('浏览器守则_无人占用时给出直白话', () => {
  assert.equal(描述端口占用([]), '端口没有被占用');
});

test('浏览器守则_占用说明带端口进程号进程名与命令行', () => {
  const 说明 = 描述端口占用([{ 端口: 5175, 进程号: 1234, 进程名: 'node.exe', 命令行: 'node D:\\别的项目\\server.js' }]);
  assert.ok(说明.includes('端口 5175'));
  assert.ok(说明.includes('PID 1234'));
  assert.ok(说明.includes('node.exe'));
  assert.ok(说明.includes('别 的 项目'.replace(/ /g, '')) || 说明.includes('别的项目'));
});

test('浏览器守则_多个占用用分号连成一句', () => {
  const 说明 = 描述端口占用([
    { 端口: 5175, 进程号: 1, 进程名: 'node.exe', 命令行: '' },
    { 端口: 8787, 进程号: 2, 进程名: 'node.exe', 命令行: '' }
  ]);
  assert.equal(说明.split('；').length, 2);
});

test('浏览器守则_只有本轮之后起的本项目服务才回收', () => {
  const 起 = 1_800_000_000_000;
  const 世界 = { 端口: 8787, 进程号: 1, 进程名: 'node.exe', 命令行: 'node --import tsx server/网络/世界服务.ts', 创建毫秒: 起 + 5000 };
  assert.equal(应回收(世界, { 起始毫秒: 起 }), true);
  assert.equal(应回收({ ...世界, 创建毫秒: 起 - 60_000 }, { 起始毫秒: 起 }), false);
  assert.equal(应回收({ ...世界, 创建毫秒: 0 }, { 起始毫秒: 起 }), false);
  assert.equal(应回收(世界, { 起始毫秒: 起, 允许回收本项目: false }), false);
});

test('浏览器守则_别人的服务即使新也不算本项目残留', () => {
  const 起 = 1_800_000_000_000;
  assert.equal(应回收({ 端口: 5175, 进程号: 2, 进程名: 'node.exe', 命令行: 'node D:\和我恋爱吧\server.ts', 创建毫秒: 起 + 1000 }, { 起始毫秒: 起 }), false);
});

test('浏览器守则_门禁四五的端口从环境变量读，默认 8787 / 5175', () => {
  for (const 文件 of ['scripts/浏览器验收.mjs', 'scripts/浏览器联机验收.mjs']) {
    const 文本 = readFileSync(new URL(`../../${文件}`, import.meta.url), 'utf8');
    assert.match(文本, /process\.env\.GTA6_DEV_PORT \|\| 5175/);
    assert.match(文本, /process\.env\.GTA6_WORLD_PORT \|\| 8787/);
    assert.doesNotMatch(文本, /确保端口可用\(\[\s*8787/);
    assert.doesNotMatch(文本, /QA端口 = 5175;/);
  }
});

test('浏览器守则_可用内存低于 4 GB 判不够', () => {
  assert.equal(内存够不够(最小可用内存吉字节), true);
  assert.equal(内存够不够(最小可用内存吉字节 - 0.1), false);
  assert.equal(内存够不够(1.1), false);
  assert.equal(内存够不够(null), true);
});

test('浏览器守则_内存不够时直接拦下并说清怎么收', () => {
  assert.throws(() => 检查验收前提(2.1), /MEMORY_TOO_LOW.*2\.1 GB.*4 GB/);
  assert.doesNotThrow(() => 检查验收前提(9.6));
});

test('浏览器守则_两个浏览器门禁都先查内存再占端口', () => {
  for (const 文件 of ['scripts/浏览器验收.mjs', 'scripts/浏览器联机验收.mjs']) {
    const 文本 = readFileSync(new URL(`../../${文件}`, import.meta.url), 'utf8');
    assert.match(文本, /检查验收前提\(\);/);
    assert.ok(文本.indexOf('检查验收前提();') < 文本.indexOf('await 确保端口可用('), `${文件} 先占端口后查内存`);
  }
});
