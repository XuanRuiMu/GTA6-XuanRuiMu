import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  室内场所表,
  室内场所序列,
  场所陈设,
  房间内净半宽,
  房间内净半深,
  房间内可站立,
  局部位置转世界,
  世界位置转局部,
  出生位置,
  在出口区域,
  场所阻挡,
  混响环境表,
  房间适配,
  type 室内场所定义
} from '../../shared/domain/室内场所.js';
import {
  布局陈设表,
  布局房间表,
  取缩放布局,
  布局外观表,
  布局混响表,
  布局灯位表,
  布局配方表,
  布局商品架,
  布局交互锚点,
  陈设种类表
} from '../../shared/domain/室内陈设表.js';
import { 混响表 as 音频混响表 } from '../../client/audio/合成参数.js';

const 用途集 = new Set(['商业', '住宅', '办公', '金融', '医疗', '治安', '交通', '娱乐', '文化', '宗教', '工业', '住宿']);
const 分区集 = new Set(['主厅', '走廊', '后场', '卫生间', '楼梯', '电梯']);
const 交互集 = new Set(['店员', '柜台', '货架', 'ATM', '电梯', '厕所', '后门', '座位']);
const 行为集 = new Set(['站柜台', '巡逻', '闲逛', '清洁', '保安', '调酒', '演奏', '值班']);

interface 网格 {
  列: number;
  行: number;
  步: number;
  半宽: number;
  半深: number;
  可站: Uint8Array;
  可达: Uint8Array;
}

function 造网格(场所: 室内场所定义): 网格 {
  const 步 = 0.3;
  const 半宽 = 房间内净半宽(场所.房间);
  const 半深 = 房间内净半深(场所.房间);
  const 列 = Math.floor((半宽 * 2) / 步);
  const 行 = Math.floor((半深 * 2) / 步);
  const 可站 = new Uint8Array(列 * 行);
  for (let j = 0; j < 行; j++) {
    for (let i = 0; i < 列; i++) {
      const 世界 = 局部位置转世界(场所, -半宽 + 步 * (i + 0.5), -半深 + 步 * (j + 0.5));
      if (房间内可站立(场所, 世界.x, 世界.z)) 可站[j * 列 + i] = 1;
    }
  }
  const 到格 = (x: number, z: number): number => {
    const i = Math.min(列 - 1, Math.max(0, Math.floor((x + 半宽) / 步)));
    const j = Math.min(行 - 1, Math.max(0, Math.floor((z + 半深) / 步)));
    return j * 列 + i;
  };
  const 起 = 出生位置(场所);
  const 局部 = 世界位置转局部(场所, 起.x, 起.z);
  const 可达 = new Uint8Array(列 * 行);
  const 起号 = 到格(局部.x, 局部.z);
  可达[起号] = 1;
  const 队: number[] = [起号];
  for (let 头 = 0; 头 < 队.length; 头++) {
    const 当前 = 队[头];
    const i = 当前 % 列;
    const j = (当前 - i) / 列;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + di;
      const nj = j + dj;
      if (ni < 0 || nj < 0 || ni >= 列 || nj >= 行) continue;
      const 号 = nj * 列 + ni;
      if (可达[号] || !可站[号]) continue;
      可达[号] = 1;
      队.push(号);
    }
  }
  return { 列, 行, 步, 半宽, 半深, 可站, 可达 };
}

function 区可达比(网格: 网格, 区: { x0: number; x1: number; z0: number; z1: number }): { 可站: number; 可达: number } {
  const i0 = Math.max(0, Math.floor((区.x0 + 网格.半宽) / 网格.步));
  const i1 = Math.min(网格.列 - 1, Math.floor((区.x1 + 网格.半宽) / 网格.步));
  const j0 = Math.max(0, Math.floor((区.z0 + 网格.半深) / 网格.步));
  const j1 = Math.min(网格.行 - 1, Math.floor((区.z1 + 网格.半深) / 网格.步));
  let 可站 = 0;
  let 可达 = 0;
  for (let j = j0; j <= j1; j++) {
    for (let i = i0; i <= i1; i++) {
      if (!网格.可站[j * 网格.列 + i]) continue;
      可站 += 1;
      if (网格.可达[j * 网格.列 + i]) 可达 += 1;
    }
  }
  return { 可站, 可达 };
}

function 格号(网格: 网格, x: number, z: number): number {
  const i = Math.min(网格.列 - 1, Math.max(0, Math.floor((x + 网格.半宽) / 网格.步)));
  const j = Math.min(网格.行 - 1, Math.max(0, Math.floor((z + 网格.半深) / 网格.步)));
  return j * 网格.列 + i;
}

