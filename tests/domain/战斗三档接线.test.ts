import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 武器领域, 武器射击施加, 武器散布方向, 武器射击档位 } from '../../shared/domain/武器领域.js';
import { 武器表, 射击间隔 } from '../../shared/domain/武器定义.js';
import { 从存档创建玩家 } from '../../shared/domain/玩家状态.js';
import { 射线命中行人, 街面命中参数 } from '../../shared/domain/街面命中领域.js';
import { 命中标记样式 } from '../../shared/domain/枪战模型.js';
import { 连发记录空, 推进连发记录, 后坐冲量 } from '../../shared/domain/战斗领域.js';
import { 施加损伤, 空车况 } from '../../client/world/js/车辆损伤.js';

const 档位们 = ['点射', '连发', '精准'] as const;
const 武器 = 武器表.smg;
const 伪随机 = (序: number): number => {
  const 值 = Math.sin(序 * 12.9898) * 43758.5453;
  return 值 - Math.floor(值);
};

function 发每秒(档位: (typeof 档位们)[number]): number {
  const 施加 = 武器射击施加(武器, { 正在按住: 档位 === '连发', 正在瞄准: 档位 === '精准' });
  assert.ok(施加, `${档位} 必须解出射速`);
  assert.equal(施加!.档位, 档位);
  return 施加!.每秒发数;
}

test('射速_同一把枪三档每秒发数依次不同且等于档位解算', () => {
  const [点射, 连发, 精准] = 档位们.map(发每秒);
  assert.ok(连发 > 点射 && 点射 > 精准, `射速次序错：${JSON.stringify({ 点射, 连发, 精准 })}`);
  for (const 档位 of 档位们) {
    const 施加 = 武器射击施加(武器, { 正在按住: 档位 === '连发', 正在瞄准: 档位 === '精准' })!;
    assert.ok(Math.abs(施加.每秒发数 * 施加.射击间隔秒 - 1) < 1e-9, `${档位} 每秒发数与间隔不互逆`);
  }
});

test('射速_开火闸门按档位间隔放行_实测每秒发数三档不同', () => {
  const 领域 = new 武器领域();
  const 玩家 = 从存档创建玩家('p1', '甲', null);
  领域.给予(玩家, 'smg', 4000);
  玩家.weapon = 'smg';
  玩家.切换完毕At = 0;
  const 量射速 = (档位: (typeof 档位们)[number]): number => {
    玩家.weapons.smg = { magazine: 4000, reserve: 0 };
    玩家.lastFireAt = 0;
    let 接受 = 0;
    for (let 毫秒 = 1; 毫秒 <= 3000; 毫秒++) {
      if (领域.开火(玩家, 毫秒, 档位 === '连发', [], 档位)) 接受 += 1;
    }
    return 接受 / 3;
  };
  const 点射 = 量射速('点射');
  const 连发 = 量射速('连发');
  const 精准 = 量射速('精准');
  assert.ok(连发 > 点射 && 点射 > 精准, `闸门实测射速次序错：${JSON.stringify({ 点射, 连发, 精准 })}`);
  for (const [档位, 实测] of [['点射', 点射], ['连发', 连发], ['精准', 精准]] as const) {
    const 期望 = 武器射击施加(武器, { 正在按住: 档位 === '连发', 正在瞄准: 档位 === '精准' })!.每秒发数;
    assert.ok(Math.abs(实测 - 期望) < 0.6, `${档位} 实测 ${实测} 应贴近档位 ${期望}`);
  }
  assert.ok(Math.abs(连发 - 1 / 射击间隔(武器)) < 0.6, '连发档位应等于表定射速');
});

