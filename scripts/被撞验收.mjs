import { writeFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { 启动实机环境, 等待世界就绪, 唤醒帧循环, 建记录, 读参数 } from './实机环境.mjs';

const 世界端口 = 读参数('世界端口', 8811);
const 页面端口 = 读参数('页面端口', 5311);
const 轮数 = 读参数('轮数', 5);
const 站桩毫秒 = 读参数('站桩毫秒', 10_000);
const 证据目录 = resolve('临时文件/实机复现/被撞');
const 结果文件 = resolve('临时文件/实机复现/被撞.json');
const 街面点位 = 'shizhongxin';
const 等 = 毫秒 => new Promise(完成 => setTimeout(完成, 毫秒));

const 引入 = createRequire(import.meta.url);
const { tsImport } = await import(pathToFileURL(引入.resolve('tsx/esm/api')).href);
const { 解析目的地 } = await tsImport(pathToFileURL(resolve('shared/domain/罪恶都市世界.ts')).href, import.meta.url);
const 落点 = 解析目的地(街面点位);

await mkdir(证据目录, { recursive: true });
const 环境 = await 启动实机环境({ 世界端口, 页面端口, 数据目录: resolve('临时文件/实机复现/被撞数据'), 用途: '被撞验收', 节点密码: process.env.GTA6_JWT_SECRET || 'local-development-secret-change-me-32-bytes-minimum' });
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
  if (!位) return { 车数: 车流.length, 最近: null, 候选: [] };
  const 候选 = [];
  let 最近 = null;
  for (const 车 of 车流) {
    if (!Number.isFinite(车.x) || !Number.isFinite(车.z) || (车.x === 0 && 车.z === 0)) continue;
    const 距离 = Math.hypot(车.x - 位.x, 车.z - 位.z);
    if (距离 > 90) continue;
    const 前 = { x: 车.tx ?? Math.sin(车.nose ?? 0), z: 车.tz ?? Math.cos(车.nose ?? 0) };
    const 横向 = 前.x * (位.z - 车.z) - 前.z * (位.x - 车.x);
    const 纵向 = 前.x * (位.x - 车.x) + 前.z * (位.z - 车.z);
    候选.push({ 距离, 横向, 纵向, 速度: 车.speed ?? 0, x: 车.x, z: 车.z, 前 });
    if (!最近 || 距离 < 最近.距离) 最近 = { 距离, 速度: 车.speed ?? 0, 横向, 纵向 };
  }
  return { 车数: 车流.length, 最近, 候选 };
});

const 设视角 = (偏航, 俯仰) => 页.evaluate(({ 偏航值, 俯仰值 }) => {
  const 相机 = window.__game.cameraSystem;
  相机.相机偏航 = 偏航值;
  if (Number.isFinite(俯仰值)) 相机.orbitPitchOffset = 俯仰值;
}, { 偏航值: 偏航, 俯仰值: 俯仰 });

