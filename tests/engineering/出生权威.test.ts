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
