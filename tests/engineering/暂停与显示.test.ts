import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const 项目根 = fileURLToPath(new URL('../../', import.meta.url));
const 存储 = new Map<string, string>();
const 存储接口 = {
  getItem: (键: string) => 存储.get(键) ?? null,
  setItem: (键: string, 值: string) => { 存储.set(键, String(值)); },
  removeItem: (键: string) => { 存储.delete(键); },
  clear: () => 存储.clear()
};
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: 存储接口 });
Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: 存储接口 });

type 监听函数 = (事件: unknown) => void;
function 建事件器() {
  const 表 = new Map<string, Set<监听函数>>();
  return {
    表,
    addEventListener(类型: string, 函数: 监听函数) {
      if (!表.has(类型)) 表.set(类型, new Set());
      表.get(类型)!.add(函数);
    },
    removeEventListener(类型: string, 函数: 监听函数) {
      表.get(类型)?.delete(函数);
    },
    dispatchEvent(事件: { type?: string }) {
      for (const 函数 of [...(表.get(String(事件?.type)) ?? [])]) 函数(事件);
      return true;
    }
  };
}
const 窗口器 = 建事件器();
Object.defineProperty(globalThis, 'window', { configurable: true, value: 窗口器 });
const 文档器 = 建事件器();
Object.defineProperty(globalThis, 'document', {
  configurable: true,
  value: {
    hidden: false,
    addEventListener: 文档器.addEventListener,
    removeEventListener: 文档器.removeEventListener,
    dispatchEvent: 文档器.dispatchEvent
  }
});

const {
  暂停方向偏移, 暂停状态键, 重开可用项
} = await import('../../client/ui/暂停菜单.js');
const {
  暂停页签定义, 下一个暂停页签, 游戏存档项定义, 游戏任务项定义,
  不可存档原因键, 最近完成任务, 任务完成度百分比
} = await import('../../shared/domain/暂停菜单结构.js');
const {
  失败选项表, 死亡选项表, 可见死亡选项, 检查点进度文本, 失败原因键,
  覆盖层仍有效, 读覆盖层, 写覆盖层, 清覆盖层, 覆盖层存储键
} = await import('../../client/ui/任务失败界面.js');
const { 槽位命名文本, 槽位摘要文本 } = await import('../../client/ui/存档界面.js');
const {
  归一化距离单位, 归一化雷达形状, 读取距离单位, 读取雷达形状,
  保存距离单位, 保存雷达形状, 派发显示设置, 高度读数文本,
  武器显示条件, 武器名称键, 武器名称
} = await import('../../client/ui/游戏HUD.js');
const { 计算应关闭面板 } = await import('../../client/ui/设置与引导.js');
const { 绑定输入安全清理, 保存失焦释放, 读取失焦释放, 应清理失焦 } = await import('../../client/world/js/输入设置.js');
const {
  地图类别定义, 归一化筛选, 切换筛选, 设置全部筛选, 保存筛选, 读取筛选, 兴趣点可见, 启用类别列表
} = await import('../../client/world/js/地图筛选.js');
const { 地图兴趣点列表, 类别兴趣点计数 } = await import('../../client/world/js/地图兴趣点.js');
const 中文表: Record<string, string> = (await import('../../client/locales/zh-CN.js')).文本 as unknown as Record<string, string>;
const { 犯罪项定义 } = await import('../../shared/domain/犯罪记录.js');
const 英文表: Record<string, string> = (await import('../../client/locales/en-US.js')).文本 as unknown as Record<string, string>;

const 页面 = readFileSync(`${项目根}index.html`, 'utf8');
const 暂停面板 = readFileSync(`${项目根}client/ui/界面/暂停/暂停面板.vue`, 'utf8');
const 角色档案 = readFileSync(`${项目根}client/ui/界面/暂停/角色档案.vue`, 'utf8');
const 存档槽 = readFileSync(`${项目根}client/ui/界面/暂停/存档槽.vue`, 'utf8');
const 暂停源码 = readFileSync(`${项目根}client/ui/暂停菜单.ts`, 'utf8');
const 地图源码 = readFileSync(`${项目根}client/world/js/世界地图.js`, 'utf8');
const 手柄源码 = readFileSync(`${项目根}client/world/js/手柄控制.js`, 'utf8');
const 样式 = readFileSync(`${项目根}client/ui/实机HUD.css`, 'utf8');
const 文案已备 = (键: string): boolean =>
  typeof 中文表[键] === 'string' && 中文表[键].trim().length > 0 && 中文表[键].trim() !== 键
  && typeof 英文表[键] === 'string' && 英文表[键].trim().length > 0 && 英文表[键].trim() !== 键;

