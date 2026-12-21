import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';

type 内部结构 = {
  车辆: Map<string, { position: { x: number; y: number; z: number } }>;
};

function 建房间(名称: string) {
  const 时钟 = { 现在: 1_700_000_000_000 };
  const room = new 世界房间(名称, () => 时钟.现在, () => 0.5);
  const 内部 = room as unknown as 内部结构;
  return { 时钟, room, 内部 };
}

test('街面载具_六百秒反复接管数量有界且快照不膨胀', () => {
  const { room, 内部, 时钟 } = 建房间('街面载具-上限');
  const 甲 = room.加入('a', '甲', null);
  const 基线数量 = 内部.车辆.size;
  甲.position = { x: 0.8, y: 0, z: 0 };
  for (let 序 = 1; 序 <= 194; 序 += 1) {
    时钟.现在 += 3100;
    const z = (序 % 30) * 12 - 180;
    甲.position = { x: 0.8, y: 0, z };
    const 结果 = room.街面接管('a', { x: 0.8, z, heading: 0, 型号: 'sedan', 槽: 序, 拽: false });
    assert.equal(结果.ok, true, `第 ${序} 次接管必须成功`);
  }
  const 统计 = room.街面载具统计();
  assert.ok(统计.数量 <= 统计.上限, `街面车必须封顶，实测 ${统计.数量}/${统计.上限}`);
  assert.ok(内部.车辆.size <= 基线数量 + 统计.上限, `车辆表必须有界，实测 ${内部.车辆.size}`);
  assert.ok(统计.序号 <= 统计.上限 * 2, `街面-N 序号必须复用，实测 ${统计.序号}`);
  const 快照体积 = JSON.stringify(room.快照('a')).length;
  assert.ok(快照体积 < 20_000, `快照体积不得膨胀，实测 ${快照体积} B`);

  room.离开('a');
  时钟.现在 += 600_000;
  room.推进(0.05);
  const 离线统计 = room.街面载具统计();
  assert.ok(离线统计.数量 > 0, '街面车作为世界实体保留，不再按无人时长回收');
  assert.ok(离线统计.数量 <= 离线统计.上限, `离线后街面车仍须封顶，实测 ${离线统计.数量}/${离线统计.上限}`);
  assert.ok(内部.车辆.size <= 基线数量 + 离线统计.上限, `离线后车辆表仍须有界，实测 ${内部.车辆.size}`);
  const 世界快照 = room.世界载具快照();
  assert.ok(Object.keys(世界快照).length > 0, '离线街面车必须进世界快照，供重启还原');
  assert.ok(Object.values(世界快照).every(块 => 块.归属玩家 === null), '街面车归属必须为空');
});

test('街面载具_同一点重复接管复用同一辆而不复制', () => {
  const { room, 内部, 时钟 } = 建房间('街面载具-复用');
  const 甲 = room.加入('a', '甲', null);
  甲.position = { x: 0.8, y: 0, z: 0 };
  const 首次 = room.街面接管('a', { x: 0.8, z: 0, heading: 0, 型号: 'suv', 槽: 1, 拽: false });
  assert.equal(首次.ok, true);
  const 首车 = 'vehicleId' in 首次 ? 首次.vehicleId : '';
  时钟.现在 += 3100;
  const 再次 = room.街面接管('a', { x: 0.8, z: 0, heading: 0, 型号: 'suv', 槽: 2, 拽: false });
  assert.equal(再次.ok, true);
  const 再车 = 'vehicleId' in 再次 ? 再次.vehicleId : '';
  assert.equal(再车, 首车, '同一点重复接管必须复用同一辆车');
  assert.ok(内部.车辆.size <= 9, '不得复制新街车');
});
