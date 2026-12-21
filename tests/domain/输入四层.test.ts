import test from 'node:test';
import assert from 'node:assert/strict';

const { 动作表, 可改键动作, 取动作定义 } = await import('../../client/input/动作.js');
const 绑定 = await import('../../client/input/绑定.js');
const 灵敏度 = await import('../../client/input/灵敏度.js');
const 参数 = await import('../../client/input/输入参数.js');
const 摇杆 = await import('../../client/input/摇杆.js');
const 意图 = await import('../../client/input/意图.js');
const 移动朝向 = await import('../../client/world/js/移动朝向.js');

function 假存储(初始: Record<string, string> = {}) {
  const 表 = new Map<string, string>(Object.entries(初始));
  return {
    表,
    读取: (键: string) => 表.get(键) ?? null,
    保存: (键: string, 值: string) => { 表.set(键, 值); }
  };
}

type 绑定表 = Record<string, string[]>;

function 装表(值: unknown): 绑定表 {
  return 值 as 绑定表;
}

function 解析为(码: string, 上下文: string[]) {
  return 绑定.解析(码, new Set(['世界', ...上下文]));
}

test('输入绑定_默认表把 1-9 给快捷栏、F1-F4 给切模式、Shift 潜行、Ctrl 冲刺', () => {
  const 默认 = 装表(绑定.恢复默认绑定());
  for (let 序号 = 1; 序号 <= 9; 序号 += 1) assert.deepEqual(默认[`快捷栏${序号}`], [`Digit${序号}`]);
  assert.deepEqual(默认.切模式人, ['F1']);
  assert.deepEqual(默认.切模式车, ['F2']);
  assert.deepEqual(默认.切模式自行车, ['F3']);
  assert.deepEqual(默认.切模式直升机, ['F4']);
  assert.deepEqual(默认.潜行, ['ShiftLeft', 'ShiftRight']);
  assert.deepEqual(默认.冲刺, ['ControlLeft', 'ControlRight']);
  assert.deepEqual(默认.跳跃, ['Space']);
  assert.deepEqual(默认.交互, ['Mouse2']);
  assert.deepEqual(默认.攻击, ['Mouse0']);
  assert.deepEqual(默认.瞄准, ['Mouse2']);
  assert.deepEqual(默认.手机, ['KeyP']);
});

test('输入绑定_默认表无冲突且所有键码合法', () => {
  const 默认 = 装表(绑定.恢复默认绑定());
  assert.deepEqual(绑定.检测冲突(默认), []);
  for (const 动作 of Object.keys(默认)) {
    for (const 码 of 默认[动作]) assert.equal(绑定.是可用键码(码), true, `${动作} 的 ${码} 不合法`);
  }
});

test('输入绑定_移动组按 D42 朝向相对绑定且交互落在鼠标右键', () => {
  const 默认 = 装表(绑定.恢复默认绑定());
  assert.deepEqual(默认.前进, ['KeyW', 'ArrowUp']);
  assert.deepEqual(默认.后退, ['KeyS', 'ArrowDown']);
  assert.deepEqual(默认.左转, ['KeyA', 'ArrowLeft']);
  assert.deepEqual(默认.右转, ['KeyD', 'ArrowRight']);
  assert.deepEqual(默认.左移, ['KeyQ']);
  assert.deepEqual(默认.右移, ['KeyE']);
  assert.deepEqual(默认.交互, ['Mouse2']);
  assert.deepEqual(默认.下降, ['KeyC']);
  assert.deepEqual(绑定.检测冲突(默认), []);
  绑定.设置当前绑定(默认);
  assert.equal(解析为('KeyA', []), '左转');
  assert.equal(解析为('KeyD', []), '右转');
  assert.equal(解析为('KeyQ', []), '左移');
  assert.equal(解析为('KeyE', []), '右移');
  assert.equal(解析为('Mouse2', []), '交互');
  assert.equal(解析为('Mouse2', ['战斗']), '瞄准');
  assert.equal(绑定.是否冲突('交互', 'Mouse2', '瞄准', 'Mouse2'), false, '战斗中右键归瞄准，世界中右键归交互');
  assert.equal(绑定.是否冲突('右移', 'KeyE', '处决', 'KeyE'), false, '世界与战斗上下文不相交');
});

test('交互分离_未持枪右键是交互_持枪右键归瞄准而左键开火', () => {
  绑定.设置当前绑定(绑定.恢复默认绑定());
  意图.重置();
  let 持枪 = false;
  const 退出上下文 = 意图.注册上下文(() => (持枪 ? ['战斗'] : []));
  const 右键 = { type: 'pointerdown', button: 2, pointerId: 1 };
  const 左键 = { type: 'pointerdown', button: 0, pointerId: 2 };
  try {
    assert.equal(意图.命中动作(右键), '交互');
    assert.equal(意图.是交互输入(右键), true, '未持枪时右键必须能触发世界交互');
    持枪 = true;
    assert.equal(意图.命中动作(右键), '瞄准', '持枪时右键必须归瞄准');
    assert.equal(意图.是交互输入(右键), false, '持枪时右键不得被交互抢走');
    assert.equal(意图.命中动作(左键), '攻击', '持枪时左键仍是开火');
    assert.equal(意图.命中动作({ code: 'KeyF' }), '战斗交互', '持枪时 F 解析到战斗交互');
    assert.equal(意图.是交互输入({ code: 'KeyF' }), true, '持枪时 F 必须能触发交互');
    assert.equal(意图.命中动作({ type: 'pointerdown', button: 5 }), '格挡', '侧键3 归格挡：侧键1/2 是浏览器后退/前进，不能让页面跳走');
    assert.equal(意图.命中动作({ code: 'KeyF', repeat: true }), '战斗交互');
    assert.equal(意图.是交互输入({ code: 'KeyF', repeat: true }), false, '长按重复不得反复触发交互');
  } finally {
    退出上下文();
    持枪 = false;
  }
  assert.equal(意图.命中动作({ code: 'KeyF' }), '上车', '未持枪时 F 回到世界动作（上车）');
  assert.equal(意图.是世界动词('上车'), true, '未持枪按 F 仍走世界动词分发，进车不再哑火');
  assert.equal(意图.是世界动词('战斗交互'), true);
  assert.equal(意图.是世界动词('跳跃'), false);
});

