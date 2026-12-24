import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 文本 as zh文本 } from '../../client/locales/zh-CN.js';
import { 文本 as en文本 } from '../../client/locales/en-US.js';
import { 取文本, 确保语言载入, 填充界面 } from '../../client/locales/index.js';
import { 按键占位符表, 触屏表述英文 } from '../../client/input/按键文案.js';
import { 买价文本 } from '../../client/ui/经济界面.js';
import { 当前按键占位符, 取当前绑定, 设置当前绑定 } from '../../client/input/绑定.js';
import { 安装输入设备切换, 提示文本 } from '../../client/ui/输入提示.js';
import { 过场镜头 } from '../../client/world/js/过场镜头.js';
import { Vector3 } from 'three/webgpu';
import { 默认键鼠绑定, 触屏表述表 } from '../../shared/domain/输入方案.js';

test('文案_中英语言包键位完全一致', () => {
  assert.deepEqual(Object.keys(en文本).sort(), Object.keys(zh文本).sort());
});

test('文案_新增键位中英文均有有效值', () => {
  for (const 键 of ['暂停.已暂停', '手机.手机品牌', '篮球.计分', '篮球.蓄力', '传送.标题', '触控.移动转向', '触控.视角提示', '仪表.高度单位']) {
    assert.ok(zh文本[键 as keyof typeof zh文本].length > 0);
    assert.notEqual(zh文本[键 as keyof typeof zh文本], 键);
    assert.ok(en文本[键 as keyof typeof en文本].length > 0);
    assert.notEqual(en文本[键 as keyof typeof en文本], 键);
  }
});

test('文案_彩蛋帮助说明中英齐全且逐条具体', () => {
  const 键们 = [
    '提示.彩蛋.说明.密码键盘.确认', '提示.彩蛋.说明.密码键盘.错误',
    '提示.彩蛋.说明.马里布俱乐部', '提示.彩蛋.说明.砸车', '提示.彩蛋.说明.拾蛋',
    '提示.彩蛋.说明.海雾', '提示.彩蛋.说明.亚瑟帽.不够钱', '提示.彩蛋.说明.亚瑟帽.买到',
    '提示.彩蛋.说明.狗岛', '提示.彩蛋.说明.摩托艇狗', '提示.彩蛋.说明.线圈.重置',
    '提示.彩蛋.说明.变电站.接受', '提示.彩蛋.说明.线圈.完成', '提示.彩蛋.说明.绿车'
  ];
  for (const 键 of 键们) {
    const 中 = zh文本[键 as keyof typeof zh文本];
    const 英 = en文本[键 as keyof typeof en文本];
    assert.ok(中 && 中.length > 0 && 中 !== 键, `${键} 中文为空或取成键名`);
    assert.ok(英 && 英.length > 0 && 英 !== 键, `${键} 英文为空或取成键名`);
    assert.notEqual(中, '操作提示与情境说明', `${键} 不得回退到通用说明`);
  }
  const 源码 = readFileSync(new URL('../../client/world/js/彩蛋呈现.js', import.meta.url), 'utf8');
  for (const 键 of 键们) assert.ok(源码.includes(`取文本('${键}')`), `彩蛋呈现未使用 ${键}`);
});

test('文案_键对账补齐的键位中英文均有有效值', () => {
  const 键们 = [
    '存档.等待回执', '存档.回执超时', '存档.空槽位', '存档.服务端槽位',
    '成就.结算中', '成就.领取失败',
    '经济.原因.未开放', '战斗.近战.处决中', '界面.设置', '车库.点位'
  ];
  for (const 键 of 键们) {
    assert.ok(zh文本[键 as keyof typeof zh文本]?.length > 0, `${键} 中文为空`);
    assert.notEqual(zh文本[键 as keyof typeof zh文本], 键, `${键} 中文取成了键名`);
    assert.ok(en文本[键 as keyof typeof en文本]?.length > 0, `${键} 英文为空`);
    assert.notEqual(en文本[键 as keyof typeof en文本], 键, `${键} 英文取成了键名`);
  }
});