test('射速_房间开火不传档位时保持表定射速_射击靶与旧调用不受影响', () => {
  let 现在 = 1_700_000_000_000;
  const 房间 = new 世界房间('三档射速房', () => 现在);
  const 甲 = 房间.加入('a', '甲', null);
  甲.weapons.smg = { magazine: 400, reserve: 400 };
  甲.weapon = 'smg';
  甲.切换完毕At = 0;
  let 接受 = 0;
  for (let 步 = 0; 步 < 100; 步++) {
    现在 += 16;
    const 前 = 甲.lastFireAt;
    房间.动作('a', 'combat:shoot', true);
    if (甲.lastFireAt !== 前) 接受 += 1;
  }
  const 实测 = 接受 / 1.6;
  const 表定 = 1 / 射击间隔(武器);
  assert.ok(Math.abs(实测 - 表定) < 1.2, `未传档位必须保持表定射速：实测 ${实测} 表定 ${表定}`);
});

test('射速_闸门对边界毫秒精确放行且不误杀恰好到点的请求', () => {
  const 领域 = new 武器领域();
  const 玩家 = 从存档创建玩家('p1', '甲', null);
  领域.给予(玩家, 'smg', 400);
  玩家.weapon = 'smg';
  玩家.切换完毕At = 0;
  const 间隔 = 武器射击施加(武器, { 正在瞄准: true })!.射击间隔秒 * 1000;
  assert.equal(领域.开火原因(玩家, 1000, false, '精准'), null);
  玩家.lastFireAt = 1000;
  assert.equal(领域.开火原因(玩家, 1000 + 间隔 - 1, false, '精准'), '超出射速');
  assert.equal(领域.开火原因(玩家, 1000 + 间隔, false, '精准'), null);
  assert.equal(领域.开火原因(玩家, 1000 + 间隔, false, '连发'), null, '连发档位允许更快');
});

test('扩散_同一距离同一目标三档命中率依次不同', () => {
  const 目标 = { x: 0, z: 30 };
  const 起点 = { x: 0, y: 1.6, z: 0 };
  const 命中率 = (档位: (typeof 档位们)[number]): number => {
    const 施加 = 武器射击施加(武器, { 正在按住: 档位 === '连发', 正在瞄准: 档位 === '精准', 连发序号: 档位 === '连发' ? 5 : 0 })!;
    let 命中 = 0;
    for (let 序 = 0; 序 < 400; 序++) {
      const 方向 = 武器散布方向(武器, { x: 0, y: 0, z: 1 }, { 档位: 施加.档位, 瞄准: 档位 === '精准' ? '瞄准' : '腰射', 连发序号: 档位 === '连发' ? 5 : 0 }, 伪随机(序));
      if (射线命中行人(起点, 方向, 目标, 街面命中参数.射程)) 命中 += 1;
    }
    return 命中 / 400;
  };
  const 点射 = 命中率('点射');
  const 连发 = 命中率('连发');
  const 精准 = 命中率('精准');
  assert.ok(精准 > 点射 && 点射 > 连发, `命中率次序错：${JSON.stringify({ 点射, 连发, 精准 })}`);
  const 扩散 = 档位们.map(档位 => 武器射击施加(武器, { 正在按住: 档位 === '连发', 正在瞄准: 档位 === '精准' })!.扩散度);
  assert.ok(扩散[1] > 扩散[0] && 扩散[0] > 扩散[2], `扩散次序错：${JSON.stringify(扩散)}`);
});

test('伤害_同一目标三档每发扣血与命中标记不同', () => {
  const 每发 = (档位: (typeof 档位们)[number]): { 单发: number; 冲击: number; 扣血: number } => {
    const 施加 = 武器射击施加(武器, { 正在按住: 档位 === '连发', 正在瞄准: 档位 === '精准' })!;
    assert.equal(施加.档位, 档位);
    const 前 = 施加损伤(空车况, '前', 施加.街面冲击).前;
    return { 单发: 施加.单发伤害, 冲击: 施加.街面冲击, 扣血: 前 };
  };
  const 点射 = 每发('点射');
  const 连发 = 每发('连发');
  const 精准 = 每发('精准');
  assert.ok(精准.单发 > 点射.单发 && 点射.单发 > 连发.单发, `单发伤害次序错：${JSON.stringify({ 点射, 连发, 精准 })}`);
  assert.ok(精准.扣血 > 点射.扣血 && 点射.扣血 > 连发.扣血, `每发扣血次序错：${JSON.stringify({ 点射, 连发, 精准 })}`);
  const 标记 = 档位们.map(档位 => 命中标记样式(每发(档位).单发, '躯干').缩放);
  assert.equal(new Set(标记).size, 3, `命中标记缩放三档必须互异：${JSON.stringify(标记)}`);
});