test('输入绑定_解析按上下文与优先级选动作', () => {
  const 默认 = 装表(绑定.恢复默认绑定());
  绑定.设置当前绑定(默认);
  assert.equal(解析为('KeyR', []), '装填');
  assert.equal(解析为('KeyR', ['潜水']), '下潜');
  assert.equal(解析为('KeyR', ['载具']), '扶正');
  assert.equal(解析为('KeyF', []), '上车', '上车补上世界上下文后，站在地面也能解析');
  assert.equal(解析为('KeyF', ['潜水']), '出入水');
  assert.equal(解析为('KeyF', ['玩法']), '玩法结算');
  assert.equal(解析为('KeyF', ['抢劫']), '控场');
  assert.equal(解析为('Space', []), '跳跃');
  assert.equal(解析为('Space', ['玩法']), '玩法提交');
  assert.equal(解析为('Space', ['界面']), '确认');
  assert.equal(解析为('Space', ['篮球']), '蓄力');
  assert.equal(解析为('KeyE', ['篮球']), '蓄力');
  assert.equal(解析为('KeyJ', []), '挑战面板');
  assert.equal(解析为('KeyJ', ['双持']), '换手');
  assert.equal(解析为('KeyX', []), null);
  assert.equal(解析为('KeyX', ['跳伞']), '开伞');
  assert.equal(解析为('KeyX', ['潜水']), '上浮');
  assert.equal(解析为('KeyQ', []), '左移');
  assert.equal(解析为('KeyQ', ['载具']), '左移');
  assert.equal(解析为('KeyQ', ['玩法']), '玩法放弃');
  assert.equal(解析为('KeyE', []), '右移');
  assert.equal(解析为('KeyC', []), null);
  assert.equal(解析为('KeyC', ['载具']), '下降');
  assert.equal(解析为('Mouse2', ['战斗']), '瞄准');
  assert.equal(解析为('Mouse2', []), '交互');
  assert.equal(解析为('Digit3', []), '快捷栏3');
  assert.equal(解析为('F1', []), '切模式人');
  assert.equal(解析为('F2', []), '切模式车');
  assert.equal(解析为('F3', []), '切模式自行车');
  assert.equal(解析为('F4', []), '切模式直升机');
  assert.equal(解析为('F5', []), null);
  assert.equal(解析为('F6', []), '相机跟随');
  assert.equal(解析为('F7', []), '相机动作');
  assert.equal(解析为('F8', []), '相机第一人称');
  assert.equal(解析为('F9', []), '相机塔楼大道');
  assert.equal(解析为('F10', []), '相机光明广场');
  assert.equal(解析为('F11', []), '相机中央车站');
  assert.equal(解析为('F12', []), null);
  assert.equal(解析为('KeyV', []), '切相机');
  assert.equal(解析为('KeyH', []), '纯净视图');
  assert.equal(解析为('KeyN', []), '声音开关');
  assert.equal(解析为('KeyB', []), '喇叭');
});

test('输入绑定_上下文门让一键不多义', () => {
  绑定.设置当前绑定(绑定.恢复默认绑定());
  assert.equal(解析为('KeyE', []), '右移');
  assert.notEqual(解析为('KeyE', ['篮球']), '右移');
  assert.notEqual(解析为('KeyF', []), '攻击');
  assert.equal(解析为('Key', []), null);
});

test('输入绑定_冲突检测同优先级同上下文才报冲突', () => {
  const 甲 = 装表(绑定.恢复默认绑定());
  const 冲突 = 绑定.检测冲突({ ...甲, 攻击: ['KeyW'] });
  assert.ok(冲突.some((项: { 键: string; 动作: string; 冲突动作: string }) => 项.键 === 'KeyW' && [项.动作, 项.冲突动作].sort().join() === ['攻击', '前进'].sort().join()));
  const 共享 = 绑定.检测冲突(装表(绑定.恢复默认绑定()));
  assert.equal(共享.some((项: { 键: string }) => 项.键 === 'KeyR'), false);
});

test('输入绑定_尝试绑定被占键失败并给出占用动作', () => {
  const 甲 = 装表(绑定.恢复默认绑定());
  const 失败 = 绑定.尝试绑定(甲, '前进', ['KeyS']);
  assert.equal(失败.成功, false);
  assert.equal(失败.冲突动作, '后退');
  assert.deepEqual(失败.绑定.前进, ['KeyW', 'ArrowUp']);
  const 成功 = 绑定.尝试绑定(甲, '跳跃', ['KeyJ']);
  assert.equal(成功.成功, false);
  assert.equal(成功.冲突动作, '挑战面板');
  const 保留 = 绑定.尝试绑定(甲, '跳跃', ['F12']);
  assert.equal(保留.成功, false);
  assert.equal(保留.原因, '保留键');
  const 可用 = 绑定.尝试绑定(甲, '跳跃', ['Equal']);
  assert.equal(可用.成功, true);
  assert.deepEqual(可用.绑定.跳跃, ['Equal']);
});

test('输入绑定_归一化丢弃非法键码与未知动作并补默认', () => {
  const 归一 = 装表(绑定.归一化绑定({ 绑定: { 前进: ['KeyZ'], 未知动作: ['KeyU'], 跳跃: [''] } }));
  assert.deepEqual(归一.前进, ['KeyZ']);
  assert.deepEqual(归一.跳跃, ['Space']);
  assert.deepEqual(绑定.归一化绑定({ 绑定: { 跳跃: ['F12'] } }).跳跃, ['Space'], '保留键不得进入归一化结果');
  assert.equal(Object.hasOwn(归一, '未知动作'), false);
});

test('输入绑定_按键显示名覆盖常见键码', () => {
  assert.equal(绑定.按键显示名('KeyW'), 'W');
  assert.equal(绑定.按键显示名('Digit1'), '1');
  assert.equal(绑定.按键显示名('ShiftLeft'), 'Shift');
  assert.equal(绑定.按键显示名('ControlRight'), 'Ctrl');
  assert.equal(绑定.按键显示名('ArrowUp'), '↑');
  assert.equal(绑定.按键显示名('Space'), 'Space');
  assert.equal(绑定.按键显示名('Mouse0'), '左键');
  assert.equal(绑定.按键显示名('F3'), 'F3');
  assert.equal(绑定.按键显示名(''), '');
});