const 走 = async (角, 毫秒) => {
  await 设视角(角);
  await 页.keyboard.down('KeyW');
  await 等(毫秒);
  await 页.keyboard.up('KeyW');
  await 等(120);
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
  await 装音效表();
  await 等(600);

  const 站桩起 = await 读();
  let 刹停样本 = 0;
  let 最小车距 = Infinity;
  const 距离序列 = [];
  const 站桩截止 = Date.now() + 站桩毫秒;
  while (Date.now() < 站桩截止) {
    const 车 = await 街车读数();
    if (车.最近) {
      最小车距 = Math.min(最小车距, 车.最近.距离);
      if (车.距离 !== undefined) 距离序列.push(Number(车.最近.距离.toFixed(1)));
      if (车.最近.距离 < 14 && 车.最近.速度 < 0.3) 刹停样本 += 1;
    }
    await 等(200);
  }
  const 站桩末 = await 读();
  const 站桩音效 = await 取音效();
  const 鸣笛 = 站桩音效.计数.horn ?? 0;
  轮记录.记('站桩10秒车流靠近', 最小车距 <= 14, { 最小车距米: Number(最小车距.toFixed(1)) });
  轮记录.记('站桩出现鸣笛或刹停', 鸣笛 > 0 || 刹停样本 > 0, { 鸣笛次数: 鸣笛, 刹停样本, 采样数: 距离序列.length });
  轮记录.记('站桩未被撞血不降', 站桩末.血 === 站桩起.血 && 站桩末.撞击状态 !== '倒地' && 站桩末.撞击状态 !== '死亡', { 血前: 站桩起.血, 血后: 站桩末.血, 撞击状态: 站桩末.撞击状态 });
  const 站桩截图 = await 截图(`轮${轮}-站桩`);

  await 装音效表();
  const 撞前 = await 读();
  const 起步 = 撞前.本地;
  let 相撞 = null;
  let 撞后 = 撞前;
  let 侧向步数 = 0;
  let 追车失败 = 0;
  const 截止 = Date.now() + 25_000;
  while (Date.now() < 截止) {
    const 车 = await 街车读数();
    const 现在 = await 读();
    if (现在.血 !== null && 撞前.血 !== null && 现在.血 < 撞前.血) { 相撞 = 车; 撞后 = 现在; break; }
    if (现在.撞击状态 && ['硬直', '倒地', '恢复'].includes(现在.撞击状态)) { 相撞 = 车; 撞后 = 现在; break; }
    const 候选 = (车.候选 ?? []).filter(项 => 项.纵向 > 4 && Math.abs(项.横向) < 12 && 项.速度 > 4);
    候选.sort((甲, 乙) => 甲.纵向 - 乙.纵向);
    const 目标 = 候选[0];
    if (!目标) { await 等(120); continue; }
    const 车头距 = 目标.纵向 - 2.3;
    const 横向绝对值 = Math.abs(目标.横向);
    const 侧向量 = Math.sign(目标.横向) || 1;
    const 横向前行角 = Math.atan2(-目标.前.z * 侧向量, 目标.前.x * 侧向量);
    if (横向绝对值 < 2.6) {
      侧向步数 += 1;
      await 走(横向前行角, Math.min(900, Math.max(300, (3.1 - 横向绝对值) * 260)));
      if (侧向步数 > 12) break;
      continue;
    }
    if (横向绝对值 > 4.6) {
      侧向步数 += 1;
      await 走(横向前行角 + Math.PI, Math.min(1400, Math.max(250, (横向绝对值 - 3.3) * 260)));
      if (侧向步数 > 14) break;
      continue;
    }
    if (车头距 > 7.2 || 目标.速度 < 5) { await 等(100); continue; }
    追车失败 += 1;
    await 走(横向前行角 + Math.PI, 420);
    await 等(900);
    撞后 = await 读();
    if (撞前.血 !== null && 撞后.血 !== null && 撞后.血 < 撞前.血) 相撞 = 目标;
    if (撞后.撞击状态 && ['硬直', '倒地', '恢复', '死亡'].includes(撞后.撞击状态)) 相撞 = 相撞 ?? 目标;
    if (相撞) break;
  }
  const 撞音效 = await 取音效();
  const 接触截图 = await 截图(`轮${轮}-接触`);
  轮记录.记('制造真实碰撞并掉血', Boolean(相撞) && 撞后.血 !== null && 撞前.血 !== null && 撞后.血 < 撞前.血, { 血前: 撞前.血, 血后: 撞后.血, 侧向步数, 追车失败 });
  轮记录.记('出现受击或倒地状态', Boolean(撞后.撞击状态) && ['硬直', '倒地', '恢复', '死亡'].includes(撞后.撞击状态), { 撞击状态: 撞后.撞击状态 });
  轮记录.记('撞击音效被触发', (撞音效.计数.crash ?? 0) > 0, { 音效计数: 撞音效.计数 });

  await 等(4500);
  const 恢复后 = await 读();
  const 恢复截图 = await 截图(`轮${轮}-恢复`);
  const 位移前 = 恢复后.本地;
  if (位移前) await 走(Math.atan2(落点.x - 位移前.x || 1, 落点.z - 位移前.z || 1), 700);
  const 位移后 = (await 读()).本地;
  const 走过米 = 位移前 && 位移后 ? Math.hypot(位移后.x - 位移前.x, 位移后.z - 位移前.z) : 0;
  轮记录.记('倒地恢复后可以移动', 走过米 >= 0.8, { 位移米: Number(走过米.toFixed(2)), 血: 位移后 ? (await 读()).血 : null });
  轮记录.记('位置高度正常未穿模', Boolean(位移后) && Math.abs(位移后.y) <= 3, { y: 位移后 ? Number(位移后.y.toFixed(2)) : null });
  轮记录.记('被撞不自行涨通缉', 恢复后.通缉 === 撞前.通缉, { 通缉前: 撞前.通缉, 通缉后: 恢复后.通缉 });

  const 汇总 = 轮记录.汇总();
  读数.push({ 轮, 汇总, 步骤: 轮记录.步骤, 截图: [站桩截图, 接触截图, 恢复截图], 距离序列: 距离序列.slice(0, 60), 起步 });
  console.log(`[被撞验收] 第 ${轮} 轮 ${汇总.通过 ? '通过' : `失败 ${汇总.失败项.join('/')}`}`);
  if (!汇总.通过) break;
}

