import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const 方案 = await import('../../shared/domain/输入方案.js');
const 读源码 = (路径: string): string => readFileSync(fileURLToPath(new URL(`../../${路径}`, import.meta.url)), 'utf8');

type 键位表 = Record<string, string[]>;

function 默认(): 键位表 {
  return 方案.默认方案() as 键位表;
}

test('输入方案_动作表完整且每个动作至少一个默认绑定', () => {
  assert.ok(方案.动作列表.length >= 70);
  const 默认表 = 默认();
  for (const 动作 of 方案.动作列表) {
    assert.ok(Array.isArray(默认表[动作]), `${动作} 缺少绑定`);
    assert.ok(默认表[动作].length > 0, `${动作} 没有默认键`);
  }
});

test('输入方案_默认方案没有任何冲突', () => {
  assert.deepEqual(方案.检测方案冲突(默认()), []);
});

test('输入方案_默认表已作废视角左右转与使用动作', () => {
  for (const 作废 of ['视角左转', '视角右转', '使用']) {
    assert.equal(方案.存在动作(作废), false, `${作废} 不应再是动作`);
    assert.equal(Object.hasOwn(默认(), 作废), false, `${作废} 不应再占用默认键`);
  }
  assert.equal(方案.存在动作('交互'), true);
  assert.deepEqual(默认().交互, ['Mouse2']);
});

test('输入方案_默认键码合法且不占用保留键', () => {
  for (const 动作 of 方案.动作列表) {
    for (const 码 of 默认()[动作]) {
      assert.equal(方案.是可用键码(码), true, `${动作} 的 ${码} 不合法`);
      assert.equal(方案.是保留键(码), false, `${动作} 占用了保留键 ${码}`);
    }
  }
});

test('输入方案_动作元数据名称键与上下文合法', () => {
  for (const 动作 of 方案.动作列表) {
    const 元 = 方案.取动作元数据(动作);
    assert.ok(元);
    assert.equal(元.名称键.startsWith('设置.动作.'), true, `${动作} 名称键不合规`);
    assert.ok(元.上下文.length > 0, `${动作} 没有上下文`);
    for (const 上下文 of 元.上下文) assert.equal(typeof 上下文, 'string');
  }
  assert.equal(方案.取动作元数据('未知动作'), null);
  assert.equal(方案.存在动作('前进'), true);
  assert.equal(方案.存在动作('未知动作'), false);
});

test('输入方案_保留键识别', () => {
  assert.equal(方案.是保留键('F5'), true);
  assert.equal(方案.是保留键('F12'), true);
  assert.equal(方案.是保留键('KeyW'), false);
  assert.equal(方案.是保留键(undefined), false);
  assert.ok(方案.保留键表.includes('F5'));
});

test('输入方案_保留键不可绑定', () => {
  const 结果 = 方案.尝试改绑(默认(), '前进', ['F5']);
  assert.equal(结果.成功, false);
  assert.equal(结果.原因, '保留键');
  assert.deepEqual(结果.方案, 默认());
});

test('输入方案_冲突检测报出同键冲突', () => {
  const 冲突表 = { ...默认(), 前进: ['KeyK'] };
  const 冲突 = 方案.检测方案冲突(冲突表);
  assert.ok(冲突.length > 0);
  assert.ok(冲突.some(项 => 项.键 === 'KeyK' && (项.动作 === '前进' || 项.冲突动作 === '前进')));
});

test('输入方案_改绑冲突被拒绝并指回占用者', () => {
  const 结果 = 方案.尝试改绑(默认(), '前进', ['KeyK']);
  assert.equal(结果.成功, false);
  assert.equal(结果.原因, '冲突');
  assert.ok(结果.冲突动作);
  assert.deepEqual(结果.方案, 默认());
});

test('输入方案_改绑空闲键成功且不影响其他动作', () => {
  const 结果 = 方案.尝试改绑(默认(), '前进', ['KeyL']);
  assert.equal(结果.成功, true);
  assert.deepEqual(结果.方案.前进, ['KeyL']);
  assert.deepEqual(结果.方案.后退, 默认().后退);
});