test('文案_语言包文件不再重复导出取文本', () => {
  const zh源码 = readFileSync(new URL('../../client/locales/zh-CN.ts', import.meta.url), 'utf8');
  const en源码 = readFileSync(new URL('../../client/locales/en-US.ts', import.meta.url), 'utf8');
  assert.equal(zh源码.includes('export function 取文本'), false);
  assert.equal(zh源码.includes('export type 文本键'), false);
  assert.equal(en源码.includes('export type 文本键'), false);
});

test('文案_状态栏与手机品牌走翻译键且篮球aria挂翻译属性', () => {
  const app源码 = readFileSync(new URL('../../client/入口.ts', import.meta.url), 'utf8');
  assert.equal(app源码.includes("'PAUSED'"), false);
  assert.equal(app源码.includes("'ONLINE'"), false);
  assert.equal(app源码.includes("'暂停.已暂停'"), true);
  assert.equal(app源码.includes("'在线'"), true);
  const 手机源码 = readFileSync(new URL('../../client/gameplay/手机系统.ts', import.meta.url), 'utf8');
  assert.equal(手机源码.includes("取文本('手机.手机品牌')"), true);
  const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
  assert.equal(html.includes('data-i18n-aria="篮球.计分"'), false, 'index.html 不得再保留已迁篮球 HUD');
  const 篮球 = readFileSync(new URL('../../client/ui/界面/篮球/篮球HUD.vue', import.meta.url), 'utf8');
  assert.equal(篮球.includes('data-i18n-aria="篮球.计分"'), true);
  assert.equal(篮球.includes('data-i18n-aria="篮球.蓄力"'), true);
});

test('文案_第二批按键键在两种语言里都能渲染成真实键位', async () => {
  const 存储 = new Map<string, string>();
  const 原始存储 = (globalThis as { localStorage?: unknown }).localStorage;
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (键: string) => 存储.get(键) ?? null,
    setItem: (键: string, 值: string) => { 存储.set(键, String(值)); },
    removeItem: (键: string) => { 存储.delete(键); }
  };
  try {
    await 确保语言载入('en-US');
    const 键位 = 按键占位符表(默认键鼠绑定 as unknown as Record<string, string[]>);
    const 期望: Array<[string, string]> = [
      ['抢劫.开始', '{交互键} 开始抢劫{商店}'],
      ['抢劫.监控提示', '{交互键} 切断摄像头'],
      ['抢劫.保险箱提示', '指针进入标记区时 {交互键}'],
      ['玩法.开始', '{交互键} 开始'],
      ['收藏.开始收集', '{交互键} 收集'],
      ['引导.驾驶正文', '靠近车辆 {上车键} 上车。键 1–4 切换步行、汽车、自行车、直升机。'],
      ['取款机.靠近', '{交互键} 使用取款机 · {名称}'],
      ['室内.进入', '{交互键} 进入'],
      ['室内.离开', '{交互键} 出门'],
      ['战斗.处决.提示', '{处决键} 处决'],
      ['战斗.近战.挣脱提示', '{挣脱键} 挣脱']
    ];
    for (const [键, 值] of 期望) assert.equal(zh文本[键 as keyof typeof zh文本], 值, `${键} 中文值`);
    assert.equal(zh文本['潜水.进入' as keyof typeof zh文本], undefined, '死键 潜水.进入 必须已删除');
    assert.equal(en文本['潜水.进入' as keyof typeof en文本], undefined, '死键 潜水.进入 必须已删除');
    const 参数 = { ...键位, 商店: '便利店', 名称: '里奇' };
    for (const 语言 of ['zh-CN', 'en-US']) {
      存储.set('leonida.language', 语言);
      for (const [键] of 期望) {
        const 渲染 = 取文本(键, 参数);
        assert.ok(渲染.length > 0, `${语言} ${键} 渲染为空`);
        assert.ok(!/\{[^{}]+\}/.test(渲染), `${语言} ${键} 渲染后仍留占位符：${渲染}`);
      }
      assert.ok(取文本('战斗.处决.提示', 参数).includes('E'), `${语言} 处决键应为 E`);
      assert.ok(取文本('战斗.近战.挣脱提示', 参数).includes('R'), `${语言} 挣脱键应为 R`);
      assert.ok(取文本('抢劫.开始', 参数).includes('右键'), `${语言} 交互键应为右键`);
    }
  } finally {
    if (原始存储 === undefined) delete (globalThis as { localStorage?: unknown }).localStorage;
    else (globalThis as { localStorage?: unknown }).localStorage = 原始存储;
  }
});