const 通缉记录 = 建记录();
const 通缉前 = await 读();
let 通缉后 = 通缉前;
if (通缉前.通缉 === 0) {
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
  if (目标) {
    const 相机 = await 页.evaluate(() => {
      const 相机系统 = window.__game.cameraSystem;
      const 相机 = 相机系统.camera;
      return { x: 相机.position.x, y: 相机.position.y, z: 相机.position.z };
    });
    const 水平 = Math.hypot(目标.x - 相机.x, 目标.z - 相机.z);
    const 偏航 = Math.atan2(目标.x - 相机.x, 目标.z - 相机.z);
    const 俯仰 = Math.atan2((目标.y + 1.1) - 相机.y, 水平);
    await 设视角(偏航, 俯仰);
    await 等(300);
    await 页.evaluate(() => window.dispatchEvent(new CustomEvent('leonida:fire')));
    for (let 次数 = 0; 次数 < 30; 次数++) {
      await 等(200);
      通缉后 = await 读();
      if (通缉后.通缉 > 0) break;
    }
    通缉记录.记('街面击杀行人后通缉上升', 通缉后.通缉 > 通缉前.通缉, { 通缉前: 通缉前.通缉, 通缉后: 通缉后.通缉, 目标距离: Number(目标.距离.toFixed(1)) });
    await 截图('通缉上升');
  } else {
    通缉记录.记('街面击杀行人后通缉上升', false, {}, '附近没有可命中的街面行人');
  }
} else {
  通缉记录.记('街面击杀行人后通缉上升', false, { 通缉前: 通缉前.通缉 }, '前序轮次已带通缉，跳过');
}

const 已知渲染管线 = 环境.浏览器错误.filter(文本 => /renderPipeline_RenderPipeline_\d+|Invalid RenderPipeline|Invalid CommandBuffer/.test(文本));
const 新增错误 = 环境.浏览器错误.filter(文本 => !/renderPipeline_RenderPipeline_\d+|Invalid RenderPipeline|Invalid CommandBuffer/.test(文本));
const 结论 = { 轮次: 读数.map(项 => 项.汇总), 通缉: 通缉记录.汇总(), 新增控制台错误: 新增错误.length, 已知渲染管线错误: 已知渲染管线.length };
await writeFile(结果文件, JSON.stringify({ 生成时间: new Date().toISOString(), 街面点位, 站桩毫秒, 轮数, 结论, 通缉步骤: 通缉记录.步骤, 轮次明细: 读数, 新增错误, 已知渲染管线错误: 已知渲染管线 }, null, 2), 'utf8');
await 环境.关闭();
const 全通过 = 结论.轮次.every(项 => 项.通过) && 结论.通缉.通过 && 新增错误.length === 0;
console.log(`[被撞验收] ${JSON.stringify(结论)}`);
process.exit(全通过 ? 0 : 1);
