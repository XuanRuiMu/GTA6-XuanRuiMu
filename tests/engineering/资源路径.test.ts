import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { 资源地址 } from '../../shared/domain/资源地址.js';

const 基线 = '/GTA6/';

function 带基址(基址: string, 动作: () => void): void {
  const 旧 = process.env.GTA6_BASE_URL;
  process.env.GTA6_BASE_URL = 基址;
  try { 动作(); } finally {
    if (旧 === undefined) delete process.env.GTA6_BASE_URL; else process.env.GTA6_BASE_URL = 旧;
  }
}

test('资源地址_带基址且去掉前导斜杠', () => {
  带基址(基线, () => {
    assert.equal(资源地址('models/Lucia.glb'), '/GTA6/models/Lucia.glb');
    assert.equal(资源地址('/models/Lucia.glb'), '/GTA6/models/Lucia.glb');
    assert.equal(资源地址('textures/asphalt-diffuse.jpg'), '/GTA6/textures/asphalt-diffuse.jpg');
    assert.equal(资源地址('models/decoders/'), '/GTA6/models/decoders/');
  });
});

test('资源地址_基址不带尾斜杠时自动补', () => {
  带基址('/GTA6', () => {
    assert.equal(资源地址('models/CarConcept.glb'), '/GTA6/models/CarConcept.glb');
  });
});

test('资源地址_绝对地址原样返回', () => {
  带基址(基线, () => {
    assert.equal(资源地址('https://example.com/a.glb'), 'https://example.com/a.glb');
  });
});

test('资源路径_客户端不许写根绝对资源字面量', () => {
  const 根 = resolve('client');
  const 文件们 = readdirSync(根, { recursive: true }).filter(名 => /\.(js|ts)$/.test(String(名)));
  const 命中: Array<{ 文件: string; 行: number; 片段: string }> = [];
  for (const 相对 of 文件们) {
    const 文本 = readFileSync(join(根, String(相对)), 'utf8');
    const 行们 = 文本.split(/\r?\n/);
    for (let 序 = 0; 序 < 行们.length; 序++) {
      if (/(['"`])\/(?:models|textures)\//.test(行们[序])) 命中.push({ 文件: `client/${String(相对)}`, 行: 序 + 1, 片段: 行们[序].trim().slice(0, 160) });
    }
  }
  assert.deepEqual(命中, [], `资源路径必须走 资源地址()，不许写根绝对字面量：\n${命中.map(项 => `${项.文件}:${项.行} ${项.片段}`).join('\n')}`);
});
