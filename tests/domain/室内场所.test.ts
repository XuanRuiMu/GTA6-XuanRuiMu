import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 取区块建筑 } from '../../client/world/js/世界区块构建.js';
import { 全部区块 } from '../../shared/domain/世界骨架.js';
import { 文本 as 中文文本 } from '../../client/locales/zh-CN.js';
import { 文本 as 英文文本 } from '../../client/locales/en-US.js';
import {
  室内场所表,
  室内场所序列,
  取室内场所,
  陈设列表,
  场所陈设,
  出生位置,
  出口位置,
  室外离开位置,
  在门口,
  在出口区域,
  最近入口,
  世界位置转局部,
  局部位置转世界,
  房间内净半宽,
  房间内净半深,
  房间旋转,
  房间中心,
  室内后撤距离,
  室内出门世界点,
  室内输入参数,
  规范室内输入,
  室内相机贴墙余量,
  室内相机最近距离,
  房间内可站立,
  解算房间移动,
  场所阻挡,
  人物半径,
  房间适配
} from '../../shared/domain/室内场所.js';
import type { 室内布局, 室内场所定义 } from '../../shared/domain/室内场所.js';

const 商店编号 = ['shang-dian-bianli', 'shang-dian-DangPu', 'shang-dian-zhubao', 'shang-dian-yinhang', 'shang-dian-jinku'];
const 住宅编号 = ['zhu-zhai-gongyu', 'zhu-zhai-dudong', 'zhu-zhai-motel'];
const 任务编号 = ['ren-wu-cangku', 'ren-wu-lvsuo', 'ren-wu-jiudian'];

interface 点 {
  x: number;
  z: number;
}

interface 多边形 {
  outer: 点[];
  holes: 点[][];
}

interface 建筑 {
  序: number;
  id: string;
  高: number;
  多边形: 多边形[];
}

function 读建筑数据(): 建筑[] {
  const 表: 建筑[] = [];
  const 已见 = new Set<string>();
  for (const 元 of 全部区块()) {
    const 楼们 = 取区块建筑(元.x, 元.z) as Array<{ id: string; height: number; polygons: Array<{ outer: Array<{ x: number; z: number }>; holes: Array<Array<{ x: number; z: number }>> }> }>;
    for (const 楼 of 楼们) {
      if (已见.has(楼.id)) continue;
      已见.add(楼.id);
      表.push({ 序: 表.length, id: 楼.id, 高: 楼.height, 多边形: 楼.polygons.map((多) => ({ outer: 多.outer.map((点) => ({ x: 点.x, z: 点.z })), holes: 多.holes.map((洞) => 洞.map((点) => ({ x: 点.x, z: 点.z }))) })) });
    }
  }
  return 表;
}

const 建筑数据 = 读建筑数据();

function 在环内(环: readonly 点[], x: number, z: number): boolean {
  let 内 = false;
  for (let i = 0, j = 环.length - 1; i < 环.length; j = i++) {
    const a = 环[i];
    const b = 环[j];
    if ((a.z > z) !== (b.z > z) && x < a.x + ((b.x - a.x) * (z - a.z)) / (b.z - a.z)) 内 = !内;
  }
  return 内;
}

function 在建筑内(建筑: 建筑, x: number, z: number): boolean {
  return 建筑.多边形.some((多) => 在环内(多.outer, x, z) && !多.holes.some((洞) => 在环内(洞, x, z)));
}

function 到外墙距离(建筑: 建筑, x: number, z: number): number {
  let 最短 = Infinity;
  for (const 多 of 建筑.多边形) {
    for (const 环 of [多.outer, ...多.holes]) {
      for (let i = 0, j = 环.length - 1; i < 环.length; j = i++) {
        const a = 环[j];
        const b = 环[i];
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const 长2 = dx * dx + dz * dz;
        const t = 长2 > 0 ? Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / 长2)) : 0;
        最短 = Math.min(最短, Math.hypot(x - a.x - dx * t, z - a.z - dz * t));
      }
    }
  }
  return 最短;
}

