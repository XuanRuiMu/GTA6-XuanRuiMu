import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const 存储 = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (键: string) => 存储.get(键) ?? null, setItem: (键: string, 值: string) => 存储.set(键, 值), clear: () => 存储.clear() } });
let 事件次数 = 0;
Object.defineProperty(globalThis, 'window', { configurable: true, value: { devicePixelRatio: 2, addEventListener() {}, dispatchEvent() { 事件次数++; } } });

const {
  画质输入,
  应用画质输入,
  应用画质档位,
  应用画质细项,
  应用运行期档位,
  默认画质档位,
  计算画质设置,
  帧率间隔,
  帧率选项,
  画质档位列表,
  探测画质档位
} = await import('../../client/ui/画质设置.js');
const { 日志实例 } = await import('../../shared/domain/日志.js');
const { 创建自适应画质 } = await import('../../client/world/js/自适应画质.js');
const { 同步控制器档位 } = await import('../../client/world/js/画质接线.js');

test('画质_默认档位按设备能力判定', () => {
  Object.defineProperty(globalThis, 'matchMedia', { configurable: true, value: () => ({ matches: true }) });
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { hardwareConcurrency: 4, gpu: { requestAdapter: async () => null } } });
  assert.equal(默认画质档位(), 'medium');
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { hardwareConcurrency: 2, gpu: { requestAdapter: async () => null } } });
  assert.equal(默认画质档位(), 'low');
  Object.defineProperty(globalThis, 'matchMedia', { configurable: true, value: () => ({ matches: false }) });
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { hardwareConcurrency: 8, gpu: { requestAdapter: async () => null } } });
  assert.equal(默认画质档位(), 'medium');
});

test('画质_网页环境不走高档，桌面客户端才走高档', async () => {
  Object.defineProperty(globalThis, 'matchMedia', { configurable: true, value: () => ({ matches: false }) });
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { hardwareConcurrency: 12, gpu: { requestAdapter: async () => ({ info: { vendor: 'NVIDIA', device: 'RTX 3050 Ti' } }) } }
  });
  Object.defineProperty(globalThis, '__GTA6桌面', { configurable: true, writable: true, value: undefined });
  assert.equal(默认画质档位(), 'medium');
  assert.equal((await 探测画质档位()).档位, 'medium');
  assert.equal((await 探测画质档位()).依据.是否桌面客户端, false);
  Object.defineProperty(globalThis, '__GTA6桌面', { configurable: true, writable: true, value: { 版本: '1.0.0' } });
  assert.equal(默认画质档位(), 'high');
  const 探测 = await 探测画质档位();
  assert.equal(探测.档位, 'high');
  assert.equal(探测.依据.是否桌面客户端, true);
  Object.defineProperty(globalThis, '__GTA6桌面', { configurable: true, writable: true, value: undefined });
});

test('画质_三档预设来自共享档位表', () => {
  assert.deepEqual(画质档位列表().map((项) => 项.档位), ['low', 'medium', 'high']);
  const 低 = 计算画质设置('low', 0, { 阴影: true, 反射: true, 环境光遮蔽: true, 泛光: true });
  const 中 = 计算画质设置('medium', 0, { 阴影: true, 反射: true, 环境光遮蔽: true, 泛光: true });
  const 高 = 计算画质设置('high', 0, { 阴影: true, 反射: true, 环境光遮蔽: true, 泛光: true });
  assert.equal(低.预设.渲染缩放, 0.65);
  assert.equal(中.预设.渲染缩放, 0.8);
  assert.equal(高.预设.渲染缩放, 1);
  assert.equal(低.预设.程序化贴图边长, 256);
  assert.equal(中.预设.程序化贴图边长, 512);
  assert.equal(高.预设.程序化贴图边长, 768);
  assert.ok(高.预设.后处理.反射分辨率 > 0 && 高.预设.后处理.反射分辨率 <= 1);
  assert.ok(高.预设.阴影贴图边长 <= 2048 && 高.预设.阴影范围米 <= 320);
  assert.ok(低.预设.行人上限 < 中.预设.行人上限 && 中.预设.行人上限 < 高.预设.行人上限);
  assert.ok(低.预设.车辆上限 < 中.预设.车辆上限 && 中.预设.车辆上限 < 高.预设.车辆上限);
  assert.ok(高.预设.视距米 > 中.预设.视距米 && 中.预设.视距米 > 低.预设.视距米);
  assert.equal(低.预设.后处理.环境光遮蔽, false);
  assert.ok(高.预设.后处理.抗锯齿采样 > 中.预设.后处理.抗锯齿采样);
});

