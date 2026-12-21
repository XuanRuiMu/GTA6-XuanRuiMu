import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('本地世界_不读取或写入纽约旧坐标存档', async () => {
  const 源码 = await readFile(new URL('../../client/world/js/主入口.js', import.meta.url), 'utf8');
  assert.equal(源码.includes('nyc-player-state'), false);
  assert.equal(源码.includes('savePlayerState'), false);
});

test('出生同步_只使用服务端快照且按快照恢复模式与朝向', async () => {
  const 源码 = await readFile(new URL('../../client/gameplay/世界客户端.ts', import.meta.url), 'utf8');
  assert.match(源码, /const 自己 = this\.快照\?\.self/);
  assert.match(源码, /manager\.setMode\('person'\)/);
  assert.match(源码, /设置服务器载具\?\./);
  assert.match(源码, /manager\.teleportActiveTo\(Number\(position\.x\), Number\(position\.z\), 朝向/);
  assert.equal(源码.includes('teleportActiveTo(Number(position.x), Number(position.z), 0)'), false, '出生同步不能把朝向固定成 0');
});

test('本地人物_使用共享动作映射且每帧更新动画', async () => {
  const 源码 = await readFile(new URL('../../client/world/js/控制器.js', import.meta.url), 'utf8');
  assert.match(源码, /当前动作播放\(清洗动作\(名称\)\)/);
  assert.match(源码, /__leonidaLatestPlayers/);
  const 世界 = await readFile(new URL('../../client/world/js/主入口.js', import.meta.url), 'utf8');
  assert.match(世界, /controllerManager\.poseCharacters\(dt/);
});

test('出生与进门_都不靠客户端传送，进门走物理步入', async () => {
  const 入口 = await readFile(new URL('../../client/world/js/室内入口.js', import.meta.url), 'utf8');
  assert.equal(入口.includes('创建室内(this.场景, 规格, { 一体'), false, '室内只有一种创建方式');
  assert.equal(入口.includes('teleportActiveTo(室内.出生'), false, '进门不许瞬移到出生点');
  assert.equal(入口.includes('室外离开位置'), false, '出门不许回写到室外离开点');
  const 调用 = 入口.match(/teleportActiveTo\([^)]*/g) ?? [];
  assert.equal(调用.length, 2, `室内入口只允许「坐下」与「跟上服务端权威位置」两处位移，实测 ${调用.length} 处`);
  for (const 句 of 调用) {
    assert.ok(/teleportActiveTo\((世界|服务端)\.x/.test(句), `室内入口出现既不对座位也不对服务端权威位置的位移：${句}`);
  }
  const 客户端 = await readFile(new URL('../../client/gameplay/世界客户端.ts', import.meta.url), 'utf8');
  assert.equal(客户端.includes('室内输入载荷'), false, '客户端不许上报室内位置');
});
