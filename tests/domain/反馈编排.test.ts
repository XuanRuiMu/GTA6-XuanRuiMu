import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import {
  通知通道清单, 通知通道英文名, 可关闭通道清单, 反馈类别清单, 反馈定义表,
  默认通知偏好, 归一化通知偏好, 通知偏好存储键, 命中标记档位, 命中标记档表,
  反馈档位预算表, 取反馈预算, 投递反馈, 反馈差异项, 是玩法反馈, 轻冲击适用, 反馈帧预算占比,
  反馈载体清单, 反馈直出模块表, 取反馈音效种类,
  type 反馈类别, type 通知偏好, type 反馈载体
} from '../../shared/domain/反馈编排.js';
import { 档位目标帧时间 } from '../../shared/domain/性能预算.js';
import { 解析画质档位 } from '../../shared/domain/画质档.js';

const 战斗六类: readonly 反馈类别[] = ['轻击命中', '重击命中', '击倒', '被格挡', '完美格挡', '抢车成功'];

function 偏好(覆盖: Partial<通知偏好> = {}): 通知偏好 {
  return { ...默认通知偏好, ...覆盖 };
}

test('通知通道_三层加系统错误_英文名对齐原版口径', () => {
  assert.deepEqual([...通知通道清单], ['帮助文本', '滚动播报', '弹出提示', '系统错误']);
  assert.deepEqual([...可关闭通道清单], ['帮助文本', '滚动播报', '弹出提示']);
  assert.equal(通知通道英文名.帮助文本, 'Help Text');
  assert.equal(通知通道英文名.滚动播报, 'Ticker Feed');
  assert.equal(通知通道英文名.弹出提示, 'Pop-ups');
  assert.equal(通知通道英文名.系统错误, 'System');
});

test('通知偏好_非布尔按各自默认值回落_不得统一取某一项的默认', () => {
  const 默 = { 帮助文本: true, 滚动播报: false, 弹出提示: true };
  assert.deepEqual(归一化通知偏好({ 帮助文本: '乱写', 滚动播报: 1, 弹出提示: null }, 默), 默);
  assert.deepEqual(归一化通知偏好({ 滚动播报: true }, 默), { 帮助文本: true, 滚动播报: true, 弹出提示: true });
  assert.deepEqual(归一化通知偏好({}, 默), 默);
});

test('画质档别名_与画质档解析器一致_不得把high降级成medium', () => {
  for (const 别名 of ['ultra', '高', '中', '低', 'high', 'medium', 'low', '不存在的档']) {
    assert.equal(取反馈预算(别名).档位, 解析画质档位(别名) ?? 'medium', 别名);
  }
  assert.equal(取反馈预算('ultra').档位, 'high');
  assert.equal(取反馈预算('高').档位, 'high');
  assert.equal(取反馈预算('ultra').顿帧毫秒上限, 取反馈预算('high').顿帧毫秒上限);
  assert.equal(取反馈预算('ultra').允许镜头冲击, true);
  assert.equal(取反馈预算('低').档位, 'low');
});

test('通知偏好_三类可分别关闭_归一化对非法值回落默认', () => {
  assert.deepEqual(归一化通知偏好(null), 默认通知偏好);
  assert.deepEqual(归一化通知偏好({ 帮助文本: false }), { 帮助文本: false, 滚动播报: true, 弹出提示: true });
  assert.deepEqual(归一化通知偏好({ 滚动播报: '关' }), 默认通知偏好, '非布尔必须回落默认');
  assert.deepEqual(归一化通知偏好({ 弹出提示: 0 }), 默认通知偏好, '非布尔必须回落默认');
  assert.deepEqual(归一化通知偏好({ 弹出提示: false }), { 帮助文本: true, 滚动播报: true, 弹出提示: false });
  assert.equal(typeof 通知偏好存储键, 'string');
  assert.ok(通知偏好存储键.length > 0);
});

test('通知路由_关闭某类后该类返回空_其余不受影响', () => {
  const 弹出 = 投递反馈({ 类别: '轻击命中', 偏好: 偏好({ 弹出提示: false }) });
  assert.equal(弹出, null, '弹出提示关闭后轻击命中不得投递');
  const 播报 = 投递反馈({ 类别: '任务', 偏好: 偏好({ 弹出提示: false }) });
  assert.ok(播报, '滚动播报类别不受弹出提示开关影响');
  assert.equal(播报?.通道, '滚动播报');
  const 帮助 = 投递反馈({ 类别: '上下文提示', 偏好: 偏好({ 帮助文本: false }) });
  assert.equal(帮助, null);
  const 全开 = 投递反馈({ 类别: '轻击命中' });
  assert.ok(全开);
  assert.equal(全开?.通道, '弹出提示');
});