function 可达网格(场所: 室内场所定义) {
  const 步 = 0.3;
  const 半宽 = 房间内净半宽(场所.房间);
  const 半深 = 房间内净半深(场所.房间);
  const 列 = Math.floor((半宽 * 2) / 步);
  const 行 = Math.floor((半深 * 2) / 步);
  const 可站 = new Uint8Array(列 * 行);
  for (let j = 0; j < 行; j++) {
    for (let i = 0; i < 列; i++) {
      const 世界 = 局部位置转世界(场所, -半宽 + 步 * (i + 0.5), -半深 + 步 * (j + 0.5));
      可站[j * 列 + i] = 房间内可站立(场所, 世界.x, 世界.z) ? 1 : 0;
    }
  }
  const 到格 = (点: 点): number => {
    const 局部 = 世界位置转局部(场所, 点.x, 点.z);
    const i = Math.min(列 - 1, Math.max(0, Math.floor((局部.x + 半宽) / 步)));
    const j = Math.min(行 - 1, Math.max(0, Math.floor((局部.z + 半深) / 步)));
    return j * 列 + i;
  };
  const 起 = 到格(出生位置(场所));
  const 终 = 到格(出口位置(场所));
  const 访问 = new Uint8Array(列 * 行);
  const 队列: number[] = [起];
  访问[起] = 1;
  let 头 = 0;
  while (头 < 队列.length) {
    const 当前 = 队列[头++];
    const i = 当前 % 列;
    const j = (当前 - i) / 列;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + di;
      const nj = j + dj;
      if (ni < 0 || nj < 0 || ni >= 列 || nj >= 行) continue;
      const 编号 = nj * 列 + ni;
      if (访问[编号] || !可站[编号]) continue;
      访问[编号] = 1;
      队列.push(编号);
    }
  }
  return { 抵达: 访问[终] === 1, 可站: 可站.reduce((和, 值) => 和 + 值, 0), 访问: 访问.reduce((和, 值) => 和 + 值, 0) };
}

test('室内_场所覆盖五家商店三种住宅与三处任务室内', () => {
  assert.ok(室内场所序列.length >= 40, `室内场所只有 ${室内场所序列.length} 个`);
  for (const 编号 of 商店编号) {
    const 场所 = 室内场所表[编号];
    assert.equal(场所.类别, '商店');
    assert.equal(场所.id, 编号);
  }
  for (const 编号 of 住宅编号) {
    assert.equal(室内场所表[编号].类别, '住宅');
  }
  for (const 编号 of 任务编号) {
    assert.ok(室内场所表[编号], `缺少任务室内 ${编号}`);
  }
  const 布局集 = new Set(室内场所序列.map((编号) => 室内场所表[编号].布局));
  for (const 布局 of ['便利店', '当铺', '珠宝店', '小银行', '大金库', '公寓', '独栋', '汽车旅馆', '仓库', '办公室', '酒店']) {
    assert.ok(布局集.has(布局 as 室内布局), `缺少布局 ${布局}`);
  }
  assert.equal(取室内场所('budui'), null);
  assert.equal(取室内场所(12), null);
});

test('室内_名称键在中英语言包都有有效值', () => {
  for (const 编号 of 室内场所序列) {
    const 键 = 室内场所表[编号].名称键;
    const 中文 = 中文文本[键 as keyof typeof 中文文本];
    const 英文 = 英文文本[键 as keyof typeof 英文文本];
    assert.ok(中文 && 中文.length > 0, `中文缺 ${键}`);
    assert.ok(英文 && 英文.length > 0, `英文缺 ${键}`);
    assert.notEqual(中文, 键);
    assert.notEqual(英文, 键);
  }
  for (const 键 of ['室内.进入', '室内.离开', '室内.出口', '室内.进入提示', '室内.离开提示', '室内.公寓', '室内.独栋', '室内.汽车旅馆', '室内.仓库', '室内.律所', '室内.酒店', '室内.店铺招牌']) {
    assert.ok(中文文本[键 as keyof typeof 中文文本]?.length > 0, `中文缺 ${键}`);
    assert.ok(英文文本[键 as keyof typeof 英文文本]?.length > 0, `英文缺 ${键}`);
  }
});

