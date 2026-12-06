import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const 目录 = 'client/world/js';
const 文件们 = readdirSync(目录).filter((名) => 名.endsWith('.js'));
const 受光构造 = /new THREE\.(Mesh(?:Standard|Physical|Lambert|Phong)(?:Node)?Material)\s*\(\s*\{/g;
const 基础构造 = /new THREE\.MeshBasicNodeMaterial\s*\(\s*(\{[^}]*\})?/;

function 行号(源: string, 位置: number): number {
  return 源.slice(0, 位置).split('\n').length;
}

function 扫描缺外观受光材质(): string[] {
  const 问题: string[] = [];
  for (const 文件 of 文件们) {
    const 源 = readFileSync(join(目录, 文件), 'utf8');
    const 有实例色 = /\.setColorAt\(/.test(源);
    受光构造.lastIndex = 0;
    let 匹配: RegExpExecArray | null;
    while ((匹配 = 受光构造.exec(源)) !== null) {
      const 近窗 = 源.slice(匹配.index, 匹配.index + 400);
      const 远窗 = 源.slice(匹配.index, 匹配.index + 7000);
      const 展开令牌 = /\.\.\.\s*[A-Za-z_$]/.test(近窗);
      const 有颜色 = /color\s*:\s*(?!0xffffff\b)/.test(近窗) || 展开令牌;
      const 有外观 = /(\bmap\s*:|vertexColors\s*:\s*true|colorNode\s*=|colorNode\s*:)/.test(远窗);
      if (有颜色 || 有外观 || 有实例色) continue;
      问题.push(`${文件}:${行号(源, 匹配.index)}｜${匹配[1]}`);
    }
  }
  return 问题;
}

function 扫描纯白基础材质(): string[] {
  const 问题: string[] = [];
  for (const 文件 of 文件们) {
    const 源 = readFileSync(join(目录, 文件), 'utf8');
    if (/\.setColorAt\(/.test(源)) continue;
    const 匹配 = 基础构造.exec(源);
    if (!匹配) continue;
    const 选项 = 匹配[1] ?? '';
    const 窗 = 源.slice(匹配.index, 匹配.index + 900);
    const 有外观 = /\bmap\s*:|colorNode\s*=|colorNode\s*:|transparent\s*:\s*true|AdditiveBlending/.test(选项 + 窗);
    const 有道 = /color\s*:\s*(0x(?!ffffff\b)[0-9a-fA-F]{6}|\S+)/.test(选项);
    if (有外观 || 有道) continue;
    问题.push(`${文件}:${行号(源, 匹配.index)}｜MeshBasicNodeMaterial｜${选项.replace(/\s+/g, ' ').trim()}`);
  }
  return 问题;
}

test('画面白模_受光材质不得纯白且无任何外观来源', () => {
  const 问题 = 扫描缺外观受光材质();
  assert.deepEqual(问题, [], `以下受光材质没有颜色/贴图/节点/顶点色/实例色，会渲染成白模：\n${问题.slice(0, 20).join('\n')}`);
});

test('画面白模_基础材质不得纯白不透明且无贴图或节点', () => {
  const 问题 = 扫描纯白基础材质();
  assert.deepEqual(问题, [], `以下基础材质不走光照却为纯白且无贴图/节点：\n${问题.slice(0, 20).join('\n')}`);
});