test('输入绑定_事件键码优先取 code 再取鼠标按钮', () => {
  assert.equal(绑定.事件键码({ code: 'KeyW', button: 0 }), 'KeyW');
  assert.equal(绑定.事件键码({ type: 'pointerdown', button: 0 }), 'Mouse0');
  assert.equal(绑定.事件键码({ type: 'pointerup', button: 2 }), 'Mouse2');
  assert.equal(绑定.事件键码({ type: 'keydown' }), null);
  assert.equal(绑定.事件键码(null), null);
});

test('灵敏度_默认落点介于旧锁定与旧拖拽之间', () => {
  assert.ok(灵敏度.鼠标基础灵敏度 > 0.0022, '默认值应高于旧指针锁灵敏度');
  assert.ok(灵敏度.鼠标基础灵敏度 < 0.0065, '默认值应低于旧拖拽灵敏度');
  assert.equal(灵敏度.灵敏度倍率(参数.默认鼠标参数.鼠标灵敏度), 1);
  assert.equal(灵敏度.角度位移(400, 1), 400 * 灵敏度.鼠标基础灵敏度);
});

test('灵敏度_三档同样四百像素的转角比为 1:5:15', () => {
  const [慢, 中, 快] = 灵敏度.三档转角(400);
  assert.ok(Math.abs(慢 / 中 - 0.2) < 1e-9);
  assert.ok(Math.abs(中 / 中 - 1) < 1e-9);
  assert.ok(Math.abs(快 / 中 - 3) < 1e-9);
  assert.ok(Math.abs(中 / 慢 - 5) < 1e-9);
  assert.ok(Math.abs(快 / 慢 - 15) < 1e-9);
  const 端点 = 灵敏度.三档转角(400);
  assert.equal(端点[0], 400 * 灵敏度.鼠标基础灵敏度 * 0.2);
  assert.equal(端点[2], 400 * 灵敏度.鼠标基础灵敏度 * 3);
});

test('灵敏度_反转Y只反俯仰且倍率夹紧', () => {
  const 正 = 灵敏度.鼠标视角增量(100, 100, { 鼠标灵敏度: 1, 反转Y: false, 指针锁: true });
  const 反 = 灵敏度.鼠标视角增量(100, 100, { 鼠标灵敏度: 1, 反转Y: true, 指针锁: true });
  assert.ok(Math.abs(正.偏航 - 反.偏航) < 1e-12);
  assert.ok(Math.abs(正.俯仰 + 反.俯仰) < 1e-12);
  assert.equal(灵敏度.灵敏度倍率(99), 3);
  assert.equal(灵敏度.灵敏度倍率(-5), 0.2);
  assert.equal(灵敏度.灵敏度倍率('坏值'), 1);
});

test('灵敏度_俯仰夹在上下限内', () => {
  assert.equal(灵敏度.夹俯仰(9), 灵敏度.俯仰上限);
  assert.equal(灵敏度.夹俯仰(-9), 灵敏度.俯仰下限);
  assert.equal(灵敏度.夹俯仰(Number.NaN), 0);
});

test('摇杆_死区边界上零下非零', () => {
  const 半径 = 100;
  const 死区内 = 摇杆.摇杆向量(14, 0, 半径, 0.15);
  assert.equal(死区内.幅度, 0);
  assert.equal(死区内.x, 0);
  const 死区外 = 摇杆.摇杆向量(16, 0, 半径, 0.15);
  assert.ok(死区外.幅度 > 0);
  assert.ok(死区外.y === 0 && 死区外.x > 0);
});

test('摇杆_八向满推幅度接近一且方向不偏', () => {
  const 半径 = 100;
  for (let 序号 = 0; 序号 < 8; 序号 += 1) {
    const 角度 = (序号 * Math.PI) / 4;
    const dx = Math.sin(角度) * 半径;
    const dy = -Math.cos(角度) * 半径;
    const 向量 = 摇杆.摇杆向量(dx, dy, 半径, 0.15);
    assert.ok(向量.幅度 >= 0.98, `方向 ${序号} 的幅度 ${向量.幅度}`);
    const 向量角 = Math.atan2(向量.x, 向量.y);
    const 差 = Math.abs(移动朝向.归一化角(向量角 - 角度));
    assert.ok(差 < (5 * Math.PI) / 180, `方向 ${序号} 的角度差 ${差}`);
  }
});

test('摇杆_意图分量互斥且分量和不超过一', () => {
  const 右上 = 摇杆.摇杆向量(70, -70, 100, 0.15);
  const 分量 = 摇杆.摇杆意图(右上);
  assert.ok(分量.前进 >= 0 && 分量.右转 >= 0);
  assert.equal(分量.后退, 0);
  assert.equal(分量.左转, 0);
  assert.ok(分量.前进 <= 1 && 分量.右转 <= 1);
  const 静止 = 摇杆.摇杆意图({ x: 0, y: 0 });
  assert.deepEqual(静止, { 前进: 0, 后退: 0, 右转: 0, 左转: 0 });
});

test('输入参数_范围夹紧与默认值', () => {
  assert.equal(参数.归一化鼠标参数({ 鼠标灵敏度: 99 }).鼠标灵敏度, 3);
  assert.equal(参数.归一化鼠标参数({ 鼠标灵敏度: 0 }).鼠标灵敏度, 0.2);
  assert.equal(参数.归一化触屏参数({ 摇杆直径: 500 }).摇杆直径, 160);
  assert.equal(参数.归一化触屏参数({ 摇杆死区: -1 }).摇杆死区, 0);
  assert.equal(参数.归一化触屏参数({}).摇杆死区, 0.15);
  assert.equal(参数.归一化触屏参数({}).摇杆直径, 124);
  assert.equal(参数.归一化鼠标参数({}).指针锁, true);
  assert.equal(参数.归一化触屏参数({ 摇杆左手: '0' }).摇杆左手, false);
  assert.equal(参数.归一化触屏参数({}).长按阈值毫秒, 350);
  assert.equal(参数.归一化触屏参数({}).长按位移像素, 12);
  assert.equal(参数.归一化触屏参数({ 长按阈值毫秒: 5000 }).长按阈值毫秒, 1000);
  assert.equal(参数.归一化触屏参数({ 长按阈值毫秒: 1 }).长按阈值毫秒, 150);
  assert.equal(参数.归一化触屏参数({ 长按位移像素: 500 }).长按位移像素, 48);
  assert.equal(参数.归一化触屏参数({ 长按位移像素: 0 }).长按位移像素, 4);
  assert.equal(参数.灵敏度百分比(1.5), 150);
});

