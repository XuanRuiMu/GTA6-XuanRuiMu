import * as THREE from 'three/webgpu';
import { 取随机事件定义 } from '../../../shared/domain/随机事件.js';
import { 取随机事件场景表现 } from '../../../shared/domain/随机事件表现.js';
import { 日志实例 } from '../../../shared/domain/日志.js';
import { 材质族表 } from '../../../shared/domain/材质族.js';
import { 取文本 } from '../../locales/index.js';
import { 世界飘字 } from './世界飘字.js';
import { 世界交互按键, 当前键显示 } from './按键配置.js';
import * as 意图 from '../../input/意图.js';
import { 取共享近景人物批 } from './人物实例化.js';

const 介入文案键 = Object.freeze({ 制止: '随机事件.介入.制止', 参与: '随机事件.介入.参与', 报警: '随机事件.介入.报警' });
const 介按键位动作 = Object.freeze({ 参与: '事件介入', 报警: '事件报警' });
const 场景可见半径米 = 200;

function 建材质(颜色, 参数 = {}) {
  return new THREE.MeshStandardMaterial({ color: 颜色, roughness: 0.52, metalness: 0.22, ...参数 });
}

function 建发光材质(颜色) {
  return new THREE.MeshStandardMaterial({ color: 颜色, emissive: 颜色, emissiveIntensity: 1.6, roughness: 0.6 });
}

function 建人物位(组, 名称, 角色, 位置, 朝向, 身高) {
  const 位 = new THREE.Group();
  位.name = 名称;
  位.position.set(位置[0], 位置[1] ?? 0, 位置[2]);
  位.rotation.y = 朝向;
  位.userData.人物位 = true;
  位.userData.角色 = 角色 === 'jason' ? 'jason' : 'lucia';
  位.userData.身高 = Number.isFinite(身高) ? 身高 : undefined;
  组.add(位);
  const 位们 = 组.userData.人物位表 ?? (组.userData.人物位表 = []);
  位们.push(位);
  return 位;
}

function 建车轮组(材质, 长, 宽, 半径 = 0.36) {
  const 组 = new THREE.Group();
  const 几何 = new THREE.CylinderGeometry(半径, 半径, 0.24, 12);
  for (const 纵 of [-1, 1]) {
    for (const 横 of [-1, 1]) {
      const 轮 = new THREE.Mesh(几何, 材质);
      轮.name = '车轮';
      轮.rotation.z = Math.PI * 0.5;
      轮.position.set(横 * 宽 * 0.5, 半径, 纵 * 长 * 0.32);
      组.add(轮);
    }
  }
  return 组;
}

function 建警车() {
  const 组 = new THREE.Group();
  const 车身 = 建材质(0x1b2530, { metalness: 0.6, roughness: 0.28 });
  const 白漆 = 建材质(0xeef2f6, { metalness: 0.3, roughness: 0.45 });
  const 玻璃 = 建材质(0x121a24, { metalness: 0.7, roughness: 0.16 });
  const 橡胶 = 建材质(0x14161a, { metalness: 0.1, roughness: 0.9 });
  const 车体 = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.66, 4.1), 车身);
  车体.name = '警车车身';
  车体.position.y = 1.0;
  组.add(车体);
  const 驾驶舱 = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.58, 2.0), 玻璃);
  驾驶舱.name = '警车驾驶室';
  驾驶舱.position.set(0, 1.58, -0.15);
  组.add(驾驶舱);
  const 车顶 = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.12, 2.05), 车身);
  车顶.name = '警车车顶';
  车顶.position.set(0, 1.88, -0.15);
  组.add(车顶);
  const 机盖 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.16, 1.1), 车身);
  机盖.name = '警车机盖';
  机盖.position.set(0, 1.34, 1.55);
  组.add(机盖);
  for (const 侧 of [-1, 1]) {
    const 门 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.56, 1.5), 白漆);
    门.name = '警车白门';
    门.position.set(侧 * 0.94, 1.02, 0.1);
    组.add(门);
    const 大灯 = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.08), 建发光材质(0xfff0c2));
    大灯.name = '警车大灯';
    大灯.position.set(侧 * 0.58, 1.1, 2.06);
    组.add(大灯);
    const 尾灯 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.06), 建发光材质(0xff4a4a));
    尾灯.name = '警车尾灯';
    尾灯.position.set(侧 * 0.6, 1.18, -2.06);
    组.add(尾灯);
  }
  const 灯座 = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.1, 0.34), 建材质(0x2a2f36, { roughness: 0.7 }));
  灯座.name = '警车灯座';
  灯座.position.set(0, 1.98, -0.15);
  组.add(灯座);
  const 红灯 = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.16, 0.28), 建发光材质(0xff2e46));
  红灯.name = '警车红灯';
  红灯.position.set(-0.3, 2.08, -0.15);
  组.add(红灯);
  const 蓝灯 = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.16, 0.28), 建发光材质(0x3fa8ff));
  蓝灯.name = '警车蓝灯';
  蓝灯.position.set(0.3, 2.08, -0.15);
  组.add(蓝灯);
  组.add(建车轮组(橡胶, 3.6, 2.02, 0.36));
  组.userData.红灯 = 红灯;
  组.userData.蓝灯 = 蓝灯;
  return 组;
}

function 建斗殴() {
  const 组 = new THREE.Group();
  const 甲 = 建人物位(组, '斗殴者甲', 'jason', [-0.62, 0, 0], Math.PI * 0.42);
  const 乙 = 建人物位(组, '斗殴者乙', 'lucia', [0.68, 0, 0.1], -Math.PI * 0.46);
  const 包 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.28), 建材质(0x4a3b2a));
  包.name = '被抢背包';
  包.position.set(1.35, 0.16, -0.55);
  包.rotation.y = 0.6;
  组.add(包);
  组.userData.甲 = 甲;
  组.userData.乙 = 乙;
  return 组;
}

function 建翻车() {
  const 组 = new THREE.Group();
  const 车壳 = new THREE.Group();
  const 漆 = 建材质(0x6b4f3a, { metalness: 0.45, roughness: 0.42 });
  const 玻璃 = 建材质(0x1b2733, { metalness: 0.7, roughness: 0.16 });
  const 橡胶 = 建材质(0x14161a, { metalness: 0.08, roughness: 0.9 });
  const 车体 = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.72, 4.2), 漆);
  车体.name = '翻车车体';
  车体.position.y = 0.86;
  车壳.add(车体);
  const 舱 = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.6, 2.0), 玻璃);
  舱.name = '翻车驾驶室';
  舱.position.set(0, 1.5, -0.2);
  车壳.add(舱);
  const 顶 = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.12, 2.05), 漆);
  顶.name = '翻车车顶';
  顶.position.set(0, 1.82, -0.2);
  车壳.add(顶);
  车壳.add(建车轮组(橡胶, 3.6, 2.0));
  车壳.name = '翻倒车壳';
  车壳.rotation.z = Math.PI * 0.52;
  车壳.position.y = 0.95;
  组.add(车壳);
  const 货 = 建材质(0x9a7d52, { roughness: 0.85 });
  const 货袋 = [];
  for (const [横, 纵, 转] of [[1.1, 0.4, 0.5], [1.55, -0.7, 0.2], [0.9, 1.25, 0.9]]) {
    const 袋 = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.32, 0.34), 货);
    袋.name = '散落货袋';
    袋.position.set(横, 0.16, 纵);
    袋.rotation.y = 转;
    组.add(袋);
    货袋.push(袋);
  }
  const 烟 = new THREE.Mesh(
    new THREE.ConeGeometry(0.74, 4.6, 10, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x2c2f33, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide })
  );
  烟.name = '翻车黑烟';
  烟.position.set(0.4, 3.2, -0.2);
  组.add(烟);
  组.userData.烟 = 烟;
  组.userData.货袋 = 货袋;
  return 组;
}

function 建运钞车() {
  const 组 = new THREE.Group();
  const 装甲 = 建材质(0x2f3a44, { metalness: 0.62, roughness: 0.35 });
  const 白漆 = 建材质(0xe8edf2, { metalness: 0.24, roughness: 0.5 });
  const 玻璃 = 建材质(0x121a24, { metalness: 0.72, roughness: 0.16 });
  const 橡胶 = 建材质(0x14161a, { metalness: 0.08, roughness: 0.9 });
  const 车厢 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.7, 3.2), 装甲);
  车厢.name = '运钞车厢';
  车厢.position.set(0, 1.72, -0.6);
  组.add(车厢);
  const 驾驶室 = new THREE.Mesh(new THREE.BoxGeometry(2.06, 1.24, 1.8), 装甲);
  驾驶室.name = '运钞驾驶室';
  驾驶室.position.set(0, 1.44, 1.8);
  组.add(驾驶室);
  const 前挡 = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.66, 0.1), 玻璃);
  前挡.name = '运钞前挡';
  前挡.position.set(0, 1.66, 2.62);
  前挡.rotation.x = -0.08;
  组.add(前挡);
  for (const 侧 of [-1, 1]) {
    const 条 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 3.1), 白漆);
    条.name = '运钞白条';
    条.position.set(侧 * 1.11, 1.5, -0.6);
    组.add(条);
  }
  const 后门 = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.4, 0.12), 建材质(0x59636d, { metalness: 0.6, roughness: 0.4 }));
  后门.name = '运钞后门';
  后门.position.set(0.86, 1.5, -2.3);
  后门.rotation.y = Math.PI * 0.42;
  组.add(后门);
  组.add(建车轮组(橡胶, 4.2, 2.3, 0.4));
  const 钱袋 = [];
  for (const [横, 纵] of [[1.6, 2.4], [1.9, 1.9], [-1.55, -2.1]]) {
    const 袋 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.34, 0.32), 建材质(0xd8c07a, { roughness: 0.8 }));
    袋.name = '钱袋';
    袋.position.set(横, 0.17, 纵);
    袋.rotation.y = 横 * 0.4;
    组.add(袋);
    钱袋.push(袋);
  }
  const 劫匪甲 = 建人物位(组, '劫匪甲', 'jason', [1.5, 0, 1.1], -Math.PI * 0.55);
  const 劫匪乙 = 建人物位(组, '劫匪乙', 'lucia', [1.15, 0, -1.7], -Math.PI * 0.35);
  组.userData.劫匪 = [劫匪甲, 劫匪乙];
  组.userData.钱袋 = 钱袋;
  return 组;
}