test('输入方案_未知动作与无效按键被拒绝', () => {
  assert.equal(方案.尝试改绑(默认(), '不存在', ['KeyL']).原因, '未知动作');
  assert.equal(方案.尝试改绑(默认(), '前进', ['??']).原因, '无效按键');
  assert.equal(方案.尝试改绑(默认(), '前进', []).原因, '无效按键');
});

test('输入方案_重复绑定被拒绝', () => {
  const 结果 = 方案.追加绑定(默认(), '前进', 'KeyW');
  assert.equal(结果.成功, false);
  assert.equal(结果.原因, '重复');
});

test('输入方案_同一动作支持多绑定并可追加', () => {
  const 初 = 默认();
  assert.ok(初.前进.length >= 2);
  const 结果 = 方案.追加绑定(初, '前进', 'F13');
  assert.equal(结果.成功, true);
  assert.ok(结果.方案.前进.includes('F13'));
  assert.equal(结果.方案.前进.length, 初.前进.length + 1);
});

test('输入方案_解除绑定移除单个键并保留其他键', () => {
  const 初 = 默认();
  const 结果 = 方案.解除绑定(初, '前进', 'ArrowUp');
  assert.equal(结果.成功, true);
  assert.deepEqual(结果.方案.前进, ['KeyW']);
  const 再解 = 方案.解除绑定(结果.方案, '前进', 'ArrowUp');
  assert.equal(再解.成功, false);
  assert.equal(再解.原因, '未绑定');
});

test('输入方案_重置默认回到初始方案', () => {
  assert.deepEqual(方案.重置默认方案(), 默认());
});

test('输入方案_导出导入往返一致', () => {
  const 文本 = 方案.导出方案(默认());
  const 导入 = 方案.导入方案(文本);
  assert.equal(导入.成功, true);
  assert.deepEqual(导入.方案, 默认());
});

test('输入方案_导入非法文本失败并回落默认', () => {
  const 空 = 方案.导入方案('');
  assert.equal(空.成功, false);
  assert.equal(空.原因, '解析失败');
  assert.deepEqual(空.方案, 默认());
  const 坏 = 方案.导入方案('{ 不是 json');
  assert.equal(坏.成功, false);
  assert.equal(坏.原因, '解析失败');
});

test('输入方案_键位存档往返', () => {
  const 存档 = 方案.方案转键位存档(默认());
  assert.deepEqual(存档, 默认());
  assert.deepEqual(方案.从键位存档导入(存档), 默认());
});

test('输入方案_快捷栏动作与序号', () => {
  assert.equal(方案.快捷栏动作列表.length, 9);
  assert.equal(方案.快捷栏序号('快捷栏1'), 1);
  assert.equal(方案.快捷栏序号('快捷栏9'), 9);
  assert.equal(方案.快捷栏序号('前进'), 0);
});

test('输入方案_手柄默认映射唯一且覆盖全部手柄动作', () => {
  assert.equal(Object.keys(方案.手柄默认键码).length, 方案.手柄动作列表.length);
  const 键 = Object.values(方案.手柄默认键码);
  assert.equal(new Set(键).size, 键.length);
  for (const 值 of 键) assert.ok(值 >= 0 && 值 <= 15);
  assert.equal(方案.手柄默认键码.跳跃, 0);
  assert.equal(方案.手柄默认键码.上车, 2);
});

test('输入方案_触屏方案覆盖核心动作并有显示名', () => {
  for (const 动作 of ['移动', '视角', '跳跃', '潜行', '交互', '快捷栏']) {
    assert.ok((方案.触屏动作列表 as readonly string[]).includes(动作), `触屏缺少 ${动作}`);
    assert.ok(方案.触屏默认绑定[动作 as keyof typeof 方案.触屏默认绑定].length > 0);
    assert.ok(方案.触屏显示名[动作 as keyof typeof 方案.触屏显示名].length > 0);
  }
  assert.equal(方案.触屏提示表.length, 8);
  assert.equal(方案.手柄提示表.length, 6);
});

