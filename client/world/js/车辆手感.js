import * as THREE from 'three/webgpu';
import {
  初始姿态, 步进姿态, 翻覆锁定速度, 是否朝天, 扶正进度, 扶正插值, 判定姿态状态, 扶正动画毫秒, 扶正需要毫秒
} from './车辆姿态.js';
import { 空车况, 判定部位, 施加损伤, 触发项, 操控修正, 部件读数 } from './车辆损伤.js';
import {
  取抓地参数, 结算过弯, 夹操控姿态, 侧向撞击横滚, 落地横滚, 推进冲击余量, 冲击可翻覆
} from '../../../shared/domain/手感参数.js';
import { 取文本 } from '../../locales/index.js';
import { 键显示 } from '../../input/绑定.js';
import { 性能增量 } from '../../../shared/domain/载具改装.js';
import { 取车辆参数按车型, 估算极速 } from '../../../shared/domain/车辆驱动模型.js';
import { 记录静默异常 } from '../../../shared/domain/静默异常.js';

const 扶正键名 = () => {
  try {
    return 键显示('扶正');
  } catch {
    return '';
  }
};

const 碎片重力 = 9.8;
const 碎片落地高度 = -0.9;
const 打滑播报间隔秒 = 0.12;
const 滑移读数基准 = 1.1;

export function 取改装倍率(改装 = {}) {
  const 增 = 性能增量(改装);
  return Object.freeze({
    极速: 1 + 增.极速,
    加速度: 1 + 增.加速度,
    制动距离: 1 - 增.制动,
    抓地: 1 + 增.抓地,
    耐久: 1 + 增.耐久
  });
}

export function 取车辆极速(车型, 改装 = {}) {
  return 估算极速(取车辆参数按车型(车型), 取改装倍率(改装));
}

