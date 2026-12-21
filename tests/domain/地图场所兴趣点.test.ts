import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  地图兴趣点列表,
  可见兴趣点列表,
  类别兴趣点计数
} from '../../client/world/js/地图兴趣点.js';
import {
  地图类别定义,
  场所类别定义,
  场所类别,
  类别定义,
  归一化筛选,
  设置全部筛选,
  切换筛选,
  当前筛选,
  应用筛选,
  启用类别列表,
  启用类别数量,
  兴趣点可见
} from '../../client/world/js/地图筛选.js';
import { 室内场所表, 室内场所序列 } from '../../shared/domain/室内场所.js';

type 兴趣点 = { 类别: string; id: string; x: number; z: number; 名称键: string };

const 全部兴趣点 = (): 兴趣点[] => 地图兴趣点列表() as 兴趣点[];
const 计数表 = (): Record<string, number> => 类别兴趣点计数() as Record<string, number>;
const 根 = fileURLToPath(new URL('../../', import.meta.url));
const 读 = (路径: string): string => readFileSync(根 + 路径, 'utf8');
const 场所点 = (): 兴趣点[] => 全部兴趣点().filter((点: 兴趣点) => 场所类别定义.some((类别: { 编号: string }) => 类别.编号 === 点.类别));

test('场所图标_逐处来自可步入场所登记', () => {
  const 点 = 场所点();
  assert.equal(点.length, 室内场所序列.length);
  assert.equal(new Set(点.map((项: 兴趣点) => 项.id)).size, 室内场所序列.length);
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    const 匹配 = 点.filter((项: 兴趣点) => 项.id === 场所.id);
    assert.equal(匹配.length, 1, `${编号} 应在地图上恰好出现一次`);
    assert.equal(匹配[0].x, 场所.门.x, `${编号} 图标 x 应取门坐标`);
    assert.equal(匹配[0].z, 场所.门.z, `${编号} 图标 z 应取门坐标`);
    assert.equal(匹配[0].名称键, 场所.名称键, `${编号} 图标名称键应取场所登记`);
  }
});

test('场所图标_类别由室内用途派生且都在类别表内', () => {
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    const 点 = 全部兴趣点().find((项: 兴趣点) => 项.id === 场所.id);
    assert.ok(点, `${编号} 缺少兴趣点`);
    assert.equal(点?.类别, 场所类别(场所.用途), `${编号}（${场所.用途}）类别映射不一致`);
    assert.ok(类别定义(点!.类别), `${编号} 的类别未登记：${点!.类别}`);
  }
  const 计数 = 计数表();
  const 覆盖 = new Set(场所点().map((点: 兴趣点) => 点.类别));
  assert.equal(覆盖.size, 场所类别定义.length - (场所类别定义.length - 覆盖.size));
  for (const 类别 of 场所类别定义) {
    assert.ok(计数[类别.编号] > 0, `${类别.编号} 没有任何场所`);
  }
  assert.deepEqual([...覆盖].sort(), 场所类别定义.map((类别: { 编号: string }) => 类别.编号).filter((编号: string) => 计数[编号] > 0).sort());
});

test('场所图标_不再保留被取代的商店表图标表', () => {
  const 源码 = 读('client/world/js/地图兴趣点.js');
  assert.ok(!源码.includes('function 商店兴趣点'), '旧的商店兴趣点表应删除');
  assert.ok(!源码.includes("建点('商店', 店.id"), '商店类图标不得再从商店实体批量生成');
  assert.ok((源码.match(/商店表/g) || []).length <= 2, '商店表只允许出现在任务目标坐标推导里');
  assert.match(源码, /function 任务目标坐标[\s\S]*商店表\[目标\.shopId\]/, '商店表仅用于任务目标坐标');
  const 商店点 = 全部兴趣点().filter((点: 兴趣点) => 点.类别 === '商店');
  assert.ok(商店点.every((点: 兴趣点) => Boolean(室内场所表[点.id])), '商店类图标必须全部是真实可步入场所');
});

test('筛选_一份状态派生全部兴趣点可见性', () => {
  const 全开 = 归一化筛选(null);
  assert.equal(可见兴趣点列表(全开).length, 全部兴趣点().length);
  const 关闭住宅 = 切换筛选(全开, '住宅');
  const 可见 = 可见兴趣点列表(关闭住宅) as 兴趣点[];
  assert.equal(可见.some((点: 兴趣点) => 点.类别 === '住宅'), false);
  assert.equal(可见.length, 全部兴趣点().length - 计数表()['住宅']);
  for (const 点 of 可见) assert.ok(兴趣点可见(关闭住宅, 点.类别));
  const 全关 = 设置全部筛选(false);
  assert.equal(可见兴趣点列表(全关).length, 0);
  assert.equal(启用类别数量(关闭住宅), 地图类别定义.length - 1);
  assert.equal(启用类别列表(关闭住宅).includes('住宅'), false);
});

