import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 快照字段全集, 快照可选字段, 快照结构版本, 快照最大账号长度, 校验玩家全量快照, 校验服务端消息, type 玩家全量快照 } from '../../shared/domain/快照校验.js';
import { 导出玩家快照字段, 从存档创建玩家, 初始玩家存档 } from '../../shared/domain/玩家状态.js';
import { 客户端越权字段 } from '../../shared/domain/存档.js';
import { 解析客户端消息, 解析下线快照请求, 下线快照端点 } from '../../shared/protocol/消息协议.js';

const 期望字段全集 = [
  'schemaVersion', '更新时间',
  '账号', '角色', '位置', '朝向', '室内', '本地模式', '生命', '护甲', '体力', '卡路里',
  '现金', '银行', '筹码', '武器表', '当前武器', '携行', '副手', '物品栏', '收藏',
  '任务进度', '任务步骤', '原生任务存档', '挑战', '成就', '完成度', '服装', '探索',
  '钓鱼图鉴', '竞速最佳圈速', '篮球状态', '专注', '水下发现', '氧气', '通缉', '犯罪识别', '犯罪记录',
  '主角档案', '主角存档表', '战斗冷却', '篮球冷却', '设置',
  '存档槽位', '游玩秒数', '地名', '位置更新审计时间', '载具', '载具座位', '修订号', 'slots'
];

function 样例快照(带槽 = true): 玩家全量快照 {
  const 快照: 玩家全量快照 = {
    schemaVersion: 快照结构版本,
    修订号: 7,
    更新时间: 1_700_000_000_000,
    账号: '账号甲',
    角色: 'lucia',
    位置: { x: 120.5, y: 1.2, z: -340.25 },
    朝向: 0.5,
    室内: { 场所: '公寓-1', x: 1.5, z: -2.5, 旋转: 0.25, 朝向: 1.5 },
    本地模式: 'person',
    生命: 80,
    护甲: 20,
    体力: 90,
    卡路里: 2400,
    现金: 48250,
    银行: 12000,
    筹码: 300,
    武器表: { fists: { magazine: 0, reserve: 0 }, pistol: { magazine: 7, reserve: 40 } },
    当前武器: 'pistol',
    携行: { 主手: ['pistol'] },
    副手: { 武器id: 'pistol', magazine: 3, reserve: 9 },
    物品栏: { 槽: [{ 物品id: 'food', 数量: 2 }] },
    收藏: ['收藏卡-01'],
    任务进度: { 'welcome-vice-city': 1 },
    任务步骤: { 'welcome-vice-city': 2 },
    原生任务存档: { 版本: 1, 活动任务: null, 任务: {}, 已错过: [] },
    挑战: { 挑战完成: [], 金牌: [], 奖励已发: [] },
    成就: {},
    完成度: {},
    服装: {},
    探索: { 室内: [], 载具: ['car-1'], 地名: [] },
    钓鱼图鉴: [],
    竞速最佳圈速: { '竞速-1': 12345 },
    篮球状态: { 得分: 3, 投篮数: 5, 冷却到: 0, 篮筐完成表: [] },
    专注: { 值: 40, 增益记录: [1, 2] },
    水下发现: ['水下-1'],
    氧气: 90,
    通缉: { 等级: 2, 热度: 30 },
    犯罪识别: { 类型: 'none' },
    犯罪记录: { shot_fired: 1 },
    主角档案: {
      lucia: { 卡路里: 2400, 体力: 90, 犯罪统计: {} },
      jason: { 卡路里: 2000, 体力: 80, 犯罪统计: {} }
    },
    主角存档表: {
      lucia: { 位置: { x: 1, y: 0, z: 2 }, 生命: 80, 通缉: { 等级: 2, 热度: 30 }, 携行: { 主手: ['pistol'] }, 现金: 48250 },
      jason: { 位置: { x: 3, y: 0, z: 4 }, 生命: 70, 通缉: { 等级: 0, 热度: 0 }, 携行: {}, 现金: 100 }
    },
    战斗冷却: { 上次开火: 1, 换弹结束: 2, 切换结束: 3 },
    篮球冷却: 0,
    设置: { 音频: { ambient: 0.5 }, 声音: true },
    存档槽位: 'auto',
    游玩秒数: 3600,
    地名: '维诺斯',
    位置更新审计时间: 1_700_000_000_000,
    载具: {
      'car-1': {
        型号: '轿车',
        归属玩家: '账号甲',
        位置: { x: 120.5, y: 0, z: -340.25 },
        朝向: 0.5,
        损伤: { 前: 12, 后: 0, 左: 0, 右: 0, 顶: 0 },
        储物: [{ 物品id: 'food', 数量: 2 }],
        改装: { 引擎: 2 },
        停放状态: '世界',
        座位占用: [{ 座位: 'driver', 玩家id: '账号甲' }],
        最后有人At: 1_700_000_000_000
      }
    },
    载具座位: { 载具id: 'car-1', 座位: 'driver' },
    slots: {}
  };
  if (带槽) {
    快照.slots['1'] = { 槽位: '1', 名称: '第一章', 保存时间: 1_700_000_000_000, 修订号: 5, 快照: 样例快照(false) };
  }
  return 快照;
}

