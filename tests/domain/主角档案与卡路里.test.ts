import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  从存档创建玩家, 导出玩家存档, 初始玩家存档, 空犯罪档案,
  切换主角, 主角页快照, 体型档位, 体型标题键, 卡路里参数, 体力上限
} from '../../shared/domain/玩家状态.js';

test('体型_卡路里按档位映射且非法值落回匀称', () => {
  assert.equal(体型档位(1500), '偏瘦');
  assert.equal(体型档位(1999), '偏瘦');
  assert.equal(体型档位(2000), '匀称');
  assert.equal(体型档位(2899), '匀称');
  assert.equal(体型档位(2900), '偏胖');
  assert.equal(体型档位(卡路里参数.上限), '偏胖');
  assert.equal(体型档位(Number.NaN), '匀称');
  assert.equal(体型档位(undefined), '匀称');
  assert.equal(体型标题键('匀称'), '暂停.体型.匀称');
  assert.equal(体型标题键('未知'), '');
});

test('主角_切换后各自保留犯罪统计与卡路里体力', () => {
  const 玩家 = 从存档创建玩家('u1', '甲', 初始玩家存档());
  assert.equal(玩家.character, 'lucia');
  玩家.crimeRecord.kill_ped = 3;
  玩家.卡路里 = 1800;
  玩家.体力 = 42;
  assert.equal(切换主角(玩家, 'jason'), true);
  assert.equal(玩家.character, 'jason');
  assert.equal(玩家.crimeRecord.kill_ped, 0);
  assert.equal(玩家.卡路里, 卡路里参数.初始);
  assert.equal(玩家.体力, 体力上限);
  玩家.crimeRecord.rob_store = 1;
  玩家.卡路里 = 3200;
  assert.equal(切换主角(玩家, 'lucia'), true);
  assert.equal(玩家.crimeRecord.kill_ped, 3);
  assert.equal(玩家.crimeRecord.rob_store, 0);
  assert.equal(玩家.卡路里, 1800);
  assert.equal(玩家.体力, 42);
  assert.equal(切换主角(玩家, 'lucia'), false);

  const 页 = 主角页快照(玩家);
  assert.equal(页.当前, 'lucia');
  assert.equal(页.档案.lucia.犯罪统计.kill_ped, 3);
  assert.equal(页.档案.lucia.卡路里, 1800);
  assert.equal(页.档案.lucia.体力, 42);
  assert.equal(页.档案.lucia.体型, '偏瘦');
  assert.equal(页.档案.jason.犯罪统计.rob_store, 1);
  assert.equal(页.档案.jason.卡路里, 3200);
  assert.equal(页.档案.jason.体型, '偏胖');
});

test('存档_主角档案往返保留两位主角的数据', () => {
  const 玩家 = 从存档创建玩家('u2', '乙', { ...初始玩家存档(), cash: 900 });
  玩家.crimeRecord.kill_cop = 2;
  玩家.卡路里 = 2600;
  玩家.体力 = 75;
  切换主角(玩家, 'jason');
  玩家.crimeRecord.explosion = 1;
  玩家.卡路里 = 3300;
  const 存档 = 导出玩家存档(玩家);
  assert.equal(存档.卡路里, 3300);
  const 再 = 从存档创建玩家('u2', '乙', 存档);
  assert.equal(再.character, 'jason');
  assert.equal(再.crimeRecord.explosion, 1);
  assert.equal(再.卡路里, 3300);
  const 页 = 主角页快照(再);
  assert.equal(页.档案.lucia.犯罪统计.kill_cop, 2);
  assert.equal(页.档案.lucia.卡路里, 2600);
  assert.equal(页.档案.lucia.体力, 75);
  assert.equal(页.档案.jason.犯罪统计.explosion, 1);
});

test('存档_旧档只有单份犯罪记录时落回当前主角', () => {
  const 旧档 = { ...初始玩家存档(), character: 'jason', crimeRecord: { ...空犯罪档案(), carjack: 4 } };
  const 玩家 = 从存档创建玩家('u3', '丙', 旧档);
  assert.equal(玩家.character, 'jason');
  assert.equal(玩家.crimeRecord.carjack, 4);
  const 页 = 主角页快照(玩家);
  assert.equal(页.档案.lucia.犯罪统计.carjack, 0);
  assert.equal(页.档案.jason.犯罪统计.carjack, 4);
  assert.equal(页.档案.jason.体力, 体力上限);
});

test('主角_非法存档字段被夹回合法范围', () => {
  const 玩家 = 从存档创建玩家('u4', '丁', {
    ...初始玩家存档(),
    卡路里: 999999,
    主角档案: { lucia: { 卡路里: -5, 体力: 999, 犯罪统计: { kill_ped: -2, explosion: 1.5, bad_key: 4 } }, jason: '坏值' }
  });
  const 页 = 主角页快照(玩家);
  assert.equal(页.档案.lucia.卡路里, 卡路里参数.下限);
  assert.equal(页.档案.lucia.体力, 体力上限);
  assert.equal(页.档案.lucia.犯罪统计.kill_ped, 0);
  assert.equal(页.档案.lucia.犯罪统计.explosion, 0);
  assert.equal(页.档案.jason.卡路里, 卡路里参数.初始);
});
