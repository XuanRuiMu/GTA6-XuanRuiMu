import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { 取文本 } from '../../locales/index.js';
import { 注册每帧回调 } from './帧回调.js';

export function 彩蛋帮助(文本, 说明 = '') {
  const 文案 = typeof 文本 === 'string' ? 文本.trim() : '';
  if (!文案) return false;
  const 界面 = globalThis.__leonidaWorld?.HUD;
  if (!界面 || typeof 界面.显示分层 !== 'function') return false;
  const 投递 = 界面.显示分层('彩蛋支线', 文案, { 说明: 说明 || 取文本('设置.通知.帮助文本.说明') });
  return Boolean(投递);
}
import { 构建汽车几何体, 创建汽车放样材质, 车身规格表 } from './汽车.js';
import { 是可行走陆地, 是水域坐标, 水面高度 } from '../../../shared/domain/罪恶都市世界.js';
import { 归一游戏分钟 } from '../../../shared/domain/世界时钟.js';
import {
  变电站台,
  龟群隐匿半径米,
  拼码初始,
  拨闸,
  是夜间,
  鸟巢落点,
  车库落点,
  下水道落点,
  酒店后门落点,
  旧货摊落点,
  反应堆落点,
  朝水偏移,
  求解抛掷,
  命中车辆,
  蛋抛初速米每秒,
  蛋抛仰角,
  推进鸟巢,
  推进撬门,
  门开度,
  推进龟群,
  龟群显示,
  键盘输入,
  保险箱码位数,
  浓雾密度,
  议价,
  推进狗船,
  离岸距离,
  记完成,
  空进度,
  完成数,
  取彩蛋落点
} from '../../../shared/domain/彩蛋领域.js';

const 交互键 = 'KeyE';
const 门高米 = 2.7;
const 车库宽米 = 6.4;
const 车库深米 = 5.6;
const 房间宽米 = 9;
const 房间深米 = 7;
const 房间高米 = 3.2;
const 过场毫秒 = 2200;
const 蛋重置秒 = 6;
const 狗船速度米每秒 = 16;
const 帆布尺寸 = 512;

function 有限值(值, 兜底 = 0) {
  const 数 = Number(值);
  return Number.isFinite(数) ? 数 : 兜底;
}

function 文字贴图(文字, 前景 = '#f4f1e6', 背景 = '#14161c', 字号 = 92) {
  const 画布 = document.createElement('canvas');
  画布.width = 帆布尺寸;
  画布.height = 帆布尺寸 / 2;
  const 笔 = 画布.getContext('2d');
  if (!笔) return null;
  笔.fillStyle = 背景;
  笔.fillRect(0, 0, 画布.width, 画布.height);
  笔.fillStyle = '#00000000';
  笔.fillStyle = 前景;
  笔.font = `bold ${字号}px "Arial Narrow", Arial, sans-serif`;
  笔.textAlign = 'center';
  笔.textBaseline = 'middle';
  笔.fillText(文字, 画布.width / 2, 画布.height / 2, 画布.width - 24);
  const 贴图 = new THREE.CanvasTexture(画布);
  贴图.colorSpace = THREE.SRGBColorSpace;
  贴图.anisotropy = 4;
  return 贴图;
}

const 牌面图集列 = 4;
const 牌面图集行 = 4;
const 牌面图集格宽 = 帆布尺寸 / 2;
const 牌面图集格高 = 帆布尺寸 / 4;

let 牌面图集 = null;

function 取牌面图集() {
  if (牌面图集) return 牌面图集;
  const 画布 = document.createElement('canvas');
  画布.width = 牌面图集格宽 * 牌面图集列;
  画布.height = 牌面图集格高 * 牌面图集行;
  const 贴图 = new THREE.CanvasTexture(画布);
  贴图.colorSpace = THREE.SRGBColorSpace;
  贴图.anisotropy = 4;
  const 素材质 = new THREE.MeshStandardMaterial({ map: 贴图, transparent: false, roughness: 0.72, metalness: 0.05 });
  素材质.name = '彩蛋牌面图集';
  const 发光材质 = new THREE.MeshStandardMaterial({
    map: 贴图,
    transparent: false,
    roughness: 0.72,
    metalness: 0.05,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: 贴图,
    emissiveIntensity: 0.55
  });
  发光材质.name = '彩蛋牌面图集-发光';
  牌面图集 = { 画布, 笔: 画布.getContext('2d'), 贴图, 素材质, 发光材质, 格表: new Map(), 容量: 牌面图集列 * 牌面图集行 };
  return 牌面图集;
}

function 分配牌面格(文字, 前景, 背景) {
  const 图集 = 取牌面图集();
  const 键 = `${文字}|${前景}|${背景}`;
  const 已有 = 图集.格表.get(键);
  if (已有 !== undefined) return 已有;
  if (!图集.笔 || 图集.格表.size >= 图集.容量) return -1;
  const 序 = 图集.格表.size;
  const 左 = (序 % 牌面图集列) * 牌面图集格宽;
  const 上 = Math.floor(序 / 牌面图集列) * 牌面图集格高;
  const 笔 = 图集.笔;
  笔.fillStyle = 背景;
  笔.fillRect(左, 上, 牌面图集格宽, 牌面图集格高);
  笔.fillStyle = 前景;
  笔.font = 'bold 46px "Arial Narrow", Arial, sans-serif';
  笔.textAlign = 'center';
  笔.textBaseline = 'middle';
  笔.fillText(文字, 左 + 牌面图集格宽 / 2, 上 + 牌面图集格高 / 2, 牌面图集格宽 - 24);
  图集.贴图.needsUpdate = true;
  图集.格表.set(键, 序);
  return 序;
}

function 牌面(文字, 宽, 高, 前景, 背景, 发光 = true, 独占 = false) {
  if (!独占) {
    const 序 = 分配牌面格(文字, 前景, 背景);
    if (序 >= 0) {
      const 图集 = 取牌面图集();
      const 几何 = new THREE.PlaneGeometry(宽, 高);
      const 列 = 序 % 牌面图集列;
      const 行 = Math.floor(序 / 牌面图集列);
      const u0 = 列 / 牌面图集列;
      const u1 = (列 + 1) / 牌面图集列;
      const v1 = 1 - 行 / 牌面图集行;
      const v0 = 1 - (行 + 1) / 牌面图集行;
      const uv = 几何.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
      uv.needsUpdate = true;
      const 面 = new THREE.Mesh(几何, 发光 ? 图集.发光材质 : 图集.素材质);
      面.userData.贴图 = 图集.贴图;
      return 面;
    }
  }
  const 贴图 = 文字贴图(文字, 前景, 背景);
  const 材质 = new THREE.MeshStandardMaterial({
    map: 贴图,
    transparent: false,
    roughness: 0.72,
    metalness: 0.05,
    emissive: new THREE.Color(发光 ? 0xffffff : 0x000000),
    emissiveMap: 发光 ? 贴图 : null,
    emissiveIntensity: 发光 ? 0.55 : 0
  });
  const 面 = new THREE.Mesh(new THREE.PlaneGeometry(宽, 高), 材质);
  面.userData.贴图 = 贴图;
  return 面;
}

export function 合批静态网格(根, 禁止子树, 禁止网格) {
  const 禁止下 = (对象) => {
    let 节点 = 对象;
    while (节点 && 节点 !== 根) {
      if (禁止子树.has(节点) || 禁止网格.has(节点)) return true;
      节点 = 节点.parent;
    }
    return 禁止网格.has(对象);
  };
  根.updateMatrixWorld(true);
  const 逆根 = new THREE.Matrix4().copy(根.matrixWorld).invert();
  const 桶 = new Map();
  根.traverse((对象) => {
    if (!对象.isMesh || 对象.isInstancedMesh || 对象.isSkinnedMesh) return;
    if (禁止下(对象)) return;
    const 材质 = 对象.material;
    if (!材质 || Array.isArray(材质)) return;
    if (!对象.geometry?.attributes?.position) return;
    const 属性键 = Object.keys(对象.geometry.attributes)
      .filter((名) => {
        const 属性 = 对象.geometry.attributes[名];
        return !属性.isInstancedBufferAttribute && (属性.itemSize === 2 || 属性.itemSize === 3);
      })
      .sort()
      .map((名) => `${名}:${对象.geometry.attributes[名].itemSize}:${对象.geometry.attributes[名].normalized ? 1 : 0}`)
      .join(',');
    const 阴影键 = `${对象.castShadow ? 1 : 0}${对象.receiveShadow ? 1 : 0}`;
    const 键 = `${材质.uuid}|${属性键}|${阴影键}`;
    let 列表 = 桶.get(键);
    if (!列表) 桶.set(键, (列表 = { 材质, 网格: [] }));
    列表.网格.push(对象);
  });
  const 移除 = [];
  const 新增 = [];
  const 变换 = new THREE.Matrix4();
  for (const { 材质, 网格: 网格们 } of 桶.values()) {
    if (网格们.length < 2) continue;
    const 几何们 = [];
    for (const 网格 of 网格们) {
      let 几何 = 网格.geometry.clone();
      for (const 名 of Object.keys(几何.attributes)) {
        const 属性 = 几何.attributes[名];
        if (属性.isInstancedBufferAttribute || (属性.itemSize !== 2 && 属性.itemSize !== 3)) 几何.deleteAttribute(名);
      }
      if (!几何.attributes.normal) 几何.computeVertexNormals();
      if (几何.index) {
        const 非索引 = 几何.toNonIndexed();
        几何.dispose();
        几何 = 非索引;
      }
      变换.multiplyMatrices(逆根, 网格.matrixWorld);
      几何.applyMatrix4(变换);
      几何们.push(几何);
    }
    const 合并 = mergeGeometries(几何们, false);
    for (const 几何 of 几何们) 几何.dispose();
    if (!合并) continue;
    合并.computeBoundingSphere();
    const 网格 = new THREE.Mesh(合并, 材质);
    网格.name = `彩蛋合并:${材质.name || '静态'}`;
    网格.castShadow = 网格们[0].castShadow;
    网格.receiveShadow = 网格们[0].receiveShadow;
    新增.push(网格);
    for (const 对象 of 网格们) 移除.push(对象);
  }
  for (const 对象 of 移除) {
    对象.parent?.remove(对象);
    对象.geometry?.dispose?.();
  }
  for (const 网格 of 新增) {
    根.add(网格);
    网格.updateMatrixWorld(true);
  }
  return { 合并掉: 移除.length, 新增: 新增.length };
}

