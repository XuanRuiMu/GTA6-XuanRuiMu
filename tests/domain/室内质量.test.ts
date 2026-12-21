import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 文本 as 中文文本 } from '../../client/locales/zh-CN.js';
import {
  室内场所表,
  室内场所序列,
  场所陈设,
  场所内墙,
  场所归属,
  场所可拥有,
  场所可进入,
  可拥有场所表,
  房间内净半宽,
  房间内净半深,
  场所阻挡,
  房间内可站立,
  局部位置转世界,
  人物半径,
  type 场所布局
} from '../../shared/domain/室内场所.js';
import { 可步入场所序列 } from '../../shared/domain/可步入楼栋.js';
import { 陈设交互点, 全部交互点, 交互可达, 室内出生点, 冰箱选项表, 购买选项表, 交互键已落地, 交互点文案, 交互选项文案 } from '../../shared/domain/室内交互.js';
import { 陈设种类表, 布局内墙, 建内墙, 收敛缩放陈设, 布局配方表, 布局房间表, 造布置工具, 房间门宽 } from '../../shared/domain/室内陈设表.js';

const 取文本 = (键: string): string => 中文文本[键 as keyof typeof 中文文本] ?? 键;

const 坐类 = ['椅子', '吧椅', '沙发', '长椅', '候诊椅', '琴凳', '轮椅', '床', '病床'];

function 足迹(项: { 宽: number; 深: number; x: number; z: number; 旋转: number; 朝向?: number }) {
  const 旋转 = Number.isFinite(项.朝向) && 项.朝向 !== undefined ? 项.朝向 : 项.旋转;
  const 横 = Math.abs(Math.cos(旋转)) > 0.5 ? 项.宽 : 项.深;
  const 纵 = Math.abs(Math.cos(旋转)) > 0.5 ? 项.深 : 项.宽;
  return { x0: 项.x - 横 / 2, x1: 项.x + 横 / 2, z0: 项.z - 纵 / 2, z1: 项.z + 纵 / 2 };
}

test('室内陈设：每个场所都有家具，且都带种类', () => {
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    const 陈设 = 场所陈设(场所);
    assert.ok(陈设.length >= 11, `${编号} 陈设偏少 ${陈设.length}`);
    for (const 项 of 陈设) {
      assert.ok(项.种类, `${编号} 存在无种类陈设 ${项.材质}@${项.x},${项.z}`);
      assert.ok(陈设种类表[项.种类], `${编号} 未知种类 ${项.种类}`);
    }
  }
});

test('室内陈设：贴地、不穿顶、不越墙', () => {
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    const 半宽 = 房间内净半宽(场所.房间);
    const 半深 = 房间内净半深(场所.房间);
    for (const 项 of 场所陈设(场所)) {
      assert.ok(项.底 >= -0.001, `${编号} ${项.种类} 底为负`);
      assert.ok(项.底 + 项.高 <= 场所.房间.层高 + 0.05, `${编号} ${项.种类} 穿顶`);
      const 盒 = 足迹(项);
      assert.ok(盒.x0 >= -半宽 - 0.06 && 盒.x1 <= 半宽 + 0.06, `${编号} ${项.种类} 出侧墙`);
      assert.ok(盒.z0 >= -半深 - 0.06 && 盒.z1 <= 半深 + 0.06, `${编号} ${项.种类} 出前后墙`);
    }
  }
});

test('室内陈设：阻挡家具互不穿插', () => {
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    const 阻 = 场所陈设(场所).filter((项) => 项.阻挡 && 项.底 <= 0.35);
    for (let i = 0; i < 阻.length; i++) {
      for (let j = i + 1; j < 阻.length; j++) {
        const a = 足迹(阻[i]);
        const b = 足迹(阻[j]);
        const 宽 = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
        const 深 = Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0);
        if (宽 <= 0.06 || 深 <= 0.06) continue;
        const 面积 = 宽 * 深;
        const 小 = Math.min((a.x1 - a.x0) * (a.z1 - a.z0), (b.x1 - b.x0) * (b.z1 - b.z0));
        assert.ok(面积 <= 小 * 0.25, `${编号} ${阻[i].种类} 与 ${阻[j].种类} 穿插 ${面积.toFixed(2)}㎡`);
      }
    }
  }
});