test('快照字段全集_与勘察序列逐项一致', () => {
  assert.deepEqual([...快照字段全集], 期望字段全集);
  assert.deepEqual(Object.keys(样例快照()).sort(), [...快照字段全集].sort());
});

test('快照校验_完整合法快照通过', () => {
  const 结果 = 校验玩家全量快照(样例快照());
  assert.equal(结果.ok, true, JSON.stringify(结果));
});

test('快照校验_版本修订号更新时间非法一律拒收', () => {
  assert.equal(校验玩家全量快照({ ...样例快照(), schemaVersion: 快照结构版本 + 1 }).ok, false);
  assert.equal(校验玩家全量快照({ ...样例快照(), 修订号: -1 }).ok, false);
  assert.equal(校验玩家全量快照({ ...样例快照(), 更新时间: '现在' }).ok, false);
});

test('快照校验_经济字段与坐标越界拒收', () => {
  assert.equal(校验玩家全量快照({ ...样例快照(), 现金: -1 }).ok, false);
  assert.equal(校验玩家全量快照({ ...样例快照(), 银行: 1e13 }).ok, false);
  assert.equal(校验玩家全量快照({ ...样例快照(), 位置: { x: 999999, y: 0, z: 0 } }).ok, false);
  assert.equal(校验玩家全量快照({ ...样例快照(), 朝向: 'east' }).ok, false);
});

test('快照校验_载具块十个字段缺一不可', () => {
  const 载具 = 样例快照().载具['car-1'];
  assert.deepEqual(Object.keys(载具).sort(), ['位置', '损伤', '最后有人At', '储物', '型号', '停放状态', '朝向', '归属玩家', '改装', '座位占用'].sort());
  const 残缺 = { ...载具 } as Record<string, unknown>;
  delete 残缺.座位占用;
  assert.equal(校验玩家全量快照({ ...样例快照(), 载具: { 'car-1': 残缺 } }).ok, false);
  const 坏停放 = { ...载具, 停放状态: '飞行中' };
  assert.equal(校验玩家全量快照({ ...样例快照(), 载具: { 'car-1': 坏停放 } }).ok, false);
});

test('快照校验_槽位集合里的嵌套快照同样被校验', () => {
  const 快照 = 样例快照();
  快照.slots['1'].快照.现金 = -5;
  assert.equal(校验玩家全量快照(快照).ok, false);
  const 浅层 = 样例快照();
  浅层.slots['1'].快照.slots = { '1': 浅层.slots['1'] };
  assert.equal(校验玩家全量快照(浅层).ok, false);
});

test('快照校验_非对象与缺字段拒收', () => {
  assert.equal(校验玩家全量快照(null).ok, false);
  assert.equal(校验玩家全量快照('快照').ok, false);
  const 缺 = 样例快照() as Record<string, unknown>;
  delete 缺.位置;
  assert.equal(校验玩家全量快照(缺).ok, false);
});

