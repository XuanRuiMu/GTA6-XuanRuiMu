import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  行人反应表, 行人性格表, 反应事件表, 恐惧事件表, 行人反应参数, 行人反应说明, 让行参数, 让行判定, 行为优先级判定, 是恐惧事件,
  取行人性格, 是行人反应, 是行人性格, 是反应事件,
  反应权重, 反应概率, 选择行人反应, 反应持续秒, 反应延迟秒, 反应冷却秒, 反应名额,
  反应图标, 需要停留, 会逼近, 反应表现, type 行人反应, type 行人性格, type 反应输入
} from '../../shared/domain/行人反应领域.js';

const 基: 反应输入 = {
  性格: '怯懦',
  事件: '枪响',
  距事件米: 8,
  看见: true,
  玩家持枪: false,
  玩家在车: false,
  通缉星: 0,
  有同伴: false,
  受威胁: false,
  冷却中: false
};

function 权重(改: Partial<反应输入> = {}, 性格: 反应输入['性格'] = '怯懦') {
  return 反应权重({ ...基, 性格, ...改 });
}

function 分布(改: Partial<反应输入> = {}, 数 = 4000) {
  const 计: Record<行人反应, number> = { 逃: 0, 反抗: 0, 报警: 0, 拍摄: 0, 围观: 0, 无视: 0 };
  for (let i = 0; i < 数; i += 1) {
    const 抽样 = ((i * 2654435761) % 10007) / 10007;
    const 性格 = 行人性格表[i % 行人性格表.length]!;
    计[选择行人反应({ ...基, ...改, 性格 }, 抽样).反应] += 1;
  }
  return 计;
}

test('行人反应_六类反应与四类性格齐全且有独立表现', () => {
  assert.deepEqual([...行人反应表], ['逃', '反抗', '报警', '拍摄', '围观', '无视']);
  assert.deepEqual([...行人性格表], ['怯懦', '强硬', '好奇', '公民']);
  assert.deepEqual([...反应事件表], ['枪响', '斗殴', '抢劫', '撞人', '报案']);
  for (const 反应 of 行人反应表) {
    assert.ok(行人反应说明[反应].length > 0, `${反应} 缺说明`);
    const 表现 = 反应表现(反应);
    assert.equal(typeof 表现.停留, 'boolean');
    assert.equal(typeof 表现.逼近, 'boolean');
    assert.ok(表现.冷却秒 > 0, `${反应} 缺冷却`);
    assert.ok(表现.名额 > 0, `${反应} 缺名额`);
  }
  assert.equal(反应图标('拍摄'), '相机');
  assert.equal(反应图标('报警'), '电话');
  assert.equal(反应图标('逃'), null);
  assert.equal(需要停留('拍摄'), true);
  assert.equal(需要停留('报警'), true);
  assert.equal(需要停留('围观'), true);
  assert.equal(需要停留('逃'), false);
  assert.equal(会逼近('反抗'), true);
  assert.equal(会逼近('逃'), false);
});

test('行人反应_未目击超半径冷却中一律无视', () => {
  for (const 改 of [{ 看见: false }, { 距事件米: 行人反应参数.反应半径米 + 0.1 }, { 冷却中: true }] as Partial<反应输入>[]) {
    const 权 = 权重(改);
    const 非无视 = 行人反应表.filter(反应 => 反应 !== '无视').reduce((和, 反应) => 和 + 权[反应], 0);
    assert.equal(非无视, 0, `${JSON.stringify(改)} 仍有非无视权重`);
    assert.equal(权.无视, 1);
    assert.equal(选择行人反应({ ...基, ...改 }, 0.99).反应, '无视');
  }
});

test('行人反应_玩家持枪压低反抗并抬高逃跑', () => {
  const 空手 = 权重({});
  const 持枪 = 权重({ 玩家持枪: true });
  assert.ok(持枪.逃 > 空手.逃);
  assert.ok(持枪.反抗 < 空手.反抗);
  assert.ok(持枪.拍摄 < 空手.拍摄);
  assert.ok(持枪.报警 > 空手.报警);
  const 在车 = 权重({ 玩家在车: true });
  assert.ok(在车.反抗 < 空手.反抗 * 0.35, `玩家在车时反抗应大幅下降，实测 ${在车.反抗}`);
});

