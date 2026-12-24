import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 世界房间 } from '../../server/world/世界房间.js';
import { 初始玩家存档 } from '../../shared/domain/玩家状态.js';
import { 玩法定义表 } from '../../shared/domain/玩法领域.js';
import { 建全部赛道 } from '../../shared/domain/竞速领域.js';
import { 东西道路X, 东西道路Z } from '../../shared/domain/罪恶都市世界.js';
import { 挑战注册表, 金牌规则表, 结算挑战, 结算金牌, 迁移旧存档 } from '../../shared/domain/挑战领域.js';
import { 解析客户端消息 } from '../../shared/protocol/消息协议.js';
import { 篮筐点位表 } from '../../shared/domain/篮筐点位.js';

const 台球对赌场 = 玩法定义表.台球.场地.find(场地 => 场地.价格 > 0)!;
const 迷你球场 = 玩法定义表.迷你高尔夫.场地[0];
const 传统球场 = 玩法定义表.传统高尔夫.场地[0];
const 环城 = 建全部赛道({ 大道X: 东西道路X, 街道Z: 东西道路Z }).find(赛道 => 赛道.id === '环城')!;

type 房间内部 = {
  车辆: Map<string, { id: string; position: { x: number; y: number; z: number }; heading: number; variant: string }>;
  竞速会话: Map<string, { 局面: Record<string, unknown>; 赛道: typeof 环城 }>;
};

function 新建房间() {
  let 现在 = 2000000;
  const 房间 = new 世界房间('玩法引擎测试房', () => 现在, () => 0.5);
  return {
    房间,
    推进时间(毫秒: number) { 现在 += 毫秒; },
    内部: 房间 as unknown as 房间内部
  };
}

function 就位(房间: 世界房间, id: string, 点: { x: number; z: number }) {
  const 玩家 = 房间.玩家.get(id);
  assert.ok(玩家);
  玩家.position = { x: 点.x, y: 0, z: 点.z };
}

test('台球_对赌开局扣费且快照带十六球与自由球', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', { ...初始玩家存档(), cash: 500 });
  就位(房间, 'p1', 台球对赌场);
  assert.equal(房间.动作('p1', 'play:start', `台球|${台球对赌场.id}`), true);
  assert.equal(玩家.cash, 480);
  const 快照 = 房间.快照('p1').self?.玩法 as Record<string, unknown>;
  assert.equal(快照.类型, '台球');
  assert.equal((快照.球 as unknown[]).length, 16);
  assert.equal(快照.自由球, true);
  assert.equal(快照.对手编号, '电脑');
});

test('台球_开球前未放白球不能击球', () => {
  const { 房间 } = 新建房间();
  房间.加入('p1', '甲', null);
  就位(房间, 'p1', 台球对赌场);
  assert.equal(房间.动作('p1', 'play:start', `台球|${台球对赌场.id}`), true);
  assert.equal(房间.动作('p1', 'play:shot', 0, 0.5), false);
});

test('台球_白球必须放在厨房区', () => {
  const { 房间 } = 新建房间();
  房间.加入('p1', '甲', null);
  就位(房间, 'p1', 台球对赌场);
  assert.equal(房间.动作('p1', 'play:start', `台球|${台球对赌场.id}`), true);
  assert.equal(房间.动作('p1', 'play:place', 0.8, 0), false);
  assert.equal(房间.动作('p1', 'play:place', -0.8, 0), true);
});

test('台球_击球推进序号并广播停球', () => {
  const { 房间 } = 新建房间();
  房间.加入('p1', '甲', null);
  就位(房间, 'p1', 台球对赌场);
  房间.动作('p1', 'play:start', `台球|${台球对赌场.id}`);
  房间.动作('p1', 'play:place', -0.8, 0);
  assert.equal(房间.动作('p1', 'play:shot', 0, 0.7), true);
  const 事件 = 房间.取出事件().filter(条目 => 条目.type === 'play:shot');
  assert.equal(事件.length, 1);
  assert.equal(事件[0]?.payload?.击球序号, 1);
  assert.ok((事件[0]?.payload?.停球 as unknown[]).length > 0);
  const 快照 = 房间.快照('p1').self?.玩法 as Record<string, unknown>;
  assert.equal(快照.击球序号, 1);
});