test('协议收口_save:save只剩槽位意图与越权字段名', () => {
  const 解析 = 解析客户端消息(JSON.stringify({
    type: 'save:save',
    槽位: '2',
    位置: { x: 1, y: 0, z: 2 },
    朝向: 1,
    当前武器: 'pistol',
    任务进度: [{ id: 'a', 状态: '进行中', 步骤: 1 }],
    游玩秒数: 99,
    地名: '维诺斯'
  }));
  assert.ok(解析);
  assert.deepEqual(解析, { type: 'save:save', 槽位: '2', 越权字段: ['位置', '朝向', '当前武器', '任务进度', '游玩秒数', '地名'] });
});

test('协议收口_save:load只保留槽位意图不再接收位置任务武器', () => {
  const 解析 = 解析客户端消息(JSON.stringify({
    type: 'save:load',
    槽位: '1',
    内容: {
      位置: { x: 120.5, y: 1.2, z: -340.25 },
      朝向: 0.5,
      现金: 1e12,
      银行: 1e12,
      武器: { pistol: { magazine: 999, reserve: 100000 } },
      物品栏: [{ 物品: 'food', 数量: 999 }],
      收藏: ['收藏卡-01'],
      载具: 'car-1',
      原生任务存档: { 版本: 1, 活动任务: null, 任务: {}, 已错过: [] }
    }
  }));
  assert.ok(解析);
  assert.deepEqual(Object.keys(解析!).sort(), ['type', '槽位', '越权字段'].sort());
  assert.deepEqual(解析!.type === 'save:load' ? 解析!.越权字段 : [], ['现金', '银行', '武器', '物品栏', '收藏', '载具', '位置', '朝向', '原生任务存档']);
});

test('协议收口_旧客户端带载荷报文不被拒绝只是忽略载荷', () => {
  assert.ok(解析客户端消息(JSON.stringify({ type: 'save:save', 槽位: '1', 位置: { x: 1, y: 0, z: 2 }, 现金: 999 })));
  assert.ok(解析客户端消息(JSON.stringify({ type: 'save:load', 槽位: '1', 位置: { x: 1, y: 0, z: 2 }, 现金: 999 })));
  assert.ok(解析客户端消息(JSON.stringify({ type: 'save:load', 内容: { 位置: { x: 1, y: 0, z: 2 } } })));
  assert.equal(解析客户端消息(JSON.stringify({ type: 'save:load' })), null);
});

test('协议收口_越权字段清单覆盖经济与权威只读字段', () => {
  for (const 字段 of ['现金', '银行', '武器', '物品栏', '收藏', '载具', '位置', '朝向', '当前武器', '任务进度', '原生任务存档']) {
    assert.ok(客户端越权字段.includes(字段), 字段);
  }
});

test('协议_动作编排与街面事件消息通过服务端消息校验', () => {
  assert.equal(校验服务端消息({ type: 'action:started', 编排id: '编排-1', 动作: '推摔', 发起者: '甲', 阶段: '前摇', 开始于: 1 }).ok, true);
  assert.equal(校验服务端消息({ type: 'action:started', 编排id: '编排-1', 动作: '推摔', 发起者: '甲', 阶段: '乱写', 开始于: 1 }).ok, false);
  assert.equal(校验服务端消息({ type: 'action:resolved', 编排id: '编排-1', 动作: '推摔', 发起者: '甲', 结果: '命中', 命中帧: 2, 收招: 3 }).ok, true);
  assert.equal(校验服务端消息({ type: 'action:resolved', 编排id: '编排-1', 动作: '推摔', 发起者: '甲', 结果: '乱写', 命中帧: 2, 收招: 3 }).ok, false);
  assert.equal(校验服务端消息({ type: 'street:observe', 观察id: '观察-1', 等级: 2, 持续秒: 12, 发生于: 5 }).ok, true);
  assert.equal(校验服务端消息({ type: 'street:report', 报案id: '报案-1', 等级: 4, 发生于: 6 }).ok, true);
  assert.equal(校验服务端消息({ type: 'street:report', 报案id: '报案-1', 等级: '高', 发生于: 6 }).ok, false);
});