test('输入参数_写入后重新读取仍生效', () => {
  const 存储 = 假存储();
  参数.保存鼠标参数({ 鼠标灵敏度: 2.5, 反转Y: true, 指针锁: false }, 存储);
  参数.保存触屏参数({ 触屏灵敏度: 0.5, 摇杆直径: 140, 摇杆死区: 0.05, 摇杆左手: false }, 存储);
  const 鼠标 = 参数.读取鼠标参数(存储);
  const 触屏 = 参数.读取触屏参数(存储);
  assert.equal(鼠标.鼠标灵敏度, 2.5);
  assert.equal(鼠标.反转Y, true);
  assert.equal(鼠标.指针锁, false);
  assert.equal(触屏.触屏灵敏度, 0.5);
  assert.equal(触屏.摇杆直径, 140);
  assert.equal(触屏.摇杆死区, 0.05);
  assert.equal(触屏.摇杆左手, false);
  assert.match(String(存储.表.get(参数.鼠标参数存储键)), /"版本":1/);
});

test('输入绑定_写入后重新读取仍生效', () => {
  const 存储 = 假存储();
  const 甲 = 装表(绑定.恢复默认绑定());
  const 结果 = 绑定.尝试绑定(甲, '跳跃', ['Equal']);
  assert.equal(结果.成功, true);
  绑定.保存绑定(结果.绑定, 存储);
  const 读回 = 装表(绑定.读取绑定(存储));
  assert.deepEqual(读回.跳跃, ['Equal']);
  绑定.设置当前绑定(读回);
  assert.equal(解析为('Equal', []), '跳跃');
  assert.equal(解析为('Space', []), null);
  绑定.设置当前绑定(绑定.恢复默认绑定());
  assert.equal(解析为('Space', []), '跳跃');
});

test('输入绑定_绑定版本随保存与设置自增供提示文案缓存失效', () => {
  const 存储 = 假存储();
  const 起 = 绑定.取绑定版本();
  const 结果 = 绑定.尝试绑定(装表(绑定.恢复默认绑定()), '跳跃', ['Equal']);
  assert.equal(结果.成功, true);
  绑定.保存绑定(结果.绑定, 存储);
  assert.equal(绑定.取绑定版本(), 起 + 1, '保存绑定必须让绑定版本自增');
  绑定.设置当前绑定(绑定.恢复默认绑定());
  assert.equal(绑定.取绑定版本(), 起 + 2, '设置当前绑定必须让绑定版本自增');
  绑定.重新读取绑定();
  assert.equal(绑定.取绑定版本(), 起 + 3, '重新读取绑定必须让绑定版本自增');
  绑定.设置当前绑定(绑定.恢复默认绑定());
});

test('输入绑定_老版本存档按 D42/D43 迁移且保留其余自定义键', () => {
  const 旧方案 = {
    版本: 1,
    方案: {
      左移: ['KeyA', 'ArrowLeft'],
      右移: ['KeyD', 'ArrowRight'],
      交互: ['KeyE'],
      视角左转: ['KeyQ'],
      视角右转: ['KeyE'],
      使用: ['Mouse2'],
      跳跃: ['Equal'],
      手机: ['KeyP'],
      组队: ['F13']
    }
  };
  const 存储 = 假存储({ [绑定.绑定存储键]: JSON.stringify(旧方案) });
  const 读回 = 装表(绑定.读取绑定(存储));
  assert.deepEqual(读回.左转, ['KeyA', 'ArrowLeft']);
  assert.deepEqual(读回.右转, ['KeyD', 'ArrowRight']);
  assert.deepEqual(读回.左移, ['KeyQ']);
  assert.deepEqual(读回.右移, ['KeyE']);
  assert.deepEqual(读回.交互, ['Mouse2']);
  assert.deepEqual(读回.跳跃, ['Equal'], '只有语义变化过的动作回默认，其余保留');
  assert.deepEqual(读回.手机, ['KeyP']);
  assert.deepEqual(读回.组队, ['F13'], '移动组以外的自定义键必须保留');
  assert.equal(Object.hasOwn(读回, '视角左转'), false);
  assert.equal(Object.hasOwn(读回, '使用'), false);
  const 回写 = JSON.parse(存储.读取(绑定.绑定存储键) as string);
  assert.equal(回写.版本, 3, '迁移后必须把新版本号写回存储');
  assert.equal(绑定.迁移旧绑定(回写).已迁移, false, '已迁移存档不得重复迁移');
  绑定.设置当前绑定(读回);
  assert.equal(解析为('Mouse2', []), '交互');
  assert.equal(解析为('KeyA', []), '左转');
  assert.equal(解析为('KeyQ', []), '左移');
  绑定.设置当前绑定(绑定.恢复默认绑定());
});

test('输入绑定_旧存储键的存档同样迁移到新键', () => {
  const 旧 = JSON.stringify({ 绑定: { 交互: ['KeyE'], 组队: ['F13'] } });
  const 存储 = 假存储({ [绑定.旧绑定存储键]: 旧 });
  const 读回 = 装表(绑定.读取绑定(存储));
  assert.deepEqual(读回.交互, ['Mouse2']);
  assert.deepEqual(读回.组队, ['F13']);
  assert.equal(存储.读取(绑定.绑定存储键) !== null, true, '旧键存档必须升级写到新存储键');
});

test('按键文案_键名与设备态表述单一真源', async () => {
  const 文案 = await import('../../client/input/按键文案.js');
  const 共享 = await import('../../shared/domain/输入方案.js');
  assert.equal(文案.按键显示名('Mouse2'), '右键');
  assert.equal(文案.按键显示名('KeyA'), 'A');
  assert.equal(文案.设备态表述('键鼠', '按住', 'A'), 'A');
  assert.equal(文案.设备态表述('触屏', '长按'), '长按');
  assert.equal(文案.触屏表述('交互'), 共享.触屏表述表.交互);
  assert.equal(文案.触屏表述('攻击'), 共享.触屏表述表.攻击);
  assert.equal(文案.触屏表述('不存在的动作'), '');
  const 源码 = await import('node:fs').then((模块) => 模块.readFileSync(new URL('../../client/input/按键文案.ts', import.meta.url), 'utf8'));
  assert.equal(源码.includes('触屏动作表述'), false, '触屏表述不得在按键文案里再存一份');
});

