import test from 'node:test';
import assert from 'node:assert/strict';

const 方案 = await import('../../shared/domain/输入方案.js');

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
  assert.equal(方案.触屏提示表.length, 5);
  assert.equal(方案.手柄提示表.length, 6);
});
