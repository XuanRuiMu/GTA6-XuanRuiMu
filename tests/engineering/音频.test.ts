import assert from 'node:assert/strict';
import { 生成包络, 衰减包络值, 起音时刻 } from '../../client/audio/合成/包络.js';
import { 白噪声, 粉噪声, 棕噪声, 生成噪声 } from '../../client/audio/合成/噪声.js';
import { 生成脉冲响应, 能量包络, 尾部能量 } from '../../client/audio/合成/混响.js';
import { 声部池 } from '../../client/audio/声部池.js';
import { 空间增益, 空间截止, 空间化参数, 多普勒倍率 } from '../../client/audio/空间.js';
import { 生成电台曲目, 曲目校验和 } from '../../client/audio/合成/音乐.js';
import { 生成脚步, 选择脚步材质, 脚步间隔 } from '../../client/audio/合成/脚步.js';
import { 生成枪声, 生成命中 } from '../../client/audio/合成/枪声.js';
import { 生成说话, 生成元音 } from '../../client/audio/合成/共振峰.js';
import { 生成引擎环路, 转速到层, 生成警笛, 生成鸣笛 } from '../../client/audio/合成/载具.js';
import { 生成城市底噪, 生成室内底噪 } from '../../client/audio/合成/环境.js';
import { 均方根, 谱质心, 频带能量 } from '../../client/audio/合成/滤波.js';
import { 音频采样率, 脚步材质清单, 声部上限表, 空间参数 } from '../../client/audio/合成参数.js';
import { 音响引擎 } from '../../client/audio/音响引擎.js';
import { 电台表 } from '../../client/audio/合成参数.js';

const 在浏览器测试框架 = typeof process !== 'undefined' && !!process.env.VITEST;
const 测试 = (在浏览器测试框架 ? (await import('vitest')).test : (await import('node:test')).test) as (名称: string, 执行: () => void | Promise<void>) => void;

function 峰值(样本: Float32Array): number {
  let 最大 = 0;
  for (let 索引 = 0; 索引 < 样本.length; 索引 += 1) 最大 = Math.max(最大, Math.abs(样本[索引]));
  return 最大;
}

function 校验和(样本: Float32Array): number {
  let 累计 = 0;
  for (let 索引 = 0; 索引 < 样本.length; 索引 += 7) 累计 = (累计 * 31 + Math.round(样本[索引] * 100000)) % 2147483647;
  return 累计;
}

测试('包络_起音时间与指数衰减符合参数', () => {
  const 包络 = 生成包络(Math.round(音频采样率 * 0.6), 音频采样率, { 起音秒: 0.02, 衰减秒: 0.1, 峰值: 1, 时长秒: 0.6 });
  assert.equal(包络[0], 0);
  const 起音 = 起音时刻(包络, 音频采样率, 0.98);
  assert.ok(Math.abs(起音 - 0.02) < 0.002, `起音应约 0.02 秒，实际 ${起音}`);
  assert.ok(包络[Math.round(0.02 * 音频采样率)] >= 0.95);
  assert.ok(包络[Math.round(0.3 * 音频采样率)] < 包络[Math.round(0.1 * 音频采样率)]);
  assert.equal(衰减包络值(0.7, { 起音秒: 0.02, 衰减秒: 0.1, 峰值: 1, 时长秒: 0.6 }), 0);
});

测试('噪声整形_同种子同输出且粉噪声频谱更暗', () => {
  const 白甲 = 白噪声(4096, 种子随机(11));
  const 白乙 = 白噪声(4096, 种子随机(11));
  const 白丙 = 白噪声(4096, 种子随机(12));
  assert.deepEqual(白甲, 白乙);
  assert.notDeepEqual(白甲, 白丙);
  const 粉甲 = 粉噪声(8192, 种子随机(21));
  const 粉乙 = 粉噪声(8192, 种子随机(21));
  assert.deepEqual(粉甲, 粉乙);
  assert.ok(谱质心(粉甲, 音频采样率) < 谱质心(白噪声(8192, 种子随机(21)), 音频采样率));
  const 棕 = 棕噪声(8192, 种子随机(31));
  assert.deepEqual(棕, 生成噪声(8192, '棕', 31));
  assert.ok(峰值(白甲) > 0.5 && 均方根(棕) > 0);
});