test('台球_放弃后会话清空且对赌当日中断', () => {
  const { 房间 } = 新建房间();
  房间.加入('p1', '甲', null);
  就位(房间, 'p1', 台球对赌场);
  房间.动作('p1', 'play:start', `台球|${台球对赌场.id}`);
  assert.equal(房间.动作('p1', 'play:abort'), true);
  assert.equal(房间.快照('p1').self?.玩法, null);
  const 事件 = 房间.取出事件().filter(条目 => 条目.type === 'play:aborted');
  assert.equal(事件.length, 1);
});

test('台球_死亡清会话', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  就位(房间, 'p1', 台球对赌场);
  房间.动作('p1', 'play:start', `台球|${台球对赌场.id}`);
  玩家.health = 0;
  玩家.alive = false;
  房间.推进(0.1);
  assert.equal(房间.快照('p1').self?.玩法, null);
});

test('台球_玩法中禁止传送与上车', () => {
  const { 房间 } = 新建房间();
  房间.加入('p1', '甲', null);
  就位(房间, 'p1', 台球对赌场);
  房间.动作('p1', 'play:start', `台球|${台球对赌场.id}`);
  assert.equal(房间.动作('p1', 'world:teleport', 'haibin'), false);
  assert.equal(房间.动作('p1', 'enter', 'car-1'), false);
});

test('台球_玩法中位移被清零', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  就位(房间, 'p1', 台球对赌场);
  房间.动作('p1', 'play:start', `台球|${台球对赌场.id}`);
  assert.equal(房间.提交输入('p1', { sequence: 1, clientTime: 1, moveX: 1, moveY: 0, lookX: 0, lookY: 0, actions: [] }), true);
  assert.equal(玩家.移动速度, 0);
  assert.deepEqual(玩家.移动方向, { x: 0, y: 0, z: 0 });
});

test('高尔夫_迷你开球扣费且快照带十八洞', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', { ...初始玩家存档(), cash: 500 });
  就位(房间, 'p1', 迷你球场);
  assert.equal(房间.动作('p1', 'play:start', `迷你高尔夫|${迷你球场.id}`), true);
  assert.equal(玩家.cash, 485);
  const 快照 = 房间.快照('p1').self?.玩法 as Record<string, unknown>;
  assert.equal(快照.类型, '高尔夫');
  assert.equal(快照.洞数, 18);
  assert.equal(快照.球场id, '国王鳄');
});

test('高尔夫_传统球场免费', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', { ...初始玩家存档(), cash: 500 });
  就位(房间, 'p1', 传统球场);
  assert.equal(房间.动作('p1', 'play:start', `传统高尔夫|${传统球场.id}`), true);
  assert.equal(玩家.cash, 500);
});

test('高尔夫_第二人八米内加入同一局面', () => {
  const { 房间 } = 新建房间();
  房间.加入('p1', '甲', null);
  房间.加入('p2', '乙', null);
  就位(房间, 'p1', 迷你球场);
  就位(房间, 'p2', { x: 迷你球场.x + 3, z: 迷你球场.z + 2 });
  assert.equal(房间.动作('p1', 'play:start', `迷你高尔夫|${迷你球场.id}`), true);
  assert.equal(房间.动作('p2', 'play:start', `迷你高尔夫|${迷你球场.id}`), true);
  const 甲快照 = 房间.快照('p1').self?.玩法 as Record<string, unknown>;
  const 乙快照 = 房间.快照('p2').self?.玩法 as Record<string, unknown>;
  assert.equal((甲快照.对手 as unknown[]).length, 1);
  assert.equal((乙快照.对手 as unknown[]).length, 1);
  assert.equal(乙快照.轮到, false);
});

