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
  暂停标签定义, 下一个暂停标签, 暂停方向偏移, 暂停状态键,
  主菜单项定义, 扩展菜单项定义, 重开可用项
} = await import('../../client/ui/暂停菜单.js');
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
const 暂停源码 = readFileSync(`${项目根}client/ui/暂停菜单.ts`, 'utf8');
const 地图源码 = readFileSync(`${项目根}client/world/js/纽约地图.js`, 'utf8');
const 手柄源码 = readFileSync(`${项目根}client/world/js/手柄控制.js`, 'utf8');
const 样式 = readFileSync(`${项目根}client/ui/实机HUD.css`, 'utf8');

test('暂停标签_四页签官方顺序页面与翻译齐全', () => {
  assert.deepEqual(暂停标签定义.map(定义 => 定义.编号), ['主角', '地图', '简报', '进度']);
  assert.deepEqual(暂停标签定义.map(定义 => 定义.按钮id), ['pause-profile', 'pause-map', 'pause-brief', 'pause-progress']);
  assert.deepEqual(暂停标签定义.map(定义 => 定义.页面id), ['pause-page-主角', 'pause-page-地图', 'pause-page-简报', 'pause-page-进度']);
  for (const 定义 of 暂停标签定义) {
    assert.ok(页面.includes(`id="${定义.按钮id}"`), `页面缺少按钮：${定义.按钮id}`);
    assert.ok(页面.includes(`id="${定义.页面id}"`), `页面缺少容器：${定义.页面id}`);
    assert.ok(页面.includes(`aria-controls="${定义.页面id}"`), `按钮缺少 aria-controls：${定义.按钮id}`);
    assert.ok(页面.includes(`aria-labelledby="${定义.按钮id}"`), `页面缺少 aria-labelledby：${定义.页面id}`);
    assert.notEqual(中文表[定义.标题键], undefined, `缺少中文：${定义.标题键}`);
    assert.notEqual(英文表[定义.标题键], undefined, `缺少英文：${定义.标题键}`);
  }
  const 标签栏 = 页面.slice(页面.indexOf('id="pause-tabs"'), 页面.indexOf('class="pause-body"'));
  assert.equal((标签栏.match(/role="tab"/g) ?? []).length, 4, '页签行必须只有 4 个');
  assert.equal((页面.match(/class="pause-tab"/g) ?? []).length, 4, '页面不得残留第 5 个页签按钮');
  for (const 残留 of ['#pause-page-任务', 'id="pause-page-任务"', 'id="pause-page-存档"', 'id="pause-page-统计"', 'id="pause-page-设置"', "编号: '任务'", "编号: '统计'", "编号: '存档'"]) {
    assert.equal(暂停源码.includes(残留) || 页面.includes(残留), false, `残留死页签：${残留}`);
  }
  assert.deepEqual(
    ['主角', '地图', '简报', '进度'].map(编号 => 中文表[暂停标签定义.find(定义 => 定义.编号 === 编号)!.标题键]),
    ['杰森与露西亚', '地图', '简报', '进度']
  );
  assert.deepEqual(
    ['主角', '地图', '简报', '进度'].map(编号 => 英文表[暂停标签定义.find(定义 => 定义.编号 === 编号)!.标题键]),
    ['JASON & LUCIA', 'MAP', 'BRIEF', 'PROGRESS']
  );
  assert.ok(样式.includes('text-transform: uppercase'));
});

