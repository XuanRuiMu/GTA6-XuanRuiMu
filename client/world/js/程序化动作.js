import * as THREE from 'three/webgpu';

const 度 = Math.PI / 180;

export const 动作骨架骨名 = ['Hips', 'Spine', 'Chest', 'Neck', 'Head', 'UpperArm_L', 'LowerArm_L', 'Hand_L', 'UpperArm_R', 'LowerArm_R', 'Hand_R', 'UpperLeg_L', 'LowerLeg_L', 'Foot_L', 'UpperLeg_R', 'LowerLeg_R', 'Foot_R'];

export const 必需骨架骨名 = ['Hips', 'Head', 'UpperArm_L', 'UpperArm_R', 'UpperLeg_L', 'UpperLeg_R', 'LowerLeg_L', 'LowerLeg_R', 'LowerArm_L', 'LowerArm_R'];

const 前后 = '前后';
const 侧向 = '侧向';
const 扭转 = '扭转';

const 关键 = (时刻, ...项) => ({ 时刻, 项 });
const 循环 = (...关键帧) => [...关键帧, { 时刻: 关键帧[0].时刻 === 0 ? 1 : 关键帧[关键帧.length - 1].时刻 + 1, 项: 关键帧[0].项 }];

export const 程序化动作定义 = Object.freeze({
  jump: { 时长: 0.65, 循环: false, 关键帧: [
    关键(0, ['Hips', 前后, -4], ['Spine', 前后, 16], ['Chest', 前后, 6], ['UpperLeg_L', 前后, -52], ['LowerLeg_L', 前后, 88], ['Foot_L', 前后, -10], ['UpperLeg_R', 前后, -52], ['LowerLeg_R', 前后, 88], ['Foot_R', 前后, -10], ['UpperArm_L', 前后, 28], ['LowerArm_L', 前后, -28], ['UpperArm_R', 前后, 28], ['LowerArm_R', 前后, -28]),
    关键(0.22, ['Spine', 前后, 4], ['UpperLeg_L', 前后, -6], ['LowerLeg_L', 前后, 4], ['Foot_L', 前后, -18], ['UpperLeg_R', 前后, -6], ['LowerLeg_R', 前后, 4], ['Foot_R', 前后, -18], ['UpperArm_L', 前后, -72], ['LowerArm_L', 前后, -12], ['UpperArm_R', 前后, -72], ['LowerArm_R', 前后, -12]),
    关键(0.5, ['Spine', 前后, 8], ['Chest', 前后, 3], ['UpperLeg_L', 前后, -40], ['LowerLeg_L', 前后, 54], ['Foot_L', 前后, -14], ['UpperLeg_R', 前后, -24], ['LowerLeg_R', 前后, 46], ['Foot_R', 前后, -14], ['UpperArm_L', 前后, -44], ['LowerArm_L', 前后, -38], ['UpperArm_R', 前后, -44], ['LowerArm_R', 前后, -38]),
    关键(0.78, ['Spine', 前后, 5], ['UpperLeg_L', 前后, -14], ['LowerLeg_L', 前后, 10], ['UpperLeg_R', 前后, -12], ['LowerLeg_R', 前后, 8], ['UpperArm_L', 前后, 12], ['LowerArm_L', 前后, -12], ['UpperArm_R', 前后, 12], ['LowerArm_R', 前后, -12])
  ] },
  crouch: { 时长: 1, 循环: true, 关键帧: 循环(
    关键(0, ['Hips', 前后, 10], ['Spine', 前后, 22], ['Chest', 前后, 8], ['Head', 前后, -16], ['UpperLeg_L', 前后, -62], ['LowerLeg_L', 前后, 96], ['Foot_L', 前后, -14], ['UpperLeg_R', 前后, -62], ['LowerLeg_R', 前后, 96], ['Foot_R', 前后, -14], ['UpperArm_L', 前后, -18], ['LowerArm_L', 前后, -46], ['UpperArm_R', 前后, -18], ['LowerArm_R', 前后, -46])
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
    关键(0, ['Spine', 前后, -16], ['Chest', 前后, -8], ['Head', 前后, -18], ['UpperArm_L', 前后, 16], ['UpperArm_L', 侧向, -16], ['LowerArm_L', 前后, -24], ['UpperArm_R', 前后, 16], ['UpperArm_R', 侧向, 16], ['LowerArm_R', 前后, -24], ['UpperLeg_L', 前后, 8], ['UpperLeg_R', 前后, 8]),
    关键(0.4, ['Spine', 前后, -20], ['Chest', 前后, -10], ['Head', 前后, -22], ['UpperArm_L', 前后, 20], ['UpperArm_L', 侧向, -20], ['LowerArm_L', 前后, -30], ['UpperArm_R', 前后, 20], ['UpperArm_R', 侧向, 20], ['LowerArm_R', 前后, -30], ['UpperLeg_L', 前后, 10], ['UpperLeg_R', 前后, 10]),
    关键(1, ['Spine', 前后, -6], ['Chest', 前后, -2], ['Head', 前后, -8], ['UpperArm_L', 前后, 4], ['LowerArm_L', 前后, -8], ['UpperArm_R', 前后, 4], ['LowerArm_R', 前后, -8], ['UpperLeg_L', 前后, 2], ['UpperLeg_R', 前后, 2])
  ] },
  meleeLeft: { 时长: 0.42, 循环: false, 关键帧: [
    关键(0, ['Spine', 前后, 4], ['Chest', 扭转, -20], ['Head', 扭转, 12], ['UpperArm_L', 前后, 22], ['UpperArm_L', 侧向, -28], ['LowerArm_L', 前后, -100], ['UpperArm_R', 前后, -26], ['LowerArm_R', 前后, -52], ['UpperLeg_L', 前后, -6], ['LowerLeg_L', 前后, 12], ['UpperLeg_R', 前后, 6], ['LowerLeg_R', 前后, 10]),
    关键(0.3, ['Spine', 前后, 8], ['Chest', 扭转, 26], ['Head', 扭转, -10], ['UpperArm_L', 前后, -88], ['UpperArm_L', 侧向, 10], ['LowerArm_L', 前后, -10], ['UpperArm_R', 前后, -34], ['LowerArm_R', 前后, -84], ['UpperLeg_L', 前后, -12], ['LowerLeg_L', 前后, 16], ['UpperLeg_R', 前后, 8], ['LowerLeg_R', 前后, 12]),
    关键(0.62, ['Spine', 前后, 6], ['Chest', 扭转, 32], ['UpperArm_L', 前后, -58], ['UpperArm_L', 侧向, 4], ['LowerArm_L', 前后, -34], ['UpperArm_R', 前后, -30], ['LowerArm_R', 前后, -70], ['UpperLeg_L', 前后, -8], ['LowerLeg_L', 前后, 12], ['UpperLeg_R', 前后, 4], ['LowerLeg_R', 前后, 8]),
    关键(1, ['Spine', 前后, 2], ['Chest', 扭转, 0], ['UpperArm_L', 前后, -10], ['LowerArm_L', 前后, -14], ['UpperArm_R', 前后, -8], ['LowerArm_R', 前后, -12], ['UpperLeg_L', 前后, -2], ['LowerLeg_L', 前后, 4], ['UpperLeg_R', 前后, 2], ['LowerLeg_R', 前后, 4])
  ] },
  meleeRight: { 时长: 0.42, 循环: false, 关键帧: [
    关键(0, ['Spine', 前后, 4], ['Chest', 扭转, 20], ['Head', 扭转, -12], ['UpperArm_R', 前后, 22], ['UpperArm_R', 侧向, 28], ['LowerArm_R', 前后, -100], ['UpperArm_L', 前后, -26], ['LowerArm_L', 前后, -52], ['UpperLeg_R', 前后, -6], ['LowerLeg_R', 前后, 12], ['UpperLeg_L', 前后, 6], ['LowerLeg_L', 前后, 10]),
    关键(0.3, ['Spine', 前后, 8], ['Chest', 扭转, -26], ['Head', 扭转, 10], ['UpperArm_R', 前后, -88], ['UpperArm_R', 侧向, -10], ['LowerArm_R', 前后, -10], ['UpperArm_L', 前后, -34], ['LowerArm_L', 前后, -84], ['UpperLeg_R', 前后, -12], ['LowerLeg_R', 前后, 16], ['UpperLeg_L', 前后, 8], ['LowerLeg_L', 前后, 12]),
    关键(0.62, ['Spine', 前后, 6], ['Chest', 扭转, -32], ['UpperArm_R', 前后, -58], ['UpperArm_R', 侧向, -4], ['LowerArm_R', 前后, -34], ['UpperArm_L', 前后, -30], ['LowerArm_L', 前后, -70], ['UpperLeg_R', 前后, -8], ['LowerLeg_R', 前后, 12], ['UpperLeg_L', 前后, 4], ['LowerLeg_L', 前后, 8]),
    关键(1, ['Spine', 前后, 2], ['Chest', 扭转, 0], ['UpperArm_R', 前后, -10], ['LowerArm_R', 前后, -14], ['UpperArm_L', 前后, -8], ['LowerArm_L', 前后, -12], ['UpperLeg_R', 前后, -2], ['LowerLeg_R', 前后, 4], ['UpperLeg_L', 前后, 2], ['LowerLeg_L', 前后, 4])
  ] },
  meleeKick: { 时长: 0.55, 循环: false, 关键帧: [
    关键(0, ['Hips', 前后, 4], ['Spine', 前后, -6], ['Chest', 前后, -4], ['UpperArm_L', 前后, -26], ['UpperArm_R', 前后, -26], ['LowerArm_L', 前后, -48], ['LowerArm_R', 前后, -48], ['UpperLeg_R', 前后, -20], ['LowerLeg_R', 前后, 30], ['Foot_R', 前后, -8], ['UpperLeg_L', 前后, 4], ['LowerLeg_L', 前后, 8]),
    关键(0.3, ['Hips', 前后, -8], ['Spine', 前后, -18], ['Chest', 前后, -8], ['Head', 前后, 6], ['UpperArm_L', 前后, 34], ['UpperArm_L', 侧向, -18], ['UpperArm_R', 前后, 34], ['UpperArm_R', 侧向, 18], ['LowerArm_L', 前后, -36], ['LowerArm_R', 前后, -36], ['UpperLeg_R', 前后, -82], ['LowerLeg_R', 前后, -16], ['Foot_R', 前后, -22], ['UpperLeg_L', 前后, 10], ['LowerLeg_L', 前后, 12]),
    关键(0.62, ['Hips', 前后, 2], ['Spine', 前后, -10], ['UpperArm_L', 前后, 12], ['UpperArm_R', 前后, 12], ['LowerArm_L', 前后, -40], ['LowerArm_R', 前后, -40], ['UpperLeg_R', 前后, -30], ['LowerLeg_R', 前后, 42], ['Foot_R', 前后, -10], ['UpperLeg_L', 前后, 4], ['LowerLeg_L', 前后, 8]),
    关键(1, ['Hips', 前后, 0], ['Spine', 前后, -2], ['UpperArm_L', 前后, 0], ['UpperArm_R', 前后, 0], ['LowerArm_L', 前后, -12], ['LowerArm_R', 前后, -12], ['UpperLeg_R', 前后, -4], ['LowerLeg_R', 前后, 6], ['UpperLeg_L', 前后, 0], ['LowerLeg_L', 前后, 2])
  ] },
  death: { 时长: 1.1, 循环: false, 关键帧: [
    关键(0, ['Spine', 前后, -14], ['Head', 前后, -16], ['UpperArm_L', 前后, 18], ['UpperArm_L', 侧向, -18], ['UpperArm_R', 前后, 18], ['UpperArm_R', 侧向, 18], ['LowerArm_L', 前后, -20], ['LowerArm_R', 前后, -20], ['UpperLeg_L', 前后, 10], ['UpperLeg_R', 前后, 10], ['LowerLeg_L', 前后, 16], ['LowerLeg_R', 前后, 16]),
    关键(0.35, ['Hips', 前后, 24], ['Spine', 前后, -30], ['Chest', 前后, -12], ['Head', 前后, -24], ['UpperArm_L', 前后, 44], ['UpperArm_L', 侧向, -36], ['UpperArm_R', 前后, 44], ['UpperArm_R', 侧向, 36], ['LowerArm_L', 前后, -18], ['LowerArm_R', 前后, -18], ['UpperLeg_L', 前后, 34], ['LowerLeg_L', 前后, 72], ['UpperLeg_R', 前后, 26], ['LowerLeg_R', 前后, 64]),
    关键(0.7, ['Hips', 前后, 60], ['Spine', 前后, -18], ['Chest', 前后, -8], ['Head', 前后, -14], ['UpperArm_L', 前后, 66], ['UpperArm_L', 侧向, -44], ['UpperArm_R', 前后, 66], ['UpperArm_R', 侧向, 44], ['LowerArm_L', 前后, -10], ['LowerArm_R', 前后, -10], ['UpperLeg_L', 前后, 52], ['LowerLeg_L', 前后, 96], ['UpperLeg_R', 前后, 40], ['LowerLeg_R', 前后, 88]),
    关键(1, ['Hips', 前后, 78], ['Spine', 前后, -10], ['Chest', 前后, -4], ['Head', 前后, -8], ['UpperArm_L', 前后, 74], ['UpperArm_L', 侧向, -52], ['UpperArm_R', 前后, 74], ['UpperArm_R', 侧向, 52], ['LowerArm_L', 前后, -6], ['LowerArm_R', 前后, -6], ['UpperLeg_L', 前后, 62], ['LowerLeg_L', 前后, 104], ['UpperLeg_R', 前后, 50], ['LowerLeg_R', 前后, 96])
  ] },
  enterVehicle: { 时长: 1.2, 循环: false, 关键帧: [
    关键(0, ['Spine', 前后, 6], ['UpperArm_L', 前后, -40], ['LowerArm_L', 前后, -40], ['UpperArm_R', 前后, -40], ['LowerArm_R', 前后, -40], ['UpperLeg_L', 前后, -30], ['LowerLeg_L', 前后, 56], ['UpperLeg_R', 前后, -10], ['LowerLeg_R', 前后, 22]),
    关键(0.4, ['Hips', 前后, 12], ['Spine', 前后, 20], ['Head', 前后, -12], ['UpperArm_L', 前后, -54], ['LowerArm_L', 前后, -56], ['UpperArm_R', 前后, -54], ['LowerArm_R', 前后, -56], ['UpperLeg_L', 前后, -76], ['LowerLeg_L', 前后, 118], ['Foot_L', 前后, -12], ['UpperLeg_R', 前后, -58], ['LowerLeg_R', 前后, 104], ['Foot_R', 前后, -12]),
    关键(0.72, ['Hips', 前后, 16], ['Spine', 前后, 12], ['UpperArm_L', 前后, -46], ['LowerArm_L', 前后, -62], ['UpperArm_R', 前后, -46], ['LowerArm_R', 前后, -62], ['UpperLeg_L', 前后, -92], ['LowerLeg_L', 前后, 128], ['UpperLeg_R', 前后, -74], ['LowerLeg_R', 前后, 116]),
    关键(1, ['Hips', 前后, 6], ['Spine', 前后, 6], ['UpperArm_L', 前后, -30], ['LowerArm_L', 前后, -50], ['UpperArm_R', 前后, -30], ['LowerArm_R', 前后, -50], ['UpperLeg_L', 前后, -84], ['LowerLeg_L', 前后, 120], ['UpperLeg_R', 前后, -66], ['LowerLeg_R', 前后, 108])
  ] },
  exitVehicle: { 时长: 1.2, 循环: false, 关键帧: [
    关键(0, ['Hips', 前后, 6], ['Spine', 前后, 6], ['UpperArm_L', 前后, -30], ['LowerArm_L', 前后, -50], ['UpperArm_R', 前后, -30], ['LowerArm_R', 前后, -50], ['UpperLeg_L', 前后, -84], ['LowerLeg_L', 前后, 120], ['UpperLeg_R', 前后, -66], ['LowerLeg_R', 前后, 108]),
    关键(0.3, ['Hips', 前后, 12], ['Spine', 前后, 16], ['UpperArm_L', 前后, -48], ['LowerArm_L', 前后, -58], ['UpperArm_R', 前后, -48], ['LowerArm_R', 前后, -58], ['UpperLeg_L', 前后, -96], ['LowerLeg_L', 前后, 132], ['UpperLeg_R', 前后, -78], ['LowerLeg_R', 前后, 120]),
    关键(0.62, ['Hips', 前后, 4], ['Spine', 前后, 12], ['Head', 前后, -8], ['UpperArm_L', 前后, -24], ['LowerArm_L', 前后, -34], ['UpperArm_R', 前后, -24], ['LowerArm_R', 前后, -34], ['UpperLeg_L', 前后, -46], ['LowerLeg_L', 前后, 74], ['UpperLeg_R', 前后, -20], ['LowerLeg_R', 前后, 36]),
    关键(1, ['Spine', 前后, 4], ['UpperArm_L', 前后, -8], ['LowerArm_L', 前后, -12], ['UpperArm_R', 前后, -8], ['LowerArm_R', 前后, -12], ['UpperLeg_L', 前后, -6], ['LowerLeg_L', 前后, 10], ['UpperLeg_R', 前后, -6], ['LowerLeg_R', 前后, 10])
  ] },
  draggedOut: { 时长: 1, 循环: false, 关键帧: [
    关键(0, ['Hips', 前后, 8], ['Spine', 前后, -10], ['Chest', 前后, -6], ['Head', 前后, -14], ['UpperArm_L', 前后, -46], ['UpperArm_L', 侧向, -22], ['LowerArm_L', 前后, -62], ['UpperArm_R', 前后, -46], ['UpperArm_R', 侧向, 22], ['LowerArm_R', 前后, -62], ['UpperLeg_L', 前后, -78], ['LowerLeg_L', 前后, 112], ['UpperLeg_R', 前后, -70], ['LowerLeg_R', 前后, 104]),
    关键(0.28, ['Hips', 前后, -12], ['Spine', 前后, -30], ['Chest', 前后, -14], ['Head', 前后, -22], ['UpperArm_L', 前后, 36], ['UpperArm_L', 侧向, -58], ['LowerArm_L', 前后, -18], ['UpperArm_R', 前后, 36], ['UpperArm_R', 侧向, 58], ['LowerArm_R', 前后, -18], ['UpperLeg_L', 前后, -56], ['LowerLeg_L', 前后, 86], ['Foot_L', 前后, -14], ['UpperLeg_R', 前后, -34], ['LowerLeg_R', 前后, 62], ['Foot_R', 前后, -12]),
    关键(0.62, ['Hips', 前后, 16], ['Spine', 前后, -20], ['Chest', 前后, -8], ['Head', 前后, -10], ['UpperArm_L', 前后, 54], ['UpperArm_L', 侧向, -40], ['LowerArm_L', 前后, -34], ['UpperArm_R', 前后, 50], ['UpperArm_R', 侧向, 40], ['LowerArm_R', 前后, -34], ['UpperLeg_L', 前后, -26], ['LowerLeg_L', 前后, 54], ['Foot_L', 前后, -8], ['UpperLeg_R', 前后, -12], ['LowerLeg_R', 前后, 30], ['Foot_R', 前后, -6]),
    关键(1, ['Hips', 前后, 10], ['Spine', 前后, -6], ['Chest', 前后, -2], ['Head', 前后, 4], ['UpperArm_L', 前后, 20], ['UpperArm_L', 侧向, -18], ['LowerArm_L', 前后, -26], ['UpperArm_R', 前后, 16], ['UpperArm_R', 侧向, 18], ['LowerArm_R', 前后, -26], ['UpperLeg_L', 前后, -8], ['LowerLeg_L', 前后, 16], ['UpperLeg_R', 前后, 4], ['LowerLeg_R', 前后, 10])
  ] },
  walk: { 时长: 1, 循环: true, 关键帧: 循环(
    关键(0, ['Hips', 前后, 2], ['Spine', 前后, 3], ['Chest', 前后, 1], ['UpperArm_L', 前后, 22], ['LowerArm_L', 前后, -16], ['UpperArm_R', 前后, -22], ['LowerArm_R', 前后, -16], ['UpperLeg_L', 前后, -26], ['LowerLeg_L', 前后, 14], ['Foot_L', 前后, 6], ['UpperLeg_R', 前后, 24], ['LowerLeg_R', 前后, 28], ['Foot_R', 前后, -6]),
    关键(0.5, ['Hips', 前后, 2], ['Spine', 前后, 3], ['Chest', 前后, 1], ['UpperArm_L', 前后, -22], ['LowerArm_L', 前后, -16], ['UpperArm_R', 前后, 22], ['LowerArm_R', 前后, -16], ['UpperLeg_L', 前后, 24], ['LowerLeg_L', 前后, 28], ['Foot_L', 前后, -6], ['UpperLeg_R', 前后, -26], ['LowerLeg_R', 前后, 14], ['Foot_R', 前后, 6])
  ) },
  run: { 时长: 0.72, 循环: true, 关键帧: 循环(
    关键(0, ['Hips', 前后, -2], ['Spine', 前后, -4], ['Chest', 前后, -2], ['UpperArm_L', 前后, 40], ['LowerArm_L', 前后, 55], ['UpperArm_R', 前后, -44], ['LowerArm_R', 前后, 60], ['UpperLeg_L', 前后, -40], ['LowerLeg_L', 前后, 10], ['Foot_L', 前后, 10], ['UpperLeg_R', 前后, 30], ['LowerLeg_R', 前后, 52], ['Foot_R', 前后, -10]),
    关键(0.5, ['Hips', 前后, -2], ['Spine', 前后, -4], ['Chest', 前后, -2], ['UpperArm_L', 前后, -44], ['LowerArm_L', 前后, 60], ['UpperArm_R', 前后, 40], ['LowerArm_R', 前后, 55], ['UpperLeg_L', 前后, 30], ['LowerLeg_L', 前后, 52], ['Foot_L', 前后, -10], ['UpperLeg_R', 前后, -40], ['LowerLeg_R', 前后, 10], ['Foot_R', 前后, 10])
  ) },
  swim: { 时长: 1.1, 循环: true, 关键帧: [
    关键(0, ['Hips', 前后, 84], ['Spine', 前后, 6], ['Chest', 前后, 4], ['Head', 前后, -34], ['UpperArm_L', 前后, -118], ['UpperArm_L', 侧向, -24], ['LowerArm_L', 前后, -26], ['UpperArm_R', 前后, 26], ['UpperArm_R', 侧向, 20], ['LowerArm_R', 前后, -24], ['UpperLeg_L', 前后, 12], ['LowerLeg_L', 前后, 18], ['UpperLeg_R', 前后, -14], ['LowerLeg_R', 前后, 34]),
    关键(0.5, ['Hips', 前后, 84], ['Spine', 前后, 6], ['Chest', 前后, 4], ['Head', 前后, -34], ['UpperArm_L', 前后, 26], ['UpperArm_L', 侧向, -20], ['LowerArm_L', 前后, -24], ['UpperArm_R', 前后, -118], ['UpperArm_R', 侧向, 24], ['LowerArm_R', 前后, -26], ['UpperLeg_L', 前后, -14], ['LowerLeg_L', 前后, 34], ['UpperLeg_R', 前后, 12], ['LowerLeg_R', 前后, 18]),
    关键(1, ['Hips', 前后, 84], ['Spine', 前后, 6], ['Chest', 前后, 4], ['Head', 前后, -34], ['UpperArm_L', 前后, -118], ['UpperArm_L', 侧向, -24], ['LowerArm_L', 前后, -26], ['UpperArm_R', 前后, 26], ['UpperArm_R', 侧向, 20], ['LowerArm_R', 前后, -24], ['UpperLeg_L', 前后, 12], ['LowerLeg_L', 前后, 18], ['UpperLeg_R', 前后, -14], ['LowerLeg_R', 前后, 34])
  ] },
  climb: { 时长: 1, 循环: true, 关键帧: [
    关键(0, ['Spine', 前后, 8], ['Head', 前后, -10], ['UpperArm_L', 前后, -148], ['LowerArm_L', 前后, -30], ['UpperArm_R', 前后, -128], ['LowerArm_R', 前后, -46], ['UpperLeg_L', 前后, -70], ['LowerLeg_L', 前后, 96], ['UpperLeg_R', 前后, -28], ['LowerLeg_R', 前后, 52]),
    关键(0.5, ['Spine', 前后, 8], ['Head', 前后, -10], ['UpperArm_L', 前后, -128], ['LowerArm_L', 前后, -46], ['UpperArm_R', 前后, -148], ['LowerArm_R', 前后, -30], ['UpperLeg_L', 前后, -28], ['LowerLeg_L', 前后, 52], ['UpperLeg_R', 前后, -70], ['LowerLeg_R', 前后, 96]),
    关键(1, ['Spine', 前后, 8], ['Head', 前后, -10], ['UpperArm_L', 前后, -148], ['LowerArm_L', 前后, -30], ['UpperArm_R', 前后, -128], ['LowerArm_R', 前后, -46], ['UpperLeg_L', 前后, -70], ['LowerLeg_L', 前后, 96], ['UpperLeg_R', 前后, -28], ['LowerLeg_R', 前后, 52])
  ] },
  sprint: { 时长: 0.62, 循环: true, 关键帧: [
    关键(0, ['Hips', 前后, -4], ['Spine', 前后, -6], ['Chest', 前后, -3], ['UpperArm_L', 前后, 52], ['LowerArm_L', 前后, 62], ['UpperArm_R', 前后, -58], ['LowerArm_R', 前后, 74], ['UpperLeg_L', 前后, -42], ['LowerLeg_L', 前后, -26], ['Foot_L', 前后, 14], ['UpperLeg_R', 前后, 34], ['LowerLeg_R', 前后, 62], ['Foot_R', 前后, -12]),
    关键(0.25, ['Hips', 前后, -4], ['Spine', 前后, -7], ['Chest', 前后, -3], ['UpperArm_L', 前后, 6], ['LowerArm_L', 前后, 68], ['UpperArm_R', 前后, -4], ['LowerArm_R', 前后, 80], ['UpperLeg_L', 前后, 4], ['LowerLeg_L', 前后, 34], ['Foot_L', 前后, -18], ['UpperLeg_R', 前后, -6], ['LowerLeg_R', 前后, 22], ['Foot_R', 前后, 10]),
    关键(0.5, ['Hips', 前后, -4], ['Spine', 前后, -6], ['Chest', 前后, -3], ['UpperArm_L', 前后, -58], ['LowerArm_L', 前后, 74], ['UpperArm_R', 前后, 52], ['LowerArm_R', 前后, 62], ['UpperLeg_L', 前后, 34], ['LowerLeg_L', 前后, 62], ['Foot_L', 前后, -12], ['UpperLeg_R', 前后, -42], ['LowerLeg_R', 前后, -26], ['Foot_R', 前后, 14]),
    关键(0.75, ['Hips', 前后, -4], ['Spine', 前后, -7], ['Chest', 前后, -3], ['UpperArm_L', 前后, -4], ['LowerArm_L', 前后, 80], ['UpperArm_R', 前后, 6], ['LowerArm_R', 前后, 68], ['UpperLeg_L', 前后, -6], ['LowerLeg_L', 前后, 22], ['Foot_L', 前后, 10], ['UpperLeg_R', 前后, 4], ['LowerLeg_R', 前后, 34], ['Foot_R', 前后, -18])
  ] }
});

