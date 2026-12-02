import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  实体类型表,
  实体原型覆盖,
  原型实体表,
  按编号取实体类型,
  生成步骤实体,
  统计步骤实体,
  降级原型表
} from '../../shared/domain/任务实体领域.js';
import { 原型规格表 } from '../../shared/domain/任务数据.js';
import type { 原型标识 } from '../../shared/domain/任务数据.js';

const 全书原型 = 原型规格表.map((规格) => 规格.原型);

function 生成(原型: 原型标识, 参数: Record<string, unknown> = {}, 锚点id = 'maTou01', 任务id = 't1') {
  return 生成步骤实体({ 任务id, 原型, 参数: 参数 as never, 锚点id });
}

function 类型们(原型: 原型标识, 参数: Record<string, unknown> = {}): string[] {
  return 生成(原型, 参数).实体.map((项) => 项.类型);
}

test('实体类型表_共十五种', () => {
  assert.equal(实体类型表.length, 15);
});

test('实体类型表_编号唯一', () => {
  assert.equal(new Set(实体类型表.map((定义) => 定义.编号)).size, 15);
});

test('实体类型表_每项都有外观资源与非空行为', () => {
  for (const 定义 of 实体类型表) {
    assert.ok(定义.中文名.length > 0, `${定义.编号} 缺中文名`);
    assert.ok(定义.外观资源.length > 0, `${定义.编号} 缺外观资源`);
    assert.ok(定义.外观方式 === '复用现有资源' || 定义.外观方式 === '程序化生成');
    assert.ok(定义.行为.length > 0, `${定义.编号} 缺行为`);
    assert.equal(typeof 定义.必须服务端生成, 'boolean');
  }
});

test('实体类型表_关键类型必须服务端生成', () => {
  for (const 编号 of ['lianXiRen', 'diRen', 'muBiaoZaiJu', 'zhongDuan', 'baoCangXiang', 'jianChaDian', 'jiaoFuDian']) {
    assert.equal(按编号取实体类型(编号)?.必须服务端生成, true, `${编号} 未要求服务端生成`);
  }
});

test('实体类型表_拍照目标是唯一不走服务端生成的类型', () => {
  const 客户端侧 = 实体类型表.filter((定义) => !定义.必须服务端生成).map((定义) => 定义.编号);
  assert.deepEqual([...客户端侧], ['paiZhaoMuBiao']);
});

test('原型实体表_覆盖全部二十五个原型', () => {
  assert.equal(全书原型.length, 25);
  assert.equal(实体原型覆盖.length, 25);
  for (const 原型 of 全书原型) {
    assert.notEqual(原型实体表[原型], undefined, `${原型} 缺映射`);
    assert.ok(原型实体表[原型].实体.length > 0, `${原型} 没有实体模板`);
  }
});

test('映射_到达_至少一个检查点', () => {
  const 类型 = 类型们('到达', { 地点: { 设施: '码头', 区域: 'Brian' } });
  assert.deepEqual(类型, ['jianChaDian', 'luRen', 'luRen']);
});

test('映射_进入载具_生成目标载具', () => {
  const 结果 = 生成('进入载具', { 载具: '皮卡', 交通方式: '载具' });
  assert.equal(结果.实体[0].类型, 'muBiaoZaiJu');
  assert.equal(结果.实体[0].行为参数.型号, '皮卡');
});

test('映射_拾取_生成一件可拾取物并带物品名', () => {
  const 结果 = 生成('拾取', { 物品: '现金袋', 容器: '拖车' });
  assert.equal(结果.实体.length, 1);
  assert.equal(结果.实体[0].类型, 'shiQuWu');
  assert.equal(结果.实体[0].行为参数.物品, '现金袋');
});

test('映射_送达_交付点货物与收货人三件套', () => {
  const 结果 = 生成('送达', { 物品: '包裹', 目的地: { 设施: '码头', 区域: 'x' }, 收货方: '唐尼' });
  assert.deepEqual(结果.实体.map((项) => 项.类型), ['jiaoFuDian', 'huoWu', 'lianXiRen']);
  assert.equal(结果.实体[2].行为参数.对话对象, '唐尼');
});