test('画质_旧档位名迁移到三档', () => {
  assert.equal(计算画质设置('ultra', 0, { 阴影: true, 反射: true, 环境光遮蔽: true, 泛光: true }).档位, 'high');
  assert.equal(计算画质设置('离谱', 0, { 阴影: true, 反射: true, 环境光遮蔽: true, 泛光: true }).档位, 'medium');
});

test('画质_帧率间隔与非法值处理', () => {
  const 设置 = 计算画质设置('high', 30, { 阴影: false, 反射: false, 环境光遮蔽: false, 泛光: false });
  assert.equal(设置.帧间隔, 1000 / 30);
  assert.equal(设置.帧率上限, 30);
  assert.equal(计算画质设置('high', 77, { 阴影: true, 反射: true, 环境光遮蔽: true, 泛光: true }).帧率上限, 0);
  assert.equal(帧率间隔(0), 0);
  assert.equal(帧率间隔(240), 1000 / 240);
  assert.equal(帧率间隔(77), 0);
  assert.equal(帧率间隔(undefined), 0);
  assert.equal(计算画质设置('high', 0, { 阴影: true, 反射: true, 环境光遮蔽: true, 泛光: true }).帧间隔, 0);
  assert.ok(Number.isFinite(计算画质设置('high', 0, { 阴影: true, 反射: true, 环境光遮蔽: true, 泛光: true }).帧间隔));
  assert.deepEqual([...帧率选项], [0, 30, 60, 90, 120, 144, 165, 240]);
});

test('画质_应用输入写库派发事件与非法值拒绝', () => {
  事件次数 = 0;
  应用画质输入({ 档位: 'high', 帧率: 120, 开关: { 阴影: false, 反射: true, 环境光遮蔽: true, 泛光: false } });
  const 输入 = 画质输入();
  assert.equal(输入.档位, 'high');
  assert.equal(输入.帧率, 120);
  assert.equal(输入.开关.阴影, false);
  assert.equal(输入.开关.泛光, false);
  assert.equal(存储.get('leonida.quality'), 'high');
  assert.equal(存储.get('leonida.fps'), '120');
  assert.ok(事件次数 > 0);
  应用画质输入({ 档位: '离谱', 帧率: 77, 开关: { 阴影: true, 反射: true, 环境光遮蔽: true, 泛光: true } });
  assert.equal(画质输入().档位, 'high');
  assert.equal(画质输入().帧率, 120);
});

test('画质_一键档位恢复该档默认细项', () => {
  应用画质输入({ 档位: 'high', 帧率: 0, 开关: { 阴影: false, 反射: false, 环境光遮蔽: false, 泛光: false } });
  应用画质档位('low');
  const 输入 = 画质输入();
  assert.equal(输入.档位, 'low');
  assert.equal(输入.开关.阴影, true);
  assert.equal(输入.开关.反射, false);
  assert.equal(输入.开关.环境光遮蔽, false);
  assert.equal(输入.开关.泛光, false);
  应用画质档位('高');
  assert.equal(画质输入().档位, 'high');
  assert.equal(画质输入().开关.反射, true);
  assert.equal(画质输入().开关.环境光遮蔽, true);
  assert.equal(画质输入().开关.泛光, true);
});