test('暂停标签_方向键循环与HomeEnd边界', () => {
  assert.equal(下一个暂停标签('主角', 1), '地图');
  assert.equal(下一个暂停标签('进度', 1), '主角');
  assert.equal(下一个暂停标签('主角', -1), '进度');
  assert.equal(下一个暂停标签('地图', 2), '进度');
  assert.equal(下一个暂停标签('未知', 1), '地图');
  assert.equal(下一个暂停标签('进度', 0), '进度');
  assert.equal(下一个暂停标签('进度', '坏值'), '进度');
  assert.equal(下一个暂停标签('地图', 4), '地图');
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

test('主菜单项_官方八项顺序页面与翻译齐全且含设置入口', () => {
  assert.deepEqual(主菜单项定义.map(定义 => 定义.编号), ['地图', '游戏', '商店', '帮助', '摄影棚', '设置', '重试检查点', '重启任务']);
  assert.deepEqual(主菜单项定义.map(定义 => 定义.按钮id), ['pause-menu-map', 'pause-menu-game', 'pause-menu-store', 'pause-menu-help', 'pause-menu-photo', 'pause-menu-settings', 'pause-menu-retry', 'pause-menu-restart']);
  assert.deepEqual(主菜单项定义.map(定义 => 定义.动作), ['页签', '工具', '商店', '帮助', '摄影棚', '设置', '重试检查点', '重启任务']);
  assert.ok(页面.includes('pause-menu-settings'), '暂停主菜单需有官方设置入口');
  assert.ok(暂停源码.includes("case '设置'"), '设置项要有打开设置面板的动作');
  assert.ok(暂停源码.includes("leonida:settings") && 暂停源码.includes("'open-settings'"), '设置项必须打开设置面板');
  for (const 定义 of 主菜单项定义) {
    assert.ok(页面.includes(`id="${定义.按钮id}"`), `页面缺少主菜单项：${定义.按钮id}`);
    assert.notEqual(中文表[定义.标题键], undefined, `缺少中文：${定义.标题键}`);
    assert.notEqual(英文表[定义.标题键], undefined, `缺少英文：${定义.标题键}`);
  }
  const 菜单区 = 页面.slice(页面.indexOf('id="pause-main-menu"'), 页面.indexOf('id="pause-tabs"'));
  const 顺序 = [...菜单区.matchAll(/id="(pause-menu-[a-z]+|pause-exit)"/g)].map(项 => 项[1]);
  assert.deepEqual(顺序.slice(0, 8), 主菜单项定义.map(定义 => 定义.按钮id));
  assert.deepEqual(顺序.slice(-2), ['pause-menu-online', 'pause-exit'], '联机扩展入口排在官方 8 项之后');
  assert.ok(菜单区.includes('pause-menu-extra'), '联机入口需要视觉分隔类');
  assert.deepEqual(扩展菜单项定义.map(定义 => 定义.编号), ['联机']);
  assert.ok(菜单区.includes('pause-menu-quit'), '退出游戏需要显眼的危险态样式类');
  assert.ok(暂停源码.includes('this.挂载退出确认()'), '暂停菜单启动时要绑定退出入口');
  assert.ok(暂停源码.includes("import { 挂载退出确认 } from './退出游戏.js'"), '退出入口走统一退出模块');
  assert.equal(暂停源码.includes("if (编号 === '退出')"), false, '退出入口不能被主菜单动作直接触发，必须二次确认');
  assert.ok(页面.includes('aria-disabled') || 暂停源码.includes('aria-disabled'));
});

test('主菜单项_重开按钮跟随任务状态启停', () => {
  assert.deepEqual(重开可用项(null), { 重试检查点: false, 重启任务: false });
  assert.deepEqual(重开可用项([]), { 重试检查点: false, 重启任务: false });
  assert.deepEqual(重开可用项([{ status: 'available' }, { status: 'completed' }]), { 重试检查点: false, 重启任务: false });
  assert.deepEqual(重开可用项([{ status: 'failed' }]), { 重试检查点: true, 重启任务: false });
  assert.deepEqual(重开可用项([{ status: 'active' }]), { 重试检查点: false, 重启任务: true });
  assert.deepEqual(重开可用项([{ status: 'active' }, { status: 'failed' }]), { 重试检查点: true, 重启任务: true });
  assert.deepEqual(重开可用项('坏值' as unknown as []), { 重试检查点: false, 重启任务: false });
  assert.ok(暂停源码.includes('leonida:mission-failure-action'));
  assert.ok(暂停源码.includes("'mission:abort'"));
});

test('主角页_双角色卡与犯罪档案字段齐全', () => {
  const 主角页 = 页面.slice(页面.indexOf('id="pause-page-主角"'), 页面.indexOf('id="pause-page-地图"'));
  assert.equal((主角页.match(/data-主角="(lucia|jason)"/g) ?? []).length, 2, '需要露西亚与杰森两张卡');
  for (const 字段 of ['现金', '银行', '健康', '耐力', '专注', '通缉', '体型', '卡路里']) {
    assert.equal((主角页.match(new RegExp(`data-字段="${字段}"`, 'g')) ?? []).length, 2, `两张卡都要有字段：${字段}`);
  }
  assert.ok(页面.includes('id="pause-crime-list"'));
  for (const 键 of ['暂停.犯罪空', '暂停.犯罪档案', '暂停.无通缉']) {
    assert.notEqual(中文表[键], undefined, `缺少中文：${键}`);
    assert.notEqual(英文表[键], undefined, `缺少英文：${键}`);
  }
  assert.equal(中文表['暂停.待补充'], undefined, '占位文案不得出现在玩家可见文案里');
  assert.equal(英文表['暂停.待补充'], undefined, '占位文案不得出现在玩家可见文案里');
  assert.equal(中文表['主菜单.待补充说明'], undefined, '禁用项不得有提示文案');
  assert.equal(英文表['主菜单.待补充说明'], undefined, '禁用项不得有提示文案');
  assert.ok(!暂停源码.includes('待补充'), '暂停菜单不得渲染占位说明');
  assert.ok(页面.includes('id="pause-menu-store"'));
  assert.ok(页面.includes('id="pause-menu-photo"'));
  assert.ok(暂停源码.includes("case '商店'"), '商店必须接真实经济面板');
  assert.ok(暂停源码.includes('打开线上商店'), '商店按钮要打开可购买界面');
  assert.ok(暂停源码.includes("case '摄影棚'"), '摄影棚必须接拍照模式');
  assert.ok(暂停源码.includes('leonida:photo-mode'), '摄影棚按钮要进入拍照模式');
  assert.ok(暂停源码.includes("按钮.disabled = false"), '商店与摄影棚不得保持禁用态');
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
  assert.ok(暂停源码.includes('leonida:map-request'));
  assert.ok(暂停源码.includes("leonida:settings"), '官方设置项从暂停主菜单直连设置面板');
  assert.ok(暂停源码.includes('任务列表'));
  assert.ok(暂停源码.includes('完成度'));
  assert.ok(暂停源码.includes('加载好友'));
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

test('大地图筛选_五类开关归一化切换与持久化', () => {
  assert.deepEqual(地图类别定义.map(类别 => 类别.编号), ['商店', '玩法', '收藏', '发现', '任务']);
  for (const 类别 of 地图类别定义) {
    assert.notEqual(中文表[类别.标题键], undefined, `缺少中文：${类别.标题键}`);
    assert.notEqual(英文表[类别.标题键], undefined, `缺少英文：${类别.标题键}`);
    assert.ok(类别.图标.length > 0);
    assert.match(类别.颜色, /^#[0-9a-f]{6}$/i);
  }
  const 全开 = 归一化筛选(null) as Record<string, boolean>;
  assert.deepEqual(Object.values(全开), [true, true, true, true, true]);
  const 部分 = 归一化筛选(JSON.stringify({ 商店: false })) as Record<string, boolean>;
  assert.equal(部分['商店'], false);
  assert.equal(部分['玩法'], true);
  assert.deepEqual(Object.values(归一化筛选('坏数据')), [true, true, true, true, true]);
  assert.deepEqual(Object.values(归一化筛选([1, 2])), [true, true, true, true, true]);
  const 切换一次 = 切换筛选(全开, '收藏') as Record<string, boolean>;
  assert.equal(切换一次['收藏'], false);
  assert.equal(切换一次['商店'], true);
  assert.equal((切换筛选(全开, '未知') as Record<string, boolean>)['商店'], true);
  assert.deepEqual(Object.values(设置全部筛选(false) as Record<string, boolean>), [false, false, false, false, false]);
  assert.equal(兴趣点可见(设置全部筛选(false), '商店'), false);
  assert.deepEqual(启用类别列表(部分), ['玩法', '收藏', '发现', '任务']);
  保存筛选(切换一次);
  assert.equal((读取筛选() as Record<string, boolean>)['收藏'], false);
  存储.delete('leonida.mapFilters');
  assert.deepEqual(Object.values(读取筛选()), [true, true, true, true, true]);
});

test('大地图兴趣点_五类都有可绘制坐标', () => {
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
  for (const 标记 of ['id="fullmap-filter-list"', 'id="fullmap-filter-all"', 'id="fullmap-filter-none"', 'id="fullmap-search"', 'id="map-zoom-in"', 'data-图例类别="商店"', 'data-图例类别="任务"']) {
    assert.ok(页面.includes(标记), 标记);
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

test('设置入口_齿轮走 leonida:settings 且不再引用 pause-settings', () => {
  const 入口源码 = readFileSync(new URL('../../client/ui/设置入口.ts', import.meta.url), 'utf8');
  assert.ok(入口源码.includes("window.dispatchEvent(new CustomEvent('leonida:settings', { detail: 'settings' }))"));
  assert.ok(!入口源码.includes('pause-settings'));
});