测试('混响脉冲_能量单调衰减且环境差异可见', () => {
  const 街面 = 生成脉冲响应('街面', 音频采样率);
  assert.ok(街面.左.length > 音频采样率);
  assert.equal(街面.左.length, 街面.右.length);
  const 窗口 = 能量包络(街面.左, 音频采样率, 0.05);
  assert.ok(窗口.length >= 10);
  for (let 索引 = 1; 索引 < 窗口.length; 索引 += 1) {
    assert.ok(窗口[索引] <= 窗口[索引 - 1] * 1.4 + 1e-9, `第 ${索引} 窗能量反升`);
  }
  const 首 = 窗口.slice(0, 3).reduce((甲, 乙) => 甲 + 乙, 0);
  const 末 = 窗口.slice(-3).reduce((甲, 乙) => 甲 + 乙, 0);
  assert.ok(末 < 首 * 0.35);
  const 隧道 = 生成脉冲响应('隧道', 音频采样率);
  assert.ok(尾部能量(隧道.左, 1.5, 音频采样率) > 尾部能量(街面.左, 1.5, 音频采样率));
  const 水下 = 生成脉冲响应('水下', 音频采样率);
  assert.ok(谱质心(水下.左, 音频采样率) < 谱质心(隧道.左, 音频采样率));
});

测试('声部池_上限生效并按优先级抢占', () => {
  const 池 = new 声部池({ 枪声: 2 });
  assert.deepEqual(池.占用('枪声', '甲', 10, 1), { 允许: true, 抢占: null });
  assert.deepEqual(池.占用('枪声', '乙', 20, 2), { 允许: true, 抢占: null });
  assert.equal(池.数量('枪声'), 2);
  const 低 = 池.占用('枪声', '丙', 5, 3);
  assert.equal(低.允许, false);
  const 高 = 池.占用('枪声', '丁', 30, 4);
  assert.deepEqual(高, { 允许: true, 抢占: '甲' });
  assert.equal(池.数量('枪声'), 2);
  assert.deepEqual(池.快照('枪声').map(项 => 项.键).sort(), ['丁', '乙']);
  assert.equal(池.释放('枪声', '乙'), true);
  assert.equal(池.数量('枪声'), 1);
  assert.equal(声部上限表.脚步 > 0, true);
});

测试('空间衰减_最大距离外静音且近远单调', () => {
  const 近 = 空间增益(2);
  const 中 = 空间增益(50);
  const 远 = 空间增益(200);
  assert.ok(近 > 中 && 中 > 远 && 远 > 0);
  assert.equal(空间增益(空间参数.最大距离), 0);
  assert.equal(空间增益(空间参数.最大距离 + 50), 0);
  assert.equal(空间化参数(空间参数.最大距离 + 1).静音, true);
  assert.ok(空间截止(10) > 空间截止(300));
  assert.ok(多普勒倍率(30) > 1 && 多普勒倍率(-30) < 1);
  assert.ok(多普勒倍率(999) <= 1.35);
});

测试('电台曲目生成_同种子确定且流派可辨', () => {
  const 甲 = 生成电台曲目('摇滚', 126, 58, 6607, 12, 音频采样率);
  const 乙 = 生成电台曲目('摇滚', 126, 58, 6607, 12, 音频采样率);
  assert.equal(曲目校验和(甲.样本), 曲目校验和(乙.样本));
  assert.equal(甲.时长秒, 乙.时长秒);
  const 丙 = 生成电台曲目('爵士', 76, 52, 3331, 12, 音频采样率);
  assert.notEqual(曲目校验和(甲.样本), 曲目校验和(丙.样本));
  assert.ok(甲.小节数 >= 2 && 丙.小节数 >= 2);
  assert.equal(甲.速度, 126);
  assert.equal(电台表.length >= 5, true);
  assert.equal(new Set(电台表.map(项 => 项.流派)).size, 5);
});