test('高尔夫_非当前手击球被拒', () => {
  const { 房间 } = 新建房间();
  房间.加入('p1', '甲', null);
  房间.加入('p2', '乙', null);
  就位(房间, 'p1', 迷你球场);
  就位(房间, 'p2', { x: 迷你球场.x + 3, z: 迷你球场.z });
  房间.动作('p1', 'play:start', `迷你高尔夫|${迷你球场.id}`);
  房间.动作('p2', 'play:start', `迷你高尔夫|${迷你球场.id}`);
  assert.equal(房间.动作('p2', 'play:shot', 0, 0.5, '铁杆'), false);
});

test('高尔夫_击球推进杆数与序号', () => {
  const { 房间 } = 新建房间();
  房间.加入('p1', '甲', null);
  就位(房间, 'p1', 迷你球场);
  房间.动作('p1', 'play:start', `迷你高尔夫|${迷你球场.id}`);
  const 前 = 房间.快照('p1').self?.玩法 as Record<string, unknown>;
  const 前杆 = Number(前.总杆数);
  assert.equal(房间.动作('p1', 'play:shot', 0, 0.9, '木杆'), true);
  const 后 = 房间.快照('p1').self?.玩法 as Record<string, unknown>;
  assert.equal(后.击球序号, 1);
  assert.equal(Number(后.总杆数), 前杆 + 1);
  assert.equal(房间.动作('p1', 'play:shot', 0, 0.9, '不存在杆种'), false);
});

test('高尔夫_放弃后退出且会话清空', () => {
  const { 房间 } = 新建房间();
  房间.加入('p1', '甲', null);
  就位(房间, 'p1', 迷你球场);
  房间.动作('p1', 'play:start', `迷你高尔夫|${迷你球场.id}`);
  assert.equal(房间.动作('p1', 'play:abort'), true);
  assert.equal(房间.快照('p1').self?.玩法, null);
});

test('竞速_离起点二十米外不能开始', () => {
  const { 房间 } = 新建房间();
  房间.加入('p1', '甲', null);
  就位(房间, 'p1', { x: 环城.起点.x + 60, z: 环城.起点.z + 60 });
  assert.equal(房间.动作('p1', 'play:start', '竞速|竞速-环城'), false);
});

test('竞速_起点开始后进车并进倒计时', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  就位(房间, 'p1', 环城.起点);
  assert.equal(房间.动作('p1', 'play:start', '竞速|竞速-环城'), true);
  assert.equal(玩家.vehicleId, 'race-1');
  const 快照 = 房间.快照('p1').self?.玩法 as Record<string, unknown>;
  assert.equal(快照.类型, '竞速');
  assert.equal(快照.状态, '倒计时');
  assert.equal(快照.总圈, 3);
  assert.ok(Number(快照.倒计时毫秒) > 0);
});

test('竞速_西岸可从竞速环城场地开赛并传送到起点', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  const 场地 = 玩法定义表.竞速.场地.find(项 => 项.id === '竞速-环城')!;
  就位(房间, 'p1', { x: 场地.x, z: 场地.z });
  assert.equal(房间.动作('p1', 'play:start', '竞速|竞速-环城:西岸'), true);
  const 西岸 = 建全部赛道({ 大道X: 东西道路X, 街道Z: 东西道路Z }).find(项 => 项.id === '西岸')!;
  assert.ok(Math.hypot(玩家.position.x - 西岸.起点.x, 玩家.position.z - 西岸.起点.z) < 1);
});