test('玩法反馈_一律不落系统错误通道_只有系统错误走横幅', () => {
  for (const 类别 of 反馈类别清单) {
    const 投递 = 投递反馈({ 类别 });
    if (类别 === '系统错误') {
      assert.equal(投递?.通道, '系统错误', '系统错误才允许走横幅');
      continue;
    }
    assert.equal(是玩法反馈(类别), true, 类别);
    assert.notEqual(投递?.通道, '系统错误', 类别);
  }
});

test('反馈定义_每类字段齐全且通道合法', () => {
  assert.deepEqual([...反馈类别清单].sort(), Object.keys(反馈定义表).sort());
  for (const 类别 of 反馈类别清单) {
    const 定义 = 反馈定义表[类别];
    assert.ok(定义, 类别);
    assert.ok(通知通道清单.includes(定义.通道), 类别);
    assert.ok(['目标屏幕位置', '世界点投影', '屏幕边缘方向', '屏幕中心', '屏幕顶部', '无'].includes(定义.锚点), 类别);
    assert.ok(定义.字体层级 >= 0, 类别);
    assert.ok(定义.曲线.入毫秒 >= 0 && 定义.曲线.停毫秒 >= 0 && 定义.曲线.退毫秒 >= 0, 类别);
    assert.ok(['同类计数合并', '独立槽', '同类合并'].includes(定义.堆叠), 类别);
    assert.ok(定义.镜头.震动 >= 0 && 定义.镜头.缩放 >= 0, 类别);
    assert.equal(typeof 定义.镜头.方向冲击, 'boolean', 类别);
    assert.equal(typeof 定义.可降级, 'boolean', 类别);
    assert.ok(定义.音效id === null || typeof 定义.音效id === 'string', 类别);
  }
});

test('反馈区分_战斗六类两两至少两项不同', () => {
  for (const 甲 of 战斗六类) {
    for (const 乙 of 战斗六类) {
      if (甲 === 乙) continue;
      const 差异 = 反馈差异项(反馈定义表[甲], 反馈定义表[乙]);
      assert.ok(差异.length >= 2, 甲 + ' 与 ' + 乙 + ' 只差 ' + 差异.join('/'));
    }
  }
  assert.equal(反馈定义表.轻击命中.配色, '白');
  assert.equal(反馈定义表.轻击命中.图形, '弧');
  assert.equal(反馈定义表.重击命中.配色, '金');
  assert.equal(反馈定义表.击倒.配色, '红');
  assert.equal(反馈定义表.击倒.图形, '爆裂');
  assert.equal(反馈定义表.被格挡.配色, '蓝');
  assert.equal(反馈定义表.被格挡.图形, '盾裂');
  assert.equal(反馈定义表.完美格挡.配色, '白金');
  assert.equal(反馈定义表.完美格挡.图形, '闪');
  assert.equal(反馈定义表.抢车成功.配色, '橙');
});

test('命中标记_白命中_黄致残未杀_红击杀', () => {
  assert.equal(命中标记档位({}), '白');
  assert.equal(命中标记档位({ 致残: true }), '黄');
  assert.equal(命中标记档位({ 击杀: true }), '红');
  assert.equal(命中标记档位({ 击杀: true, 致残: true }), '红', '击杀优先于致残');
  assert.equal(命中标记档位({ 击杀: '是' }), '白', '非布尔不得当击杀');
  assert.equal(命中标记档表.命中, '白');
  assert.equal(命中标记档表.致残, '黄');
  assert.equal(命中标记档表.击杀, '红');
});

test('顿帧_命中类落在四十到九十毫秒且非命中类为零', () => {
  for (const 类别 of ['轻击命中', '重击命中', '击倒', '完美格挡', '处决'] as const) {
    const 顿帧 = 反馈定义表[类别].顿帧毫秒;
    assert.ok(顿帧 >= 40 && 顿帧 <= 90, 类别 + ' 顿帧 ' + 顿帧);
  }
  assert.equal(反馈定义表.任务.顿帧毫秒, 0);
  assert.equal(反馈定义表.上下文提示.顿帧毫秒, 0);
});

test('上下文提示与笔记弹窗类存在且各自通道不同', () => {
  assert.ok(反馈类别清单.includes('上下文提示'));
  assert.ok(反馈类别清单.includes('笔记弹窗'));
  assert.equal(反馈定义表.上下文提示.通道, '帮助文本');
  assert.equal(反馈定义表.笔记弹窗.通道, '弹出提示');
});

