import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 是本项目残留, 描述端口占用 } from '../../scripts/浏览器守则.mjs';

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