test('室内_门点与锚点楼栋外墙一致', () => {
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    const 建筑 = 建筑数据.find((项) => 项.id === `锚点-${编号}`);
    assert.ok(建筑, `${编号} 的锚点楼栋不存在`);
    assert.equal(Math.round(建筑.高), 场所.楼高);
    const 距离 = 到外墙距离(建筑, 场所.门.x, 场所.门.z);
    assert.ok(距离 <= 0.35, `${编号} 门点离墙 ${距离.toFixed(2)}m`);
  }
});

function 线段相交(甲: 点, 乙: 点, 丙: 点, 丁: 点): boolean {
  const 叉 = (a: 点, b: 点, c: 点) => (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
  const d1 = 叉(丙, 丁, 甲);
  const d2 = 叉(丙, 丁, 乙);
  const d3 = 叉(甲, 乙, 丙);
  const d4 = 叉(甲, 乙, 丁);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}

function 多边形重叠(甲: 建筑, 乙: 建筑): boolean {
  for (const 多甲 of 甲.多边形) {
    for (const 多乙 of 乙.多边形) {
      if (多甲.outer.some((点) => 在环内(多乙.outer, 点.x, 点.z))) return true;
      if (多乙.outer.some((点) => 在环内(多甲.outer, 点.x, 点.z))) return true;
      for (let i = 0; i < 多甲.outer.length; i++) {
        const a1 = 多甲.outer[i];
        const a2 = 多甲.outer[(i + 1) % 多甲.outer.length];
        for (let j = 0; j < 多乙.outer.length; j++) {
          const b1 = 多乙.outer[j];
          const b2 = 多乙.outer[(j + 1) % 多乙.outer.length];
          if (线段相交(a1, a2, b1, b2)) return true;
        }
      }
    }
  }
  return false;
}

test('室内_真实生成楼栋不挡门且不压锚点楼栋', () => {
  const 生成楼栋 = 建筑数据.filter((项) => 项.id.startsWith('区块-'));
  assert.ok(生成楼栋.length > 0, '没有真实生成楼栋');
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    const 锚点 = 建筑数据.find((项) => 项.id === `锚点-${编号}`);
    assert.ok(锚点, `${编号} 的锚点楼栋不存在`);
    const 外x = Math.sin(场所.门.朝向);
    const 外z = Math.cos(场所.门.朝向);
    const 门点们 = [{ x: 场所.门.x, z: 场所.门.z }, ...[0.6, 1.0, 1.5].map((距离) => ({ x: 场所.门.x + 外x * 距离, z: 场所.门.z + 外z * 距离 }))];
    for (const 楼 of 生成楼栋) {
      assert.equal(多边形重叠(锚点, 楼), false, `${编号} 的锚点楼栋被生成楼栋 ${楼.id} 压住`);
      for (const 点 of 门点们) assert.equal(在建筑内(楼, 点.x, 点.z), false, `${编号} 门口被生成楼栋 ${楼.id} 挡住`);
    }
  }
});

test('室内_门朝建筑外且门外 0.6 米不在楼内', () => {
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    const 建筑 = 建筑数据.find((项) => 项.id === `锚点-${编号}`);
    assert.ok(建筑);
    const 外x = Math.sin(场所.门.朝向);
    const 外z = Math.cos(场所.门.朝向);
    assert.equal(在建筑内(建筑, 场所.门.x + 外x * 0.6, 场所.门.z + 外z * 0.6), false, `${编号} 门外仍在楼里`);
    assert.equal(在建筑内(建筑, 场所.门.x - 外x * 0.6, 场所.门.z - 外z * 0.6), true, `${编号} 门内不在楼里`);
  }
});

test('室内_门口 1.5 米内没有别的建筑挡门', () => {
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    const 外x = Math.sin(场所.门.朝向);
    const 外z = Math.cos(场所.门.朝向);
    for (const 距离 of [1.0, 1.5]) {
      const x = 场所.门.x + 外x * 距离;
      const z = 场所.门.z + 外z * 距离;
      const 挡路 = 建筑数据.find((项) => 项.id !== `锚点-${编号}` && 项.高 > 2.5 && 在建筑内(项, x, z));
      assert.equal(挡路, undefined, `${编号} 门外 ${距离}m 被楼 ${挡路?.序} 挡住`);
    }
  }
});