test('室内_场所数量达到四十以上且分布均衡', () => {
  assert.ok(室内场所序列.length >= 40, `只有 ${室内场所序列.length} 个室内`);
  const 布局集 = new Set(室内场所序列.map((编号) => 室内场所表[编号].布局));
  assert.equal(布局集.size, 室内场所序列.length, '存在复制粘贴的布局');
  const 用途分布 = new Map<string, number>();
  for (const 编号 of 室内场所序列) {
    const 用途 = 室内场所表[编号].用途;
    用途分布.set(用途, (用途分布.get(用途) ?? 0) + 1);
  }
  for (const 用途 of ['商业', '住宅', '医疗', '治安', '交通', '娱乐', '文化', '宗教', '工业', '金融']) {
    assert.ok((用途分布.get(用途) ?? 0) >= 1, `缺少用途 ${用途}`);
  }
});

test('室内_每个场所的可走性与用途数据完整', () => {
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    assert.ok(用途集.has(场所.用途), `${编号} 用途非法 ${场所.用途}`);
    assert.ok(场所.营业时段.length === 2 && 场所.营业时段[0] >= 0 && 场所.营业时段[1] <= 24 && 场所.营业时段[0] < 场所.营业时段[1], `${编号} 营业时段非法`);
    assert.equal(typeof 场所.允许武器, 'boolean', `${编号} 缺少武器开关`);
    assert.ok(场所.NPC.length >= 1, `${编号} 没有 NPC`);
    for (const 编制 of 场所.NPC) {
      assert.ok(行为集.has(编制.行为), `${编号} NPC 行为非法 ${编制.行为}`);
      assert.ok(Number.isInteger(编制.数量) && 编制.数量 >= 1, `${编号} NPC 数量非法`);
    }
    assert.equal(场所.台词.介绍.startsWith('室内.'), true, `${编号} 台词键不规范`);
    const 台词键 = [场所.台词.介绍, 场所.台词.店员, 场所.台词.闲逛, 场所.台词.告示];
    assert.equal(new Set(台词键).size, 4, `${编号} 台词键重复`);
    assert.ok(场所.混响环境 && 混响环境表.includes(场所.混响环境), `${编号} 混响环境非法`);
  }
  assert.equal(new Set(音频混响表).size, new Set(混响环境表).size, '共享混响环境与音频层不一致');
  for (const 环境 of 音频混响表) assert.ok(混响环境表.includes(环境), `音频混响 ${环境} 不在共享表`);
});

test('室内_分区不重叠且离开口可达', () => {
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    const 半宽 = 房间内净半宽(场所.房间);
    const 半深 = 房间内净半深(场所.房间);
    assert.ok(场所.分区.length >= 3, `${编号} 分区不足三个`);
    assert.ok(场所.分区.some((区) => 区.用途 === '主厅'), `${编号} 缺少主厅`);
    for (let i = 0; i < 场所.分区.length; i++) {
      const 区 = 场所.分区[i];
      assert.ok(分区集.has(区.用途), `${编号} 分区用途非法 ${区.用途}`);
      assert.ok(区.x0 < 区.x1 && 区.z0 < 区.z1, `${编号} 分区退化`);
      assert.ok(区.x0 >= -半宽 - 0.05 && 区.x1 <= 半宽 + 0.05 && 区.z0 >= -半深 - 0.05 && 区.z1 <= 半深 + 0.05, `${编号} 分区越界 ${区.用途}`);
      for (let j = i + 1; j < 场所.分区.length; j++) {
        const 另 = 场所.分区[j];
        const 交 = Math.min(区.x1, 另.x1) - Math.max(区.x0, 另.x0) > 1e-6 && Math.min(区.z1, 另.z1) - Math.max(区.z0, 另.z0) > 1e-6;
        assert.equal(交, false, `${编号} 分区重叠 ${区.用途}/${另.用途}`);
      }
    }
    const 网格 = 造网格(场所);
    for (const 区 of 场所.分区) {
      const 统计 = 区可达比(网格, 区);
      assert.ok(统计.可站 >= 6, `${编号} 分区 ${区.用途} 没有站脚的地方`);
      assert.ok(统计.可达 / 统计.可站 >= 0.2, `${编号} 分区 ${区.用途} 可达率 ${(统计.可达 / 统计.可站 * 100).toFixed(0)}%`);
    }
  }
});