test('室内陈设：门口到房间中央留有通道', () => {
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    const 半深 = 房间内净半深(场所.房间);
    const 门心 = -(场所.房间偏移 ?? 0);
    for (const 矩形 of 场所阻挡(场所)) {
      const 挡门 = 矩形.z0 < -半深 + 1.5 && 矩形.x0 < 门心 + 0.9 && 矩形.x1 > 门心 - 0.9;
      assert.equal(挡门, false, `${编号} 门口被挡 ${矩形.x0.toFixed(1)},${矩形.z0.toFixed(1)}`);
    }
  }
});

test('室内陈设：走线栋每间都有座位与储物或电视', () => {
  for (const 编号 of 可步入场所序列) {
    const 场所 = 室内场所表[编号];
    const 种类 = 场所陈设(场所).map((项) => String(项.种类));
    assert.ok(种类.some((种) => 坐类.includes(种)), `${编号} 没有可坐家具`);
    assert.ok(种类.some((种) => ['储物柜', '衣柜', '货架', '书架', '电视', '展示柜', '药柜', '保险柜', '保险箱'].includes(种)), `${编号} 没有储物或电视`);
    assert.ok(种类.filter((种) => 种 === '灯具').length >= 1, `${编号} 没有灯具`);
  }
});

test('室内交互：每个场所至少一个可交互点，走线栋至少两个且可达', () => {
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    const 点表 = 陈设交互点(场所);
    assert.ok(点表.length >= 1, `${编号} 没有家具交互点`);
    if (!可步入场所序列.includes(编号)) continue;
    assert.ok(点表.length >= 2, `${编号} 家具交互点不足两个`);
    const 出生 = 室内出生点(场所);
    for (const 点 of 点表) {
      const 世界 = 局部位置转世界(场所, 点.x, 点.z);
      assert.ok(房间内可站立(场所, 世界.x, 世界.z, 人物半径), `${编号} 交互点站不住 ${点.种类}@${点.x},${点.z}`);
    }
    const 可达 = 点表.filter((点) => 交互可达(场所, 出生, { x: 点.x, z: 点.z }));
    assert.ok(可达.length >= 2, `${编号} 可走到交互点只有 ${可达.length} 个`);
    const 种类集 = new Set(可达.map((点) => 点.种类));
    assert.ok(种类集.has('座位') || 种类集.has('床'), `${编号} 走不到座位`);
  }
});

test('室内交互：公寓三型都有衣柜电视与床可交互', () => {
  for (const 编号 of ['zhu-zhai-gong-yu-liang-ju', 'zhu-zhai-gong-yu-ding-ceng']) {
    const 种类 = new Set(陈设交互点(室内场所表[编号]).map((点) => 点.种类));
    assert.ok(种类.has('衣柜'), `${编号} 缺衣柜交互`);
    assert.ok(种类.has('电视'), `${编号} 缺电视交互`);
    assert.ok(种类.has('床'), `${编号} 缺床交互`);
  }
});

test('室内交互：冰箱交互多选项不少于两项且来自参数表', () => {
  assert.ok(冰箱选项表.length >= 2, '冰箱参数表不足两项');
  let 冰箱点数 = 0;
  for (const 编号 of 室内场所序列) {
    for (const 点 of 全部交互点(室内场所表[编号])) {
      if (点.种类 !== '冰箱') continue;
      冰箱点数 += 1;
      assert.ok(点.选项.length >= 2, `${编号} 冰箱交互选项不足两项`);
      for (const 选项 of 点.选项) {
        assert.ok(冰箱选项表.some((项) => 项.id === 选项.id), `${编号} 冰箱选项 ${选项.id} 不在参数表里`);
        assert.equal(选项.标签键, 冰箱选项表.find((项) => 项.id === 选项.id)?.标签键);
      }
    }
  }
  assert.ok(冰箱点数 >= 1, '没有冰箱交互点');
});

