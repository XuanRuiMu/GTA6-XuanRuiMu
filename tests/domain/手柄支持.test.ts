import test from 'node:test';
import assert from 'node:assert/strict';
import { 默认手柄映射, 归一化手柄映射, 检测冲突, 尝试绑定, 恢复默认映射, 按键名, 动作按键, 是否按下, 手柄动作列表 } from '../../client/ui/手柄映射.js';
import { 计算震动, 归一化震动设置, 默认震动设置, 开火震动, 撞击震动, 播放震动, 安装手柄震动, 震动强度表, 震动时长表 } from '../../client/ui/手柄震动.js';
import { 提示文本, 手柄提示表, 键盘提示表, 由事件判定设备, 安装输入设备切换 } from '../../client/ui/输入提示.js';

test('手柄映射_默认表覆盖九个动作且无冲突', () => {
  assert.equal(Object.keys(默认手柄映射).length, 手柄动作列表.length);
  assert.deepEqual(检测冲突(默认手柄映射), { 冲突按键: [], 动作: [] });
});

test('手柄映射_归一化丢掉越界与重复按键', () => {
  const 结果 = 归一化手柄映射({ 射击: 99, 瞄准: 7, 跳跃: -1, 上车: 2 });
  assert.equal(结果.射击, 默认手柄映射.射击);
  assert.notEqual(结果.瞄准, 7);
  assert.equal(结果.跳跃, 默认手柄映射.跳跃);
  assert.equal(结果.上车, 2);
  assert.deepEqual(检测冲突(结果), { 冲突按键: [], 动作: [] });
});

test('手柄映射_冲突按键被检测出来', () => {
  const 冲突表 = { ...默认手柄映射, 射击: 2 };
  const 冲突 = 检测冲突(冲突表);
  assert.deepEqual(冲突.冲突按键, [2]);
  assert.ok(冲突.动作.includes('射击') && 冲突.动作.includes('上车'));
});

test('手柄映射_绑定冲突被拒绝并指回占用者', () => {
  const 结果 = 尝试绑定(默认手柄映射, '射击', 默认手柄映射.上车);
  assert.equal(结果.成功, false);
  assert.equal(结果.冲突动作, '上车');
  assert.equal(结果.映射.射击, 默认手柄映射.射击);
});

test('手柄映射_绑定空闲键成功且不搅乱其它动作', () => {
  const 结果 = 尝试绑定(默认手柄映射, '手机', 1);
  assert.equal(结果.成功, true);
  assert.equal(结果.映射.手机, 1);
  assert.equal(结果.映射.射击, 默认手柄映射.射击);
});

test('手柄映射_恢复默认回到初始表', () => {
  const 改过 = { ...默认手柄映射, 射击: 1, 跳跃: 3 };
  const 默认 = 恢复默认映射();
  assert.deepEqual(默认, 默认手柄映射);
  assert.notDeepEqual(改过, 默认);
});

test('手柄映射_按键名与按下查询', () => {
  assert.equal(按键名(0), 'A');
  assert.equal(按键名(7), 'RT');
  assert.equal(按键名(15), '→');
  assert.equal(动作按键(默认手柄映射, '跳跃'), 0);
  const 按下 = new Array(16).fill(false);
  按下[默认手柄映射.跳跃] = true;
  assert.equal(是否按下(按下, 默认手柄映射, '跳跃'), true);
  assert.equal(是否按下(按下, 默认手柄映射, '射击'), false);
});

test('震动_按类型分级且倍率生效', () => {
  const 轻 = 计算震动('手枪开火', 默认震动设置);
  const 重 = 计算震动('霰弹枪开火', 默认震动设置);
  assert.ok(轻 && 重 && 重.强度 > 轻.强度);
  const 半 = 计算震动('霰弹枪开火', { 启用: true, 强度倍率: 0.5 });
  assert.ok(半 && Math.abs(半.强度 - 重.强度 / 2) < 1e-9);
  assert.equal(轻.时长, 震动时长表['手枪开火']);
});

test('震动_关闭后不再计算也不播放', () => {
  assert.equal(计算震动('被击中', { 启用: false, 强度倍率: 1 }), null);
  const 调用: unknown[] = [];
  const 执行器 = { playEffect: (...参数: unknown[]) => { 调用.push(参数); return Promise.resolve('ok'); } };
  assert.equal(播放震动(执行器, '被击中', { 启用: false, 强度倍率: 1 }), false);
  assert.equal(调用.length, 0);
});

test('震动_倍率为零时不触发', () => {
  assert.equal(计算震动('越野', { 启用: true, 强度倍率: 0 }), null);
});

test('震动_武器决定开火强度等级', () => {
  assert.equal(开火震动('shotgun'), '霰弹枪开火');
  assert.equal(开火震动('rifle'), '步枪开火');
  assert.equal(开火震动('smg'), '步枪开火');
  assert.equal(开火震动('pistol'), '手枪开火');
  assert.equal(开火震动(undefined), '手枪开火');
});

test('震动_撞击强度决定轻重', () => {
  assert.equal(撞击震动(0.9), '撞击重');
  assert.equal(撞击震动(0.2), '撞击轻');
  assert.equal(撞击震动(undefined), '撞击轻');
});