const 装桩存储 = (值: Map<string, string>): unknown => {
  const 原始 = (globalThis as { localStorage?: unknown }).localStorage;
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (键: string) => 值.get(键) ?? null,
    setItem: (键: string, 新值: string) => { 值.set(键, String(新值)); },
    removeItem: (键: string) => { 值.delete(键); }
  };
  return 原始;
};
const 还原存储 = (原始: unknown): void => {
  if (原始 === undefined) delete (globalThis as { localStorage?: unknown }).localStorage;
  else (globalThis as { localStorage?: unknown }).localStorage = 原始;
};

test('文案_数据类占位符在两种语言里都渲染成实值', async () => {
  const 存储 = new Map<string, string>();
  const 原始 = 装桩存储(存储);
  try {
    await 确保语言载入('en-US');
    const 样例: Array<[string, Record<string, string>, string]> = [
      ['存档.已提交', { 槽位: '存档三' }, '存档三'],
      ['存档.回执.越权', { 字段: '现金' }, '现金'],
      ['手机.短视频.进度', { 当前: '3', 总数: '8' }, '3/8'],
      ['取款机.距离', { 距离: '12.5' }, '12.5'],
      ['取款机.成功', { 金额: '$99' }, '$99'],
      ['取款机.单笔超限', { 金额: '$100,000' }, '$100,000'],
      ['取款机.每分钟上限', { 金额: '$250,000' }, '$250,000'],
      ['交互.任务', { 名称: '海滨任务' }, '海滨任务'],
      ['抢劫.保险箱进度', { 阶段: '2', 阶段数: '4' }, '2/4']
    ];
    for (const 语言 of ['zh-CN', 'en-US']) {
      存储.set('leonida.language', 语言);
      for (const [键, 参数, 期望] of 样例) {
        const 渲染 = 取文本(键, 参数);
        assert.ok(!/\{[^{}]+\}/.test(渲染), `${语言} ${键} 渲染后仍留占位符：${渲染}`);
        assert.ok(渲染.includes(期望), `${语言} ${键} 应代入 ${期望}：${渲染}`);
      }
    }
  } finally { 还原存储(原始); }
});

test('文案_按键显示名跟当前语言走且不串语言', async () => {
  const 存储 = new Map<string, string>();
  const 原始 = 装桩存储(存储);
  try {
    await 确保语言载入('en-US');
    const 绑定 = 默认键鼠绑定 as unknown as Record<string, string[]>;
    存储.set('leonida.language', 'zh-CN');
    const 中文键位 = 按键占位符表(绑定);
    assert.equal(中文键位.交互键, '右键');
    const 中文抢劫 = 取文本('抢劫.开始', { ...中文键位, 商店: '便利店' });
    assert.ok(中文抢劫.includes('右键') && 中文抢劫.includes('便利店'), `中文抢劫文案：${中文抢劫}`);
    存储.set('leonida.language', 'en-US');
    const 英文键位 = 按键占位符表(绑定);
    assert.equal(英文键位.交互键, 'Right-click', 'en 下交互键不能是「右键」');
    assert.equal(英文键位.处决键, 'E');
    assert.equal(英文键位.挣脱键, 'R');
    const 三条: Array<[string, Record<string, string>]> = [
      ['抢劫.开始', { ...英文键位, 商店: 'Bodega' }],
      ['战斗.处决.提示', 英文键位],
      ['战斗.近战.挣脱提示', 英文键位]
    ];
    for (const [键, 参数] of 三条) {
      const 渲染 = 取文本(键, 参数);
      assert.ok(!/\{[^{}]+\}/.test(渲染), `en ${键} 渲染后仍留占位符：${渲染}`);
      assert.equal(/[\u4e00-\u9fff]/.test(渲染), false, `en ${键} 里混进了中文键名：${渲染}`);
    }
    assert.ok(取文本('抢劫.开始', { ...英文键位, 商店: 'Bodega' }).includes('Right-click'));
  } finally { 还原存储(原始); }
});