测试('静音开关_全总线有效增益归零并可恢复', () => {
  const 引擎 = new 音响引擎();
  assert.equal(引擎.可用, false);
  引擎.设置静音(true);
  for (const 名 of 引擎.总线) assert.equal(引擎.有效增益(名), 0);
  assert.equal(引擎.有效增益('主输出'), 0);
  引擎.设置总线音量('音效', 0.5);
  assert.equal(引擎.有效增益('音效'), 0);
  引擎.设置静音(false);
  assert.equal(引擎.有效增益('音效'), 0.5);
  assert.ok(引擎.有效增益('主输出') > 0);
  引擎.dispose();
});

测试('无WebAudio环境_引擎整体降级为静默不抛异常', () => {
  const 引擎 = new 音响引擎();
  assert.equal(引擎.可用, false);
  assert.equal(引擎.解锁(), false);
  assert.equal(引擎.emit('footstep', { x: 0, y: 1, z: 0 }, { intensity: 1 }), false);
  assert.equal(引擎.播放枪声('pistol', { x: 1, y: 1, z: 1 }), false);
  assert.doesNotThrow(() => 引擎.更新(0.016, 0, { position: { x: 0, y: 1, z: 0 } }, true, { weather: 0.8 }));
  assert.doesNotThrow(() => 引擎.播放脚步('沥青', '奔跑', { x: 0, y: 0, z: 0 }, 3));
  assert.doesNotThrow(() => 引擎.设置室内(true));
  assert.doesNotThrow(() => 引擎.设置时段('midnight'));
  assert.doesNotThrow(() => 引擎.打开电台(0));
  assert.doesNotThrow(() => 引擎.切换电台(1));
  assert.doesNotThrow(() => 引擎.挂起());
  assert.doesNotThrow(() => 引擎.恢复());
  assert.doesNotThrow(() => 引擎.dispose());
});

测试('脚步合成_十二种材质均有能量且频谱分层', () => {
  assert.equal(脚步材质清单.length, 12);
  const 质心 = new Map<string, number>();
  for (const 材质 of 脚步材质清单) {
    const 样本 = 生成脚步(材质, '行走', 5, 音频采样率);
    assert.ok(样本.length > 1000, `${材质} 长度过短`);
    assert.ok(均方根(样本) > 0.01, `${材质} 静音`);
    assert.ok(峰值(样本) <= 1.01);
    质心.set(材质, 谱质心(样本, 音频采样率));
  }
  assert.ok((质心.get('沙') ?? 0) > (质心.get('木材') ?? 0));
  assert.ok((质心.get('雪') ?? 0) > (质心.get('室内木地板') ?? 0));
  assert.ok((质心.get('金属栅格') ?? 0) > (质心.get('沥青') ?? 0));
  const 奔跑 = 生成脚步('混凝土', '奔跑', 5, 音频采样率);
  const 潜行 = 生成脚步('混凝土', '潜行', 5, 音频采样率);
  assert.ok(均方根(奔跑) > 均方根(潜行));
  assert.ok(脚步间隔('行走', 1) < 脚步间隔('行走', 2) * 1.2);
});

测试('脚步材质选择_室内外与特殊地面映射正确', () => {
  assert.equal(选择脚步材质({ 地面: '柏油', 在室内: false }), '沥青');
  assert.equal(选择脚步材质({ 地面: '水泥', 在室内: false, 人行道: true }), '人行道板');
  assert.equal(选择脚步材质({ 地面: '水泥', 在室内: false }), '混凝土');
  assert.equal(选择脚步材质({ 地面: '室内地板', 在室内: true }), '瓷砖');
  assert.equal(选择脚步材质({ 地面: '室内地板', 在室内: true, 室内地面: '木材' }), '室内木地板');
  assert.equal(选择脚步材质({ 地面: '草地', 在室内: false, 雪: true }), '雪');
  assert.equal(选择脚步材质({ 地面: '草地', 在室内: false, 碎石: true }), '碎石');
  assert.equal(选择脚步材质({ 地面: '沙地', 在室内: false }), '沙');
});