test('行人反应_通缉星抬高拍摄围观并压低反抗与报警', () => {
  const 零星 = 权重({});
  const 三星 = 权重({ 通缉星: 3 });
  assert.ok(三星.拍摄 > 零星.拍摄);
  assert.ok(三星.围观 > 零星.围观);
  assert.ok(三星.反抗 < 零星.反抗);
  assert.ok(三星.报警 < 零星.报警);
});

test('行人反应_有同伴与直接受威胁偏向反抗', () => {
  const 单独 = 权重({ 性格: '强硬' });
  assert.ok(权重({ 性格: '强硬', 有同伴: true }).反抗 > 单独.反抗 * 1.5);
  const 斗殴贴身 = 权重({ 性格: '强硬', 事件: '斗殴', 距事件米: 2, 受威胁: true, 有同伴: true });
  assert.ok(斗殴贴身.反抗 > 单独.反抗 * 3, `被围殴时应优先反抗，实测 ${斗殴贴身.反抗}`);
  assert.ok(斗殴贴身.拍摄 < 单独.拍摄);
  assert.ok(斗殴贴身.围观 < 单独.围观);
});

test('行人反应_距离分档按事件半径收敛而不是随机', () => {
  const 近 = 权重({ 距事件米: 3 });
  const 远 = 权重({ 距事件米: 13 });
  assert.ok(近.拍摄 < 远.拍摄 || 近.拍摄 === 0);
  assert.ok(近.反抗 > 远.反抗);
  assert.equal(权重({ 距事件米: 行人反应参数.拍摄半径米 + 0.5 }).拍摄, 0);
  assert.ok(权重({ 距事件米: 行人反应参数.围观半径米 }).围观 > 0, '围观半径内仍应有人驻足');
  assert.equal(权重({ 距事件米: 行人反应参数.反抗半径米 + 0.5 }).反抗, 0);
});

test('行人反应_事件类型决定权重走向', () => {
  const 枪响 = 权重({ 事件: '枪响' });
  const 撞人 = 权重({ 事件: '撞人' });
  const 斗殴 = 权重({ 事件: '斗殴' });
  assert.ok(枪响.逃 > 撞人.逃 && 枪响.逃 > 斗殴.逃);
  assert.ok(撞人.报警 > 枪响.报警);
  assert.ok(斗殴.围观 > 枪响.围观);
  assert.ok(撞人.拍摄 > 枪响.拍摄);
  assert.ok(斗殴.反抗 > 枪响.反抗);
  const 报案 = 权重({ 事件: '报案' });
  assert.ok(报案.报警 > 0);
  for (const 反应 of ['逃', '反抗', '拍摄', '围观'] as 行人反应[]) assert.equal(报案[反应], 0, `报案事件不应产生 ${反应}`);
});

test('行人反应_性格决定主反应', () => {
  const 主 = (性: 行人性格) => (改: Partial<反应输入> = {}) => {
    const 概 = 反应概率(权重(改, 性));
    const 最大 = 行人反应表.reduce((甲, 乙) => (概[乙] > 概[甲] ? 乙 : 甲), '无视' as 行人反应);
    return 最大;
  };
  assert.equal(主('怯懦')({ 事件: '枪响' }), '逃');
  assert.equal(主('强硬')({ 事件: '斗殴', 距事件米: 2, 受威胁: true, 有同伴: true }), '反抗');
  assert.equal(主('公民')({ 事件: '撞人', 距事件米: 6 }), '报警');
  const 好奇 = 反应概率(权重({ 事件: '枪响', 距事件米: 10 }, '好奇'));
  assert.ok(好奇.拍摄 > 好奇.反抗, '好奇性格遇枪响首选举手机而不是动手');
  const 好奇撞人 = 反应概率(权重({ 事件: '撞人', 距事件米: 11 }, '好奇'));
  assert.ok(好奇撞人.拍摄 > 好奇撞人.逃 && 好奇撞人.围观 > 好奇撞人.逃, '好奇性格遇撞车应偏向拍摄与围观');
  const 怯懦拍摄 = 反应概率(权重({ 事件: '枪响', 距事件米: 10 }, '怯懦')).拍摄;
  assert.ok(好奇.拍摄 > 怯懦拍摄 * 2, '同场景好奇性格拍摄概率应远高于怯懦');
});

