import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  彩蛋台账表,
  彩蛋落点表,
  彩蛋全表,
  取彩蛋台账,
  取彩蛋落点,
  变电站台,
  变电站数,
  变电站最小间距米,
  变电站字母分组,
  拼码短语,
  拼码字母,
  拼码初始,
  拨闸,
  已拼文字,
  是夜间,
  传送门就绪,
  夜间开始分钟,
  夜间结束分钟,
  求解抛掷,
  命中车辆,
  推进鸟巢,
  推进撬门,
  门开度,
  撬门时长秒,
  蛋命中半径米,
  推进龟群,
  龟群显示,
  龟群慢速阈值,
  龟群冷却秒,
  龟群围观半径米,
  键盘输入,
  保险箱码,
  保险箱码位数,
  浓雾密度,
  浓雾目标密度,
  浓雾爬升秒,
  议价,
  亚瑟帽要价,
  推进狗船,
  狗船出现离岸米,
  狗船等待超时秒,
  狗船航程秒,
  狗船停靠距离米,
  离岸距离,
  狗船起点,
  空进度,
  记完成,
  完成数
} from '../../shared/domain/彩蛋领域.js';
import { 是可行走陆地, 是水域坐标, 水面高度 } from '../../shared/domain/罪恶都市世界.js';
import { 归一游戏分钟 } from '../../shared/domain/世界时钟.js';

test('彩蛋台账_七项且每项都有台账条目与来源', () => {
  assert.equal(彩蛋台账表.length, 7);
  assert.equal(彩蛋全表.length, 7);
  assert.equal(new Set(彩蛋台账表.map((项) => 项.编号)).size, 7);
  for (const 项 of 彩蛋台账表) {
    assert.equal(项.台账条目.length >= 1, true, `${项.编号} 缺台账条目`);
    assert.equal(项.来源.length >= 1, true, `${项.编号} 缺来源`);
    for (const 来源 of 项.来源) {
      assert.equal(/《.+》/.test(来源), true, `${项.编号} 的来源没有带书名号：《${来源}》`);
      assert.equal(/\[S\d+\]/.test(来源), true, `${项.编号} 的来源没有带 S 编号：${来源}`);
    }
    assert.equal(项.名称键.includes('.'), true, `${项.编号} 的名称键不是 locales 键`);
  }
  assert.equal(取彩蛋台账('字面蛋').台账条目.includes('A-01'), true);
  assert.throws(() => 取彩蛋台账('不存在' as never));
});

test('彩蛋落点_七个且都落在可行走陆地上', () => {
  assert.equal(彩蛋落点表.length, 7);
  for (const 落点 of 彩蛋落点表) {
    assert.equal(Number.isFinite(落点.x) && Number.isFinite(落点.z), true, `${落点.编号} 坐标无效`);
    if (落点.编号 === '摩托艇狗') {
      assert.equal(是水域坐标({ x: 落点.x, y: 水面高度, z: 落点.z }), true, '狗船起点应在水域');
      continue;
    }
    assert.equal(是可行走陆地(落点), true, `${落点.编号} 不在可行走陆地`);
    assert.equal(是水域坐标({ x: 落点.x, y: 水面高度, z: 落点.z }), false, `${落点.编号} 落在水里`);
  }
  assert.equal(取彩蛋落点('HADYOU').锚点.startsWith('haoZhai'), true);
  assert.throws(() => 取彩蛋落点('不存在' as never));
});

test('变电站_十二座且字母拼回原文', () => {
  assert.equal(变电站数, 12);
  assert.equal(变电站台.map((站) => 站.字母).join(''), 拼码字母.join(''));
  assert.equal(变电站台.map((站) => 站.字母).join(''), 'LIFEISPASSINGMEBY');
  assert.equal(变电站字母分组.length, 12);
  assert.equal(拼码短语.replace(/ /g, ''), 拼码字母.join(''));
  assert.equal(变电站台.map((站) => 站.站号).join(','), '1,2,3,4,5,6,7,8,9,10,11,12');
});

