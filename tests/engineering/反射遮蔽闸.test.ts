import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const 读 = (路径: URL) => readFileSync(路径, 'utf8').split(String.fromCharCode(13)).join('');
const 主入口 = 读(new URL('../../client/world/js/主入口.js', import.meta.url));
const 后处理 = 读(new URL('../../client/world/js/后处理.js', import.meta.url));

test('反射遮蔽闸_低档硬闸接通 updateBeforeType，高档恢复 FRAME', () => {
  assert.ok(
    主入口.includes('ssrPass.updateBeforeType = 反射开 ? THREE.NodeUpdateType.FRAME : THREE.NodeUpdateType.NONE'),
    'ssrPass 必须有 updateBeforeType 硬闸'
  );
  assert.ok(主入口.includes('const 遮蔽相关节点 = [aoPass, occlusion];'), '遮蔽节点必须覆盖 AO 与降噪');
  assert.ok(主入口.includes('节点.updateBeforeType = 遮蔽开 ? THREE.NodeUpdateType.FRAME : THREE.NodeUpdateType.NONE'), '遮蔽节点必须同闸');
  assert.ok(主入口.includes('const 反射开 = 开关.反射 !== false && 预设.反射;'), '反射开必须是「用户开关 && 预设」');
  assert.ok(主入口.includes('const 遮蔽开 = 开关.环境光遮蔽 !== false && 预设.后处理.环境光遮蔽;'), '遮蔽开必须是「用户开关 && 预设」');
  assert.ok(主入口.includes('应用反射遮蔽(反射开, 遮蔽开);'), '应用画质里必须驱动闸门');
});

test('反射遮蔽闸_权重是二值闸且参与合成', () => {
  assert.ok(后处理.includes('反射权重.value = 反射 > 0 ? 1 : 0;'), '反射权重必须二值');
  assert.ok(后处理.includes('遮蔽权重.value = 遮蔽 > 0 ? 1 : 0;'), '遮蔽权重必须二值');
  assert.ok(后处理.includes('reflections.rgb.mul(反射权重)'), '合成必须乘反射权重（关掉时不采信未渲染 target）');
  assert.ok(后处理.includes('mix(float(1.0), occlusion, 遮蔽权重)'), 'AO 关掉时必须等价于 1');
  assert.ok(主入口.includes('colorGrade.设置输入权重?.({ 反射: 反射开 ? 1 : 0, 遮蔽: 遮蔽开 ? 1 : 0 });'), '闸门必须同时改权重');
});

test('SSR模糊_mip层数按 WebGPU 上限夹住', () => {
  assert.ok(主入口.includes('const 允许 = Math.max(1, Math.floor(Math.log2(Math.max(宽, 高))) + 1);'), '必须按纹理真实尺寸算允许层数');
  assert.ok(主入口.includes('const 目标 = Math.max(1, Math.min(SSR模糊层数期望, 允许));'), '必须 min(想要, 允许)');
  assert.ok(主入口.includes('纹理.mipmaps.length = 目标;'), '必须把 mip 数组夹到上界');
  const 逐帧调用 = 主入口.includes('夹SSR模糊层数();') && 主入口.includes('renderPipeline.render();');
  assert.ok(逐帧调用, '渲染一帧里必须逐帧再夹一次（窗口缩放后也要跟上）');
  const 逐帧位置 = 主入口.indexOf('夹SSR模糊层数();', 主入口.indexOf('const 渲染一帧'));
  assert.ok(逐帧位置 > 0, '渲染一帧内必须有夹取调用');
  assert.ok(主入口.indexOf('renderPipeline.render();', 逐帧位置) > 逐帧位置, '夹取必须排在提交之前');
  assert.ok(主入口.includes('SSR纹理缺失已告警'), '私有字段取不到时必须告警一次，不许静默失效');
  assert.ok(!/try\s*{[^}]*mipmaps/.test(主入口), '不允许用 try/catch 包 mip 配置');
  const 允许层 = (宽: number, 高: number) => Math.max(1, Math.floor(Math.log2(Math.max(Math.max(1, 宽), Math.max(1, 高)))) + 1);
  const 尺寸表: Array<[number, number]> = [[1, 1], [2, 1], [4, 4], [274, 171], [317, 198], [1440, 900]];
  for (const [宽, 高] of 尺寸表) {
    const 允许 = 允许层(宽, 高);
    const 目标 = Math.max(1, Math.min(5, 允许));
    assert.ok(目标 <= 允许, `${宽}x${高} 目标 ${目标} 不得超过允许 ${允许}`);
  }
  assert.equal(允许层(1, 1), 1, '1x1 只允许 1 层（这正是报错场景）');
});
