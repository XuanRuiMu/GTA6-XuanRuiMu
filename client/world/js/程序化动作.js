import * as THREE from 'three/webgpu';
import { 概念车锚点, 默认站立髋高米, 取座位锚点, 规范化座位 } from '../../../shared/domain/载具锚点.js';

const 度 = Math.PI / 180;
const 坐姿髋偏移 = 概念车锚点.座位.骨盆高米 - 默认站立髋高米;
const 默认鞋底高米 = 0.1;
const 着地修正动作 = new Set(['walk', 'run', 'sprint', 'jump', 'crouch', 'draggedOut']);
const 坐姿后仰 = Math.round(概念车锚点.座位.靠背后仰弧度 / 度 * 10) / 10;
const 坐姿低头 = Math.round(概念车锚点.座位.颈部前倾弧度 / 度 * 10) / 10;
const 坐姿小腿基准 = 58;
const 坐姿脚基准 = 58;
const 收腿小腿基准 = 44;
const 收腿脚基准 = 72;
const 坐姿腿动作 = new Set(['vehicleDrive', 'vehiclePassenger', 'enterVehicle', 'exitVehicle']);
export const 座位坐姿片段 = new Map([
  ['passenger', (动作名) => `${动作名}@passenger`],
  ['left', (动作名) => `${动作名}@left`],
  ['rear', (动作名) => `${动作名}@rear`]
]);
const 坐姿动作 = new Set(['vehicleDrive', 'vehiclePassenger']);

function 座位坐姿修正项(项, 座位) {
  if (座位 === 'driver') return 项;
  const 座 = 取座位锚点(概念车锚点, 座位);
  const 骨 = 项[0], 轴 = 项[1];
  if (骨 === 'Hips' && 轴 === 高度 && 项[2] === 坐姿髋偏移) return [骨, 轴, 座.骨盆高米 - 默认站立髋高米];
  if ((骨 === 'Spine' || 骨 === 'Chest') && 轴 === 前后) return [骨, 轴, 项[2] + (坐姿后仰 - 座.靠背后仰弧度 / 度) / 2];
  if ((骨 === 'Neck' || 骨 === 'Head') && 轴 === 前后) return [骨, 轴, 项[2] + (座.颈部前倾弧度 / 度 - 坐姿低头) / 2];
  return 项;
}

export function 坐姿腿角(鞋底高) {
  const 底 = Number.isFinite(鞋底高) && 鞋底高 > 0 ? 鞋底高 : 默认鞋底高米;
  const 小腿 = Math.round(Math.max(30, Math.min(72, 49.4 + (底 - 0.09) * -388)) * 10) / 10;
  const 收腿小腿 = 小腿 - 24;
  return Object.freeze({ 小腿, 脚: 116 - 小腿, 收腿小腿, 收腿脚: 116 - 收腿小腿 });
}

function 腿角修正项(项, 腿角) {
  if (!腿角 || 项[1] !== 前后) return 项;
  const 骨 = 项[0];
  if (骨 === 'LowerLeg_L' || 骨 === 'LowerLeg_R') {
    if (项[2] === 坐姿小腿基准) return [骨, 前后, 腿角.小腿];
    if (项[2] === 收腿小腿基准) return [骨, 前后, 腿角.收腿小腿];
    return 项;
  }
  if (骨 === 'Foot_L' || 骨 === 'Foot_R') {
    if (项[2] === 坐姿脚基准) return [骨, 前后, 腿角.脚];
    if (项[2] === 收腿脚基准) return [骨, 前后, 腿角.收腿脚];
    return 项;
  }
  return 项;
}

export const 动作骨架骨名 = ['Hips', 'Spine', 'Chest', 'Neck', 'Head', 'UpperArm_L', 'LowerArm_L', 'Hand_L', 'UpperArm_R', 'LowerArm_R', 'Hand_R', 'UpperLeg_L', 'LowerLeg_L', 'Foot_L', 'UpperLeg_R', 'LowerLeg_R', 'Foot_R'];

export const 必需骨架骨名 = ['Hips', 'Head', 'UpperArm_L', 'UpperArm_R', 'UpperLeg_L', 'UpperLeg_R', 'LowerLeg_L', 'LowerLeg_R', 'LowerArm_L', 'LowerArm_R'];

const 前后 = '前后';
const 侧向 = '侧向';
const 扭转 = '扭转';
const 高度 = '高度';
const 侧移 = '侧移';
const 纵深 = '纵深';

const 位移轴 = Object.freeze({
  [高度]: Object.freeze(new THREE.Vector3(0, 1, 0)),
  [侧移]: Object.freeze(new THREE.Vector3(1, 0, 0)),
  [纵深]: Object.freeze(new THREE.Vector3(0, 0, 1))
});

const 关键 = (时刻, ...项) => ({ 时刻, 项 });
const 循环 = (...关键帧) => [...关键帧, { 时刻: 关键帧[0].时刻 === 0 ? 1 : 关键帧[关键帧.length - 1].时刻 + 1, 项: 关键帧[0].项 }];

const 镜像骨名 = (名) => 名.endsWith('_L') ? `${名.slice(0, -2)}_R` : 名.endsWith('_R') ? `${名.slice(0, -2)}_L` : 名;
const 镜像项 = (项) => {
  const 轴 = 项[1];
  const 值 = 轴 === 侧向 || 轴 === 扭转 || 轴 === 侧移 ? -项[2] : 项[2];
  return [镜像骨名(项[0]), 轴, 值];
};
const 步态循环 = (...半周期) => {
  const 全 = [];
  for (const 帧 of 半周期) 全.push(帧);
  for (const 帧 of 半周期) 全.push({ 时刻: 帧.时刻 + 0.5, 项: 帧.项.map(镜像项) });
  全.push({ 时刻: 1, 项: 半周期[0].项 });
  return 全;
};

const 走路半周期 = [
  关键(0, ['Hips', 扭转, -4], ['Hips', 高度, -0.045], ['Hips', 侧移, 0.012], ['Spine', 前后, 3], ['Spine', 扭转, 2], ['Chest', 前后, 1], ['Chest', 扭转, 5], ['Head', 扭转, -2],
    ['UpperArm_L', 前后, 24], ['LowerArm_L', 前后, -6], ['UpperArm_R', 前后, -24], ['LowerArm_R', 前后, -18],
    ['UpperLeg_L', 前后, -24], ['LowerLeg_L', 前后, 6], ['Foot_L', 前后, 17], ['UpperLeg_R', 前后, 20], ['LowerLeg_R', 前后, 12], ['Foot_R', 前后, -20.5]),
  关键(0.125, ['Hips', 扭转, -2], ['Hips', 高度, -0.003], ['Hips', 侧移, 0.018], ['Spine', 前后, 3], ['Spine', 扭转, 1], ['Chest', 前后, 1], ['Chest', 扭转, 3], ['Head', 扭转, -1],
    ['UpperArm_L', 前后, 8], ['LowerArm_L', 前后, -10], ['UpperArm_R', 前后, -8], ['LowerArm_R', 前后, -14],
    ['UpperLeg_L', 前后, -14], ['LowerLeg_L', 前后, 20], ['Foot_L', 前后, -6], ['UpperLeg_R', 前后, 10], ['LowerLeg_R', 前后, 38], ['Foot_R', 前后, 20.5]),
  关键(0.25, ['Hips', 扭转, 0], ['Hips', 高度, -0.001], ['Hips', 侧移, 0.018], ['Spine', 前后, 3], ['Spine', 扭转, 0], ['Chest', 前后, 1], ['Chest', 扭转, 0], ['Head', 扭转, 0],
    ['UpperArm_L', 前后, -4], ['LowerArm_L', 前后, -12], ['UpperArm_R', 前后, 4], ['LowerArm_R', 前后, -12],
    ['UpperLeg_L', 前后, 0], ['LowerLeg_L', 前后, 13], ['Foot_L', 前后, -13], ['UpperLeg_R', 前后, -6], ['LowerLeg_R', 前后, 46], ['Foot_R', 前后, -4.5]),
  关键(0.375, ['Hips', 扭转, 2], ['Hips', 高度, -0.015], ['Hips', 侧移, 0.008], ['Spine', 前后, 3], ['Spine', 扭转, -1], ['Chest', 前后, 1], ['Chest', 扭转, -3], ['Head', 扭转, 1],
    ['UpperArm_L', 前后, -18], ['LowerArm_L', 前后, -18], ['UpperArm_R', 前后, 18], ['LowerArm_R', 前后, -8],
    ['UpperLeg_L', 前后, 12], ['LowerLeg_L', 前后, 8], ['Foot_L', 前后, -29], ['UpperLeg_R', 前后, -18], ['LowerLeg_R', 前后, 28], ['Foot_R', 前后, -10.5])
];

const 跑步半周期 = [
  关键(0, ['Hips', 扭转, -6], ['Hips', 高度, -0.06], ['Hips', 侧移, 0.006], ['Spine', 前后, 6], ['Spine', 扭转, 2], ['Chest', 前后, 1], ['Chest', 扭转, 7], ['Head', 扭转, -3], ['Head', 前后, -2],
    ['UpperArm_L', 前后, 38], ['LowerArm_L', 前后, -58], ['UpperArm_R', 前后, -42], ['LowerArm_R', 前后, -80],
    ['UpperLeg_L', 前后, -38], ['LowerLeg_L', 前后, 24], ['Foot_L', 前后, -8], ['UpperLeg_R', 前后, 30], ['LowerLeg_R', 前后, 70], ['Foot_R', 前后, 12]),
  关键(0.125, ['Hips', 扭转, -3], ['Hips', 高度, -0.073], ['Hips', 侧移, 0.012], ['Spine', 前后, 6], ['Spine', 扭转, 1], ['Chest', 前后, 1], ['Chest', 扭转, 4], ['Head', 扭转, -2], ['Head', 前后, -2],
    ['UpperArm_L', 前后, 14], ['LowerArm_L', 前后, -68], ['UpperArm_R', 前后, -16], ['LowerArm_R', 前后, -76],
    ['UpperLeg_L', 前后, -20], ['LowerLeg_L', 前后, 52], ['Foot_L', 前后, -30], ['UpperLeg_R', 前后, 18], ['LowerLeg_R', 前后, 95], ['Foot_R', 前后, 10]),
  关键(0.25, ['Hips', 扭转, 0], ['Hips', 高度, -0.014], ['Hips', 侧移, 0.008], ['Spine', 前后, 6], ['Spine', 扭转, 0], ['Chest', 前后, 1], ['Chest', 扭转, 0], ['Head', 扭转, 0], ['Head', 前后, -2],
    ['UpperArm_L', 前后, -20], ['LowerArm_L', 前后, -80], ['UpperArm_R', 前后, 18], ['LowerArm_R', 前后, -66],
    ['UpperLeg_L', 前后, 8], ['LowerLeg_L', 前后, 22], ['Foot_L', 前后, -16], ['UpperLeg_R', 前后, -22], ['LowerLeg_R', 前后, 100], ['Foot_R', 前后, -4]),
  关键(0.375, ['Hips', 扭转, 3], ['Hips', 高度, 0.025], ['Hips', 侧移, 0], ['Spine', 前后, 6], ['Spine', 扭转, -1], ['Chest', 前后, 1], ['Chest', 扭转, -4], ['Head', 扭转, 2], ['Head', 前后, -2],
    ['UpperArm_L', 前后, -36], ['LowerArm_L', 前后, -83], ['UpperArm_R', 前后, 34], ['LowerArm_R', 前后, -60],
    ['UpperLeg_L', 前后, 32], ['LowerLeg_L', 前后, 58], ['Foot_L', 前后, 10], ['UpperLeg_R', 前后, -42], ['LowerLeg_R', 前后, 72], ['Foot_R', 前后, -8])
];

