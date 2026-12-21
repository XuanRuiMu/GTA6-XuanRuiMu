import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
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
import {
  规划程序化店铺,
  生成店铺陈设,
  生成店铺阻挡,
  找临街面,
  种子计算,
  同时激活上限,
  门面标记上限,
  门面重建距离,
  最小房间深,
  最小房间宽,
  最大房间深,
  最大房间宽,
  临街判定距离,
  门外净空
} from '../../shared/domain/临街店铺室内.js';
import type { 建筑视图, 占用查询 } from '../../shared/domain/临街店铺室内.js';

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
  高: number;
  多边形: 多边形[];
}

interface 视图 {
  高: number;
  最小X: number;
  最大X: number;
  最小Z: number;
  最大Z: number;
  中心X: number;
  中心Z: number;
  轮廓: 点[][];
}

function 读建筑数据(): 建筑[] {
  const 原始 = readFileSync(new URL('../../client/world/js/building-geodata.bin.gz', import.meta.url));
  const 数据 = new Uint8Array(gunzipSync(原始));
  const 头 = new DataView(数据.buffer, 数据.byteOffset, 数据.byteLength);
  const x起 = 12 + 头.getUint32(4, true);
  const z起 = x起 + 头.getUint32(8, true);
  const 流 = (起: number) => {
    let 游标 = 起;
    return {
      数(): number {
        let 值 = 0;
        let 位 = 0;
        let 字节 = 0;
        do {
          字节 = 数据[游标++];
          值 |= (字节 & 127) << 位;
          位 += 7;
        } while (字节 & 128);
        return 值;
      }
    };
  };
  const 元 = 流(12);
  const xs = 流(x起);
  const zs = 流(z起);
  const 增量 = (流对象: { 数(): number }): number => {
    const 值 = 流对象.数();
    return (值 >>> 1) ^ -(值 & 1);
  };
  const 数量 = 元.数();
  let x = 0;
  let z = 0;
  const 列表: 建筑[] = [];
  for (let 序 = 0; 序 < 数量; 序++) {
    const 高 = 元.数();
    元.数();
    const 多边形表: 多边形[] = [];
    for (let n = 元.数(); n > 0; n--) {
      const 环表: 点[][] = [];
      for (let m = 元.数(); m > 0; m--) {
        const 环: 点[] = [];
        for (let k = 元.数(); k > 0; k--) {
          x += 增量(xs);
          z += 增量(zs);
          环.push({ x: x * 0.5, z: z * 0.5 });
        }
        环表.push(环);
      }
      多边形表.push({ outer: 环表[0], holes: 环表.slice(1) });
    }
    列表.push({ 序, 高, 多边形: 多边形表 });
  }
  return 列表;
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

function 转视图(建筑: 建筑): 视图 {
  let 最小X = Infinity;
  let 最大X = -Infinity;
  let 最小Z = Infinity;
  let 最大Z = -Infinity;
  const 轮廓: 点[][] = [];
  for (const 多 of 建筑.多边形) {
    for (const 环 of [多.outer, ...多.holes]) {
      轮廓.push(环);
      for (const 点 of 环) {
        最小X = Math.min(最小X, 点.x);
        最大X = Math.max(最大X, 点.x);
        最小Z = Math.min(最小Z, 点.z);
        最大Z = Math.max(最大Z, 点.z);
      }
    }
  }
  return { 高: 建筑.高, 最小X, 最大X, 最小Z, 最大Z, 中心X: (最小X + 最大X) / 2, 中心Z: (最小Z + 最大Z) / 2, 轮廓 };
}

const 全城格 = (() => {
  const 格宽 = 12;
  const 表 = new Map<string, number[]>();
  for (const 建筑 of 建筑数据) {
    if (建筑.高 < 2) continue;
    let 最小X = Infinity;
    let 最大X = -Infinity;
    let 最小Z = Infinity;
    let 最大Z = -Infinity;
    for (const 多 of 建筑.多边形) {
      for (const 点 of 多.outer) {
        最小X = Math.min(最小X, 点.x);
        最大X = Math.max(最大X, 点.x);
        最小Z = Math.min(最小Z, 点.z);
        最大Z = Math.max(最大Z, 点.z);
      }
    }
    for (let ix = Math.floor(最小X / 格宽); ix <= Math.floor(最大X / 格宽); ix++) {
      for (let iz = Math.floor(最小Z / 格宽); iz <= Math.floor(最大Z / 格宽); iz++) {
        const 键 = `${ix},${iz}`;
        let 列表 = 表.get(键);
        if (!列表) 表.set(键, (列表 = []));
        列表.push(建筑.序);
      }
    }
  }
  return { 格宽, 表 };
})();

function 造占用(排除: 建筑 | null): 占用查询 {
  return (x: number, z: number): boolean => {
    const ix = Math.floor(x / 全城格.格宽);
    const iz = Math.floor(z / 全城格.格宽);
    const 列表 = 全城格.表.get(`${ix},${iz}`);
    if (!列表) return false;
    for (const 序 of 列表) {
      const 建筑 = 建筑数据[序];
      if (建筑 === 排除) continue;
      if (在建筑内(建筑, x, z)) return true;
    }
    return false;
  };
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

test('室内_门点落在真实建筑外墙上', () => {
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    const 建筑 = 建筑数据.find((项) => 项.序 === 场所.楼序);
    assert.ok(建筑, `${编号} 的楼序 ${场所.楼序} 不存在`);
    assert.equal(Math.round(建筑.高), 场所.楼高);
    const 距离 = 到外墙距离(建筑, 场所.门.x, 场所.门.z);
    assert.ok(距离 <= 0.35, `${编号} 门点离墙 ${距离.toFixed(2)}m`);
  }
});

test('室内_门朝建筑外且门外 0.6 米不在楼内', () => {
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    const 建筑 = 建筑数据.find((项) => 项.序 === 场所.楼序);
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
      const 挡路 = 建筑数据.find((项) => 项.序 !== 场所.楼序 && 项.高 > 2.5 && 在建筑内(项, x, z));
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

function 造空场地(): 建筑视图 {
  return { 高: 20, 最小X: 0, 最大X: 20, 最小Z: 0, 最大Z: 20, 中心X: 10, 中心Z: 10, 轮廓: [[{ x: 0, z: 0 }, { x: 20, z: 0 }, { x: 20, z: 20 }, { x: 0, z: 20 }]] };
}

test('临街_空地建筑能选出一条朝空的临街面', () => {
  const 空 = 造空场地();
  const 面 = 找临街面(空, () => false);
  assert.ok(面, '空地建筑选不出临街面');
  assert.ok(面.边长 >= 5);
  assert.ok(Math.abs(Math.sin(面.朝向)) + Math.abs(Math.cos(面.朝向)) > 0.99);
  const 外x = Math.sin(面.朝向);
  const 外z = Math.cos(面.朝向);
  assert.equal(外x * (10 - 面.x) + 外z * (10 - 面.z) < 0, true, '法线没有背离建筑中心');
  assert.ok(面.x >= -0.5 && 面.x <= 20.5 && 面.z >= -0.5 && 面.z <= 20.5);
});

test('临街_四面被别的楼围住的建筑不算临街', () => {
  const 空 = 造空场地();
  const 围 = (x: number, z: number): boolean => (x < 0 || x > 20 || z < 0 || z > 20) && Math.abs(x - 10) < 40 && Math.abs(z - 10) < 40;
  assert.equal(找临街面(空, 围), null);
  assert.equal(规划程序化店铺(空, 围), null);
});

test('临街_太矮或太小的建筑不生成店铺', () => {
  const 矮 = { ...造空场地(), 高: 3 };
  assert.equal(找临街面(矮, () => false), null);
  const 小 = { ...造空场地(), 最大X: 5, 最大Z: 5 };
  assert.equal(找临街面(小, () => false), null);
});

test('临街_店铺规划确定性与房间区间', () => {
  const 建筑 = 造空场地();
  const 甲 = 规划程序化店铺(建筑, () => false);
  const 乙 = 规划程序化店铺(建筑, () => false);
  assert.ok(甲 && 乙);
  assert.deepEqual(甲, 乙);
  assert.ok(甲.房间.宽 >= 最小房间宽 && 甲.房间.宽 <= 最大房间宽);
  assert.ok(甲.房间.深 >= 最小房间深 && 甲.房间.深 <= 最大房间深);
  assert.ok(甲.房间.层高 >= 2.8);
  assert.ok(甲.种子 === 种子计算(建筑.中心X, 建筑.中心Z));
  const 平移 = 规划程序化店铺({ ...建筑, 最大X: 30, 中心X: 15 }, () => false);
  assert.ok(平移 && 平移.种子 !== 甲.种子, '不同位置应给出不同种子');
});

test('临街_程序化陈设确定且不越墙不挡门口', () => {
  const 规划 = 规划程序化店铺(造空场地(), () => false);
  assert.ok(规划);
  const 甲 = 生成店铺陈设(规划.布局, 规划.房间, 规划.种子);
  const 乙 = 生成店铺陈设(规划.布局, 规划.房间, 规划.种子);
  assert.deepEqual(甲, 乙);
  const 丙 = 生成店铺陈设(规划.布局, 规划.房间, 规划.种子 ^ 0x1234);
  assert.notDeepEqual(甲, 丙);
  甲.forEach((项, 序) => assert.deepEqual(项, 乙[序]));
  const 半宽 = 房间内净半宽(规划.房间);
  const 半深 = 房间内净半深(规划.房间);
  for (const 项 of 甲) {
    assert.ok(项.x - 项.宽 / 2 >= -半宽 - 0.3, `陈设越左墙 ${项.材质}`);
    assert.ok(项.x + 项.宽 / 2 <= 半宽 + 0.3, `陈设越右墙 ${项.材质}`);
    assert.ok(项.z - 项.深 / 2 >= -半深 - 0.3, `陈设越前墙 ${项.材质}`);
    assert.ok(项.z + 项.深 / 2 <= 半深 + 0.3, `陈设越后墙 ${项.材质}`);
  }
  const 门口 = (项: { x: number; z: number; 宽: number; 深: number; 阻挡: boolean }): boolean =>
    项.阻挡 && Math.abs(项.x) < 1.45 + 项.宽 / 2 && 项.z < -半深 + 2.6;
  assert.equal(甲.some(门口), false, '程序化陈设挡在门口通道上');
  const 阻挡 = 生成店铺阻挡(甲);
  assert.ok(阻挡.length >= 3, '程序化阻挡太少');
  for (const 矩形 of 阻挡) {
    assert.ok(矩形.x1 > 矩形.x0 && 矩形.z1 > 矩形.z0);
  }
});

test('临街_上限策略与门面参数固定', () => {
  assert.equal(同时激活上限, 1);
  assert.equal(门面标记上限, 24);
  assert.ok(门面重建距离 >= 20);
  assert.ok(临街判定距离 >= 30);
  assert.ok(门外净空 >= 1.5);
});

test('临街_全城扫描能识别出真实临街店铺并可生成室内', () => {
  let 可临街 = 0;
  let 可规划 = 0;
  let 采样 = 0;
  for (const 建筑 of 建筑数据) {
    if (采样 >= 4000) break;
    采样 += 1;
    if (建筑.高 < 4.5) continue;
    const 视图 = 转视图(建筑);
    const 占用 = 造占用(建筑);
    if (!找临街面(视图, 占用)) continue;
    可临街 += 1;
    if (规划程序化店铺(视图, 占用)) 可规划 += 1;
  }
  assert.equal(可临街, 可规划, '可临街与可规划数量应一致');
  assert.ok(可临街 > 400, `采样 ${采样} 栋只识别出 ${可临街} 家临街店铺`);
  assert.ok(可临街 < 采样, '临街判定把所有楼都算进去了');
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

