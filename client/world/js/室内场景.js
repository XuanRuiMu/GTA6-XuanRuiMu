import * as THREE from 'three/webgpu';
import { 取文本 } from '../../locales/index.js';
import {
  房间内净半宽,
  房间内净半深,
  房间墙厚,
  房间门宽,
  房间门高,
  房间旋转,
  房间中心,
  出生位置,
  出口位置,
  门口判定距离,
  世界位置转局部
} from '../../../shared/domain/室内场所.js';
import {
  构件收集器,
  创建材质库,
  创建电视材质,
  创建招牌,
  创建陈设,
  创建吊灯,
  布局地板键,
  设定房间贴图密度,
  色温转色
} from './室内陈设.js';
import { 添加光饰 } from './室内光饰.js';
import { 取照度预算 } from '../../../shared/domain/室内照度.js';

export const 室内基准高度 = -120;
export const 一体地面高度 = 0.22;
const 门扇开启角 = -1.62;
const 门扇感应距离 = 3.2;

export function 创建室内(场景, 规格, 选项 = {}) {
  const 一体 = 选项.一体 === true;
  const 地面Y = Number.isFinite(选项.地面Y) ? 选项.地面Y : 室内基准高度;
  const 组 = new THREE.Group();
  组.name = `室内空间:${规格.id}`;
  const 中心 = 房间中心(规格);
  组.position.set(中心.x, 地面Y, 中心.z);
  组.rotation.y = 房间旋转(规格);
  组.matrixAutoUpdate = false;

  const 材质库 = 创建材质库(规格.布局);
  设定房间贴图密度(材质库, 规格.房间);
  const 电视材质 = 规格.陈设.some((项) => 项.种类 === '电视') ? 创建电视材质(材质库) : null;
  const 房间材质 = 电视材质 ? { ...材质库, 屏幕: 电视材质 } : 材质库;
  const 收集器 = new 构件收集器();
  const 半宽 = 房间内净半宽(规格.房间);
  const 半深 = 房间内净半深(规格.房间);
  const 层高 = 规格.房间.层高;
  const 地板材质 = 布局地板键(规格.布局);
  const 门宽 = Math.max(1.2, Math.min(房间门宽, 规格.房间.宽 - 2.4));

  收集器.盒(地板材质, 规格.房间.宽, 房间墙厚, 规格.房间.深, 0, -房间墙厚 / 2, 0);
  收集器.盒('天花', 规格.房间.宽, 房间墙厚, 规格.房间.深, 0, 层高 + 房间墙厚 / 2, 0);
  收集器.盒('墙', 规格.房间.宽, 层高, 房间墙厚, 0, 层高 / 2, 半深 + 房间墙厚 / 2);
  收集器.盒('墙', 房间墙厚, 层高, 规格.房间.深, -半宽 - 房间墙厚 / 2, 层高 / 2, 0);
  收集器.盒('墙', 房间墙厚, 层高, 规格.房间.深, 半宽 + 房间墙厚 / 2, 层高 / 2, 0);
  构建门墙(收集器, { 宽: 规格.房间.宽, 半深, 层高, 门宽, 一体 });

  for (const 侧 of [-1, 1]) {
    收集器.盒('深木', 规格.房间.宽, 0.09, 0.06, 0, 0.045, 侧 * (半深 - 0.03));
    收集器.盒('深木', 0.06, 0.09, 规格.房间.深, 侧 * (半宽 - 0.03), 0.045, 0);
  }

  if (!一体) {
    收集器.盒('金属', 门宽 + 0.32, 房间门高 + 0.18, 0.1, 0, (房间门高 + 0.18) / 2, -半深 + 0.05);
    收集器.盒('玻璃', 门宽 - 0.3, 房间门高 - 0.75, 0.06, 0, 房间门高 * 0.62, -半深 + 0.2);
    收集器.盒('金属', 0.08, 0.36, 0.16, 门宽 / 2 - 0.24, 1.05, -半深 + 0.24);
  }
  收集器.盒('金属', 0.09, 房间门高, 0.26, -门宽 / 2 - 0.04, 房间门高 / 2, -半深 + 0.12);
  收集器.盒('金属', 0.09, 房间门高, 0.26, 门宽 / 2 + 0.04, 房间门高 / 2, -半深 + 0.12);
  收集器.盒('深木', 门宽, 0.06, 1.1, 0, 0.03, -半深 + 0.6);

  const 预算 = 取照度预算({ 布局: 规格.布局, 用途: 规格.用途 });
  const 灯具 = 创建陈设(规格, 收集器).光源;
  创建吊灯(规格, 收集器, 灯具);
  const 主灯全 = 灯具.map((灯) => ({ ...灯, 强度: 灯.强度 * 预算.主光倍率, 距离: Math.max(9, 规格.房间.宽 * 0.9) }));
  const 额外灯数 = (预算.顶部面光 ? 1 : 0) + 预算.重点光.length;
  const 主灯 = 主灯全.length + 额外灯数 > 4 ? 主灯全.slice(0, Math.max(1, 4 - 额外灯数)) : 主灯全;
  const 光源 = [
    ...主灯,
    ...(预算.顶部面光
      ? [{
        x: 0,
        y: 层高 - 0.55,
        z: 0,
        色: 色温转色(预算.顶部面光.色温),
        强度: 预算.顶部面光.强度,
        距离: 预算.顶部面光.半径米 * 2
      }]
      : []),
    ...预算.重点光.map((灯) => ({
      x: Math.max(-半宽 * 0.85, Math.min(半宽 * 0.85, 灯.x)),
      y: Math.min(层高 - 0.4, 2.5),
      z: Math.max(-半深 * 0.85, Math.min(半深 * 0.85, 灯.z)),
      色: 色温转色(灯.色温),
      强度: 灯.强度,
      距离: 灯.半径米
    }))
  ];
  添加光饰(规格, 收集器, 预算.自发光);

  const { 组: 构件组, 网格表 } = 收集器.完成(房间材质);
  组.add(构件组);

  const 门扇 = 创建门扇(材质库, 门宽);
  组.add(门扇.枢轴);

  const 出口招牌 = 创建招牌(取文本('室内.出口'), { 宽: 1.5, 高: 0.38, 底色: '#101a12', 字色: '#8ef0a8' });
  出口招牌.position.set(0, 房间门高 + 0.34, -半深 + 0.16);
  出口招牌.updateMatrix();
  组.add(出口招牌);

  const 地面标识 = new THREE.Mesh(
    new THREE.PlaneGeometry(门宽 + 0.2, 1.0),
    new THREE.MeshStandardMaterial({ color: 0x2b3a2e, roughness: 0.92, emissive: 0x1d3b26, emissiveIntensity: 0.5 })
  );
  地面标识.name = '室内出口地面标识';
  地面标识.rotation.x = -Math.PI / 2;
  地面标识.position.set(0, 0.012, -半深 + 1.1);
  地面标识.updateMatrix();
  组.add(地面标识);

  组.updateMatrix();
  组.updateMatrixWorld(true);
  场景.add(组);

  let 已销毁 = false;
  let 开启进度 = 0;
  let 电视开着 = false;
  const 电视灯 = new THREE.PointLight(0x9fc4ff, 0, Math.max(3.4, 规格.房间.宽 * 0.55), 2);
  电视灯.castShadow = false;
  电视灯.position.set(0, 0, 0);
  组.add(电视灯);
  const 出生 = 出生位置(规格);
  const 出口 = 出口位置(规格);

  return {
    规格,
    组,
    一体,
    预算,
    光源,
    地面Y,
    出生,
    出口,
    门宽,
    障碍: 规格.障碍,
    半宽,
    半深,
    层高,
    门口判定距离,
    网格数: 网格表.length + 3,
    更新(dt, 玩家世界位) {
      if (!玩家世界位) return;
      const 局部 = 世界位置转局部(规格, 玩家世界位.x, 玩家世界位.z);
      const 距门 = Math.hypot(局部.x, 局部.z + 半深);
      const 目标 = 距门 < 门扇感应距离 ? 1 : 0;
      const 步 = Math.max(0, Math.min(1, Math.abs(dt) * 4.2));
      if (开启进度 < 目标) 开启进度 = Math.min(目标, 开启进度 + 步);
      else if (开启进度 > 目标) 开启进度 = Math.max(目标, 开启进度 - 步);
      门扇.枢轴.rotation.y = 门扇开启角 * 开启进度;
      门扇.枢轴.updateMatrix();
    },
    切换电视() {
      if (!电视材质) return false;
      电视开着 = !电视开着;
      电视材质.emissiveIntensity = 电视开着 ? 1.5 : 0.35;
      电视材质.emissive.setHex(电视开着 ? 0x6d9fd8 : 0x1b2b3a);
      电视灯.intensity = 电视开着 ? 5.5 : 0;
      return 电视开着;
    },
    有电视: Boolean(电视材质),
    电视开着() {
      return 电视开着;
    },
    销毁() {
      if (已销毁) return;
      已销毁 = true;
      场景.remove(组);
      组.traverse((对象) => {
        if (对象.isMesh) 对象.geometry?.dispose?.();
      });
      电视材质?.dispose?.();
    }
  };
}