function 建故障车() {
  const 组 = new THREE.Group();
  const 漆 = 建材质(0xb9c3cc, { metalness: 0.4, roughness: 0.45 });
  const 玻璃 = 建材质(0x1b2733, { metalness: 0.7, roughness: 0.16 });
  const 橡胶 = 建材质(0x14161a, { metalness: 0.08, roughness: 0.9 });
  const 车身 = new THREE.Mesh(new THREE.BoxGeometry(1.96, 1.5, 3.6), 漆);
  车身.name = '故障车车身';
  车身.position.y = 1.24;
  组.add(车身);
  const 前挡 = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.62, 0.1), 玻璃);
  前挡.name = '故障车前挡';
  前挡.position.set(0, 1.66, 1.72);
  前挡.rotation.x = -0.12;
  组.add(前挡);
  const 引擎盖 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 1.0), 漆);
  引擎盖.name = '引擎盖';
  引擎盖.position.set(0, 1.42, 2.12);
  引擎盖.rotation.x = -0.9;
  组.add(引擎盖);
  组.add(建车轮组(橡胶, 3.1, 2.04, 0.36));
  const 左灯 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.08), 建发光材质(0xffc247));
  左灯.name = '双闪左';
  左灯.position.set(-0.68, 0.86, 1.82);
  组.add(左灯);
  const 右灯 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.08), 建发光材质(0xffc247));
  右灯.name = '双闪右';
  右灯.position.set(0.68, 0.86, 1.82);
  组.add(右灯);
  const 司机 = 建人物位(组, '故障车司机', 'lucia', [-1.7, 0, 1.4], Math.PI * 0.65);
  组.userData.左灯 = 左灯;
  组.userData.右灯 = 右灯;
  组.userData.司机 = 司机;
  return 组;
}

const 道具色表 = Object.freeze({
  吉他木: 0xb07a44,
  琴盒黑: 0x23262c,
  音箱灰: 0x35393f,
  金属亮: 0xb8bec6,
  布红: 0xa8333a,
  折叠桌绿: 0x3c6b4c,
  遮阳白: 0xe2dccd,
  表银: 0xc9ccd2,
  箱包棕: 0x5b4430,
  单据纸: 0xf2efe6,
  壮汉夹克: 0x2c2f36,
  告示纸: 0xf6f2e6,
  狗毛: 0x8a5f38,
  项圈金: 0xffd36b,
  栈桥木: 0x8c7350,
  缆绳: 0xb8a27a,
  游轮白: 0xe9eef2,
  游轮蓝: 0x1f3f66,
  水手蓝: 0x274a7a,
  锥橙: 0xe8621f,
  水马红: 0xc33a2b,
  挖掘黄: 0xe0a01c,
  围挡灰: 0x9aa0a6,
  警示红: 0xff3b30,
  消防红: 0xc62828,
  水带白: 0xdfe4e6,
  铁桶灰: 0x4a4f52,
  反光黄: 0xffe14d,
  引擎银: 0xa9b0b8,
  音响黑: 0x1d1f22,
  灯光紫: 0xb45cff,
  灯光青: 0x35d0e8,
  折叠椅蓝: 0x2f6fa8,
  沥青黑: 0x30333a,
  砖石: 0x9b9182,
  帐篷蓝: 0x2b5f8a
});

const 场景常量 = Object.freeze({
  道具发光强度: 1.6,
  人群晃动弧度: 0.06,
  演奏节拍每秒: 2.2,
  演奏轻晃弧度: 0.14,
  狗跑半径米: 2.4,
  狗跑角速度: 1.35,
  项圈闪光频率: 1.6,
  处置散场速度米每秒: 3.2,
  处置散场距离米: 16,
  锥桶收走速度个每秒: 1.6,
  烟散速度每秒: 0.42,
  警示闪灯频率: 9,
  低音脉动频率: 6.5,
  游轮起伏弧度: 0.015,
  挖掘臂摆弧度: 0.24,
  栈桥灯频率: 1.1,
  处置秒上限: 4
});

const 现场预算表 = Object.freeze({
  街头抢劫: Object.freeze({ 半径米: 12, 道具上限: 10, 角色上限: 4 }),
  街头斗殴: Object.freeze({ 半径米: 12, 道具上限: 10, 角色上限: 4 }),
  运钞车被劫: Object.freeze({ 半径米: 18, 道具上限: 24, 角色上限: 4 }),
  翻车事故: Object.freeze({ 半径米: 18, 道具上限: 22, 角色上限: 4 }),
  警车追逐: Object.freeze({ 半径米: 20, 道具上限: 26, 角色上限: 4 }),
  故障车求救: Object.freeze({ 半径米: 14, 道具上限: 18, 角色上限: 4 }),
  抛锚面包车: Object.freeze({ 半径米: 14, 道具上限: 18, 角色上限: 4 }),
  街头艺人: Object.freeze({ 半径米: 14, 道具上限: 34, 角色上限: 6 }),
  卖假货摊贩: Object.freeze({ 半径米: 13, 道具上限: 34, 角色上限: 5 }),
  追债: Object.freeze({ 半径米: 16, 道具上限: 44, 角色上限: 5 }),
  宠物走失: Object.freeze({ 半径米: 13, 道具上限: 28, 角色上限: 4 }),
  游轮靠岸: Object.freeze({ 半径米: 48, 道具上限: 64, 角色上限: 8 }),
  施工封路: Object.freeze({ 半径米: 24, 道具上限: 48, 角色上限: 4 }),
  消防演练: Object.freeze({ 半径米: 22, 道具上限: 50, 角色上限: 5 }),
  车友聚会: Object.freeze({ 半径米: 24, 道具上限: 64, 角色上限: 7 })
});

const 道具材质族表 = Object.freeze({
  金属: '金属',
  木材: '木材',
  塑料: '塑料',
  橡胶: '橡胶',
  车漆: '车漆',
  车玻璃: '车玻璃',
  混凝土: '混凝土'
});

const 道具材质缓存 = new Map();

function 取道具材质(色, 族 = '塑料', 发光 = false) {
  const 键 = `${色}:${族}:${发光 ? 1 : 0}`;
  const 现有 = 道具材质缓存.get(键);
  if (现有) return 现有;
  const 规格 = 材质族表[道具材质族表[族] ?? '塑料'];
  const 粗糙 = (规格.粗糙度[0] + 规格.粗糙度[1]) * 0.5;
  const 金属 = (规格.金属度[0] + 规格.金属度[1]) * 0.5;
  const 材质 = new THREE.MeshStandardMaterial({ color: 色, roughness: 粗糙, metalness: 金属 });
  if (发光) {
    材质.emissive.setHex(色);
    材质.emissiveIntensity = 场景常量.道具发光强度;
    材质.userData.发光 = true;
  }
  材质.userData.共享 = true;
  道具材质缓存.set(键, 材质);
  return 材质;
}

function 放件(父, 网格, 位置, 旋转) {
  网格.position.set(位置[0], 位置[1], 位置[2]);
  if (旋转) 网格.rotation.set(旋转[0], 旋转[1], 旋转[2]);
  父.add(网格);
  return 网格;
}

function 建盒(父, 名称, 尺寸, 材质, 位置, 旋转) {
  const 网格 = new THREE.Mesh(new THREE.BoxGeometry(尺寸[0], 尺寸[1], 尺寸[2]), 材质);
  网格.name = 名称;
  return 放件(父, 网格, 位置, 旋转);
}

function 建筒(父, 名称, 顶半径, 底半径, 高, 段数, 材质, 位置, 旋转) {
  const 网格 = new THREE.Mesh(new THREE.CylinderGeometry(顶半径, 底半径, 高, 段数), 材质);
  网格.name = 名称;
  return 放件(父, 网格, 位置, 旋转);
}

function 建立柱(父, 名称, 半径, 高, 材质, 位置) {
  return 建筒(父, 名称, 半径, 半径, 高, 10, 材质, 位置, null);
}

function 散场(人群, 进度) {
  const 距 = 进度 * 场景常量.处置散场速度米每秒;
  for (let i = 0; i < 人群.length; i += 1) {
    const 人 = 人群[i];
    if (!人.visible) continue;
    if (人.userData.散场起点 === undefined) 人.userData.散场起点 = 人.position.x;
    const 方向 = i % 2 === 0 ? 1 : -1;
    人.position.x = 人.userData.散场起点 + 方向 * 距;
    人.rotation.z = Math.sin(进度 * 4 + i) * 场景常量.人群晃动弧度;
    if (距 > 场景常量.处置散场距离米) 人.visible = false;
  }
}