test('室内交互：可交互家具覆盖座位床衣柜电视收音机厕所冰箱', () => {
  const 种类集 = new Set<string>();
  for (const 编号 of 室内场所序列) {
    for (const 点 of 全部交互点(室内场所表[编号])) 种类集.add(点.种类);
  }
  for (const 种类 of ['座位', '床', '衣柜', '电视', '收音机', '厕所', '冰箱']) {
    assert.ok(种类集.has(种类), `缺可交互家具 ${种类}`);
  }
});

test('室内交互：购买交互类型带买入与议价选项', () => {
  assert.ok(购买选项表.length >= 2, '购买参数表不足两项');
  const 购买点 = 室内场所序列.flatMap((编号) => 全部交互点(室内场所表[编号]).filter((点) => 点.种类 === '购买'));
  assert.ok(购买点.length >= 1, '没有购买交互点');
  for (const 点 of 购买点) {
    assert.ok(点.选项.length >= 2, '购买交互选项不足两项');
    assert.ok(点.选项.some((选项) => 选项.id === '购买'), '缺买入选项');
    assert.ok(点.选项.some((选项) => 选项.id === '议价'), '缺议价选项');
    for (const 选项 of 点.选项) {
      assert.ok(购买选项表.some((项) => 项.id === 选项.id), `购买选项 ${选项.id} 不在参数表里`);
    }
  }
});

test('室内交互_语言包缺键时不得渲染原始键', () => {
  for (const 编号 of 室内场所序列) {
    for (const 点 of 陈设交互点(室内场所表[编号])) {
      assert.notEqual(取文本(点.标签键), 点.标签键, `${编号} ${点.种类} 会把原始键渲染给玩家`);
      assert.ok(交互点文案(点, 取文本) !== null, `${编号} ${点.种类} 可渲染点必须有文案`);
      for (const 选项 of 点.选项) {
        assert.notEqual(取文本(选项.标签键), 选项.标签键, `${编号} ${点.种类} 选项会把原始键渲染给玩家`);
      }
    }
    for (const 点 of 全部交互点(室内场所表[编号])) {
      if (交互键已落地(点.标签键)) continue;
      assert.equal(交互点文案(点, 取文本), null, `${编号} ${点.种类} 缺键必须降级隐藏`);
      for (const 选项 of 点.选项) {
        assert.equal(交互选项文案(选项, 取文本), null, `${编号} ${点.种类} 选项缺键必须降级隐藏`);
      }
    }
  }
});

test('室内交互_收银机沿用既有机器文案不退回原始键', () => {
  const 收银机点 = 室内场所序列.flatMap((编号) => 全部交互点(室内场所表[编号]).filter((点) => 点.种类 === '机器'));
  assert.ok(收银机点.length >= 1, '没有机器类交互点');
  for (const 点 of 收银机点) {
    assert.equal(点.标签键, '交互点.机器');
    assert.notEqual(取文本(点.标签键), 点.标签键);
  }
});