test('文案_玩法面板按钮只写动词且不重复键位', () => {
  assert.equal(zh文本['玩法.提交' as keyof typeof zh文本], '提交');
  assert.equal(en文本['玩法.提交' as keyof typeof en文本], 'Act');
  const 写死 = /按|Press|Space|空格|Enter|回车/;
  const 违规: string[] = [];
  for (const 键 of ['玩法.提交', '玩法.结算', '玩法.放弃']) {
    for (const [语言, 表] of [['zh-CN', zh文本], ['en-US', en文本]] as Array<[string, Record<string, string>]>) {
      const 值 = 表[键] ?? '';
      if (写死.test(值)) 违规.push(`${语言} ${键}: ${值}`);
    }
  }
  assert.deepEqual(违规, [], `玩法面板的键位由 <kbd> 承担（index.html:627-629），按钮文案只写动词：\n${违规.join('\n')}`);
});

test('文案_英文触屏表述覆盖中文表且渲染不混中文', async () => {
  const 缺: string[] = Object.keys(触屏表述表).filter(动作 => !触屏表述英文[动作]);
  assert.deepEqual(缺, [], `触屏表述英文 必须覆盖 shared 触屏表述表的全部动作（新增动作时同步补英文）：${缺.join('、')}`);
  const 存储 = new Map<string, string>();
  const 原始 = 装桩存储(存储);
  try {
    await 确保语言载入('en-US');
    const 绑定 = 默认键鼠绑定 as unknown as Record<string, string[]>;
    存储.set('leonida.language', 'en-US');
    const 英文触屏 = 按键占位符表(绑定, '触屏');
    for (const [名, 值] of Object.entries(英文触屏)) {
      assert.equal(/[\u4e00-\u9fff]/.test(值), false, `en 触屏 ${名} 混进了中文：${值}`);
    }
    const 英文提示 = 取文本('取款机.靠近', { ...英文触屏, 名称: 'Bodega' });
    assert.ok(英文提示.includes('Long-press attack'), `en 触屏交互键应为 Long-press attack：${英文提示}`);
    assert.equal(/[\u4e00-\u9fff]/.test(英文提示), false, `en 触屏提示混进中文：${英文提示}`);
    存储.set('leonida.language', 'zh-CN');
    const 中文触屏 = 按键占位符表(绑定, '触屏');
    assert.equal(中文触屏.交互键, '长按攻击键', 'zh 触屏交互键必须保持中文手势表述');
    assert.ok(取文本('取款机.靠近', { ...中文触屏, 名称: '便利店' }).includes('长按攻击键'));
  } finally { 还原存储(原始); }
});