function 收束现场(组, 类别, 交互点) {
  const 预算 = 现场预算表[类别] ?? { 半径米: 12, 道具上限: 96, 角色上限: 12 };
  let 道具数 = 0;
  let 角色数 = 0;
  组.traverse(对象 => {
    if (对象.isMesh) 道具数 += 1;
    if (对象.userData?.人物位) 角色数 += 1;
  });
  const 交互 = Array.isArray(交互点) ? 交互点 : [];
  组.userData.现场预算 = Object.freeze({
    类别,
    半径米: 预算.半径米,
    道具上限: 预算.道具上限,
    角色上限: 预算.角色上限,
    道具数,
    角色数,
    交互点数: 交互.length
  });
  组.userData.交互点 = 交互;
  组.userData.残留对象 = Array.isArray(组.userData.残留对象) ? 组.userData.残留对象 : [];
  return 组;
}

function 取现场残留(组) {
  let 数 = 0;
  for (const 项 of 组.userData?.残留对象 ?? []) if (项.parent && 项.visible) 数 += 1;
  return 数;
}

function 取现场交互点(组) {
  const 点们 = 组.userData?.交互点 ?? [];
  return 点们
    .filter(项 => 项 && typeof 项.键 === 'string' && Array.isArray(项.位置))
    .map(项 => ({ 文本: 取文本(项.键), 位置: 项.位置, 半径米: 项.半径米 ?? 1.6 }));
}

function 释放组(组) {
  组.traverse(对象 => {
    if (!对象.isMesh) return;
    对象.geometry?.dispose?.();
    const 材质们 = Array.isArray(对象.material) ? 对象.material : [对象.material];
    for (const 材质 of 材质们) {
      if (!材质 || 材质.userData?.共享) continue;
      材质.dispose?.();
    }
  });
  组.clear();
}

function 建街车(父, 前缀, 基色, 位置, 朝向, 引擎盖开) {
  const 组 = new THREE.Group();
  组.name = `${前缀}车体`;
  组.position.set(位置[0], 位置[1], 位置[2]);
  组.rotation.y = 朝向;
  父.add(组);
  const 漆 = 取道具材质(基色, '车漆');
  const 玻璃 = 取道具材质(0x18212b, '车玻璃');
  const 橡胶 = 取道具材质(0x14161a, '橡胶');
  建盒(组, `${前缀}车身`, [1.88, 0.62, 4.0], 漆, [0, 0.72, 0]);
  建盒(组, `${前缀}驾驶舱`, [1.66, 0.54, 1.9], 玻璃, [0, 1.26, -0.2]);
  建盒(组, `${前缀}车顶`, [1.7, 0.1, 1.95], 漆, [0, 1.54, -0.2]);
  建盒(组, `${前缀}引擎盖`, [1.78, 0.1, 1.05], 漆, [0, 引擎盖开 ? 1.16 : 0.99, 1.42], 引擎盖开 ? [-1.05, 0, 0] : null);
  建盒(组, `${前缀}前灯`, [0.32, 0.14, 0.07], 取道具材质(0xfff0c2, '塑料', true), [-0.6, 0.78, 2.01]);
  建盒(组, `${前缀}尾灯`, [0.28, 0.12, 0.06], 取道具材质(0xff4a4a, '塑料', true), [0.6, 0.8, -2.01]);
  组.add(建车轮组(橡胶, 3.5, 2.0, 0.35));
  return 组;
}

function 建街头艺人() {
  const 组 = new THREE.Group();
  const 木 = 取道具材质(道具色表.吉他木, '木材');
  const 黑 = 取道具材质(道具色表.琴盒黑, '塑料');
  const 金属 = 取道具材质(道具色表.金属亮, '金属');
  建盒(组, '演奏琴盒', [1.1, 0.14, 0.46], 黑, [0.6, 0.07, 1.15]);
  建盒(组, '琴盒衬布', [1.0, 0.04, 0.36], 取道具材质(道具色表.布红, '木材'), [0.6, 0.16, 1.15]);
  建盒(组, '吉他琴身', [0.42, 0.1, 0.5], 木, [-0.35, 0.6, 0.4], [-0.4, 0.3, 0.2]);
  建盒(组, '吉他琴颈', [0.08, 0.76, 0.06], 木, [0.12, 0.96, 0.28], [0.4, 0.2, 0.1]);
  const 音箱 = 建盒(组, '音箱箱体', [0.5, 0.62, 0.4], 取道具材质(道具色表.音箱灰, '塑料'), [-1.4, 0.31, 1.0]);
  建盒(组, '音箱格栅', [0.42, 0.42, 0.03], 黑, [-1.4, 0.36, 1.21]);
  建立柱(组, '麦克风杆', 0.03, 1.5, 金属, [-0.6, 0.75, 0.9]);
  建盒(组, '麦克风头', [0.1, 0.14, 0.1], 黑, [-0.6, 1.52, 0.9]);
  建立柱(组, '折叠凳', 0.24, 0.44, 取道具材质(道具色表.折叠椅蓝, '塑料'), [-0.05, 0.22, 0.15]);
  const 硬币 = [];
  for (const [横, 纵, 转] of [[0.1, 1.3, 0.3], [0.35, 1.45, 1.1], [0.55, 1.05, 2.2], [0.85, 1.4, 0.7], [0.95, 1.1, 1.7], [0.25, 1.02, 2.8], [0.7, 1.25, 0.2], [1.05, 1.35, 1.9]]) {
    const 币 = 建筒(组, '散落硬币', 0.045, 0.045, 0.012, 10, 金属, [横, 0.02, 纵], null);
    币.rotation.y = 转;
    硬币.push(币);
  }
  const 演奏者 = 建人物位(组, '街头演奏者', 'jason', [-0.35, 0, 0.15], Math.PI * 0.1);
  const 围观甲 = 建人物位(组, '围观者甲', 'lucia', [1.5, 0, 0.3], -Math.PI * 0.5);
  const 围观乙 = 建人物位(组, '围观者乙', 'jason', [1.1, 0, -0.7], -Math.PI * 0.35);
  const 围观丙 = 建人物位(组, '围观者丙', 'lucia', [1.9, 0, 1.2], -Math.PI * 0.6);
  const 人群 = [围观甲, 围观乙, 围观丙];
  组.userData.演奏者 = 演奏者;
  组.userData.人群 = 人群;
  组.userData.硬币 = 硬币;
  组.userData.音箱 = 音箱;
  组.userData.残留对象 = [...硬币, 音箱];
  组.userData.每帧 = 时间 => {
    const 拍 = Math.sin(时间 * 场景常量.演奏节拍每秒 * Math.PI * 2) * 场景常量.演奏轻晃弧度;
    演奏者.rotation.z = 拍;
    演奏者.rotation.y = Math.PI * 0.1 + 拍 * 0.5;
    for (let i = 0; i < 人群.length; i += 1) 人群[i].rotation.z = Math.sin(时间 * 1.3 + i) * 场景常量.人群晃动弧度;
  };
  组.userData.处置 = (方式, 步长) => {
    组.userData.处置进度 = (组.userData.处置进度 ?? 0) + 步长;
    if (方式 === '报警') {
      散场(人群, 组.userData.处置进度);
    } else if (组.userData.处置进度 > 0.6) {
      演奏者.rotation.x = -0.12;
      演奏者.rotation.z = 0;
    }
    if (组.userData.处置进度 > 1.2) {
      for (const 币 of 硬币) 币.visible = false;
      音箱.visible = false;
    }
  };
  return 收束现场(组, '街头艺人', [
    { 键: '随机事件.交互.投币', 位置: [0.6, 0.5, 1.15] },
    { 键: '随机事件.交互.点歌', 位置: [-0.35, 1.2, 0.4] },
    { 键: '随机事件.交互.鼓掌', 位置: [1.5, 1.1, 0.3] }
  ]);
}