const 冲刺半周期 = [
  关键(0, ['Hips', 扭转, -8], ['Hips', 高度, -0.065], ['Hips', 侧移, 0.005], ['Spine', 前后, 11], ['Spine', 扭转, 3], ['Chest', 前后, 2], ['Chest', 扭转, 8], ['Head', 扭转, -4], ['Head', 前后, -6],
    ['UpperArm_L', 前后, 46], ['LowerArm_L', 前后, -83], ['UpperArm_R', 前后, -52], ['LowerArm_R', 前后, -90],
    ['UpperLeg_L', 前后, -46], ['LowerLeg_L', 前后, 28], ['Foot_L', 前后, -10], ['UpperLeg_R', 前后, 36], ['LowerLeg_R', 前后, 78], ['Foot_R', 前后, 14]),
  关键(0.125, ['Hips', 扭转, -4], ['Hips', 高度, -0.085], ['Hips', 侧移, 0.01], ['Spine', 前后, 11], ['Spine', 扭转, 1], ['Chest', 前后, 2], ['Chest', 扭转, 5], ['Head', 扭转, -2], ['Head', 前后, -6],
    ['UpperArm_L', 前后, 16], ['LowerArm_L', 前后, -86], ['UpperArm_R', 前后, -18], ['LowerArm_R', 前后, -88],
    ['UpperLeg_L', 前后, -24], ['LowerLeg_L', 前后, 62], ['Foot_L', 前后, -25], ['UpperLeg_R', 前后, 22], ['LowerLeg_R', 前后, 105], ['Foot_R', 前后, 12]),
  关键(0.25, ['Hips', 扭转, 0], ['Hips', 高度, -0.025], ['Hips', 侧移, 0.006], ['Spine', 前后, 11], ['Spine', 扭转, 0], ['Chest', 前后, 2], ['Chest', 扭转, 0], ['Head', 扭转, 0], ['Head', 前后, -6],
    ['UpperArm_L', 前后, -24], ['LowerArm_L', 前后, -90], ['UpperArm_R', 前后, 22], ['LowerArm_R', 前后, -84],
    ['UpperLeg_L', 前后, 12], ['LowerLeg_L', 前后, 26], ['Foot_L', 前后, -10.5], ['UpperLeg_R', 前后, -28], ['LowerLeg_R', 前后, 108], ['Foot_R', 前后, -6]),
  关键(0.375, ['Hips', 扭转, 4], ['Hips', 高度, 0.04], ['Hips', 侧移, 0], ['Spine', 前后, 11], ['Spine', 扭转, -1], ['Chest', 前后, 2], ['Chest', 扭转, -5], ['Head', 扭转, 3], ['Head', 前后, -6],
    ['UpperArm_L', 前后, -44], ['LowerArm_L', 前后, -93], ['UpperArm_R', 前后, 42], ['LowerArm_R', 前后, -83],
    ['UpperLeg_L', 前后, 40], ['LowerLeg_L', 前后, 66], ['Foot_L', 前后, 12], ['UpperLeg_R', 前后, -50], ['LowerLeg_R', 前后, 82], ['Foot_R', 前后, -10])
];