test('震动_播放把强度与时长交给执行器', () => {
  const 调用: Array<{ 类型: string; 参数: Record<string, number> }> = [];
  const 执行器 = { playEffect: (类型: string, 参数: Record<string, number>) => { 调用.push({ 类型, 参数 }); return Promise.resolve('ok'); } };
  assert.equal(播放震动(执行器, '撞击重', 默认震动设置), true);
  assert.equal(调用.length, 1);
  assert.equal(调用[0].类型, 'dual-rumble');
  assert.equal(调用[0].参数.duration, 震动时长表['撞击重']);
  assert.ok(Math.abs(调用[0].参数.strongMagnitude - 震动强度表['撞击重']) < 1e-9);
});

test('震动_事件订阅触发正确强度并可注销', () => {
  const 监听 = new Map<string, Array<(数据?: unknown) => void>>();
  const 目标 = {
    addEventListener: (类型: string, 函数: (数据?: unknown) => void) => { 监听.set(类型, [...(监听.get(类型) ?? []), 函数]); },
    removeEventListener: (类型: string, 函数: (数据?: unknown) => void) => { 监听.set(类型, (监听.get(类型) ?? []).filter(项 => 项 !== 函数)); }
  };
  const 强度: string[] = [];
  const 执行器 = {
    playEffect: (_类型: string, 参数: { strongMagnitude: number; duration: number }) => { 强度.push(`${参数.strongMagnitude.toFixed(2)}@${参数.duration}`); return Promise.resolve('ok'); }
  };
  const 注销 = 安装手柄震动(() => 执行器, () => ({ 启用: true, 强度倍率: 1 }), 目标);
  for (const 函数 of 监听.get('leonida:fire') ?? []) 函数({ detail: { weapon: 'shotgun' } });
  for (const 函数 of 监听.get('leonida:player-damaged') ?? []) 函数();
  for (const 函数 of 监听.get('leonida:vehicle-impact') ?? []) 函数({ detail: { 强度: 0.9 } });
  assert.equal(强度.length, 3);
  assert.ok(强度[0].startsWith(震动强度表['霰弹枪开火'].toFixed(2)));
  assert.ok(强度[1].startsWith(震动强度表['被击中'].toFixed(2)));
  assert.ok(强度[2].startsWith(震动强度表['撞击重'].toFixed(2)));
  注销();
  assert.equal((监听.get('leonida:fire') ?? []).length, 0);
  for (const 函数 of 监听.get('leonida:reload-complete') ?? []) 函数();
  assert.equal(强度.length, 3);
});

test('提示_键盘与手柄各有一套文案', () => {
  assert.equal(提示文本('跳跃', '键盘'), 键盘提示表()['跳跃']);
  assert.equal(提示文本('跳跃', '手柄'), 手柄提示表(默认手柄映射)['跳跃']);
  assert.equal(提示文本('换弹', '手柄'), 'Y');
  assert.equal(提示文本('未知动作', '键盘'), '');
});

test('提示_设备由事件判定', () => {
  assert.equal(由事件判定设备({ code: 'KeyW' }), '键盘');
  assert.equal(由事件判定设备({ gamepad: {} }), '手柄');
  assert.equal(由事件判定设备({ code: 'GamepadButton0' }), '手柄');
  assert.equal(由事件判定设备(null), null);
});

test('提示_切设备时立刻改写带动作标记的元素', () => {
  type 元素 = { dataset: Record<string, string>; textContent: string };
  const 元素表: 元素[] = [{ dataset: { 提示动作: '跳跃' }, textContent: '' }, { dataset: { 提示动作: '换弹' }, textContent: '' }];
  const 事件表 = new Map<string, Array<(事件: unknown) => void>>();
  const 假文档 = {
    body: { dataset: {} as Record<string, string> },
    addEventListener: (类型: string, 函数: (事件: unknown) => void) => { 事件表.set(类型, [...(事件表.get(类型) ?? []), 函数]); },
    removeEventListener: (类型: string, 函数: (事件: unknown) => void) => { 事件表.set(类型, (事件表.get(类型) ?? []).filter(项 => 项 !== 函数)); },
    querySelectorAll: () => 元素表
  };
  const 切换器 = 安装输入设备切换({ 文档: 假文档 as unknown as Document, 取映射: () => 默认手柄映射 });
  assert.equal(切换器.当前(), '键盘');
  assert.equal(元素表[0].textContent, 键盘提示表()['跳跃']);
  for (const 函数 of 事件表.get('keydown') ?? []) 函数({ code: 'Space' });
  assert.equal(切换器.当前(), '键盘');
  for (const 函数 of 事件表.get('keydown') ?? []) 函数({ code: 'GamepadButton0' });
  assert.equal(切换器.当前(), '手柄');
  assert.equal(元素表[0].textContent, 手柄提示表(默认手柄映射)['跳跃']);
  assert.equal(假文档.body.dataset.输入设备, '手柄');
  切换器.切换('键盘');
  assert.equal(元素表[1].textContent, 键盘提示表()['换弹']);
  切换器.销毁();
  assert.equal((事件表.get('keydown') ?? []).length, 0);
});

test('震动设置_归一化夹住倍率', () => {
  assert.equal(归一化震动设置({ 强度倍率: 9 }).强度倍率, 2);
  assert.equal(归一化震动设置({ 强度倍率: -1 }).强度倍率, 0);
  assert.equal(归一化震动设置({ 启用: false }).启用, false);
  assert.equal(归一化震动设置(null).启用, 默认震动设置.启用);
});