test('竞速_伪造位置跳变被拒并记事件', () => {
  const { 房间, 内部, 推进时间 } = 新建房间();
  房间.加入('p1', '甲', null);
  就位(房间, 'p1', 环城.起点);
  房间.动作('p1', 'play:start', '竞速|竞速-环城');
  推进时间(3100);
  房间.推进(0.1);
  const 车 = 内部.车辆.get('race-1');
  assert.ok(车);
  车.position = { x: 环城.起点.x + 400, y: 0, z: 环城.起点.z + 400 };
  房间.推进(0.1);
  const 事件 = 房间.取出事件().filter(条目 => 条目.type === 'play:rejected');
  assert.ok(事件.length > 0, '伪造坐标必须被拒');
  assert.ok(['位置跳变', '时钟异常', '超速'].includes(String(事件[0]?.payload?.原因)));
});

test('竞速_超速被拒', () => {
  const { 房间, 内部, 推进时间 } = 新建房间();
  房间.加入('p1', '甲', null);
  就位(房间, 'p1', 环城.起点);
  房间.动作('p1', 'play:start', '竞速|竞速-环城');
  推进时间(3100);
  房间.推进(0.1);
  const 车 = 内部.车辆.get('race-1');
  assert.ok(车);
  车.position = { x: 环城.起点.x + 30, y: 0, z: 环城.起点.z };
  房间.推进(0.05);
  const 事件 = 房间.取出事件().filter(条目 => 条目.type === 'play:rejected' || 条目.type === 'play:violation');
  assert.ok(事件.length > 0, '超速必须被拒或判违规');
  assert.ok(['超速', '位置跳变', '时钟异常'].includes(String(事件[0]?.payload?.原因)));
});