test('室内_出入口都在墙边界且世界坐标自洽', () => {
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    const 半宽 = 房间内净半宽(场所.房间);
    const 半深 = 房间内净半深(场所.房间);
    assert.ok(场所.出入口.length >= 2, `${编号} 出入口太少`);
    assert.ok(场所.出入口.some((出) => 出.种类 === '正门'), `${编号} 缺少正门`);
    let 正门数 = 0;
    for (const 出 of 场所.出入口) {
      assert.ok(['正门', '后门', '消防梯'].includes(出.种类), `${编号} 出入口种类非法`);
      const 贴边 = Math.abs(Math.abs(出.x) - 半宽) < 0.06 || Math.abs(Math.abs(出.z) - 半深) < 0.06;
      assert.equal(贴边, true, `${编号} 出入口不在边界 ${出.种类} ${出.x},${出.z}`);
      const 世界 = 局部位置转世界(场所, 出.x, 出.z);
      assert.ok(Math.hypot(世界.x - 出.世界.x, 世界.z - 出.世界.z) < 1e-6, `${编号} 出入口世界坐标不一致`);
      if (出.种类 === '正门') {
        正门数 += 1;
        assert.ok(Math.hypot(出.x + (场所.房间偏移 ?? 0), 出.z + 半深) < 0.06, `${编号} 正门不在门所在墙`);
        assert.ok(Math.hypot(出.世界.x - 场所.门.x, 出.世界.z - 场所.门.z) <= 0.35, `${编号} 正门世界坐标离门点太远`);
      }
    }
    assert.equal(正门数, 1, `${编号} 正门不唯一`);
  }
});

test('室内_灯位与色温符合室内照明', () => {
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    const 半宽 = 房间内净半宽(场所.房间);
    const 半深 = 房间内净半深(场所.房间);
    assert.ok(场所.灯位.length >= 2, `${编号} 灯位不足`);
    for (const 灯 of 场所.灯位) {
      assert.ok(灯.色温 >= 2000 && 灯.色温 <= 7500, `${编号} 色温异常 ${灯.色温}`);
      assert.ok(Math.abs(灯.x) <= 半宽 + 0.01 && Math.abs(灯.z) <= 半深 + 0.01, `${编号} 灯位越界`);
    }
    assert.equal(布局灯位表[场所.布局].length, 场所.灯位.length, `${编号} 灯位表未与布局一致`);
  }
});

test('室内_可交互点都站得住也走得到', () => {
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    const 半宽 = 房间内净半宽(场所.房间);
    const 半深 = 房间内净半深(场所.房间);
    const 网格 = 造网格(场所);
    assert.ok(场所.交互点.length >= 2, `${编号} 交互点不足`);
    for (const 点 of 场所.交互点) {
      assert.ok(交互集.has(点.种类), `${编号} 交互种类非法 ${点.种类}`);
      assert.ok(Math.abs(点.x) <= 半宽 - 0.4 && Math.abs(点.z) <= 半深 - 0.4, `${编号} 交互点贴墙 ${点.种类}`);
      const 世界 = 局部位置转世界(场所, 点.x, 点.z);
      assert.equal(房间内可站立(场所, 世界.x, 世界.z), true, `${编号} 交互点卡在陈设里 ${点.种类}`);
      assert.equal(网格.可达[格号(网格, 点.x, 点.z)], 1, `${编号} 交互点走不到 ${点.种类}`);
      assert.ok(点.标签键.startsWith('交互点.'), `${编号} 交互标签键不规范`);
      assert.ok(点.台词键.startsWith('室内.'), `${编号} 交互台词键不规范`);
    }
    const 布局锚点 = 布局交互锚点(场所.布局);
    assert.ok(布局锚点.length >= 2, `${编号} 布局锚点不足`);
  }
});