test('映射_交互_生成可交互道具', () => {
  assert.ok(类型们('交互', { 对象: '电闸', 动作: '拉下' }).includes('keJiaoHuDaoJu'));
});

test('映射_交互_对象是终端类时额外生成终端', () => {
  const 类型 = 类型们('交互', { 对象: '监控终端', 动作: '破解' });
  assert.deepEqual(类型, ['keJiaoHuDaoJu', 'zhongDuan']);
});

test('映射_对话_生成联系人加环境路人', () => {
  const 类型 = 类型们('对话', { 对象: '露西娅' });
  assert.equal(类型[0], 'lianXiRen');
  assert.ok(类型.includes('luRen'));
});

test('映射_制伏_生成一个可攻击目标', () => {
  const 结果 = 生成('制伏', { 目标: '毒贩', 方式: '击倒' });
  assert.equal(结果.实体[0].类型, 'diRen');
  assert.equal(结果.实体[0].行为参数.可被攻击, true);
});

test('映射_清场_敌人数随波次翻倍', () => {
  const 一波 = 生成('清场', { 敌人类别: '帮派' }).实体.filter((项) => 项.类型 === 'diRen');
  const 三波 = 生成('清场', { 敌人类别: '帮派', 波次: 3 }).实体.filter((项) => 项.类型 === 'diRen');
  assert.equal(一波.length, 2);
  assert.equal(三波.length, 6);
});

test('映射_守住_生成敌人保护对象与防守检查点', () => {
  const 类型 = 类型们('守住', { 保护对象: '露西娅', 波次: 1 });
  assert.ok(类型.includes('diRen'));
  assert.ok(类型.includes('jianChaDian'));
  assert.ok(类型.includes('lianXiRen'));
});

test('映射_跟随_被跟随者加三个路线点', () => {
  const 结果 = 生成('跟随', { 对象: '线人' });
  assert.equal(结果.实体.filter((项) => 项.类型 === 'jianChaDian').length, 3);
  assert.equal(结果.实体[0].行为参数.被跟随者, '线人');
});

test('映射_追击_载具逃逸与步行逃逸是两种形态', () => {
  const 载具 = 生成('追击', { 目标: '劫匪', 交通方式: '载具' });
  const 步行 = 生成('追击', { 目标: '劫匪', 交通方式: '步行' });
  assert.ok(载具.实体.some((项) => 项.类型 === 'muBiaoZaiJu'));
  assert.equal(载具.实体.some((项) => 项.类型 === 'lianXiRen'), false);
  assert.ok(步行.实体.some((项) => 项.类型 === 'lianXiRen'));
  assert.equal(步行.实体.some((项) => 项.类型 === 'muBiaoZaiJu'), false);
});

test('映射_甩开_生成两名追兵', () => {
  const 结果 = 生成('甩开', { 追兵: '警察' });
  const 追兵 = 结果.实体.filter((项) => 项.类型 === 'diRen');
  assert.equal(追兵.length, 2);
  assert.equal(追兵[0].行为参数.追兵, '警察');
});

test('映射_护送_保护对象加敌人与检查点', () => {
  const 类型 = 类型们('护送', { 对象: '证人' });
  assert.ok(类型.includes('lianXiRen'));
  assert.equal(类型.filter((项) => 项 === 'diRen').length, 2);
  assert.equal(类型.filter((项) => 项 === 'jianChaDian').length, 2);
});

test('映射_潜入_守卫加入口道具并有降级说明', () => {
  const 结果 = 生成('潜入', { 被发现即失败: true });
  assert.equal(结果.实体.filter((项) => 项.类型 === 'diRen').length, 3);
  assert.ok(结果.实体.some((项) => 项.类型 === 'keJiaoHuDaoJu'));
  assert.equal(结果.降级.length > 0, true);
});

test('映射_侦察_拍照目标加检查点', () => {
  const 类型 = 类型们('侦察', { 目标: '仓库' });
  assert.deepEqual(类型, ['paiZhaoMuBiao', 'jianChaDian']);
});