test('门宽真源_全仓只定义一次且家具让位宽度同源', () => {
  const 领域文件 = ['可步入楼栋', '室内场所', '室内陈设表', '室内交互', '场所入口', '地点注册表', '临街店铺室内'];
  let 定义数 = 0;
  for (const 名 of 领域文件) {
    const 源 = readFileSync(new URL(`../../shared/domain/${名}.ts`, import.meta.url), 'utf8');
    定义数 += (源.match(/房间门宽\s*=\s*1\.9/g) ?? []).length;
  }
  assert.equal(定义数, 1, `房间门宽只能定义一次，当前 ${定义数} 处`);
  const 陈设源 = readFileSync(new URL('../../shared/domain/室内陈设表.ts', import.meta.url), 'utf8');
  assert.equal(/Math\.min\(1\.9/.test(陈设源), false, '家具让位宽度不得残留门宽字面量');
  assert.equal(/Math\.max\(1\.2/.test(陈设源), false, '家具让位宽度不得残留让位下限字面量');
  const 场所源 = readFileSync(new URL('../../shared/domain/室内场所.ts', import.meta.url), 'utf8');
  assert.equal(/房间门宽\s*=\s*\d/.test(场所源), false, '室内场所.ts 只能再导出门宽，不得再定义');
  const 房间 = 布局房间表['便利店'];
  const 探针 = Object.freeze([{ 种类: '桌子' as const, 材质: '木' as const, x: 1.4, z: -4.5, 宽: 0.5, 深: 0.5, 高: 0.75, 底: 0, 阻挡: true, 旋转: 0 }]);
  const 窄 = 收敛缩放陈设(探针, 房间, 房间门宽);
  const 宽 = 收敛缩放陈设(探针, 房间, 房间门宽 + 0.8);
  assert.equal(窄.length, 1, '窄门宽下门前家具应当保留');
  assert.equal(宽.length, 0, '门宽真源放大后同一件家具必须让位');
  const 陈设 = 布局配方表['便利店'].布置(造布置工具(房间));
  assert.deepEqual(收敛缩放陈设(陈设, 房间, 房间门宽), 收敛缩放陈设(陈设, 房间), '默认让位宽度必须取门宽真源');
});

test('室内：公寓按可拥有实现且未解锁不可进入', () => {
  const 公寓布局: readonly 场所布局[] = ['公寓', '公寓开间', '公寓两居', '公寓顶层'];
  const 公寓编号 = 室内场所序列.filter((编号) => 公寓布局.includes(室内场所表[编号].布局));
  assert.equal(公寓编号.length, 4);
  assert.equal(可拥有场所表.length, 公寓编号.length);
  for (const 编号 of 公寓编号) {
    const 场所 = 室内场所表[编号];
    assert.equal(场所归属(场所), '剧情解锁', `${编号} 归属不对`);
    assert.equal(场所可拥有(场所), true);
    assert.equal(场所可进入(场所, new Set()), false, `${编号} 未解锁不得可进入`);
    assert.equal(场所可进入(场所, new Set([编号])), true);
  }
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    if (公寓布局.includes(场所.布局)) continue;
    assert.equal(场所可拥有(场所), false, `${编号} 不该可拥有`);
    assert.equal(场所可进入(场所, new Set()), true);
  }
});

test('室内：公寓内墙与分区几何数据落地且不与家具穿插', () => {
  const 公寓布局: readonly 场所布局[] = ['公寓', '公寓开间', '公寓两居', '公寓顶层'];
  for (const 布局 of 公寓布局) {
    assert.ok(布局内墙(布局).length >= 1, `${布局} 缺内墙几何数据`);
    assert.ok(建内墙(布局, 1).length >= 1, `${布局} 内墙没有落成碰撞矩形`);
  }
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    const 半宽 = 房间内净半宽(场所.房间);
    const 半深 = 房间内净半深(场所.房间);
    const 墙 = 场所内墙(场所);
    if (!墙.length) {
      assert.ok(!公寓布局.includes(场所.布局), `${编号} 公寓必须有内墙`);
      continue;
    }
    for (const 矩形 of 墙) {
      assert.ok(矩形.x0 >= -半宽 - 0.05 && 矩形.x1 <= 半宽 + 0.05, `${编号} 内墙越侧墙`);
      assert.ok(矩形.z0 >= -半深 - 0.05 && 矩形.z1 <= 半深 + 0.05, `${编号} 内墙越前后墙`);
      for (const 项 of 场所陈设(场所)) {
        if (!项.阻挡 || 项.底 > 0.35) continue;
        const 盒 = 足迹(项);
        const 宽 = Math.min(矩形.x1, 盒.x1) - Math.max(矩形.x0, 盒.x0);
        const 深 = Math.min(矩形.z1, 盒.z1) - Math.max(矩形.z0, 盒.z0);
        assert.ok(宽 <= 0.02 || 深 <= 0.02, `${编号} 内墙与 ${项.种类} 穿插`);
      }
    }
  }
});