test('行人反应_选择确定且抽样边界命中首尾非零项', () => {
  const 输入: 反应输入 = { ...基, 性格: '强硬', 事件: '斗殴', 距事件米: 2, 有同伴: true };
  const 甲 = 选择行人反应(输入, 0.42);
  const 乙 = 选择行人反应(输入, 0.42);
  assert.deepEqual(甲, 乙);
  const 权 = 反应权重(输入);
  const 序 = 行人反应表.filter(反应 => 权[反应] > 0);
  assert.equal(选择行人反应(输入, 0).反应, 序[0]);
  assert.equal(选择行人反应(输入, 0.999999).反应, 序[序.length - 1]);
  const 结论 = 选择行人反应(输入, 0.5);
  assert.ok(结论.原因.includes('性格:强硬'));
  assert.ok(结论.原因.includes('斗殴'));
  assert.ok(结论.原因.some(项 => 项 === '有同伴'));
});

test('行人反应_延迟持续与冷却都在设定期内', () => {
  for (const 反应 of 行人反应表) {
    for (const 抽样 of [0, 0.5, 0.999999]) {
      const 延迟 = 反应延迟秒(反应, 抽样);
      const 持续 = 反应持续秒(反应, 抽样);
      assert.ok(延迟 >= 0 && 延迟 <= 行人反应参数.反应延迟最长秒, `${反应} 延迟 ${延迟}`);
      assert.ok(持续 > 0 && 持续 <= 行人反应参数.停留最长秒, `${反应} 持续 ${持续}`);
    }
    assert.ok(反应冷却秒(反应) >= 2, `${反应} 冷却过短`);
  }
  assert.ok(反应持续秒('报警', 0.999999) <= 5 && 反应持续秒('报警', 0) >= 2);
  assert.ok(反应持续秒('反抗', 0.999999) > 反应持续秒('围观', 0));
  assert.ok(反应冷却秒('报警') >= 反应冷却秒('围观'));
  assert.equal(反应名额('反抗'), 4);
  assert.ok(反应名额('围观') > 反应名额('拍摄'));
  assert.ok(反应名额('逃') > 反应名额('围观'));
});

test('行人反应_同一行人冷却中不横跳', () => {
  const 输入: 反应输入 = { ...基, 距事件米: 2, 事件: '斗殴', 受威胁: true, 性格: '强硬' };
  const 首次 = 选择行人反应(输入, 0.7).反应;
  assert.notEqual(首次, '无视');
  const 冷却 = 选择行人反应({ ...输入, 冷却中: true }, 0.7);
  assert.equal(冷却.反应, '无视');
  assert.ok(冷却.原因.includes('冷却中'));
  const 冷却秒 = 反应冷却秒(首次);
  assert.ok(冷却秒 >= 5, `刚反应完 ${首次} 需要至少 5 秒冷却，实测 ${冷却秒}`);
});

test('行人反应_百人同场分布覆盖五类且逃跑不过八成', () => {
  const 计 = 分布({ 事件: '枪响', 距事件米: 9 });
  const 总 = 行人反应表.reduce((和, 反应) => 和 + 计[反应], 0);
  assert.equal(总, 4000);
  for (const 反应 of ['逃', '报警', '拍摄', '围观'] as 行人反应[]) assert.ok(计[反应] > 总 * 0.01, `${反应} 过少：${计[反应]}`);
  assert.ok(计.反抗 > 0, '枪响也有人敢动手');
  assert.ok(计.逃 < 总 * 0.8, `逃跑应低于八成，实测 ${(计.逃 / 总 * 100).toFixed(1)}%`);
  const 贴脸 = 分布({ 事件: '斗殴', 距事件米: 1.5, 受威胁: true, 有同伴: true });
  assert.ok(贴脸.反抗 > 计.反抗, '贴身互殴时反抗必须多于枪响');
  const 持枪 = 分布({ 玩家持枪: true, 通缉星: 3 });
  assert.ok(持枪.逃 > 计.逃, '持枪通缉时逃跑必须更多');
  assert.ok(持枪.反抗 < 计.反抗, '持枪通缉时反抗必须更少');
});