test('输入方案_触屏提示表按设备态输出手势表述且不含图标符号', () => {
  const 提示 = 方案.触屏提示表.map((项) => ({ 动作键: 项.动作键, 键位: [...项.键位] }));
  assert.deepEqual(提示.map((项) => 项.动作键), [
    '设置.移动',
    '设置.视角',
    '设置.动作.攻击',
    '设置.动作.交互',
    '设置.动作.瞄准',
    '设置.跳跃',
    '设置.潜行',
    '设置.快捷栏'
  ]);
  const 攻击 = 提示.find((项) => 项.动作键 === '设置.动作.攻击');
  const 交互 = 提示.find((项) => 项.动作键 === '设置.动作.交互');
  assert.deepEqual(攻击?.键位, [方案.触屏表述表.攻击]);
  assert.deepEqual(交互?.键位, [方案.触屏表述表.交互]);
  assert.equal(攻击?.键位[0].includes('短按'), true);
  assert.equal(交互?.键位[0].includes('长按'), true);
  const 图标 = new Set(Object.values(方案.触屏显示名));
  for (const 项 of 提示) {
    for (const 键 of 项.键位) {
      assert.equal(图标.has(键), false, `${项.动作键} 的提示键不得是图标符号 ${键}`);
      assert.ok(键.length >= 2, `${项.动作键} 的提示键必须是文字表述`);
    }
  }
  for (const 动作 of 方案.触屏动作列表) {
    assert.ok(方案.触屏表述表[动作].length >= 2, `触屏动作 ${动作} 缺少文字表述`);
  }
});

test('输入方案_战斗交互与上车上下文按用户裁决落表', () => {
  const 战斗交互 = 方案.取动作元数据('战斗交互');
  const 上车 = 方案.取动作元数据('上车');
  const 交互 = 方案.取动作元数据('交互');
  assert.ok(战斗交互 && 上车 && 交互);
  assert.deepEqual([...战斗交互.上下文], ['战斗'], '战斗交互只在战斗上下文生效');
  assert.equal(战斗交互.分组, '世界');
  assert.equal(战斗交互.类别, '边沿');
  assert.equal(战斗交互.接入, true, '战斗交互必须可改键');
  assert.deepEqual([...方案.默认键鼠绑定.战斗交互], ['KeyF']);
  assert.deepEqual([...上车.上下文], ['世界', '载具'], '上车必须补世界上下文，否则站在地面按 F 哑火');
  assert.deepEqual([...交互.上下文], ['世界', '载具'], '未持枪右键交互保持 D43');
  assert.deepEqual([...方案.交互动作列表], ['交互', '战斗交互']);
  assert.equal(方案.是交互动作('战斗交互'), true);
  assert.equal(方案.是交互动作('上车'), false);
  assert.equal(方案.交互动作(new Set(['世界'])), '交互');
  assert.equal(方案.交互动作(new Set(['世界', '战斗'])), '战斗交互');
});

test('输入方案_解析顺序按优先级再按动作表顺序且未持枪右键不被瞄准抢走', () => {
  const 交互 = 方案.取动作元数据('交互')!;
  const 瞄准 = 方案.取动作元数据('瞄准')!;
  const 战斗交互 = 方案.取动作元数据('战斗交互')!;
  const 上车 = 方案.取动作元数据('上车')!;
  assert.ok(方案.解析优先(瞄准, 交互) < 0, '同一批候选里瞄准优先级更高');
  assert.equal(方案.最佳动作([交互, 瞄准]), 瞄准, '战斗状态右键解析到瞄准');
  assert.equal(方案.最佳动作([交互]), 交互, '未持枪时右键候选里没有瞄准，只能解析到交互');
  assert.ok(方案.解析优先(战斗交互, 上车) < 0, '战斗交互优先级高于上车，持枪按 F 不会被上车抢先');
  assert.equal(方案.最佳动作([上车, 战斗交互]), 战斗交互);
  assert.equal(方案.最佳动作([上车]), 上车, '未持枪时 F 回到上车');
  const 同权 = [方案.取动作元数据('确认')!, 方案.取动作元数据('蓄力')!];
  assert.equal(同权[0].优先级, 同权[1].优先级);
  assert.equal(方案.最佳动作(同权)?.动作, '蓄力', '优先级相同按动作表顺序，结果稳定可复现');
});

