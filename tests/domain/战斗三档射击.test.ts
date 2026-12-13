import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  射击档位表,
  射击档位清单,
  武器类别清单,
  武器类别表,
  射击档位参数,
  归类武器类别,
  是射击档位,
  推断射击档位,
  后坐冲量,
  解算射击档位,
  射击命中伤害,
  射击节奏参数,
  命中部位伤害
} from '../../shared/domain/战斗领域.js';

const 档位字段 = ['射速倍率', '扩散倍率', '固定扩散度', '后坐峰值', '后坐秒', '伤害倍率', '后坐爬升每发', '后坐爬升上限发'] as const;

test('三档矩阵_五类武器各三档齐全且字段全为有限数', () => {
  assert.deepEqual([...武器类别清单], ['手枪', '微冲', '霰弹', '步枪', '狙击']);
  assert.deepEqual([...射击档位清单], ['点射', '连发', '精准']);
  for (const 类别 of 武器类别清单) {
    for (const 档位 of 射击档位清单) {
      const 参数 = 射击档位表[类别][档位];
      assert.ok(参数, `${类别} 缺 ${档位}`);
      for (const 键 of 档位字段) {
        assert.equal(Number.isFinite(参数[键]), true, `${类别}.${档位}.${键} 非有限数：${参数[键]}`);
        assert.ok(参数[键] >= 0, `${类别}.${档位}.${键} 为负：${参数[键]}`);
      }
      assert.ok(参数.射速倍率 > 0, `${类别}.${档位} 射速倍率必须为正`);
      assert.ok(参数.伤害倍率 > 0, `${类别}.${档位} 伤害倍率必须为正`);
    }
  }
});

test('三档矩阵_同一武器类别内四轴两两不同', () => {
  for (const 类别 of 武器类别清单) {
    for (const 轴 of ['射速倍率', '扩散倍率', '后坐峰值', '伤害倍率'] as const) {
      const 值集 = new Set(射击档位清单.map(档位 => 射击档位表[类别][档位][轴]));
      assert.equal(值集.size, 3, `${类别} 的 ${轴} 三档不互异：${JSON.stringify([...值集])}`);
    }
  }
});

test('三档矩阵_连发最快最散最抖伤害最低_精准最慢最稳伤害最高', () => {
  for (const 类别 of 武器类别清单) {
    const 点射 = 射击档位表[类别].点射;
    const 连发 = 射击档位表[类别].连发;
    const 精准 = 射击档位表[类别].精准;
    assert.ok(连发.射速倍率 > 点射.射速倍率 && 点射.射速倍率 > 精准.射速倍率, `${类别} 射速次序错`);
    assert.ok(连发.扩散倍率 > 点射.扩散倍率 && 点射.扩散倍率 > 精准.扩散倍率, `${类别} 扩散次序错`);
    assert.ok(连发.后坐峰值 > 点射.后坐峰值 && 连发.后坐峰值 > 精准.后坐峰值, `${类别} 后坐次序错`);
    assert.ok(精准.伤害倍率 > 点射.伤害倍率 && 点射.伤害倍率 > 连发.伤害倍率, `${类别} 伤害次序错`);
  }
});

test('三档矩阵_同档位跨类别后坐按枪械重量排序', () => {
  const 连发抖: Record<string, number> = {};
  for (const 类别 of 武器类别清单) 连发抖[类别] = 射击档位表[类别].连发.后坐峰值;
  const 由重到轻 = ['狙击', '霰弹', '步枪', '手枪', '微冲'];
  for (let 序 = 1; 序 < 由重到轻.length; 序++) {
    assert.ok(连发抖[由重到轻[序 - 1]] > 连发抖[由重到轻[序]], `连发后坐未按重量排序：${JSON.stringify(连发抖)}`);
  }
  assert.ok(连发抖.狙击 > 连发抖.微冲 * 2, '狙击连发后坐至少应为微冲两倍');
});