test('下线快照_端点同源相对路径且请求体只允许幂等键与令牌', () => {
  assert.equal(下线快照端点.startsWith('/'), true);
  assert.equal(/^[a-z]+:/i.test(下线快照端点), false);
  const 合法 = 解析下线快照请求({ 请求id: '请求-1', 会话令牌: '令牌' });
  assert.equal(合法.成功, true);
  const 越权 = 解析下线快照请求({ 请求id: '请求-1', 会话令牌: '令牌', 位置: { x: 1, y: 0, z: 2 } });
  assert.equal(越权.成功, false);
  assert.equal(越权.成功 === false ? 越权.原因 : '', '携带权威字段');
  const 缺键 = 解析下线快照请求({ 会话令牌: '令牌' });
  assert.equal(缺键.成功, false);
});

test('快照投影_位置朝向与设置进入玩家快照字段', () => {
  const 玩家 = 从存档创建玩家('快照甲', '测试', 初始玩家存档());
  玩家.position = { x: -1858.3, y: 0, z: -2986.6 };
  玩家.heading = 1.234;
  const 字段 = 导出玩家快照字段(玩家);
  assert.deepEqual(字段.位置, { x: -1858.3, y: 0, z: -2986.6 });
  assert.equal(字段.朝向, 1.234);
  assert.equal(字段.生命, 100);
  assert.equal(字段.现金, 500);
});

test('快照校验_缺字段逐字段可判定且明细为字段名', () => {
  for (const 字段 of 快照字段全集) {
    const 快照 = 样例快照() as unknown as Record<string, unknown>;
    delete 快照[字段];
    const 结果 = 校验玩家全量快照(快照);
    if (快照可选字段.includes(字段)) {
      assert.equal(结果.ok, true, `${字段} 属可选字段，缺省必须放行（老库文档没有这个键）`);
      continue;
    }
    assert.equal(结果.ok, false, 字段);
    if (字段 === 'schemaVersion') {
      assert.equal(结果.原因, '版本不符', 字段);
      continue;
    }
    assert.equal(结果.原因, '缺少字段', 字段);
    assert.equal(结果.明细, 字段, 字段);
  }
});

test('快照校验_多字段按未知字段拒收并指明键名', () => {
  const 结果 = 校验玩家全量快照({ ...样例快照(), 未知列: 1 });
  assert.equal(结果.原因, '未知字段');
  assert.equal(结果.明细, '未知列');
});

test('快照校验_类型错与数值越界与文本超长分别可判定且带实测值', () => {
  const 类型错结果 = 校验玩家全量快照({ ...样例快照(), 现金: '5' });
  assert.equal(类型错结果.原因, '类型不符');
  assert.equal(类型错结果.明细, '现金: 期望 number，实测 string(1) "5"');
  const 越界结果 = 校验玩家全量快照({ ...样例快照(), 现金: -1 });
  assert.equal(越界结果.原因, '数值越界');
  assert.equal(越界结果.明细, '现金: 期望 0..1000000000000，实测 -1');
  const 文本结果 = 校验玩家全量快照({ ...样例快照(), 账号: 'x'.repeat(快照最大账号长度 + 1) });
  assert.equal(文本结果.原因, '文本超长');
  assert.equal(文本结果.明细, `账号: 期望 ≤${快照最大账号长度}，实测 ${快照最大账号长度 + 1}`);
  const 对象错 = 校验玩家全量快照({ ...样例快照(), 设置: '无' });
  assert.equal(对象错.原因, '类型不符');
  assert.equal(对象错.明细, '设置: 期望 object，实测 string(1) "无"');
});

test('快照校验_版本旧与版本新都归版本不符', () => {
  const 旧 = 校验玩家全量快照({ ...样例快照(), schemaVersion: 0 });
  assert.equal(旧.原因, '版本不符');
  assert.ok((旧.明细 ?? '').includes('0'));
  const 新 = 校验玩家全量快照({ ...样例快照(), schemaVersion: 快照结构版本 + 1 });
  assert.equal(新.原因, '版本不符');
});