test('行人反应_性格按编号稳定分布且覆盖四种', () => {
  const 计 = new Map<string, number>();
  for (let 编号 = 0; 编号 < 400; 编号 += 1) {
    const 性 = 取行人性格(编号);
    assert.equal(取行人性格(编号), 性);
    assert.ok(是行人性格(性));
    计.set(性, (计.get(性) ?? 0) + 1);
  }
  for (const 性 of 行人性格表) assert.ok((计.get(性) ?? 0) >= 20, `${性} 少于 5%：${计.get(性) ?? 0}`);
  assert.ok((计.get('怯懦') ?? 0) > (计.get('强硬') ?? 0), '怯懦应多于强硬');
});

test('行人反应_退化输入不抛错且归一为无视', () => {
  const 坏 = [
    { ...基, 距事件米: Number.NaN },
    { ...基, 距事件米: -3 },
    { ...基, 看见: undefined as unknown as boolean },
    { ...基, 性格: '路人' as unknown as 反应输入['性格'] },
    { ...基, 事件: '爆炸' as unknown as 反应输入['事件'] },
    { ...基, 通缉星: Number.POSITIVE_INFINITY }
  ];
  for (const 输入 of 坏) {
    const 结论 = 选择行人反应(输入, Number.NaN);
    assert.ok(是行人反应(结论.反应));
    assert.ok(Number.isFinite(结论.延迟秒) && Number.isFinite(结论.持续秒));
  }
  assert.equal(选择行人反应(坏[0]!, 0.5).反应, '无视');
  assert.equal(选择行人反应(undefined as unknown as 反应输入, 0.5).反应, '无视');
  assert.equal(是反应事件('枪响'), true);
  assert.equal(是反应事件('爆炸'), false);
});

test('行人反应_百次评估耗时在预算内', () => {
  const 输入: 反应输入 = { ...基, 性格: '好奇', 距事件米: 6, 通缉星: 2 };
  for (let i = 0; i < 200; i += 1) 选择行人反应(输入, i / 200);
  const 起 = performance.now();
  let 和 = 0;
  for (let i = 0; i < 2000; i += 1) 和 += 选择行人反应(输入, (i % 100) / 100).反应.length;
  const 耗 = performance.now() - 起;
  assert.ok(和 > 0);
  assert.ok(耗 < 250, `2000 次决策耗时 ${耗.toFixed(2)} ms，超预算`);
  console.log(`[I-28 决策] 2000 次 ${耗.toFixed(2)} ms，每次 ${(耗 / 2000 * 1000).toFixed(1)} µs`);
});