test('输入方案_同键分层把右键的两层语义写成可计算事实', () => {
  const 分层 = 方案.取同键分层(默认());
  const 右键 = 分层.find((项) => 项.键 === 'Mouse2' && 项.上层动作 === '瞄准' && 项.下层动作 === '交互');
  assert.ok(右键, '右键必须被报告成「战斗=瞄准 / 其他=交互」的两层');
  assert.ok(右键.下层可赢状态数 >= 1, '交互在非战斗状态必须仍然可赢，否则就是静默哑火');
  assert.ok(右键.被遮蔽状态数 >= 1, '战斗状态里右键确实被瞄准遮蔽，这是设计而不是意外');
  const 左键 = 分层.find((项) => 项.键 === 'KeyF' && 项.上层动作 === '战斗交互' && 项.下层动作 === '上车');
  assert.ok(左键, 'F 上的战斗交互与上车必须报告成分层而不是冲突');
  assert.ok(左键.下层可赢状态数 >= 1);
});

test('输入方案_遮蔽检查替代上下文不相交的静默放行', () => {
  const 全覆盖表 = 默认();
  assert.equal(方案.是否绑定冲突('交互', 'Mouse2', '瞄准', 'Mouse2'), false, '分层不冲突');
  const 遮蔽 = 方案.遮蔽统计(方案.取动作元数据('瞄准')!, 方案.取动作元数据('交互')!);
  assert.equal(遮蔽.总遮蔽, false);
  assert.ok(遮蔽.被遮蔽状态数 < 遮蔽.低可用状态数);
  const 交战交互 = 方案.取动作元数据('战斗交互')!;
  assert.equal(交战交互.优先级 > 方案.取动作元数据('上车')!.优先级, true, '战斗交互优先级必须高于世界基线动作，否则持枪按 F 会被上车抢先');
  assert.deepEqual(方案.检测方案冲突(全覆盖表), []);
  const 独占表 = 默认();
  独占表.交互 = ['Mouse2'];
  const 抢占 = { ...独占表, 瞄准: ['Mouse2'] };
  assert.deepEqual(方案.检测方案冲突(抢占), [], '右键分层仍应放行');
});

test('输入方案_高优先级动作覆盖低优先级动作的全部状态时报冲突', () => {
  const 表 = 默认();
  const 交互元 = 方案.取动作元数据('交互')!;
  assert.deepEqual([...交互元.上下文], ['世界', '载具']);
  const 覆盖 = { ...表 };
  覆盖.攻击 = ['KeyQ'];
  覆盖.左移 = ['KeyQ'];
  const 冲突 = 方案.检测方案冲突(覆盖);
  assert.ok(冲突.some((项) => 项.键 === 'KeyQ' && [项.动作, 项.冲突动作].sort().join() === ['左移', '攻击'].sort().join()), `同键同上下文必须报冲突，实报 ${JSON.stringify(冲突)}`);
});

test('输入方案_世界全覆盖动作抢走交互键时报冲突而不是静默分层', () => {
  const 表 = 默认();
  表.交互 = ['Mouse2'];
  表.挑战面板 = ['Mouse2'];
  const 统计 = 方案.遮蔽统计(方案.取动作元数据('挑战面板')!, 方案.取动作元数据('交互')!);
  assert.equal(统计.总遮蔽, true, '世界上下文动作覆盖交互的全部可用状态');
  assert.equal(统计.下层可赢状态数, 0);
  const 冲突 = 方案.检测方案冲突(表);
  assert.ok(冲突.some((项) => 项.键 === 'Mouse2' && 项.冲突动作 === '挑战面板'), `全覆盖必须报冲突，实报 ${JSON.stringify(冲突)}`);
});