test('室内_房间尺寸与层高符合可走进的下限', () => {
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    const 宽 = 场所.房间.宽;
    const 深 = 场所.房间.深;
    const 面积 = 宽 * 深;
    assert.ok(宽 <= 16 + 1e-9 && 深 <= 16 + 1e-9, `${编号} 房间超出布局上限 ${宽}x${深}`);
    assert.ok(Math.min(宽, 深) >= 4.2, `${编号} 房间最窄边 ${Math.min(宽, 深).toFixed(1)} 走不开两个人`);
    assert.ok(Math.max(宽, 深) >= 10, `${编号} 房间 ${宽}x${深} 没有一条 10 米长边，摆不下通道`);
    assert.ok(面积 >= 48, `${编号} 房间净面积 ${面积.toFixed(1)} 装不下陈设`);
    assert.ok(场所.房间.层高 >= 2.8 && 场所.房间.层高 <= 4.6, `${编号} 层高 ${场所.房间.层高}`);
    assert.ok(房间内净半宽(场所.房间) > 人物半径 * 2);
    assert.ok(房间内净半深(场所.房间) > 人物半径 * 2);
    const 适配 = 房间适配(编号);
    if (!适配) continue;
    assert.ok(场所.房间.宽 === 适配.宽 && 场所.房间.深 === 适配.深, `${编号} 房间未按楼体适配落地`);
  }
});

test('室内_出生点与出口点都站得住也走得到', () => {
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    const 出生 = 出生位置(场所);
    const 出口 = 出口位置(场所);
    assert.equal(房间内可站立(场所, 出生.x, 出生.z), true, `${编号} 出生点卡在陈设里`);
    assert.equal(房间内可站立(场所, 出口.x, 出口.z), true, `${编号} 出口点卡在陈设里`);
    assert.equal(在出口区域(场所, 出口.x, 出口.z), true, `${编号} 出口点不在出口区`);
    assert.equal(在出口区域(场所, 出生.x, 出生.z), true, `${编号} 出生点不在出口区`);
    const 网格 = 可达网格(场所);
    assert.equal(网格.抵达, true, `${编号} 出生点到出口走不通`);
    assert.ok(网格.访问 / 网格.可站 > 0.7, `${编号} 可达率 ${(网格.访问 / 网格.可站).toFixed(2)}`);
  }
});

test('室内_出口区里没有陈设阻挡', () => {
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    for (const 矩形 of 场所阻挡(场所)) {
      const 世界 = 局部位置转世界(场所, (矩形.x0 + 矩形.x1) / 2, (矩形.z0 + 矩形.z1) / 2);
      assert.equal(在出口区域(场所, 世界.x, 世界.z), false, `${编号} 出口区被 ${JSON.stringify(矩形)} 占了`);
    }
  }
});

test('室内_门口判定只在门外一侧成立', () => {
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    const 外x = Math.sin(场所.门.朝向);
    const 外z = Math.cos(场所.门.朝向);
    assert.equal(在门口(场所, 场所.门.x + 外x * 1.2, 场所.门.z + 外z * 1.2), true, `${编号} 门外 1.2m 未判定`);
    assert.equal(在门口(场所, 场所.门.x + 外x * 3.2, 场所.门.z + 外z * 3.2), true, `${编号} 门外 3.2m 未判定`);
    assert.equal(在门口(场所, 场所.门.x + 外x * 4.5, 场所.门.z + 外z * 4.5), false, `${编号} 4.5m 太远仍判定`);
    assert.equal(在门口(场所, 场所.门.x - 外x * 2.2, 场所.门.z - 外z * 2.2), false, `${编号} 门内侧误判`);
  }
});

