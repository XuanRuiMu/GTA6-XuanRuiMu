import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const 根 = fileURLToPath(new URL('../../', import.meta.url));

function 收集(目录: string, 出: string[] = []): string[] {
  for (const 名称 of readdirSync(join(根, 目录))) {
    const 相对 = `${目录}/${名称}`;
    if (相对.includes('node_modules')) continue;
    const 统计 = statSync(join(根, 相对));
    if (统计.isDirectory()) {
      收集(相对, 出);
      continue;
    }
    if (/\.(ts|js)$/.test(名称) && !相对.startsWith('client/locales/')) 出.push(相对);
  }
  return 出;
}

const 源文件 = [...收集('shared'), ...收集('client'), ...收集('server')];
const 配置路径 = 'shared/domain/随机事件参数.ts';
const 读 = (相对: string) => readFileSync(join(根, 相对), 'utf8').replace(/\r\n/g, '\n');

test('随机事件半径_全仓只有一个定义', () => {
  const 定义者 = 源文件.filter(路径 => /(?:const|let|var)\s+事件可见半径米\s*=/.test(读(路径)));
  assert.deepEqual(定义者, [配置路径], `可见半径常量必须在 ${配置路径} 唯一定义，实测 ${定义者.join(', ')}`);
});

test('随机事件半径_旧的两套半径名字已删除', () => {
  for (const 路径 of 源文件) {
    const 源 = 读(路径);
    assert.ok(!源.includes('快照可见半径米'), `${路径} 还残留 快照可见半径米`);
    assert.ok(!源.includes('场景可见半径米'), `${路径} 还残留 场景可见半径米`);
  }
});

test('随机事件半径_客户端从共享配置读取', () => {
  const 源 = 读('client/world/js/随机事件呈现.js');
  assert.ok(源.includes("from '../../../shared/domain/随机事件参数.js'"));
  assert.ok(源.includes('事件可见半径米'));
  assert.ok(!/const\s+[A-Za-z_$\u4e00-\u9fff]*半径米\s*=\s*\d+/.test(源), '客户端不得再定义事件半径常量');
});

test('随机事件半径_参数文件是唯一的可调入口', () => {
  const 源 = 读(配置路径);
  for (const 键 of ['生成间隔毫秒', '保底间隔毫秒', '生成概率', '事件上限', '事件间距米', '事件可见半径米', '事件通报半径米']) {
    assert.ok(new RegExp(`export const ${键} = `).test(源), `${键} 必须在配置里显式导出`);
  }
  assert.ok(!readFileSync(join(根, 'shared/domain/随机事件.ts'), 'utf8').includes('= 35_000'));
});