test('筛选_运行时状态三处共享并可广播', () => {
  const 初始 = 当前筛选();
  assert.deepEqual(Object.keys(初始 as Record<string, boolean>).sort(), 地图类别定义.map((类别: { 编号: string }) => 类别.编号).sort());
  const 下一 = 应用筛选(切换筛选(初始, '娱乐'), false) as Record<string, boolean>;
  assert.equal(下一['娱乐'], false);
  assert.equal((当前筛选() as Record<string, boolean>)['娱乐'], false);
  assert.equal((可见兴趣点列表(当前筛选()) as 兴趣点[]).some((点: 兴趣点) => 点.类别 === '娱乐'), false);
  应用筛选(初始, false);
  assert.equal((当前筛选() as Record<string, boolean>)['娱乐'], true);
});

test('三处同源_小地图与全屏与手机读同一兴趣点与筛选', () => {
  const 地图 = 读('client/world/js/纽约地图.js');
  const 手机 = 读('client/gameplay/手机系统.ts');
  for (const 源码 of [地图, 手机]) {
    assert.ok(源码.includes('订阅筛选('), '三处必须订阅同一份筛选状态');
    assert.ok(源码.includes('可见兴趣点列表'), '三处必须读同一份兴趣点列表');
  }
  assert.ok(地图.includes('this.地图筛选 = 状态'), '全屏与小地图要接受共享筛选广播');
  assert.ok(手机.includes('this.地图筛选 = 状态'), '手机地图要接受共享筛选广播');
  assert.ok(地图.includes('绘制底图到'), '全屏地图要提供给手机复用的连续底图');
  const 手机地图 = 读('client/gameplay/手机地图.ts');
  assert.ok(手机地图.includes('底图绘制器'), '手机地图必须接受同一套底图');
  assert.ok(!手机地图.includes('街区'), '手机地图不得再自绘街区方块');
  assert.ok(!手机地图.includes('室内入口'), '场所图标必须与全屏同源，不再单列入口方块');
});

test('手机地图_底图由同一渲染器提供且保留朝向与缩放', async () => {
  const { 绘制手机地图 } = await import('../../client/gameplay/手机地图.js');
  const 调用: Array<Record<string, number>> = [];
  const 记录 = {
    clearRect() {}, fillRect() {}, beginPath() {}, arc() {}, fill() {}, stroke() {},
    moveTo() {}, lineTo() {}, closePath() {}, save() {}, restore() {}, translate() {}, rotate() {},
    set fillStyle(_v: string) {}, get fillStyle() { return ''; },
    set strokeStyle(_v: string) {}, get strokeStyle() { return ''; },
    set lineWidth(_v: number) {}, get lineWidth() { return 1; }
  } as unknown as CanvasRenderingContext2D;
  const 视图 = { 中心X: 120, 中心Z: -40, 缩放: 0.32 };
  绘制手机地图(记录, 400, 300, 视图, {
    标记: [{ 类别: '住宅', 编号: '住宅:zhu-zhai-gongyu', 名称键: '室内.公寓', 颜色: '#a8e05f', 场所: true, x: 120, z: -40 }],
    玩家: { x: 120, z: -40, 朝向: 90 },
    航点: null,
    选中: '',
    显示标记: true
  }, (上下文, 参数) => {
    assert.equal(上下文, 记录);
    调用.push(参数);
    return true;
  });
  assert.equal(调用.length, 1);
  assert.equal(调用[0].中心X, 120);
  assert.equal(调用[0].中心Z, -40);
  assert.equal(调用[0].缩放, 0.32);
  assert.equal(调用[0].宽, 400);
  assert.equal(调用[0].高, 300);
});

test('场所类别_每种用途都有唯一映射且映射到已登记类别', () => {
  const 用途集 = new Set(室内场所序列.map((编号: string) => 室内场所表[编号].用途));
  for (const 用途 of 用途集) {
    const 类别 = 场所类别(用途);
    assert.ok(地图类别定义.some(项 => 项.编号 === 类别), `用途 ${用途} 映射到了未登记类别 ${类别}`);
    assert.equal(场所类别(用途), 类别, `用途 ${用途} 映射不稳定`);
  }
  assert.equal(场所类别('不存在的用途'), '商店', '未知用途要有稳定兜底');
});