test('室内_最近入口按距离取最近的一个', () => {
  const 便利店 = 室内场所表['shang-dian-bianli'];
  const 外x = Math.sin(便利店.门.朝向);
  const 外z = Math.cos(便利店.门.朝向);
  assert.equal(最近入口({ x: 便利店.门.x + 外x * 2, z: 便利店.门.z + 外z * 2 })?.id, 'shang-dian-bianli');
  assert.equal(最近入口({ x: 便利店.门.x + 400, z: 便利店.门.z }, 3.4), null);
  assert.equal(最近入口(null), null);
});

test('室内_世界与房间坐标往返一致', () => {
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    for (const [x, z] of [[0, 0], [2.5, -1.5], [-3, 4], [0.7, 0.2]]) {
      const 世界 = 局部位置转世界(场所, x, z);
      const 局部 = 世界位置转局部(场所, 世界.x, 世界.z);
      assert.ok(Math.abs(局部.x - x) < 1e-6 && Math.abs(局部.z - z) < 1e-6, `${编号} 往返偏差`);
    }
    const 门墙 = 局部位置转世界(场所, -(场所.房间偏移 ?? 0), -房间内净半深(场所.房间) - 0.12);
    assert.ok(Math.hypot(门墙.x - 场所.门.x, 门墙.z - 场所.门.z) < 0.2, `${编号} 房间门墙与门点不重合`);
  }
});

test('室内_墙体与陈设都能挡住人物', () => {
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    const 半宽 = 房间内净半宽(场所.房间);
    const 越墙 = 局部位置转世界(场所, 半宽 + 2, 0);
    const 拉回世界 = 解算房间移动(场所, 越墙.x, 越墙.z);
    const 拉回 = 世界位置转局部(场所, 拉回世界.x, 拉回世界.z);
    assert.ok(Math.abs(拉回.x) <= 半宽 - 人物半径 + 1e-6, `${编号} 越墙未被拉回`);
    const 障碍 = 场所阻挡(场所)[0];
    if (障碍) {
      const 中心 = 局部位置转世界(场所, (障碍.x0 + 障碍.x1) / 2, (障碍.z0 + 障碍.z1) / 2);
      const 推出 = 解算房间移动(场所, 中心.x, 中心.z);
      assert.equal(房间内可站立(场所, 推出.x, 推出.z), true, `${编号} 没把人物推出陈设`);
    }
  }
});

test('室内_陈设与用途匹配且数量足够', () => {
  const 数量 = (布局: 室内布局, 材质: string): number => 陈设列表(布局).filter((项) => 项.材质 === 材质).length;
  assert.ok(数量('便利店', '金属') >= 3, '便利店缺货架');
  assert.ok(数量('便利店', '深木') >= 1, '便利店缺收银台');
  assert.ok(数量('当铺', '玻璃') >= 1, '当铺缺展示柜');
  assert.ok(数量('当铺', '深木') >= 2, '当铺缺柜台');
  assert.ok(数量('珠宝店', '玻璃') >= 3, '珠宝店缺玻璃展示柜');
  assert.ok(数量('小银行', '布') >= 3, '银行缺等候区座椅');
  assert.ok(数量('小银行', '深木') >= 3, '银行缺柜台');
  assert.ok(数量('大金库', '金') >= 3, '金库缺金条');
  assert.ok(数量('大金库', '金属') >= 3, '金库缺保险箱墙');
  assert.ok(数量('仓库', '纸箱') >= 4, '仓库缺货箱');
  assert.ok(数量('办公室', '深木') >= 2, '律所缺前台与书柜');
  for (const 布局 of ['公寓', '独栋', '汽车旅馆', '酒店'] as 室内布局[]) {
    assert.ok(数量(布局, '布') >= 1, `${布局} 缺沙发或床`);
    assert.ok(数量(布局, '金属') >= 1, `${布局} 缺金属家电`);
  }
  for (const 编号 of 室内场所序列) {
    assert.ok(场所陈设(室内场所表[编号]).length >= 10, `${编号} 陈设太少`);
  }
});

function 陈设足迹(项: { 宽: number; 深: number; 旋转: number; 朝向?: number }): { 横: number; 纵: number } {
  const 旋转 = 项.朝向 ?? 项.旋转;
  return Math.abs(Math.cos(旋转)) > 0.5 ? { 横: 项.宽, 纵: 项.深 } : { 横: 项.深, 纵: 项.宽 };
}