test('画质分档_low与medium不突破性能预算_high可全开', () => {
  for (const 档位 of ['low', 'medium', 'high'] as const) {
    const 预算 = 取反馈预算(档位);
    assert.equal(预算.档位, 档位);
    assert.ok(预算.同屏条目上限 > 0, 档位);
    const 占用毫秒 = 预算.同屏条目上限 * 预算.每条毫秒;
    assert.ok(占用毫秒 <= 档位目标帧时间(档位) * 反馈帧预算占比 + 1e-9, 档位 + ' 反馈占用 ' + 占用毫秒);
    assert.ok(预算.顿帧毫秒上限 <= 90, 档位);
  }
  assert.equal(取反馈预算('low').允许顿帧, true);
  assert.equal(取反馈预算('low').允许镜头冲击, false);
  assert.equal(取反馈预算('low').世界投影上限, 0);
  assert.equal(取反馈预算('low').顿帧毫秒上限, 45);
  assert.equal(取反馈预算('medium').允许顿帧, true);
  assert.equal(取反馈预算('medium').允许镜头冲击, true);
  assert.equal(取反馈预算('medium').世界投影上限, 3);
  assert.equal(取反馈预算('medium').顿帧毫秒上限, 90);
  assert.equal(取反馈预算('high').允许顿帧, true);
  assert.equal(取反馈预算('high').允许镜头冲击, true);
  assert.ok(取反馈预算('high').顿帧毫秒上限 >= 90);
  assert.deepEqual(Object.keys(反馈档位预算表).sort(), ['high', 'low', 'medium']);
});

test('投递反馈_low档去掉世界投影与镜头冲击_medium与high保留', () => {
  const 高 = 投递反馈({ 类别: '轻击命中', 档位: 'high' });
  assert.equal(高?.顿帧毫秒, 反馈定义表.轻击命中.顿帧毫秒);
  assert.equal(高?.锚点, 反馈定义表.轻击命中.锚点);
  const 中 = 投递反馈({ 类别: '轻击命中', 档位: 'medium' });
  assert.equal(中?.顿帧毫秒, 反馈定义表.轻击命中.顿帧毫秒);
  assert.equal(中?.镜头.震动, 反馈定义表.轻击命中.镜头.震动);
  const 低 = 投递反馈({ 类别: '轻击命中', 档位: 'low' });
  assert.equal(低?.顿帧毫秒, 40);
  assert.equal(低?.镜头.震动, 0);
  assert.equal(低?.镜头.方向冲击, false);
  const 低投影 = 投递反馈({ 类别: '收藏发现', 档位: 'low' });
  assert.equal(低投影?.锚点, '目标屏幕位置');
  assert.equal(低投影?.镜头.震动, 0);
  const 中投影 = 投递反馈({ 类别: '收藏发现', 档位: 'medium' });
  assert.equal(中投影?.锚点, '世界点投影');
});

test('减少动效_关闭顿帧与镜头冲击但保留通道与形状', () => {
  const 常 = 投递反馈({ 类别: '重击命中', 档位: 'high' });
  const 减 = 投递反馈({ 类别: '重击命中', 档位: 'high', 减少动效: true });
  assert.ok(常 && 减);
  assert.ok((常?.顿帧毫秒 ?? 0) > 0);
  assert.equal(减?.顿帧毫秒, 0);
  assert.equal(减?.镜头.震动, 0);
  assert.equal(减?.镜头.缩放, 0);
  assert.equal(减?.镜头.方向冲击, false);
  assert.equal(减?.图形, 常?.图形);
  assert.equal(减?.通道, 常?.通道);
});

test('静态断言_领域层不出现game-toast横幅写入', () => {
  const 根 = fileURLToPath(new URL('../../shared/domain/', import.meta.url));
  const 违规: string[] = [];
  for (const 文件 of readdirSync(根)) {
    if (!文件.endsWith('.ts')) continue;
    const 文本 = readFileSync(join(根, 文件), 'utf8');
    if (文本.includes('game-toast')) 违规.push(文件);
  }
  assert.deepEqual(违规, [], '领域层不得写入单一横幅槽位');
});

test('抢车成功_轻镜头冲击在medium与high档保留_low档与减少动效清零', () => {
  assert.equal(反馈定义表.抢车成功.轻镜头冲击, true);
  assert.equal(反馈定义表.轻击命中.轻镜头冲击, false);
  const 中 = 投递反馈({ 类别: '抢车成功', 档位: 'medium' });
  assert.ok(中);
  assert.equal(中?.轻镜头冲击, true);
  assert.equal(中?.镜头.震动, 0.22);
  assert.equal(中?.镜头.缩放, 0.03);
  assert.equal(中?.镜头.方向冲击, true);
  const 高 = 投递反馈({ 类别: '抢车成功', 档位: 'high' });
  assert.equal(高?.镜头.震动, 0.22);
  assert.equal(高?.镜头.缩放, 0.03);
  const 低 = 投递反馈({ 类别: '抢车成功', 档位: 'low' });
  assert.ok(低);
  assert.equal(低?.镜头.震动, 0);
  assert.equal(低?.镜头.缩放, 0);
  assert.equal(低?.镜头.方向冲击, false);
  const 减 = 投递反馈({ 类别: '抢车成功', 档位: 'high', 减少动效: true });
  assert.ok(减);
  assert.equal(减?.镜头.震动, 0);
  assert.equal(减?.镜头.缩放, 0);
  assert.equal(减?.镜头.方向冲击, false);
  const 轻中 = 投递反馈({ 类别: '轻击命中', 档位: 'medium' });
  assert.equal(轻中?.镜头.震动, 0.12);
  assert.equal(轻中?.镜头.缩放, 0);
});

