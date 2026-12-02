import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { 英尺每米, 米转英尺, 弧度转罗盘朝向, 雷达缓存边, 雷达覆盖余量 } from '../../shared/domain/导航参数.js';
import { 文本 as zh文本 } from '../../client/locales/zh-CN.js';
import { 文本 as en文本 } from '../../client/locales/en-US.js';

test('导航_米换算英尺_与精确换算一致', () => {
  assert.equal(米转英尺(0), 0);
  assert.ok(Math.abs(米转英尺(96 / 英尺每米) - 96) < 1e-6);
  assert.equal(米转英尺(Number.NaN), 0);
  assert.equal(米转英尺(-5), 0);
});

test('导航_角色弧度转罗盘朝向_各方向一致', () => {
  assert.equal(弧度转罗盘朝向(Math.PI), 0);
  assert.equal(弧度转罗盘朝向(Math.PI / 2), 90);
  assert.equal(弧度转罗盘朝向(0), 180);
  assert.equal(弧度转罗盘朝向(-Math.PI / 2), 270);
  assert.equal(弧度转罗盘朝向(Number.NaN), 0);
});

test('导航_掉头文案不指定左右方向', () => {
  assert.equal(zh文本['导航.掉头'], '掉头');
  assert.equal(en文本['导航.掉头'], 'U-turn ahead');
});


test('导航_旋转雷达缓存_包含完整对角线与安全余量', () => {
  for (const [宽, 高] of [[307, 164], [186, 112], [230, 132], [330, 184]]) {
    const 边 = 雷达缓存边(宽, 高);
    assert.ok(边 >= Math.ceil((Math.hypot(宽, 高) / 2 + 雷达覆盖余量) * 2));
    assert.ok(Number.isInteger(边));
  }
});

test('导航_客户端所有脚本通过语法检查', () => {
  const 目录 = fileURLToPath(new URL('../../client/world/js/', import.meta.url));
  for (const 文件 of readdirSync(目录).filter(文件 => 文件.endsWith('.js'))) {
    execFileSync(process.execPath, ['--check', join(目录, 文件)], { stdio: 'pipe' });
  }
});