function 建卖假货摊贩() {
  const 组 = new THREE.Group();
  const 桌 = 取道具材质(道具色表.折叠桌绿, '塑料');
  const 金属 = 取道具材质(道具色表.金属亮, '金属');
  const 布 = 取道具材质(道具色表.布红, '木材');
  const 遮阳 = 取道具材质(道具色表.遮阳白, '木材');
  建盒(组, '折叠桌面', [1.9, 0.08, 0.9], 桌, [0, 0.76, 0]);
  for (const 横 of [-0.8, 0.8]) {
    for (const 纵 of [-0.36, 0.36]) 建立柱(组, '折叠桌腿', 0.04, 0.74, 金属, [横, 0.37, 纵]);
  }
  建盒(组, '假表绒毯', [1.6, 0.03, 0.7], 布, [0, 0.82, 0]);
  const 假表 = [];
  for (const [横, 纵, 转] of [[-0.55, -0.18, 0.2], [-0.2, 0.12, 1.1], [0.15, -0.2, 0.6], [0.5, 0.1, 1.8], [-0.35, 0.2, 2.4], [0.65, -0.12, 0.9]]) {
    const 表 = 建筒(组, '假表', 0.045, 0.045, 0.02, 8, 取道具材质(道具色表.表银, '金属'), [横, 0.85, 纵], null);
    表.rotation.y = 转;
    假表.push(表);
  }
  建立柱(组, '挂架立杆', 0.035, 1.9, 金属, [-1.15, 0.95, -0.35]);
  建立柱(组, '挂架立杆', 0.035, 1.9, 金属, [-1.15, 0.95, 0.35]);
  建盒(组, '挂架横梁', [0.06, 0.06, 0.8], 金属, [-1.15, 1.86, 0]);
  for (const [纵, 高] of [[-0.24, 1.45], [0.05, 1.5], [0.26, 1.4]]) {
    建盒(组, '挂架箱包', [0.34, 0.36, 0.22], 取道具材质(道具色表.箱包棕, '木材'), [-1.15, 高, 纵]);
  }
  建立柱(组, '遮阳杆', 0.035, 2.1, 金属, [-0.95, 1.05, 0.5]);
  建立柱(组, '遮阳杆', 0.035, 2.1, 金属, [0.95, 1.05, 0.5]);
  建盒(组, '遮阳布', [2.3, 0.04, 1.5], 遮阳, [0, 2.08, 0.1], [0.18, 0, 0]);
  建盒(组, '零钱盒', [0.3, 0.12, 0.24], 金属, [0.72, 0.88, 0.22]);
  const 摊贩 = 建人物位(组, '摊贩', 'lucia', [0.05, 0, -0.85], 0);
  const 顾客 = 建人物位(组, '砍价顾客', 'jason', [0.35, 0, 1.1], Math.PI);
  const 路人 = 建人物位(组, '路过者', 'lucia', [1.95, 0, -0.2], -Math.PI * 0.55);
  组.userData.摊位 = [摊贩, 顾客, 路人];
  组.userData.遮阳布 = 组.getObjectByName('遮阳布');
  组.userData.残留对象 = [...假表];
  组.userData.每帧 = 时间 => {
    摊贩.rotation.y = Math.sin(时间 * 1.6) * 0.16;
    顾客.position.x = 0.35 + Math.sin(时间 * 2.4) * 0.05;
    顾客.rotation.z = Math.sin(时间 * 2.4) * 场景常量.人群晃动弧度;
   };
  组.userData.处置 = (方式, 步长) => {
    组.userData.处置进度 = (组.userData.处置进度 ?? 0) + 步长;
    if (方式 === '报警') 散场([摊贩, 顾客], 组.userData.处置进度);
    if (组.userData.处置进度 > 1) {
      for (const 表 of 假表) 表.visible = false;
      组.userData.遮阳布.rotation.x = 0;
      组.userData.遮阳布.position.y = 1.0;
    }
  };
  return 收束现场(组, '卖假货摊贩', [
    { 键: '随机事件.交互.问价', 位置: [0.35, 1.1, 1.0] },
    { 键: '随机事件.交互.挑货', 位置: [0, 0.95, 0.1] },
    { 键: '随机事件.交互.收摊', 位置: [-1.15, 1.5, 0] }
  ]);
}

function 建追债() {
  const 组 = new THREE.Group();
  const 混凝土 = 取道具材质(0x8d8579, '混凝土');
  建盒(组, '欠债人门框', [2.4, 2.6, 0.22], 混凝土, [-0.4, 1.3, -2.6]);
  建盒(组, '欠债人门板', [1.0, 2.2, 0.08], 取道具材质(道具色表.折叠桌绿, '木材'), [-0.4, 1.1, -2.46]);
  const 车 = 建街车(组, '追债', 0x53575c, [2.6, 0, 1.1], Math.PI * 0.5, false);
  建盒(组, '窗台花盆', [0.5, 0.4, 0.4], 取道具材质(道具色表.砖石, '混凝土'), [-1.9, 1.1, -2.45]);
  const 单据 = [];
  for (const [横, 纵, 转] of [[0.15, -0.4, 0.3], [0.65, -0.2, 1.4], [1.05, 0.3, 2.1], [0.35, 0.6, 0.8], [1.35, -0.5, 1.9], [-0.2, 0.85, 2.6], [0.85, 0.9, 0.1], [1.6, 0.2, 1.2], [0.5, 1.25, 2.9], [1.1, 1.15, 0.5]]) {
    const 纸 = 建盒(组, '散落单据', [0.3, 0.01, 0.22], 取道具材质(道具色表.单据纸, '塑料'), [横, 0.02, 纵]);
    纸.rotation.y = 转;
    单据.push(纸);
  }
  const 壮汉甲 = 建人物位(组, '追债壮汉甲', 'jason', [0.2, 0, -1.7], 0);
  const 壮汉乙 = 建人物位(组, '追债壮汉乙', 'lucia', [0.9, 0, -1.6], -0.2);
  const 欠债人 = 建人物位(组, '欠债人', 'jason', [3.2, 0, -0.4], Math.PI * 0.7);
  const 推搡 = [壮汉甲, 壮汉乙];
  组.userData.追债人 = [...推搡, 欠债人];
  组.userData.单据 = 单据;
  组.userData.残留对象 = 单据;
  组.userData.每帧 = 时间 => {
    const 推 = Math.sin(时间 * 3.4);
    壮汉甲.position.z = -1.7 + 推 * 0.12;
    壮汉甲.rotation.x = 推 * 0.07;
    壮汉乙.position.z = -1.6 - 推 * 0.1;
    欠债人.position.x = 3.2 + Math.sin(时间 * 1.1) * 0.05;
    欠债人.rotation.z = Math.sin(时间 * 1.7) * 场景常量.人群晃动弧度;
  };
  组.userData.处置 = (方式, 步长) => {
    组.userData.处置进度 = (组.userData.处置进度 ?? 0) + 步长;
    if (方式 === '报警') 散场(推搡, 组.userData.处置进度);
    if (组.userData.处置进度 > 0.8) for (const 纸 of 单据) 纸.visible = false;
    if (组.userData.处置进度 > 1.4) {
      欠债人.position.x = 2.1;
      欠债人.rotation.x = 1.25;
    }
  };
  void 车;
  return 收束现场(组, '追债', [
    { 键: '随机事件.交互.劝阻', 位置: [0.9, 1.2, -1.5] },
    { 键: '随机事件.交互.递单据', 位置: [0.6, 0.4, 0.2] },
    { 键: '随机事件.交互.问欠款', 位置: [3.0, 1.1, -0.4] }
  ]);
}

function 建宠物走失() {
  const 组 = new THREE.Group();
  const 金属 = 取道具材质(道具色表.金属亮, '金属');
  建立柱(组, '告示立杆', 0.04, 1.9, 金属, [0, 0.95, -1.2]);
  建盒(组, '寻狗告示牌', [0.7, 0.5, 0.03], 取道具材质(道具色表.告示纸, '塑料'), [0, 1.45, -1.18]);
  建盒(组, '告示照片', [0.3, 0.26, 0.01], 取道具材质(道具色表.狗毛, '塑料'), [0, 1.5, -1.16]);
  建筒(组, '水碗', 0.18, 0.14, 0.1, 12, 金属, [1.2, 0.05, 0.6], null);
  建筒(组, '牵引绳盘', 0.22, 0.22, 0.05, 12, 取道具材质(道具色表.布红, '木材'), [0.9, 0.03, -0.5], null);
  建盒(组, '长椅座板', [1.6, 0.08, 0.44], 取道具材质(道具色表.栈桥木, '木材'), [-2.2, 0.46, 0.8]);
  for (const 横 of [-0.6, 0.6]) 建盒(组, '长椅腿', [0.08, 0.44, 0.4], 金属, [-2.2 + 横, 0.22, 0.8]);
  const 狗 = new THREE.Group();
  狗.name = '走失狗';
  建盒(狗, '狗身', [0.3, 0.32, 0.66], 取道具材质(道具色表.狗毛, '木材'), [0, 0.42, 0]);
  建盒(狗, '狗头', [0.26, 0.26, 0.28], 取道具材质(道具色表.狗毛, '木材'), [0, 0.58, 0.42]);
  建盒(狗, '狗耳', [0.1, 0.14, 0.06], 取道具材质(道具色表.狗毛, '木材'), [-0.1, 0.72, 0.38]);
  建盒(狗, '狗耳', [0.1, 0.14, 0.06], 取道具材质(道具色表.狗毛, '木材'), [0.1, 0.72, 0.38]);
  建盒(狗, '狗尾', [0.06, 0.2, 0.06], 取道具材质(道具色表.狗毛, '木材'), [0, 0.52, -0.4], [0.7, 0, 0]);
  for (const 横 of [-0.1, 0.1]) for (const 纵 of [-0.22, 0.22]) 建盒(狗, '狗腿', [0.07, 0.3, 0.07], 取道具材质(道具色表.狗毛, '木材'), [横, 0.15, 纵]);
  const 项圈 = 建筒(狗, '反光项圈', 0.14, 0.14, 0.06, 12, 取道具材质(道具色表.项圈金, '金属', true), [0, 0.55, 0.3], [Math.PI * 0.5, 0, 0]);
  狗.position.set(1.1, 0, 0.9);
  组.add(狗);
  const 主人 = 建人物位(组, '宠物主人', 'lucia', [-0.1, 0, -0.4], 0.2);
  const 路人 = 建人物位(组, '帮找路人', 'jason', [-1.6, 0, 1.4], Math.PI * 0.5);
  组.userData.狗 = 狗;
  组.userData.项圈 = 项圈;
  组.userData.主人 = 主人;
  组.userData.每帧 = 时间 => {
    const 角 = 时间 * 场景常量.狗跑角速度;
    狗.position.x = 1.1 + Math.cos(角) * 场景常量.狗跑半径米;
    狗.position.z = 0.9 + Math.sin(角) * 场景常量.狗跑半径米;
    狗.rotation.y = -角 + Math.PI * 0.5;
    项圈.material.emissiveIntensity = 场景常量.道具发光强度 * (0.5 + Math.abs(Math.sin(时间 * 场景常量.项圈闪光频率)) * 0.5);
    主人.rotation.z = Math.sin(时间 * 1.9) * 场景常量.人群晃动弧度;
    主人.rotation.y = 0.2 + Math.sin(时间 * 1.6) * 0.18;
  };
  组.userData.处置 = (方式, 步长) => {
    组.userData.处置进度 = (组.userData.处置进度 ?? 0) + 步长;
    const 进度 = 组.userData.处置进度;
    if (方式 === '报警') {
      散场([主人, 路人], 进度);
      return;
    }
    const 收拢 = Math.min(1, 进度 / 1.6);
    狗.position.x = 1.1 + Math.cos(0) * 场景常量.狗跑半径米 * (1 - 收拢) + 0.35 * 收拢;
    狗.position.z = 0.9 + 0.3 * 收拢;
    if (收拢 >= 1) {
      狗.rotation.y = Math.PI;
      主人.rotation.x = 0.12;
    }
  };
  return 收束现场(组, '宠物走失', [
    { 键: '随机事件.交互.安抚主人', 位置: [-0.1, 1.3, -0.2] },
    { 键: '随机事件.交互.招呼狗', 位置: [1.4, 0.7, 0.9] },
    { 键: '随机事件.交互.看告示', 位置: [0, 1.4, -1.15] }
  ]);
}

