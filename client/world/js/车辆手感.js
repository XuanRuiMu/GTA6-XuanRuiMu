import * as THREE from 'three/webgpu';
import { 初始姿态, 步进姿态, 翻覆锁定速度, 是否朝天, 扶正进度, 扶正插值, 判定姿态状态, 帧间行驶量, 扶正动画毫秒, 扶正需要毫秒 } from './车辆姿态.js';
import { 空车况, 判定部位, 施加损伤, 触发项, 操控修正 } from './车辆损伤.js';
import { 安装NPC音效反应 } from './NPC音效反应.js';
import { 安装任务演出 } from './任务演出时轴.js';
import { 取文本 } from '../../locales/index.js';
import * as 意图 from '../../input/意图.js';
import { 键显示 } from '../../input/绑定.js';

const 扶正键名 = () => 键显示('扶正');


export function 安装车辆手感() {
  const 全局 = globalThis;
  if (全局.__leonida车辆手感) return;
  if (typeof window === 'undefined' || typeof requestAnimationFrame !== 'function' || typeof document === 'undefined') return;
  let 帧 = 0;
  const 等待 = () => {
    const 游戏 = 全局.__game;
    if (游戏 && 游戏.controllerManager) { 启动(游戏); return; }
    if (++帧 > 1200) return;
    requestAnimationFrame(等待);
  };
  等待();

  function 启动(游戏) {
    const 控制 = 游戏.controllerManager;
    let 姿态 = { ...初始姿态 };
    let 车况 = { ...空车况 };
    const 已触发 = new Set();
    let 碎片 = [];
    let 损件组 = null;
    let 上一朝向 = NaN;
    let 上一位置 = { x: NaN, z: NaN };
    let 上一速度 = NaN;
    let 上一时间 = 0;
    let 扶正按住 = 0;
    let 扶正播放 = 0;
    let 扶正播放起点 = 0;
    let 扶正中 = false;
    let 碰撞数 = 0;
    let 提示文本 = '';

    let NPC反应 = null;
    try {
      NPC反应 = 安装NPC音效反应({ 音频: 游戏.audioSystem, 交通: 游戏.trafficSystem, 控制 });
      全局.__leonidaNPC反应 = NPC反应;
    } catch {}
    try {
      全局.__leonida任务演出 = 安装任务演出({ 音频: 游戏.audioSystem, 位置源: () => (当前实体()?.position ?? null) });
    } catch {}

    const 原崩溃回调 = 游戏.audioSystem && typeof 游戏.audioSystem.crash === 'function' ? 游戏.audioSystem.crash.bind(游戏.audioSystem) : null;
    if (typeof 控制.setCollisionListener === 'function') {
      控制.setCollisionListener(影响 => {
        try { 处理碰撞(影响); } catch {}
        if (原崩溃回调) 原崩溃回调(影响);
      });
    }

    function 当前实体() {
      const 实体 = typeof 控制.getActiveEntity === 'function' ? 控制.getActiveEntity() : null;
      return 实体 && 实体.mesh ? 实体 : null;
    }

    function 处理碰撞(影响) {
      const 实体 = 当前实体();
      if (!实体 || 影响.a !== 实体) return;
      碰撞数 += 1;
      const 速度 = Number(影响.speed) || 0;
      if (速度 < 4) return;
      const 朝向 = Number(实体.heading) || 0;
      const 前向 = Math.sin(朝向);
      const 右向 = Math.cos(朝向);
      const 法线前 = -(Number(影响.nx) * 前向 + Number(影响.nz) * 右向);
      const 法线侧 = -(Number(影响.nx) * 右向 - Number(影响.nz) * 前向);
      const 已朝天 = 姿态.状态 === '翻覆' && 是否朝天(姿态.横滚, 姿态.俯仰);
      const 部位 = 判定部位(法线前, 法线侧, 已朝天);
      车况 = 施加损伤(车况, 部位, 速度);
      if (部位 === '左' || 部位 === '右') 姿态 = { ...姿态, 横滚速度: 姿态.横滚速度 + (法线侧 >= 0 ? 1 : -1) * 速度 * 0.05, 状态: 判定姿态状态(姿态.横滚, 姿态.俯仰) };
      else if (部位 === '顶') 姿态 = { ...姿态, 俯仰速度: 姿态.俯仰速度 + 速度 * 0.04, 状态: 判定姿态状态(姿态.横滚, 姿态.俯仰) };
      else 姿态 = { ...姿态, 俯仰速度: 姿态.俯仰速度 - (法线前 >= 0 ? 1 : -1) * 速度 * 0.03, 状态: 判定姿态状态(姿态.横滚, 姿态.俯仰) };
      同步损件(实体);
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
      const 根 = 实体.mesh;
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

    function 派发提示(文本) {
      if (文本 === 提示文本) return;
      提示文本 = 文本;
      window.dispatchEvent(new CustomEvent('leonida:world-hint', { detail: { 文本 } }));
    }

    window.addEventListener('keydown', 事件 => {
      if (意图.是(事件, '扶正') && 姿态.状态 === '翻覆' && !扶正中 && 扶正按住 === 0) 扶正按住 = performance.now();
    });
    window.addEventListener('keyup', 事件 => {
      if (意图.是(事件, '扶正') && !扶正中) 扶正按住 = 0;
    });

    const 循环 = () => {
      requestAnimationFrame(循环);
      const 现在 = performance.now();
      const 间隔 = 上一时间 ? Math.min(0.05, (现在 - 上一时间) / 1000) : 0;
      上一时间 = 现在;
      const 实体 = 当前实体();
      if (!实体 || 控制.activeMode !== 'car') {
        姿态 = { ...初始姿态 };
        上一朝向 = NaN;
        上一速度 = NaN;
        扶正按住 = 0;
        扶正中 = false;
        return;
      }
      const 朝向 = Number(实体.heading) || 0;
      const 速度 = Number(实体.speed) || 0;
      const 位置 = 实体.position || { x: 0, z: 0 };
      const 行驶 = 帧间行驶量({ 前位置: 上一位置, 位置, 前朝向: 上一朝向, 朝向, 速度, 间隔秒: 间隔 });
      const 位移 = 行驶.位移;
      const 转向率 = 行驶.转向率;
      const 纵向加速度 = Number.isFinite(上一速度) && 间隔 > 0 ? Math.max(-12, Math.min(12, (速度 - 上一速度) / 间隔)) : 0;
      上一朝向 = 朝向;
      上一位置 = { x: 位置.x, z: 位置.z };
      上一速度 = 速度;

      if (扶正中) {
        扶正播放 += (现在 - 扶正播放起点) / 扶正动画毫秒;
        扶正播放起点 = 现在;
        const 进度 = Math.min(1, 扶正播放);
        const 插值 = 扶正插值(姿态, 进度);
        姿态 = { 横滚: 插值.横滚, 俯仰: 插值.俯仰, 横滚速度: 0, 俯仰速度: 0, 状态: 判定姿态状态(插值.横滚, 插值.俯仰) };
        if (进度 >= 1) { 扶正中 = false; 扶正播放 = 0; 扶正按住 = 0; 姿态 = { ...初始姿态 }; 派发提示(取文本('车辆.已扶正')); }
      } else if (姿态.状态 === '翻覆' && 扶正按住 > 0) {
        const 进度 = 扶正进度(现在 - 扶正按住);
        派发提示(取文本('车辆.扶正中').replace('{百分比}', String(Math.round(进度 * 100))).replace('{键}', 扶正键名()));
        if (进度 >= 1) { 扶正中 = true; 扶正播放起点 = 现在; 扶正播放 = 0; }
      } else {
        姿态 = 步进姿态(姿态, { 速度: 位移, 转向率, 纵向加速度, 横向加速度: 位移 * 转向率, 横滚冲击: 0, 俯仰冲击: 0 }, 间隔);
      }

      const 朝天 = 是否朝天(姿态.横滚, 姿态.俯仰);
      const 锁定 = 翻覆锁定速度(速度, 姿态, 朝天);
      if (锁定 !== 速度) {
        实体.speed = 锁定;
        实体.vx = 0;
        实体.vz = 0;
        派发提示(取文本(朝天 ? '车辆.四轮朝天' : '车辆.翻倒').replace('{键}', 扶正键名()));
      }
      const 修正 = 操控修正(车况);
      const 上限 = 36 * 修正.速度上限比例;
      if (Math.abs(实体.speed) > 上限) 实体.speed = Math.sign(实体.speed) * 上限;
      if (修正.偏航) 实体.heading = 朝向 + 修正.偏航 * 间隔;

      const 旋转 = 实体.mesh.rotation;
      旋转.order = 'YXZ';
      旋转.z = 姿态.横滚;
      旋转.x = 姿态.俯仰;

      if (NPC反应) { try { NPC反应.轮询(); } catch {} }
      for (const 片 of 碎片) {
        片.寿命 -= 间隔;
        片.速度Y -= 9.8 * 间隔;
        片.网格.position.y += 片.速度Y * 间隔;
        片.网格.rotation.y += 片.旋转 * 间隔;
        片.网格.rotation.x += 片.旋转 * 0.6 * 间隔;
        if (片.网格.position.y < -0.9) { 片.速度Y = 0; 片.网格.position.y = -0.9; }
      }
      碎片 = 碎片.filter(片 => 片.寿命 > 0);
    };
    requestAnimationFrame(循环);

    全局.__leonida车辆手感 = {
      状态: () => ({ 姿态, 朝天: 是否朝天(姿态.横滚, 姿态.俯仰), 车况, 已触发: [...已触发], 扶正中, 扶正按住中: 扶正按住 > 0, 碰撞数 }),
      设置车况: 下一 => { 车况 = { ...车况, ...下一 }; const 实体 = 当前实体(); if (实体) 同步损件(实体); },
      设置姿态: (横滚, 俯仰) => { 姿态 = { 横滚, 俯仰, 横滚速度: 0, 俯仰速度: 0, 状态: 判定姿态状态(横滚, 俯仰) }; },
      损件数: () => (损件组 ? 损件组.children.length : 0),
      扶正需要: 扶正需要毫秒
    };
  }
}