const E3b前交互地板: Readonly<Record<string, number>> = Object.freeze({
  'shang-dian-bianli': 3,
  'shang-dian-DangPu': 5,
  'shang-dian-zhubao': 5,
  'shang-dian-yinhang': 5,
  'shang-dian-jinku': 2,
  'zhu-zhai-gongyu': 5,
  'zhu-zhai-dudong': 6,
  'zhu-zhai-motel': 5,
  'ren-wu-cangku': 5,
  'ren-wu-lvsuo': 5,
  'ren-wu-jiudian': 5,
  'gong-gong-jing-cha-ju-da-ting': 5,
  'gong-gong-jing-cha-ju-ju-liu-qu': 5,
  'gong-gong-yi-yuan-ji-zhen': 5,
  'gong-gong-yi-yuan-bing-fang': 5,
  'shang-ye-shang-chang-zhong-ting': 5,
  'shang-ye-shang-chang-er-ceng': 3,
  'jin-rong-yin-hang-ying-ye-ting': 3,
  'jin-rong-jin-ku-qian-ting': 1,
  'yu-le-ye-dian-wu-chi': 5,
  'yu-le-ye-dian-hou-tai': 3,
  'shang-ye-li-fa-dian': 4,
  'shang-ye-fu-zhuang-dian': 6,
  'shang-ye-qiang-dian': 4,
  'yu-le-ba-dao': 3,
  'gong-ye-gai-che-hang': 3,
  'shang-ye-qi-che-zhan-ting': 1,
  'shang-ye-can-ting': 6,
  'shang-ye-ka-fei-guan': 3,
  'yu-le-jian-shen-fang': 2,
  'yu-le-tai-qiu-ting': 2,
  'yu-le-du-chang-da-ting': 3,
  'yu-le-du-chang-vip': 8,
  'zhu-su-jiu-dian-da-tang': 5,
  'zhu-su-jiu-dian-zou-lang': 2,
  'zhu-zhai-gong-yu-kai-jian': 3,
  'zhu-zhai-gong-yu-liang-ju': 7,
  'zhu-zhai-gong-yu-ding-ceng': 8,
  'jiao-tong-di-xia-ting-che-chang': 2,
  'jiao-tong-di-tie-zhan-ting': 4,
  'jiao-tong-di-tie-zhan-tai': 7,
  'gong-ye-ma-tou-peng': 2,
  'gong-ye-chuan-wu': 2,
  'jiao-tong-hou-ji-ting': 6,
  'ban-gong-kai-fang-ceng': 3,
  'wen-hua-mei-shu-guan': 3,
  'wen-hua-yin-yue-ting': 6,
  'wen-hua-tu-shu-guan': 6,
  'zong-jiao-jiao-tang': 5,
  'gong-gong-xiao-fang-zhan': 4,
  'gong-ye-tuo-che-chang': 2,
  'shang-ye-xi-yi-dian': 9,
  'yu-le-lu-yin-peng': 3,
  'yu-le-quan-guan': 3,
  'shang-ye-ma-tou-jiu-ba': 6,
  'shang-ye-jie-bian-xiao-shi-tan': 4,
  'gong-ye-wen-shi': 5,
});

test('室内交互：可交互点数不低于 E3b 前的六成（陈设不许塌）', () => {
  for (const 编号 of 室内场所序列) {
    const 地板 = Math.ceil((E3b前交互地板[编号] ?? 0) * 0.6);
    const 现在 = 陈设交互点(室内场所表[编号]).length;
    assert.ok(现在 >= 地板, `${编号} 可交互点 ${现在} 低于地板 ${地板}（E3b 前 ${E3b前交互地板[编号]}）`);
  }
});