test('文案_触屏设备下按键文案渲染成手势表述而不是键鼠键名', () => {
  const 原文档 = (globalThis as { document?: unknown }).document;
  const 原始存储 = (globalThis as { localStorage?: unknown }).localStorage;
  const 存储 = new Map<string, string>();
  (globalThis as { document?: unknown }).document = { body: { classList: { contains: (类名: string) => 类名 === 'touch-enabled' } } };
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (键: string) => 存储.get(键) ?? null,
    setItem: (键: string, 值: string) => { 存储.set(键, String(值)); },
    removeItem: (键: string) => { 存储.delete(键); }
  };
  try {
    const 触屏 = 当前按键占位符();
    assert.equal(触屏.交互键, '长按攻击键', '触屏交互键必须是手势表述，不能是键鼠键名');
    assert.equal(触屏.上车键, '长按攻击键');
    assert.equal(触屏.处决键, '长按攻击键');
    assert.equal(触屏.挣脱键, '连点攻击键');
    for (const 名 of ['交互键', '上车键', '处决键', '挣脱键']) assert.notEqual(触屏[名], '按住', `触屏 ${名} 退化成了手势态`);
    const 参数 = { ...触屏, 商店: '便利店', 名称: '里奇' };
    for (const 键 of ['抢劫.开始', '引导.驾驶正文', '战斗.处决.提示', '战斗.近战.挣脱提示', '取款机.靠近']) {
      const 文本 = 取文本(键, 参数);
      assert.ok(!/\{[^{}]+\}/.test(文本), `触屏 ${键} 仍留占位符：${文本}`);
      assert.ok(!/右键|左键|中键/.test(文本), `触屏 ${键} 露出键鼠键名：${文本}`);
      assert.ok(!/按住/.test(文本), `触屏 ${键} 退化成手势态：${文本}`);
    }
    assert.ok(取文本('抢劫.开始', 参数).includes('长按攻击键'));
    assert.ok(取文本('战斗.近战.挣脱提示', 参数).includes('连点攻击键'));
    assert.ok(取文本('引导.驾驶正文', 参数).includes('长按攻击键'));
  } finally {
    if (原文档 === undefined) delete (globalThis as { document?: unknown }).document;
    else (globalThis as { document?: unknown }).document = 原文档;
    if (原始存储 === undefined) delete (globalThis as { localStorage?: unknown }).localStorage;
    else (globalThis as { localStorage?: unknown }).localStorage = 原始存储;
  }
});

test('文案_取款成功后金额只带一个货币符号', async () => {
  const 存储 = new Map<string, string>();
  const 原始 = 装桩存储(存储);
  try {
    await 确保语言载入('en-US');
    for (const 语言 of ['zh-CN', 'en-US']) {
      存储.set('leonida.language', 语言);
      const 渲染 = 取文本('取款机.成功', { 金额: 买价文本(99) });
      assert.equal(渲染.includes('$$'), false, `${语言} 金额被拼了两次货币符号：${渲染}`);
      assert.ok(渲染.includes('$99'), `${语言} 应带上唯一货币符号：${渲染}`);
    }
  } finally { 还原存储(原始); }
});

test('文案_F278玩法面板键帽由键位表在运行时填充而非写死字母', () => {
  const html = readFileSync(new URL('../../client/ui/界面/玩法/玩法HUD.vue', import.meta.url), 'utf8');
  const 按钮: Array<[string, string]> = [
    ['play-strike', '玩法提交'],
    ['play-finish', '玩法结算'],
    ['play-abort', '玩法放弃']
  ];
  for (const [编号, 动作] of 按钮) {
    const 匹配 = new RegExp(`id="${编号}"[^>]*>\\s*<kbd([^>]*)>([^<]*)</kbd>`, 'i').exec(html);
    assert.ok(匹配, `${编号} 缺少 <kbd>`);
    assert.match(匹配[1], new RegExp(`data-提示动作="${动作}"`), `${编号} 的 <kbd> 必须由 data-提示动作="${动作}" 从键位表解析`);
    assert.equal(匹配[2].trim(), '', `${编号} 的 <kbd> 不得再写死键名（当前「${匹配[2].trim()}」）`);
  }
});