test('输入方案_默认键都能被真实事件产生并解析到自己_格挡闪避不占浏览器导航键', async () => {
  const 绑定 = await import('../../client/input/绑定.js');
  const 默认表 = 默认();
  绑定.设置当前绑定(默认表 as never);
  const 状态们 = 方案.运行时状态集();
  const 能产生 = (码: string): boolean => {
    if (码.startsWith('Mouse')) return 绑定.事件键码({ type: 'pointerdown', button: Number(码.slice(5)) }) === 码;
    if (码 === 'WheelUp' || 码 === 'WheelDown') return 绑定.滚轮键码({ deltaY: 码 === 'WheelUp' ? -1 : 1 }) === 码;
    return 绑定.事件键码({ code: 码 }) === 码;
  };
  const 同键候选 = new Map<string, (typeof 方案.动作元数据表)[number][]>();
  for (const 元 of 方案.动作元数据表) {
    if (!元.接入) continue;
    for (const 码 of 默认表[元.动作] ?? []) {
      assert.equal(能产生(码), true, `${元.动作} 的默认键 ${码} 不能被 事件键码 真实产生`);
      const 表 = 同键候选.get(码) ?? [];
      表.push(元);
      同键候选.set(码, 表);
    }
  }
  for (const [码, 候选] of 同键候选) {
    for (const 元 of 候选) {
      const 可赢 = 状态们.find((状) => 方案.元在状态可用(元, 状)
        && !候选.some((他) => 他 !== 元 && 方案.元在状态可用(他, 状) && 方案.解析优先(他, 元) < 0));
      assert.ok(可赢, `${元.动作} 的默认键 ${码} 在运行时任何状态都轮不到它`);
      assert.equal(绑定.解析(码, 可赢), 元.动作, `${元.动作} 的默认键 ${码} 在该状态必须解析到自己`);
    }
  }
  for (const 动作 of ['格挡', '闪避']) {
    const 键们 = 默认表[动作] ?? [];
    assert.ok(键们.length > 0, `${动作} 必须有默认键`);
    for (const 码 of 键们) {
      assert.equal(码 === 'Mouse3' || 码 === 'Mouse4', false, `${动作} 不得落在 Mouse3/Mouse4（浏览器后退/前进，页面无法阻止）`);
      if (码.startsWith('Mouse')) assert.ok(['Mouse0', 'Mouse1', 'Mouse2', 'Mouse5'].includes(码), `${动作} 的鼠标键必须可 preventDefault：${码}`);
    }
  }
  绑定.设置当前绑定(绑定.恢复默认绑定());
});

test('输入方案_并集状态下的遮蔽与可赢都必须和解析器一致（KeyR 扶正×挣脱）', async () => {
  const 绑定 = await import('../../client/input/绑定.js');
  绑定.设置当前绑定(方案.默认方案() as never);
  const 状态们 = 方案.运行时状态集();
  assert.equal(状态们.length, 方案.运行时状态总数());
  assert.ok(状态们.some((状态) => 状态.has('载具') && 状态.has('战斗')), '状态集必须含「开车持枪」这类并集，不能只有单标签');
  const 扶正 = 方案.取动作元数据('扶正')!;
  const 挣脱 = 方案.取动作元数据('挣脱')!;
  const 统计 = 方案.遮蔽统计(扶正, 挣脱);
  const 枚举被遮蔽 = 状态们.filter((状态) => 方案.元在状态可用(扶正, 状态) && 方案.元在状态可用(挣脱, 状态)).length;
  assert.equal(统计.被遮蔽状态数, 枚举被遮蔽, '被遮蔽数必须按并集状态算，单标签模型会算成 0');
  assert.ok(统计.被遮蔽状态数 > 0, '开车持枪时扶正会遮蔽挣脱');
  assert.ok(统计.下层可赢状态数 > 0, '只持枪不开车时挣脱仍可达');
  assert.equal(统计.总遮蔽, false);
  assert.equal(绑定.解析('KeyR', ['世界', '载具', '战斗']), '扶正');
  assert.equal(绑定.解析('KeyR', ['世界', '战斗']), '挣脱');
  for (const 项 of 方案.取同键分层(方案.默认方案() as never)) {
    const 高 = 方案.取动作元数据(项.上层动作)!;
    const 低 = 方案.取动作元数据(项.下层动作)!;
    const 可赢 = 状态们.filter((状态) => 方案.元在状态可用(低, 状态) && !方案.元在状态可用(高, 状态));
    assert.equal(可赢.length, 项.下层可赢状态数, `${项.键} ${项.上层动作}×${项.下层动作} 的可赢状态数必须与并集枚举一致`);
    assert.ok(可赢.length > 0, `${项.键} ${项.下层动作} 被报「可赢」就必须存在能赢的状态`);
    assert.ok(可赢.some((状态) => 绑定.解析(项.键, 状态) === 项.下层动作), `${项.键} 的下层 ${项.下层动作} 在可赢状态里必须至少真解析到一次`);
  }
  绑定.设置当前绑定(绑定.恢复默认绑定());
});