function 建游轮靠岸() {
  const 组 = new THREE.Group();
  const 木 = 取道具材质(道具色表.栈桥木, '木材');
  const 金属 = 取道具材质(道具色表.金属亮, '金属');
  for (let i = 0; i < 8; i += 1) 建盒(组, '栈桥木板', [4.4, 0.12, 1.6], 木, [0, 0.06, -1 + i * 1.45]);
  for (const 纵 of [-1.4, 4.6]) {
    建立柱(组, '系缆桩', 0.16, 0.7, 金属, [-2.3, 0.35, 纵]);
    建立柱(组, '系缆桩', 0.16, 0.7, 金属, [2.3, 0.35, 纵]);
  }
  建筒(组, '缆绳卷', 0.32, 0.32, 0.1, 12, 取道具材质(道具色表.缆绳, '木材'), [-2.05, 0.14, 3.4], null);
  const 游轮 = new THREE.Group();
  游轮.name = '游轮船体';
  建盒(游轮, '游轮船身', [8.5, 2.2, 13], 取道具材质(道具色表.游轮白, '车漆'), [0, 1.1, 0]);
  建盒(游轮, '游轮吃水线', [8.6, 0.5, 13.1], 取道具材质(道具色表.游轮蓝, '车漆'), [0, 0.5, 0]);
  建盒(游轮, '游轮上层', [7.2, 1.5, 9], 取道具材质(道具色表.游轮白, '车漆'), [0, 2.95, -0.4]);
  建盒(游轮, '游轮舷窗带', [7.3, 0.5, 9.1], 取道具材质(0x18212b, '车玻璃'), [0, 2.95, -0.4]);
  建立柱(游轮, '游轮烟囱', 0.55, 2.0, 取道具材质(道具色表.游轮蓝, '车漆'), [0, 4.7, -3]);
  建盒(游轮, '游轮舰桥', [2.4, 0.9, 2], 取道具材质(道具色表.游轮白, '车漆'), [0, 4.1, -5]);
  游轮.position.set(0, 0.3, -12.5);
  组.add(游轮);
  const 栈桥灯 = [];
  for (const 纵 of [-1.0, 2.0, 5.0]) {
    for (const 横 of [-2.1, 2.1]) {
      建立柱(组, '栈桥灯杆', 0.05, 2.4, 金属, [横, 1.2, 纵]);
      栈桥灯.push(建盒(组, '栈桥灯罩', [0.24, 0.26, 0.24], 取道具材质(0xffdca8, '塑料', true), [横, 2.5, 纵]));
    }
  }
  建盒(组, '行李车底板', [0.9, 0.1, 1.4], 金属, [1.4, 0.45, 2.0]);
  for (const 横 of [-0.35, 0.35]) 建盒(组, '行李车侧杆', [0.06, 0.9, 0.06], 金属, [1.4 + 横, 0.9, 1.4]);
  for (const [纵, 高] of [[2.2, 0.85], [1.9, 1.15]]) 建盒(组, '行李箱', [0.7, 0.42, 0.5], 取道具材质(道具色表.箱包棕, '木材'), [1.4, 高, 纵]);
  建盒(组, '行李车车轮', [0.1, 0.24, 0.24], 取道具材质(0x14161a, '橡胶'), [0.95, 0.12, 2.3]);
  建盒(组, '行李车车轮', [0.1, 0.24, 0.24], 取道具材质(0x14161a, '橡胶'), [1.85, 0.12, 2.3]);
  建盒(组, '码头指示牌', [1.2, 0.6, 0.06], 取道具材质(道具色表.帐篷蓝, '塑料'), [-1.6, 1.9, -0.6], [0, 0.5, 0]);
  建立柱(组, '指示牌立杆', 0.04, 1.7, 金属, [-1.6, 0.85, -0.6]);
  const 水手甲 = 建人物位(组, '水手甲', 'jason', [-1.0, 0, 2.6], Math.PI * 0.3);
  const 水手乙 = 建人物位(组, '水手乙', 'lucia', [0.6, 0, 4.4], Math.PI * 0.1);
  const 游客甲 = 建人物位(组, '游客甲', 'lucia', [2.9, 0, 0.4], -Math.PI * 0.5);
  const 游客乙 = 建人物位(组, '游客乙', 'jason', [3.0, 0, 1.4], -Math.PI * 0.5);
  const 游客丙 = 建人物位(组, '游客丙', 'lucia', [3.1, 0, 2.4], -Math.PI * 0.5);
  const 队列 = [游客甲, 游客乙, 游客丙];
  组.userData.游轮 = 游轮;
  组.userData.栈桥灯 = 栈桥灯;
  组.userData.队列 = 队列;
  组.userData.水手 = [水手甲, 水手乙];
  组.userData.每帧 = 时间 => {
    游轮.rotation.z = Math.sin(时间 * 0.5) * 场景常量.游轮起伏弧度;
    游轮.position.y = 0.3 + Math.sin(时间 * 0.62) * 0.08;
    for (let i = 0; i < 栈桥灯.length; i += 1) {
      栈桥灯[i].material.emissiveIntensity = 场景常量.道具发光强度 * (0.6 + Math.abs(Math.sin(时间 * 场景常量.栈桥灯频率 + i * 0.7)) * 0.4);
    }
    for (let i = 0; i < 队列.length; i += 1) 队列[i].position.z = 0.4 + i * 1.0 + Math.sin(时间 * 0.8 + i) * 0.06;
  };
  组.userData.处置 = (方式, 步长) => {
    组.userData.处置进度 = (组.userData.处置进度 ?? 0) + 步长;
    if (方式 === '报警') {
      散场(队列, 组.userData.处置进度);
      return;
    }
    if (组.userData.处置进度 > 1) {
      for (let i = 0; i < 栈桥灯.length; i += 1) 栈桥灯[i].material.emissiveIntensity = 场景常量.道具发光强度;
    }
  };
  return 收束现场(组, '游轮靠岸', [
    { 键: '随机事件.交互.递行李', 位置: [1.4, 1.1, 2.0] },
    { 键: '随机事件.交互.问路', 位置: [-2.3, 0.6, -1.4] },
    { 键: '随机事件.交互.看航牌', 位置: [0.6, 1.4, 4.4] }
  ]);
}