export const 程序化动作定义 = Object.freeze({
  idle: { 时长: 4, 循环: true, 关键帧: 循环(
    关键(0, ['Hips', 高度, 0], ['Hips', 侧移, 0], ['Spine', 前后, 0], ['Chest', 前后, 0], ['Head', 扭转, 0], ['Head', 前后, 0], ['UpperArm_L', 前后, 0], ['UpperArm_R', 前后, 0], ['LowerArm_L', 前后, 0], ['LowerArm_R', 前后, 0]),
    关键(0.25, ['Hips', 高度, -0.004], ['Hips', 侧移, 0.006], ['Spine', 前后, 1.5], ['Chest', 前后, -1], ['Head', 扭转, 2], ['Head', 前后, -1], ['UpperArm_L', 前后, 2], ['UpperArm_R', 前后, -2], ['LowerArm_L', 前后, -1], ['LowerArm_R', 前后, -1]),
    关键(0.5, ['Hips', 高度, 0], ['Hips', 侧移, 0], ['Spine', 前后, 0], ['Chest', 前后, 0], ['Head', 扭转, 0], ['Head', 前后, 0], ['UpperArm_L', 前后, 0], ['UpperArm_R', 前后, 0], ['LowerArm_L', 前后, 0], ['LowerArm_R', 前后, 0]),
    关键(0.75, ['Hips', 高度, -0.002], ['Hips', 侧移, -0.006], ['Spine', 前后, -0.5], ['Chest', 前后, 0.5], ['Head', 扭转, -2], ['Head', 前后, 1], ['UpperArm_L', 前后, -2], ['UpperArm_R', 前后, 2], ['LowerArm_L', 前后, -1], ['LowerArm_R', 前后, -1])
  ) },
  jump: { 时长: 0.8, 循环: false, 关键帧: [
    关键(0, ['Hips', 高度, 0], ['Spine', 前后, 2], ['Chest', 前后, 1], ['UpperLeg_L', 前后, -4], ['LowerLeg_L', 前后, 6], ['Foot_L', 前后, -3.5], ['UpperLeg_R', 前后, -4], ['LowerLeg_R', 前后, 6], ['Foot_R', 前后, -3.5], ['UpperArm_L', 前后, 4], ['LowerArm_L', 前后, -4], ['UpperArm_R', 前后, 4], ['LowerArm_R', 前后, -4]),
    关键(0.11, ['Hips', 高度, -0.15], ['Spine', 前后, 16], ['Chest', 前后, 6], ['Head', 前后, -8], ['UpperLeg_L', 前后, -52], ['LowerLeg_L', 前后, 88], ['Foot_L', 前后, -30], ['UpperLeg_R', 前后, -52], ['LowerLeg_R', 前后, 88], ['Foot_R', 前后, -30], ['UpperArm_L', 前后, 28], ['LowerArm_L', 前后, -16], ['UpperArm_R', 前后, 28], ['LowerArm_R', 前后, -16]),
    关键(0.2, ['Hips', 高度, -0.03], ['Spine', 前后, 10], ['Chest', 前后, 4], ['Head', 前后, -4], ['UpperLeg_L', 前后, -30], ['LowerLeg_L', 前后, 50], ['Foot_L', 前后, -20], ['UpperLeg_R', 前后, -30], ['LowerLeg_R', 前后, 50], ['Foot_R', 前后, -20], ['UpperArm_L', 前后, -20], ['LowerArm_L', 前后, -10], ['UpperArm_R', 前后, -20], ['LowerArm_R', 前后, -10]),
    关键(0.28, ['Hips', 高度, 0.02], ['Spine', 前后, 4], ['Chest', 前后, 2], ['UpperLeg_L', 前后, -6], ['LowerLeg_L', 前后, 4], ['Foot_L', 前后, 9.5], ['UpperLeg_R', 前后, -6], ['LowerLeg_R', 前后, 4], ['Foot_R', 前后, 9.5], ['UpperArm_L', 前后, -72], ['LowerArm_L', 前后, -4], ['UpperArm_R', 前后, -72], ['LowerArm_R', 前后, -4]),
    关键(0.55, ['Hips', 高度, 0.035], ['Spine', 前后, 8], ['Chest', 前后, 3], ['UpperLeg_L', 前后, -40], ['LowerLeg_L', 前后, 54], ['Foot_L', 前后, -14], ['UpperLeg_R', 前后, -24], ['LowerLeg_R', 前后, 46], ['Foot_R', 前后, -14], ['UpperArm_L', 前后, -44], ['LowerArm_L', 前后, -26], ['UpperArm_R', 前后, -44], ['LowerArm_R', 前后, -26]),
    关键(0.82, ['Hips', 高度, -0.02], ['Spine', 前后, 6], ['Chest', 前后, 2], ['UpperLeg_L', 前后, -18], ['LowerLeg_L', 前后, 22], ['Foot_L', 前后, -6], ['UpperLeg_R', 前后, -18], ['LowerLeg_R', 前后, 22], ['Foot_R', 前后, -6], ['UpperArm_L', 前后, 6], ['LowerArm_L', 前后, -10], ['UpperArm_R', 前后, 6], ['LowerArm_R', 前后, -10]),
    关键(1, ['Hips', 高度, -0.105], ['Spine', 前后, 12], ['Chest', 前后, 4], ['Head', 前后, -6], ['UpperLeg_L', 前后, -34], ['LowerLeg_L', 前后, 56], ['Foot_L', 前后, -22], ['UpperLeg_R', 前后, -34], ['LowerLeg_R', 前后, 56], ['Foot_R', 前后, -22], ['UpperArm_L', 前后, 10], ['LowerArm_L', 前后, -8], ['UpperArm_R', 前后, 10], ['LowerArm_R', 前后, -8])
  ] },
  crouch: { 时长: 1, 循环: true, 关键帧: 循环(
    关键(0, ['Hips', 高度, -0.185], ['Hips', 前后, 10], ['Spine', 前后, 22], ['Chest', 前后, 8], ['Head', 前后, -16], ['UpperLeg_L', 前后, -62], ['LowerLeg_L', 前后, 96], ['Foot_L', 前后, -14], ['UpperLeg_R', 前后, -62], ['LowerLeg_R', 前后, 96], ['Foot_R', 前后, -14], ['UpperArm_L', 前后, -18], ['LowerArm_L', 前后, -46], ['UpperArm_R', 前后, -18], ['LowerArm_R', 前后, -46])
  ) },
  aim: { 时长: 1, 循环: true, 关键帧: 循环(
    关键(0, ['Spine', 前后, 4], ['Chest', 扭转, 10], ['Head', 扭转, -8], ['UpperArm_L', 前后, -88], ['UpperArm_L', 侧向, -10], ['LowerArm_L', 前后, -22], ['UpperArm_R', 前后, -92], ['UpperArm_R', 侧向, 8], ['LowerArm_R', 前后, -20], ['UpperLeg_L', 前后, -8], ['LowerLeg_L', 前后, 14], ['UpperLeg_R', 前后, -8], ['LowerLeg_R', 前后, 14])
  ) },
  fire: { 时长: 0.2, 循环: false, 关键帧: [
    关键(0, ['Spine', 前后, 4], ['Chest', 扭转, 10], ['Head', 扭转, -8], ['UpperArm_L', 前后, -88], ['UpperArm_L', 侧向, -10], ['LowerArm_L', 前后, -22], ['UpperArm_R', 前后, -92], ['UpperArm_R', 侧向, 8], ['LowerArm_R', 前后, -14], ['UpperLeg_L', 前后, -8], ['LowerLeg_L', 前后, 14], ['UpperLeg_R', 前后, -8], ['LowerLeg_R', 前后, 14]),
    关键(0.35, ['Spine', 前后, 2], ['Chest', 扭转, 8], ['UpperArm_L', 前后, -84], ['UpperArm_L', 侧向, -10], ['LowerArm_L', 前后, -18], ['UpperArm_R', 前后, -86], ['UpperArm_R', 侧向, 8], ['LowerArm_R', 前后, -8], ['UpperLeg_L', 前后, -8], ['LowerLeg_L', 前后, 14], ['UpperLeg_R', 前后, -8], ['LowerLeg_R', 前后, 14]),
    关键(0.7, ['Spine', 前后, 5], ['Chest', 扭转, 11], ['UpperArm_L', 前后, -90], ['UpperArm_L', 侧向, -10], ['LowerArm_L', 前后, -24], ['UpperArm_R', 前后, -94], ['UpperArm_R', 侧向, 8], ['LowerArm_R', 前后, -26], ['UpperLeg_L', 前后, -8], ['LowerLeg_L', 前后, 14], ['UpperLeg_R', 前后, -8], ['LowerLeg_R', 前后, 14]),
    关键(1, ['Spine', 前后, 4], ['Chest', 扭转, 10], ['Head', 扭转, -8], ['UpperArm_L', 前后, -88], ['UpperArm_L', 侧向, -10], ['LowerArm_L', 前后, -22], ['UpperArm_R', 前后, -92], ['UpperArm_R', 侧向, 8], ['LowerArm_R', 前后, -20], ['UpperLeg_L', 前后, -8], ['LowerLeg_L', 前后, 14], ['UpperLeg_R', 前后, -8], ['LowerLeg_R', 前后, 14])
  ] },
  reload: { 时长: 0.9, 循环: false, 关键帧: [
    关键(0, ['Spine', 前后, 4], ['Chest', 扭转, 6], ['UpperArm_L', 前后, -62], ['LowerArm_L', 前后, -54], ['UpperArm_R', 前后, -78], ['LowerArm_R', 前后, -34], ['UpperLeg_L', 前后, -6], ['UpperLeg_R', 前后, -6]),
    关键(0.3, ['Spine', 前后, 10], ['Chest', 扭转, 12], ['Head', 前后, 14], ['UpperArm_L', 前后, -48], ['LowerArm_L', 前后, -96], ['UpperArm_R', 前后, -70], ['LowerArm_R', 前后, -46], ['UpperLeg_L', 前后, -6], ['UpperLeg_R', 前后, -6]),
    关键(0.55, ['Spine', 前后, 8], ['Chest', 扭转, 10], ['Head', 前后, 10], ['UpperArm_L', 前后, -44], ['LowerArm_L', 前后, -100], ['UpperArm_R', 前后, -74], ['LowerArm_R', 前后, -42], ['UpperLeg_L', 前后, -6], ['UpperLeg_R', 前后, -6]),
    关键(1, ['Spine', 前后, 4], ['Chest', 扭转, 6], ['UpperArm_L', 前后, -62], ['LowerArm_L', 前后, -54], ['UpperArm_R', 前后, -78], ['LowerArm_R', 前后, -34], ['UpperLeg_L', 前后, -6], ['UpperLeg_R', 前后, -6])
  ] },
  hit: { 时长: 0.32, 循环: false, 关键帧: [
    关键(0, ['Spine', 前后, -16], ['Chest', 前后, -8], ['Head', 前后, -18], ['UpperArm_L', 前后, 16], ['UpperArm_L', 侧向, -8], ['LowerArm_L', 前后, -24], ['UpperArm_R', 前后, 16], ['UpperArm_R', 侧向, 8], ['LowerArm_R', 前后, -24], ['UpperLeg_L', 前后, 8], ['UpperLeg_R', 前后, 8]),
    关键(0.4, ['Spine', 前后, -20], ['Chest', 前后, -10], ['Head', 前后, -22], ['UpperArm_L', 前后, 20], ['UpperArm_L', 侧向, -10], ['LowerArm_L', 前后, -30], ['UpperArm_R', 前后, 20], ['UpperArm_R', 侧向, 10], ['LowerArm_R', 前后, -30], ['UpperLeg_L', 前后, 10], ['UpperLeg_R', 前后, 10]),
    关键(1, ['Spine', 前后, -6], ['Chest', 前后, -2], ['Head', 前后, -8], ['UpperArm_L', 前后, 4], ['LowerArm_L', 前后, -8], ['UpperArm_R', 前后, 4], ['LowerArm_R', 前后, -8], ['UpperLeg_L', 前后, 2], ['UpperLeg_R', 前后, 2])
  ] },
  meleeLeft: { 时长: 0.42, 循环: false, 关键帧: [
    关键(0, ['Spine', 前后, 4], ['Chest', 扭转, -20], ['Head', 扭转, 12], ['UpperArm_L', 前后, 22], ['UpperArm_L', 侧向, -18], ['LowerArm_L', 前后, -100], ['UpperArm_R', 前后, -26], ['LowerArm_R', 前后, -52], ['UpperLeg_L', 前后, -6], ['LowerLeg_L', 前后, 12], ['Foot_L', 前后, -6], ['UpperLeg_R', 前后, 6], ['LowerLeg_R', 前后, 10], ['Foot_R', 前后, -16]),
    关键(0.3, ['Spine', 前后, 8], ['Chest', 扭转, 26], ['Head', 扭转, -10], ['UpperArm_L', 前后, -88], ['UpperArm_L', 侧向, 10], ['LowerArm_L', 前后, -10], ['UpperArm_R', 前后, -34], ['LowerArm_R', 前后, -84], ['UpperLeg_L', 前后, -12], ['LowerLeg_L', 前后, 16], ['Foot_L', 前后, -4], ['UpperLeg_R', 前后, 8], ['LowerLeg_R', 前后, 12], ['Foot_R', 前后, -20]),
    关键(0.62, ['Spine', 前后, 6], ['Chest', 扭转, 32], ['UpperArm_L', 前后, -58], ['UpperArm_L', 侧向, 4], ['LowerArm_L', 前后, -34], ['UpperArm_R', 前后, -30], ['LowerArm_R', 前后, -70], ['UpperLeg_L', 前后, -8], ['LowerLeg_L', 前后, 12], ['Foot_L', 前后, -4], ['UpperLeg_R', 前后, 4], ['LowerLeg_R', 前后, 8], ['Foot_R', 前后, -12]),
    关键(1, ['Spine', 前后, 2], ['Chest', 扭转, 0], ['UpperArm_L', 前后, -10], ['LowerArm_L', 前后, -14], ['UpperArm_R', 前后, -8], ['LowerArm_R', 前后, -12], ['UpperLeg_L', 前后, -2], ['LowerLeg_L', 前后, 4], ['Foot_L', 前后, -2], ['UpperLeg_R', 前后, 2], ['LowerLeg_R', 前后, 4], ['Foot_R', 前后, -6])
  ] },
  meleeRight: { 时长: 0.42, 循环: false, 关键帧: [
    关键(0, ['Spine', 前后, 4], ['Chest', 扭转, 20], ['Head', 扭转, -12], ['UpperArm_R', 前后, 22], ['UpperArm_R', 侧向, 18], ['LowerArm_R', 前后, -100], ['UpperArm_L', 前后, -26], ['LowerArm_L', 前后, -52], ['UpperLeg_R', 前后, -6], ['LowerLeg_R', 前后, 12], ['Foot_R', 前后, -6], ['UpperLeg_L', 前后, 6], ['LowerLeg_L', 前后, 10], ['Foot_L', 前后, -16]),
    关键(0.3, ['Spine', 前后, 8], ['Chest', 扭转, -26], ['Head', 扭转, 10], ['UpperArm_R', 前后, -88], ['UpperArm_R', 侧向, -10], ['LowerArm_R', 前后, -10], ['UpperArm_L', 前后, -34], ['LowerArm_L', 前后, -84], ['UpperLeg_R', 前后, -12], ['LowerLeg_R', 前后, 16], ['Foot_R', 前后, -4], ['UpperLeg_L', 前后, 8], ['LowerLeg_L', 前后, 12], ['Foot_L', 前后, -20]),
    关键(0.62, ['Spine', 前后, 6], ['Chest', 扭转, -32], ['UpperArm_R', 前后, -58], ['UpperArm_R', 侧向, -4], ['LowerArm_R', 前后, -34], ['UpperArm_L', 前后, -30], ['LowerArm_L', 前后, -70], ['UpperLeg_R', 前后, -8], ['LowerLeg_R', 前后, 12], ['Foot_R', 前后, -4], ['UpperLeg_L', 前后, 4], ['LowerLeg_L', 前后, 8], ['Foot_L', 前后, -12]),
    关键(1, ['Spine', 前后, 2], ['Chest', 扭转, 0], ['UpperArm_R', 前后, -10], ['LowerArm_R', 前后, -14], ['UpperArm_L', 前后, -8], ['LowerArm_L', 前后, -12], ['UpperLeg_R', 前后, -2], ['LowerLeg_R', 前后, 4], ['Foot_R', 前后, -2], ['UpperLeg_L', 前后, 2], ['LowerLeg_L', 前后, 4], ['Foot_L', 前后, -6])
  ] },
  meleeKick: { 时长: 0.55, 循环: false, 关键帧: [
    关键(0, ['Hips', 前后, 4], ['Spine', 前后, -6], ['Chest', 前后, -4], ['UpperArm_L', 前后, -26], ['UpperArm_R', 前后, -26], ['LowerArm_L', 前后, -48], ['LowerArm_R', 前后, -48], ['UpperLeg_R', 前后, -20], ['LowerLeg_R', 前后, 30], ['Foot_R', 前后, -8], ['UpperLeg_L', 前后, 4], ['LowerLeg_L', 前后, 8], ['Foot_L', 前后, -12]),
    关键(0.3, ['Hips', 前后, -8], ['Spine', 前后, -18], ['Chest', 前后, -8], ['Head', 前后, 6], ['UpperArm_L', 前后, 34], ['UpperArm_L', 侧向, -10], ['UpperArm_R', 前后, 34], ['UpperArm_R', 侧向, 10], ['LowerArm_L', 前后, -36], ['LowerArm_R', 前后, -36], ['UpperLeg_R', 前后, -82], ['LowerLeg_R', 前后, -16], ['Foot_R', 前后, -22], ['UpperLeg_L', 前后, 10], ['LowerLeg_L', 前后, 12], ['Foot_L', 前后, -22]),
    关键(0.62, ['Hips', 前后, 2], ['Spine', 前后, -10], ['UpperArm_L', 前后, 12], ['UpperArm_R', 前后, 12], ['LowerArm_L', 前后, -40], ['LowerArm_R', 前后, -40], ['UpperLeg_R', 前后, -30], ['LowerLeg_R', 前后, 42], ['Foot_R', 前后, -10], ['UpperLeg_L', 前后, 4], ['LowerLeg_L', 前后, 8], ['Foot_L', 前后, -12]),
    关键(1, ['Hips', 前后, 0], ['Spine', 前后, -2], ['UpperArm_L', 前后, 0], ['UpperArm_R', 前后, 0], ['LowerArm_L', 前后, -12], ['LowerArm_R', 前后, -12], ['UpperLeg_R', 前后, -4], ['LowerLeg_R', 前后, 6], ['Foot_R', 前后, -2], ['UpperLeg_L', 前后, 0], ['LowerLeg_L', 前后, 2], ['Foot_L', 前后, -2])
  ] },
  death: { 时长: 1.1, 循环: false, 关键帧: [
    关键(0, ['Hips', 高度, 0], ['Spine', 前后, -14], ['Head', 前后, -16], ['UpperArm_L', 前后, 18], ['UpperArm_L', 侧向, -6], ['UpperArm_R', 前后, 18], ['UpperArm_R', 侧向, 6], ['LowerArm_L', 前后, -20], ['LowerArm_R', 前后, -20], ['UpperLeg_L', 前后, 10], ['UpperLeg_R', 前后, 10], ['LowerLeg_L', 前后, 16], ['LowerLeg_R', 前后, 16]),
    关键(0.35, ['Hips', 高度, -0.30], ['Hips', 前后, 24], ['Spine', 前后, -30], ['Chest', 前后, -12], ['Head', 前后, -24], ['UpperArm_L', 前后, 44], ['UpperArm_L', 侧向, -12], ['UpperArm_R', 前后, 44], ['UpperArm_R', 侧向, 12], ['LowerArm_L', 前后, -18], ['LowerArm_R', 前后, -18], ['UpperLeg_L', 前后, 34], ['LowerLeg_L', 前后, 72], ['Foot_L', 前后, -20], ['UpperLeg_R', 前后, 26], ['LowerLeg_R', 前后, 64], ['Foot_R', 前后, -20]),
    关键(0.7, ['Hips', 高度, -0.68], ['Hips', 前后, 60], ['Spine', 前后, -18], ['Chest', 前后, -8], ['Head', 前后, -14], ['UpperArm_L', 前后, 66], ['UpperArm_L', 侧向, -16], ['UpperArm_R', 前后, 66], ['UpperArm_R', 侧向, 16], ['LowerArm_L', 前后, -10], ['LowerArm_R', 前后, -10], ['UpperLeg_L', 前后, 52], ['LowerLeg_L', 前后, 96], ['UpperLeg_R', 前后, 40], ['LowerLeg_R', 前后, 88]),
    关键(1, ['Hips', 高度, -0.78], ['Hips', 前后, 78], ['Spine', 前后, -10], ['Chest', 前后, -4], ['Head', 前后, -8], ['UpperArm_L', 前后, 74], ['UpperArm_L', 侧向, -20], ['UpperArm_R', 前后, 74], ['UpperArm_R', 侧向, 20], ['LowerArm_L', 前后, -6], ['LowerArm_R', 前后, -6], ['UpperLeg_L', 前后, 62], ['LowerLeg_L', 前后, 104], ['UpperLeg_R', 前后, 50], ['LowerLeg_R', 前后, 96])
  ] },
  enterVehicle: { 时长: 1.2, 循环: false, 关键帧: [
    关键(0, ['Hips', 高度, 0], ['Spine', 前后, 4], ['Chest', 前后, 0], ['UpperArm_L', 前后, -18], ['UpperArm_L', 侧向, 0], ['LowerArm_L', 前后, -22], ['UpperArm_R', 前后, -18], ['UpperArm_R', 侧向, 0], ['LowerArm_R', 前后, -22], ['UpperLeg_L', 前后, -6], ['LowerLeg_L', 前后, 10], ['Foot_L', 前后, -4], ['UpperLeg_R', 前后, -6], ['LowerLeg_R', 前后, 10], ['Foot_R', 前后, -4]),
    关键(0.125, ['Hips', 高度, -0.038], ['Hips', 前后, 0], ['Spine', 前后, 10], ['Chest', 前后, 4], ['Neck', 前后, 0], ['Head', 前后, 4], ['UpperArm_L', 前后, -24], ['UpperArm_L', 侧向, 0], ['LowerArm_L', 前后, -30], ['UpperArm_R', 前后, -24], ['UpperArm_R', 侧向, 0], ['LowerArm_R', 前后, -30], ['UpperLeg_L', 前后, -28], ['LowerLeg_L', 前后, 40], ['Foot_L', 前后, -12], ['UpperLeg_R', 前后, -28], ['LowerLeg_R', 前后, 40], ['Foot_R', 前后, -12]),
    关键(0.25, ['Hips', 高度, -0.128], ['Hips', 前后, 0], ['Spine', 前后, 16], ['Chest', 前后, 8], ['Neck', 前后, 0], ['Head', 前后, 8], ['UpperArm_L', 前后, -30], ['UpperArm_L', 侧向, 0], ['LowerArm_L', 前后, -36], ['UpperArm_R', 前后, -30], ['UpperArm_R', 侧向, 0], ['LowerArm_R', 前后, -36], ['UpperLeg_L', 前后, -50], ['LowerLeg_L', 前后, 70], ['Foot_L', 前后, -20], ['UpperLeg_R', 前后, -50], ['LowerLeg_R', 前后, 70], ['Foot_R', 前后, -20]),
    关键(0.333, ['Hips', 高度, 0], ['Hips', 前后, 0], ['Spine', 前后, 26], ['Chest', 前后, 12], ['Neck', 前后, 0], ['Head', 前后, 10], ['UpperArm_L', 前后, -40], ['UpperArm_L', 侧向, -10], ['LowerArm_L', 前后, -80], ['UpperArm_R', 前后, -40], ['UpperArm_R', 侧向, 10], ['LowerArm_R', 前后, -80], ['UpperLeg_L', 前后, -100], ['LowerLeg_L', 前后, 120], ['Foot_L', 前后, -10], ['UpperLeg_R', 前后, -100], ['LowerLeg_R', 前后, 120], ['Foot_R', 前后, -10]),
    关键(0.45, ['Hips', 高度, 0], ['Hips', 前后, 0], ['Spine', 前后, 40], ['Chest', 前后, 18], ['Neck', 前后, 0], ['Head', 前后, 10], ['UpperArm_L', 前后, -50], ['UpperArm_L', 侧向, -10], ['LowerArm_L', 前后, -100], ['UpperArm_R', 前后, -50], ['UpperArm_R', 侧向, 10], ['LowerArm_R', 前后, -100], ['UpperLeg_L', 前后, -165], ['LowerLeg_L', 前后, 150], ['Foot_L', 前后, -20], ['UpperLeg_R', 前后, -165], ['LowerLeg_R', 前后, 150], ['Foot_R', 前后, -20]),
    关键(0.5, ['Hips', 高度, 0], ['Hips', 前后, 0], ['Spine', 前后, 40], ['Chest', 前后, 18], ['Neck', 前后, 0], ['Head', 前后, 10], ['UpperArm_L', 前后, -50], ['UpperArm_L', 侧向, -10], ['LowerArm_L', 前后, -100], ['UpperArm_R', 前后, -50], ['UpperArm_R', 侧向, 10], ['LowerArm_R', 前后, -100], ['UpperLeg_L', 前后, -165], ['LowerLeg_L', 前后, 150], ['Foot_L', 前后, -20], ['UpperLeg_R', 前后, -165], ['LowerLeg_R', 前后, 150], ['Foot_R', 前后, -20]),
    关键(0.55, ['Hips', 高度, 0], ['Hips', 前后, 0], ['Spine', 前后, 40], ['Chest', 前后, 18], ['Neck', 前后, 0], ['Head', 前后, 10], ['UpperArm_L', 前后, -50], ['UpperArm_L', 侧向, -10], ['LowerArm_L', 前后, -100], ['UpperArm_R', 前后, -50], ['UpperArm_R', 侧向, 10], ['LowerArm_R', 前后, -100], ['UpperLeg_L', 前后, -165], ['LowerLeg_L', 前后, 150], ['Foot_L', 前后, -20], ['UpperLeg_R', 前后, -165], ['LowerLeg_R', 前后, 150], ['Foot_R', 前后, -20]),
    关键(0.6, ['Hips', 高度, 0], ['Hips', 前后, 0], ['Spine', 前后, 40], ['Chest', 前后, 18], ['Neck', 前后, 0], ['Head', 前后, 10], ['UpperArm_L', 前后, -50], ['UpperArm_L', 侧向, -10], ['LowerArm_L', 前后, -100], ['UpperArm_R', 前后, -50], ['UpperArm_R', 侧向, 10], ['LowerArm_R', 前后, -100], ['UpperLeg_L', 前后, -165], ['LowerLeg_L', 前后, 150], ['Foot_L', 前后, -20], ['UpperLeg_R', 前后, -165], ['LowerLeg_R', 前后, 150], ['Foot_R', 前后, -20]),
    关键(0.65, ['Hips', 高度, 0], ['Hips', 前后, 0], ['Spine', 前后, 40], ['Chest', 前后, 18], ['Neck', 前后, 0], ['Head', 前后, 10], ['UpperArm_L', 前后, -50], ['UpperArm_L', 侧向, -10], ['LowerArm_L', 前后, -100], ['UpperArm_R', 前后, -50], ['UpperArm_R', 侧向, 10], ['LowerArm_R', 前后, -100], ['UpperLeg_L', 前后, -150], ['LowerLeg_L', 前后, 110], ['Foot_L', 前后, 20], ['UpperLeg_R', 前后, -150], ['LowerLeg_R', 前后, 110], ['Foot_R', 前后, 20]),
    关键(0.7, ['Hips', 高度, 0], ['Hips', 前后, 0], ['Spine', 前后, 38], ['Chest', 前后, 17], ['Neck', 前后, 0], ['Head', 前后, 10], ['UpperArm_L', 前后, -46], ['UpperArm_L', 侧向, -10], ['LowerArm_L', 前后, -90], ['UpperArm_R', 前后, -46], ['UpperArm_R', 侧向, 10], ['LowerArm_R', 前后, -90], ['UpperLeg_L', 前后, -130], ['LowerLeg_L', 前后, 80], ['Foot_L', 前后, 44], ['UpperLeg_R', 前后, -130], ['LowerLeg_R', 前后, 80], ['Foot_R', 前后, 44]),
    关键(0.75, ['Hips', 高度, 0], ['Hips', 前后, 0], ['Spine', 前后, 34], ['Chest', 前后, 15], ['Neck', 前后, 0], ['Head', 前后, 10], ['UpperArm_L', 前后, -42], ['UpperArm_L', 侧向, -10], ['LowerArm_L', 前后, -80], ['UpperArm_R', 前后, -42], ['UpperArm_R', 侧向, 10], ['LowerArm_R', 前后, -80], ['UpperLeg_L', 前后, -116], ['LowerLeg_L', 前后, 58], ['Foot_L', 前后, 58], ['UpperLeg_R', 前后, -116], ['LowerLeg_R', 前后, 58], ['Foot_R', 前后, 58]),
    关键(0.8, ['Hips', 高度, 0], ['Hips', 前后, 0], ['Spine', 前后, 20], ['Chest', 前后, 8], ['Neck', 前后, 4], ['Head', 前后, 10], ['UpperArm_L', 前后, -38], ['UpperArm_L', 侧向, -10], ['LowerArm_L', 前后, -60], ['UpperArm_R', 前后, -38], ['UpperArm_R', 侧向, 10], ['LowerArm_R', 前后, -60], ['UpperLeg_L', 前后, -116], ['LowerLeg_L', 前后, 58], ['Foot_L', 前后, 58], ['UpperLeg_R', 前后, -116], ['LowerLeg_R', 前后, 58], ['Foot_R', 前后, 58]),
    关键(0.85, ['Hips', 高度, 0], ['Hips', 前后, 0], ['Spine', 前后, 6], ['Chest', 前后, -2], ['Neck', 前后, 8], ['Head', 前后, 10], ['UpperArm_L', 前后, -36], ['UpperArm_L', 侧向, -10], ['LowerArm_L', 前后, -50], ['UpperArm_R', 前后, -36], ['UpperArm_R', 侧向, 10], ['LowerArm_R', 前后, -50], ['UpperLeg_L', 前后, -116], ['LowerLeg_L', 前后, 58], ['Foot_L', 前后, 58], ['UpperLeg_R', 前后, -116], ['LowerLeg_R', 前后, 58], ['Foot_R', 前后, 58]),
    关键(0.9, ['Hips', 高度, 0], ['Hips', 前后, 0], ['Spine', 前后, -4], ['Chest', 前后, -6], ['Neck', 前后, 10], ['Head', 前后, 10], ['UpperArm_L', 前后, -34], ['UpperArm_L', 侧向, -10], ['LowerArm_L', 前后, -44], ['UpperArm_R', 前后, -34], ['UpperArm_R', 侧向, 10], ['LowerArm_R', 前后, -44], ['UpperLeg_L', 前后, -116], ['LowerLeg_L', 前后, 58], ['Foot_L', 前后, 58], ['UpperLeg_R', 前后, -116], ['LowerLeg_R', 前后, 58], ['Foot_R', 前后, 58]),
    关键(1, ['Hips', 高度, 0], ['Hips', 前后, 0], ['Spine', 前后, -坐姿后仰 / 2], ['Chest', 前后, -坐姿后仰 / 2], ['Neck', 前后, 坐姿低头 / 2], ['Head', 前后, 坐姿低头 / 2], ['UpperArm_L', 前后, -34], ['UpperArm_L', 侧向, -10], ['LowerArm_L', 前后, -40], ['UpperArm_R', 前后, -34], ['UpperArm_R', 侧向, 10], ['LowerArm_R', 前后, -40], ['UpperLeg_L', 前后, -116], ['LowerLeg_L', 前后, 58], ['Foot_L', 前后, 58], ['UpperLeg_R', 前后, -116], ['LowerLeg_R', 前后, 58], ['Foot_R', 前后, 58]),
  ] },
  exitVehicle: { 时长: 1.2, 循环: false, 关键帧: [
    关键(0, ['Hips', 高度, 0], ['Spine', 前后, -坐姿后仰 / 2], ['Chest', 前后, -坐姿后仰 / 2], ['Neck', 前后, 坐姿低头 / 2], ['Head', 前后, 坐姿低头 / 2], ['UpperArm_L', 前后, -34], ['UpperArm_L', 侧向, -10], ['LowerArm_L', 前后, -40], ['UpperArm_R', 前后, -34], ['UpperArm_R', 侧向, 10], ['LowerArm_R', 前后, -40], ['UpperLeg_L', 前后, -116], ['LowerLeg_L', 前后, 58], ['Foot_L', 前后, 58], ['UpperLeg_R', 前后, -116], ['LowerLeg_R', 前后, 58], ['Foot_R', 前后, 58]),
    关键(0.117, ['Hips', 高度, 0], ['Hips', 前后, 0], ['Spine', 前后, -6], ['Chest', 前后, -6], ['Neck', 前后, 18], ['Head', 前后, 18], ['UpperArm_L', 前后, -48], ['UpperArm_L', 侧向, 0], ['LowerArm_L', 前后, -52], ['UpperArm_R', 前后, -48], ['UpperArm_R', 侧向, 0], ['LowerArm_R', 前后, -52], ['UpperLeg_L', 前后, -116], ['LowerLeg_L', 前后, 58], ['Foot_L', 前后, 58], ['UpperLeg_R', 前后, -116], ['LowerLeg_R', 前后, 58], ['Foot_R', 前后, 58]),
    关键(0.167, ['Hips', 高度, 0], ['Hips', 前后, 0], ['Spine', 前后, 22], ['Chest', 前后, 12], ['Neck', 前后, 12], ['Head', 前后, 12], ['UpperArm_L', 前后, -44], ['UpperArm_L', 侧向, 0], ['LowerArm_L', 前后, -51], ['UpperArm_R', 前后, -44], ['UpperArm_R', 侧向, 0], ['LowerArm_R', 前后, -51], ['UpperLeg_L', 前后, -116], ['LowerLeg_L', 前后, 58], ['Foot_L', 前后, 58], ['UpperLeg_R', 前后, -116], ['LowerLeg_R', 前后, 58], ['Foot_R', 前后, 58]),
    关键(0.233, ['Hips', 高度, 0], ['Hips', 前后, 0], ['Spine', 前后, 30], ['Chest', 前后, 14], ['Neck', 前后, 6], ['Head', 前后, 6], ['UpperArm_L', 前后, -40], ['UpperArm_L', 侧向, 0], ['LowerArm_L', 前后, -50], ['UpperArm_R', 前后, -40], ['UpperArm_R', 侧向, 0], ['LowerArm_R', 前后, -50], ['UpperLeg_L', 前后, -116], ['LowerLeg_L', 前后, 58], ['Foot_L', 前后, 58], ['UpperLeg_R', 前后, -116], ['LowerLeg_R', 前后, 58], ['Foot_R', 前后, 58]),
    关键(0.3, ['Hips', 高度, 0], ['Hips', 前后, 0], ['Spine', 前后, 40], ['Chest', 前后, 18], ['Neck', 前后, 0], ['Head', 前后, 10], ['UpperArm_L', 前后, -50], ['UpperArm_L', 侧向, -10], ['LowerArm_L', 前后, -100], ['UpperArm_R', 前后, -50], ['UpperArm_R', 侧向, 10], ['LowerArm_R', 前后, -100], ['UpperLeg_L', 前后, -165], ['LowerLeg_L', 前后, 150], ['Foot_L', 前后, -20], ['UpperLeg_R', 前后, -165], ['LowerLeg_R', 前后, 150], ['Foot_R', 前后, -20]),
    关键(0.45, ['Hips', 高度, 0], ['Hips', 前后, 0], ['Spine', 前后, 40], ['Chest', 前后, 18], ['Neck', 前后, 0], ['Head', 前后, 10], ['UpperArm_L', 前后, -50], ['UpperArm_L', 侧向, -10], ['LowerArm_L', 前后, -100], ['UpperArm_R', 前后, -50], ['UpperArm_R', 侧向, 10], ['LowerArm_R', 前后, -100], ['UpperLeg_L', 前后, -165], ['LowerLeg_L', 前后, 150], ['Foot_L', 前后, -20], ['UpperLeg_R', 前后, -165], ['LowerLeg_R', 前后, 150], ['Foot_R', 前后, -20]),
    关键(0.5, ['Hips', 高度, 0], ['Hips', 前后, 0], ['Spine', 前后, 40], ['Chest', 前后, 18], ['Neck', 前后, 0], ['Head', 前后, 10], ['UpperArm_L', 前后, -50], ['UpperArm_L', 侧向, -10], ['LowerArm_L', 前后, -100], ['UpperArm_R', 前后, -50], ['UpperArm_R', 侧向, 10], ['LowerArm_R', 前后, -100], ['UpperLeg_L', 前后, -165], ['LowerLeg_L', 前后, 150], ['Foot_L', 前后, -20], ['UpperLeg_R', 前后, -165], ['LowerLeg_R', 前后, 150], ['Foot_R', 前后, -20]),
    关键(0.55, ['Hips', 高度, 0], ['Hips', 前后, 0], ['Spine', 前后, 40], ['Chest', 前后, 18], ['Neck', 前后, 0], ['Head', 前后, 10], ['UpperArm_L', 前后, -50], ['UpperArm_L', 侧向, -10], ['LowerArm_L', 前后, -100], ['UpperArm_R', 前后, -50], ['UpperArm_R', 侧向, 10], ['LowerArm_R', 前后, -100], ['UpperLeg_L', 前后, -165], ['LowerLeg_L', 前后, 150], ['Foot_L', 前后, -20], ['UpperLeg_R', 前后, -165], ['LowerLeg_R', 前后, 150], ['Foot_R', 前后, -20]),
    关键(0.6, ['Hips', 高度, 0], ['Hips', 前后, 0], ['Spine', 前后, 40], ['Chest', 前后, 18], ['Neck', 前后, 0], ['Head', 前后, 10], ['UpperArm_L', 前后, -50], ['UpperArm_L', 侧向, -10], ['LowerArm_L', 前后, -100], ['UpperArm_R', 前后, -50], ['UpperArm_R', 侧向, 10], ['LowerArm_R', 前后, -100], ['UpperLeg_L', 前后, -165], ['LowerLeg_L', 前后, 150], ['Foot_L', 前后, -20], ['UpperLeg_R', 前后, -165], ['LowerLeg_R', 前后, 150], ['Foot_R', 前后, -20]),
    关键(0.65, ['Hips', 高度, 0], ['Hips', 前后, 0], ['Spine', 前后, 40], ['Chest', 前后, 18], ['Neck', 前后, 0], ['Head', 前后, 10], ['UpperArm_L', 前后, -50], ['UpperArm_L', 侧向, -10], ['LowerArm_L', 前后, -100], ['UpperArm_R', 前后, -50], ['UpperArm_R', 侧向, 10], ['LowerArm_R', 前后, -100], ['UpperLeg_L', 前后, -165], ['LowerLeg_L', 前后, 150], ['Foot_L', 前后, -20], ['UpperLeg_R', 前后, -165], ['LowerLeg_R', 前后, 150], ['Foot_R', 前后, -20]),
    关键(0.7, ['Hips', 高度, 0], ['Hips', 前后, 0], ['Spine', 前后, 40], ['Chest', 前后, 18], ['Neck', 前后, 0], ['Head', 前后, 10], ['UpperArm_L', 前后, -34], ['UpperArm_L', 侧向, -10], ['LowerArm_L', 前后, -40], ['UpperArm_R', 前后, -34], ['UpperArm_R', 侧向, 10], ['LowerArm_R', 前后, -40], ['UpperLeg_L', 前后, -100], ['LowerLeg_L', 前后, 65], ['Foot_L', 前后, 35], ['UpperLeg_R', 前后, -100], ['LowerLeg_R', 前后, 65], ['Foot_R', 前后, 35]),
    关键(0.74, ['Hips', 高度, 0], ['Hips', 前后, 0], ['Spine', 前后, 27], ['Chest', 前后, 12], ['Neck', 前后, 0], ['Head', 前后, 7], ['UpperArm_L', 前后, -31], ['UpperArm_L', 侧向, 0], ['LowerArm_L', 前后, -37], ['UpperArm_R', 前后, -31], ['UpperArm_R', 侧向, 0], ['LowerArm_R', 前后, -37], ['UpperLeg_L', 前后, -90], ['LowerLeg_L', 前后, 70], ['Foot_L', 前后, 20], ['UpperLeg_R', 前后, -90], ['LowerLeg_R', 前后, 70], ['Foot_R', 前后, 20]),
    关键(0.78, ['Hips', 高度, 0], ['Hips', 前后, 0], ['Spine', 前后, 24], ['Chest', 前后, 10], ['Neck', 前后, 0], ['Head', 前后, 6], ['UpperArm_L', 前后, -28], ['UpperArm_L', 侧向, 0], ['LowerArm_L', 前后, -34], ['UpperArm_R', 前后, -28], ['UpperArm_R', 侧向, 0], ['LowerArm_R', 前后, -34], ['UpperLeg_L', 前后, -75], ['LowerLeg_L', 前后, 61], ['Foot_L', 前后, 14], ['UpperLeg_R', 前后, -75], ['LowerLeg_R', 前后, 61], ['Foot_R', 前后, 14]),
    关键(0.82, ['Hips', 高度, 0], ['Hips', 前后, 0], ['Spine', 前后, 20], ['Chest', 前后, 8], ['Neck', 前后, 0], ['Head', 前后, 5], ['UpperArm_L', 前后, -24], ['UpperArm_L', 侧向, 0], ['LowerArm_L', 前后, -30], ['UpperArm_R', 前后, -24], ['UpperArm_R', 侧向, 0], ['LowerArm_R', 前后, -30], ['UpperLeg_L', 前后, -58], ['LowerLeg_L', 前后, 40], ['Foot_L', 前后, 18], ['UpperLeg_R', 前后, -58], ['LowerLeg_R', 前后, 40], ['Foot_R', 前后, 18]),
    关键(0.86, ['Hips', 高度, 0], ['Hips', 前后, 0], ['Spine', 前后, 16], ['Chest', 前后, 5], ['Neck', 前后, 0], ['Head', 前后, 3], ['UpperArm_L', 前后, -20], ['UpperArm_L', 侧向, 0], ['LowerArm_L', 前后, -26], ['UpperArm_R', 前后, -20], ['UpperArm_R', 侧向, 0], ['LowerArm_R', 前后, -26], ['UpperLeg_L', 前后, -42], ['LowerLeg_L', 前后, 23], ['Foot_L', 前后, 19], ['UpperLeg_R', 前后, -42], ['LowerLeg_R', 前后, 23], ['Foot_R', 前后, 19]),
    关键(0.9, ['Hips', 高度, 0], ['Hips', 前后, 0], ['Spine', 前后, 11], ['Chest', 前后, 3], ['Neck', 前后, 0], ['Head', 前后, 1], ['UpperArm_L', 前后, -15], ['UpperArm_L', 侧向, 0], ['LowerArm_L', 前后, -20], ['UpperArm_R', 前后, -15], ['UpperArm_R', 侧向, 0], ['LowerArm_R', 前后, -20], ['UpperLeg_L', 前后, -28], ['LowerLeg_L', 前后, 10], ['Foot_L', 前后, 18], ['UpperLeg_R', 前后, -28], ['LowerLeg_R', 前后, 10], ['Foot_R', 前后, 18]),
    关键(0.95, ['Hips', 高度, 0], ['Hips', 前后, 0], ['Spine', 前后, 6], ['Chest', 前后, 1], ['Neck', 前后, 0], ['Head', 前后, 0], ['UpperArm_L', 前后, -10], ['UpperArm_L', 侧向, 0], ['LowerArm_L', 前后, -14], ['UpperArm_R', 前后, -10], ['UpperArm_R', 侧向, 0], ['LowerArm_R', 前后, -14], ['UpperLeg_L', 前后, -15], ['LowerLeg_L', 前后, 2], ['Foot_L', 前后, 13], ['UpperLeg_R', 前后, -15], ['LowerLeg_R', 前后, 2], ['Foot_R', 前后, 13]),
    关键(1, ['Hips', 高度, 0], ['Hips', 前后, 0], ['Spine', 前后, 4], ['Chest', 前后, 0], ['Neck', 前后, 0], ['Head', 前后, 0], ['UpperArm_L', 前后, -8], ['UpperArm_L', 侧向, 0], ['LowerArm_L', 前后, -12], ['UpperArm_R', 前后, -8], ['UpperArm_R', 侧向, 0], ['LowerArm_R', 前后, -12], ['UpperLeg_L', 前后, -6], ['LowerLeg_L', 前后, 10], ['Foot_L', 前后, -4], ['UpperLeg_R', 前后, -6], ['LowerLeg_R', 前后, 10], ['Foot_R', 前后, -4]),
  ] },
  draggedOut: { 时长: 1, 循环: false, 关键帧: [
    关键(0, ['Hips', 高度, -0.38], ['Hips', 前后, 8], ['Spine', 前后, -10], ['Chest', 前后, -6], ['Head', 前后, -14], ['UpperArm_L', 前后, -46], ['UpperArm_L', 侧向, -10], ['LowerArm_L', 前后, -62], ['UpperArm_R', 前后, -46], ['UpperArm_R', 侧向, 10], ['LowerArm_R', 前后, -62], ['UpperLeg_L', 前后, -116], ['LowerLeg_L', 前后, 58], ['Foot_L', 前后, 58], ['UpperLeg_R', 前后, -116], ['LowerLeg_R', 前后, 58], ['Foot_R', 前后, 58]),
    关键(0.28, ['Hips', 高度, -0.30], ['Hips', 前后, -12], ['Spine', 前后, -30], ['Chest', 前后, -14], ['Head', 前后, -22], ['UpperArm_L', 前后, 36], ['UpperArm_L', 侧向, 10], ['LowerArm_L', 前后, -18], ['UpperArm_R', 前后, 36], ['UpperArm_R', 侧向, -10], ['LowerArm_R', 前后, -18], ['UpperLeg_L', 前后, -112], ['LowerLeg_L', 前后, 70], ['Foot_L', 前后, 2], ['UpperLeg_R', 前后, -104], ['LowerLeg_R', 前后, 66], ['Foot_R', 前后, 2]),
    关键(0.62, ['Hips', 高度, -0.37], ['Hips', 前后, 10], ['Spine', 前后, -20], ['Chest', 前后, -8], ['Head', 前后, -10], ['UpperArm_L', 前后, 54], ['UpperArm_L', 侧向, 20], ['LowerArm_L', 前后, -34], ['UpperArm_R', 前后, 50], ['UpperArm_R', 侧向, -20], ['LowerArm_R', 前后, -34], ['UpperLeg_L', 前后, -118], ['LowerLeg_L', 前后, 68], ['Foot_L', 前后, 42], ['UpperLeg_R', 前后, -112], ['LowerLeg_R', 前后, 64], ['Foot_R', 前后, 42]),
    关键(0.8, ['Hips', 高度, -0.45], ['Hips', 前后, 8], ['Spine', 前后, -12], ['Chest', 前后, -4], ['Head', 前后, -2], ['UpperArm_L', 前后, 36], ['UpperArm_L', 侧向, 0], ['LowerArm_L', 前后, -50], ['UpperArm_R', 前后, 32], ['UpperArm_R', 侧向, 58], ['LowerArm_R', 前后, -50], ['UpperLeg_L', 前后, -112], ['LowerLeg_L', 前后, 102], ['Foot_L', 前后, -22], ['UpperLeg_R', 前后, -110], ['LowerLeg_R', 前后, 100], ['Foot_R', 前后, -22]),
    关键(1, ['Hips', 高度, -0.43], ['Hips', 前后, 10], ['Spine', 前后, -6], ['Chest', 前后, -2], ['Head', 前后, 4], ['UpperArm_L', 前后, 20], ['UpperArm_L', 侧向, -18], ['LowerArm_L', 前后, -70], ['UpperArm_R', 前后, 16], ['UpperArm_R', 侧向, 18], ['LowerArm_R', 前后, -70], ['UpperLeg_L', 前后, -110], ['LowerLeg_L', 前后, 98], ['Foot_L', 前后, -20], ['UpperLeg_R', 前后, -110], ['LowerLeg_R', 前后, 98], ['Foot_R', 前后, -20])
  ] },
  walk: { 时长: 1.1, 循环: true, 关键帧: 步态循环(...走路半周期) },
  run: { 时长: 0.7, 循环: true, 关键帧: 步态循环(...跑步半周期) },
  sprint: { 时长: 0.62, 循环: true, 关键帧: 步态循环(...冲刺半周期) },
  swim: { 时长: 1.1, 循环: true, 关键帧: [
    关键(0, ['Hips', 前后, 84], ['Spine', 前后, 6], ['Chest', 前后, 4], ['Head', 前后, -34], ['UpperArm_L', 前后, -118], ['UpperArm_L', 侧向, -10], ['LowerArm_L', 前后, -26], ['UpperArm_R', 前后, 26], ['UpperArm_R', 侧向, 8], ['LowerArm_R', 前后, -24], ['UpperLeg_L', 前后, 12], ['LowerLeg_L', 前后, 18], ['UpperLeg_R', 前后, -14], ['LowerLeg_R', 前后, 34]),
    关键(0.5, ['Hips', 前后, 84], ['Spine', 前后, 6], ['Chest', 前后, 4], ['Head', 前后, -34], ['UpperArm_L', 前后, 26], ['UpperArm_L', 侧向, -8], ['LowerArm_L', 前后, -24], ['UpperArm_R', 前后, -118], ['UpperArm_R', 侧向, 10], ['LowerArm_R', 前后, -26], ['UpperLeg_L', 前后, -14], ['LowerLeg_L', 前后, 34], ['UpperLeg_R', 前后, 12], ['LowerLeg_R', 前后, 18]),
    关键(1, ['Hips', 前后, 84], ['Spine', 前后, 6], ['Chest', 前后, 4], ['Head', 前后, -34], ['UpperArm_L', 前后, -118], ['UpperArm_L', 侧向, -10], ['LowerArm_L', 前后, -26], ['UpperArm_R', 前后, 26], ['UpperArm_R', 侧向, 8], ['LowerArm_R', 前后, -24], ['UpperLeg_L', 前后, 12], ['LowerLeg_L', 前后, 18], ['UpperLeg_R', 前后, -14], ['LowerLeg_R', 前后, 34])
  ] },
  climb: { 时长: 1, 循环: true, 关键帧: [
    关键(0, ['Spine', 前后, 8], ['Head', 前后, -10], ['UpperArm_L', 前后, -148], ['LowerArm_L', 前后, -30], ['UpperArm_R', 前后, -128], ['LowerArm_R', 前后, -46], ['UpperLeg_L', 前后, -70], ['LowerLeg_L', 前后, 96], ['UpperLeg_R', 前后, -28], ['LowerLeg_R', 前后, 52]),
    关键(0.5, ['Spine', 前后, 8], ['Head', 前后, -10], ['UpperArm_L', 前后, -128], ['LowerArm_L', 前后, -46], ['UpperArm_R', 前后, -148], ['LowerArm_R', 前后, -30], ['UpperLeg_L', 前后, -28], ['LowerLeg_L', 前后, 52], ['UpperLeg_R', 前后, -70], ['LowerLeg_R', 前后, 96]),
    关键(1, ['Spine', 前后, 8], ['Head', 前后, -10], ['UpperArm_L', 前后, -148], ['LowerArm_L', 前后, -30], ['UpperArm_R', 前后, -128], ['LowerArm_R', 前后, -46], ['UpperLeg_L', 前后, -70], ['LowerLeg_L', 前后, 96], ['UpperLeg_R', 前后, -28], ['LowerLeg_R', 前后, 52])
  ] },
  vehicleDrive: { 时长: 2, 循环: true, 关键帧: 循环(
    关键(0, ['Hips', 高度, 坐姿髋偏移], ['Spine', 前后, -坐姿后仰 / 2], ['Chest', 前后, -坐姿后仰 / 2], ['Neck', 前后, 坐姿低头 / 2], ['Head', 前后, 坐姿低头 / 2], ['UpperLeg_L', 前后, -116], ['LowerLeg_L', 前后, 58], ['Foot_L', 前后, 58], ['UpperLeg_R', 前后, -116], ['LowerLeg_R', 前后, 58], ['Foot_R', 前后, 58], ['UpperArm_L', 前后, -40], ['UpperArm_L', 侧向, -10], ['LowerArm_L', 前后, -40], ['UpperArm_R', 前后, -40], ['UpperArm_R', 侧向, 10], ['LowerArm_R', 前后, -40]),
    关键(0.5, ['Hips', 高度, 坐姿髋偏移], ['Spine', 前后, -坐姿后仰 / 2 - 2], ['Chest', 前后, -坐姿后仰 / 2], ['Neck', 前后, 坐姿低头 / 2], ['Head', 前后, 坐姿低头 / 2], ['UpperLeg_L', 前后, -116], ['LowerLeg_L', 前后, 58], ['Foot_L', 前后, 58], ['UpperLeg_R', 前后, -116], ['LowerLeg_R', 前后, 58], ['Foot_R', 前后, 58], ['UpperArm_L', 前后, -42], ['UpperArm_L', 侧向, -10], ['LowerArm_L', 前后, -42], ['UpperArm_R', 前后, -42], ['UpperArm_R', 侧向, 10], ['LowerArm_R', 前后, -42])
  ) },
  vehiclePassenger: { 时长: 2, 循环: true, 关键帧: 循环(
    关键(0, ['Hips', 高度, 坐姿髋偏移], ['Spine', 前后, -坐姿后仰 / 2], ['Chest', 前后, -坐姿后仰 / 2], ['Neck', 前后, 坐姿低头 / 2], ['Head', 前后, 坐姿低头 / 2], ['UpperLeg_L', 前后, -116], ['LowerLeg_L', 前后, 58], ['Foot_L', 前后, 58], ['UpperLeg_R', 前后, -116], ['LowerLeg_R', 前后, 58], ['Foot_R', 前后, 58], ['UpperArm_L', 前后, -22], ['UpperArm_L', 侧向, -30], ['LowerArm_L', 前后, -58], ['UpperArm_R', 前后, -22], ['UpperArm_R', 侧向, 30], ['LowerArm_R', 前后, -58]),
    关键(0.5, ['Hips', 高度, 坐姿髋偏移], ['Spine', 前后, -坐姿后仰 / 2 - 2], ['Chest', 前后, -坐姿后仰 / 2], ['Neck', 前后, 坐姿低头 / 2], ['Head', 前后, 坐姿低头 / 2], ['UpperLeg_L', 前后, -116], ['LowerLeg_L', 前后, 58], ['Foot_L', 前后, 58], ['UpperLeg_R', 前后, -116], ['LowerLeg_R', 前后, 58], ['Foot_R', 前后, 58], ['UpperArm_L', 前后, -24], ['UpperArm_L', 侧向, -30], ['LowerArm_L', 前后, -60], ['UpperArm_R', 前后, -24], ['UpperArm_R', 侧向, 30], ['LowerArm_R', 前后, -60])
  ) }
});