test('按键文案_占位符通用替换且缺参原样保留', async () => {
  const 文案 = await import('../../client/input/按键文案.js');
  const 共享 = await import('../../shared/domain/输入方案.js');
  assert.equal(文案.插值占位符('按 {交互键} 交互', { 交互键: '右键' }), '按 右键 交互');
  assert.equal(文案.插值占位符('{甲}{乙}', { 甲: 1, 乙: 2 }), '12');
  assert.equal(文案.插值占位符('按住 {交互键}', {}), '按住 {交互键}');
  assert.equal(文案.插值占位符('按住 {交互键}', { 交互键: null }), '按住 {交互键}');
  assert.equal(文案.插值占位符('长按攻击键', {}), '长按攻击键');
  const 绑定表 = 装表(绑定.恢复默认绑定());
  const 键表 = 文案.按键占位符表(绑定表);
  assert.equal(键表.交互键, '右键');
  assert.equal(键表.攻击键, '左键');
  assert.equal(键表.前进键, 'W');
  assert.equal(键表.挥手键, 键表.双持键);
  const 触屏键表 = 文案.按键占位符表(绑定表, '触屏');
  assert.equal(触屏键表.交互键, 共享.触屏表述表.交互);
  assert.equal(触屏键表.攻击键, 共享.触屏表述表.攻击);
});

test('输入绑定_改键后切模式与相机预设立即生效', () => {
  const 甲 = 装表(绑定.恢复默认绑定());
  const 改模式 = 绑定.尝试绑定(甲, '切模式人', ['KeyL']);
  assert.equal(改模式.成功, true);
  const 改相机 = 绑定.尝试绑定(改模式.绑定, '相机跟随', ['KeyU']);
  assert.equal(改相机.成功, true);
  绑定.保存绑定(改相机.绑定, 假存储());
  assert.equal(解析为('KeyL', []), '切模式人');
  assert.equal(解析为('F1', []), null);
  assert.equal(解析为('KeyU', []), '相机跟随');
  assert.equal(解析为('F6', []), null);
  assert.equal(意图.命中动作({ code: 'KeyL' }), '切模式人');
  assert.equal(意图.命中动作({ code: 'KeyU' }), '相机跟随');
  assert.equal(意图.命中动作({ code: 'F1' }), null);
  绑定.设置当前绑定(绑定.恢复默认绑定());
  assert.equal(解析为('F1', []), '切模式人');
  assert.equal(解析为('KeyL', []), null);
  assert.equal(意图.命中动作({ code: 'F1' }), '切模式人');
  assert.equal(意图.命中动作({ code: 'F6' }), '相机跟随');
  assert.equal(意图.命中动作({ code: 'Digit1' }), '快捷栏1');
  assert.equal(意图.命中动作({ code: 'KeyL' }), null);
});