test('文案_F278改键后玩法键帽随之变化', () => {
  const 原绑定 = 取当前绑定();
  try {
    设置当前绑定({ ...原绑定, 玩法提交: ['KeyG'], 玩法结算: ['KeyT'], 玩法放弃: ['KeyB'] });
    assert.equal(提示文本('玩法提交', '键盘'), 'G');
    assert.equal(提示文本('玩法结算', '键盘'), 'T');
    assert.equal(提示文本('玩法放弃', '键盘'), 'B');
    设置当前绑定(原绑定);
    assert.equal(提示文本('玩法提交', '键盘'), 'Space', '默认玩法提交应是空格');
    assert.equal(提示文本('玩法结算', '键盘'), 'F', '默认玩法结算应是 F');
    assert.equal(提示文本('玩法放弃', '键盘'), 'Q', '默认玩法放弃应是 Q');
  } finally {
    设置当前绑定(原绑定);
  }
});

test('文案_F278安装输入设备切换时把玩法键帽填进kbd', () => {
  type 假键帽 = { dataset: Record<string, string>; textContent: string };
  const 键帽: 假键帽[] = [
    { dataset: { 提示动作: '玩法提交' }, textContent: '' },
    { dataset: { 提示动作: '玩法结算' }, textContent: '' },
    { dataset: { 提示动作: '玩法放弃' }, textContent: '' }
  ];
  const 文档 = {
    body: { dataset: {} as Record<string, string> },
    querySelectorAll: () => 键帽,
    addEventListener: () => {},
    removeEventListener: () => {}
  } as unknown as Document;
  const 句柄 = 安装输入设备切换({ 文档, 初始: '键盘' });
  try {
    assert.equal(键帽[0].textContent, 'Space');
    assert.equal(键帽[1].textContent, 'F');
    assert.equal(键帽[2].textContent, 'Q');
  } finally {
    句柄.销毁();
  }
});

test('文案_暂停页六个标签切英文后aria-label不含中文', async () => {
  const 键们 = ['暂停.地图', '暂停.游戏', '暂停.商店', '暂停.帮助', '暂停.摄影棚', '暂停.设置'];
  const html = readFileSync(new URL('../../client/ui/界面/暂停/暂停面板.vue', import.meta.url), 'utf8');
  for (const 键 of 键们) assert.ok(html.includes(`data-i18n-aria="${键}"`), `暂停面板.vue 缺 data-i18n-aria="${键}"`);
  const 存储 = new Map<string, string>();
  const 原始 = 装桩存储(存储);
  try {
    await 确保语言载入('en-US');
    存储.set('leonida.language', 'en-US');
    const 节点们 = 键们.map(键 => ({
      属性: {} as Record<string, string>,
      getAttribute(名: string) { return 名 === 'data-i18n-aria' ? 键 : (this.属性[名] ?? null); },
      setAttribute(名: string, 值: string) { this.属性[名] = 值; }
    }));
    const 根 = { querySelectorAll: (选择器: string) => 选择器 === '[data-i18n-aria]' ? 节点们 : [] };
    填充界面(根 as unknown as ParentNode);
    for (const 节点 of 节点们) {
      const 值 = 节点.属性['aria-label'] ?? '';
      assert.ok(值.length > 0, 'aria-label 未填充');
      assert.equal(/[\u4e00-\u9fff]/.test(值), false, `切 en 后 aria-label 仍含中文：${值}`);
    }
  } finally {
    还原存储(原始);
  }
});