export const 程序化动作清单 = Object.keys(程序化动作定义);

const 基准姿态 = Object.freeze({
  UpperArm_L: Object.freeze([[侧向, -40]]),
  UpperArm_R: Object.freeze([[侧向, 40]]),
  LowerArm_L: Object.freeze([[前后, -12]]),
  LowerArm_R: Object.freeze([[前后, -12]])
});

const 基准四元缓存 = new Map();

function 基准四元(骨名) {
  const 项们 = 基准姿态[骨名];
  if (!项们) return null;
  const 缓存 = 基准四元缓存.get(骨名);
  if (缓存) return 缓存;
  const 四元 = new THREE.Quaternion();
  for (const 项 of 项们) 四元.multiply(姿态四元(骨名, [骨名, 项[0], 项[1]]));
  基准四元缓存.set(骨名, 四元);
  return 四元;
}

export function 是程序化动作(动作) {
  return Object.hasOwn(程序化动作定义, 动作);
}

export function 骨架缺失(模型) {
  const 有 = new Set();
  模型.traverse(节点 => { if (节点.isBone && 节点.name) 有.add(节点.name); });
  return 必需骨架骨名.filter(名 => !有.has(名));
}

function 采样(动作, 归一化时间, 腿角 = null) {
  const 帧 = 动作.关键帧;
  const 取项 = (项) => 腿角 ? 项.map(单 => 腿角修正项(单, 腿角)) : 项;
  if (归一化时间 <= 帧[0].时刻) return 取项(帧[0].项);
  for (let i = 1; i < 帧.length; i++) {
    if (归一化时间 <= 帧[i].时刻) {
      const 前 = 帧[i - 1], 后 = 帧[i];
      const 跨度 = 后.时刻 - 前.时刻;
      const 比 = 跨度 <= 0 ? 0 : (归一化时间 - 前.时刻) / 跨度;
      const 表 = new Map();
      for (const 项 of 取项(前.项)) 表.set(`${项[0]}|${项[1]}`, 项[2]);
      for (const 项 of 取项(后.项)) {
        const 键 = `${项[0]}|${项[1]}`;
        const 前值 = 表.get(键) ?? 0;
        表.set(键, 前值 + (项[2] - 前值) * 比);
      }
      return [...表.entries()].map(([键, 值]) => { const [骨, 轴] = 键.split('|'); return [骨, 轴, 值]; });
    }
  }
  return 取项(帧[帧.length - 1].项);
}