test('快照校验_载具块按四类判定且明细带路径', () => {
  const 原件 = 样例快照().载具['car-1'];
  const 缺块 = { ...原件 } as Record<string, unknown>;
  delete 缺块.座位占用;
  const 缺 = 校验玩家全量快照({ ...样例快照(), 载具: { 'car-1': 缺块 } });
  assert.equal(缺.原因, '缺少字段');
  assert.equal(缺.明细, '载具.car-1.座位占用');
  const 多 = 校验玩家全量快照({ ...样例快照(), 载具: { 'car-1': { ...原件, 车牌: 'X' } } });
  assert.equal(多.原因, '未知字段');
  assert.equal(多.明细, '载具.car-1.车牌');
  const 型 = 校验玩家全量快照({ ...样例快照(), 载具: { 'car-1': { ...原件, 朝向: '北' } } });
  assert.equal(型.原因, '类型不符');
  assert.equal(型.明细, '载具.car-1.朝向: 期望 number，实测 string(1) "北"');
  const 枚举 = 校验玩家全量快照({ ...样例快照(), 载具: { 'car-1': { ...原件, 停放状态: '飞行中' } } });
  assert.equal(枚举.原因, '类型不符');
  assert.equal(枚举.明细, '载具.car-1.停放状态: 期望 枚举 世界/停放/被盗/已售，实测 string(3) "飞行中"');
});

test('快照校验_槽位条目缺字段与多字段可判定', () => {
  const 多 = 样例快照();
  (多.slots['1'] as unknown as Record<string, unknown>).备注 = '多出来';
  const 多结果 = 校验玩家全量快照(多);
  assert.equal(多结果.原因, '未知字段');
  assert.equal(多结果.明细, 'slots.1.备注');
  const 缺 = 样例快照();
  delete (缺.slots['1'] as unknown as Record<string, unknown>).名称;
  const 缺结果 = 校验玩家全量快照(缺);
  assert.equal(缺结果.原因, '缺少字段');
  assert.equal(缺结果.明细, 'slots.1.名称');
  const 内层 = 样例快照();
  (内层.slots['1'].快照 as unknown as Record<string, unknown>).多余 = 1;
  const 内层结果 = 校验玩家全量快照(内层);
  assert.equal(内层结果.原因, '未知字段');
  assert.equal(内层结果.明细, 'slots.1.快照.多余');
});

test('协议收口_越权字段名都能在快照字段全集里找到或属旧客户端别名', () => {
  const 旧别名 = new Set(['武器', '背包']);
  for (const 字段 of 客户端越权字段) {
    assert.ok((快照字段全集 as readonly string[]).includes(字段) || 旧别名.has(字段), 字段);
  }
});

test('协议_街面观察两端共用同一份字段清单且对象id合法才放行', () => {
  const 载荷 = { type: 'street:observe', 观察id: '观察-1', 等级: 2, 持续秒: 3, 发生于: 4, 对象id: '目标-1', 位置: { x: 1, y: 0, z: 2 } };
  assert.ok(解析客户端消息(JSON.stringify(载荷)));
  assert.equal(校验服务端消息(载荷).ok, true);
  assert.equal(解析客户端消息(JSON.stringify({ ...载荷, 对象id: '' })), null);
  assert.equal(校验服务端消息({ ...载荷, 对象id: '' }).ok, false);
  assert.equal(解析客户端消息(JSON.stringify({ ...载荷, 对象id: 'x'.repeat(65) })), null);
  assert.equal(校验服务端消息({ ...载荷, 对象id: 'x'.repeat(65) }).ok, false);
});

test('协议_街面报案与观察共用等级枚举且目击者受限', () => {
  assert.equal(校验服务端消息({ type: 'street:report', 报案id: '报案-1', 等级: 4, 发生于: 6, 目击者: ['甲', '乙'], 观察id: '观察-1' }).ok, true);
  assert.equal(校验服务端消息({ type: 'street:report', 报案id: '报案-1', 等级: 5, 发生于: 6 }).ok, false);
  assert.equal(校验服务端消息({ type: 'street:report', 报案id: '报案-1', 等级: 1, 发生于: 6, 目击者: '甲' }).ok, false);
});