export function 创建车辆手感(选项 = {}) {
  const 控制 = 选项.控制 ?? null;
  const 窗口 = 选项.窗口 ?? (typeof window !== 'undefined' ? window : null);
  let 姿态 = { ...初始姿态 };
  let 车况 = { ...空车况 };
  const 已触发 = new Set();
  let 碎片 = [];
  let 损件组 = null;
  let 扶正按住 = false;
  let 扶正按住秒 = 0;
  let 扶正播放秒 = 0;
  let 扶正中 = false;
  let 碰撞数 = 0;
  let 提示文本 = '';
  let 冲击余量 = 0;
  let 冲击来源 = null;
  let 播报冷却秒 = 0;
  let 最近过弯 = null;
  let 上帧状态 = '正常';
  let 车型缓存 = null;
  let 引擎抖动 = 0;
  let 最近操控 = { 速度上限比例: 1, 加速度比例: 1, 抓地比例: 1, 制动比例: 1, 偏航: 0, 转向比例: 1 };
  let 参数缓存 = null;
  const 输出 = {
    姿态,
    速度锁定: null,
    速度上限比例: 1,
    偏航修正: 0,
    打滑: 0,
    朝天: false,
    翻覆: false,
    提示: ''
  };

  function 派发(名字, 明细) {
    窗口?.dispatchEvent?.(new CustomEvent(名字, { detail: 明细 }));
  }

  function 派发提示(文本) {
    if (文本 === 提示文本) return;
    提示文本 = 文本;
    输出.提示 = 文本;
    派发('leonida:world-hint', { 文本 });
  }

  function 参数(型号) {
    if (型号 !== 车型缓存) {
      车型缓存 = 型号;
      参数缓存 = 取车辆参数按车型(型号);
    }
    return 参数缓存;
  }

  function 过弯需求读数() {
    try {
      if (控制 && typeof 控制.车辆过弯需求 === 'function') return Number(控制.车辆过弯需求()) || 0;
    } catch (错误) { 记录静默异常('车辆', '过弯需求读取失败', 错误, { 频控: 300 }); }
    return 0;
  }

  function 打滑读数(读数, 参) {
    if (!读数) return 0;
    const 峰角 = Math.max(1e-3, Number(参.轮胎后.峰值滑移角) || 0.14);
    const 峰滑 = Math.max(1e-3, Number(参.轮胎后.峰值滑移率) || 0.12);
    const 角比 = Math.abs(Number(读数.后侧偏角) || 0) / 峰角;
    const 滑比 = Math.abs(Number(读数.后滑移率) || 0) / 峰滑;
    const 角强度 = 角比 > 1 ? Math.min(1, 0.35 + (角比 - 1) * 0.5) : 0;
    const 滑强度 = 滑比 > 滑移读数基准 ? Math.min(1, (滑比 - 滑移读数基准) / 1.5) : 0;
    const 强度 = Math.max(角强度, 滑强度);
    return 读数.漂移 ? Math.max(0.35, 强度) : 强度;
  }

  function 同步损件(实体) {
    for (const 项 of 触发项(车况)) {
      if (已触发.has(项)) continue;
      已触发.add(项);
      生成损件(实体, 项);
      派发提示(取文本('车辆.损坏提示').replace('{部位}', 取文本(`车辆.部位.${项}`)));
    }
  }

  function 生成损件(实体, 项) {
    const 根 = 实体 && 实体.mesh;
    if (!根) return;
    if (!损件组) {
      损件组 = new THREE.Group();
      损件组.name = '车辆损件';
      损件组.position.set(0, 0.85, 0);
      根.add(损件组);
    }
    if (项 === '玻璃') {
      const 裂纹 = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.62), new THREE.MeshBasicMaterial({ color: 0xdfefff, transparent: true, opacity: 0.34, side: THREE.DoubleSide }));
      裂纹.rotation.x = -1.15;
      裂纹.position.set(0, 0.42, 0.35);
      损件组.add(裂纹);
      for (let 序 = 0; 序 < 9; 序++) {
        const 片 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.02, 0.09), new THREE.MeshBasicMaterial({ color: 0xcfe6ff, transparent: true, opacity: 0.85 }));
        片.position.set((Math.random() - 0.5) * 1.2, 0.4, 0.3 + (Math.random() - 0.5) * 0.5);
        损件组.add(片);
        碎片.push({ 网格: 片, 速度Y: -1.6 - Math.random(), 旋转: (Math.random() - 0.5) * 9, 寿命: 1.8 });
      }
    }
    if (项 === '保险杠') {
      const 杠 = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.24, 0.18), new THREE.MeshBasicMaterial({ color: 0x2b3138 }));
      杠.position.set(0, -0.15, 1.16);
      杠.rotation.x = 0.45;
      损件组.add(杠);
      碎片.push({ 网格: 杠, 速度Y: -2.4, 旋转: 1.6, 寿命: 3.5 });
    }
    if (项 === '车门') {
      for (const 侧 of [-1, 1]) {
        const 门 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 1.1), new THREE.MeshBasicMaterial({ color: 0x8b1f2a }));
        门.position.set(侧 * 0.92, -0.08, 0.02);
        门.rotation.z = 侧 * 0.22;
        损件组.add(门);
      }
    }
    if (项 === '引擎盖') {
      const 盖 = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.05, 1.0), new THREE.MeshBasicMaterial({ color: 0x1f242a }));
      盖.position.set(0, 0.36, 0.95);
      盖.rotation.x = -0.62;
      损件组.add(盖);
    }
    if (项 === '轮胎' && Array.isArray(实体.wheels)) {
      for (const 轮 of 实体.wheels) if (轮 && 轮.tyre) 轮.tyre.scale.y = 0.55;
    }
  }

  function 处理碰撞(实体, 影响) {
    if (!实体 || !影响) return;
    碰撞数 += 1;
    const 速度 = Number(影响.speed) || 0;
    if (速度 < 4) return;
    const 抓地 = 取抓地参数(实体.车辆型号);
    const 朝向 = Number(实体.heading) || 0;
    const 前向 = Math.sin(朝向);
    const 右向 = Math.cos(朝向);
    const 法线前 = -(Number(影响.nx) * 前向 + Number(影响.nz) * 右向);
    const 法线侧 = -(Number(影响.nx) * 右向 - Number(影响.nz) * 前向);
    const 已朝天 = 姿态.状态 === '翻覆' && 是否朝天(姿态.横滚, 姿态.俯仰);
    const 部位 = 判定部位(法线前, 法线侧, 已朝天);
    车况 = 施加损伤(车况, 部位, 速度);
    const 撞击横滚 = 侧向撞击横滚(速度, 抓地);
    if (撞击横滚 > 0) {
      冲击余量 = 抓地.冲击窗口秒;
      冲击来源 = '撞击';
    }
    if (部位 === '左' || 部位 === '右') {
      姿态 = { ...姿态, 横滚速度: 姿态.横滚速度 + (法线侧 >= 0 ? 1 : -1) * 撞击横滚, 状态: 判定姿态状态(姿态.横滚, 姿态.俯仰) };
    } else if (部位 === '顶') {
      姿态 = { ...姿态, 俯仰速度: 姿态.俯仰速度 + 速度 * 0.04, 状态: 判定姿态状态(姿态.横滚, 姿态.俯仰) };
    } else {
      姿态 = { ...姿态, 俯仰速度: 姿态.俯仰速度 - (法线前 >= 0 ? 1 : -1) * 速度 * 0.03, 状态: 判定姿态状态(姿态.横滚, 姿态.俯仰) };
    }
    同步损件(实体);
    派发('leonida:vehicle-impact', {
      速度,
      部位,
      撞击侧: 法线侧 >= 0 ? '左' : '右',
      x: 实体 && 实体.position ? Number(实体.position.x) || 0 : 0,
      z: 实体 && 实体.position ? Number(实体.position.z) || 0 : 0
    });
  }

  function 更新碎片(步) {
    for (const 片 of 碎片) {
      片.寿命 -= 步;
      片.速度Y -= 碎片重力 * 步;
      片.网格.position.y += 片.速度Y * 步;
      片.网格.rotation.y += 片.旋转 * 步;
      片.网格.rotation.x += 片.旋转 * 0.6 * 步;
      if (片.网格.position.y < 碎片落地高度) {
        片.速度Y = 0;
        片.网格.position.y = 碎片落地高度;
      }
    }
    if (碎片.length > 0) 碎片 = 碎片.filter(片 => 片.寿命 > 0);
  }

  function 扶正推进(步) {
    扶正播放秒 += 步;
    const 进度 = Math.min(1, 扶正播放秒 / Math.max(1, 扶正动画毫秒 / 1000));
    const 插值 = 扶正插值(姿态, 进度);
    姿态 = { 横滚: 插值.横滚, 俯仰: 插值.俯仰, 横滚速度: 0, 俯仰速度: 0, 状态: 判定姿态状态(插值.横滚, 插值.俯仰) };
    if (进度 >= 1) {
      扶正中 = false;
      扶正播放秒 = 0;
      扶正按住 = false;
      扶正按住秒 = 0;
      姿态 = { ...初始姿态 };
      派发提示(取文本('车辆.已扶正'));
    }
  }

  function 步进(间隔秒, 实体, 遥测) {
    const 原 = Number(间隔秒);
    const 步 = Number.isFinite(原) && 原 > 0 ? Math.min(0.05, 原) : 0;
    const 读数 = 遥测 && typeof 遥测 === 'object' ? 遥测 : null;
    const 速 = 实体 ? Number(实体.speed) || 0 : 0;
    输出.速度锁定 = null;
    输出.速度上限比例 = 1;
    输出.偏航修正 = 0;
    输出.打滑 = 0;
    if (步 <= 0) {
      输出.姿态 = 姿态;
      输出.朝天 = 是否朝天(姿态.横滚, 姿态.俯仰);
      输出.翻覆 = 姿态.状态 === '翻覆';
      return 输出;
    }
    const 型号 = 实体 ? 实体.车辆型号 : null;
    const 参 = 参数(型号);
    const 抓地 = 取抓地参数(型号);
    播报冷却秒 = Math.max(0, 播报冷却秒 - 步);

    if (扶正中) {
      扶正推进(步);
    } else if (姿态.状态 === '翻覆' && 扶正按住) {
      扶正按住秒 += 步;
      const 进度 = 扶正进度(扶正按住秒 * 1000);
      派发提示(取文本('车辆.扶正中').replace('{百分比}', String(Math.round(进度 * 100))).replace('{键}', 扶正键名()));
      if (进度 >= 1) {
        扶正中 = true;
        扶正播放秒 = 0;
      }
    } else {
      扶正按住秒 = 0;
      const 过弯 = 结算过弯(过弯需求读数(), 抓地);
      最近过弯 = 过弯;
      冲击余量 = 推进冲击余量(冲击余量, 步);
      const 落地冲击 = 落地横滚(实体 ? 实体.heaveVel : 0, 抓地);
      if (落地冲击 > 0 && !冲击可翻覆(冲击余量)) {
        冲击余量 = 抓地.冲击窗口秒;
        冲击来源 = '落地';
        姿态 = { ...姿态, 横滚速度: 姿态.横滚速度 + (姿态.横滚速度 >= 0 ? 1 : -1) * 落地冲击, 状态: 判定姿态状态(姿态.横滚, 姿态.俯仰) };
      }
      const 横向加速度 = Math.max(过弯.抓地, Math.abs(读数 ? Number(读数.侧向加速度) || 0 : 0));
      姿态 = 步进姿态(姿态, {
        速度: 读数 ? Math.abs(Number(读数.速度) || 0) : Math.abs(速),
        转向率: 读数 ? Number(读数.横摆角速度) || 0 : 0,
        纵向加速度: 读数 ? Number(读数.纵向加速度) || 0 : 0,
        横向加速度,
        横滚冲击: 0,
        俯仰冲击: 0
      }, 步);
      const 夹后 = 夹操控姿态(姿态, 冲击余量, 抓地);
      姿态 = { ...夹后, 状态: 判定姿态状态(夹后.横滚, 夹后.俯仰) };
      输出.打滑 = 打滑读数(读数, 参);
      if (输出.打滑 > 0.05 && 播报冷却秒 <= 0) {
        播报冷却秒 = 打滑播报间隔秒;
        派发('leonida:vehicle-skid', {
          强度: 输出.打滑,
          速度: Math.abs(速),
          x: 实体 && 实体.position ? Number(实体.position.x) || 0 : 0,
          y: 实体 && 实体.position ? Number(实体.position.y) || 0 : 0,
          z: 实体 && 实体.position ? Number(实体.position.z) || 0 : 0
        });
      }
    }

    const 朝天 = 是否朝天(姿态.横滚, 姿态.俯仰);
    const 翻覆 = 姿态.状态 === '翻覆';
    if (翻覆 && 上帧状态 !== '翻覆') {
      派发('leonida:vehicle-flip', {
        来源: 冲击来源,
        冲击余量,
        朝天,
        x: 实体 && 实体.position ? Number(实体.position.x) || 0 : 0,
        z: 实体 && 实体.position ? Number(实体.position.z) || 0 : 0
      });
    }
    上帧状态 = 姿态.状态;
    const 锁定 = 翻覆锁定速度(速, 姿态, 朝天);
    if (锁定 !== 速) {
      输出.速度锁定 = 锁定;
      派发提示(取文本(朝天 ? '车辆.四轮朝天' : '车辆.翻倒').replace('{键}', 扶正键名()));
    }
    const 修正 = 操控修正(车况);
    最近操控 = 修正;
    输出.速度上限比例 = 修正.速度上限比例 * (0.88 + 0.12 * 修正.抓地比例);
    输出.偏航修正 = 修正.偏航;
    输出.磨损 = 1 - 修正.抓地比例;
    输出.打滑 = Math.min(1, 输出.打滑 * (1 + 1.1 * 输出.磨损));
    引擎抖动 = Math.min(1, 部件读数(车况).发动机 / 100) * 0.014;
    输出.姿态 = 姿态;
    输出.朝天 = 朝天;
    输出.翻覆 = 翻覆;
    更新碎片(步);
    return 输出;
  }

  function 应用渲染姿态(实体) {
    const 网格 = 实体 && 实体.mesh;
    if (!网格) return;
    const 旋转 = 网格.rotation;
    旋转.order = 'YXZ';
    旋转.z = 姿态.横滚;
    旋转.x = 姿态.俯仰 + (引擎抖动 > 0 ? Math.sin((typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.044) * 引擎抖动 : 0);
  }

  function 设置姿态(横滚, 俯仰) {
    const 滚 = Number(横滚);
    const 仰 = Number(俯仰);
    姿态 = {
      横滚: Number.isFinite(滚) ? 滚 : 0,
      俯仰: Number.isFinite(仰) ? 仰 : 0,
      横滚速度: 0,
      俯仰速度: 0,
      状态: 判定姿态状态(Number.isFinite(滚) ? 滚 : 0, Number.isFinite(仰) ? 仰 : 0)
    };
    冲击余量 = 0;
    冲击来源 = null;
    上帧状态 = 姿态.状态;
  }

  function 设置车况(下一) {
    车况 = { ...车况, ...(下一 && typeof 下一 === 'object' ? 下一 : {}) };
  }

  function 重置() {
    姿态 = { ...初始姿态 };
    冲击余量 = 0;
    冲击来源 = null;
    扶正按住 = false;
    扶正按住秒 = 0;
    扶正播放秒 = 0;
    扶正中 = false;
    播报冷却秒 = 0;
    最近过弯 = null;
    上帧状态 = '正常';
  }

  function 设置扶正按住(按下) {
    扶正按住 = 按下 === true;
    if (!扶正按住) {
      扶正按住秒 = 0;
      if (扶正中) 扶正播放秒 = 0;
    }
  }

  return {
    操控: () => 最近操控,
    步进,
    处理碰撞,
    应用渲染姿态,
    设置姿态,
    设置车况,
    设置扶正按住,
    重置,
    状态: () => ({
      姿态,
      朝天: 是否朝天(姿态.横滚, 姿态.俯仰),
      车况,
      已触发: [...已触发],
      扶正中,
      扶正按住中: 扶正按住,
      碰撞数,
      冲击余量,
      冲击来源,
      过弯: 最近过弯,
      提示: 提示文本
    }),
    损件数: () => (损件组 ? 损件组.children.length : 0),
    扶正需要: 扶正需要毫秒
  };
}