test('室内_陈设全部落在房间内且不穿顶', () => {
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    const 半宽 = 房间内净半宽(场所.房间);
    const 半深 = 房间内净半深(场所.房间);
    for (const 项 of 场所陈设(场所)) {
      const { 横, 纵 } = 陈设足迹(项);
      assert.ok(项.x - 横 / 2 >= -半宽 - 0.2, `${编号} 陈设越左墙 ${项.材质}`);
      assert.ok(项.x + 横 / 2 <= 半宽 + 0.2, `${编号} 陈设越右墙 ${项.材质}`);
      assert.ok(项.z - 纵 / 2 >= -半深 - 0.2, `${编号} 陈设越前墙 ${项.材质}`);
      assert.ok(项.z + 纵 / 2 <= 半深 + 0.2, `${编号} 陈设越后墙 ${项.材质}`);
      assert.ok(项.底 + 项.高 <= 场所.房间.层高 + 0.05, `${编号} 陈设穿顶 ${项.材质}`);
      assert.ok(项.底 >= -0.01, `${编号} 陈设陷地 ${项.材质}`);
    }
  }
});

test('室内_手工门离各自锚点在步行可达范围内', () => {
  const 限 = (编号: string): number => (商店编号.includes(编号) ? 40 : 住宅编号.includes(编号) ? 120 : 20);
  for (const 编号 of [...商店编号, ...住宅编号, ...任务编号]) {
    const 场所 = 室内场所表[编号];
    const 距离 = Math.hypot(场所.门.x - 场所.锚点.x, 场所.门.z - 场所.锚点.z);
    assert.ok(距离 <= 限(编号), `${编号} 门口离锚点 ${距离.toFixed(1)}m`);
  }
});

test('室内_相机后撤距离把相机留在墙内侧', () => {
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    const 出生 = 出生位置(场所);
    const 距离 = 室内后撤距离(场所, 出生.x, 出生.z, 出生.朝向, 3.0);
    assert.ok(距离 >= 室内相机最近距离 - 1e-9, `${编号} 相机距离 ${距离} 太近`);
    assert.ok(距离 <= 3.0 + 1e-9, `${编号} 相机距离 ${距离} 超过期望`);
    const 相机位 = 世界位置转局部(场所, 出生.x - Math.sin(出生.朝向) * 距离, 出生.z - Math.cos(出生.朝向) * 距离);
    assert.ok(Math.abs(相机位.x) <= 房间内净半宽(场所.房间) - 室内相机贴墙余量 + 1e-6, `${编号} 相机 x=${相机位.x} 越墙`);
    assert.ok(Math.abs(相机位.z) <= 房间内净半深(场所.房间) - 室内相机贴墙余量 + 1e-6, `${编号} 相机 z=${相机位.z} 越墙`);
  }
});

test('室内_相机后撤距离在空旷方向取期望值', () => {
  const 场所 = 室内场所表['shang-dian-bianli'];
  const 中心 = 局部位置转世界(场所, 0, 0);
  assert.equal(室内后撤距离(场所, 中心.x, 中心.z, 房间旋转(场所), 3.0), 3);
  assert.equal(室内后撤距离(场所, 中心.x, 中心.z, 房间旋转(场所) + Math.PI, 3.0), 3);
});

test('室内_相机后撤距离非法期望返回零', () => {
  const 场所 = 室内场所表['shang-dian-bianli'];
  assert.equal(室内后撤距离(场所, 0, 0, 0, 0), 0);
  assert.equal(室内后撤距离(场所, 0, 0, 0, -1), 0);
  assert.equal(室内后撤距离(场所, 0, 0, 0, Number.NaN), 0);
});