test('输入方案_版本三迁移给老存档补战斗交互且不覆盖自定义键', () => {
  assert.equal(方案.输入方案版本, 3);
  assert.deepEqual([...方案.迁移新增动作列表], ['战斗交互']);
  const 老存档 = { 版本: 2, 方案: { 跳跃: ['KeyZ'], 交互: ['KeyT'], 手机: ['KeyP'], 组队: ['F13'] } };
  const 迁移 = 方案.迁移方案存档(老存档);
  assert.equal(迁移.版本, 3);
  assert.equal(迁移.已迁移, true);
  assert.deepEqual(迁移.方案.跳跃, ['KeyZ'], '老用户自定义键不得被迁移覆盖');
  assert.deepEqual(迁移.方案.交互, ['KeyT'], '版本 2 的交互键已由用户决定，版本 3 不再重置');
  assert.deepEqual(迁移.方案.手机, ['KeyP']);
  assert.deepEqual(迁移.方案.组队, ['F13']);
  assert.deepEqual([...迁移.方案.战斗交互], ['KeyF']);
  assert.equal(方案.迁移方案存档({ 版本: 3, 方案: 迁移.方案 }).已迁移, false, '版本 3 存档不得重复迁移');
});

test('输入方案_触屏瞄准键与瞄准模式默认值只有运行时一处真源', async () => {
  const 参数 = await import('../../client/input/输入参数.js');
  assert.ok((方案.触屏动作列表 as readonly string[]).includes('瞄准'));
  assert.deepEqual([...方案.触屏默认绑定.瞄准], ['瞄准键']);
  assert.ok(方案.触屏显示名.瞄准.length > 0);
  assert.equal(方案.触屏表述表.瞄准.length >= 2, true);
  assert.deepEqual([...方案.瞄准模式列表], ['按住', '切换']);
  assert.deepEqual([...方案.瞄准按钮语义列表], ['点击切换', '长按按住', '混合']);
  assert.equal(参数.默认鼠标参数.瞄准模式, '按住');
  assert.equal(参数.默认触屏参数.瞄准按钮语义, '混合');
  assert.equal(Object.hasOwn(方案, '默认瞄准模式'), false, '默认值不得在共享层再存一份');
  assert.equal(Object.hasOwn(方案, '默认瞄准按钮语义'), false);
});

test('输入方案_作废视角键与交互候选门控不得在相机与室内入口复活', () => {
  const 相机 = 读源码('client/world/js/摄像机.js');
  const 室内 = 读源码('client/world/js/室内入口.js');
  const 意图源 = 读源码('client/input/意图.js');
  for (const [名, 源] of [['摄像机', 相机], ['室内入口', 室内], ['意图', 意图源]] as const) {
    assert.equal(源.includes('视角左转'), false, `${名} 不得再引用作废动作 视角左转`);
    assert.equal(源.includes('视角右转'), false, `${名} 不得再引用作废动作 视角右转`);
    assert.equal(源.includes('键位视角累加'), false, `${名} 不得再保留键位视角累加`);
    assert.equal(源.includes('交互候选'), false, `${名} 不得再保留交互候选门控`);
  }
  assert.equal(室内.includes('消耗视角增量'), false, '室内入口不得自己再消费一次视角');
  assert.equal(相机.includes('消耗室内视角'), false, '室内视角的旧独立入口必须删掉，只有跟随镜头循环消费视角');
  assert.equal(相机.match(/this\.消耗视角增量\s*\(/g)?.length, 1, '视角只能由 摄像机.update 的单一入口消费');
  const 键盘监听 = /addEventListener\s*\(\s*['"]keydown['"]\s*,\s*([^)]*)\)/g;
  assert.equal([...室内.matchAll(键盘监听)].length, 0, '室内入口不得再直挂键盘监听');
  const 相机监听 = [...相机.matchAll(键盘监听)].map((匹配) => 匹配[1].trim());
  assert.equal(相机监听.length, 1, '相机只允许一条键盘监听（切肩位），视角只吃鼠标/指针锁定/摇杆');
  assert.ok(相机监听[0].length > 0, '唯一键盘监听必须有处理函数');
  assert.ok(相机.includes("意图.是按下(事件, '切肩位')"), '唯一键盘监听必须服务于切肩位而非视角键');
});