test('暂停页签_地图游戏商店帮助摄影棚设置六页签与页面容器', () => {
  assert.deepEqual(暂停页签定义.map(定义 => 定义.编号), ['地图', '游戏', '商店', '帮助', '摄影棚', '设置']);
  assert.deepEqual(暂停页签定义.map(定义 => 定义.按钮id), ['pause-tab-map', 'pause-tab-game', 'pause-tab-store', 'pause-tab-help', 'pause-tab-photo', 'pause-tab-settings']);
  assert.deepEqual(暂停页签定义.map(定义 => 定义.页面id), ['pause-page-地图', 'pause-page-游戏', 'pause-page-商店', 'pause-page-帮助', 'pause-page-摄影棚', 'pause-page-设置']);
  assert.deepEqual(暂停页签定义.map(定义 => 定义.图标id), ['i-map', 'i-flag', 'i-bag', 'i-chat', 'i-camera', 'i-gear']);
  for (const 定义 of 暂停页签定义) {
    assert.ok(暂停面板.includes(`id="${定义.按钮id}"`), `页面缺少按钮：${定义.按钮id}`);
    assert.ok(暂停面板.includes(`id="${定义.页面id}"`), `页面缺少容器：${定义.页面id}`);
    assert.ok(暂停面板.includes(`:aria-controls="'${定义.页面id}'"`), `按钮缺少 aria-controls：${定义.按钮id}`);
    assert.ok(暂停面板.includes(`aria-labelledby="${定义.按钮id}"`), `页面缺少 aria-labelledby：${定义.页面id}`);
    assert.ok(暂停面板.includes(`href="#${定义.图标id}"`), `页签缺少图标位：${定义.图标id}`);
    assert.ok(文案已备(定义.标题键), `文案缺 ${定义.标题键}`);
    assert.equal(暂停源码.includes('渲染联机'), false, '暂停菜单不得再渲染联机页');
  }
  const 标签栏 = 暂停面板.slice(暂停面板.indexOf('id="pause-tabs"'), 暂停面板.indexOf('class="pause-body"'));
  assert.equal((标签栏.match(/role="tab"/g) ?? []).length, 6, '页签行必须只有 6 个');
  assert.equal((暂停面板.match(/class="pause-tab"/g) ?? []).length, 6, '页面不得残留第 7 个页签按钮');
  assert.equal(暂停面板.includes('pause-page-联机'), false, '联机页容器必须删除');
  assert.equal(暂停面板.includes('id="pause-main-menu"'), false, '平铺主菜单必须删除');
  for (const 残留 of ['#pause-page-任务', 'id="pause-page-存档"', 'id="pause-page-统计"', 'id="pause-page-设置" data-旧', "编号: '存档'"]) {
    assert.equal(暂停源码.includes(残留) || 暂停面板.includes(残留), false, `残留死页签：${残留}`);
  }
  assert.ok(样式.includes('text-transform: uppercase'));
  assert.ok(样式.includes('.pause-tab-icon'), '页签图标位要有样式');
});

test('暂停页签_方向键循环与HomeEnd边界', () => {
  assert.equal(下一个暂停页签('地图', 1), '游戏');
  assert.equal(下一个暂停页签('设置', 1), '地图');
  assert.equal(下一个暂停页签('地图', -1), '设置');
  assert.equal(下一个暂停页签('地图', 2), '商店');
  assert.equal(下一个暂停页签('未知', 1), '游戏');
  assert.equal(下一个暂停页签('游戏', 0), '游戏');
  assert.equal(下一个暂停页签('帮助', '坏值'), '帮助');
  assert.equal(下一个暂停页签('地图', 6), '地图');
  assert.equal(暂停方向偏移('ArrowRight'), 1);
  assert.equal(暂停方向偏移('ArrowDown'), 1);
  assert.equal(暂停方向偏移('ArrowLeft'), -1);
  assert.equal(暂停方向偏移('ArrowUp'), -1);
  assert.equal(暂停方向偏移('KeyA'), 0);
  assert.equal(暂停状态键('active'), '任务.进行中');
  assert.equal(暂停状态键('completed'), '任务.已完成');
  assert.equal(暂停状态键('available'), '任务.接取');
  assert.equal(暂停状态键(undefined), '任务.接取');
});