function 轴向量(轴) {
  if (轴 === 前后) return new THREE.Vector3(1, 0, 0);
  if (轴 === 侧向) return new THREE.Vector3(0, 0, 1);
  return new THREE.Vector3(0, 1, 0);
}

const 四元缓存 = new Map();

export function 姿态四元(骨名, 项) {
  const 键 = `${骨名}|${项[0]}|${项[1]}|${项[2]}`;
  const 缓存 = 四元缓存.get(键);
  if (缓存) return 缓存;
  const 四元 = new THREE.Quaternion().setFromAxisAngle(轴向量(项[1]), 项[2] * 度);
  四元缓存.set(键, 四元);
  return 四元;
}

export function 动作姿态(动作名, 归一化时间, 腿角, 座位) {
  const 定义 = 程序化动作定义[动作名];
  if (!定义) return [];
  const 时间 = 定义.循环 ? ((归一化时间 % 1) + 1) % 1 : Math.max(0, Math.min(1, 归一化时间));
  const 键 = 规范化座位(座位);
  const 姿态 = 采样(定义, 时间, 腿角 ?? null);
  return 坐姿动作.has(动作名) && 键 !== 'driver' ? 姿态.map(项 => 座位坐姿修正项(项, 键)) : 姿态;
}

export function 采集骨架(模型) {
  模型.updateMatrixWorld(true);
  const 根世界 = new THREE.Matrix4().copy(模型.matrixWorld);
  const 根世界逆 = 根世界.clone().invert();
  const 根逆转 = new THREE.Quaternion();
  模型.getWorldQuaternion(根逆转).invert();
  const 表 = new Map();
  const 父矩阵 = new THREE.Matrix4();
  模型.traverse(节点 => {
    if (!节点.isBone || !节点.name) return;
    const 世界 = new THREE.Quaternion();
    节点.getWorldQuaternion(世界);
    if (节点.parent) 父矩阵.multiplyMatrices(根世界逆, 节点.parent.matrixWorld);
    else 父矩阵.identity();
    表.set(节点.name, {
      骨: 节点,
      世界: 世界.premultiply(根逆转),
      父世界: new THREE.Quaternion(),
      父矩阵逆: 父矩阵.clone().invert(),
      静止位置: 节点.position.clone()
    });
  });
  for (const 条目 of 表.values()) {
    const 父 = 条目.骨.parent;
    if (父 && 父.isBone && 表.has(父.name)) 条目.父世界.copy(表.get(父.name).世界);
  }
  return 表;
}

