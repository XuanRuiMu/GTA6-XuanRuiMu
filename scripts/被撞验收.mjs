import { writeFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { 启动实机环境, 等待世界就绪, 唤醒帧循环, 建记录, 读参数 } from './实机环境.mjs';

const 世界端口 = 读参数('世界端口', 8811);
const 页面端口 = 读参数('页面端口', 5311);
const 轮数 = 读参数('轮数', 5);
const 站桩毫秒 = 读参数('站桩毫秒', 12_000);
const 证据目录 = resolve('临时文件/实机复现/被撞');
const 结果文件 = resolve('临时文件/实机复现/被撞.json');
const 街面点位 = 'shizhongxin';
const 等 = 毫秒 => new Promise(完成 => setTimeout(完成, 毫秒));

const 引入 = createRequire(import.meta.url);
const { tsImport } = await import(pathToFileURL(引入.resolve('tsx/esm/api')).href);
const { 解析目的地 } = await tsImport(pathToFileURL(resolve('shared/domain/罪恶都市世界.ts')).href, import.meta.url);
const 落点 = 解析目的地(街面点位);

await mkdir(证据目录, { recursive: true });
const 环境 = await 启动实机环境({
  世界端口,
  页面端口,
  数据目录: resolve('临时文件/实机复现/被撞数据'),
  用途: '被撞验收',
  节点密码: process.env.GTA6_JWT_SECRET || 'local-development-secret-change-me-32-bytes-minimum'
});
const { 页 } = 环境;
const 读数 = [];
let 截图序号 = 0;

const 读 = () => 页.evaluate(() => {
  const 自身 = window.__leonidaWorld?.快照?.self;
  const 实体 = window.__game?.controllerManager?.getActiveEntity?.();
  const 撞击 = 自身?.撞击;
  return {
    服务端: 自身?.position ? { x: 自身.position.x, y: 自身.position.y, z: 自身.position.z } : null,
    本地: 实体?.position ? { x: 实体.position.x, y: 实体.position.y, z: 实体.position.z } : null,
    血: typeof 自身?.health === 'number' ? 自身.health : null,
    护甲: typeof 自身?.armor === 'number' ? 自身.armor : null,
    撞击状态: typeof 撞击?.状态 === 'string' ? 撞击.状态 : null,
    通缉: typeof 自身?.wantedLevel === 'number' ? 自身.wantedLevel : 0,
    本地模式: 自身?.本地模式 ?? null,
    载具: 自身?.vehicleId ?? null
  };
});

const 截图 = async 名称 => {
  截图序号 += 1;
  const 文件 = resolve(证据目录, `${String(截图序号).padStart(2, '0')}-${名称}.png`);
  await 页.screenshot({ path: 文件 });
  return 文件;
};

const 装音效表 = () => 页.evaluate(() => {
  const 音频 = window.__game?.audioSystem;
  if (!音频) return false;
  if (!音频.__音效表已接管) {
    const 原 = 音频.emit.bind(音频);
    音频.emit = (kind, source, options) => {
      window.__音效记录.push({ kind, t: performance.now() });
      return 原(kind, source, options);
    };
    音频.__音效表已接管 = true;
  }
  window.__音效记录 = [];
  return true;
});

const 取音效 = () => 页.evaluate(() => {
  const 记录 = window.__音效记录 ?? [];
  const 计数 = {};
  for (const 项 of 记录) 计数[项.kind] = (计数[项.kind] ?? 0) + 1;
  return { 总数: 记录.length, 计数 };
});

const 街车读数 = () => 页.evaluate(() => {
  const 实体 = window.__game?.controllerManager?.getActiveEntity?.();
  const 车流 = window.__game?.trafficSystem?.cars ?? [];
  const 位 = 实体?.position;
  if (!位) return { 车数: 车流.length, 最近: null, 候选: [], 警戒: 0 };
  let 最近 = null;
  let 警戒 = 0;
  const 候选 = [];
  for (const 车 of 车流) {
    if (!Number.isFinite(车.x) || !Number.isFinite(车.z) || (车.x === 0 && 车.z === 0)) continue;
    const 距离 = Math.hypot(车.x - 位.x, 车.z - 位.z);
    if (距离 > 110) continue;
    const 前 = { x: 车.tx ?? 0, z: 车.tz ?? 0 };
    if (!Number.isFinite(前.x) || !Number.isFinite(前.z) || (前.x === 0 && 前.z === 0)) continue;
    if (车.panic || 车.warning) 警戒 += 1;
    const 横向 = 前.x * (位.z - 车.z) - 前.z * (位.x - 车.x);
    const 纵向 = 前.x * (位.x - 车.x) + 前.z * (位.z - 车.z);
    候选.push({ 距离, 横向, 纵向, 速度: 车.speed ?? 0, x: 车.x, z: 车.z, 前, 停: Boolean(车.panic) });
    if (!最近 || 距离 < 最近.距离) 最近 = { 距离, 速度: 车.speed ?? 0, 横向, 纵向, x: 车.x, z: 车.z, 前 };
  }
  return { 车数: 车流.length, 最近, 候选, 警戒 };
});

const 设视角 = (偏航, 俯仰) => 页.evaluate(({ 偏航值, 俯仰值 }) => {
  const 相机 = window.__game.cameraSystem;
  相机.相机偏航 = 偏航值;
  if (Number.isFinite(俯仰值)) 相机.orbitPitchOffset = 俯仰值;
}, { 偏航值: 偏航, 俯仰值: 俯仰 });

const 走 = async (角, 毫秒, 冲刺 = false) => {
  await 设视角(角);
  if (冲刺) await 页.keyboard.down('ShiftLeft');
  await 页.keyboard.down('KeyW');
  await 等(毫秒);
  await 页.keyboard.up('KeyW');
  if (冲刺) await 页.keyboard.up('ShiftLeft');
  await 等(100);
};

const 走到点 = async (目标, 容差 = 0.9, 最多次 = 30) => {
  for (let 次 = 0; 次 < 最多次; 次++) {
    const 现在 = await 读();
    if (!现在.本地) return false;
    const dx = 目标.x - 现在.本地.x;
    const dz = 目标.z - 现在.本地.z;
    const 距离 = Math.hypot(dx, dz);
    if (距离 <= 容差) return true;
    await 走(Math.atan2(dx, dz), Math.min(1000, Math.max(140, (距离 / 4.2) * 1000)));
  }
  return false;
};

const 传送 = async 目的地 => {
  await 页.evaluate(编号 => window.dispatchEvent(new CustomEvent('leonida:teleport-request', { detail: 编号 })), 目的地);
  for (let 次数 = 0; 次数 < 80; 次数++) {
    const 当前 = await 读();
    if (当前.服务端 && Math.hypot(当前.服务端.x - 落点.x, 当前.服务端.z - 落点.z) < 3) return 当前;
    await 等(150);
  }
  return await 读();
};

const 取车道 = async () => {
  const 车 = await 街车读数();
  const 位 = (await 读()).本地;
  if (!位) return null;
  const 候选 = (车.候选 ?? []).filter(项 => 项.速度 > 5 && Math.abs(项.横向) < 6 && 项.纵向 > 12 && 项.纵向 < 70);
  if (!候选.length) return null;
  const 目标 = 候选.sort((甲, 乙) => Math.abs(甲.横向) - Math.abs(乙.横向))[0];
  return { 前: 目标.前, 车: 目标, 位, 纵向: 目标.纵向 };
};

let 退出码 = 1;
try {
await 页.goto(环境.地址, { waitUntil: 'domcontentloaded' });
await 等待世界就绪(页);
await 等(800);
await 环境.启动强制出帧();
await 唤醒帧循环(页);
await 装音效表();

for (let 轮 = 1; 轮 <= 轮数; 轮++) {
  const 轮记录 = 建记录();
  const 起 = await 传送(街面点位);
  轮记录.记('传送到达街面点位', Boolean(起.服务端) && Math.hypot(起.服务端.x - 落点.x, 起.服务端.z - 落点.z) < 3, { 位置: 起.服务端 });
  await 等(500);

  let 车道 = null;
  for (let 次 = 0; 次 < 20 && !车道; 次++) { 车道 = await 取车道(); if (!车道) await 等(400); }
  if (!车道) {
    轮记录.记('取到在跑的车道', false, {}, '90m 内没有在跑的车');
    break;
  }
  const 前距 = Math.max(18, Math.min(38, 车道.纵向));
  const 站桩点 = { x: 车道.车.x + 车道.前.x * 前距, z: 车道.车.z + 车道.前.z * 前距 };
  const 到站桩 = await 走到点(站桩点, 1.2);
  轮记录.记('走到车道中央', 到站桩, { 目标: 站桩点, 实际: (await 读()).本地 });

  await 装音效表();
  const 站桩起 = await 读();
  let 刹停样本 = 0;
  let 警戒样本 = 0;
  let 最小车距 = Infinity;
  const 站桩截止 = Date.now() + 站桩毫秒;
  while (Date.now() < 站桩截止) {
    const 车 = await 街车读数();
    if (车.最近) 最小车距 = Math.min(最小车距, 车.最近.距离);
    if (车.警戒 > 0) 警戒样本 += 1;
    if (车.最近 && 车.最近.距离 < 16 && 车.最近.速度 < 0.5) 刹停样本 += 1;
    await 等(180);
  }
  const 站桩末 = await 读();
  const 站桩音效 = await 取音效();
  const 鸣笛 = 站桩音效.计数.horn ?? 0;
  轮记录.记('站桩10秒车流靠近', 最小车距 <= 14, { 最小车距米: Number(最小车距.toFixed(1)) });
  轮记录.记('站桩出现鸣笛或刹停', 鸣笛 > 0 || 刹停样本 > 0 || 警戒样本 > 0, { 鸣笛次数: 鸣笛, 刹停样本, 警戒样本 });
  轮记录.记('站桩未被撞血不降', 站桩末.血 === 站桩起.血 && 站桩末.撞击状态 !== '倒地' && 站桩末.撞击状态 !== '死亡', { 血前: 站桩起.血, 血后: 站桩末.血, 撞击状态: 站桩末.撞击状态 });
  const 站桩截图 = await 截图(`轮${轮}-站桩`);

  const 后撤点 = { x: 站桩点.x - 车道.前.x * 50 - 车道.前.z * 4.5, z: 站桩点.z - 车道.前.z * 50 + 车道.前.x * 4.5 };
  const 到后撤 = await 走到点(后撤点, 2.0, 40);
  轮记录.记('后撤到车队后方畅通段', 到后撤, { 目标: 后撤点, 实际: (await 读()).本地 });
  await 等(9000);
  轮记录.记('等车流恢复满速', true, await 街车读数().then(车 => ({ 车速样本: (车.候选 ?? []).slice(0, 4).map(项 => Number(项.速度.toFixed(1))) })));

  const 撞前 = await 读();
  const 侧方点 = { x: 后撤点.x, z: 后撤点.z };
  const 到侧方 = await 走到点(侧方点, 1.0, 20);
  轮记录.记('让到车道盲区外侧', 到侧方, { 目标: 侧方点, 实际: (await 读()).本地 });
  for (let 等次 = 0; 等次 < 40 && ['硬直', '倒地', '恢复'].includes((await 读()).撞击状态); 等次++) await 等(200);
  await 装音效表();

  let 相撞 = null;
  let 撞后 = 撞前;
  let 尝试次数 = 0;
  let 轻碰次数 = 0;
  const 截止 = Date.now() + 40_000;
  while (Date.now() < 截止) {
    const 现在 = await 读();
    if (撞前.血 !== null && 现在.血 !== null && 现在.血 < 撞前.血) { 相撞 = '掉血'; 撞后 = 现在; break; }
    if (现在.撞击状态 && ['硬直', '倒地'].includes(现在.撞击状态)) {
      轻碰次数 += 1;
      撞后 = 现在;
      for (let 等次 = 0; 等次 < 40 && ['硬直', '倒地', '恢复'].includes((await 读()).撞击状态); 等次++) await 等(200);
      continue;
    }
    const 车 = await 街车读数();
    const 候选 = (车.候选 ?? [])
      .filter(项 => 项.纵向 > 2.2 && Math.abs(项.横向) < 4.6 && 项.速度 > 9)
      .sort((甲, 乙) => 甲.纵向 - 乙.纵向);
    const 目标 = 候选[0];
    if (!目标) { await 等(120); continue; }
    const 车头距 = 目标.纵向 - 2.3;
    const 阈值 = Math.max(5.5, 目标.速度 * 0.60);
    if (车头距 > 阈值) { await 等(90); continue; }
    尝试次数 += 1;
    const 迎面点 = { x: 目标.x + 目标.前.x * (目标.纵向 - 1.2), z: 目标.z + 目标.前.z * (目标.纵向 - 1.2) };
    走到点(迎面点, 0.4, 3).catch(() => {});
    await 走(Math.atan2(迎面点.x - (await 读()).本地.x, 迎面点.z - (await 读()).本地.z), 620, true);
    await 等(700);
    撞后 = await 读();
    if (撞前.血 !== null && 撞后.血 !== null && 撞后.血 < 撞前.血) { 相撞 = '掉血'; break; }
    if (撞后.撞击状态 && ['硬直', '倒地'].includes(撞后.撞击状态)) {
      轻碰次数 += 1;
      for (let 等次 = 0; 等次 < 40 && ['硬直', '倒地', '恢复'].includes((await 读()).撞击状态); 等次++) await 等(200);
    }
    const 回位 = await 走到点(侧方点, 1.2, 18);
    if (!回位) break;
    if (尝试次数 >= 8) break;
  }
  const 撞音效 = await 取音效();
  const 接触截图 = await 截图(`轮${轮}-接触`);
  轮记录.记('制造真实碰撞并掉血', Boolean(相撞) && 撞后.血 !== null && 撞前.血 !== null && 撞后.血 < 撞前.血, { 触发: 相撞, 血前: 撞前.血, 血后: 撞后.血, 尝试次数, 轻碰次数 });
  轮记录.记('出现受击或倒地状态', Boolean(相撞) && Boolean(撞后.撞击状态) && ['硬直', '倒地', '恢复', '死亡'].includes(撞后.撞击状态), { 撞击状态: 撞后.撞击状态 });
  轮记录.记('撞击音效被触发', (撞音效.计数.crash ?? 0) > 0, { 音效计数: 撞音效.计数 });

  for (let 等次 = 0; 等次 < 60 && ['硬直', '倒地', '恢复'].includes((await 读()).撞击状态); 等次++) await 等(250);
  await 等(800);
  const 恢复后 = await 读();
  const 恢复截图 = await 截图(`轮${轮}-恢复`);
  const 位移前 = 恢复后.本地;
  if (位移前) await 走(Math.atan2(落点.x - 位移前.x || 1, 落点.z - 位移前.z || 1), 700);
  const 位移后 = (await 读()).本地;
  const 走过米 = 位移前 && 位移后 ? Math.hypot(位移后.x - 位移前.x, 位移后.z - 位移前.z) : 0;
  轮记录.记('倒地恢复后可以移动', 走过米 >= 0.8, { 位移米: Number(走过米.toFixed(2)) });
  轮记录.记('位置高度正常未穿模', Boolean(位移后) && Math.abs(位移后.y) <= 3, { y: 位移后 ? Number(位移后.y.toFixed(2)) : null });
  await 走到点(站桩点, 1.4, 20);

  轮记录.记('被撞不自行涨通缉', 恢复后.通缉 === 撞前.通缉, { 通缉前: 撞前.通缉, 通缉后: 恢复后.通缉 });

  const 汇总 = 轮记录.汇总();
  读数.push({ 轮, 汇总, 步骤: 轮记录.步骤, 截图: [站桩截图, 接触截图, 恢复截图], 站桩点 });
  console.log(`[被撞验收] 第 ${轮} 轮 ${汇总.通过 ? '通过' : `失败 ${汇总.失败项.join('/')}`}`);
  if (!汇总.通过) break;
}

const 通缉记录 = 建记录();
const 通缉前 = await 读();
let 通缉后 = 通缉前;
if (通缉前.通缉 === 0) {
  let 命中 = null;
  for (let 次 = 0; 次 < 10 && 通缉后.通缉 === 0; 次++) {
    const 目标 = await 页.evaluate(() => {
      const 实体 = window.__game?.controllerManager?.getActiveEntity?.();
      const 位 = 实体?.position;
      const 行人 = window.__game?.trafficSystem?.peds ?? [];
      let 最近 = null;
      for (const 人 of 行人) {
        if (!Number.isFinite(人.x) || !Number.isFinite(人.z)) continue;
        const 距离 = 位 ? Math.hypot(人.x - 位.x, 人.z - 位.z) : Infinity;
        if (距离 < 3 || 距离 > 40) continue;
        if (!最近 || 距离 < 最近.距离) 最近 = { x: 人.x, z: 人.z, 距离, y: 人.y ?? 0 };
      }
      return 最近;
    });
    if (!目标) { await 等(600); continue; }
    const 相机 = await 页.evaluate(() => {
      const 相机 = window.__game.cameraSystem.camera;
      return { x: 相机.position.x, y: 相机.position.y, z: 相机.position.z };
    });
    const 水平 = Math.hypot(目标.x - 相机.x, 目标.z - 相机.z);
    await 设视角(Math.atan2(目标.x - 相机.x, 目标.z - 相机.z), Math.atan2((目标.y + 1.05) - 相机.y, 水平));
    await 等(250);
    await 页.evaluate(() => window.dispatchEvent(new CustomEvent('leonida:fire')));
    命中 = 命中 ?? { 距离: Number(目标.距离.toFixed(1)) };
    for (let 等次 = 0; 等次 < 10; 等次++) {
      await 等(200);
      通缉后 = await 读();
      if (通缉后.通缉 > 0) break;
    }
  }
  通缉记录.记('街面击杀行人后通缉上升', 通缉后.通缉 > 通缉前.通缉, { 通缉前: 通缉前.通缉, 通缉后: 通缉后.通缉, 首次目标距离: 命中?.距离 ?? null });
  await 截图('通缉上升');
} else {
  通缉记录.记('街面击杀行人后通缉上升', false, { 通缉前: 通缉前.通缉 }, '前序轮次已带通缉，跳过');
}

const 已知渲染管线 = 环境.浏览器错误.filter(文本 => /renderPipeline_RenderPipeline_\d+|Invalid RenderPipeline|Invalid CommandBuffer/.test(文本));
const 新增错误 = 环境.浏览器错误.filter(文本 => !/renderPipeline_RenderPipeline_\d+|Invalid RenderPipeline|Invalid CommandBuffer/.test(文本));
const 结论 = { 轮次: 读数.map(项 => 项.汇总), 通缉: 通缉记录.汇总(), 新增控制台错误: 新增错误.length, 已知渲染管线错误: 已知渲染管线.length };
await writeFile(结果文件, JSON.stringify({ 生成时间: new Date().toISOString(), 街面点位, 站桩毫秒, 轮数, 结论, 通缉步骤: 通缉记录.步骤, 轮次明细: 读数, 新增错误, 已知渲染管线错误: 已知渲染管线 }, null, 2), 'utf8');
const 全通过 = 结论.轮次.every(项 => 项.通过) && 结论.通缉.通过 && 新增错误.length === 0;
console.log(`[被撞验收] ${JSON.stringify(结论)}`);
退出码 = 全通过 ? 0 : 1;
} finally {
  await 环境.关闭();
}
process.exit(退出码);