test('室内_可站面积与陈设密度在合理区间', () => {
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    const 陈设 = 场所陈设(场所);
    assert.ok(陈设.length >= 10, `${编号} 陈设太少 ${陈设.length}`);
    const 半宽 = 房间内净半宽(场所.房间);
    const 半深 = 房间内净半深(场所.房间);
    for (const 项 of 陈设) {
      const 横 = Math.abs(Math.cos(项.朝向 ?? 项.旋转)) > 0.5 ? 项.宽 : 项.深;
      assert.ok(项.x - 横 / 2 >= -半宽 - 0.2 && 项.x + 横 / 2 <= 半宽 + 0.2, `${编号} 陈设越左右墙 ${项.材质}`);
      assert.ok(项.z - 项.深 / 2 >= -半深 - 0.2 && 项.z + 项.深 / 2 <= 半深 + 0.2, `${编号} 陈设越前后墙 ${项.材质}`);
      assert.ok(项.底 >= -0.01 && 项.底 + 项.高 <= 场所.房间.层高 + 0.05, `${编号} 陈设高度异常 ${项.材质}`);
    }
    const 网格 = 造网格(场所);
    const 站数 = 网格.可站.reduce((和, 值) => 和 + 值, 0);
    const 面积格 = 网格.列 * 网格.行;
    assert.ok(站数 / 面积格 >= 0.3, `${编号} 可站面积率 ${(站数 / 面积格 * 100).toFixed(0)}%`);
    const 达数 = 网格.可达.reduce((和, 值) => 和 + 值, 0);
    assert.ok(达数 / 站数 >= 0.72, `${编号} 可达率 ${(达数 / 站数 * 100).toFixed(0)}%`);
    for (const 矩 of 场所阻挡(场所)) {
      const 世界 = 局部位置转世界(场所, (矩.x0 + 矩.x1) / 2, (矩.z0 + 矩.z1) / 2);
      assert.equal(在出口区域(场所, 世界.x, 世界.z), false, `${编号} 出口区被陈设占用`);
    }
  }
});

test('室内_布局表与外观表覆盖所有场所且一致', () => {
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    assert.ok(布局配方表[场所.布局], `${编号} 缺少布局配方`);
    const 缩放 = 场所.布局缩放 ?? 1;
    const 适配 = 房间适配(编号);
    const 期望宽 = 适配 ? 适配.宽 : 布局房间表[场所.布局].宽 * 缩放;
    const 期望深 = 适配 ? 适配.深 : 布局房间表[场所.布局].深 * 缩放;
    assert.equal(场所.房间.宽, 期望宽, `${编号} 房间宽未按缩放落地`);
    assert.equal(场所.房间.深, 期望深, `${编号} 房间深未按缩放落地`);
    assert.equal(场所.房间.层高, 布局房间表[场所.布局].层高, `${编号} 层高不该随缩放变化`);
    assert.equal(布局外观表[场所.布局].地板, 布局配方表[场所.布局].地板, `${编号} 地板外观不一致`);
    assert.equal(布局混响表[场所.布局], 场所.混响环境, `${编号} 混响环境与布局不一致`);
    const 布局分区 = 取缩放布局(场所.布局, 缩放).分区;
    if (!适配) {
      assert.deepEqual(布局分区, 场所.分区, `${编号} 分区表未与场所一致`);
    } else {
      const 布局用途 = new Set(布局分区.map((区) => 区.用途));
      for (const 区 of 场所.分区) assert.ok(布局用途.has(区.用途), `${编号} 分区 ${区.用途} 不是布局里的分区`);
      assert.ok(场所.分区.some((区) => 区.用途 === '主厅') && 场所.分区.some((区) => 区.用途 === '走廊'), `${编号} 适配后缺主厅或走廊`);
      assert.ok(布局分区.length - 场所.分区.length <= 2, `${编号} 分区被并掉太多 ${布局分区.length}→${场所.分区.length}`);
    }
    for (const 架 of 布局商品架(场所.布局)) {
      assert.ok(Math.abs(架.x) <= 房间内净半宽(场所.房间) && Math.abs(架.z) <= 房间内净半深(场所.房间), `${编号} 商品架越界`);
      assert.ok(架.列 >= 1 && 架.层高.length >= 1, `${编号} 商品架规格异常`);
    }
    assert.ok(布局陈设表[场所.布局].length >= 10, `${编号} 布局陈设不足`);
  }
  for (const 种类 of Object.values(陈设种类表)) {
    assert.ok(种类.宽 > 0 && 种类.深 > 0 && 种类.高 > 0, '陈设种类尺寸非法');
    assert.ok(种类.底 >= 0, '陈设种类底部非法');
  }
});

test('室内_地下与地铁场景走隧道混响', () => {
  for (const 编号 of ['jiao-tong-di-xia-ting-che-chang', 'jiao-tong-di-tie-zhan-ting', 'jiao-tong-di-tie-zhan-tai', 'yu-le-ba-dao']) {
    assert.equal(室内场所表[编号].混响环境, '隧道', `${编号} 应为隧道混响`);
  }
  const 普通 = 室内场所表['shang-ye-ka-fei-guan'];
  assert.equal(普通.混响环境, '室内');
});