export function 创建程序化动作片段(动作名, 目标骨骼, 选项 = {}) {
  const 定义 = 程序化动作定义[动作名];
  if (!定义 || !目标骨骼 || 目标骨骼.size === 0) return null;
  const 站立髋高 = Number(选项?.站立髋高);
  const 坐姿覆盖 = 坐姿动作.has(动作名) && Number.isFinite(站立髋高) && 站立髋高 > 0 ? 取座位锚点(概念车锚点, 选项?.座位).骨盆高米 - 站立髋高 : null;
  const 鞋底高 = Number(选项?.鞋底高);
  const 着地修正 = 着地修正动作.has(动作名) && Number.isFinite(鞋底高) && 鞋底高 > 0 ? Math.max(-0.002, Math.min(0.03, (鞋底高 - 0.09) * 2)) : 0;
  const 腿角 = 坐姿腿动作.has(动作名) && Number.isFinite(鞋底高) && 鞋底高 > 0 ? 坐姿腿角(鞋底高) : null;
  const 骨骼映射 = new Map();
  for (const 名 of 动作骨架骨名) {
    const 条目 = 目标骨骼.get(名);
    if (条目) 骨骼映射.set(名, 条目);
  }
  if (骨骼映射.size === 0) return null;
  const 静止 = new Map();
  for (const [名, 条目] of 骨骼映射) 静止.set(名, 条目.骨.quaternion.clone());
  const 髋 = 骨骼映射.get('Hips');
  const 髋静止位置 = 髋 ? 髋.静止位置.clone() : null;
  const 髋父逆 = 髋 ? 髋.父矩阵逆 : null;
  const 帧率 = 24;
  const 帧数 = Math.max(2, Math.round(定义.时长 * 帧率) + 1);
  const 轨道 = new Map();
  for (const 名 of 骨骼映射.keys()) 轨道.set(名, { 时间: new Float32Array(帧数), 数值: new Float32Array(帧数 * 4) });
  const 髋轨道 = 髋 ? { 时间: new Float32Array(帧数), 数值: new Float32Array(帧数 * 3) } : null;
  const 累计 = new Map();
  const 换算 = new THREE.Quaternion();
  const 逆 = new THREE.Quaternion();
  const 位移 = new THREE.Vector3();
  const 局部位移 = new THREE.Vector4();
  for (let 帧 = 0; 帧 < 帧数; 帧++) {
    const 秒 = (帧 / (帧数 - 1)) * 定义.时长;
    累计.clear();
    位移.set(0, 0, 0);
    for (const [名, 条目] of 骨骼映射) 条目.骨.quaternion.copy(静止.get(名));
    for (const 项 of 动作姿态(动作名, 帧 / (帧数 - 1), 腿角, 选项?.座位)) {
      const 骨名 = 项[0];
      if (!骨骼映射.has(骨名)) continue;
      if (骨名 === 'Hips' && 位移轴[项[1]]) {
        const 轴 = 位移轴[项[1]];
        const 值 = 坐姿覆盖 !== null && 项[1] === 高度 ? 坐姿覆盖 : 项[1] === 高度 ? 项[2] + 着地修正 : 项[2];
        位移.x += 轴.x * 值;
        位移.y += 轴.y * 值;
        位移.z += 轴.z * 值;
        continue;
      }
      const 已有 = 累计.get(骨名);
      if (已有) 已有.multiply(姿态四元(骨名, 项));
      else 累计.set(骨名, 姿态四元(骨名, 项).clone());
    }
    for (const [名, 条目] of 骨骼映射) {
      const 动作增量 = 累计.get(名);
      const 基准 = 基准四元(名);
      let 世界增量 = null;
      if (动作增量 && 基准) 世界增量 = 动作增量.clone().multiply(基准);
      else if (动作增量) 世界增量 = 动作增量;
      else if (基准) 世界增量 = 基准;
      if (世界增量) {
        逆.copy(条目.父世界).invert();
        换算.copy(逆).multiply(世界增量).multiply(条目.父世界).multiply(静止.get(名));
        条目.骨.quaternion.copy(换算);
      }
      const 轨道项 = 轨道.get(名);
      轨道项.时间[帧] = 秒;
      条目.骨.quaternion.toArray(轨道项.数值, 帧 * 4);
    }
    if (髋 && 髋轨道) {
      if (髋父逆) {
        局部位移.set(位移.x, 位移.y, 位移.z, 0).applyMatrix4(髋父逆);
        髋.骨.position.set(髋静止位置.x + 局部位移.x, 髋静止位置.y + 局部位移.y, 髋静止位置.z + 局部位移.z);
      } else {
        髋.骨.position.copy(髋静止位置);
      }
      髋轨道.时间[帧] = 秒;
      髋.骨.position.toArray(髋轨道.数值, 帧 * 3);
    }
  }
  for (const [名, 条目] of 骨骼映射) 条目.骨.quaternion.copy(静止.get(名));
  if (髋) 髋.骨.position.copy(髋静止位置);
  const 片段轨道 = [];
  for (const [名, 轨道项] of 轨道) 片段轨道.push(new THREE.QuaternionKeyframeTrack(`${名}.quaternion`, Array.from(轨道项.时间), Array.from(轨道项.数值)));
  if (髋 && 髋轨道) 片段轨道.push(new THREE.VectorKeyframeTrack('Hips.position', Array.from(髋轨道.时间), Array.from(髋轨道.数值)));
  const 片段 = new THREE.AnimationClip(动作名, 定义.时长, 片段轨道);
  片段.userData = { 循环: 定义.循环, 程序化: true };
  return 片段;
}