export const 程序化动作清单 = Object.keys(程序化动作定义);

export function 是程序化动作(动作) {
  return Object.hasOwn(程序化动作定义, 动作);
}

export function 骨架缺失(模型) {
  const 有 = new Set();
  模型.traverse(节点 => { if (节点.isBone && 节点.name) 有.add(节点.name); });
  return 必需骨架骨名.filter(名 => !有.has(名));
}

function 采样(动作, 归一化时间) {
  const 帧 = 动作.关键帧;
  if (归一化时间 <= 帧[0].时刻) return 帧[0].项;
  for (let i = 1; i < 帧.length; i++) {
    if (归一化时间 <= 帧[i].时刻) {
      const 前 = 帧[i - 1], 后 = 帧[i];
      const 跨度 = 后.时刻 - 前.时刻;
      const 比 = 跨度 <= 0 ? 0 : (归一化时间 - 前.时刻) / 跨度;
      const 表 = new Map();
      for (const 项 of 前.项) 表.set(`${项[0]}|${项[1]}`, 项[2]);
      for (const 项 of 后.项) {
        const 键 = `${项[0]}|${项[1]}`;
        const 前值 = 表.get(键) ?? 0;
        表.set(键, 前值 + (项[2] - 前值) * 比);
      }
      return [...表.entries()].map(([键, 值]) => { const [骨, 轴] = 键.split('|'); return [骨, 轴, 值]; });
    }
  }
  return 帧[帧.length - 1].项;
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

export function 动作姿态(动作名, 归一化时间) {
  const 定义 = 程序化动作定义[动作名];
  if (!定义) return [];
  const 时间 = 定义.循环 ? ((归一化时间 % 1) + 1) % 1 : Math.max(0, Math.min(1, 归一化时间));
  return 采样(定义, 时间);
}

export function 采集骨架(模型) {
  模型.updateMatrixWorld(true);
  const 根逆转 = new THREE.Quaternion();
  模型.getWorldQuaternion(根逆转).invert();
  const 表 = new Map();
  模型.traverse(节点 => {
    if (!节点.isBone || !节点.name) return;
    const 世界 = new THREE.Quaternion();
    节点.getWorldQuaternion(世界);
    表.set(节点.name, { 骨: 节点, 世界: 世界.premultiply(根逆转), 父世界: 节点.parent?.isBone && 节点.parent.name ? new THREE.Quaternion() : new THREE.Quaternion() });
  });
  for (const [名, 条目] of 表) {
    const 父 = 表.get(名) ? 条目.骨.parent : null;
    if (父 && 父.isBone && 表.has(父.name)) 条目.父世界.copy(表.get(父.name).世界);
  }
  return 表;
}

export function 创建程序化动作片段(动作名, 目标骨骼) {
  const 定义 = 程序化动作定义[动作名];
  if (!定义 || !目标骨骼 || 目标骨骼.size === 0) return null;
  const 骨骼映射 = new Map();
  for (const 名 of 动作骨架骨名) {
    const 条目 = 目标骨骼.get(名);
    if (条目) 骨骼映射.set(名, 条目);
  }
  if (骨骼映射.size === 0) return null;
  const 静止 = new Map();
  for (const [名, 条目] of 骨骼映射) 静止.set(名, 条目.骨.quaternion.clone());
  const 帧率 = 24;
  const 帧数 = Math.max(2, Math.round(定义.时长 * 帧率) + 1);
  const 轨道 = new Map();
  for (const 名 of 骨骼映射.keys()) 轨道.set(名, { 时间: new Float32Array(帧数), 数值: new Float32Array(帧数 * 4) });
  const 累计 = new Map();
  const 换算 = new THREE.Quaternion();
  const 逆 = new THREE.Quaternion();
  for (let 帧 = 0; 帧 < 帧数; 帧++) {
    const 秒 = (帧 / (帧数 - 1)) * 定义.时长;
    累计.clear();
    for (const [名, 条目] of 骨骼映射) 条目.骨.quaternion.copy(静止.get(名));
    for (const 项 of 动作姿态(动作名, 帧 / (帧数 - 1))) {
      if (!骨骼映射.has(项[0])) continue;
      const 已有 = 累计.get(项[0]);
      if (已有) 已有.multiply(姿态四元(项[0], 项));
      else 累计.set(项[0], 姿态四元(项[0], 项).clone());
    }
    for (const [名, 条目] of 骨骼映射) {
      const 世界增量 = 累计.get(名);
      if (世界增量) {
        逆.copy(条目.父世界).invert();
        换算.copy(逆).multiply(世界增量).multiply(条目.父世界).multiply(静止.get(名));
        条目.骨.quaternion.copy(换算);
      }
      const 轨道项 = 轨道.get(名);
      轨道项.时间[帧] = 秒;
      条目.骨.quaternion.toArray(轨道项.数值, 帧 * 4);
    }
  }
  for (const [名, 条目] of 骨骼映射) 条目.骨.quaternion.copy(静止.get(名));
  const 片段轨道 = [];
  for (const [名, 轨道项] of 轨道) 片段轨道.push(new THREE.QuaternionKeyframeTrack(`${名}.quaternion`, Array.from(轨道项.时间), Array.from(轨道项.数值)));
  const 片段 = new THREE.AnimationClip(动作名, 定义.时长, 片段轨道);
  片段.userData = { 循环: 定义.循环, 程序化: true };
  return 片段;
}

export function 追加程序化动作(动作表, 模型, 包装) {
  const 骨骼 = 采集骨架(模型);
  const 已加 = [];
  for (const 动作名 of 程序化动作清单) {
    if (动作表.has(动作名)) continue;
    const 片段 = 创建程序化动作片段(动作名, 骨骼);
    if (!片段) continue;
    动作表.set(动作名, typeof 包装 === 'function' ? 包装(片段) : 片段);
    已加.push(动作名);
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

export function 程序化循环(动作名) {
  return 程序化动作定义[动作名]?.循环 === true;
}