test('变电站_两两间距达标且都落在可行走陆地', () => {
  for (const 站 of 变电站台) {
    assert.equal(是可行走陆地(站), true, `${站.站号} 号站不在可行走陆地`);
    assert.equal(站.字母.length >= 1 && 站.字母.length <= 2, true, `${站.站号} 号站字母数异常`);
  }
  for (let 甲 = 0; 甲 < 变电站台.length; 甲++) {
    for (let 乙 = 甲 + 1; 乙 < 变电站台.length; 乙++) {
      const 距离 = Math.hypot(变电站台[甲].x - 变电站台[乙].x, 变电站台[甲].z - 变电站台[乙].z);
      assert.equal(距离 >= 变电站最小间距米, true, `${变电站台[甲].站号}与${变电站台[乙].站号}间距不足：${距离.toFixed(1)}`);
    }
  }
});

test('变电站_按站号顺序拨闸逐字拼出短语', () => {
  let 状态 = 拼码初始;
  for (const 站 of 变电站台) {
    const 结果 = 拨闸(状态, 站.站号);
    assert.equal(结果.接受, true);
    assert.equal(结果.重置, false);
    状态 = 结果.状态;
  }
  assert.equal(状态.完成, true);
  assert.equal(已拼文字(状态.已拨), 'LIFEISPASSINGMEBY');
});

test('变电站_错序拨闸把进度清零', () => {
  const 首 = 拨闸(拼码初始, 1);
  assert.equal(首.状态.已拨.length, 1);
  const 错 = 拨闸(首.状态, 5);
  assert.equal(错.接受, false);
  assert.equal(错.重置, true);
  assert.equal(错.状态.已拨.length, 0);
  assert.equal(错.状态.完成, false);
  assert.equal(错.拼出, '');
});

test('变电站_重复拨同一站与未登记站都不推进', () => {
  const 首 = 拨闸(拼码初始, 1);
  const 重复 = 拨闸(首.状态, 1);
  assert.equal(重复.接受, false);
  assert.equal(重复.重置, false);
  assert.equal(重复.状态.已拨.length, 1);
  const 未登记 = 拨闸(拼码初始, 99);
  assert.equal(未登记.接受, false);
  assert.equal(未登记.状态.已拨.length, 0);
});

test('变电站_完工后不再接受拨闸', () => {
  let 状态 = 拼码初始;
  for (const 站 of 变电站台) 状态 = 拨闸(状态, 站.站号).状态;
  const 再来 = 拨闸(状态, 1);
  assert.equal(再来.接受, false);
  assert.equal(再来.状态.完成, true);
});

test('夜间判定_四个边界', () => {
  assert.equal(是夜间(夜间开始分钟 - 1), false);
  assert.equal(是夜间(夜间开始分钟), true);
  assert.equal(是夜间(夜间结束分钟 - 1), true);
  assert.equal(是夜间(夜间结束分钟), false);
  assert.equal(是夜间(12 * 60), false);
  assert.equal(是夜间(23 * 60 + 59), true);
  assert.equal(是夜间(归一游戏分钟(-60)), true);
});

test('传送门_必须拼齐加夜间加站到反应堆', () => {
  const 反应堆 = 取彩蛋落点('传送门2002');
  let 状态 = 拼码初始;
  assert.equal(传送门就绪(状态, 22 * 60, { x: 反应堆.x, z: 反应堆.z }), false);
  for (const 站 of 变电站台) 状态 = 拨闸(状态, 站.站号).状态;
  assert.equal(传送门就绪(状态, 12 * 60, { x: 反应堆.x, z: 反应堆.z }), false);
  assert.equal(传送门就绪(状态, 22 * 60, { x: 反应堆.x + 200, z: 反应堆.z }), false);
  assert.equal(传送门就绪(状态, 22 * 60, { x: 反应堆.x + 1, z: 反应堆.z }), true);
  assert.equal(传送门就绪(状态, 3 * 60, { x: 反应堆.x, z: 反应堆.z }), true);
});