test('映射_拍照_点位数与实体数一致', () => {
  const 三个 = 生成('拍照', { 目标: '招牌', 点位: 3 });
  assert.equal(三个.实体.filter((项) => 项.类型 === 'paiZhaoMuBiao').length, 3);
  assert.equal(三个.实体[0].行为参数.点位, 3);
});

test('映射_放置_装置加交付点', () => {
  const 类型 = 类型们('放置', { 装置: '窃听器' });
  assert.deepEqual(类型, ['shiQuWu', 'jiaoFuDian']);
});

test('映射_竞速_六个门加一辆载具', () => {
  const 结果 = 生成('竞速', { 赛事: '环城', 名次要求: 1 });
  assert.equal(结果.实体.filter((项) => 项.类型 === 'jingJiBiaoJi').length, 6);
  assert.equal(结果.实体.filter((项) => 项.类型 === 'muBiaoZaiJu').length, 1);
});

test('映射_小游戏_终端恒定且器械看玩法', () => {
  const 台球 = 类型们('小游戏', { 玩法: '台球' });
  const 黑客 = 类型们('小游戏', { 玩法: '黑客' });
  assert.deepEqual(台球, ['zhongDuan', 'wanFaQiXie']);
  assert.deepEqual(黑客, ['zhongDuan']);
});

test('映射_支付_金额与收款人写进行为参数', () => {
  const 结果 = 生成('支付', { 金额: 2500, 收款方: '布赖恩' });
  assert.equal(结果.实体[0].类型, 'zhongDuan');
  assert.equal(结果.实体[0].行为参数.金额, 2500);
  assert.equal(结果.实体.length, 2);
});

test('映射_改装_载具加终端并带降级', () => {
  const 结果 = 生成('改装', { 项目: '氮气' });
  assert.deepEqual(结果.实体.map((项) => 项.类型), ['muBiaoZaiJu', 'zhongDuan']);
  assert.equal(结果.降级.length > 0, true);
});

test('映射_抉择_生成带选项的联系人', () => {
  const 结果 = 生成('抉择', { 选项: ['放走', '开枪'], 超时默认: '放走' });
  assert.equal(结果.实体.length, 1);
  assert.equal(结果.实体[0].类型, 'lianXiRen');
  assert.equal(结果.实体[0].行为参数.选项, '放走|开枪');
});

test('映射_等待_必须生成可对话联系人而不是空等', () => {
  const 结果 = 生成('等待', { 对象: '布赖恩', 限时秒: 120 });
  assert.equal(结果.实体.length, 1);
  assert.equal(结果.实体[0].类型, 'lianXiRen');
  assert.equal(结果.实体[0].行为参数.需对话推进, true);
  assert.equal(结果.降级.length, 0);
});

test('映射_过场_只给场景联系人并标记降级', () => {
  const 结果 = 生成('过场', { 场景: '交易现场' });
  assert.equal(结果.实体.length, 1);
  assert.equal(结果.实体[0].生命周期, '完成后销毁');
  assert.equal(结果.降级.length, 1);
});

test('映射_抢劫_终端保险箱与警卫', () => {
  const 类型 = 类型们('抢劫', { 阶段: '保险箱' });
  assert.deepEqual(类型, ['zhongDuan', 'baoCangXiang', 'diRen']);
});

test('生成器_同一输入两次结果完全一致', () => {
  const 甲 = 生成('清场', { 波次: 2, 敌人类别: '帮派' });
  const 乙 = 生成('清场', { 波次: 2, 敌人类别: '帮派' });
  assert.deepEqual(甲, 乙);
});

test('生成器_换锚点会换实体 id', () => {
  const 甲 = 生成('等待', {}, 'maTou01');
  const 乙 = 生成('等待', {}, 'jiuDian02');
  assert.notDeepEqual(甲.实体.map((项) => 项.id), 乙.实体.map((项) => 项.id));
  assert.equal(甲.实体[0].id.includes('maTou01'), true);
  assert.equal(乙.实体[0].id.includes('jiuDian02'), true);
});

test('生成器_实体 id 全表唯一', () => {
  const 全集: string[] = [];
  for (const 原型 of 全书原型) 全集.push(...生成(原型, { 波次: 2 }, 'jiuDian01', 'prologue').实体.map((项) => 项.id));
  assert.equal(new Set(全集).size, 全集.length);
});