const 覆盖动作 = new Set(['walk', 'run']);

export function 追加程序化动作(动作表, 模型, 包装) {
  const 骨骼 = 采集骨架(模型);
  const 站立髋高 = Number(模型?.userData?.站立髋高);
  const 鞋底高 = Number(模型?.userData?.鞋底高);
  const 选项 = { ...(Number.isFinite(站立髋高) && 站立髋高 > 0 ? { 站立髋高 } : {}), ...(Number.isFinite(鞋底高) && 鞋底高 > 0 ? { 鞋底高 } : {}) };
  const 已加 = [];
  for (const 动作名 of 程序化动作清单) {
    if (动作表.has(动作名) && !覆盖动作.has(动作名)) continue;
    const 片段 = 创建程序化动作片段(动作名, 骨骼, 选项);
    if (!片段) continue;
    动作表.set(动作名, typeof 包装 === 'function' ? 包装(片段) : 片段);
    已加.push(动作名);
  }
  for (const 座位 of 座位坐姿片段.keys()) {
    for (const 动作名 of 坐姿动作) {
      const 片段 = 创建程序化动作片段(动作名, 骨骼, { ...选项, 座位 });
      if (!片段) continue;
      片段.name = 座位坐姿片段.get(座位)(动作名);
      动作表.set(片段.name, typeof 包装 === 'function' ? 包装(片段) : 片段);
      已加.push(片段.name);
    }
  }
  return 已加;
}

export const 动画最大步长 = 0.5;

export function 取动画步长(现在毫秒, 上次毫秒, 上限 = 动画最大步长) {
  const 现在 = Number(现在毫秒);
  const 上次 = Number(上次毫秒);
  if (!Number.isFinite(现在) || !Number.isFinite(上次)) return 0;
  const 差 = (现在 - 上次) / 1000;
  if (!(差 > 0)) return 0;
  return Math.min(差, 上限);
}

export function 片段基名(名称) {
  return typeof 名称 === 'string' ? 名称.split('@')[0] : '';
}

export function 程序化循环(动作名) {
  return 程序化动作定义[片段基名(动作名)]?.循环 === true;
}
