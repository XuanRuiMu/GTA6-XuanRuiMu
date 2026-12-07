import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { 创建小动物群 } from '../../client/world/js/街道家具.js';

test('街面小动物_昼夜翻转触发栖息与觅食迁移', () => {
  const 场景 = new THREE.Scene();
  const 群 = 创建小动物群(场景) as { 每帧(dt: number, 中心: { x: number; z: number }, 小时: number, 夜间: boolean): void; 统计(): { 总数: number; 行为: Record<string, number> }; 销毁(): void };
  const 中心 = { x: 0, z: 0 };
  try {
    群.每帧(0.5, 中心, 12, false);
    const 白天 = 群.统计();
    assert.ok(白天.总数 > 0, '白天应布点出小动物');
    群.每帧(0.1, 中心, 22, true);
    const 入夜 = 群.统计();
    assert.equal(入夜.行为.栖息, 入夜.总数, `入夜应全部栖息：${JSON.stringify(入夜.行为)}`);
    群.每帧(0.1, 中心, 12, false);
    const 天亮 = 群.统计();
    assert.equal(天亮.行为.栖息 ?? 0, 0, `天亮应离开栖息：${JSON.stringify(天亮.行为)}`);
    assert.equal(天亮.总数, 入夜.总数, '昼夜翻转只改变行为，不增减个体');
  } finally {
    群.销毁();
  }
});