test('生成器_序号从一开始连续', () => {
  const 结果 = 生成('清场', { 波次: 2 });
  const 敌人的序号 = 结果.实体.filter((项) => 项.类型 === 'diRen').map((项) => 项.序号);
  assert.deepEqual(敌人的序号, [1, 2, 3, 4]);
});

test('生成器_位置规则半径与高度合法', () => {
  for (const 原型 of 全书原型) {
    for (const 实体 of 生成(原型, { 波次: 2, 点位: 2 }).实体) {
      assert.ok(实体.位置规则.半径米 >= 0, `${实体.id} 半径为负`);
      assert.ok(实体.位置规则.高度米 >= 0, `${实体.id} 高度为负`);
      assert.ok(实体.位置规则.角度度 >= 0 && 实体.位置规则.角度度 < 360, `${实体.id} 角度越界`);
    }
  }
});

test('生成器_数量为零的模板不产生实体', () => {
  const 不带收款方 = 生成('支付', { 金额: 100 });
  assert.equal(不带收款方.实体.length, 1);
  const 带收款方 = 生成('支付', { 金额: 100, 收款方: '布赖恩' });
  assert.equal(带收款方.实体.length, 2);
});

test('生成器_未知原型直接报错而不是静默返回空', () => {
  assert.throws(() => 生成('不存在的原型' as 原型标识, {}), /未知的目标原型/);
});

test('降级_共七个原型且每个都有原因', () => {
  const 表 = 降级原型表();
  assert.equal(new Set(表.map((项) => 项.原型)).size, 7);
  for (const 项 of 表) assert.ok(项.原因.length > 10, `${项.原型} 的降级原因太短`);
});

test('降级_潜入拍照过场竞速小游戏改装侦察都在表里', () => {
  const 集合 = new Set(降级原型表().map((项) => 项.原型));
  for (const 原型 of ['潜入', '拍照', '过场', '竞速', '小游戏', '改装', '侦察'] as 原型标识[]) assert.equal(集合.has(原型), true, `${原型} 应标降级`);
});

test('降级_未降级原型返回空数组且实体无降级原因', () => {
  for (const 原型 of ['到达', '等待', '对话', '交互', '抢劫'] as 原型标识[]) {
    const 结果 = 生成(原型, { 对象: '终端' });
    assert.deepEqual([...结果.降级], []);
    for (const 实体 of 结果.实体) assert.equal(实体.降级原因, null);
  }
});

test('统计步骤实体_给出实体数类型数与降级标记', () => {
  const 统计 = 统计步骤实体({ 任务id: 't1', 原型: '清场', 参数: { 波次: 2 } as never, 锚点id: 'a1' });
  assert.equal(统计.实体数, 5);
  assert.equal(统计.类型数, 2);
  assert.equal(统计.降级, false);
  const 降级统计 = 统计步骤实体({ 任务id: 't1', 原型: '拍照', 参数: { 点位: 2 } as never, 锚点id: 'a1' });
  assert.equal(降级统计.降级, true);
});

test('按编号取实体类型_已知返回未知为空', () => {
  assert.equal(按编号取实体类型('lianXiRen')?.中文名, '任务联系人');
  assert.equal(按编号取实体类型('不存在'), null);
  assert.equal(按编号取实体类型(null), null);
});

test('生成器_不读取任务表也不依赖外部状态', () => {
  const 输入 = { 任务id: 'goneFishing', 原型: '对话' as 原型标识, 参数: { 对象: '唐尼' } as never, 锚点id: 'maTou02' };
  const 甲 = 生成步骤实体(输入);
  const 乙 = 生成步骤实体(输入);
  assert.deepEqual(甲, 乙);
  assert.equal(甲.实体[0].id, '实体:goneFishing:maTou02:对话:lianXiRen:1');
});

test('生成器_所有实体类型都在实体类型表内', () => {
  const 已知 = new Set(实体类型表.map((定义) => 定义.编号));
  for (const 原型 of 全书原型) for (const 实体 of 生成(原型, { 波次: 2, 点位: 3 }).实体) assert.equal(已知.has(实体.类型), true, `${实体.类型} 不在类型表`);
});