function 建施工封路() {
  const 组 = new THREE.Group();
  const 锥 = 取道具材质(道具色表.锥橙, '塑料');
  const 反光 = 取道具材质(道具色表.遮阳白, '塑料');
  const 水马 = 取道具材质(道具色表.水马红, '塑料');
  const 黄 = 取道具材质(道具色表.挖掘黄, '车漆');
  const 锥桶们 = [];
  const 锥位 = [[-3.2, 0.4], [-2.4, 1.6], [-1.6, 2.8], [-0.8, 4.0], [0.0, 5.2], [3.2, 0.4], [2.4, 1.6], [1.6, 2.8]];
  for (const [横, 纵] of 锥位) {
    const 桶 = 建筒(组, '交通锥', 0.05, 0.2, 0.62, 10, 锥, [横, 0.31, 纵], null);
    建筒(组, '交通锥反光圈', 0.11, 0.13, 0.1, 10, 反光, [横, 0.4, 纵], null);
    锥桶们.push(桶);
  }
  const 水马们 = [];
  for (const [横, 纵] of [[-3.9, 1.0], [-3.9, 3.0], [3.9, 1.0], [3.9, 3.0]]) {
    水马们.push(建盒(组, '水马', [0.5, 0.9, 1.7], 水马, [横, 0.45, 纵]));
  }
  const 挖掘机 = new THREE.Group();
  挖掘机.name = '挖掘机';
  建盒(挖掘机, '挖掘机车身', [2.0, 1.2, 2.6], 黄, [0, 1.0, 0]);
  建盒(挖掘机, '挖掘机驾驶室', [1.2, 1.1, 1.2], 取道具材质(0x18212b, '车玻璃'), [0, 1.9, 0.5]);
  建盒(挖掘机, '挖掘机履带', [0.5, 0.6, 2.9], 取道具材质(0x1b1d20, '橡胶'), [-1.1, 0.38, 0]);
  建盒(挖掘机, '挖掘机履带', [0.5, 0.6, 2.9], 取道具材质(0x1b1d20, '橡胶'), [1.1, 0.38, 0]);
  const 挖臂 = new THREE.Group();
  挖臂.name = '挖掘机臂';
  挖臂.position.set(0, 1.5, 1.2);
  建盒(挖臂, '挖掘机大臂', [0.3, 0.3, 2.6], 黄, [0, 0.4, 1.0], [0.55, 0, 0]);
  建盒(挖臂, '挖掘机铲斗', [0.7, 0.7, 0.6], 取道具材质(道具色表.引擎银, '金属'), [0, -0.2, 2.4]);
  挖掘机.add(挖臂);
  挖掘机.position.set(-5.2, 0, 0.6);
  挖掘机.rotation.y = -0.5;
  组.add(挖掘机);
  const 围挡们 = [];
  for (let i = 0; i < 3; i += 1) 围挡们.push(建盒(组, '施工围挡', [2.2, 1.4, 0.08], 取道具材质(道具色表.围挡灰, '金属'), [-3.0 + i * 2.2, 0.7, -1.6]));
  const 闪灯们 = [];
  for (const [横, 纵] of [[-3.9, 2.0], [3.9, 2.0]]) {
    建立柱(组, '闪灯立杆', 0.04, 1.5, 取道具材质(道具色表.金属亮, '金属'), [横, 0.75, 纵]);
    闪灯们.push(建筒(组, '警示闪灯', 0.13, 0.13, 0.24, 10, 取道具材质(道具色表.警示红, '塑料', true), [横, 1.55, 纵], null));
  }
  const 铺路板 = 建盒(组, '铺路钢板', [3.6, 0.06, 4.0], 取道具材质(道具色表.沥青黑, '金属'), [0, 0.03, 2.4]);
  const 施工员甲 = 建人物位(组, '施工员甲', 'jason', [-1.2, 0, 3.2], Math.PI * 0.8);
  const 施工员乙 = 建人物位(组, '施工员乙', 'lucia', [1.6, 0, 2.0], -Math.PI * 0.4);
  for (const 人 of [施工员甲, 施工员乙]) 建盒(人, '反光背心', [0.42, 0.5, 0.26], 取道具材质(道具色表.反光黄, '塑料', true), [0, 1.0, 0]);
  组.userData.施工员 = [施工员甲, 施工员乙];
  组.userData.锥桶 = 锥桶们;
  组.userData.闪灯 = 闪灯们;
  组.userData.挖掘机臂 = 挖臂;
  组.userData.残留对象 = [...锥桶们, ...闪灯们];
  组.userData.每帧 = 时间 => {
    挖臂.rotation.x = Math.sin(时间 * 1.1) * 场景常量.挖掘臂摆弧度;
    灯闪烁(闪灯们, 时间);
    for (let i = 0; i < 组.userData.施工员.length; i += 1) 组.userData.施工员[i].rotation.z = Math.sin(时间 * 1.6 + i) * 场景常量.人群晃动弧度;
  };
  组.userData.处置 = (方式, 步长) => {
    组.userData.处置进度 = (组.userData.处置进度 ?? 0) + 步长;
    const 收走 = Math.min(锥桶们.length, Math.floor(组.userData.处置进度 * 场景常量.锥桶收走速度个每秒));
    for (let i = 0; i < 收走; i += 1) if (锥桶们[i].parent) 组.remove(锥桶们[i]);
    if (组.userData.处置进度 > 1.6) {
      for (const 灯 of 闪灯们) 灯.parent?.remove(灯);
    }
  };
  void 铺路板;
  return 收束现场(组, '施工封路', [
    { 键: '随机事件.交互.搬锥桶', 位置: [-0.8, 0.6, 4.0] },
    { 键: '随机事件.交互.看告示牌', 位置: [0, 1.2, -1.55] },
    { 键: '随机事件.交互.与工头交谈', 位置: [-4.6, 1.2, 0.6] }
  ]);
}

function 灯闪烁(灯们, 时间) {
  const 亮 = Math.sin(时间 * 场景常量.警示闪灯频率) > 0;
  for (let i = 0; i < 灯们.length; i += 1) 灯们[i].visible = i % 2 === 0 ? 亮 : !亮;
}

function 建消防演练() {
  const 组 = new THREE.Group();
  const 红 = 取道具材质(道具色表.消防红, '车漆');
  const 玻璃 = 取道具材质(0x18212b, '车玻璃');
  const 橡胶 = 取道具材质(0x14161a, '橡胶');
  const 金属 = 取道具材质(道具色表.金属亮, '金属');
  建盒(组, '消防车车身', [2.3, 1.7, 5.4], 红, [0, 1.25, -0.4]);
  建盒(组, '消防车驾驶室', [2.2, 1.2, 1.8], 红, [0, 1.7, 2.9]);
  建盒(组, '消防车前挡', [2.0, 0.7, 0.08], 玻璃, [0, 1.95, 3.82]);
  建盒(组, '消防车设备箱', [2.36, 0.5, 3.0], 取道具材质(道具色表.引擎银, '金属'), [0, 1.1, -0.6]);
  建盒(组, '消防车爬梯', [0.16, 0.1, 3.6], 金属, [0, 2.2, -0.8], [0, 0, 0.12]);
  for (const 横 of [-0.75, 0.75]) 建盒(组, '消防车侧灯', [0.3, 0.14, 0.08], 取道具材质(0xfff0c2, '塑料', true), [横, 1.5, 3.0]);
  组.add(建车轮组(橡胶, 4.6, 2.45, 0.44));
  const 警示灯们 = [];
  for (const 横 of [-0.45, 0.45]) 警示灯们.push(建盒(组, '消防警示灯', [0.4, 0.16, 0.28], 取道具材质(0x2e8bff, '塑料', true), [横, 2.5, 1.2]));
  建立柱(组, '消防栓', 0.12, 0.6, 取道具材质(道具色表.消防红, '金属'), [-3.2, 0.3, 1.0]);
  const 水带们 = [];
  for (let i = 0; i < 6; i += 1) 水带们.push(建盒(组, '消防水带', [1.0, 0.12, 0.12], 取道具材质(道具色表.水带白, '橡胶'), [-1.4 + i * 0.95, 0.06, 1.8 + (i % 2) * 0.18]));
  建立柱(组, '铁皮桶', 0.32, 0.9, 取道具材质(道具色表.铁桶灰, '金属'), [3.4, 0.45, 1.2]);
  const 烟 = new THREE.Mesh(
    new THREE.ConeGeometry(0.6, 3.4, 10, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x3a3d42, transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide })
  );
  烟.name = '演练烟柱';
  烟.position.set(3.4, 2.6, 1.2);
  组.add(烟);
  const 消防员甲 = 建人物位(组, '消防员甲', 'jason', [-2.2, 0, 3.0], -0.6);
  const 消防员乙 = 建人物位(组, '消防员乙', 'lucia', [2.6, 0, 3.0], Math.PI * 0.75);
  const 教官 = 建人物位(组, '演练教官', 'jason', [-3.4, 0, 0.2], 0.9);
  for (const [人, 高] of [[消防员甲, 1.0], [消防员乙, 1.0]]) {
    建盒(人, '反光背心', [0.42, 0.5, 0.26], 取道具材质(道具色表.反光黄, '塑料', true), [0, 高, 0]);
  }
  组.userData.警示灯 = 警示灯们;
  组.userData.烟 = 烟;
  组.userData.水带 = 水带们;
  组.userData.消防员 = [消防员甲, 消防员乙];
  组.userData.残留对象 = [烟];
  组.userData.每帧 = 时间 => {
    const 闪 = Math.sin(时间 * 场景常量.警示闪灯频率) > 0;
    警示灯们[0].visible = 闪;
    警示灯们[1].visible = !闪;
    if (!组.userData.已处置) 烟.material.opacity = 0.22 + Math.abs(Math.sin(时间 * 1.5)) * 0.14;
    烟.rotation.y += 0.004;
    for (let i = 0; i < 水带们.length; i += 1) 水带们[i].position.y = 0.06 + Math.sin(时间 * 3 + i) * 0.01;
  };
  组.userData.处置 = (方式, 步长) => {
    组.userData.处置进度 = (组.userData.处置进度 ?? 0) + 步长;
    组.userData.已处置 = true;
    const 进度 = 组.userData.处置进度;
    if (方式 === '报警') {
      散场([消防员甲, 消防员乙, 教官], 进度);
    }
    烟.material.opacity = Math.max(0, 0.34 - 进度 * 场景常量.烟散速度每秒);
    if (烟.material.opacity <= 0.001) 烟.visible = false;
    if (进度 > 1.4) for (const 带 of 水带们) 带.visible = false;
  };
  return 收束现场(组, '消防演练', [
    { 键: '随机事件.交互.递水', 位置: [-2.2, 1.2, 2.6] },
    { 键: '随机事件.交互.看演练', 位置: [3.4, 1.0, 2.0] },
    { 键: '随机事件.交互.问教官', 位置: [-3.4, 1.2, 0.6] }
  ]);
}