test('行人反应_客户端只消费领域不另建权重表', () => {
  const 源 = readFileSync(new URL('../../client/world/js/行人系统.js', import.meta.url), 'utf8');
  assert.ok(源.includes("shared/domain/行人反应领域.js"), '行人系统.js 必须引用反应领域');
  for (const 名 of ['选择行人反应', '反应名额', '反应冷却秒', '需要停留', '会逼近', '反应图标', '取行人性格']) {
    assert.ok(源.includes(名), `行人系统.js 缺少 ${名} 的消费`);
  }
  assert.ok(!源.includes('基础权重'), '客户端不许自带权重表');
  assert.ok(/witness:reporting'\s*\)\s*标记报案观者/.test(源) || 源.includes("类型 === 'witness:reporting') 标记报案观者"), '报警表现必须只由报案链事件驱动');
  for (const 名 of ['rob:started', 'combat:melee', 'vehicle:ped-hit', 'combat:shot']) {
    assert.ok(源.includes(名), `客户端缺少 ${名} 到手反应的接线`);
  }
  assert.ok(!/短裤|weight/i.test(源.slice(0, 200)), '客户端文件头不应出现权重常量');
});

test('行人反应_让行走廊触发停顿侧目且恐惧事件优先', () => {
  const 走廊内 = 让行判定({ 路权等级: 1, 距玩家米: 让行参数.走廊米, 玩家在前方米: 1.2, 冷却中: false });
  assert.equal(走廊内.让行, true, '玩家进入走廊必须让行');
  assert.equal(走廊内.侧目, true, '走廊内必须侧目');
  assert.equal(走廊内.注视, true);
  const 走廊外 = 让行判定({ 路权等级: 1, 距玩家米: 让行参数.走廊米 + 0.5, 玩家在前方米: 1.2, 冷却中: false });
  assert.equal(走廊外.让行, false, '走廊外不得让行');
  const 身侧 = 让行判定({ 路权等级: 1, 距玩家米: 1.2, 玩家在前方米: -0.4, 冷却中: false });
  assert.equal(身侧.让行, false, '玩家在身侧不算挡路');
  const 冷却中 = 让行判定({ 路权等级: 3, 距玩家米: 1, 玩家在前方米: 1, 冷却中: true });
  assert.equal(冷却中.让行, false, '冷却中不得反复横跳');
  assert.equal(行为优先级判定('枪响', true), '恐惧', '枪响时让行让位');
  assert.equal(行为优先级判定('抢劫', true), '恐惧');
  assert.equal(行为优先级判定('斗殴', true), '恐惧');
  assert.equal(行为优先级判定('撞人', true), '让行', '撞人不是恐惧，让行优先于日常');
  assert.equal(行为优先级判定(null, false), '日常');
  assert.equal(行为优先级判定('枪响', false, true), '恐惧', '恐惧永远压过挑衅');
  assert.equal(行为优先级判定(null, true, true), '挑衅', '挑衅压过让行');
  assert.equal(行为优先级判定(null, false, true), '挑衅');
  assert.equal(行为优先级判定(null, true, false), '让行', '不挑衅时让行照旧');
  assert.deepEqual([...恐惧事件表], ['枪响', '斗殴', '抢劫']);
  assert.equal(是恐惧事件('枪响'), true);
  assert.equal(是恐惧事件('撞人'), false);
});
test('行人反应_保持米让横移跑完_三级侧目到十二米', () => {
  const 走廊外起步 = 让行判定({ 路权等级: 2, 距玩家米: 让行参数.走廊米 + 0.4, 玩家在前方米: 1.5, 冷却中: false });
  assert.equal(走廊外起步.让行, false, '刚进入时不得从走廊外直接让行');
  const 续行 = 让行判定({ 路权等级: 2, 距玩家米: 让行参数.保持米 - 0.1, 玩家在前方米: 1.5, 冷却中: false, 让行中: true });
  assert.equal(续行.让行, true, '已在让行时必须按保持米续上，横移才跑得完');
  assert.equal(续行.绕行, true);
  assert.ok(让行参数.保持米 > 让行参数.走廊米, '保持米必须宽于走廊米');
  const 断开 = 让行判定({ 路权等级: 2, 距玩家米: 让行参数.保持米 + 0.1, 玩家在前方米: 1.5, 冷却中: false, 让行中: true });
  assert.equal(断开.让行, false, '超过保持米必须结束让行');
  const 三级侧目 = 让行判定({ 路权等级: 3, 距玩家米: 让行参数.侧目米 - 1, 玩家在前方米: 1.5, 冷却中: false });
  assert.equal(三级侧目.让行, false, '远处不挡路不必让行');
  assert.equal(三级侧目.侧目, true, '三级在侧目米内必须看过来');
  assert.equal(三级侧目.注视, true);
  const 一级侧目 = 让行判定({ 路权等级: 1, 距玩家米: 让行参数.侧目米 - 1, 玩家在前方米: 1.5, 冷却中: false });
  assert.equal(一级侧目.侧目, false, '一级不得远处盯着玩家');
});