test('画质_运行时探测按 GPU 字符串判定并只写一次日志', async () => {
  Object.defineProperty(globalThis, 'matchMedia', { configurable: true, value: () => ({ matches: false }) });
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      hardwareConcurrency: 16,
      gpu: { requestAdapter: async () => ({ info: { vendor: 'NVIDIA', architecture: 'Ada Lovelace', device: 'RTX 4070' } }) }
    }
  });
  const 结果 = await 探测画质档位();
  assert.equal(结果.档位, 'medium');
  assert.equal(结果.依据.是否WebGPU, true);
  assert.match(结果.依据.图形适配器, /RTX 4070/);
  const 条目 = 日志实例().条目({ 模块: '画质' });
  assert.ok(条目.length >= 1);
  assert.equal(条目[0].事件, '运行时档位探测');
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { hardwareConcurrency: 8, gpu: { requestAdapter: async () => ({ info: { vendor: 'Google', architecture: 'SwiftShader' } }) } }
  });
  assert.equal((await 探测画质档位()).档位, 'low');
});

test('画质_运动模糊开关进模型并按档位持久化', () => {
  const 输入 = 画质输入();
  assert.equal(typeof 输入.开关.运动模糊, 'boolean');
  assert.equal(计算画质设置('low', 0, { 阴影: true, 反射: true, 环境光遮蔽: true, 泛光: true }).开关.运动模糊, false, '低档预设关闭运动模糊');
  assert.equal(计算画质设置('high', 0, { 阴影: true, 反射: true, 环境光遮蔽: true, 泛光: true }).开关.运动模糊, true, '高档全开运动模糊');
  应用画质输入({ 档位: 'high', 帧率: 0, 开关: { 阴影: true, 反射: true, 环境光遮蔽: true, 泛光: true, 运动模糊: false } });
  assert.equal(画质输入().开关.运动模糊, false);
  assert.equal(存储.get('leonida.motion-blur'), '0');
  应用画质输入({ 档位: 'medium', 帧率: 0, 开关: { 阴影: true, 反射: true, 环境光遮蔽: true, 泛光: true, 运动模糊: true } });
  assert.equal(画质输入().开关.运动模糊, true);
  assert.equal(存储.get('leonida.motion-blur'), '1');
});