test('竞速_沿折线跑完一圈计圈速与最佳圈', () => {
  const { 房间, 内部, 推进时间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  就位(房间, 'p1', 环城.起点);
  房间.动作('p1', 'play:start', '竞速|竞速-环城');
  推进时间(3100);
  房间.推进(0.05);
  const 车 = 内部.车辆.get('race-1');
  assert.ok(车);
  const 折线 = 环城.折线;
  const 步长 = 20;
  for (let 段 = 0; 段 < 折线.length - 1; 段++) {
    const 甲 = 折线[段];
    const 乙 = 折线[段 + 1];
    const 长 = Math.hypot(乙.x - 甲.x, 乙.z - 甲.z);
    const 步数 = Math.max(1, Math.ceil(长 / 步长));
    for (let 序 = 1; 序 <= 步数; 序++) {
      车.position = { x: 甲.x + ((乙.x - 甲.x) * 序) / 步数, y: 0, z: 甲.z + ((乙.z - 甲.z) * 序) / 步数 };
      推进时间(600);
      房间.推进(0.05);
    }
  }
  const 快照 = 房间.快照('p1').self?.玩法 as Record<string, unknown> | null;
  assert.ok(快照, '跑完一圈后竞速会话仍在（三圈赛）');
  assert.equal(快照.完成圈数, 1);
  assert.ok(Number(快照.上次圈毫秒) > 0);
  assert.ok(Number(快照.最佳圈毫秒) > 0);
  assert.equal(快照.检查点, 1);
  const 事件 = 房间.取出事件().filter(条目 => 条目.type === 'play:progress' && 条目.payload?.类型 === '完成一圈');
  assert.equal(事件.length, 1);
  assert.equal(事件[0]?.payload?.有效, true);
  assert.equal(玩家.玩法场次['竞速'] ?? 0, 0);
});

test('竞速_三圈完赛写成绩档与最佳圈速存档', () => {
  const { 房间, 内部, 推进时间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  就位(房间, 'p1', 环城.起点);
  房间.动作('p1', 'play:start', '竞速|竞速-环城');
  推进时间(3100);
  房间.推进(0.05);
  const 车 = 内部.车辆.get('race-1');
  assert.ok(车);
  for (let 圈 = 0; 圈 < 3; 圈++) {
    for (let 段 = 0; 段 < 环城.折线.length - 1; 段++) {
      const 甲 = 环城.折线[段];
      const 乙 = 环城.折线[段 + 1];
      const 步数 = Math.max(1, Math.ceil(Math.hypot(乙.x - 甲.x, 乙.z - 甲.z) / 20));
      for (let 序 = 1; 序 <= 步数; 序++) {
        车.position = { x: 甲.x + ((乙.x - 甲.x) * 序) / 步数, y: 0, z: 甲.z + ((乙.z - 甲.z) * 序) / 步数 };
        推进时间(600);
        房间.推进(0.05);
      }
    }
  }
  assert.equal(房间.快照('p1').self?.玩法, null);
  assert.equal(玩家.玩法场次['竞速'], 1);
  assert.ok(Number(玩家.竞速最佳圈速['环城']) > 0);
  const 结算 = 房间.取出事件().filter(条目 => 条目.type === 'play:finished' && 条目.payload?.玩法id === '竞速');
  assert.equal(结算.length, 1);
  assert.equal(结算[0]?.payload?.完赛, true);
  assert.ok(['金牌', '银牌', '铜牌', '完赛'].includes(String(结算[0]?.payload?.成绩档)));
  assert.ok(玩家.专注值 > 0);
});

test('竞速_倒序过检查点不推进', () => {
  const { 房间, 内部, 推进时间 } = 新建房间();
  房间.加入('p1', '甲', null);
  就位(房间, 'p1', 环城.起点);
  房间.动作('p1', 'play:start', '竞速|竞速-环城');
  推进时间(3100);
  房间.推进(0.05);
  const 车 = 内部.车辆.get('race-1');
  assert.ok(车);
  const 倒数第二个 = 环城.检查点[环城.检查点.length - 2];
  车.position = { x: 倒数第二个.x, y: 0, z: 倒数第二个.z };
  推进时间(2000);
  房间.推进(0.05);
  const 快照 = 房间.快照('p1').self?.玩法 as Record<string, unknown>;
  assert.equal(快照.检查点, 1, '只认下一个序号的检查点，倒序到达不推进');
  assert.equal(快照.完成圈数, 0);
});

test('竞速_下车中止后会话清空且无成绩', () => {
  const { 房间 } = 新建房间();
  房间.加入('p1', '甲', null);
  就位(房间, 'p1', 环城.起点);
  房间.动作('p1', 'play:start', '竞速|竞速-环城');
  assert.equal(房间.动作('p1', 'exit'), true);
  assert.equal(房间.快照('p1').self?.玩法, null);
});

test('竞速_传送在比赛中被拒', () => {
  const { 房间 } = 新建房间();
  房间.加入('p1', '甲', null);
  就位(房间, 'p1', 环城.起点);
  房间.动作('p1', 'play:start', '竞速|竞速-环城');
  assert.equal(房间.动作('p1', 'world:teleport', 'haibin'), false);
});

test('竞速_放弃不写最佳圈速', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  就位(房间, 'p1', 环城.起点);
  房间.动作('p1', 'play:start', '竞速|竞速-环城');
  assert.equal(房间.动作('p1', 'play:abort'), true);
  assert.deepEqual(玩家.竞速最佳圈速, {});
});

test('挑战_完成度分母来自注册表十四条与八枚金牌', () => {
  const { 房间 } = 新建房间();
  房间.加入('p1', '甲', null);
  const 完成度 = 房间.快照('p1').room?.完成度 as Record<string, number>;
  assert.equal(挑战注册表.length, 14);
  assert.equal(金牌规则表.length, 8);
  assert.equal(完成度.挑战, 0);
  assert.equal(完成度.金牌, 0);
  const 快照 = 房间.快照('p1').self as Record<string, unknown>;
  assert.deepEqual(快照.挑战完成, []);
  assert.deepEqual(快照.金牌, []);
});

test('挑战_同一玩法两次金牌仍只算一枚', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  const 状态 = 玩家.挑战状态;
  const 结算 = (数值: number) => 结算挑战({ 玩法id: '射击靶', 场地id: '射击靶-码头靶场', 胜利: true, 得分: 数值, 杆数: 0, 杆差: null, 用时毫秒: 0, 每洞杆数: [], 最佳圈毫秒: null, 圈数: 0, 白球碰库次数: 0, 本杆落袋数: 0, 开球: false, 八号落袋: false, 台球当日场地: [], 台球当日中断: false, 高尔夫当日球场: [], 钓鱼图鉴: [] }, 状态);
  结算(120);
  结算(120);
  assert.deepEqual([...状态.挑战完成], ['靶场-全中']);
  assert.equal(结算金牌(状态, '射击靶', 120).新金牌, true);
  assert.equal(结算金牌(状态, '射击靶', 150).新金牌, false);
  assert.deepEqual([...状态.金牌], ['射击靶']);
});