test('彩蛋投掷_初速越大落点越远而落地时间越长', () => {
  const 底 = { x: 0, y: 6, z: 0, 朝向: 0, 初速: 4, 仰角: 0.1 };
  const 近 = 求解抛掷(底, 0);
  const 远 = 求解抛掷({ ...底, 初速: 9 }, 0);
  assert.equal(Math.abs(近.落点.z) < Math.abs(远.落点.z), true);
  assert.equal(远.落地秒 > 近.落地秒, true);
  assert.equal(远.落点.y, 0);
  assert.equal(近.落点.x, 0);
});

test('彩蛋投掷_落地秒满足自由落体关系', () => {
  const 结果 = 求解抛掷({ x: 10, y: 3, z: -5, 朝向: Math.PI / 2, 初速: 0.0001, 仰角: 0 }, 0);
  const 期望 = Math.sqrt((2 * 3) / 9.8);
  assert.equal(Math.abs(结果.落地秒 - 期望) < 0.05, true, `落地秒 ${结果.落地秒} 与自由落体 ${期望} 不符`);
  assert.equal(Math.abs(结果.落点.x - 10) < 0.05, true);
});

test('彩蛋投掷_仰角决定前后方向', () => {
  const 前 = 求解抛掷({ x: 0, y: 1.2, z: 0, 朝向: 0, 初速: 7, 仰角: 0.3 }, 0);
  assert.equal(前.落点.z > 0, true);
  const 后 = 求解抛掷({ x: 0, y: 1.2, z: 0, 朝向: Math.PI, 初速: 7, 仰角: 0.3 }, 0);
  assert.equal(后.落点.z < 0, true);
});

test('砸车判定_七米内命中且取最近一辆', () => {
  assert.equal(蛋命中半径米, 7);
  const 车们 = [{ x: 30, z: 0 }, { x: 3, z: 0 }, { x: -6.5, z: 0.2 }];
  assert.equal(命中车辆({ x: 0, z: 0 }, 车们), 1);
  assert.equal(命中车辆({ x: -6, z: 0 }, 车们), 2);
  assert.equal(命中车辆({ x: 0, z: 40 }, 车们), -1);
  assert.equal(命中车辆({ x: 0, z: 0 }, [{ x: NaN, z: 0 }]), -1);
  assert.equal(命中车辆({ x: 0, z: 0 }, [{ x: 7, z: 0 }]), 0);
  assert.equal(命中车辆({ x: 0, z: 0 }, [{ x: 7.1, z: 0 }]), -1);
  assert.equal(命中车辆({ x: 0, z: 0 }, [{ x: 6.9, z: 0 }]), 0);
});

test('鸟巢阶段_拾起抛出落地三段且不能跳步', () => {
  let 阶段 = 推进鸟巢('远处', '拾起');
  assert.equal(阶段, '已持蛋');
  阶段 = 推进鸟巢(阶段, '落地');
  assert.equal(阶段, '已持蛋');
  阶段 = 推进鸟巢(阶段, '抛出');
  assert.equal(阶段, '已投出');
  阶段 = 推进鸟巢(阶段, '落地');
  assert.equal(阶段, '已落地');
  assert.equal(推进鸟巢(阶段, '抛出'), '已落地');
  assert.equal(推进鸟巢('已落地', '重置'), '可拾取');
});

test('撬门阶段_零点八秒后开门且开度按秒数插值', () => {
  assert.equal(撬门时长秒, 0.8);
  assert.equal(推进撬门('锁着', 10, false), '锁着');
  assert.equal(推进撬门('锁着', 0, true), '撬开中');
  assert.equal(推进撬门('撬开中', 0.4, false), '撬开中');
  assert.equal(推进撬门('撬开中', 0.8, false), '开着');
  assert.equal(推进撬门('开着', 0, false), '开着');
  assert.equal(门开度('锁着', 5), 0);
  assert.equal(门开度('撬开中', 0.4), 0.5);
  assert.equal(门开度('撬开中', 0.9), 1);
  assert.equal(门开度('开着', 0), 1);
});

test('龟群_只在二十二十点到四点出现', () => {
  assert.equal(龟群显示(21 * 60 + 59), false);
  assert.equal(龟群显示(22 * 60), true);
  assert.equal(龟群显示(3 * 60 + 59), true);
  assert.equal(龟群显示(4 * 60), false);
});