测试('枪声_距离衰减与室内外尾音差异', () => {
  const 近 = 生成枪声('rifle', 3, false, 7, 音频采样率);
  const 远 = 生成枪声('rifle', 160, false, 7, 音频采样率);
  assert.ok(均方根(近) > 均方根(远) * 3);
  assert.ok(峰值(近) > 峰值(远));
  const 室外 = 生成枪声('pistol', 4, false, 9, 音频采样率);
  const 室内 = 生成枪声('pistol', 4, true, 9, 音频采样率);
  assert.ok(尾部能量(室内, 0.3, 音频采样率) > 尾部能量(室外, 0.3, 音频采样率));
  assert.equal(生成枪声('pistol', 空间参数.最大距离 + 5, false, 9, 音频采样率).length, 0);
});

测试('命中反馈_材质频谱互不相同', () => {
  const 金属 = 生成命中('金属', 3, 音频采样率);
  const 肉体 = 生成命中('肉体', 3, 音频采样率);
  const 玻璃 = 生成命中('玻璃', 3, 音频采样率);
  assert.ok(谱质心(金属, 音频采样率) > 谱质心(肉体, 音频采样率));
  assert.ok(谱质心(玻璃, 音频采样率) > 谱质心(肉体, 音频采样率));
  assert.ok(均方根(金属) > 0 && 均方根(肉体) > 0);
});

测试('共振峰_短句确定且元音共振峰位置正确', () => {
  const 甲 = 生成说话(1.2, 音频采样率, 42, 110, 1);
  const 乙 = 生成说话(1.2, 音频采样率, 42, 110, 1);
  assert.deepEqual(甲, 乙);
  const 元音 = 生成元音(0.5, 音频采样率, 120, 'a', 8);
  const 第一共振区 = 频带能量(元音, 800, 4, 音频采样率);
  const 高频区 = 频带能量(元音, 3200, 4, 音频采样率);
  assert.ok(第一共振区 > 高频区, 'a 元音第一共振峰应强于 3.2k 区');
  assert.ok(均方根(元音) > 0.01);
});

测试('载具与警笛_环路有声且转速分层权重归一', () => {
  for (const 层 of ['怠速', '中速', '高速'] as const) {
    const 样本 = 生成引擎环路('跑车', 层, 音频采样率);
    assert.ok(均方根(样本) > 0.01);
    assert.ok(峰值(样本) <= 1.01);
  }
  const 零 = 转速到层(0, 0.25);
  assert.ok(零.怠速 > 0.99 && 零.高速 === 0);
  const 满 = 转速到层(1, 0.25);
  assert.ok(满.高速 > 0.99 && 满.怠速 === 0);
  const 和 = 零.怠速 + 零.中速 + 零.高速;
  assert.ok(Math.abs(和 - 1) < 0.001);
  assert.ok(均方根(生成警笛(true, 音频采样率)) > 0.01);
  assert.ok(均方根(生成鸣笛(400, 1, 音频采样率)) > 0.01);
});

测试('环境底噪_室外与室内频谱不同且均非静音', () => {
  const 室外 = 生成城市底噪(4, 音频采样率, 3, 'midnight', '雨');
  const 室内 = 生成室内底噪(4, 音频采样率, 3, 'midnight');
  assert.ok(均方根(室外) > 0.005);
  assert.ok(均方根(室内) > 0.005);
  assert.ok(谱质心(室外, 音频采样率) > 谱质心(室内, 音频采样率));
  const 晴天 = 生成城市底噪(4, 音频采样率, 3, 'midday', '晴');
  assert.notEqual(校验和(室外), 校验和(晴天));
});

function 种子随机(种子: number): { 下一个(): number } {
  let 状态 = 种子 >>> 0;
  return {
    下一个() {
      状态 = (状态 + 0x6d2b79f5) >>> 0;
      let 值 = 状态;
      值 = Math.imul(值 ^ (值 >>> 15), 值 | 1);
      值 ^= 值 + Math.imul(值 ^ (值 >>> 7), 值 | 61);
      return ((值 ^ (值 >>> 14)) >>> 0) / 4294967296;
    }
  };
}