function 建车友聚会() {
  const 组 = new THREE.Group();
  建街车(组, '改装甲', 0xd2561e, [-3.4, 0, 0.6], 0.28, true);
  建街车(组, '改装乙', 0x2b4c7e, [-3.6, 0, 4.4], 0.12, true);
  建街车(组, '改装丙', 0x2f2f33, [-3.2, 0, 8.2], 0.34, true);
  const 音响 = 建盒(组, '聚会音响', [0.9, 1.2, 0.7], 取道具材质(道具色表.音响黑, '塑料'), [2.0, 0.6, 1.2]);
  建筒(组, '音响喇叭', 0.3, 0.3, 0.06, 14, 取道具材质(道具色表.金属亮, '金属'), [2.0, 0.45, 1.58], [Math.PI * 0.5, 0, 0]);
  建筒(组, '音响喇叭', 0.22, 0.22, 0.06, 14, 取道具材质(道具色表.金属亮, '金属'), [2.0, 0.9, 1.58], [Math.PI * 0.5, 0, 0]);
  const 灯柱们 = [];
  for (const [横, 纵, 色] of [[2.6, -1.2, 道具色表.灯光紫], [2.8, 4.6, 道具色表.灯光青]]) {
    建立柱(组, '聚会灯杆', 0.05, 2.6, 取道具材质(道具色表.金属亮, '金属'), [横, 1.3, 纵]);
    灯柱们.push(建盒(组, '聚会射灯', [0.3, 0.3, 0.3], 取道具材质(色, '塑料', true), [横, 2.7, 纵]));
  }
  for (const [横, 纵, 转] of [[1.0, 3.0, 1.2], [0.6, 5.2, 2.4], [0.2, 7.0, 0.7]]) {
    const 椅 = new THREE.Group();
    建盒(椅, '折叠椅面', [0.48, 0.06, 0.46], 取道具材质(道具色表.折叠椅蓝, '塑料'), [0, 0.42, 0]);
    建盒(椅, '折叠椅背', [0.48, 0.5, 0.06], 取道具材质(道具色表.折叠椅蓝, '塑料'), [0, 0.66, -0.22]);
    椅.position.set(横, 0, 纵);
    椅.rotation.y = 转;
    组.add(椅);
  }
  const 车友甲 = 建人物位(组, '车友甲', 'jason', [-1.6, 0, 1.4], Math.PI * 0.6);
  const 车友乙 = 建人物位(组, '车友乙', 'lucia', [-1.8, 0, 6.2], Math.PI * 0.55);
  const 围观者甲 = 建人物位(组, '围观者甲', 'lucia', [0.4, 0, 2.8], -Math.PI * 0.5);
  const 围观者乙 = 建人物位(组, '围观者乙', 'jason', [0.6, 0, 5.0], -Math.PI * 0.45);
  const 人群 = [车友甲, 车友乙, 围观者甲, 围观者乙];
  组.userData.音响 = 音响;
  组.userData.射灯 = 灯柱们;
  组.userData.人群 = 人群;
  组.userData.引擎盖们 = [组.getObjectByName('改装甲引擎盖'), 组.getObjectByName('改装乙引擎盖'), 组.getObjectByName('改装丙引擎盖')];
  组.userData.每帧 = 时间 => {
    const 脉 = Math.sin(时间 * 场景常量.低音脉动频率) * 0.5 + 0.5;
    音响.scale.set(1 + 脉 * 0.03, 1 + 脉 * 0.03, 1 + 脉 * 0.03);
    灯闪烁(灯柱们, 时间 * 0.7);
    for (let i = 0; i < 人群.length; i += 1) 人群[i].rotation.z = Math.sin(时间 * 2.2 + i) * 场景常量.人群晃动弧度;
  };
  组.userData.处置 = (方式, 步长) => {
    组.userData.处置进度 = (组.userData.处置进度 ?? 0) + 步长;
    const 进度 = 组.userData.处置进度;
    if (方式 === '报警') {
      散场(人群, 进度);
      return;
    }
    if (进度 > 0.8) {
      for (const 盖 of 组.userData.引擎盖们) if (盖) { 盖.rotation.x = 0; 盖.position.y = 0.99; }
      音响.scale.setScalar(1);
    }
  };
  return 收束现场(组, '车友聚会', [
    { 键: '随机事件.交互.轰油门', 位置: [-2.2, 1.0, 1.4] },
    { 键: '随机事件.交互.合影', 位置: [0.4, 1.2, 2.8] },
    { 键: '随机事件.交互.调音响', 位置: [2.0, 1.0, 1.6] }
  ]);
}

const 事件建造表 = Object.freeze({
  街头抢劫: Object.freeze({ 名称: '建斗殴', 建造: 建斗殴 }),
  街头斗殴: Object.freeze({ 名称: '建斗殴', 建造: 建斗殴 }),
  运钞车被劫: Object.freeze({ 名称: '建运钞车', 建造: 建运钞车 }),
  翻车事故: Object.freeze({ 名称: '建翻车', 建造: 建翻车 }),
  警车追逐: Object.freeze({ 名称: '建警车', 建造: 建警车 }),
  故障车求救: Object.freeze({ 名称: '建故障车', 建造: 建故障车 }),
  抛锚面包车: Object.freeze({ 名称: '建故障车', 建造: 建故障车 }),
  街头艺人: Object.freeze({ 名称: '建街头艺人', 建造: 建街头艺人 }),
  卖假货摊贩: Object.freeze({ 名称: '建卖假货摊贩', 建造: 建卖假货摊贩 }),
  追债: Object.freeze({ 名称: '建追债', 建造: 建追债 }),
  宠物走失: Object.freeze({ 名称: '建宠物走失', 建造: 建宠物走失 }),
  游轮靠岸: Object.freeze({ 名称: '建游轮靠岸', 建造: 建游轮靠岸 }),
  施工封路: Object.freeze({ 名称: '建施工封路', 建造: 建施工封路 }),
  消防演练: Object.freeze({ 名称: '建消防演练', 建造: 建消防演练 }),
  车友聚会: Object.freeze({ 名称: '建车友聚会', 建造: 建车友聚会 })
});

function 取场景建造器(类别) {
  if (typeof 类别 !== 'string') return null;
  return Object.hasOwn(事件建造表, 类别) ? 事件建造表[类别] : null;
}

const 建造表 = {
  警车: 建警车,
  斗殴: 建斗殴,
  翻车: 建翻车,
  运钞车: 建运钞车,
  故障车: 建故障车
};