function 盒(宽, 高, 深, 材质) {
  return new THREE.Mesh(new THREE.BoxGeometry(宽, 高, 深), 材质);
}

const 钢材质 = new THREE.MeshStandardMaterial({ color: 0x6d7480, roughness: 0.62, metalness: 0.55 });
const 深钢材质 = new THREE.MeshStandardMaterial({ color: 0x2b3038, roughness: 0.7, metalness: 0.4 });
const 木材质 = new THREE.MeshStandardMaterial({ color: 0x7a5a3a, roughness: 0.85 });
const 纸箱材质 = new THREE.MeshStandardMaterial({ color: 0xa8804f, roughness: 0.92 });
const 砖材质 = new THREE.MeshStandardMaterial({ color: 0x8d7f74, roughness: 0.9 });
const 石灰材质 = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.88 });

export class 彩蛋呈现 {
  constructor({ 场景, 控制器, 相机 }) {
    this.场景 = 场景;
    this.控制器 = 控制器;
    this.相机 = 相机;
    this.根 = new THREE.Group();
    this.根.name = '彩蛋物件';
    this.场景.add(this.根);
    this.状态 = {
      进度: 空进度(),
      拼码: 拼码初始,
      鸟巢: '可拾取',
      鸟巢投掷: null,
      鸟巢重置: 0,
      撬门: '锁着',
      撬门秒: 0,
      龟: '无',
      龟冷却: 0,
      键盘: { 输入: '', 开锁: false },
      帽: false,
      狗: '未出现',
      狗等待: 0,
      狗航行: 0,
      浓雾秒: 0,
      浓雾中: false,
      室内: null
    };
    this.目标 = null;
    this.站定 = null;
    this.分钟覆盖 = null;
    this.上次交互 = 0;
    this.提示元素 = null;
    this.遮罩元素 = null;
    this.黑边元素 = null;
    this.键盘元素 = null;
    this.过场剩余 = 0;
    this.炮台 = [];
    this.变电站灯 = [];
    this.鸟巢蛋 = null;
    this.鸟巢组 = null;
    this.投掷蛋 = null;
    this.传送门组 = null;
    this.俱乐部组 = null;
    this.车库组 = null;
    this.车库门 = null;
    this.绿车 = null;
    this.下水道组 = null;
    this.龟群组 = null;
    this.下水道灯 = null;
    this.酒店组 = null;
    this.酒店室内组 = null;
    this.保险箱门 = null;
    this.收藏卡 = null;
    this.手表 = null;
    this.摊位组 = null;
    this.帽子 = null;
    this.狗船组 = null;
    this.现金箱 = null;
    this.建场地();
    this.装界面();
    this.按键 = 事件 => this.处理按键(事件);
    window.addEventListener('keydown', this.按键, true);
    this.注销每帧 = 注册每帧回调((dt) => this.每帧(dt));
  }

  销毁() {
    window.removeEventListener('keydown', this.按键, true);
    if (this.注销每帧) this.注销每帧();
    this.注销每帧 = null;
    this.隐藏提示();
    this.关键盘();
    if (this.提示元素) this.提示元素.remove();
    if (this.遮罩元素) this.遮罩元素.remove();
    if (this.黑边元素) this.黑边元素.remove();
    if (this.键盘元素) this.键盘元素.remove();
    this.提示元素 = null;
    this.遮罩元素 = null;
    this.黑边元素 = null;
    this.键盘元素 = null;
    this.场景.remove(this.根);
    this.根.traverse((对象) => {
      if (对象.geometry) 对象.geometry.dispose();
    });
  }

  地面高度(x, z) {
    const 取地面 = this.控制器?.getGroundHeight;
    const 值 = typeof 取地面 === 'function' ? 取地面.call(this.控制器, x, z, 'person') : null;
    return Number.isFinite(Number(值)) ? Number(值) : 0;
  }

  自己() {
    const 实体 = this.控制器?.getActiveEntity?.();
    const 位置 = 实体?.position;
    if (!位置) return null;
    const x = Number(位置.x);
    const z = Number(位置.z);
    if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
    return { x, y: 有限值(位置.y), z, 速度: Math.abs(有限值(实体.speed)), 朝向: 有限值(实体.heading), 实体 };
  }

  现金() {
    const 世界 = globalThis.__leonidaWorld;
    const 值 = 世界?.快照?.self?.cash ?? 世界?.快照?.self?.现金;
    return 有限值(值);
  }

  游戏分钟() {
    return 有限值(globalThis.__leonidaGameMinute, 12 * 60);
  }

  建场地() {
    this.建鸟巢();
    this.建变电站();
    this.建车库();
    this.建下水道();
    this.建酒店();
    this.建摊位();
    this.建俱乐部();
    this.合批静态构件();
  }

  合批静态构件() {
    const 禁止子树 = new Set();
    for (const 项 of [this.狗船组, this.龟群组, this.俱乐部组, this.酒店室内组]) if (项?.isObject3D) 禁止子树.add(项);
    const 禁止网格 = new Set();
    for (const 项 of [this.车库门, this.帽子, this.鸟巢蛋, this.保险箱门, this.投掷蛋]) if (项?.isObject3D) 禁止网格.add(项);
    this.合批统计 = 合批静态网格(this.根, 禁止子树, 禁止网格);
    return this.合批统计;
  }