function 构建门墙(收集器, 参数) {
  const { 宽, 半深, 层高, 门宽, 一体 } = 参数;
  if (!一体) {
    收集器.盒('墙', 宽, 层高, 房间墙厚, 0, 层高 / 2, -半深 - 房间墙厚 / 2);
    return;
  }
  const 内缩 = 0.03;
  const 厚 = 0.06;
  const 边宽 = Math.max(0.05, (宽 - 门宽) / 2);
  收集器.盒('墙', 边宽, 层高, 厚, -(门宽 / 2 + 边宽 / 2), 层高 / 2, -半深 + 内缩);
  收集器.盒('墙', 边宽, 层高, 厚, 门宽 / 2 + 边宽 / 2, 层高 / 2, -半深 + 内缩);
  收集器.盒('墙', 门宽, Math.max(0.02, 层高 - 房间门高), 厚, 0, (房间门高 + 层高) / 2, -半深 + 内缩);
}

function 创建门扇(材质库, 门宽) {
  const 枢轴 = new THREE.Group();
  枢轴.name = '室内门扇';
  枢轴.position.set(-门宽 / 2, 0, -0.06);
  const 扇宽 = Math.max(0.5, 门宽 - 0.06);
  const 网格 = new THREE.Mesh(new THREE.BoxGeometry(扇宽, 房间门高 - 0.04, 0.05), 材质库.门板 ?? 材质库.深木);
  网格.name = '室内门扇网格';
  网格.position.set(扇宽 / 2, (房间门高 - 0.04) / 2, 0);
  网格.castShadow = false;
  网格.receiveShadow = true;
  枢轴.add(网格);
  const 把手 = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), 材质库.金属);
  把手.position.set(扇宽 - 0.12, 1.02, 0.05);
  枢轴.add(把手);
  枢轴.matrixAutoUpdate = true;
  return { 枢轴, 网格 };
}