export class 随机事件呈现 {
  /**
   * @param {{
   *   场景: { add: (项: any) => unknown, remove: (项: any) => unknown },
   *   取地面高度?: (x: number, z: number) => number,
   *   观察回调?: (事件: any) => void,
   *   结束回调?: (事件: any) => void,
   *   发送?: (动作: string, 载荷: Record<string, unknown>) => void
   * }} 配置
   */
  constructor({ 场景, 取地面高度, 观察回调, 结束回调, 发送 }) {
    this.场景 = 场景;
    this.取地面高度 = 取地面高度;
    this.观察回调 = 观察回调;
    this.结束回调 = 结束回调;
    this.发送 = 发送;
    this.组 = null;
    this.当前 = null;
    this.场景表 = new Map();
    this.提示场景 = null;
    this.提示签名 = '';
    this.玩家位置 = null;
    this.人物批 = null;
    this.时间 = 0;
    this.场景帧 = 0;
    this.世界快照处理 = event => this.同步场景(event?.detail?.room?.随机事件);
    this.世界事件处理 = event => this.处理世界事件(event);
    this.场景按键处理 = event => this.处理场景按键(event);
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('leonida:world-snapshot', this.世界快照处理);
      window.addEventListener('leonida:world-event', this.世界事件处理);
      window.addEventListener('keydown', this.场景按键处理, true);
    }
  }

  每帧(dt, 位置) {
    const 步长 = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 0.2) : 0;
    this.场景帧 += 步长;
    if (位置 && Number.isFinite(位置.x) && Number.isFinite(位置.z)) this.玩家位置 = { x: Number(位置.x), z: Number(位置.z) };
    if (!this.场景表.size) return false;
    this.推进场景(步长, 位置);
    return this.场景表.size > 0;
  }

  同步场景(列表) {
    const 项们 = Array.isArray(列表) ? 列表.filter(项 => 项 && typeof 项.id === 'string') : [];
    const 存在 = new Set(项们.map(项 => 项.id));
    for (const 项 of 项们) {
      const 已有 = this.场景表.get(项.id);
      if (已有) { 已有.快照 = 项; continue; }
      if (this.玩家位置 && Math.hypot(Number(项.x) - this.玩家位置.x, Number(项.z) - this.玩家位置.z) > 场景可见半径米) continue;
      this.创建场景(项);
    }
    for (const id of [...this.场景表.keys()]) if (!存在.has(id)) this.移除场景(id);
  }

  创建场景(项) {
    const 定义 = 取随机事件定义(项.类别);
    const 表现 = 取随机事件场景表现(项.类别);
    if (!定义 || !表现) return null;
    const 建造器 = 取场景建造器(项.类别);
    const 建造 = 建造器?.建造 ?? 建造表[表现.标志];
    if (!建造) return null;
    const 组 = 建造();
    if (!组.userData.现场预算) 收束现场(组, 项.类别, []);
    组.name = `随机场景:${项.类别}`;
    组.userData.场景 = 项.id;
    const 地面 = Number(this.取地面高度?.(项.x, 项.z));
    const 地面高 = Number.isFinite(地面) ? 地面 : 0;
    组.position.set(项.x, 地面高, 项.z);
    组.updateMatrixWorld(true);
    this.场景?.add(组);
    const 记录 = { 组, 事件id: 项.id, 类别: 项.类别, 定义, 表现, 快照: 项, x: 项.x, z: 项.z, 时间: 0, 已观察: false, 已介入: 项.阶段 !== '进行中', 处置方式: null, 可用介入: [] };
    this.场景表.set(项.id, 记录);
    日志实例().信息('随机事件', '场景生成', { 事件: 项.id, 类别: 项.类别, x: Math.round(项.x), z: Math.round(项.z) });
    return 记录;
  }

  移除场景(事件id) {
    const 记录 = this.场景表.get(事件id);
    if (!记录) return;
    this.取人物批()?.注销外部前缀(`${事件id}#`);
    this.场景?.remove(记录.组);
    释放组(记录.组);
    this.场景表.delete(事件id);
    if (this.提示场景 === 记录) this.提示场景 = null;
    this.刷新场景提示(null);
  }

  取人物批() {
    if (!this.人物批) this.人物批 = 取共享近景人物批(this.场景);
    return this.人物批;
  }

  提交人物实例(记录) {
    const 批 = this.取人物批();
    const 位们 = 记录?.组?.userData?.人物位表;
    if (!批 || !Array.isArray(位们)) return 0;
    const 位置 = new THREE.Vector3();
    const 四元 = new THREE.Quaternion();
    const 缩放 = new THREE.Vector3();
    const 欧拉 = new THREE.Euler(0, 0, 0, 'YXZ');
    let 数 = 0;
    for (let 序 = 0; 序 < 位们.length; 序++) {
      const 位 = 位们[序];
      const 键 = `${记录.事件id}#${序}`;
      if (!位 || !位.visible || !位.parent) {
        批.注销外部静态(键);
        continue;
      }
      位.updateWorldMatrix(true, false);
      位.matrixWorld.decompose(位置, 四元, 缩放);
      欧拉.setFromQuaternion(四元, 'YXZ');
      if (批.登记外部静态(键, {
        女性: 位.userData.角色 === 'lucia',
        身高: 位.userData.身高,
        x: 位置.x,
        y: 位置.y,
        z: 位置.z,
        偏航: 欧拉.y,
        滚动: 欧拉.z
      })) 数++;
    }
    return 数;
  }

  推进场景(步长, 位置) {
    if (this.场景表.size === 0) {
      if (this.提示场景) this.刷新场景提示(null);
      return;
    }
    for (const 记录 of this.场景表.values()) {
      记录.时间 += 步长;
      const 用户 = 记录.组.userData;
      const 闪 = Math.sin(记录.时间 * 9) > 0;
      if (用户.红灯) 用户.红灯.visible = 闪;
      if (用户.蓝灯) 用户.蓝灯.visible = !闪;
      if (用户.左灯 && 用户.右灯) {
        用户.左灯.visible = 闪;
        用户.右灯.visible = !闪;
      }
      if (用户.烟) {
        用户.烟.material.opacity = 0.16 + Math.abs(Math.sin(记录.时间 * 1.7)) * 0.15;
        用户.烟.rotation.y += 步长 * 0.35;
      }
      if (用户.甲 && 用户.乙) {
        const 摆 = Math.sin(记录.时间 * 8) * 0.28;
        用户.甲.rotation.z = 摆;
        用户.乙.rotation.z = -摆;
      }
      if (记录.快照?.全部倒地 && !记录.倒地呈现) {
        记录.倒地呈现 = true;
        for (const 人 of [...(用户.劫匪 ?? []), ...(用户.甲 ? [用户.甲] : []), ...(用户.乙 ? [用户.乙] : [])]) {
          if (人) { 人.rotation.z = -Math.PI * 0.5; 人.position.y = Math.max(0, 人.position.y); }
        }
      }
      if (用户.司机 && !记录.已介入) 用户.司机.rotation.z = Math.sin(记录.时间 * 4) * 0.16;
      if (typeof 用户.每帧 === 'function') 用户.每帧(记录.时间, 步长);
      if (记录.已介入) this.应用场景处置(记录, 步长);
      this.提交人物实例(记录);
      const 玩家 = 位置 && Number.isFinite(位置.x) && Number.isFinite(位置.z) ? 位置 : null;
      if (玩家 && !记录.已观察) {
        const 距离 = Math.hypot(记录.组.position.x - 玩家.x, 记录.组.position.z - 玩家.z);
        if (距离 <= 记录.定义.观察半径米) {
          记录.已观察 = true;
          世界飘字(取文本(记录.表现.观察键), { 位置: '上方', 时长毫秒: 4000, 图标: 记录.表现.图标, 副标题: 取文本(记录.表现.名称键) });
        }
      }
    }
    this.刷新场景提示(位置);
  }

  应用场景处置(记录, 步长) {
    const 用户 = 记录.组.userData;
    if (记录.处置方式 === '报警') {
      for (const 人 of [ ...(用户.劫匪 ?? []), ...(用户.甲 ? [用户.甲] : []), ...(用户.乙 ? [用户.乙] : []) ]) if (人) 人.visible = false;
    } else if (用户.劫匪) {
      for (const 劫匪 of 用户.劫匪) {
        if (!劫匪.visible) continue;
        劫匪.position.x -= 4.5 * 步长;
        if (Math.abs(劫匪.position.x) > 26) 劫匪.visible = false;
      }
    }
    if (用户.货袋 && 记录.处置方式 === '参与') for (const 袋 of 用户.货袋) 袋.visible = false;
    if (用户.钱袋 && 记录.处置方式 === '参与') for (const 袋 of 用户.钱袋) 袋.visible = false;
    if (用户.司机 && 记录.处置方式) 用户.司机.visible = false;
    if (typeof 用户.处置 === 'function') 用户.处置(记录.处置方式, 步长);
  }

  刷新场景提示(位置) {
    const 玩家 = 位置 && Number.isFinite(位置.x) && Number.isFinite(位置.z) ? 位置 : null;
    let 最近 = null;
    let 最近距离 = Number.POSITIVE_INFINITY;
    if (玩家) {
      for (const 记录 of this.场景表.values()) {
        if (记录.已介入) continue;
        const 距离 = Math.hypot(记录.组.position.x - 玩家.x, 记录.组.position.z - 玩家.z);
        if (距离 <= 记录.定义.介入半径米 && 距离 < 最近距离) {
          最近 = 记录;
          最近距离 = 距离;
        }
      }
    }
    this.提示场景 = 最近;
    if (!最近) {
      this.发布提示(null);
      return;
    }
    最近.可用介入 = this.取可用介入(最近);
    if (!最近.可用介入.length) {
      this.发布提示(null);
      return;
    }
    const 行 = 最近.可用介入.map(方式 => {
      const 键 = 当前键显示(介按键位动作[方式]).join('/');
      return 键 ? `${取文本(介入文案键[方式])} [${键}]` : 取文本(介入文案键[方式]);
    }).join(' · ');
    const 按键 = 最近.可用介入[0] === '参与' ? 世界交互按键.事件介入 : 世界交互按键.事件报警;
    this.发布提示({ 文本: `${取文本(最近.表现.名称键)} · ${行}`, 按键, 优先级: 20 });
  }

  取可用介入(记录) {
    const 可用 = [];
    const 快照 = 记录.快照 ?? {};
    if (记录.定义.介入.includes('参与') && 快照.全部倒地 && 快照.赃物可取) 可用.push('参与');
    if (记录.定义.介入.includes('报警')) {
      const 有单位 = Array.isArray(快照.单位) && 快照.单位.length > 0;
      if (!有单位 || !快照.全部倒地) 可用.push('报警');
    }
    return 可用;
  }

  发布提示(提示) {
    if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return;
    const 签名 = 提示 ? 提示.文本 : '';
    if (签名 === this.提示签名) return;
    this.提示签名 = 签名;
    window.dispatchEvent(new CustomEvent('leonida:world-hint', { detail: { 来源: '随机事件', 提示 } }));
  }

  处理场景按键(event) {
    const 记录 = this.提示场景;
    if (!记录) return;
    const 方式 = 意图.是按下(event, '事件介入') ? '参与' : 意图.是按下(event, '事件报警') ? '报警' : null;
    if (!方式 || !记录.可用介入.includes(方式)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    this.提交介入(方式);
  }

  提交介入(方式) {
    const 记录 = this.提示场景;
    if (!记录 || 记录.已介入) return false;
    记录.已介入 = true;
    记录.处置方式 = 方式;
    this.提示场景 = null;
    this.发布提示(null);
    const 载荷 = { 事件id: 记录.事件id, 介入: 方式 };
    if (typeof this.发送 === 'function') this.发送('event:intervene', 载荷);
    else if (typeof window !== 'undefined') window.__leonidaWorld?.发送动作?.('event:intervene', 载荷);
    return true;
  }

  处理世界事件(event) {
    const 消息 = event?.detail;
    if (!消息 || 消息.type !== 'random:scene:resolved') return;
    const 载荷 = 消息.payload || {};
    const 记录 = this.场景表.get(载荷.事件id);
    if (记录) {
      记录.已介入 = true;
      记录.处置方式 = 载荷.方式;
    }
    const 表现 = 取随机事件场景表现(载荷.类别);
    if (!表现 || !载荷.方式 || !表现.结果键[载荷.方式]) return;
    const 专注 = Number(载荷.专注) || 0;
    const 物品键 = 记录?.定义?.赃物 && 记录.定义.赃物.物品id === 载荷.物品 ? 记录.定义.赃物.名称键 : '';
    const 物品 = 物品键 ? 取文本(物品键) : '';
    const 文案 = 取文本(表现.结果键[载荷.方式]).replace('{专注}', String(专注)).replace('{物品}', 物品);
    世界飘字(文案, { 位置: '上方', 强调: true, 时长毫秒: 3200, 图标: 表现.图标, 副标题: 取文本(表现.名称键) });
  }

  结束() {
    if (!this.组) { this.当前 = null; return; }
    this.场景?.remove(this.组);
    释放组(this.组);
    this.组 = null;
    this.当前 = null;
  }

  销毁() {
    if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
      window.removeEventListener('leonida:world-snapshot', this.世界快照处理);
      window.removeEventListener('leonida:world-event', this.世界事件处理);
      window.removeEventListener('keydown', this.场景按键处理, true);
    }
    for (const 事件id of [...this.场景表.keys()]) this.移除场景(事件id);
    this.提示场景 = null;
  }
}

export const 可建造标志 = Object.freeze(Object.keys(建造表));
export const 可建造事件类别 = Object.freeze(Object.keys(事件建造表));
export { 事件建造表, 取场景建造器, 取现场残留, 取现场交互点, 现场预算表 };