test('挑战_旧存档迁移保留旧金牌并给提示', () => {
  const 旧 = 迁移旧存档({ 玩法场次: { 台球: 3, 竞速: 1 }, 玩法金牌: { 射击靶: 2 } });
  assert.deepEqual(旧.金牌, ['射击靶']);
  assert.equal(旧.提示.文案key, '挑战.迁移提示');
  assert.equal(旧.提示.旧金牌完成数, 1);
  const 存档 = { ...初始玩家存档(), 玩法场次: { 台球: 3 }, 玩法金牌: { 射击靶: 2 } } as Record<string, unknown>;
  const 房间 = new 世界房间();
  房间.加入('p1', '甲', 存档);
  const 快照 = 房间.快照('p1').self as Record<string, unknown>;
  assert.deepEqual(快照.金牌, ['射击靶']);
  assert.equal((快照.挑战完成 as string[]).length, 0);
});

test('挑战_钓鱼图鉴不再误触发竞速与靶场挑战', () => {
  const { 房间 } = 新建房间();
  const 玩家 = 房间.加入('p1', '甲', null);
  玩家.钓鱼图鉴.push('Stoplight Parrotfish');
  const 事件 = 房间.取出事件();
  assert.equal(事件.filter(条目 => 条目.type === 'challenge:completed').length, 0);
});

test('篮筐_快照带百分制进度与九十分达标线', () => {
  const { 房间 } = 新建房间();
  房间.加入('p1', '甲', null);
  const 进度 = 房间.快照('p1').self?.篮筐进度 as Record<string, unknown>;
  assert.equal(进度.总数, 100);
  assert.equal(进度.已进数, 0);
  assert.equal(进度.达标数, 90);
  assert.equal(进度.是否达标, false);
  assert.equal(篮筐点位表.length, 100);
});

test('篮筐_命中一个篮筐进度加一并保留真实锚点编号', () => {
  const { 房间 } = 新建房间();
  房间.加入('p1', '甲', null);
  const 点 = 篮筐点位表[0];
  就位(房间, 'p1', 点);
  assert.equal(房间.动作('p1', 'basketball:start'), true);
  const 目标 = 房间.快照('p1').self?.篮球目标 as number;
  assert.equal(房间.动作('p1', 'basketball:shoot', 目标), true);
  const 进度 = 房间.快照('p1').self?.篮筐进度 as Record<string, unknown>;
  assert.equal(进度.已进数, 1);
  assert.deepEqual(房间.存档('p1')?.篮筐完成表, [点.id]);
});

test('协议_玩法击球与放球消息校验', () => {
  assert.deepEqual(解析客户端消息(JSON.stringify({ type: 'play:shot', angle: 0.5, power: 0.6, club: '铁杆' })), { type: 'play:shot', angle: 0.5, power: 0.6, club: '铁杆' });
  assert.deepEqual(解析客户端消息(JSON.stringify({ type: 'play:place', x: -0.8, z: 0 })), { type: 'play:place', x: -0.8, z: 0 });
  assert.equal(解析客户端消息(JSON.stringify({ type: 'play:shot', angle: 0.5, power: 1.5 })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'play:shot', angle: 'x', power: 0.5 })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'play:shot', angle: 0.5, power: 0.5, club: '锄头' })), null);
  assert.equal(解析客户端消息(JSON.stringify({ type: 'play:place', x: 99, z: 0 })), null);
});