test('龟群_冲刺靠近立即隐匿并进冷却', () => {
  const 结果 = 推进龟群('探头', { 距离: 5, 速度: 龟群慢速阈值 + 0.5, 冷却剩余秒: 0 });
  assert.equal(结果.阶段, '隐匿');
  assert.equal(结果.冷却剩余秒, 龟群冷却秒);
});

test('龟群_慢速靠近围观远离无', () => {
  assert.equal(推进龟群('无', { 距离: 5, 速度: 0.5, 冷却剩余秒: 0 }).阶段, '围观');
  assert.equal(推进龟群('无', { 距离: 9, 速度: 0.5, 冷却剩余秒: 0 }).阶段, '探头');
  assert.equal(推进龟群('围观', { 距离: 9, 速度: 0.5, 冷却剩余秒: 0 }).阶段, '围观');
  assert.equal(推进龟群('围观', { 距离: 40, 速度: 0.5, 冷却剩余秒: 0 }).阶段, '无');
});

test('龟群_离开十二米外冷却归零再回来仍能看见', () => {
  const 远处 = 推进龟群('隐匿', { 距离: 13, 速度: 0.5, 冷却剩余秒: 18 });
  assert.equal(远处.阶段, '无');
  assert.equal(远处.冷却剩余秒, 0);
  const 回来 = 推进龟群(远处.阶段, { 距离: 5, 速度: 0.5, 冷却剩余秒: 远处.冷却剩余秒 });
  assert.equal(回来.阶段, '围观');
  assert.equal(回来.冷却剩余秒, 0);
});

test('龟群_十米内冷却保留', () => {
  const 近 = 推进龟群('隐匿', { 距离: 10, 速度: 0, 冷却剩余秒: 18 });
  assert.equal(近.阶段, '隐匿');
  assert.equal(近.冷却剩余秒, 18);
});

test('龟群_冷却期内任何动作都还是隐匿', () => {
  const 结果 = 推进龟群('隐匿', { 距离: 1, 速度: 0, 冷却剩余秒: 3 });
  assert.equal(结果.阶段, '隐匿');
  assert.equal(结果.冷却剩余秒, 3);
  assert.equal(龟群围观半径米, 6);
});

test('保险箱_输对九五五二一四开锁', () => {
  assert.equal(保险箱码, '955214');
  assert.equal(保险箱码位数, 6);
  let 状态 = { 输入: '', 开锁: false };
  for (const 键 of 保险箱码.slice(0, 保险箱码位数 - 1).split('')) {
    const 结果 = 键盘输入(状态, 键);
    assert.equal(结果.判定, '继续');
    状态 = 结果.状态;
  }
  const 开 = 键盘输入({ 输入: 保险箱码.slice(0, 5), 开锁: false }, '4');
  assert.equal(开.判定, '正确');
  assert.equal(开.状态.开锁, true);
});

test('保险箱_错码清空且不泄露位数', () => {
  const 错 = 键盘输入({ 输入: '95521', 开锁: false }, '3');
  assert.equal(错.判定, '错误');
  assert.equal(错.状态.输入, '');
  assert.equal(错.状态.开锁, false);
  const 已开 = 键盘输入({ 输入: '1', 开锁: true }, '2');
  assert.equal(已开.判定, '已开');
  assert.equal(已开.状态.输入, '1');
});

test('保险箱_退格清除与非数字键', () => {
  assert.equal(键盘输入({ 输入: '955', 开锁: false }, '退格').状态.输入, '95');
  assert.equal(键盘输入({ 输入: '955', 开锁: false }, '清除').状态.输入, '');
  const 字母 = 键盘输入({ 输入: '95', 开锁: false }, 'a');
  assert.equal(字母.判定, '继续');
  assert.equal(字母.状态.输入, '95');
  assert.equal(键盘输入({ 输入: '955214', 开锁: false }, '9').状态.输入.length, 6);
});