test('轻冲击适用_仅抢车成功与被拽下车_处决与撞击类不叠加', () => {
  assert.equal(轻冲击适用('抢车成功'), true);
  assert.equal(轻冲击适用('被拽下车'), true);
  for (const 类别 of ['处决', '重击命中', '击倒', '轻击命中', '受击', '被格挡', '完美格挡', '上车', '下车', '任务', '系统错误'] as const) {
    assert.equal(轻冲击适用(类别), false, `${类别} 不得走轻冲击`);
  }
  assert.equal(轻冲击适用(undefined), false);
  assert.equal(轻冲击适用('未知类别'), false);
});

test('反馈定义_载体映射对齐K6分类表_直出类别有归属', () => {
  const 期望: Record<反馈类别, 反馈载体> = {
    轻击命中: '世界锚定',
    重击命中: '世界锚定',
    击倒: '世界锚定',
    被格挡: '世界锚定',
    完美格挡: '世界锚定',
    反击窗口: '帮助卡',
    处决: '世界锚定',
    被擒: '世界锚定',
    挣脱: '世界锚定',
    被拽下车: '无',
    抢车成功: '无',
    上车: '无',
    下车: '无',
    受击: '世界锚定',
    拾取: '右上微列表',
    任务: '右上微列表',
    上下文提示: '帮助卡',
    笔记弹窗: '结算卡',
    系统错误: '系统通知条',
    任务开始: '标题卡',
    任务完成: '结算卡',
    任务失败: '结算卡',
    任务目标变化: '专用HUD',
    通缉变化: '小地图脉冲',
    区域变化: '小地图脉冲',
    篮球进度: '专用HUD',
    抢劫进度: '世界锚定',
    收藏发现: '世界锚定',
    玩法结算: '结算卡',
    社交邀请: '手机横幅',
    成就解锁: '成就角标',
    手机短信: '手机横幅',
    彩蛋支线: '帮助卡'
  };
  for (const 类别 of 反馈类别清单) assert.equal(反馈定义表[类别].载体, 期望[类别], 类别);
  for (const 载体 of 反馈载体清单) assert.ok(反馈类别清单.some(类别 => 反馈定义表[类别].载体 === 载体), 载体);
  assert.deepEqual(Object.keys(反馈直出模块表).sort(), ['任务开始', '任务完成', '任务失败', '任务目标变化', '社交邀请', '成就解锁', '手机短信'].sort());
  for (const [类别, 模块] of Object.entries(反馈直出模块表)) assert.ok(类别 && 模块, 类别);
});

test('反馈定义_时长震动与音效对齐K6返工口径', () => {
  assert.equal(反馈定义表.重击命中.载体时长毫秒, 200);
  assert.equal(反馈定义表.被擒.载体时长毫秒, 300);
  assert.equal(反馈定义表.挣脱.载体时长毫秒, 300);
  assert.equal(反馈定义表.完美格挡.镜头.震动, 0.4);
  assert.equal(反馈定义表.被拽下车.镜头.震动, 0.22);
  assert.equal(反馈定义表.玩法结算.载体时长毫秒, 2400);
  assert.equal(反馈定义表.收藏发现.载体时长毫秒, 1600);
  assert.equal(反馈定义表.抢劫进度.载体时长毫秒, 1400);
  assert.equal(反馈定义表.篮球进度.载体时长毫秒, 0);
  assert.equal(反馈定义表.成就解锁.载体时长毫秒, 3000);
  assert.equal(反馈定义表.任务失败.载体时长毫秒, 3200);
  assert.equal(反馈定义表.彩蛋支线.载体时长毫秒, 5000);
  assert.equal(反馈定义表.彩蛋支线.通道, '帮助文本');
  assert.equal(反馈定义表.抢劫进度.通道, '帮助文本');
  assert.equal(反馈定义表.收藏发现.通道, '帮助文本');
  assert.equal(反馈定义表.篮球进度.载体, '专用HUD');
  assert.equal(取反馈音效种类('item.collect'), 'signal');
  assert.equal(取反馈音效种类('item.pickup'), 'pickup');
});