  建鸟巢() {
    const 底 = this.地面高度(鸟巢落点.x, 鸟巢落点.z);
    const 组 = new THREE.Group();
    组.name = '彩蛋-鸟巢';
    组.position.set(鸟巢落点.x, 底, 鸟巢落点.z);
    const 箱一 = 盒(1.1, 0.6, 1.1, 纸箱材质);
    箱一.position.set(0, 0.3, 0);
    const 箱二 = 盒(0.8, 0.6, 0.8, 纸箱材质);
    箱二.position.set(0.15, 0.9, 0.1);
    组.add(箱一, 箱二);
    const 巢 = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.16, 8, 18), 木材质);
    巢.rotation.x = Math.PI / 2;
    巢.position.set(0.15, 1.2, 0.1);
    组.add(巢);
    const 巢底 = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 木材质);
    巢底.position.set(0.15, 1.16, 0.1);
    组.add(巢底);
    const 蛋组 = new THREE.Group();
    const 蛋色表 = [0xd94f4f, 0x4f7ed9, 0xe4c14a];
    for (let 序 = 0; 序 < 3; 序++) {
      const 材质 = new THREE.MeshStandardMaterial({ color: 蛋色表[序], roughness: 0.35, metalness: 0.05 });
      const 蛋 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), 材质);
      蛋.scale.set(1, 1.32, 1);
      蛋.position.set(0.15 + (序 - 1) * 0.19, 1.25, 0.1 + (序 % 2 === 0 ? 0.06 : -0.06));
      蛋组.add(蛋);
    }
    组.add(蛋组);
    this.鸟巢蛋 = 蛋组;
    this.鸟巢组 = 组;
    this.根.add(组);
  }

  建变电站() {
    for (const 站 of 变电站台) {
      const 底 = this.地面高度(站.x, 站.z);
      const 组 = new THREE.Group();
      组.name = `彩蛋-变电站${站.站号}`;
      组.position.set(站.x, 底, 站.z);
      const 柜 = 盒(2.6, 2.2, 1.8, 钢材质);
      柜.position.set(0, 1.1, 0);
      组.add(柜);
      const 散片 = 盒(2.9, 0.12, 2.1, 深钢材质);
      散片.position.set(0, 2.26, 0);
      组.add(散片);
      for (const 侧 of [-1, 1]) {
        const 绝缘子 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.5, 10), 石灰材质);
        绝缘子.position.set(侧 * 0.85, 2.55, 0);
        组.add(绝缘子);
      }
      const 闸杆 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.9, 8), 深钢材质);
      闸杆.position.set(0, 2.62, 0.35);
      闸杆.rotation.x = -0.55;
      组.add(闸杆);
      const 灯座 = 盒(0.26, 0.26, 0.26, 深钢材质);
      灯座.position.set(0.95, 2.4, 0.55);
      组.add(灯座);
      const 灯材质 = new THREE.MeshStandardMaterial({ color: 0x3a2020, emissive: new THREE.Color(0x000000), emissiveIntensity: 1 });
      const 灯 = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), 灯材质);
      灯.position.set(0.95, 2.13, 0.55);
      组.add(灯);
      const 站牌 = 牌面(`LPL ${站.站号}`, 0.9, 0.45, '#e8e2cf', '#1b1f26', false);
      站牌.position.set(-0.85, 1.7, 0.92);
      组.add(站牌);
      const 字母牌 = 牌面(站.字母, 1.4, 0.7, '#3a2a12', '#d8c89a', false, true);
      字母牌.position.set(0, 1.25, 0.93);
      组.add(字母牌);
      this.根.add(组);
      this.变电站灯.push({ 站号: 站.站号, 灯: 灯材质, 字母牌, 组 });
    }
    const 底 = this.地面高度(反应堆落点.x, 反应堆落点.z);
    const 组 = new THREE.Group();
    组.name = '彩蛋-传送门';
    组.position.set(反应堆落点.x, 底, 反应堆落点.z);
    const 台 = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.4, 0.35, 24), 深钢材质);
    台.position.set(0, 0.18, 0);
    组.add(台);
    const 环材质 = new THREE.MeshStandardMaterial({ color: 0x33114f, emissive: new THREE.Color(0x8f3fe0), emissiveIntensity: 0.2, roughness: 0.4 });
    const 环 = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.13, 10, 40), 环材质);
    环.position.set(0, 2.1, 0);
    组.add(环);
    const 芯 = new THREE.Mesh(
      new THREE.CircleGeometry(1.6, 32),
      new THREE.MeshBasicMaterial({ color: 0x9a55e8, transparent: true, opacity: 0, side: THREE.DoubleSide })
    );
    芯.position.set(0, 2.1, 0);
    组.add(芯);
    const 牌 = 牌面('REACTOR 2', 2.0, 0.9, '#cfd6e2', '#14181f', false);
    牌.position.set(0, 3.4, 0);
    组.add(牌);
    this.传送门组 = { 组, 环材质, 芯材质: 芯.material };
    this.根.add(组);
  }

  建车库() {
    const 底 = this.地面高度(车库落点.x, 车库落点.z);
    const 组 = new THREE.Group();
    组.name = '彩蛋-车库';
    组.position.set(车库落点.x, 底, 车库落点.z);
    const 后墙 = 盒(车库宽米, 门高米 + 0.6, 0.35, 砖材质);
    后墙.position.set(0, (门高米 + 0.6) / 2, -车库深米 / 2);
    组.add(后墙);
    for (const 侧 of [-1, 1]) {
      const 墙 = 盒(0.35, 门高米 + 0.6, 车库深米, 砖材质);
      墙.position.set((侧 * 车库宽米) / 2, (门高米 + 0.6) / 2, 0);
      组.add(墙);
    }
    const 顶 = 盒(车库宽米 + 0.7, 0.35, 车库深米 + 0.7, 深钢材质);
    顶.position.set(0, 门高米 + 0.7, 0);
    组.add(顶);
    const 门 = 盒(车库宽米 - 0.4, 门高米, 0.14, 钢材质);
    门.position.set(0, 门高米 / 2, 车库深米 / 2);
    组.add(门);
    const 锁 = 盒(0.22, 0.16, 0.12, 深钢材质);
    锁.position.set(1.6, 1.5, 车库深米 / 2 + 0.09);
    组.add(锁);
    const 标牌 = 牌面('HAD YOU', 1.8, 0.5, '#f2e9d0', '#24331f', false);
    标牌.position.set(0, 3.35, 车库深米 / 2 - 0.2);
    组.add(标牌);
    const 车材质 = 创建汽车放样材质(车身规格表.sedan, 0x2f7d43);
    const 车 = new THREE.Mesh(构建汽车几何体(车身规格表.sedan), 车材质);
    车.position.set(0, 0.05, -0.4);
    车.rotation.y = Math.PI;
    组.add(车);
    const 牌 = 牌面('HAD YOU', 0.62, 0.18, '#101010', '#e8e4d2', false);
    牌.position.set(0, 0.62, -2.62);
    牌.rotation.y = Math.PI;
    组.add(牌);
    this.车库组 = 组;
    this.车库门 = 门;
    this.绿车 = 车;
    this.根.add(组);
  }

  建下水道() {
    const 底 = this.地面高度(下水道落点.x, 下水道落点.z);
    const 组 = new THREE.Group();
    组.name = '彩蛋-下水道';
    组.position.set(下水道落点.x, 底, 下水道落点.z);
    const 管 = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 4.4, 18, 1, true), 深钢材质);
    管.rotation.z = Math.PI / 2;
    管.rotation.y = Math.PI / 2;
    管.position.set(0, 1.05, 0);
    组.add(管);
    const 口 = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.11, 8, 20), 钢材质);
    口.position.set(0, 1.05, 2.1);
    组.add(口);
    const 格栅 = 盒(1.7, 0.9, 0.1, 深钢材质);
    格栅.position.set(0, 1.0, 1.9);
    组.add(格栅);
    const 淤泥 = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x14563a, emissive: new THREE.Color(0x1f8f52), emissiveIntensity: 0.35, roughness: 0.5 })
    );
    淤泥.rotation.x = -Math.PI / 2;
    淤泥.position.set(0, 0.03, 2.6);
    组.add(淤泥);
    const 灯 = new THREE.PointLight(0x46ff9a, 0, 16, 2);
    灯.position.set(0, 1.1, 2.4);
    组.add(灯);
    this.下水道灯 = 灯;
    const 龟群 = new THREE.Group();
    龟群.name = '彩蛋-龟群';
    const 壳材质 = new THREE.MeshStandardMaterial({ color: 0x3f6b34, roughness: 0.6 });
    const 皮材质 = new THREE.MeshStandardMaterial({ color: 0x6f8f45, roughness: 0.7 });
    for (let 序 = 0; 序 < 4; 序++) {
      const 龟 = new THREE.Group();
      const 壳 = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), 壳材质);
      壳.scale.set(1, 0.62, 1.15);
      壳.position.y = 0.28;
      龟.add(壳);
      const 头 = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), 皮材质);
      头.position.set(0, 0.34, 0.34);
      龟.add(头);
      for (const 侧 of [-1, 1]) {
        for (const 前后 of [-1, 1]) {
          const 腿 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.16, 6), 皮材质);
          腿.position.set(侧 * 0.2, 0.1, 前后 * 0.16);
          龟.add(腿);
        }
      }
      龟.position.set(-0.9 + 序 * 0.62, 0, 1.5 + (序 % 2) * 0.42);
      龟.rotation.y = Math.PI + (序 - 1.5) * 0.25;
      龟群.add(龟);
    }
    const 鼠 = new THREE.Group();
    const 鼠身 = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshStandardMaterial({ color: 0x5a5148, roughness: 0.75 }));
    鼠身.scale.set(1, 0.9, 1.5);
    鼠身.position.y = 0.24;
    鼠.add(鼠身);
    const 鼠头 = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.24, 8), new THREE.MeshStandardMaterial({ color: 0x5a5148, roughness: 0.75 }));
    鼠头.rotation.x = Math.PI / 2;
    鼠头.position.set(0, 0.24, 0.36);
    鼠.add(鼠头);
    const 尾 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.7, 6), new THREE.MeshStandardMaterial({ color: 0x8d7f74, roughness: 0.8 }));
    尾.rotation.x = Math.PI / 2.2;
    尾.position.set(0, 0.16, -0.5);
    鼠.add(尾);
    鼠.position.set(0.1, 0, 0.55);
    鼠.rotation.y = Math.PI;
    龟群.add(鼠);
    for (let 序 = 0; 序 < 3; 序++) {
      const 披萨盒 = 盒(0.5, 0.09, 0.5, new THREE.MeshStandardMaterial({ color: 0xb06a3a, roughness: 0.9 }));
      披萨盒.position.set(-1.4 + 序 * 0.55, 0.05 + 序 * 0.02, 1.1 - 序 * 0.35);
      披萨盒.rotation.y = 序 * 0.5;
      龟群.add(披萨盒);
    }
    龟群.visible = false;
    组.add(龟群);
    this.下水道组 = 组;
    this.龟群组 = 龟群;
    this.根.add(组);
  }

  建酒店() {
    const 底 = this.地面高度(酒店后门落点.x, 酒店后门落点.z);
    const 组 = new THREE.Group();
    组.name = '彩蛋-酒店';
    组.position.set(酒店后门落点.x, 底, 酒店后门落点.z);
    const 门框 = 盒(1.9, 2.5, 0.22, 深钢材质);
    门框.position.set(0, 1.25, 0);
    组.add(门框);
    const 门板 = 盒(1.5, 2.2, 0.12, new THREE.MeshStandardMaterial({ color: 0x4a3b2c, roughness: 0.9 }));
    门板.position.set(0, 1.1, 0.1);
    组.add(门板);
    const 立杆 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 8), 深钢材质);
    立杆.position.set(-2.4, 1.3, 1.2);
    组.add(立杆);
    const 牌 = 牌面('FOR SALE', 1.8, 0.9, '#22201c', '#e6dfc9', false);
    牌.position.set(-2.4, 2.55, 1.24);
    牌.rotation.y = 0.2;
    组.add(牌);
    this.酒店组 = 组;
    this.根.add(组);
    const 室内点 = 朝水偏移(酒店后门落点, 14, false);
    const 室底 = this.地面高度(室内点.x, 室内点.z);
    const 室 = new THREE.Group();
    室.name = '彩蛋-酒店室内';
    室.position.set(室内点.x, 室底, 室内点.z);
    const 地 = 盒(房间宽米, 0.12, 房间深米, new THREE.MeshStandardMaterial({ color: 0x2a2620, roughness: 0.95 }));
    地.position.set(0, 0.06, 0);
    室.add(地);
    for (const 侧 of [-1, 1]) {
      const 墙 = 盒(0.2, 房间高米, 房间深米, new THREE.MeshStandardMaterial({ color: 0x4a453c, roughness: 0.95 }));
      墙.position.set((侧 * 房间宽米) / 2, 房间高米 / 2, 0);
      室.add(墙);
    }
    const 后墙 = 盒(房间宽米, 房间高米, 0.2, new THREE.MeshStandardMaterial({ color: 0x4a453c, roughness: 0.95 }));
    后墙.position.set(0, 房间高米 / 2, -房间深米 / 2);
    室.add(后墙);
    const 顶 = 盒(房间宽米, 0.2, 房间深米, new THREE.MeshStandardMaterial({ color: 0x24211c, roughness: 0.95 }));
    顶.position.set(0, 房间高米, 0);
    室.add(顶);
    const 吊灯 = new THREE.PointLight(0xffd9a6, 0.6, 12, 2);
    吊灯.position.set(0, 房间高米 - 0.5, 0);
    室.add(吊灯);
    const 箱体 = 盒(1.5, 1.6, 0.9, 深钢材质);
    箱体.position.set(-2.6, 0.9, -房间深米 / 2 + 0.7);
    室.add(箱体);
    const 箱门 = 盒(1.3, 1.3, 0.08, 钢材质);
    箱门.position.set(-2.6, 0.95, -房间深米 / 2 + 1.18);
    室.add(箱门);
    const 键盘板 = 牌面('9552', 0.5, 0.24, '#9fe8b0', '#101410', true);
    键盘板.position.set(-2.6, 1.86, -房间深米 / 2 + 0.7);
    室.add(键盘板);
    const 卡材质 = new THREE.MeshStandardMaterial({ color: 0xf0e6c8, roughness: 0.6 });
    const 卡 = 盒(0.34, 0.02, 0.22, 卡材质);
    卡.position.set(-2.6, 1.12, -房间深米 / 2 + 1.0);
    室.add(卡);
    const 表 = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.028, 8, 16), new THREE.MeshStandardMaterial({ color: 0xc9a94a, roughness: 0.3, metalness: 0.8 }));
    表.rotation.x = Math.PI / 2;
    表.position.set(-2.2, 1.1, -房间深米 / 2 + 1.0);
    室.add(表);
    const 门洞 = 盒(1.6, 2.3, 0.12, new THREE.MeshStandardMaterial({ color: 0x1b1712, roughness: 1 }));
    门洞.position.set(0, 1.15, 房间深米 / 2 - 0.02);
    室.add(门洞);
    室.visible = false;
    室.userData.中心 = { x: 室内点.x, z: 室内点.z };
    this.酒店室内组 = 室;
    this.保险箱门 = 箱门;
    this.收藏卡 = 卡;
    this.手表 = 表;
    this.根.add(室);
  }

  建摊位() {
    const 底 = this.地面高度(旧货摊落点.x, 旧货摊落点.z);
    const 组 = new THREE.Group();
    组.name = '彩蛋-旧货摊';
    组.position.set(旧货摊落点.x, 底, 旧货摊落点.z);
    const 桌 = 盒(2.4, 0.1, 1.1, 木材质);
    桌.position.set(0, 0.82, 0);
    组.add(桌);
    for (const 侧 of [-1, 1]) {
      for (const 前后 of [-1, 1]) {
        const 腿 = 盒(0.08, 0.8, 0.08, 木材质);
        腿.position.set(侧 * 1.05, 0.4, 前后 * 0.45);
        组.add(腿);
      }
    }
    for (let 序 = 0; 序 < 3; 序++) {
      const 箱 = 盒(0.42, 0.32, 0.34, 纸箱材质);
      箱.position.set(-0.75 + 序 * 0.42, 1.03, 0.1 - 序 * 0.12);
      箱.rotation.y = 序 * 0.28;
      组.add(箱);
    }
    const 帽身 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.18, 14), new THREE.MeshStandardMaterial({ color: 0x8a6a44, roughness: 0.85 }));
    帽身.position.set(0.72, 1.06, 0.12);
    组.add(帽身);
    const 帽沿 = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.03, 18), new THREE.MeshStandardMaterial({ color: 0x7d5f3c, roughness: 0.9 }));
    帽沿.position.set(0.72, 0.98, 0.12);
    组.add(帽沿);
    this.帽子 = new THREE.Group();
    this.帽子.add(帽身, 帽沿);
    组.add(this.帽子);
    const 旗杆 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 5.2, 8), 石灰材质);
    旗杆.position.set(-1.6, 2.6, -1.1);
    组.add(旗杆);
    const 旗 = 牌面('★ ★ ★', 1.5, 0.85, '#f2efe6', '#8f2b2b', false);
    旗.position.set(-0.82, 4.7, -1.1);
    组.add(旗);
    const 房 = 盒(4.6, 2.8, 4.2, new THREE.MeshStandardMaterial({ color: 0x35566f, roughness: 0.9 }));
    房.position.set(-3.6, 1.4, -2.6);
    组.add(房);
    this.摊位组 = 组;
    this.根.add(组);
  }

  建俱乐部() {
    const 室点 = 朝水偏移(反应堆落点, 36, false);
    const 底 = this.地面高度(室点.x, 室点.z);
    const 组 = new THREE.Group();
    组.name = '彩蛋-俱乐部';
    组.position.set(室点.x, 底, 室点.z);
    const 地 = 盒(房间宽米, 0.12, 房间深米, new THREE.MeshStandardMaterial({ color: 0x1a1224, roughness: 0.7 }));
    地.position.set(0, 0.06, 0);
    组.add(地);
    for (const 侧 of [-1, 1]) {
      const 墙 = 盒(0.2, 房间高米, 房间深米, new THREE.MeshStandardMaterial({ color: 0x2a1240, emissive: new THREE.Color(0x43146b), emissiveIntensity: 0.35, roughness: 0.8 }));
      墙.position.set((侧 * 房间宽米) / 2, 房间高米 / 2, 0);
      组.add(墙);
    }
    const 后墙 = 盒(房间宽米, 房间高米, 0.2, new THREE.MeshStandardMaterial({ color: 0x2a1240, emissive: new THREE.Color(0x43146b), emissiveIntensity: 0.35, roughness: 0.8 }));
    后墙.position.set(0, 房间高米 / 2, -房间深米 / 2);
    组.add(后墙);
    const 顶 = 盒(房间宽米, 0.2, 房间深米, new THREE.MeshStandardMaterial({ color: 0x140c1e, roughness: 0.9 }));
    顶.position.set(0, 房间高米, 0);
    组.add(顶);
    const 吧台 = 盒(4.2, 1.05, 0.8, new THREE.MeshStandardMaterial({ color: 0x5c2f6b, roughness: 0.5, metalness: 0.2 }));
    吧台.position.set(0, 0.52, -房间深米 / 2 + 1.4);
    组.add(吧台);
    const 灯一 = new THREE.PointLight(0xff56c8, 1.6, 14, 2);
    灯一.position.set(-2.2, 2.6, 0.6);
    组.add(灯一);
    const 灯二 = new THREE.PointLight(0x56b6ff, 1.4, 14, 2);
    灯二.position.set(2.4, 2.4, -1.2);
    组.add(灯二);
    const 灯牌 = 牌面('MALIBU CLUB', 3.4, 0.9, '#ff7ad9', '#160a1e', true);
    灯牌.position.set(0, 2.3, -房间深米 / 2 + 0.16);
    组.add(灯牌);
    const 年牌 = 牌面('2002', 1.2, 0.6, '#ffd0f2', '#160a1e', true);
    年牌.position.set(0, 1.4, -房间深米 / 2 + 0.16);
    组.add(年牌);
    组.visible = false;
    组.userData.中心 = { x: 室点.x, z: 室点.z };
    this.俱乐部组 = 组;
    this.根.add(组);
  }

  装界面() {
    const 提示 = document.createElement('div');
    提示.className = '彩蛋提示';
    Object.assign(提示.style, {
      position: 'fixed',
      left: '50%',
      bottom: '18%',
      transform: 'translateX(-50%)',
      padding: '8px 18px',
      borderRadius: '10px',
      background: 'var(--外观-面-29)',
      color: 'var(--外观-字-24)',
      font: '600 16px/1.4 "Noto Sans SC", "Microsoft YaHei", sans-serif',
      letterSpacing: '0.02em',
      opacity: '0',
      transition: 'opacity 120ms ease',
      pointerEvents: 'none',
      zIndex: '40'
    });
    document.body.appendChild(提示);
    this.提示元素 = 提示;
    const 遮罩 = document.createElement('div');
    Object.assign(遮罩.style, {
      position: 'fixed',
      inset: '0',
      background: 'var(--HUD-白金)',
      opacity: '0',
      transition: 'opacity 200ms ease',
      pointerEvents: 'none',
      zIndex: '60'
    });
    document.body.appendChild(遮罩);
    this.遮罩元素 = 遮罩;
    const 黑边 = document.createElement('div');
    黑边.innerHTML = '';
    for (const 位置 of ['top', 'bottom']) {
      const 条 = document.createElement('div');
      Object.assign(条.style, {
        position: 'fixed',
        left: '0',
        right: '0',
        height: '0',
        [位置]: '0',
        background: 'var(--外观-字-128)',
        transition: 'height 260ms ease',
        pointerEvents: 'none',
        zIndex: '55'
      });
      黑边.appendChild(条);
    }
    document.body.appendChild(黑边);
    this.黑边元素 = 黑边;
  }

  显示提示(网页文案) {
    if (!this.提示元素) return;
    if (this.提示元素.textContent !== 网页文案) this.提示元素.textContent = 网页文案;
    this.提示元素.style.opacity = '1';
  }

  隐藏提示() {
    if (!this.提示元素) return;
    this.提示元素.style.opacity = '0';
  }

  开键盘() {
    if (this.键盘元素) return;
    const 面板 = document.createElement('div');
    面板.className = '彩蛋键盘';
    Object.assign(面板.style, {
      position: 'fixed',
      left: '50%',
      top: '50%',
      transform: 'translate(-50%, -50%)',
      display: 'grid',
      gridTemplateColumns: 'repeat(3, 58px)',
      gap: '8px',
      padding: '14px',
      borderRadius: '12px',
      background: 'var(--外观-面-14)',
      border: '1px solid var(--外观-线-38)',
      zIndex: '70'
    });
    const 显示 = document.createElement('div');
    Object.assign(显示.style, {
      gridColumn: 'span 3',
      height: '30px',
      borderRadius: '6px',
      background: 'var(--外观-面-40)',
      color: 'var(--外观-字-98)',
      font: '600 18px/30px monospace',
      textAlign: 'right',
      padding: '0 8px',
      letterSpacing: '0.3em'
    });
    显示.textContent = '';
    面板.appendChild(显示);
    const 键表 = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '清除', '0', '退格'];
    for (const 键 of 键表) {
      const 钮 = document.createElement('button');
      钮.type = 'button';
      钮.textContent = 键.length === 1 ? 键 : 取文本(`提示.密码键盘.${键}`);
      拟键样式(钮);
      钮.addEventListener('click', (事件) => {
        事件.preventDefault();
        事件.stopPropagation();
        this.按键盘(键);
      });
      面板.appendChild(钮);
    }
    document.body.appendChild(面板);
    this.键盘元素 = { 面板, 显示 };
  }

  关键盘() {
    if (!this.键盘元素) return;
    this.键盘元素.面板.remove();
    this.键盘元素 = null;
  }

  按键盘(键) {
    const 结果 = 键盘输入(this.状态.键盘, 键);
    this.状态.键盘 = 结果.状态;
    if (this.键盘元素) this.键盘元素.显示.textContent = this.状态.键盘.输入.replace(/[0-9]/g, '·');
    if (结果.判定 === '正确') {
      彩蛋帮助(取文本('提示.密码键盘.确认'), 取文本('提示.彩蛋.说明.密码键盘.确认'));
      this.状态.进度 = 记完成(this.状态.进度, '寂静岭酒店');
      this.关键盘();
      return;
    }
    if (结果.判定 === '错误') 彩蛋帮助(取文本('提示.密码键盘.错误'), 取文本('提示.彩蛋.说明.密码键盘.错误'));
  }

  处理按键(事件) {
    if (事件.repeat) return;
    if (事件.code !== 交互键) return;
    if (!this.目标) return;
    if (this.键盘元素) return;
    if (document.body.classList.contains('game-paused')) return;
    if (this.控制器?.activeMode !== 'person' && this.目标.编号 !== '摩托艇狗') return;
    事件.preventDefault();
    事件.stopImmediatePropagation();
    const 目标 = this.目标;
    this.目标 = null;
    this.隐藏提示();
    目标.处理();
  }

  每帧(dt) {
    if (this.站定) this.控制器?.teleportActiveTo?.(this.站定.x, this.站定.z, this.站定.朝向);
    const 自己 = this.自己();
    if (!自己) return;
    const 秒 = Math.min(0.1, Math.max(0, 有限值(dt)));
    this.推进变电站(自己);
    this.推进鸟巢(自己, 秒);
    this.推进车库(自己, 秒);
    this.推进神龟(自己, 秒);
    this.推进酒店(自己, 秒);
    this.推进摊位();
    this.推进狗船(自己, 秒);
    this.推进浓雾(秒);
    this.挑选目标(自己);
    this.推进过场(秒);
  }

  推进变电站(自己) {
    const 完成 = this.状态.拼码.完成;
    for (const 项 of this.变电站灯) {
      const 亮 = this.状态.拼码.已拨.includes(项.站号);
      项.灯.emissive.setHex(亮 ? 0x59ff8f : 0x000000);
      项.灯.emissiveIntensity = 亮 ? 1.4 : 0;
      项.灯.color.setHex(亮 ? 0x9dffc0 : 0x3a2020);
      项.字母牌.material.emissiveIntensity = 亮 ? 0.9 : 0;
      项.字母牌.material.emissive.setHex(亮 ? 0xffffff : 0x000000);
    }
    if (this.传送门组) {
      const 就绪 = 完成 && 是夜间(this.分钟覆盖 ?? this.游戏分钟());
      const 脉冲 = 0.5 + 0.5 * Math.sin(performance.now() / 420);
      this.传送门组.环材质.emissiveIntensity = 就绪 ? 0.6 + 脉冲 * 1.2 : 0.08;
      this.传送门组.芯材质.opacity = 就绪 ? 0.24 + 脉冲 * 0.35 : 0;
      if (就绪) {
        const 距离 = Math.hypot(自己.x - 反应堆落点.x, 自己.z - 反应堆落点.z);
        if (距离 <= 3.6 && this.状态.室内 !== '俱乐部') this.进俱乐部(自己);
      }
    }
    if (this.状态.室内 === '俱乐部') {
      const 中心 = this.俱乐部组?.userData?.中心;
      if (中心) {
        const 距门 = Math.hypot(自己.x - 中心.x, 自己.z - (中心.z + 房间深米 / 2 - 1));
        if (距门 <= 1.2) this.出俱乐部();
      }
    }
  }

  进俱乐部() {
    this.站定 = null;
    if (!this.俱乐部组) return;
    const 中心 = this.俱乐部组.userData.中心;
    this.俱乐部组.visible = true;
    this.闪白();
    this.控制器?.teleportActiveTo?.(中心.x, 中心.z + 1.6, Math.PI, this.地面高度(中心.x, 中心.z + 1.6));
    this.状态.室内 = '俱乐部';
    this.状态.进度 = 记完成(this.状态.进度, '传送门2002');
    彩蛋帮助(取文本('提示.支线.马里布俱乐部'), 取文本('提示.彩蛋.说明.马里布俱乐部'));
  }

  出俱乐部() {
    this.站定 = null;
    if (!this.俱乐部组) return;
    this.闪白();
    this.俱乐部组.visible = false;
    this.状态.室内 = null;
    this.控制器?.teleportActiveTo?.(反应堆落点.x, 反应堆落点.z + 4.5, 0, this.地面高度(反应堆落点.x, 反应堆落点.z + 4.5));
  }

  推进鸟巢(自己, 秒) {
    if (!this.鸟巢组) return;
    if (this.状态.鸟巢投掷) {
      const 投 = this.状态.鸟巢投掷;
      投.经过 += 秒;
      const 比例 = Math.min(1, 投.经过 / Math.max(0.05, 投.落地秒));
      if (this.投掷蛋) {
        this.投掷蛋.position.set(
          投.起点.x + (投.落点.x - 投.起点.x) * 比例,
          投.起点.y + (投.落点.y - 投.起点.y) * 比例 + Math.sin(Math.PI * 比例) * 投.弧高,
          投.起点.z + (投.落点.z - 投.起点.z) * 比例
        );
        this.投掷蛋.rotation.x += 秒 * 9;
      }
      if (比例 >= 1) {
        const 车们 = (globalThis.__game?.trafficSystem?.cars ?? []).filter((车) => 车 && 车.placed !== false && Number.isFinite(车.x));
        const 命中 = 命中车辆(投.落点, 车们);
        if (命中 >= 0) {
          this.过场(投);
          彩蛋帮助(取文本('提示.支线.砸车'), 取文本('提示.彩蛋.说明.砸车'));
        } else {
          this.摔蛋(投.落点);
        }
        if (this.投掷蛋) {
          this.根.remove(this.投掷蛋);
          this.投掷蛋.geometry.dispose();
          this.投掷蛋 = null;
        }
        this.状态.鸟巢投掷 = null;
        this.状态.鸟巢 = '已落地';
        this.状态.鸟巢重置 = 蛋重置秒;
      }
      return;
    }
    if (this.状态.鸟巢重置 > 0) {
      this.状态.鸟巢重置 -= 秒;
      if (this.状态.鸟巢重置 <= 0) {
        this.状态.鸟巢 = '可拾取';
        if (this.鸟巢蛋) this.鸟巢蛋.visible = true;
      }
      return;
    }
    if (this.鸟巢蛋) this.鸟巢蛋.visible = this.状态.鸟巢 === '可拾取';
  }

  拾蛋() {
    this.状态.鸟巢 = 推进鸟巢(this.状态.鸟巢, '拾起');
    if (this.鸟巢蛋) this.鸟巢蛋.visible = false;
    彩蛋帮助(取文本('提示.支线.拾蛋'), 取文本('提示.彩蛋.说明.拾蛋'));
  }

  抛蛋(自己) {
    const 起点 = { x: 自己.x, y: 自己.y + 1.45, z: 自己.z };
    const 结果 = 求解抛掷({ ...起点, 朝向: 自己.朝向, 初速: 蛋抛初速米每秒, 仰角: 蛋抛仰角 }, this.地面高度(起点.x, 起点.z));
    const 蛋 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), new THREE.MeshStandardMaterial({ color: 0xe4c14a, roughness: 0.35 }));
    蛋.scale.set(1, 1.32, 1);
    蛋.position.set(起点.x, 起点.y, 起点.z);
    this.根.add(蛋);
    this.投掷蛋 = 蛋;
    this.状态.鸟巢 = 推进鸟巢(this.状态.鸟巢, '抛出');
    this.状态.鸟巢投掷 = { 起点, 落点: 结果.落点, 落地秒: 结果.落地秒, 经过: 0, 弧高: 0.9 };
  }

  摔蛋(落点) {
    const 碎 = new THREE.Group();
    const 材质 = new THREE.MeshStandardMaterial({ color: 0xe4c14a, roughness: 0.4 });
    for (let 序 = 0; 序 < 5; 序++) {
      const 片 = new THREE.Mesh(new THREE.TetrahedronGeometry(0.07 + 序 * 0.01), 材质);
      const 角 = (Math.PI * 2 * 序) / 5;
      片.position.set(落点.x + Math.sin(角) * (0.2 + 序 * 0.05), 落点.y + 0.03, 落点.z + Math.cos(角) * (0.2 + 序 * 0.05));
      碎.add(片);
    }
    this.根.add(碎);
    setTimeout(() => {
      this.根.remove(碎);
      碎.traverse((对象) => { if (对象.geometry) 对象.geometry.dispose(); });
    }, 4000);
  }

  过场(投) {
    this.过场剩余 = 过场毫秒 / 1000;
    if (this.遮罩元素) this.遮罩元素.style.opacity = '0.55';
    if (this.黑边元素) {
      for (const 条 of this.黑边元素.children) 条.style.height = '9vh';
    }
    const 相机系统 = globalThis.__game?.cameraSystem;
    if (相机系统?.震动分级) 相机系统.震动分级('撞击', 0.6);
    const 音频 = globalThis.__game?.audioSystem;
    if (音频?.emit) 音频.emit('crash', { x: 投.落点.x, y: 投.落点.y + 0.8, z: 投.落点.z }, { intensity: 0.45 });
  }

  推进过场(秒) {
    if (this.过场剩余 <= 0) return;
    this.过场剩余 -= 秒;
    if (this.过场剩余 > 0) return;
    if (this.遮罩元素) this.遮罩元素.style.opacity = '0';
    if (this.黑边元素) for (const 条 of this.黑边元素.children) 条.style.height = '0';
  }

  闪白() {
    if (!this.遮罩元素) return;
    this.遮罩元素.style.opacity = '0.9';
    setTimeout(() => { if (this.遮罩元素) this.遮罩元素.style.opacity = '0'; }, 220);
  }

  推进车库(自己, 秒) {
    if (!this.车库组) return;
    if (this.状态.撬门 === '撬开中') this.状态.撬门秒 += 秒;
    this.状态.撬门 = 推进撬门(this.状态.撬门, this.状态.撬门秒, this.状态.撬门 === '锁着' && this.状态.撬门触发 === true);
    const 开度 = 门开度(this.状态.撬门, this.状态.撬门秒);
    if (this.车库门) this.车库门.position.y = 门高米 / 2 + 开度 * (门高米 - 0.15);
    if (this.状态.撬门 === '开着' && !this.状态.进度.HADYOU) {
      const 距离 = Math.hypot(自己.x - 车库落点.x, 自己.z - 车库落点.z);
      if (距离 <= 6) this.状态.进度 = 记完成(this.状态.进度, 'HADYOU');
    }
  }

  推进神龟(自己, 秒) {
    const 显示 = 龟群显示(this.游戏分钟());
    const 距离 = Math.hypot(自己.x - 下水道落点.x, 自己.z - 下水道落点.z);
    if (this.状态.龟冷却 > 0 && 距离 <= 龟群隐匿半径米) this.状态.龟冷却 = Math.max(0, this.状态.龟冷却 - 秒);
    const 结果 = 推进龟群(this.状态.龟, { 距离, 速度: this.站定 ? 0 : 自己.速度, 冷却剩余秒: this.状态.龟冷却 });
    this.状态.龟冷却 = 结果.冷却剩余秒;
    this.状态.龟 = 结果.阶段;
    const 可见 = 显示 && this.状态.龟 !== '隐匿';
    if (this.龟群组) this.龟群组.visible = 可见;
    if (this.下水道灯) this.下水道灯.intensity = 可见 ? (this.状态.龟 === '围观' ? 2.6 : 1.5) : 0;
  }

  推进酒店(自己, 秒) {
    const 后门距离 = Math.hypot(自己.x - 酒店后门落点.x, 自己.z - 酒店后门落点.z);
    if (this.状态.室内 !== '酒店' && 后门距离 <= 1.6) this.进酒店();
    if (this.状态.室内 === '酒店' && this.酒店室内组) {
      const 中心 = this.酒店室内组.userData.中心;
      const 距门 = Math.hypot(自己.x - 中心.x, 自己.z - (中心.z + 房间深米 / 2 - 1));
      if (距门 <= 1.1) this.出酒店();
      if (this.状态.键盘.开锁 && this.保险箱门) this.保险箱门.rotation.y = Math.min(Math.PI / 2, this.保险箱门.rotation.y + 秒 * 2.2);
    }
  }

  进酒店() {
    this.站定 = null;
    if (!this.酒店室内组) return;
    const 中心 = this.酒店室内组.userData.中心;
    this.酒店室内组.visible = true;
    this.闪白();
    this.控制器?.teleportActiveTo?.(中心.x, 中心.z + 1.8, Math.PI, this.地面高度(中心.x, 中心.z + 1.8));
    this.状态.室内 = '酒店';
    this.状态.浓雾中 = true;
    彩蛋帮助(取文本('提示.支线.海雾'), 取文本('提示.彩蛋.说明.海雾'));
  }

  出酒店() {
    this.站定 = null;
    this.闪白();
    if (this.酒店室内组) this.酒店室内组.visible = false;
    this.关键盘();
    this.状态.室内 = null;
    this.状态.浓雾中 = false;
    this.控制器?.teleportActiveTo?.(酒店后门落点.x, 酒店后门落点.z + 3.4, 0, this.地面高度(酒店后门落点.x, 酒店后门落点.z + 3.4));
  }

  推进浓雾(秒) {
    if (!this.状态.浓雾中 && this.状态.浓雾秒 <= 0) return;
    this.状态.浓雾秒 = this.状态.浓雾中 ? this.状态.浓雾秒 + 秒 : Math.max(0, this.状态.浓雾秒 - 秒 * 2);
    const 雾 = this.场景.fog;
    if (!雾) return;
    雾.density = Math.max(雾.density, 浓雾密度(雾.density, this.状态.浓雾秒));
  }

  推进摊位() {
    if (!this.状态.帽 || !this.帽子) return;
    this.帽子.position.y = 1.02 + Math.sin(performance.now() / 600) * 0.03;
  }

  买帽() {
    const 判定 = 议价(this.现金(), this.状态.帽);
    if (判定 === '不够钱') {
      彩蛋帮助(取文本('提示.拍卖.亚瑟帽'), 取文本('提示.彩蛋.说明.亚瑟帽.不够钱'));
      return;
    }
    if (判定 === '已买') return;
    this.状态.帽 = true;
    this.状态.进度 = 记完成(this.状态.进度, '亚瑟帽');
    if (this.帽子) this.帽子.position.y = 1.1;
    彩蛋帮助(取文本('提示.拍卖.亚瑟帽'), 取文本('提示.彩蛋.说明.亚瑟帽.买到'));
  }

  推进狗船(自己, 秒) {
    const 在水中 = this.控制器?.activeMode === 'swim' || 是水域坐标({ x: 自己.x, y: 水面高度, z: 自己.z });
    const 离岸 = 在水中 ? 离岸距离({ x: 自己.x, z: 自己.z }) : 0;
    if (this.状态.狗 !== '未出现' && this.状态.狗 !== '已挖出') {
      this.状态.狗等待 += this.状态.狗 === '等待' ? 秒 : 0;
      this.状态.狗航行 += this.状态.狗 === '航行' ? 秒 : 0;
    }
    const 距玩家 = this.狗船组 ? Math.hypot(this.狗船组.position.x - 自己.x, this.狗船组.position.z - 自己.z) : Infinity;
    const 结果 = 推进狗船(this.状态.狗, { 离岸米: 离岸, 距玩家米: 距玩家, 等待秒: this.状态.狗等待, 航行秒: this.状态.狗航行 }, false);
    if (结果.重置) {
      this.状态.狗等待 = 0;
      this.状态.狗航行 = 0;
      if (this.狗船组) this.狗船组.visible = false;
    }
    this.状态.狗 = 结果.阶段;
    if (this.状态.狗 === '驶来' || this.状态.狗 === '等待' || this.状态.狗 === '航行') this.建或移动狗船(自己, 秒);
    if (this.状态.狗 === '到岛') this.停船上岛(自己);
    if (this.状态.狗 === '未出现' && this.狗船组) this.狗船组.visible = false;
  }

  建或移动狗船(自己, 秒) {
    if (!this.狗船组) {
      const 组 = new THREE.Group();
      组.name = '彩蛋-狗船';
      const 艇身 = 盒(1.1, 0.42, 2.6, new THREE.MeshStandardMaterial({ color: 0x1c3f6b, roughness: 0.45, metalness: 0.3 }));
      艇身.position.y = 0.18;
      组.add(艇身);
      const 艇头 = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.9, 4), new THREE.MeshStandardMaterial({ color: 0x1c3f6b, roughness: 0.45 }));
      艇头.rotation.x = -Math.PI / 2;
      艇头.rotation.y = Math.PI / 4;
      艇头.position.set(0, 0.2, 1.65);
      组.add(艇头);
      const 座 = 盒(0.72, 0.2, 0.9, 深钢材质);
      座.position.set(0, 0.46, -0.55);
      组.add(座);
      const 把手 = 盒(0.66, 0.06, 0.06, 深钢材质);
      把手.position.set(0, 0.76, 0.42);
      组.add(把手);
      const 狗身 = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), new THREE.MeshStandardMaterial({ color: 0x8d6a44, roughness: 0.85 }));
      狗身.scale.set(1, 1.1, 1.25);
      狗身.position.set(0, 0.82, 0.05);
      组.add(狗身);
      const 狗头 = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), new THREE.MeshStandardMaterial({ color: 0x9a7549, roughness: 0.85 }));
      狗头.position.set(0, 1.06, 0.28);
      组.add(狗头);
      const 护目镜 = 盒(0.28, 0.09, 0.08, new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.25, metalness: 0.6 }));
      护目镜.position.set(0, 1.1, 0.42);
      组.add(护目镜);
      for (const 侧 of [-1, 1]) {
        const 耳 = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 6), new THREE.MeshStandardMaterial({ color: 0x7d5c3a, roughness: 0.85 }));
        耳.position.set(侧 * 0.11, 1.2, 0.24);
        组.add(耳);
      }
      const 尾 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.4, 6), new THREE.MeshStandardMaterial({ color: 0x8d6a44, roughness: 0.85 }));
      尾.rotation.x = -0.9;
      尾.position.set(0, 0.9, -0.28);
      组.add(尾);
      this.场景.add(组);
      this.狗船组 = 组;
      const 起点x = 自己.x + Math.sin(自己.朝向) * 40;
      const 起点z = 自己.z + Math.cos(自己.朝向) * 40;
      组.position.set(起点x, 水面高度 + 0.05, 起点z);
    }
    const 组 = this.狗船组;
    组.visible = true;
    const 目标x = 自己.x + Math.sin(自己.朝向) * 3.6;
    const 目标z = 自己.z + Math.cos(自己.朝向) * 3.6;
    const 甲 = 组.position;
    const 距 = Math.hypot(目标x - 甲.x, 目标z - 甲.z);
    if (this.状态.狗 === '驶来' && 距 > 0.4) {
      const 步 = Math.min(距, 狗船速度米每秒 * 秒);
      甲.x += ((目标x - 甲.x) / 距) * 步;
      甲.z += ((目标z - 甲.z) / 距) * 步;
      组.rotation.y = Math.atan2(目标x - 甲.x, 目标z - 甲.z);
    }
    if (this.状态.狗 === '航行') {
      const 方向 = this.找岸方向(甲.x, 甲.z);
      const 步 = 狗船速度米每秒 * 秒;
      甲.x += 方向.x * 步;
      甲.z += 方向.z * 步;
      组.rotation.y = Math.atan2(方向.x, 方向.z);
      this.控制器?.teleportActiveTo?.(甲.x, 甲.z, 组.rotation.y, 水面高度 + 0.4);
    }
    甲.y = 水面高度 + 0.05 + Math.sin(performance.now() / 500) * 0.05;
  }

  找岸方向(x, z) {
    let 最佳 = { x: 0, z: 1 };
    let 最短 = Infinity;
    for (let 序 = 0; 序 < 16; 序++) {
      const 角 = (Math.PI * 2 * 序) / 16;
      const 方向 = { x: Math.sin(角), z: Math.cos(角) };
      for (let 米 = 20; 米 <= 320; 米 += 20) {
        if (是可行走陆地({ x: x + 方向.x * 米, z: z + 方向.z * 米 })) {
          if (米 < 最短) {
            最短 = 米;
            最佳 = 方向;
          }
          break;
        }
      }
    }
    return 最佳;
  }

  停船上岛(自己) {
    if (this.状态.狗 === '到岛' && 自己 && this.状态.已停靠 !== true) {
      this.站定 = null;
      this.状态.已停靠 = true;
      const 甲 = this.狗船组?.position;
      if (甲) {
        const 方向 = this.找岸方向(甲.x, 甲.z);
        let 岸 = { x: 甲.x, z: 甲.z };
        for (let 米 = 10; 米 <= 320; 米 += 10) {
          const 采样 = { x: 甲.x + 方向.x * 米, z: 甲.z + 方向.z * 米 };
          if (是可行走陆地(采样)) {
            岸 = 采样;
            break;
          }
        }
        this.控制器?.teleportActiveTo?.(岸.x, 岸.z, Math.atan2(方向.x, 方向.z), this.地面高度(岸.x, 岸.z));
        if (!this.现金箱) {
          const 箱体 = 盒(0.9, 0.55, 0.6, new THREE.MeshStandardMaterial({ color: 0x6b4a24, roughness: 0.8 }));
          箱体.position.set(岸.x + 方向.x * 2.2, this.地面高度(岸.x, 岸.z) + 0.28, 岸.z + 方向.z * 2.2);
          this.根.add(箱体);
          this.现金箱 = 箱体;
        }
      }
    }
    if (this.状态.狗 === '到岛' && this.现金箱 && this.状态.进度.摩托艇狗 === false) {
      const 距 = Math.hypot(自己.x - this.现金箱.position.x, 自己.z - this.现金箱.position.z);
      if (距 <= 2.4) {
        this.状态.进度 = 记完成(this.状态.进度, '摩托艇狗');
        彩蛋帮助(取文本('提示.拍卖.狗岛'), 取文本('提示.彩蛋.说明.狗岛'));
      }
    }
  }

  上船() {
    this.站定 = null;
    this.状态.狗 = '航行';
    this.状态.狗航行 = 0;
    彩蛋帮助(取文本('提示.支线.摩托艇狗'), 取文本('提示.彩蛋.说明.摩托艇狗'));
    const 音频 = globalThis.__game?.audioSystem;
    if (音频?.emit && this.狗船组) 音频.emit('honk', { x: this.狗船组.position.x, y: this.狗船组.position.y, z: this.狗船组.position.z });
  }

  挑选目标(自己) {
    if (this.键盘元素) {
      this.隐藏提示();
      this.目标 = null;
      return;
    }
    const 候选 = [];
    const 现时 = performance.now();
    if (现时 - this.上次交互 < 200) return;
    const 鸟巢距 = Math.hypot(自己.x - 鸟巢落点.x, 自己.z - 鸟巢落点.z);
    if (鸟巢距 <= 3.4 && Math.abs(自己.y - (this.地面高度(鸟巢落点.x, 鸟巢落点.z) + 1.2)) <= 2.6) {
      if (this.状态.鸟巢 === '可拾取') 候选.push({ 编号: '字面蛋', 距离: 鸟巢距, 文本: `${取文本('地标.塔顶.鸟巢')} · [E]`, 处理: () => this.拾蛋() });
      else if (this.状态.鸟巢 === '已持蛋') 候选.push({ 编号: '字面蛋', 距离: 鸟巢距, 文本: `${取文本('提示.支线.抛蛋')} · [E]`, 处理: () => this.抛蛋(自己) });
    }
    for (const 站 of 变电站台) {
      const 距 = Math.hypot(自己.x - 站.x, 自己.z - 站.z);
      if (距 > 4) continue;
      if (this.状态.拼码.已拨.includes(站.站号) || this.状态.拼码.完成) continue;
      候选.push({ 编号: '传送门2002', 距离: 距, 文本: `${取文本('提示.支线.变电站')} · LPL ${站.站号} · [E]`, 处理: () => this.拨站(站.站号) });
    }
    const 车库距 = Math.hypot(自己.x - 车库落点.x, 自己.z - 车库落点.z);
    if (车库距 <= 3.5 && this.状态.撬门 === '锁着') {
      候选.push({ 编号: 'HADYOU', 距离: 车库距, 文本: `${取文本('提示.支线.绿车')} · [E]`, 处理: () => this.撬车库() });
    }
    if (this.状态.室内 === '酒店' && this.状态.键盘.开锁 === false) {
      const 中心 = this.酒店室内组?.userData?.中心;
      if (中心) {
        const 距箱 = Math.hypot(自己.x - (中心.x - 2.6), 自己.z - (中心.z - 房间深米 / 2 + 1.1));
        if (距箱 <= 2) 候选.push({ 编号: '寂静岭酒店', 距离: 距箱, 文本: `${取文本('提示.密码键盘.确认')} · [E]`, 处理: () => this.开键盘() });
      }
    }
    const 摊距 = Math.hypot(自己.x - 旧货摊落点.x, 自己.z - 旧货摊落点.z);
    if (摊距 <= 3.2 && !this.状态.帽) {
      候选.push({ 编号: '亚瑟帽', 距离: 摊距, 文本: `${取文本('提示.拍卖.亚瑟帽')} · [E]`, 处理: () => this.买帽() });
    }
    if (this.状态.狗 === '等待' && this.狗船组) {
      const 距 = Math.hypot(自己.x - this.狗船组.position.x, 自己.z - this.狗船组.position.z);
      if (距 <= 7) 候选.push({ 编号: '摩托艇狗', 距离: 距, 文本: `${取文本('提示.支线.摩托艇狗')} · [E]`, 处理: () => this.上船() });
    }
    if (候选.length === 0) {
      this.目标 = null;
      this.隐藏提示();
      return;
    }
    候选.sort((甲, 乙) => 甲.距离 - 乙.距离);
    this.目标 = 候选[0];
    this.显示提示(候选[0].文本);
  }

  拨站(站号) {
    const 结果 = 拨闸(this.状态.拼码, 站号);
    this.状态.拼码 = 结果.状态;
    if (结果.重置) {
      彩蛋帮助(取文本('提示.支线.线圈'), 取文本('提示.彩蛋.说明.线圈.重置'));
      return;
    }
    if (结果.接受) 彩蛋帮助(取文本('提示.支线.变电站'), 取文本('提示.彩蛋.说明.变电站.接受'));
    if (结果.状态.完成) 彩蛋帮助(取文本('提示.支线.线圈'), 取文本('提示.彩蛋.说明.线圈.完成'));
  }

  撬车库() {
    this.状态.撬门触发 = true;
    this.状态.撬门秒 = 0;
    彩蛋帮助(取文本('提示.支线.绿车'), 取文本('提示.彩蛋.说明.绿车'));
  }

  状态快照() {
    return {
      进度: { ...this.状态.进度 },
      完成数: 完成数(this.状态.进度),
      拼码: { 已拨: [...this.状态.拼码.已拨], 完成: this.状态.拼码.完成 },
      鸟巢: this.状态.鸟巢,
      撬门: this.状态.撬门,
      龟: this.状态.龟,
      键盘: { ...this.状态.键盘 },
      帽: this.状态.帽,
      狗: this.状态.狗,
      室内: this.状态.室内,
      浓雾: this.状态.浓雾中
    };
  }

  校验接口() {
    return {
      状态: () => this.状态快照(),
      变电站数: 变电站台.length,
      变电站: 变电站台.map((站) => ({ 站号: 站.站号, x: 站.x, z: 站.z, 字母: 站.字母 })),
      反应堆: { ...反应堆落点 },
      站定: (x, z, 朝向 = 0) => {
        this.站定 = { x: 有限值(x), z: 有限值(z), 朝向: 有限值(朝向) };
        this.控制器?.teleportActiveTo?.(this.站定.x, this.站定.z, this.站定.朝向);
        return { x: this.站定.x, z: this.站定.z };
      },
      解除站定: () => { this.站定 = null; return true; },
      离岸: (x, z) => 离岸距离({ x: 有限值(x), z: 有限值(z) }),
      狗船位置: () => (this.狗船组 ? { x: this.狗船组.position.x, y: this.狗船组.position.y, z: this.狗船组.position.z } : null),
      现金箱位置: () => (this.现金箱 ? { x: this.现金箱.position.x, z: this.现金箱.position.z } : null),
      飞往彩蛋: (编号) => {
        const 落点 = 取彩蛋落点(编号);
        const 控制器 = this.控制器;
        const y = this.地面高度(落点.x, 落点.z);
        控制器?.teleportActiveTo?.(落点.x + 2.2, 落点.z + 2.2, 0, y);
        return { x: 落点.x + 2.2, z: 落点.z + 2.2, y };
      },
      拨闸: (站号) => { this.拨站(站号); return this.状态快照(); },
      拾蛋: () => { this.拾蛋(); return this.状态快照(); },
      抛蛋: () => { const 自己 = this.自己(); if (自己) this.抛蛋(自己); return this.状态快照(); },
      撬门: () => { this.撬车库(); return this.状态快照(); },
      按键盘: (键) => { this.按键盘(String(键)); return this.状态快照(); },
      买帽: () => { this.买帽(); return this.状态快照(); },
      上船: () => { this.上船(); return this.状态快照(); },
      设游戏分钟: (分钟) => {
        this.分钟覆盖 = 归一游戏分钟(有限值(分钟));
        globalThis.__leonidaGameMinute = this.分钟覆盖;
        return this.状态快照();
      },
      清除分钟覆盖: () => { this.分钟覆盖 = null; return this.状态快照(); },
      生成狗船: () => {
        const 自己 = this.自己();
        if (!自己) return null;
        this.状态.狗 = '驶来';
        this.状态.狗等待 = 0;
        this.状态.狗航行 = 0;
        this.建或移动狗船(自己, 0);
        return this.状态快照();
      },
      鸟巢蛋: () => 鸟巢落点,
      保险箱码位数
    };
  }
}

function 拟键样式(钮) {
  Object.assign(钮.style, {
    height: '46px',
    borderRadius: '8px',
    border: '1px solid var(--外观-线-38)',
    background: 'var(--外观-悬停底)',
    color: 'var(--外观-字-44)',
    font: '600 15px/1 "Noto Sans SC", sans-serif',
    cursor: 'pointer'
  });
}