test('文案_F1抢劫面板键帽由键位表解析而非写死', () => {
  const html = readFileSync(new URL('../../client/ui/界面/抢劫/抢劫HUD.vue', import.meta.url), 'utf8');
  const 抢劫 = /id="robbery-action"[^>]*>\s*<kbd([^>]*)>([^<]*)<\/kbd>/.exec(html);
  assert.ok(抢劫, 'robbery-action 缺少 <kbd>');
  assert.match(抢劫[1], /data-提示动作="交互"/, '抢劫动作键帽必须由 data-提示动作="交互" 解析');
  assert.equal(抢劫[2].trim(), '', '抢劫动作键帽不得写死字母');
  const 控场 = /id="heist-control"[^>]*>\s*<kbd([^>]*)>([^<]*)<\/kbd>/.exec(
    readFileSync(new URL('../../client/ui/界面/抢劫/小游戏.vue', import.meta.url), 'utf8')
  );
  assert.ok(控场, 'heist-control 缺少 <kbd>');
  assert.match(控场[1], /data-提示动作="控场"/, '抢劫控场键帽必须由 data-提示动作="控场" 解析');
  assert.equal(控场[2].trim(), '', '抢劫控场键帽不得写死字母');
  const 存储 = new Map<string, string>();
  const 原始 = 装桩存储(存储);
  try {
    存储.set('leonida.language', 'zh-CN');
    assert.equal(提示文本('控场', '键盘'), 'F', '控场默认键应是 F');
    assert.equal(提示文本('交互', '键盘'), '右键', '交互默认键应是鼠标右键，写死 E 与输入方案不符');
  } finally {
    还原存储(原始);
  }
});

test('文案_F324过场接管向getWorldDirection传真正的Vector3', () => {
  let 收到: unknown = null;
  const 相机 = {
    position: {
      x: 1, y: 2, z: 3,
      set(甲: number, 乙: number, 丙: number) { this.x = 甲; this.y = 乙; this.z = 丙; },
      copy(源: { x: number; y: number; z: number }) { this.x = 源.x; this.y = 源.y; this.z = 源.z; }
    },
    fov: 56,
    quaternion: { clone: () => ({}), copy: () => {} },
    getWorldDirection(目标: { set?: (x: number, y: number, z: number) => unknown }) {
      if (typeof 目标?.set !== 'function') throw new TypeError('target.set is not a function');
      收到 = 目标;
      目标.set(-1, 0, 0);
      return 目标;
    },
    updateProjectionMatrix: () => {}
  };
  const 过场 = new 过场镜头({ 相机系统: { camera: 相机 }, 文档: null, 窗口: null, 射线检测: () => false });
  过场.接管();
  assert.ok(收到 instanceof Vector3, 'getWorldDirection 的 target 必须是 THREE.Vector3 实例，平对象会在 three 内部 target.set 抛 TypeError');
  assert.equal(过场.接管中(), true);
  过场.销毁();
});

test('文案_经济面板组件文案走翻译键且中英齐全', () => {
  const 文件们 = [
    'client/ui/界面/经济/界面经济面板.vue',
    'client/ui/界面/经济/商店.vue',
    'client/ui/界面/经济/赌场.vue'
  ];
  const 键们 = new Set<string>();
  for (const 文件 of 文件们) {
    const 源 = readFileSync(new URL(`../../${文件}`, import.meta.url), 'utf8');
    for (const 匹 of 源.matchAll(/(?:取文本|文本)\(\s*'([^']+)'/g)) 键们.add(匹[1]);
    for (const 匹 of 源.matchAll(/data-i18n(?:-aria|-title|-alt|-ph)?="([^"]+)"/g)) 键们.add(匹[1]);
  }
  assert.ok(键们.size >= 8, `经济面板组件引用的文案键过少：${键们.size}`);
  for (const 键 of 键们) {
    assert.ok(zh文本[键 as keyof typeof zh文本]?.length > 0, `${键} 中文为空`);
    assert.notEqual(zh文本[键 as keyof typeof zh文本], 键, `${键} 中文取成了键名`);
    assert.ok(en文本[键 as keyof typeof en文本]?.length > 0, `${键} 英文为空`);
    assert.notEqual(en文本[键 as keyof typeof en文本], 键, `${键} 英文取成了键名`);
  }
  const 根 = readFileSync(new URL('../../client/ui/界面/界面根.vue', import.meta.url), 'utf8');
  assert.ok(根.includes('data-i18n-aria="经济.面板"'), '界面根经济壳必须挂翻译属性');
  assert.ok(zh文本['经济.面板' as keyof typeof zh文本]?.length > 0);
  assert.ok(en文本['经济.面板' as keyof typeof en文本]?.length > 0);
});