test('室内_出门点与室外离开位置一致且随局部横移平移', () => {
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    const 门轴心 = 局部位置转世界(场所, -(场所.房间偏移 ?? 0), 0);
    const 出门 = 室内出门世界点(门轴心, 房间旋转(场所), 场所.房间.深 / 2, 0);
    const 室外 = 室外离开位置(场所, 室内输入参数.出门距离);
    assert.ok(Math.hypot(出门.x - 室外.x, 出门.z - 室外.z) < 1e-9, `${编号} 出门点偏离室外离开位置`);
    const 偏 = 室内出门世界点(门轴心, 房间旋转(场所), 场所.房间.深 / 2, 0.6);
    const 横轴 = { x: Math.cos(房间旋转(场所)), z: -Math.sin(房间旋转(场所)) };
    assert.ok(Math.abs((偏.x - 出门.x) - 横轴.x * 0.6) < 1e-9 && Math.abs((偏.z - 出门.z) - 横轴.z * 0.6) < 1e-9, `${编号} 横移方向错误`);
  }
});

test('室内_出门点夹住横向偏移且非法输入回落到门口', () => {
  const 场所 = 室内场所表['shang-dian-bianli'];
  const 中心 = 房间中心(场所);
  const 旋 = 房间旋转(场所);
  const 半深 = 场所.房间.深 / 2;
  const 右 = 室内出门世界点(中心, 旋, 半深, 99);
  const 限 = 室内出门世界点(中心, 旋, 半深, 室内输入参数.出门横向余量);
  assert.deepEqual(右, 限);
  assert.deepEqual(室内出门世界点(中心, 旋, 半深, Number.NaN), 室内出门世界点(中心, 旋, 半深, 0));
});

test('室内_规范室内输入拒绝超限与缺字段', () => {
  const 合格 = { 场所: 'shang-dian-bianli', x: 1, z: -2, heading: 0.5, 旋转: 1.2, 半宽: 6, 半深: 6, 中心: { x: 0, z: 0 } };
  assert.deepEqual(规范室内输入(合格), 合格);
  assert.equal(规范室内输入(null), null);
  assert.equal(规范室内输入({ ...合格, 场所: '' }), null);
  assert.equal(规范室内输入({ ...合格, 场所: 'x'.repeat(49) }), null);
  assert.equal(规范室内输入({ ...合格, x: Number.NaN }), null);
  assert.equal(规范室内输入({ ...合格, 半宽: 0.1 }), null);
  assert.equal(规范室内输入({ ...合格, 半深: 室内输入参数.最大半深 + 1 }), null);
  assert.equal(规范室内输入({ ...合格, 中心: null }), null);
  const 越界 = 规范室内输入({ ...合格, x: 99, z: -99 });
  assert.deepEqual(越界, { ...合格, x: 6, z: -6 });
});

function 净宽网格(场所: 室内场所定义, 净宽半径: number, 步 = 0.6): { 列: number; 行: number; 通: Uint8Array; 半宽: number; 半深: number } {
  const 半宽 = 房间内净半宽(场所.房间);
  const 半深 = 房间内净半深(场所.房间);
  const 列 = Math.max(1, Math.floor((半宽 * 2) / 步));
  const 行 = Math.max(1, Math.floor((半深 * 2) / 步));
  const 通 = new Uint8Array(列 * 行);
  for (let j = 0; j < 行; j++) {
    for (let i = 0; i < 列; i++) {
      const 世界 = 局部位置转世界(场所, -半宽 + 步 * (i + 0.5), -半深 + 步 * (j + 0.5));
      通[j * 列 + i] = 房间内可站立(场所, 世界.x, 世界.z, 净宽半径) ? 1 : 0;
    }
  }
  return { 列, 行, 通, 半宽, 半深 };
}

function 可达格数(网格: { 列: number; 行: number; 通: Uint8Array; 半宽: number; 半深: number }, 起: { x: number; z: number }, 步 = 0.6): number {
  const 格 = (x: number, z: number): number => {
    const i = Math.min(网格.列 - 1, Math.max(0, Math.floor((x + 网格.半宽) / 步)));
    const j = Math.min(网格.行 - 1, Math.max(0, Math.floor((z + 网格.半深) / 步)));
    return j * 网格.列 + i;
  };
  const 起格 = 格(起.x, 起.z);
  if (网格.通[起格] !== 1) return 0;
  const 访 = new Uint8Array(网格.列 * 网格.行);
  访[起格] = 1;
  const 队 = [起格];
  for (let 头 = 0; 头 < 队.length; 头++) {
    const 当前 = 队[头];
    const i = 当前 % 网格.列;
    const j = (当前 - i) / 网格.列;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + di;
      const nj = j + dj;
      if (ni < 0 || nj < 0 || ni >= 网格.列 || nj >= 网格.行) continue;
      const 号 = nj * 网格.列 + ni;
      if (访[号] || 网格.通[号] !== 1) continue;
      访[号] = 1;
      队.push(号);
    }
  }
  return 队.length;
}