test('武器归类_五把枪各归一类_空手与投掷物与未知返回空', () => {
  assert.equal(归类武器类别('pistol'), '手枪');
  assert.equal(归类武器类别('smg'), '微冲');
  assert.equal(归类武器类别('shotgun'), '霰弹');
  assert.equal(归类武器类别('rifle'), '步枪');
  assert.equal(归类武器类别('sniper'), '狙击');
  assert.equal(归类武器类别('fists'), null);
  assert.equal(归类武器类别('grenade'), null);
  assert.equal(归类武器类别(''), null);
  assert.equal(归类武器类别(null), null);
  assert.equal(归类武器类别(42), null);
  assert.deepEqual(Object.keys(武器类别表).sort(), ['pistol', 'rifle', 'shotgun', 'smg', 'sniper']);
  assert.equal(射击档位参数('pistol', '连发')?.伤害倍率, 射击档位表.手枪.连发.伤害倍率);
  assert.equal(射击档位参数('fists', '连发'), null);
  assert.equal(射击档位参数('pistol', '飞踢'), null);
  assert.equal(是射击档位('点射'), true);
  assert.equal(是射击档位('点射连发'), false);
});

test('档位推断_瞄准优先按住_两者都无为点射', () => {
  assert.equal(推断射击档位({ 按住: true, 瞄准: true }), '精准', 'ADS 必须压过按住，否则自动武器永远到不了精准档');
  assert.equal(推断射击档位({ 按住: true }), '连发');
  assert.equal(推断射击档位({ 瞄准: true }), '精准');
  assert.equal(推断射击档位({}), '点射');
  assert.equal(推断射击档位({ 按住: 'yes', 瞄准: 1 }), '点射');
  assert.ok(射击节奏参数.连发判定秒 > 0.2 && 射击节奏参数.连发判定秒 < 1, '连发判定窗口应落在半秒附近');
});

test('档位解算_手枪三档射速扩散后坐伤害互不相同且次序正确', () => {
  const 输入 = { 武器: 'pistol', 基础射速发每秒: 5, 基础扩散度: 1.5, 基础伤害: 25 } as const;
  const 点射 = 解算射击档位({ ...输入, 档位: '点射' })!;
  const 连发 = 解算射击档位({ ...输入, 档位: '连发' })!;
  const 精准 = 解算射击档位({ ...输入, 档位: '精准' })!;
  assert.equal(点射.类别, '手枪');
  assert.ok(连发.每秒发数 > 点射.每秒发数 && 点射.每秒发数 > 精准.每秒发数);
  assert.ok(连发.扩散度 > 点射.扩散度 && 点射.扩散度 > 精准.扩散度);
  assert.ok(连发.后坐峰值 > 点射.后坐峰值 && 连发.后坐峰值 > 精准.后坐峰值);
  assert.ok(精准.单发伤害 > 点射.单发伤害 && 点射.单发伤害 > 连发.单发伤害);
  assert.ok(Math.abs(点射.射击间隔秒 - 1 / 点射.每秒发数) < 1e-12);
  assert.equal(精准.单发伤害, 30);
  assert.equal(点射.单发伤害, 25);
  assert.equal(连发.单发伤害, 23);
});

test('档位解算_非枪械与非法档位返回空且不伪造数值', () => {
  const 空手 = 解算射击档位({ 武器: 'fists', 档位: '连发', 基础射速发每秒: 1, 基础伤害: 15 });
  assert.equal(空手, null);
  const 错档 = 解算射击档位({ 武器: 'rifle', 档位: '扫射', 基础伤害: 30 });
  assert.equal(错档, null);
  const 零 = 解算射击档位({ 武器: 'rifle', 档位: '精准', 基础射速发每秒: 0, 基础扩散度: Number.NaN, 基础伤害: -50 })!;
  assert.equal(零.每秒发数, 0);
  assert.equal(零.射击间隔秒, 0);
  assert.equal(零.扩散度, 射击档位表.步枪.精准.固定扩散度);
  assert.equal(零.单发伤害, 0);
});

