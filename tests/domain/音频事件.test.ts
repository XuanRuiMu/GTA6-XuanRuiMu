import test from 'node:test';
import assert from 'node:assert/strict';

const { createEventResources, playEvent } = await import('../../client/world/js/audio-events.js');
const { 事件音量表 } = await import('../../shared/domain/手感参数.js');

class 假节点 {
  gain = {
    value: 1,
    setValueAtTime() {},
    setTargetAtTime() {},
    cancelScheduledValues() {},
    linearRampToValueAtTime() {}
  };
  buffer: unknown = null;
  playbackRate = { value: 1 };
  onended: (() => void) | null = null;
  启动 = 0;
  停止 = 0;
  connect(目标: unknown) {
    return 目标;
  }
  disconnect() {}
  start() {
    this.启动 += 1;
  }
  stop() {
    this.停止 += 1;
  }
}

class 假上下文 {
  sampleRate = 24000;
  currentTime = 0;
  createBuffer(声道: number, 长度: number, 采样率: number) {
    const 数据 = new Float32Array(长度);
    return { sampleRate: 采样率, length: 长度, numberOfChannels: 声道, duration: 长度 / 采样率, getChannelData: () => 数据 };
  }
  createGain() {
    return new 假节点();
  }
  createBufferSource() {
    return new 假节点();
  }
}

function 建资源() {
  const 上下文 = new 假上下文();
  const 资源 = createEventResources(上下文 as unknown as BaseAudioContext, {} as Record<string, unknown>);
  return { 上下文, 资源 };
}

test('音频事件_拳击种类有音量定义与可用缓冲', () => {
  assert.equal(事件音量表.punch.分组, '事件');
  assert.ok(事件音量表.punch.层级 > 0);
  const { 资源 } = 建资源();
  assert.equal(Array.isArray(资源.punches), true);
  assert.ok(资源.punches.length >= 1);
  for (const 缓冲 of 资源.punches) {
    assert.ok(缓冲.duration > 0.05 && 缓冲.duration < 0.6);
    const 数据 = 缓冲.getChannelData(0) as Float32Array;
    const 峰值 = 数据.reduce((最大: number, 值: number) => Math.max(最大, Math.abs(值)), 0);
    assert.ok(峰值 > 0.25, `拳击缓冲峰值过小：${峰值}`);
  }
});

test('音频事件_拳击可播放且结束时间落在缓冲时长内', () => {
  const { 上下文, 资源 } = 建资源();
  const 输出 = new 假节点();
  const 事件 = playEvent(上下文 as unknown as AudioContext, 资源, 'punch', 输出 as unknown as AudioNode, { seed: 7, intensity: 0.7 });
  assert.ok(事件.endTime > 0);
  assert.ok(事件.endTime <= 0.6);
  事件.dispose(true);
});

test('音频事件_未知种类静默返回', () => {
  const { 上下文, 资源 } = 建资源();
  const 输出 = new 假节点();
  const 事件 = playEvent(上下文 as unknown as AudioContext, 资源, '不存在的声音', 输出 as unknown as AudioNode, { seed: 1 });
  assert.equal(事件.endTime, 0);
});