test('浓雾_按秒爬升到目标密度且不压低原密度', () => {
  assert.equal(浓雾密度(0.0002, 0), 0.0002);
  assert.equal(浓雾密度(0.0002, 浓雾爬升秒) > 浓雾目标密度 * 0.99, true);
  assert.equal(浓雾密度(0.03, 浓雾爬升秒), 0.03);
  const 中 = 浓雾密度(0.0002, 浓雾爬升秒 / 2);
  assert.equal(中 > 0.0002 && 中 < 浓雾目标密度, true);
});

test('亚瑟帽_三十五美元门槛', () => {
  assert.equal(亚瑟帽要价, 35);
  assert.equal(议价(34.99, false), '不够钱');
  assert.equal(议价(35, false), '可买');
  assert.equal(议价(999, false), '可买');
  assert.equal(议价(0, true), '已买');
  assert.equal(议价(Number.NaN, false), '不够钱');
});

test('狗船_离岸二十五米才出现', () => {
  assert.equal(推进狗船('未出现', { 离岸米: 24, 距玩家米: 60, 等待秒: 0, 航行秒: 0 }, false).阶段, '未出现');
  assert.equal(推进狗船('未出现', { 离岸米: 狗船出现离岸米, 距玩家米: 60, 等待秒: 0, 航行秒: 0 }, false).阶段, '驶来');
});

test('狗船_驶近后等待再上船开航', () => {
  assert.equal(推进狗船('驶来', { 离岸米: 200, 距玩家米: 20, 等待秒: 0, 航行秒: 0 }, false).阶段, '驶来');
  assert.equal(推进狗船('驶来', { 离岸米: 200, 距玩家米: 狗船停靠距离米, 等待秒: 0, 航行秒: 0 }, false).阶段, '等待');
  assert.equal(推进狗船('等待', { 离岸米: 200, 距玩家米: 4, 等待秒: 3, 航行秒: 0 }, true).阶段, '航行');
  assert.equal(推进狗船('航行', { 离岸米: 200, 距玩家米: 4, 等待秒: 0, 航行秒: 狗船航程秒 - 1 }, false).阶段, '航行');
  assert.equal(推进狗船('航行', { 离岸米: 200, 距玩家米: 4, 等待秒: 0, 航行秒: 狗船航程秒 }, false).阶段, '到岛');
  assert.equal(推进狗船('到岛', { 离岸米: 10, 距玩家米: 1, 等待秒: 0, 航行秒: 0 }, false).阶段, '到岛');
  assert.equal(推进狗船('到岛', { 离岸米: 10, 距玩家米: 1, 等待秒: 0, 航行秒: 0 }, true).阶段, '已挖出');
  assert.equal(推进狗船('已挖出', { 离岸米: 0, 距玩家米: 99, 等待秒: 99, 航行秒: 0 }, false).阶段, '已挖出');
});

test('狗船_等待超时后撤回并可再出现', () => {
  assert.equal(狗船等待超时秒, 25);
  const 超时 = 推进狗船('等待', { 离岸米: 200, 距玩家米: 8, 等待秒: 25, 航行秒: 0 }, false);
  assert.equal(超时.阶段, '未出现');
  assert.equal(超时.重置, true);
  const 还在 = 推进狗船('等待', { 离岸米: 200, 距玩家米: 8, 等待秒: 24, 航行秒: 0 }, false);
  assert.equal(还在.阶段, '等待');
  assert.equal(还在.重置, false);
});

test('离岸距离_离岸点大于靠岸点', () => {
  const 岸上 = 离岸距离({ x: 618, z: 1752 });
  assert.equal(岸上 <= 10, true, `别墅街区的离岸距离不应超过 10 m，实际 ${岸上}`);
  const 深水 = 离岸距离(狗船起点);
  assert.equal(深水 >= 20, true, `狗船起点应是水下发现点，实际 ${深水}`);
  assert.equal(是水域坐标({ x: 狗船起点.x, y: 水面高度, z: 狗船起点.z }), true);
});

test('彩蛋进度_记完成幂等且计数正确', () => {
  let 进度 = 空进度();
  assert.equal(完成数(进度), 0);
  for (const 编号 of 彩蛋全表) 进度 = 记完成(进度, 编号);
  assert.equal(完成数(进度), 7);
  assert.equal(记完成(进度, '亚瑟帽'), 进度);
});