test('后坐爬升_连发逐发递增且有上限_点射与精准不爬升', () => {
  const 首 = 后坐冲量('smg', '连发', 0);
  const 中 = 后坐冲量('smg', '连发', 5);
  const 顶 = 后坐冲量('smg', '连发', 99);
  assert.ok(中.峰值 > 首.峰值, '连发第二发以后后坐必须递增');
  assert.equal(顶.峰值, 后坐冲量('smg', '连发', 射击档位表.微冲.连发.后坐爬升上限发).峰值, '爬升必须封顶');
  assert.ok(顶.峰值 <= 0.35, '后坐峰值不得超过相机震动上限');
  assert.equal(后坐冲量('pistol', '点射', 9).峰值, 后坐冲量('pistol', '点射', 0).峰值);
  assert.equal(后坐冲量('pistol', '精准', 9).峰值, 后坐冲量('pistol', '精准', 0).峰值);
  assert.deepEqual(后坐冲量('fists', '连发'), { 峰值: 0, 秒: 0 });
  assert.ok(后坐冲量('sniper', '连发', 0).秒 > 后坐冲量('smg', '连发', 0).秒, '狙击后坐持续时间应长于微冲');
});

test('档位伤害_同一枪同一部位按档位给出不同伤害', () => {
  const 基 = { 基础伤害: 25, 部位: '躯干' as const, 武器: 'pistol' };
  assert.equal(射击命中伤害({ ...基, 档位: '点射' }), 25);
  assert.equal(射击命中伤害({ ...基, 档位: '连发' }), 23);
  assert.equal(射击命中伤害({ ...基, 档位: '精准' }), 30);
  const 头 = { 基础伤害: 25, 部位: '头' as const, 武器: 'pistol' };
  assert.equal(射击命中伤害({ ...头, 档位: '点射' }), 100);
  assert.equal(射击命中伤害({ ...头, 档位: '连发' }), 92);
  assert.equal(射击命中伤害({ ...头, 档位: '精准' }), 120);
  assert.equal(射击命中伤害({ 基础伤害: 25, 部位: '躯干', 武器: 'fists', 档位: '连发' }), 命中部位伤害(25, '躯干'));
  assert.equal(射击命中伤害({ 基础伤害: Number.NaN, 部位: '躯干', 武器: 'pistol', 档位: '连发' }), 0);
});

test('渲染层接线_射击反馈真读档位表并落到后坐与血迹上限', () => {
  const 源码 = readFileSync(new URL('../../client/world/js/射击反馈.js', import.meta.url), 'utf8');
  assert.ok(!源码.includes('推断射击档位'), '档位不得在渲染层二次推断，必须由开火链路传入');
  assert.ok(源码.includes('武器射击施加(武器表[编号], { 正在瞄准: this.取瞄准() })'), '后坐与火光必须走武器领域单一真源');
  assert.ok(源码.includes('生效.伤害倍率'), '火光缩放必须读档位伤害倍率');
  assert.ok(!源码.includes('后坐冲量('), '后坐数值不得在渲染层重算');
  assert.ok(源码.includes("this.相机系统?.震动(表现.后坐峰值, 表现.后坐秒)"), '后坐必须真正驱动相机');
  assert.ok(源码.includes("投放血迹(this.血迹池, 类别, this.时钟)"), '血迹必须走环形池投放');
  assert.ok(源码.includes('清扫血迹(this.血迹池, this.时钟, this.血液设置.等级)'), '每帧必须按寿命清扫血迹');
  assert.ok(源码.includes('if (!开启) this.清除血迹();'), '关闭血腥度必须立刻清空血迹');
  assert.ok(!源码.includes('const 血迹上限'), '不得保留第二套血迹上限');
});
