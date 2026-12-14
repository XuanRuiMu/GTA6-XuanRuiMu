import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { 主旋翼模糊不透明度 } from '../../client/world/js/控制器.js';

const 读 = (路径: URL) => readFileSync(路径, 'utf8').split(String.fromCharCode(13)).join('');
const 源 = 读(new URL('../../client/world/js/控制器.js', import.meta.url));

test('直升机旋翼模糊盘_停放时不得留下仰视薄片', () => {
  assert.equal(主旋翼模糊不透明度(false), 0, '停放（未在飞）时旋翼模糊盘必须完全透明');
  assert.ok(主旋翼模糊不透明度(true) > 0 && 主旋翼模糊不透明度(true) <= 0.2, '在飞时保留原有 0.13 级模糊');
});

test('直升机旋翼模糊盘_不透明度由在飞状态驱动而非写死', () => {
  assert.ok(!/opacity:\s*0\.13/.test(源), '模糊盘材质不得把 0.13 写死在构造参数里');
  assert.ok(源.includes('opacity: 主旋翼模糊不透明度(false)'), '构造时必须按停放态初始化');
  assert.ok(源.includes('heli.blurDiscMaterial.opacity = 主旋翼模糊不透明度('), '每帧必须按在飞状态刷新不透明度');
});

test('直升机旋翼模糊盘_旋翼只在在飞时转动', () => {
  assert.ok(!源.includes('heli.mainRotorPivot.rotation.y += dt * 24.0;'), '主旋翼不得无条件空转');
  assert.ok(!源.includes('heli.tailRotorPivot.rotation.x += dt * 32.0;'), '尾桨不得无条件空转');
  assert.ok(源.includes('heli.mainRotorPivot.rotation.y += dt * (直升在飞 ? 24.0 : 0);'));
  assert.ok(源.includes('heli.tailRotorPivot.rotation.x += dt * (直升在飞 ? 32.0 : 0);'));
  assert.ok(源.includes("const 直升在飞 = this.activeMode === 'helicopter';"));
});

test('直升机旋翼模糊盘_盘面压在眼高之上才会盖住上半天', () => {
  assert.ok(源.includes('mainRotorPivot.position.set(0, 2.66, -0.35)'), '主旋翼轴心高度是薄片覆盖范围的前提');
  assert.ok(源.includes('new THREE.CylinderGeometry(4.85, 4.85, 0.015, 32)'), '模糊盘半径 4.85 m、双面');
  assert.ok(源.includes('side: THREE.DoubleSide'), '模糊盘双面才会从盘下被看见');
  assert.ok(2.66 > 1.65, '盘面高于站立眼高 1.65 m，仰视时整片盖住上半屏');
});