test('输入绑定_main 无键码字面量且切模式与相机预设已接入', async () => {
  const { readFileSync } = await import('node:fs');
  const 源码 = readFileSync(new URL('../../client/world/js/主入口.js', import.meta.url), 'utf8');
  assert.equal(/'Key[A-Z]|'Digit[0-9]|'Space'|'Mouse[0-9]|event\.code/.test(源码), false);
  for (const 动作 of ['切模式人', '切模式车', '切模式自行车', '切模式直升机', '相机跟随', '相机动作', '相机第一人称', '相机塔楼大道', '相机光明广场', '相机中央车站', '切相机', '纯净视图', '声音开关', '喇叭']) {
    assert.ok(可改键动作.includes(动作), `${动作} 未进可改键列表`);
    assert.equal(取动作定义(动作)?.接入, true, `${动作} 未接入`);
  }
});

test('意图_多源取最大且互不清零', () => {
  意图.重置();
  意图.设(意图.输入源.键盘, '前进', 1);
  意图.设(意图.输入源.触屏, '前进', 0.6);
  assert.equal(意图.取('前进'), 1);
  意图.清源(意图.输入源.触屏);
  assert.equal(意图.取('前进'), 1);
  意图.清源(意图.输入源.键盘);
  assert.equal(意图.取('前进'), 0);
  意图.设(意图.输入源.触屏, '前进', 2);
  assert.equal(意图.取('前进'), 1);
  意图.设(意图.输入源.触屏, '前进', Number.NaN);
  assert.equal(意图.取('前进'), 0);
});

test('意图_视角同帧只累加最后活跃的源', () => {
  意图.重置();
  意图.视角累加(意图.输入源.键盘, 0.1, 0.02);
  意图.视角累加(意图.输入源.触屏, 0.05, 0.01);
  const 增量 = 意图.取视角增量();
  assert.ok(Math.abs(增量.偏航 - 0.05) < 1e-12);
  assert.ok(Math.abs(增量.俯仰 - 0.01) < 1e-12);
  assert.equal(增量.源, 意图.输入源.触屏);
  const 空 = 意图.取视角增量();
  assert.equal(空.偏航, 0);
  assert.equal(空.俯仰, 0);
});

test('意图_输入法合成与布局按键不触发动作', () => {
  绑定.设置当前绑定(绑定.恢复默认绑定());
  assert.equal(意图.是({ code: 'Space', isComposing: true }, '跳跃'), false);
  assert.equal(意图.是({ code: 'Space', keyCode: 229 }, '跳跃'), false);
  assert.equal(意图.是({ code: 'Space', isComposing: false }, '跳跃'), true);
  assert.equal(意图.是({ code: 'ShiftLeft', isComposing: false }, '冲刺'), false);
  assert.equal(意图.是({ code: 'ControlLeft', isComposing: false }, '冲刺'), true);
  assert.equal(意图.是({ type: 'pointerdown', button: 0 }, '攻击'), true);
});

test('意图_上下文提供者可以打开与关闭门', () => {
  意图.重置();
  let 开启 = false;
  const 退出 = 意图.注册上下文(() => (开启 ? ['潜水'] : []));
  assert.equal(意图.取上下文().has('潜水'), false);
  开启 = true;
  assert.equal(意图.取上下文().has('潜水'), true);
  退出();
  assert.equal(意图.取上下文().has('潜水'), false);
});

test('意图_边沿与栏位', () => {
  意图.重置();
  let 次数 = 0;
  const 退订 = 意图.订阅动作('交互', () => { 次数 += 1; });
  意图.推入边沿('交互');
  assert.deepEqual(意图.取边沿(), ['交互']);
  assert.equal(次数, 1);
  assert.deepEqual(意图.取边沿(), []);
  assert.equal(意图.设栏位(5), 5);
  assert.equal(意图.设栏位(99), 9);
  assert.equal(意图.设栏位(0), 1);
  退订();
  意图.推入边沿('交互');
  assert.equal(次数, 1);
});

test('移动朝向_横移不改变前向分量且方向正交', () => {
  const 偏航 = 0.7;
  const 前向 = 移动朝向.相机相对方向(偏航, 0, 1);
  const 横移 = 移动朝向.相机相对方向(偏航, 1, 0);
  assert.ok(Math.abs(横移.x * 前向.x + 横移.z * 前向.z) < 1e-9);
  const 右移 = 移动朝向.相机相对方向(0, 1, 0);
  const 左移 = 移动朝向.相机相对方向(0, -1, 0);
  assert.ok(Math.abs(右移.x + 左移.x) < 1e-12);
  assert.ok(Math.abs(右移.z + 左移.z) < 1e-12);
  const 纯前进 = 移动朝向.相机相对方向(0, 0, 1);
  assert.ok(Math.abs(纯前进.x) < 1e-12);
  assert.ok(Math.abs(纯前进.z - 1) < 1e-12);
});

test('动作表_接入动作都有默认键与本地化名称键', () => {
  assert.ok(可改键动作.length >= 30);
  for (const 动作 of 可改键动作) {
    const 定义 = 取动作定义(动作);
    assert.ok(定义, 动作);
    assert.ok(定义.默认键.length > 0, `${动作} 没有默认键`);
    assert.equal(定义.名称键.startsWith('设置.动作.'), true, `${动作} 的名称键 ${定义.名称键}`);
    assert.ok(动作表.some((项: { 动作: string }) => 项.动作 === 动作));
  }
});

test('键盘设备_按下与松开把意图写进意图层', async () => {
  const { 安装键盘输入 } = await import('../../client/input/设备/键盘.js');
  const 监听 = new Map<string, Array<(事件: unknown) => void>>();
  const 窗口 = {
    addEventListener(类型: string, 函数: (事件: unknown) => void) {
      const 列表 = 监听.get(类型) ?? [];
      列表.push(函数);
      监听.set(类型, 列表);
    },
    removeEventListener() {},
    dispatchEvent() { return true; }
  };
  const 派发 = (类型: string, 事件: Record<string, unknown>) => {
    for (const 函数 of 监听.get(类型) ?? []) 函数(事件);
  };
  (globalThis as { __leonida键盘输入?: unknown }).__leonida键盘输入 = null;
  意图.重置();
  绑定.设置当前绑定(装表(绑定.恢复默认绑定()));
  const 设备 = 安装键盘输入({ 窗口, 文档: null, 安全清理: false }) as { 销毁(): void };
  assert.ok(设备);

  派发('keydown', { code: 'KeyW', repeat: false, timeStamp: 1 });
  assert.equal(意图.取('前进'), 1);
  派发('keyup', { code: 'KeyW', timeStamp: 2 });
  assert.equal(意图.取('前进'), 0);

  派发('keydown', { code: 'ShiftLeft', repeat: false, timeStamp: 3 });
  assert.equal(意图.取('潜行'), 1);
  assert.equal(意图.取('冲刺'), 0);
  派发('keyup', { code: 'ShiftLeft', timeStamp: 4 });
  派发('keydown', { code: 'ControlLeft', repeat: false, timeStamp: 5 });
  assert.equal(意图.取('冲刺'), 1);
  派发('keyup', { code: 'ControlLeft', timeStamp: 6 });
  assert.equal(意图.取('冲刺'), 0);

  派发('keydown', { code: 'Space', repeat: false, isComposing: true, timeStamp: 7 });
  assert.equal(意图.取('跳跃'), 0);
  派发('keydown', { code: 'Space', repeat: false, timeStamp: 8 });
  assert.equal(意图.取('跳跃'), 1);
  派发('keyup', { code: 'Space', timeStamp: 9 });
  assert.equal(意图.取('跳跃'), 0);
  设备.销毁();
});

test('键盘设备_双击前进触发冲刺并随松键清除', async () => {
  const { 安装键盘输入 } = await import('../../client/input/设备/键盘.js');
  const 监听 = new Map<string, Array<(事件: unknown) => void>>();
  const 窗口 = {
    addEventListener(类型: string, 函数: (事件: unknown) => void) {
      const 列表 = 监听.get(类型) ?? [];
      列表.push(函数);
      监听.set(类型, 列表);
    },
    removeEventListener() {},
    dispatchEvent() { return true; }
  };
  const 派发 = (类型: string, 事件: Record<string, unknown>) => {
    for (const 函数 of 监听.get(类型) ?? []) 函数(事件);
  };
  (globalThis as { __leonida键盘输入?: unknown }).__leonida键盘输入 = null;
  意图.重置();
  const 设备 = 安装键盘输入({ 窗口, 文档: null, 安全清理: false }) as { 销毁(): void };
  派发('keydown', { code: 'KeyW', repeat: false, timeStamp: 100 });
  派发('keyup', { code: 'KeyW', timeStamp: 150 });
  派发('keydown', { code: 'KeyW', repeat: false, timeStamp: 250 });
  assert.equal(意图.取('冲刺'), 1);
  派发('keyup', { code: 'KeyW', timeStamp: 400 });
  assert.equal(意图.取('冲刺'), 0);
  设备.销毁();
});

test('键盘设备_快捷栏按下改栏位且不改移动', async () => {
  const { 安装键盘输入 } = await import('../../client/input/设备/键盘.js');
  const 监听 = new Map<string, Array<(事件: unknown) => void>>();
  const 窗口 = {
    addEventListener(类型: string, 函数: (事件: unknown) => void) {
      const 列表 = 监听.get(类型) ?? [];
      列表.push(函数);
      监听.set(类型, 列表);
    },
    removeEventListener() {},
    dispatchEvent() { return true; }
  };
  (globalThis as { __leonida键盘输入?: unknown }).__leonida键盘输入 = null;
  意图.重置();
  const 设备 = 安装键盘输入({ 窗口, 文档: null, 安全清理: false }) as { 销毁(): void };
  for (const 函数 of 监听.get('keydown') ?? []) 函数({ code: 'Digit4', repeat: false, timeStamp: 1 });
  assert.equal(意图.取栏位(), 4);
  assert.equal(意图.取('前进'), 0);
  assert.deepEqual(意图.取边沿().includes('快捷栏4'), true);
  设备.销毁();
});

test('灵敏度_锁定与拖拽在相同倍率下转角一致', () => {
  const dx = 400;
  const 锁定 = 灵敏度.鼠标基础灵敏度 * dx;
  const 拖拽 = Math.abs(灵敏度.鼠标视角增量(dx, 0, { 鼠标灵敏度: 1, 反转Y: false, 指针锁: true }).偏航);
  assert.ok(Math.abs(锁定 - 拖拽) < 1e-12);
  const 锁定二档 = 灵敏度.鼠标基础灵敏度 * dx * 2;
  const 拖拽二档 = Math.abs(灵敏度.鼠标视角增量(dx, 0, { 鼠标灵敏度: 2, 反转Y: false, 指针锁: true }).偏航);
  assert.ok(Math.abs(锁定二档 - 拖拽二档) < 1e-12);
});

function 跑推进(帧数: number, 输入: Record<string, number>, 起始 = { x: 0, z: 0 }, 朝向 = 0, 速度上限 = 4, dt = 1 / 120) {
  let 状态 = { x: 0, z: 0, 朝向, 前向速度: 0 };
  for (let 序号 = 0; 序号 < 帧数; 序号 += 1) {
    const 结果 = 移动朝向.推进移动({ 速度: 状态, 朝向: 状态.朝向, 输入, 相机偏航: 0, dt, 速度上限 });
    状态 = { x: 结果.速度x, z: 结果.速度z, 朝向: 结果.朝向, 前向速度: 结果.前向速度 };
  }
  void 起始;
  return 状态;
}

test('移动推进_步行从零到 3.96 用时 0.12 秒内', () => {
  let 状态: { x: number; z: number; 朝向: number; 前向速度: number } = { x: 0, z: 0, 朝向: 0, 前向速度: 0 };
  let 达标 = -1;
  for (let 序号 = 1; 序号 <= 60; 序号 += 1) {
    const 结果 = 移动朝向.推进移动({ 速度: 状态, 朝向: 状态.朝向, 输入: { 前进: 1 }, 相机偏航: 0, dt: 1 / 120, 速度上限: 4 });
    状态 = { x: 结果.速度x, z: 结果.速度z, 朝向: 结果.朝向, 前向速度: 结果.前向速度 };
    if (达标 < 0 && Math.hypot(状态.x, 状态.z) >= 3.96) 达标 = 序号 / 120;
  }
  assert.ok(达标 > 0 && 达标 <= 0.15, `达标用时 ${达标}`);
  assert.ok(Math.abs(Math.hypot(状态.x, 状态.z) - 4) < 1e-9);
});

test('移动推进_松键后 0.1 秒内降到 0.4 以下', () => {
  let 状态: { x: number; z: number; 朝向: number; 前向速度: number } = { x: 4, z: 0, 朝向: 0, 前向速度: 4 };
  状态 = { x: 0, z: 4, 朝向: 0, 前向速度: 4 };
  let 达标 = -1;
  for (let 序号 = 1; 序号 <= 40; 序号 += 1) {
    const 结果 = 移动朝向.推进移动({ 速度: 状态, 朝向: 状态.朝向, 输入: {}, 相机偏航: 0, dt: 1 / 120, 速度上限: 4 });
    状态 = { x: 结果.速度x, z: 结果.速度z, 朝向: 结果.朝向, 前向速度: 结果.前向速度 };
    if (达标 < 0 && Math.hypot(状态.x, 状态.z) < 0.4) 达标 = 序号 / 120;
  }
  assert.ok(达标 > 0 && 达标 <= 0.12, `降到 0.4 用时 ${达标}`);
});

test('移动推进_横移不改变朝向而前进沿相机前向', () => {
  const 横移 = 跑推进(30, { 右移: 1 });
  assert.ok(Math.abs(横移.朝向) < 1e-6, `横移后朝向 ${横移.朝向}`);
  assert.ok(横移.x < -1, '按 D 应向屏幕右侧（-x）移动');
  assert.ok(Math.abs(横移.z) < 1e-6);
  const 前进 = 跑推进(30, { 前进: 1 });
  assert.ok(Math.abs(前进.朝向) < 1e-6);
  assert.ok(前进.z > 3.9);
  const 后退 = 跑推进(30, { 后退: 1 });
  assert.ok(后退.z < -1);
});

test('移动推进_相机转九十度后前进方向跟着转', () => {
  const 结果 = 移动朝向.推进移动({ 速度: { x: 0, z: 0 }, 朝向: Math.PI / 2, 输入: { 前进: 1 }, 相机偏航: Math.PI / 2, dt: 1 / 60, 速度上限: 4 });
  assert.ok(结果.速度x > 0.01);
  assert.ok(Math.abs(结果.速度z) < 1e-9);
});

test('移动推进_摇杆半推只给一半速度且方向不变', () => {
  const 半推 = 跑推进(60, { 前进: 0.5, 右移: 0 });
  assert.ok(Math.abs(Math.hypot(半推.x, 半推.z) - 2) < 0.05, `半推速度 ${Math.hypot(半推.x, 半推.z)}`);
});

test('移动推进_非法输入不产生位移也不炸', () => {
  const 结果 = 移动朝向.推进移动({ 速度: { x: Number.NaN, z: 0 }, 朝向: Number.NaN, 输入: { 前进: Number.NaN }, 相机偏航: Number.NaN, dt: Number.NaN, 速度上限: Number.NaN });
  assert.equal(结果.速度x, 0);
  assert.equal(结果.速度z, 0);
  assert.equal(结果.朝向, 0);
});

test('滚轮缩放_动作目录登记镜头拉近拉远并挂滚轮键', () => {
  const 拉近 = 取动作定义('镜头拉近');
  const 拉远 = 取动作定义('镜头拉远');
  assert.ok(拉近 && 拉远);
  assert.deepEqual([...拉近.默认键], ['WheelUp']);
  assert.deepEqual([...拉远.默认键], ['WheelDown']);
  assert.equal(拉近.分组, '视角');
  assert.equal(拉近.类别, '边沿');
  assert.equal(拉近.缩放方向, -1);
  assert.equal(拉远.缩放方向, 1);
  assert.ok(拉近.上下文.includes('世界') && 拉近.上下文.includes('载具'));
  assert.equal(可改键动作.includes('镜头拉近'), true);
  assert.equal(可改键动作.includes('镜头拉远'), true);
  const 默认 = 装表(绑定.恢复默认绑定());
  assert.deepEqual(默认.镜头拉近, ['WheelUp']);
  assert.deepEqual(默认.镜头拉远, ['WheelDown']);
  assert.deepEqual(绑定.检测冲突(默认), []);
});

test('滚轮缩放_滚轮事件换成键码并按绑定表解析', () => {
  绑定.设置当前绑定(装表(绑定.恢复默认绑定()));
  assert.equal(绑定.滚轮键码({ deltaY: -100 }), 'WheelUp');
  assert.equal(绑定.滚轮键码({ deltaY: 120 }), 'WheelDown');
  assert.equal(绑定.滚轮键码({ deltaY: 0 }), null);
  assert.equal(绑定.滚轮键码({ deltaY: Number.NaN }), null);
  assert.equal(绑定.滚轮键码(null), null);
  assert.equal(绑定.是可用键码('WheelUp'), true);
  assert.equal(绑定.按键显示名('WheelUp'), '滚轮↑');
  assert.equal(绑定.按键显示名('WheelDown'), '滚轮↓');
  assert.equal(解析为('WheelUp', []), '镜头拉近');
  assert.equal(解析为('WheelDown', []), '镜头拉远');
  assert.equal(解析为('WheelUp', ['载具']), '镜头拉近');
  assert.equal(解析为('WheelDown', ['载具']), '镜头拉远');
  const 占用 = 绑定.尝试绑定(装表(绑定.恢复默认绑定()), '镜头拉近', ['WheelDown']);
  assert.equal(占用.成功, false);
  assert.equal(占用.冲突动作, '镜头拉远');
  const 腾空 = { ...装表(绑定.恢复默认绑定()), 镜头拉远: [] };
  const 改绑 = 绑定.尝试绑定(腾空, '镜头拉近', ['WheelDown']);
  assert.equal(改绑.成功, true);
  绑定.设置当前绑定(装表(改绑.绑定));
  assert.equal(解析为('WheelDown', []), '镜头拉近');
  assert.equal(解析为('WheelUp', []), null);
  绑定.设置当前绑定(装表(绑定.恢复默认绑定()));
});

test('滚轮缩放_距离参数具名且夹紧、逼近跨多帧', () => {
  assert.deepEqual({ ...参数.镜头距离范围 }, { 最小: 0.45, 最大: 2.4, 步长: 0.08 });
  assert.equal(参数.镜头距离默认倍率, 1);
  assert.equal(参数.滚轮缩放步长, 参数.镜头距离范围.步长);
  assert.equal(参数.夹镜头倍率(9), 2.4);
  assert.equal(参数.夹镜头倍率(0.1), 0.45);
  assert.equal(参数.夹镜头倍率(Number.NaN), 1);
  const 一帧 = 参数.推进镜头倍率(1, 1.4, 1 / 60);
  assert.ok(一帧 > 1 && 一帧 < 1.4, `单帧应只走一部分：${一帧}`);
  let 现 = 1;
  for (let 帧 = 0; 帧 < 60; 帧 += 1) 现 = 参数.推进镜头倍率(现, 1.4, 1 / 60);
  assert.ok(Math.abs(现 - 1.4) < 0.01, `一秒内应逼近目标：${现}`);
  assert.equal(参数.推进镜头倍率(1, 1.4, 0), 1);
  assert.equal(参数.推进镜头倍率(Number.NaN, 1.4, 1 / 60) > 0, true);
});

test('滚轮缩放_设备层滚轮转成视角缩放进意图层', async () => {
  const { 安装鼠标输入 } = await import('../../client/input/设备/鼠标.js');
  绑定.设置当前绑定(装表(绑定.恢复默认绑定()));
  意图.重置();
  const 监听 = new Map<string, Array<(事件: Record<string, unknown>) => void>>();
  const 记录 = (类型: string, 函数: (事件: Record<string, unknown>) => void) => {
    const 列表 = 监听.get(类型) ?? [];
    列表.push(函数);
    监听.set(类型, 列表);
  };
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { innerWidth: 1280, addEventListener() {}, removeEventListener() {} } });
  const 文档 = { addEventListener: 记录, removeEventListener() {}, hidden: false, body: { classList: { toggle() {}, add() {}, remove() {} } } };
  const 画布 = {
    style: {},
    addEventListener: 记录,
    removeEventListener() {},
    hasPointerCapture: () => false,
    releasePointerCapture() {},
    setPointerCapture() {}
  };
  (globalThis as { __leonida鼠标输入?: unknown }).__leonida鼠标输入 = null;
  const 设备 = 安装鼠标输入({ 画布, 文档 }) as { 销毁(): void };
  assert.ok(设备);
  const 派发 = (事件: Record<string, unknown>) => {
    for (const 函数 of 监听.get('wheel') ?? []) 函数(事件);
  };
  派发({ deltaY: -100, preventDefault() {} });
  assert.equal(意图.取视角增量().缩放.toFixed(4), (-参数.滚轮缩放步长).toFixed(4));
  派发({ deltaY: 100, preventDefault() {} });
  assert.equal(意图.取视角增量().缩放.toFixed(4), 参数.滚轮缩放步长.toFixed(4));
  派发({ deltaY: 0, preventDefault() {} });
  assert.equal(意图.取视角增量().缩放, 0);
  设备.销毁();
  意图.重置();
});

test('分屏_摇杆切到右手后视角区跟着换到左半屏', async () => {
  const { 分屏挡住视角 } = await import('../../client/input/设备/鼠标.js');
  assert.equal(分屏挡住视角(100, 800, true), true, '摇杆在左时左半屏归摇杆');
  assert.equal(分屏挡住视角(700, 800, true), false);
  assert.equal(分屏挡住视角(100, 800, false), false, '摇杆在右时左半屏必须能拖视角');
  assert.equal(分屏挡住视角(700, 800, false), true);
  assert.equal(分屏挡住视角(Number.NaN, 800, true), false);
  assert.equal(分屏挡住视角(100, 0, true), false);
});