test('画质_后处理消费运动模糊开关', () => {
  const 后处理源码 = readFileSync(new URL('../../client/world/js/后处理.js', import.meta.url), 'utf8');
  assert.match(后处理源码, /设置运动模糊\(/);
  assert.match(后处理源码, /径向运动模糊节点\(/);
  assert.match(后处理源码, /设置运动模糊档\(/);
  assert.match(后处理源码, /偏航速度/);
  assert.match(后处理源码, /俯仰速度/);
  assert.match(后处理源码, /运动模糊档\.曝光秒/);
  assert.match(后处理源码, /运动模糊采样表 = Object\.freeze\(\{ low: 2, medium: 4, high: 运动模糊采样数 \}\)/, '运动模糊采样数必须随画质档降级');
  assert.match(后处理源码, /运动模糊档采样数 = 运动模糊采样表\[档位\]/, '切档必须真的改采样数，不能只存变量');
});

test('画质_自适应降档回写运行期档位真源', () => {
  应用画质档位('high');
  应用画质细项({ 自适应: true });
  assert.equal(画质输入().选择, 'auto');
  assert.equal(应用运行期档位('medium'), true);
  assert.equal(画质输入().档位, 'medium', '运行期档位必须回写设置真源');
  assert.equal(存储.get('leonida.quality.effective'), 'medium');
  assert.equal(存储.get('leonida.quality'), 'auto', '自动档存储的是档位选择，不是被改写的档位');
  assert.equal(画质输入().偏好档位, 'high', '自适应降档不得改写玩家选的基准档位');
  assert.equal(应用运行期档位('离谱'), false);
  assert.equal(画质输入().档位, 'medium');
  应用运行期档位('high');
  assert.equal(存储.get('leonida.quality.effective'), 'high');
});

test('画质_降档后设置页显示跟随当前有效档位', () => {
  const 设置源码 = readFileSync(new URL('../../client/ui/设置与引导.ts', import.meta.url), 'utf8');
  const 画面源码 = readFileSync(new URL('../../client/ui/界面/设置/设置页-画面.vue', import.meta.url), 'utf8');
  assert.match(画面源码, /状态\.画质\.选择/, '档位下拉必须读实时档位选择');
  assert.match(设置源码, /this\.刷新全部下拉\(\);/, '设置页打开时必须刷新下拉显示');
  assert.match(画面源码, /档位: 画质输入\(\)\.选择/, '面板提交必须实时读取档位真源');
  assert.ok(!/const 画质值 = 画质输入\(\)/.test(设置源码) && !/const 画质值 = 画质输入\(\)/.test(画面源码), '设置页不得在构建期快照画质状态');
  assert.ok(!/画质状态/.test(设置源码) && !/画质状态/.test(画面源码), '设置页不得缓存档位快照');
  应用画质档位('high');
  应用画质细项({ 自适应: true });
  应用运行期档位('medium');
  assert.equal(画质输入().档位, 'medium', '设置页读到的有效档位必须跟随自适应降档');
  assert.equal(画质输入().偏好档位, 'high');
  assert.equal(画质输入().选择, 'auto');
});

test('画质_用户未改档位时提交其它项不顶回自适应降档', () => {
  应用画质档位('high');
  应用画质细项({ 自适应: true });
  应用运行期档位('medium');
  const 选择 = 画质输入().选择;
  应用画质输入({ 档位: 选择, 帧率: 120, 开关: { 阴影: false, 反射: true, 环境光遮蔽: true, 泛光: true } });
  assert.equal(画质输入().档位, 'medium', '未改档位的提交不得把自适应降档结果顶回');
  assert.equal(画质输入().偏好档位, 'high');
  assert.equal(存储.get('leonida.quality.effective'), 'medium');
  assert.equal(画质输入().开关.阴影, false, '用户显式开关不得被档位回写抹掉');
});

test('画质_用户手动改档关闭自适应并锁定且三处一致', () => {
  应用画质档位('auto');
  应用运行期档位('medium');
  应用画质档位('low');
  assert.equal(画质输入().偏好档位, 'low');
  assert.equal(画质输入().档位, 'low');
  assert.equal(画质输入().自适应, false, '用户手动改档必须关闭自适应');
  assert.equal(存储.get('leonida.quality'), 'low');
  assert.equal(存储.get('leonida.quality.effective'), 'low');
  assert.equal(存储.get('leonida.adaptive'), '0');
});

test('画质_自适应路径不重建自适应控制器', () => {
  const 主入口源码 = readFileSync(new URL('../../client/world/js/主入口.js', import.meta.url), 'utf8');
  assert.match(主入口源码, /来源: '自适应'/);
  assert.match(主入口源码, /同步控制器档位\(画质自适应\?\.控制器, 预设\.档位, settings\.来源\)/, '实跑档位必须由自适应控制器持有');
  assert.equal((主入口源码.match(/建画质链路\(\)/g) ?? []).length, 1, '画质链路只能在初始化建一次，提交不得重建控制器');
  assert.ok(!/画质基线/.test(主入口源码), '画质基线已由自适应控制器取代，不得再出现第二套档位真源');
  assert.match(主入口源码, /colorGrade\.设置运动模糊\(开关\.运动模糊 !== false && 预设\.运动模糊\)/, '运动模糊必须同时受档位预设约束');
});

test('画质_面板提交不重建控制器也不覆盖自适应降档', () => {
  应用画质档位('high');
  应用画质细项({ 自适应: true });
  const 控制器 = 创建自适应画质({
    初始档位: 'high',
    应用档位: (状态: { 档位: string }) => { 应用运行期档位(状态.档位); }
  });
  for (let i = 0; i < 4000 && 控制器.档位 !== 'low'; i++) 控制器.记录帧(40);
  assert.equal(控制器.档位, 'low', '持续掉帧必须把控制器降到低档');
  assert.equal(画质输入().档位, 'low', '控制器档位必须回写设置真源');
  const 前 = 控制器.诊断();
  assert.ok(前.判定次数 > 0, '降档判定必须先发生');
  assert.ok(前.变更记录.length > 0, '降档必须留下变更记录');
  同步控制器档位(控制器, 控制器.档位, '用户');
  const 后 = 控制器.诊断();
  assert.equal(后.判定次数, 前.判定次数, '面板提交不得重建控制器（判定次数必须保留）');
  assert.deepEqual(后.变更记录, 前.变更记录, '面板提交不得重建控制器（变更记录必须保留）');
  assert.equal(后.冷却剩余毫秒, 前.冷却剩余毫秒, '面板提交不得重建控制器（冷却窗口必须保留）');
  应用画质输入({
    档位: 画质输入().选择,
    帧率: 120,
    开关: { 阴影: true, 反射: true, 环境光遮蔽: true, 泛光: true }
  });
  assert.equal(画质输入().档位, 'low', '面板提交不得把自适应降档顶回');
  assert.equal(控制器.档位, 'low', '面板提交不得改写控制器档位');
});

test('画质_降档后运动模糊随档位预设关闭', () => {
  应用画质档位('high');
  应用画质细项({ 自适应: true });
  assert.equal(画质输入().开关.运动模糊, true);
  assert.equal(画质输入().偏好开关.运动模糊, true);
  应用运行期档位('low');
  assert.equal(画质输入().开关.运动模糊, false, '低档预设必须关闭运动模糊');
  assert.equal(画质输入().偏好开关.运动模糊, true, '用户显式偏好不得被自适应改写');
  应用运行期档位('medium');
  assert.equal(画质输入().开关.运动模糊, true, '档位回升后运动模糊按用户偏好恢复');
  应用运行期档位('low');
  assert.equal(画质输入().开关.反射, false, '低档预设必须关闭反射');
  assert.equal(画质输入().偏好开关.反射, true, '用户显式偏好不得被自适应改写');
});

test('画质_手动改档与自适应降档语义三处一致', () => {
  应用画质档位('high');
  应用画质细项({ 自适应: true });
  assert.equal(画质输入().选择, 'auto');
  assert.equal(画质输入().偏好档位, 'high');
  assert.equal(画质输入().档位, 'high');
  assert.equal(画质输入().自适应, true);
  应用运行期档位('medium');
  assert.equal(画质输入().偏好档位, 'high', '自适应降档不得改写用户偏好');
  assert.equal(画质输入().档位, 'medium', '自适应降档改的是实跑档位');
  assert.equal(画质输入().自适应, true, '自适应降档不得关闭自适应');
  assert.equal(存储.get('leonida.quality'), 'auto');
  assert.equal(存储.get('leonida.quality.effective'), 'medium');
  应用画质档位('low');
  assert.equal(画质输入().偏好档位, 'low');
  assert.equal(画质输入().档位, 'low');
  assert.equal(画质输入().自适应, false, '手动改档必须关闭自适应');
  assert.equal(存储.get('leonida.quality'), 'low');
  assert.equal(存储.get('leonida.quality.effective'), 'low');
});

test('画质_分辨率施加点只剩场景pass一处', () => {
  const 主入口源码 = readFileSync(new URL('../../client/world/js/主入口.js', import.meta.url), 'utf8');
  const 场景施加 = 主入口源码.match(/scenePass\.setResolutionScale\(/g) ?? [];
  assert.equal(场景施加.length, 1, '场景分辨率施加点必须只剩一处');
  const 像素比 = 主入口源码.match(/renderer\.setPixelRatio\(/g) ?? [];
  assert.equal(像素比.length, 1, 'setPixelRatio 只能在初始化设置一次');
  const 起 = 主入口源码.indexOf('应用画质 = (settings');
  const 止 = 主入口源码.indexOf('globalThis.__game.quality = {');
  assert.ok(起 > 0 && 止 > 起, '必须能定位应用画质段');
  const 画质段 = 主入口源码.slice(起, 止);
  assert.ok(!画质段.includes('setPixelRatio'), '自适应路径不得再改像素比');
  assert.ok(!画质段.includes('renderer.setSize'), '自适应路径不得再重建画布');
  assert.ok(!画质段.includes('setResolutionScale'), '自适应路径不得绕过单一施加点');
  assert.match(画质段, /应用渲染缩放\(有效缩放\)/);
});