function 连通(网格: { 列: number; 行: number; 通: Uint8Array; 半宽: number; 半深: number }, 起: { x: number; z: number }, 止: { x: number; z: number }, 步 = 0.6): boolean {
  const 格 = (x: number, z: number): number => {
    const i = Math.min(网格.列 - 1, Math.max(0, Math.floor((x + 网格.半宽) / 步)));
    const j = Math.min(网格.行 - 1, Math.max(0, Math.floor((z + 网格.半深) / 步)));
    return j * 网格.列 + i;
  };
  const 起格 = 格(起.x, 起.z);
  const 目格 = 格(止.x, 止.z);
  if (网格.通[起格] !== 1 || 网格.通[目格] !== 1) return false;
  const 访 = new Uint8Array(网格.列 * 网格.行);
  访[起格] = 1;
  const 队 = [起格];
  for (let 头 = 0; 头 < 队.length; 头++) {
    const 当前 = 队[头];
    if (当前 === 目格) return true;
    const i = 当前 % 网格.列;
    const j = (当前 - i) / 网格.列;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + di;
      const nj = j + dj;
      if (ni < 0 || nj < 0 || ni >= 网格.列 || nj >= 网格.行) continue;
      const 号 = nj * 网格.列 + ni;
      if (访[号] || 网格.通[号] !== 1) continue;
      访[号] = 1;
      队.push(号);
    }
  }
  return false;
}

test('室内_出生点沿 1.2 米净宽能走开，且每个分区都走得到', () => {
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    const 宽带 = 净宽网格(场所, 0.6);
    const 可走数 = 宽带.通.reduce((和, 值) => 和 + 值, 0);
    assert.ok(可走数 >= 12, `${编号} 房间里有 1.2 米净宽的位置只有 ${可走数} 格`);
    const 出生局部 = 世界位置转局部(场所, 出生位置(场所).x, 出生位置(场所).z);
    const 出口局部 = 世界位置转局部(场所, 出口位置(场所).x, 出口位置(场所).z);
    assert.equal(连通(宽带, 出生局部, 出口局部), true, `${编号} 出生点到出口点没有 1.2 米净宽通路`);
    const 可达数 = 可达格数(宽带, 出生局部);
    assert.ok(可达数 / 可走数 >= 0.5, `${编号} 1.2 米净宽区域只走得到 ${((可达数 / 可走数) * 100).toFixed(0)}%`);
    const 窄人 = 净宽网格(场所, 人物半径, 0.3);
    for (const 区 of 场所.分区) {
      const 心 = { x: (区.x0 + 区.x1) / 2, z: (区.z0 + 区.z1) / 2 };
      let 最近 = Infinity;
      let 落点 = 心;
      for (let j = 0; j < 窄人.行; j++) {
        for (let i = 0; i < 窄人.列; i++) {
          if (窄人.通[j * 窄人.列 + i] !== 1) continue;
          const x = -窄人.半宽 + 0.3 * (i + 0.5);
          const z = -窄人.半深 + 0.3 * (j + 0.5);
          if (x < 区.x0 || x > 区.x1 || z < 区.z0 || z > 区.z1) continue;
          const 距 = (x - 心.x) ** 2 + (z - 心.z) ** 2;
          if (距 < 最近) {
            最近 = 距;
            落点 = { x, z };
          }
        }
      }
      assert.ok(最近 < Infinity, `${编号} 分区 ${区.用途} 没有站得住人的位置`);
      assert.equal(连通(窄人, 出生局部, 落点, 0.3), true, `${编号} 走不到分区 ${区.用途}`);
    }
  }
});