test('档位推断_瞄准优先_连发只对自动武器生效', () => {
  assert.equal(武器射击档位(武器, { 正在瞄准: true, 正在按住: true }), '精准');
  assert.equal(武器射击档位(武器, { 正在按住: true }), '连发');
  assert.equal(武器射击档位(武器, {}), '点射');
  assert.equal(武器射击档位(武器表.pistol, { 正在按住: true }), '点射', '半自动按住不走连发');
  assert.equal(武器射击档位(武器表.fists, { 正在按住: true }), null);
});

test('连发记录_换枪与停火与切档都重置序号', () => {
  let 记录 = 推进连发记录(连发记录空, { 武器: 'smg', 现在毫秒: 1000, 间隔毫秒: 75, 计入: true }).记录;
  for (const 毫秒 of [1080, 1160, 1240, 1320]) 记录 = 推进连发记录(记录, { 武器: 'smg', 现在毫秒: 毫秒, 间隔毫秒: 75, 计入: true }).记录;
  const 连击 = 推进连发记录(记录, { 武器: 'smg', 现在毫秒: 1400, 间隔毫秒: 75, 计入: true });
  assert.ok(连击.序号 >= 4, `同一把枪连击必须累积：${连击.序号}`);
  const 换枪 = 推进连发记录(记录, { 武器: 'sniper', 现在毫秒: 1400, 间隔毫秒: 1500, 计入: true });
  assert.equal(换枪.重置, true, '换枪必须重置连发记录');
  assert.equal(换枪.序号, 0);
  assert.equal(换枪.记录.武器, 'sniper');
  const 停火 = 推进连发记录(记录, { 武器: 'smg', 现在毫秒: 9000, 间隔毫秒: 75, 计入: true });
  assert.equal(停火.重置, true, '停火超时必须重置');
  assert.equal(停火.序号, 0);
  const 切档 = 推进连发记录(记录, { 武器: 'smg', 现在毫秒: 1400, 间隔毫秒: 214, 计入: false });
  assert.equal(切档.序号, 0, '非连发档必须重置');
  const 换枪后坐 = 武器射击施加(武器表.sniper, { 档位: '连发', 连发序号: 换枪.序号 })!.后坐峰值;
  assert.equal(换枪后坐, 后坐冲量('sniper', '连发', 0).峰值, '换枪首发不得继承上一把枪的爬升');
  assert.ok(换枪后坐 < 后坐冲量('sniper', '连发', 连击.序号).峰值, '继承爬升会明显更高');
});

test('接线_主入口普通枪战消费三档且不再只在射击靶生效', () => {
  const 源码 = readFileSync(new URL('../../client/world/js/主入口.js', import.meta.url), 'utf8');
  assert.ok(源码.includes('武器射击施加(武器,'), '主入口必须按档位解算开火');
  assert.ok(源码.includes('推进连发记录(街道连发'), '连发序号必须走领域单一真源');
  assert.ok(!源码.includes('街道连发序号 = 施加.档位'), '不得保留本地连发序号自增');
  assert.ok(源码.includes('武器散布方向(武器,'), '街面射线必须吃档位扩散');
  assert.ok(源码.includes('施加.街面冲击'), '街面命中必须吃档位伤害');
  assert.ok(源码.includes('射击反馈系统.命中模型(施加.单发伤害'), '命中反馈必须吃档位伤害');
  assert.ok(源码.includes('射击反馈系统.开火(实体, 施加)'), '后坐必须由真实档位驱动');
  assert.ok(!源码.includes('在射击靶玩法'), '开火表现不得只在射击靶玩法');
  assert.ok(!源码.includes('推断射击档位'), '主入口不得二次推断档位');
});