test('游戏分区_官方三项存档与任务中三项操作齐全', () => {
  assert.deepEqual(游戏存档项定义.map(定义 => 定义.编号), ['保存游戏', '加载游戏', '新游戏']);
  assert.deepEqual(游戏存档项定义.map(定义 => 定义.按钮id), ['pause-save-game', 'pause-load-game', 'pause-new-game']);
  assert.deepEqual(游戏任务项定义.map(定义 => 定义.编号), ['重试检查点', '重启任务', '放弃任务']);
  for (const 定义 of [...游戏存档项定义, ...游戏任务项定义]) {
    assert.ok(暂停面板.includes(`id="${定义.按钮id}"`) || 存档槽.includes(`id="${定义.按钮id}"`), `页面缺少游戏项：${定义.按钮id}`);
    assert.ok(文案已备(定义.标题键), `缺少双语：${定义.标题键}`);
  }
  for (const 定义 of 游戏存档项定义) assert.ok(文案已备(定义.说明键), `缺少双语：${定义.说明键}`);
  const 游戏页 = 暂停面板.slice(暂停面板.indexOf('id="pause-page-游戏"'), 暂停面板.indexOf('id="pause-page-商店"')) + 存档槽;
  assert.equal((游戏页.match(/data-存档项="/g) ?? []).length, 3, 'Game 分区必须恰好 3 项');
  assert.equal(游戏页.includes('id="pause-save-slots"'), true, '存档位必须落在游戏页');
  assert.ok(暂停源码.includes('this.挂载存档页()'));
  assert.ok(暂停源码.includes("import { 挂载退出确认 } from './退出游戏.js'"), '退出入口走统一退出模块');
  assert.equal(暂停源码.includes("if (编号 === '退出')"), false, '退出入口不能被存档项直接触发，必须二次确认');
  assert.ok(暂停源码.includes('aria-disabled'));
});

test('存档闸门_五项不可存档条件按原版优先级提示', () => {
  assert.equal(不可存档原因键({ 通缉等级: 0, 追捕中: false, 任务进行中: false, 战斗中: false, 移动中: false, 作弊: false }), null);
  assert.equal(不可存档原因键({ 通缉等级: 3 }), '存档.不可存.通缉');
  assert.equal(不可存档原因键({ 追捕中: true }), '存档.不可存.通缉');
  assert.equal(不可存档原因键({ 任务进行中: true }), '存档.不可存.任务中');
  assert.equal(不可存档原因键({ 战斗中: true }), '存档.不可存.战斗中');
  assert.equal(不可存档原因键({ 移动中: true }), '存档.不可存.移动中');
  assert.equal(不可存档原因键({ 作弊: true }), '存档.不可存.作弊');
  assert.equal(不可存档原因键({ 通缉等级: 2, 任务进行中: true, 战斗中: true }), '存档.不可存.通缉', '通缉优先级最高');
  assert.equal(不可存档原因键(null), null);
  for (const 键 of ['存档.不可存.通缉', '存档.不可存.任务中', '存档.不可存.战斗中', '存档.不可存.移动中', '存档.不可存.作弊', '存档.可存档']) {
    assert.ok(文案已备(键), `缺少双语：${键}`);
  }
  assert.ok(暂停源码.includes('存档闸门状态()'), '暂停菜单必须从世界快照推导闸门状态');
  assert.ok(暂停源码.includes('作弊: false'), '本项目没有作弊系统，作弊闸门不得误报');
  assert.ok(暂停源码.includes('getActiveEntity'), '移动中要读本地速度');
});

test('槽位命名_最近完成任务加完成度而不是序号时间戳', () => {
  const 任务 = [
    { id: 'm1', 名称: '初来乍到', 章节: 1, 章内顺序: 1 },
    { id: 'm2', 名称: '晴空', 章节: 2, 章内顺序: 3 },
    { id: 'm3', 名称: '回家', 章节: 2, 章内顺序: 1 },
    { id: 'm4', 名称: '未做', 章节: 3, 章内顺序: 1 }
  ];
  const 进度 = { m1: 2, m2: 2, m3: 2, m4: 1 };
  assert.deepEqual(最近完成任务(任务, 进度), { id: 'm2', 名称: '晴空', 章节: 2 });
  assert.equal(任务完成度百分比(任务, 进度), 75);
  assert.equal(最近完成任务(任务, {}), null);
  assert.equal(任务完成度百分比(任务, {}), 0);
  assert.equal(任务完成度百分比([], {}), null);
  assert.equal(最近完成任务('坏值', '坏值'), null);
  const 名 = 槽位命名文本('晴空', 75);
  assert.ok(名.includes('晴空'), '槽位名必须带最近完成任务');
  assert.ok(名.includes('75%'), '槽位名必须带完成度');
  assert.equal(名.includes('存档位'), false, '槽位名不得退回序号占位');
  assert.equal(/\d{1,2}:\d{2}/.test(名), false, '槽位名不得出现时间戳');
  assert.ok(槽位命名文本('', 12).includes('12%'));
  assert.equal(槽位摘要文本({ 名称: '', 完成度: null, 空: true, 已读取: true }), 中文表['存档.空位']);
  assert.equal(槽位摘要文本({ 名称: '', 完成度: null, 空: false, 已读取: false }), 中文表['存档.槽位待读取']);
  for (const 键 of ['存档.槽位命名', '存档.槽位命名无任务', '存档.空位', '存档.空位提示', '存档.槽位待读取', '存档.槽位待读取提示', '存档.命名规则']) {
    assert.ok(文案已备(键), `缺少双语：${键}`);
  }
});

test('任务失败与死亡_重试检查点跳过检查点两条去路', () => {
  assert.deepEqual(失败选项表.map(项 => 项.编号), ['重试任务', '跳过检查点', '退出任务']);
  assert.equal(失败选项表[0].文本键, '失败.重试检查点', '失败页第一项必须是重试检查点');
  assert.deepEqual(死亡选项表.map(项 => 项.编号), ['重试任务', '跳过检查点', '复活']);
  assert.deepEqual(可见死亡选项({ 任务id: 'm2', 可跳过: true }), ['重试任务', '跳过检查点', '复活'], '任务中死亡必须同时给重试与跳过');
  assert.deepEqual(可见死亡选项({ 任务id: 'm2', 可跳过: false }), ['重试任务', '复活'], '不可跳过时只给重试');
  assert.deepEqual(可见死亡选项({}), ['复活'], '没有任务失败时只留复活');
  assert.deepEqual(可见死亡选项(null), ['复活']);
  const 死亡界面 = readFileSync(`${项目根}client/ui/界面/死亡/死亡界面.vue`, 'utf8');
  const 页面死亡 = 死亡界面.slice(死亡界面.indexOf('id="death-screen"'));
  for (const id of ['death-actions', 'death-retry', 'death-skip', 'respawn-button']) {
    assert.ok(页面死亡.includes(`id="${id}"`), `WASTED 画面缺少 ${id}`);
  }
  assert.ok(暂停源码 !== undefined);
  const 失败源码 = readFileSync(`${项目根}client/ui/任务失败界面.ts`, 'utf8');
  assert.ok(失败源码.includes("'leonida:mission-failure-action'"), '去路必须走统一失败动作');
  assert.ok(失败源码.includes("发送动作('player:respawn')"), 'WASTED 两条去路都先复活再继续');
  assert.ok(样式.includes('.death-card .death-actions'), 'WASTED 动作区要有样式');
  for (const 键 of ['失败.重试检查点', '失败.跳过检查点', '失败.检查点进度', '失败.死亡按键提示']) {
    assert.ok(文案已备(键), `缺少双语：${键}`);
  }
});

test('世界侧自拟任务死亡事件_三个字段齐全且可跳过与实际一致', () => {
  const 房间源码 = readFileSync(`${项目根}server/world/世界房间.ts`, 'utf8');
  const 自拟段 = 房间源码.slice(
    房间源码.indexOf("if (!instance || !definition || instance.status !== 'active' || !definition.失败条件?.死亡失败) return;"),
    房间源码.indexOf("if (!instance || !definition || instance.status !== 'active' || !definition.失败条件?.死亡失败) return;") + 420
  );
  assert.ok(自拟段.includes("type: 'mission:failed'"), '自拟任务死亡必须发 mission:failed');
  assert.ok(自拟段.includes('检查点:'), '缺少检查点字段，UI 的检查点行会永远显示 1');
  assert.ok(自拟段.includes('失败次数:'), '缺少失败次数字段');
  assert.ok(/可跳过:\s*false/.test(自拟段), '自拟任务不支持跳过检查点，必须显式给 false');
  const 跳过段 = 房间源码.slice(房间源码.indexOf('private 跳过任务检查点'), 房间源码.indexOf('private 跳过任务检查点') + 900);
  assert.ok(跳过段.includes('恢复原生任务'), '跳过检查点只支持原生任务');
  assert.equal(/自拟任务定义表|恢复任务\(/.test(跳过段), false, '自拟任务无法跳过 → 事件里 可跳过 必须是 false，两边口径一致');
  assert.ok(失败原因键('death') === '失败.原因.死亡', 'UI 侧要认英文原因码');
});

test('任务失败页_检查点进度节点存在且文案随失败次数变化', () => {
  const 任务失败 = readFileSync(`${项目根}client/ui/界面/死亡/任务失败.vue`, 'utf8');
  assert.ok(任务失败.includes('id="mission-failed-progress"'), '任务失败.vue 必须有检查点进度节点，否则 任务失败界面 写的是空气');
  const 第一次 = 检查点进度文本({ 检查点: 0, 失败次数: 1 });
  const 第二次 = 检查点进度文本({ 检查点: 2, 失败次数: 3 });
  assert.notEqual(第一次, 第二次, '检查点与失败次数变化时文案必须跟着变');
  assert.ok(第一次.includes('1') && 第一次.includes('1 次'));
  assert.ok(第二次.includes('3') && 第二次.includes('3 次'));
  assert.equal(检查点进度文本(null), 检查点进度文本({}), '缺详情时不得抛错也不得乱填');
  const 失败源码 = readFileSync(`${项目根}client/ui/任务失败界面.ts`, 'utf8');
  assert.ok(失败源码.includes("document.getElementById('mission-failed-progress')"), '脚本要写进那个节点');
  assert.ok(样式.includes('.mission-failed-progress'));
});

test('任务失败原因_服务端中文码与自拟任务英文码都要认', () => {
  assert.equal(失败原因键('死亡'), '失败.原因.死亡');
  assert.equal(失败原因键('death'), '失败.原因.死亡', '自拟任务死亡发的是 reason=death');
  assert.equal(失败原因键('Death'), '失败.原因.死亡');
  assert.equal(失败原因键('超时'), '失败.原因.超时');
  assert.equal(失败原因键('timeout'), '失败.原因.超时');
  assert.equal(失败原因键('条件'), '失败.原因.条件');
  assert.equal(失败原因键(undefined), '失败.原因.条件');
  assert.equal(失败原因键('police'), '失败.原因.条件');
  assert.ok(文案已备(失败原因键('death')), '死亡原因文案双语齐全');
});

test('任务失败状态_刷新后可重建且过期自动失效', () => {
  const 存储 = new Map<string, string>();
  const 接口 = {
    getItem: (键: string) => 存储.get(键) ?? null,
    setItem: (键: string, 值: string) => { 存储.set(键, 值); },
    removeItem: (键: string) => { 存储.delete(键); }
  };
  const 现在 = 1_000_000;
  写覆盖层(接口, { 种类: '死亡', 详情: { 任务id: 'm2', 任务名: '晴空', 原因: '死亡', 可跳过: true, 检查点: 2 }, 时间: 现在 - 10_000 });
  const 读回 = 读覆盖层(接口, 现在);
  assert.ok(读回);
  assert.equal(读回?.种类, '死亡');
  assert.equal(读回?.详情.任务id, 'm2');
  assert.equal(读回?.详情.可跳过, true);
  assert.equal(覆盖层仍有效({ 种类: '失败', 详情: {}, 时间: 现在 - 6 * 60 * 1000 }, 现在), false, '超过窗口必须失效');
  assert.equal(覆盖层仍有效({ 种类: '失败', 详情: {}, 时间: 现在 + 1000 }, 现在), false, '未来时间戳必须失效');
  assert.equal(覆盖层仍有效(null, 现在), false);
  assert.equal(读覆盖层(接口, 现在 + 6 * 60 * 1000), null);
  清覆盖层(接口);
  assert.equal(存储.has(覆盖层存储键), false);
  存储.set(覆盖层存储键, '坏值');
  assert.equal(读覆盖层(接口, 现在), null);
  const 失败源码 = readFileSync(`${项目根}client/ui/任务失败界面.ts`, 'utf8');
  assert.ok(失败源码.includes('this.尝试重建()'), '启动时必须尝试重建覆盖层态');
  assert.ok(失败源码.includes('重建窗口毫秒'));
});

test('游戏任务项_重开按钮跟随任务状态启停', () => {
  assert.deepEqual(重开可用项(null), { 重试检查点: false, 重启任务: false, 放弃任务: false });
  assert.deepEqual(重开可用项([]), { 重试检查点: false, 重启任务: false, 放弃任务: false });
  assert.deepEqual(重开可用项([{ status: 'available' }, { status: 'completed' }]), { 重试检查点: false, 重启任务: false, 放弃任务: false });
  assert.deepEqual(重开可用项([{ status: 'failed' }]), { 重试检查点: true, 重启任务: false, 放弃任务: true });
  assert.deepEqual(重开可用项([{ status: 'active' }]), { 重试检查点: false, 重启任务: true, 放弃任务: true });
  assert.deepEqual(重开可用项([{ status: 'active' }, { status: 'failed' }]), { 重试检查点: true, 重启任务: true, 放弃任务: true });
  assert.deepEqual(重开可用项('坏值' as unknown as []), { 重试检查点: false, 重启任务: false, 放弃任务: false });
  assert.ok(暂停源码.includes('leonida:mission-failure-action'));
  assert.ok(暂停源码.includes("'mission:abort'"));
});

test('主角页_双角色卡与犯罪档案字段齐全', () => {
  const 主角页 = 暂停面板.slice(暂停面板.indexOf('id="pause-page-地图"'), 暂停面板.indexOf('id="pause-page-游戏"')) + 角色档案;
  assert.equal((主角页.match(/data-主角="(lucia|jason)"/g) ?? []).length, 2, '需要露西亚与杰森两张卡');
  for (const 字段 of ['现金', '银行', '健康', '耐力', '专注', '通缉', '体型', '卡路里']) {
    assert.equal((主角页.match(new RegExp(`data-字段="${字段}"`, 'g')) ?? []).length, 2, `两张卡都要有字段：${字段}`);
  }
  assert.ok(暂停面板.includes('id="pause-crime-list"'));
  for (const 键 of ['暂停.犯罪空', '暂停.犯罪档案', '暂停.无通缉']) {
    assert.notEqual(中文表[键], undefined, `缺少中文：${键}`);
    assert.notEqual(英文表[键], undefined, `缺少英文：${键}`);
  }
  assert.equal(中文表['暂停.待补充'], undefined, '占位文案不得出现在玩家可见文案里');
  assert.equal(英文表['暂停.待补充'], undefined, '占位文案不得出现在玩家可见文案里');
  assert.equal(中文表['主菜单.待补充说明'], undefined, '禁用项不得有提示文案');
  assert.equal(英文表['主菜单.待补充说明'], undefined, '禁用项不得有提示文案');
  assert.ok(!暂停源码.includes('待补充'), '暂停菜单不得渲染占位说明');
  assert.ok(暂停面板.includes('id="pause-tab-store"'));
  assert.ok(暂停面板.includes('id="pause-tab-photo"'));
  assert.ok(暂停面板.includes('id="pause-store-open"'), '商店页签要有真实开店入口');
  assert.ok(暂停源码.includes('打开线上商店'), '商店按钮要打开可购买界面');
  assert.ok(暂停面板.includes('id="pause-photo-open"'), '摄影棚页签要有拍照入口');
  assert.ok(暂停源码.includes('leonida:photo-mode'), '摄影棚按钮要进入拍照模式');
  assert.ok(暂停源码.includes('this.打开商店()') && 暂停源码.includes('this.打开摄影棚()'), '商店与摄影棚不得保持禁用态');
  assert.ok(暂停源码.includes('leonida:world-snapshot'));
  assert.equal(犯罪项定义.length, 15);
  for (const 项 of 犯罪项定义) {
    assert.notEqual(中文表[项.标题键], undefined, `缺少中文：${项.标题键}`);
    assert.notEqual(英文表[项.标题键], undefined, `缺少英文：${项.标题键}`);
  }
});

test('暂停菜单_键盘焦点与手柄入口接线齐全', () => {
  assert.ok(暂停源码.includes("'[role=\"tab\"][data-暂停标签]'"));
  assert.ok(暂停源码.includes("'aria-selected'"));
  assert.ok(暂停源码.includes("event.code === 'Tab'"));
  assert.ok(暂停源码.includes('页面表.get(this.当前标签)'));
  assert.ok(暂停源码.includes('候选[0]'), 'Tab 应把焦点送进当前页面');
  assert.ok(暂停源码.includes("'Home'"));
  assert.ok(暂停源码.includes("'End'"));
  assert.ok(暂停源码.includes('leonida:pause-shown'));
  assert.ok(暂停源码.includes('leonida:pause-nav'));
  assert.ok(暂停源码.includes('leonida:pause-confirm'));
  assert.ok(暂停源码.includes('创建点击节流(300)'));
  assert.ok(暂停源码.includes('private 解绑系统按钮(): void'));
  assert.ok(暂停源码.includes("绑定('pause-friends'"));
  const 停止位 = 暂停源码.indexOf('停止(): void');
  const 停止段 = 暂停源码.slice(停止位, 暂停源码.indexOf('  选择标签(编号: 暂停页签编号', 停止位));
  assert.ok(停止段.includes('this.解绑系统按钮();'), '停止() 必须解绑系统按钮监听');
  assert.ok(暂停源码.includes('leonida:map-request'));
  assert.ok(暂停源码.includes("leonida:settings"), '官方设置页签直连设置面板');
  assert.ok(暂停面板.includes('id="pause-settings-open"'), '设置页签要有打开设置入口');
  assert.ok(暂停源码.includes('任务列表'));
  assert.ok(暂停源码.includes('完成度'));
  assert.ok(暂停面板.includes('id="pause-friends"'), '好友与任务面板入口保留');
  assert.ok(手柄源码.includes('leonida:pause-nav'));
  assert.ok(手柄源码.includes('leonida:pause-confirm'));
  assert.equal(计算应关闭面板({ 'pause-panel': true }), 'pause-panel');
  assert.equal(计算应关闭面板({ 'settings-panel': true, 'pause-panel': true }), 'settings-panel');
  assert.equal(计算应关闭面板({ 'fullmap-modal': true, 'pause-panel': true }), 'fullmap-modal');
  assert.equal(计算应关闭面板({ 'tutorial-panel': true, 'pause-panel': true }), 'tutorial-panel');
  assert.equal(计算应关闭面板({ 'phone-system': true, 'pause-panel': true }), 'phone-system');
  assert.equal(计算应关闭面板({ 'social-panel': true, 'pause-panel': true }), 'social-panel');
});

test('雷达形状与距离单位_写入存储并派发显示设置', () => {
  assert.equal(归一化雷达形状('circle'), '圆');
  assert.equal(归一化雷达形状('圆'), '圆');
  assert.equal(归一化雷达形状('矩形'), '方');
  assert.equal(归一化雷达形状(undefined), '方');
  assert.equal(归一化距离单位('feet'), '英尺');
  assert.equal(归一化距离单位('imperial'), '英尺');
  assert.equal(归一化距离单位('米'), '米');
  assert.equal(归一化距离单位('bad'), '米');
  保存雷达形状('圆');
  assert.equal(存储.get('leonida.radarShape'), '圆');
  assert.equal(读取雷达形状(), '圆');
  保存雷达形状('方');
  assert.equal(读取雷达形状(), '方');
  保存距离单位('英尺');
  assert.equal(存储.get('leonida.distanceUnit'), '英尺');
  assert.equal(读取距离单位(), '英尺');
  保存距离单位('米');
  assert.equal(读取距离单位(), '米');
  存储.delete('leonida.radarShape');
  存储.delete('leonida.distanceUnit');
  assert.equal(读取雷达形状(), '方');
  assert.equal(读取距离单位(), '米');
  const 事件: string[] = [];
  const 记录 = (event: unknown) => { 事件.push(String((event as { type?: string })?.type)); };
  窗口器.addEventListener('leonida:display-settings', 记录);
  派发显示设置();
  assert.deepEqual(事件, ['leonida:display-settings']);
  窗口器.removeEventListener('leonida:display-settings', 记录);
});

test('高度读数_英尺与米按单位换算且非法值归零', () => {
  assert.equal(高度读数文本(100, '英尺'), '100');
  assert.equal(高度读数文本(100, '米'), '30');
  assert.equal(高度读数文本(0, '米'), '0');
  assert.equal(高度读数文本(-8, '英尺'), '0');
  assert.equal(高度读数文本('坏值', '英尺'), '0');
  assert.equal(高度读数文本(328.0839895, '米'), '100');
});

test('HUD武器名与投掷持物_按状态显示', () => {
  assert.equal(武器名称键('pistol'), '武器.手枪');
  assert.equal(武器名称键('unknown'), '');
  assert.equal(武器名称('smg'), 中文表['武器.冲锋枪']);
  const 拳头 = 武器显示条件({ weapon: 'fists' });
  assert.equal(拳头.显示弹药, false);
  assert.equal(拳头.显示武器名, false);
  assert.equal(拳头.武器名称, '');
  assert.equal(拳头.显示投掷, false);
  assert.equal(拳头.显示持物, false);
  const 手枪 = 武器显示条件({ weapon: 'pistol', weapons: { pistol: { magazine: 12, reserve: 30 } } });
  assert.equal(手枪.显示弹药, true);
  assert.equal(手枪.弹药, '12 30');
  assert.equal(手枪.武器名称, 中文表['武器.手枪']);
  assert.equal(手枪.显示持物, false);
  const 手雷 = 武器显示条件({ weapon: 'grenade', weapons: { grenade: { magazine: 3, reserve: 0 } } });
  assert.equal(手雷.显示投掷, true);
  assert.ok(手雷.投掷文字.includes('F'));
  assert.equal(手雷.显示持物, true);
  assert.ok(手雷.持物文字.includes(中文表['HUD.持物.手雷']));
  const 赃物 = 武器显示条件({ weapon: 'pistol', weapons: { pistol: { magazine: 1, reserve: 2 } }, 抢劫: { 阶段: '赃物' } });
  assert.equal(赃物.显示持物, true);
  assert.ok(赃物.持物文字.includes(中文表['HUD.持物.赃物']));
  const 无槽 = 武器显示条件({ weapon: 'pistol' });
  assert.equal(无槽.显示弹药, false);
  assert.equal(无槽.显示武器名, false);
});

test('失焦释放_开关两分支且pagehide与隐藏始终清空', () => {
  assert.equal(应清理失焦(null), true);
  assert.equal(应清理失焦(undefined), true);
  assert.equal(应清理失焦('1'), true);
  assert.equal(应清理失焦('0'), false);
  存储.delete('leonida.releaseOnBlur');
  assert.equal(读取失焦释放(), true);
  保存失焦释放(false);
  assert.equal(读取失焦释放(), false);
  保存失焦释放(true);
  assert.equal(读取失焦释放(), true);
  const 运行 = (开启: boolean) => {
    保存失焦释放(开启);
    const 窗口 = 建事件器();
    const 文档 = 建事件器();
    let 清理次数 = 0;
    const 假文档 = {
      hidden: false,
      addEventListener: 文档.addEventListener,
      removeEventListener: 文档.removeEventListener
    };
    const 原文档 = globalThis.document;
    Object.defineProperty(globalThis, 'document', { configurable: true, value: 假文档 });
    const 取消 = 绑定输入安全清理(() => { 清理次数 += 1; }, 窗口 as unknown as Window & typeof globalThis);
    const 初始 = 清理次数;
    窗口.dispatchEvent({ type: 'blur' });
    const 失焦后 = 清理次数 - 初始;
    窗口.dispatchEvent({ type: 'pagehide' });
    const 离开后 = 清理次数 - 初始 - 失焦后;
    假文档.hidden = true;
    文档.dispatchEvent({ type: 'visibilitychange' });
    const 隐藏后 = 清理次数 - 初始 - 失焦后 - 离开后;
    取消();
    窗口.dispatchEvent({ type: 'blur' });
    const 取消后 = 清理次数 - 初始 - 失焦后 - 离开后 - 隐藏后;
    Object.defineProperty(globalThis, 'document', { configurable: true, value: 原文档 });
    return { 失焦后, 离开后, 隐藏后, 取消后 };
  };
  const 开启 = 运行(true);
  assert.equal(开启.失焦后, 1);
  assert.equal(开启.离开后, 1);
  assert.equal(开启.隐藏后, 1);
  assert.equal(开启.取消后, 0);
  const 关闭 = 运行(false);
  assert.equal(关闭.失焦后, 0);
  assert.equal(关闭.离开后, 1);
  assert.equal(关闭.隐藏后, 1);
  assert.equal(关闭.取消后, 0);
  存储.delete('leonida.releaseOnBlur');
});

test('大地图筛选_多类开关归一化切换与持久化', () => {
  const 编号表 = 地图类别定义.map(类别 => 类别.编号);
  assert.deepEqual(编号表.slice(0, 10), ['商店', '住宅', '治安', '医疗', '金融', '娱乐', '文化', '办公', '工业', '交通']);
  assert.deepEqual(编号表.slice(10), ['玩法', '收藏', '发现', '任务']);
  for (const 类别 of 地图类别定义) {
    assert.notEqual(中文表[类别.标题键], undefined, `缺少中文：${类别.标题键}`);
    assert.notEqual(英文表[类别.标题键], undefined, `缺少英文：${类别.标题键}`);
    assert.ok(类别.图标.length > 0);
    assert.match(类别.颜色, /^#[0-9a-f]{6}$/i);
  }
  const 全开 = 归一化筛选(null) as Record<string, boolean>;
  assert.deepEqual(Object.values(全开), 编号表.map(() => true));
  const 部分 = 归一化筛选(JSON.stringify({ 商店: false })) as Record<string, boolean>;
  assert.equal(部分['商店'], false);
  assert.equal(部分['玩法'], true);
  assert.deepEqual(Object.values(归一化筛选('坏数据')), 编号表.map(() => true));
  assert.deepEqual(Object.values(归一化筛选([1, 2])), 编号表.map(() => true));
  const 切换一次 = 切换筛选(全开, '收藏') as Record<string, boolean>;
  assert.equal(切换一次['收藏'], false);
  assert.equal(切换一次['商店'], true);
  assert.equal((切换筛选(全开, '未知') as Record<string, boolean>)['商店'], true);
  assert.deepEqual(Object.values(设置全部筛选(false) as Record<string, boolean>), 编号表.map(() => false));
  assert.equal(兴趣点可见(设置全部筛选(false), '商店'), false);
  assert.deepEqual(启用类别列表(部分), 编号表.filter(编号 => 编号 !== '商店'));
  保存筛选(切换一次);
  assert.equal((读取筛选() as Record<string, boolean>)['收藏'], false);
  存储.delete('leonida.mapFilters');
  assert.deepEqual(Object.values(读取筛选()), 编号表.map(() => true));
});

test('大地图兴趣点_每一类都有可绘制坐标', () => {
  const 列表 = 地图兴趣点列表();
  assert.ok(列表.length > 30);
  const 计数 = 类别兴趣点计数() as Record<string, number>;
  for (const 类别 of 地图类别定义) {
    assert.ok(计数[类别.编号] > 0, `类别没有兴趣点：${类别.编号}`);
  }
  for (const 点 of 列表) {
    assert.ok(Number.isFinite(点.x) && Number.isFinite(点.z), `${点.id} 坐标非法`);
    assert.ok(地图类别定义.some(类别 => 类别.编号 === 点.类别), `未知类别：${点.类别}`);
  }
  assert.ok(地图源码.includes("from './地图筛选.js'"));
  assert.ok(地图源码.includes("from './地图兴趣点.js'"));
  assert.ok(地图源码.includes('初始化筛选'));
  assert.ok(地图源码.includes('应用筛选状态'));
  assert.ok(地图源码.includes('绘制兴趣点'));
  assert.ok(地图源码.includes('fullmap-filter-list'));
  assert.ok(地图源码.includes('data-图例类别'));
  assert.ok(样式.includes(".fullmap-filter[aria-pressed='true']"));
  assert.ok(样式.includes("[data-图例类别][data-关闭='true']"));
  const 全图 = readFileSync(`${项目根}client/ui/界面/全图/全图.vue`, 'utf8');
  for (const 标记 of ['id="fullmap-filter-list"', 'id="fullmap-filter-all"', 'id="fullmap-filter-none"', 'id="fullmap-search"', 'id="map-zoom-in"', 'data-图例类别="商店"', 'data-图例类别="任务"']) {
    assert.ok(全图.includes(标记), 标记);
    assert.equal(页面.includes(标记), false, `index.html 不得再保留已迁 ${标记}`);
  }
});

test('暂停菜单与雷达设置_所有可见文案键双语齐全', () => {
  const 键集 = new Set<string>();
  for (const 结果 of 暂停源码.matchAll(/取文本\('([^']+)'\)/g)) 键集.add(结果[1]);
  for (const 结果 of 暂停源码.matchAll(/标题键: '([^']+)'/g)) 键集.add(结果[1]);
  for (const 结果 of 暂停源码.matchAll(/return '([^']+)';/g)) 键集.add(结果[1]);
  for (const 键 of ['任务.进行中', '任务.已完成', '任务.接取', '暂停.简报空', '暂停.统计空', '暂停.好友空', '暂停.今日', '暂停.奖励', '任务.目标进度', '任务.当前目标', '任务.章节', '暂停.队伍.无', '暂停.队伍.邀请', '暂停.队伍.已组队', '设置.雷达形状', '设置.距离单位', '设置.雷达说明', '雷达.形状.圆', '雷达.形状.方', '雷达.单位.米', '雷达.单位.英尺', 'HUD.投掷', 'HUD.持物', 'HUD.持物.手雷', 'HUD.持物.赃物']) 键集.add(键);
  assert.ok(键集.size >= 20);
  for (const 键 of 键集) {
    assert.notEqual(中文表[键], undefined, `缺少中文：${键}`);
    assert.notEqual(英文表[键], undefined, `缺少英文：${键}`);
    assert.ok(中文表[键].length > 0, `中文为空：${键}`);
    assert.ok(英文表[键].length > 0, `英文为空：${键}`);
    if (!键.includes('.')) continue;
    assert.notEqual(中文表[键], 键, `中文未翻译：${键}`);
    assert.notEqual(英文表[键], 键, `英文未翻译：${键}`);
  }
});

test('设置入口_齿轮与Esc走暂停面板且设置面板保留独立入口', () => {
  const 入口源码 = readFileSync(new URL('../../client/ui/设置入口.ts', import.meta.url), 'utf8');
  assert.ok(入口源码.includes('export function 打开暂停面板(): void'));
  assert.ok(入口源码.includes("window.dispatchEvent(new CustomEvent('leonida:pause-request', { detail: true }))"));
  assert.ok(入口源码.includes("元('设置齿轮')?.addEventListener('click', 打开暂停面板)"));
  assert.ok(入口源码.includes("window.dispatchEvent(new CustomEvent('leonida:settings', { detail: 'settings' }))"), '打开设置面板仍保留');
  assert.ok(入口源码.includes("window.dispatchEvent(new CustomEvent('leonida:settings', { detail: 'open-settings' }))"), '强制打开设置面板仍保留');
  assert.ok(!入口源码.includes('pause-settings'));
});
