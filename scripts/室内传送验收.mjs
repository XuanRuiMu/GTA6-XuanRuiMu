import { writeFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { 启动实机环境, 等待世界就绪, 唤醒帧循环, 建记录, 读参数 } from './实机环境.mjs';

const 世界端口 = 读参数('世界端口', 8811);
const 页面端口 = 读参数('页面端口', 5311);
const 轮数 = 读参数('轮数', 5);
const 场所id = 'zhu-zhai-gong-yu-liang-ju';
const 证据目录 = resolve('临时文件/实机复现/室内');
const 结果文件 = resolve('临时文件/实机复现/室内传送.json');

const 引入 = createRequire(import.meta.url);
const { tsImport } = await import(pathToFileURL(引入.resolve('tsx/esm/api')).href);
const { 场所入口注册表 } = await tsImport(pathToFileURL(resolve('shared/domain/场所入口.ts')).href, import.meta.url);
const { 室内场所表, 房间中心 } = await tsImport(pathToFileURL(resolve('shared/domain/室内场所.ts')).href, import.meta.url);

const 入口 = 场所入口注册表.find(项 => 项.场所id === 场所id);
if (!入口) throw new Error(`找不到场所入口：${场所id}`);
const 场所 = 室内场所表[场所id];
const 门 = 场所.门;
const 室内点 = { x: 房间中心(场所).x, z: 房间中心(场所).z };
const 等 = 毫秒 => new Promise(完成 => setTimeout(完成, 毫秒));

await mkdir(证据目录, { recursive: true });
const 环境 = await 启动实机环境({ 世界端口, 页面端口, 数据目录: resolve('临时文件/实机复现/室内数据'), 用途: '室内传送验收' });
const { 页 } = 环境;
const 记录 = 建记录();
const 读数 = [];
let 截图序号 = 0;

const 读 = () => 页.evaluate(() => {
  const 自身 = window.__leonidaWorld?.快照?.self;
  const 实体 = window.__game?.controllerManager?.getActiveEntity?.();
  const 室内 = window.__game?.室内;
  return {
    服务端: 自身?.position ? { x: 自身.position.x, y: 自身.position.y, z: 自身.position.z } : null,
    服务端朝向: 自身?.heading ?? null,
    本地: 实体?.position ? { x: 实体.position.x, y: 实体.position.y, z: 实体.position.z } : null,
    室内: Boolean(室内?.在室内?.()),
    室内场所: 室内?.当前室内?.规格?.id ?? null,
    偏航: window.__game?.cameraSystem?.取视角偏航?.() ?? null,
    俯仰: window.__game?.cameraSystem?.orbitPitchOffset ?? null,
    指针锁定: Boolean(window.__game?.cameraSystem?.取指针锁定?.()),
    血: 自身?.health ?? null
  };
});

const 截图 = async 名称 => {
  截图序号 += 1;
  const 文件 = resolve(证据目录, `${String(截图序号).padStart(2, '0')}-${名称}.png`);
  await 页.screenshot({ path: 文件 });
  return 文件;
};

const 传送 = async 编号 => {
  const 开始 = Date.now();
  await 页.evaluate(目的地 => window.dispatchEvent(new CustomEvent('leonida:teleport-request', { detail: 目的地 })), 编号);
  for (let 次数 = 0; 次数 < 60; 次数++) {
    const 当前 = await 读();
    if (当前.服务端 && Math.hypot(当前.服务端.x - 入口.x, 当前.服务端.z - 入口.z) < 0.6) return { 命中: true, 耗时: Date.now() - 开始, 位置: 当前.服务端 };
    await 等(120);
  }
  return { 命中: false, 耗时: Date.now() - 开始, 位置: (await 读()).服务端 };
};

const 装采样 = () => 页.evaluate(() => {
  window.__室内采样 = { 帧: [], 位置: [], 停止: false };
  const 循环 = 时刻 => {
    const 采样 = window.__室内采样;
    if (!采样 || 采样.停止) return;
    const 实体 = window.__game?.controllerManager?.getActiveEntity?.();
    const 位 = 实体?.position;
    采样.帧.push(时刻);
    if (位 && Number.isFinite(位.x) && Number.isFinite(位.z)) 采样.位置.push({ t: 时刻, x: 位.x, z: 位.z, 室内: Boolean(window.__game?.室内?.在室内?.()) });
    requestAnimationFrame(循环);
  };
  requestAnimationFrame(循环);
});

const 取采样 = () => 页.evaluate(() => {
  const 采样 = window.__室内采样;
  if (!采样) return { 帧: [], 位置: [] };
  return { 帧: 采样.帧.slice(-4000), 位置: 采样.位置.slice(-4000) };
});

const 停采样 = () => 页.evaluate(() => { if (window.__室内采样) window.__室内采样.停止 = true; });

const 朝向前进 = async (方向, 毫秒) => {
  await 页.evaluate(角 => { window.__game.cameraSystem.相机偏航 = 角; }, Math.atan2(方向.x, 方向.z));
  await 页.keyboard.down('KeyW');
  await 等(毫秒);
  await 页.keyboard.up('KeyW');
};

let 退出码 = 1;
try {
await 页.goto(环境.地址, { waitUntil: 'domcontentloaded' });
await 等待世界就绪(页);
await 等(800);
await 环境.启动强制出帧();
await 唤醒帧循环(页);

for (let 轮 = 1; 轮 <= 轮数; 轮++) {
  const 轮记录 = 建记录();
  const 传送结果 = await 传送(入口.id);
  轮记录.记('传送命中场所入口', 传送结果.命中, { 耗时毫秒: 传送结果.耗时, 位置: 传送结果.位置, 期望: { x: 入口.x, z: 入口.z } });

  const 稳定 = [];
  for (let 次 = 0; 次 < 6; 次++) { 稳定.push((await 读()).服务端); await 等(200); }
  const 最大偏移 = Math.max(...稳定.filter(Boolean).map(位 => Math.hypot(位.x - 入口.x, 位.z - 入口.z)));
  轮记录.记('传送后位置不被服务端拉回', 最大偏移 < 0.6, { 最大偏移米: Number(最大偏移.toFixed(3)) });

  const 门外 = await 读();
  const 离门距离 = Math.hypot((门外.本地?.x ?? NaN) - 门.x, (门外.本地?.z ?? NaN) - 门.z);
  轮记录.记('落点在门外街面', Math.abs(离门距离 - 1.6) < 0.8 && !门外.室内, { 离门米: Number(离门距离.toFixed(3)), 室内: 门外.室内 });

  await 装采样();
  await 朝向前进({ x: 室内点.x - 门外.本地.x, z: 室内点.z - 门外.本地.z }, 2200);
  await 等(250);
  await 停采样();
  const 采样 = await 取采样();
  const 进入 = await 读();
  let 最大步长 = 0;
  for (let 序 = 1; 序 < 采样.位置.length; 序++) 最大步长 = Math.max(最大步长, Math.hypot(采样.位置[序].x - 采样.位置[序 - 1].x, 采样.位置[序].z - 采样.位置[序 - 1].z));
  const 首点 = 采样.位置[0];
  const 末点 = 采样.位置[采样.位置.length - 1];
  const 走过的路 = 首点 && 末点 ? Math.hypot(末点.x - 首点.x, 末点.z - 首点.z) : 0;
  轮记录.记('从街面走进门洞', 进入.室内 && 进入.室内场所 === 场所id, { 室内: 进入.室内, 场所: 进入.室内场所 });
  轮记录.记('进门坐标连续无瞬移', 最大步长 < 0.6 && 走过的路 > 1.2, { 最大帧间步长米: Number(最大步长.toFixed(3)), 位移米: Number(走过的路.toFixed(3)), 采样帧数: 采样.位置.length });

  const 偏航0 = (await 读()).偏航;
  await 页.keyboard.down('KeyQ');
  await 等(600);
  await 页.keyboard.up('KeyQ');
  await 等(150);
  const 偏航1 = (await 读()).偏航;
  轮记录.记('室内Q键改偏航', Math.abs(偏航1 - 偏航0) > 0.25, { 前: Number(偏航0?.toFixed(3)), 后: Number(偏航1?.toFixed(3)) });

  await 页.mouse.click(640, 360);
  await 等(400);
  const 锁定 = (await 读()).指针锁定;
  const 偏航2 = (await 读()).偏航;
  for (let 次 = 0; 次 < 8; 次++) await 页.mouse.move(640 + 次 * 12, 360);
  await 等(200);
  const 偏航3 = (await 读()).偏航;
  轮记录.记('室内鼠标改偏航', 锁定 && Math.abs(偏航3 - 偏航2) > 0.01, { 指针锁定: 锁定, 前: Number(偏航2?.toFixed(3)), 后: Number(偏航3?.toFixed(3)) });

  for (let 次 = 0; 次 < 24; 次++) await 页.mouse.move(640, 360 + 次 * 24);
  await 等(200);
  const 俯仰下限 = (await 读()).俯仰;
  for (let 次 = 0; 次 < 48; 次++) await 页.mouse.move(640, 360 - 次 * 24);
  await 等(200);
  const 俯仰上限 = (await 读()).俯仰;
  const 俯仰最大 = Math.max(俯仰上限 ?? -99, 俯仰下限 ?? -99);
  const 俯仰最小 = Math.min(俯仰上限 ?? 99, 俯仰下限 ?? 99);
  轮记录.记('室内俯仰可达上下限', Math.abs(俯仰最大 - 1.2) < 0.02 && Math.abs(俯仰最小 + 1.2) < 0.02, { 最大: Number(俯仰最大.toFixed(3)), 最小: Number(俯仰最小.toFixed(3)) });

  await 页.evaluate(() => { window.__game.cameraSystem.相机偏航 = 0; window.__game.cameraSystem.orbitPitchOffset = 0.09; });
  await 等(1200);
  await 装采样();
  await 等(3000);
  await 停采样();
  const 帧采样 = await 取采样();
  const 帧率 = 帧采样.帧.length >= 2 ? (帧采样.帧.length - 1) / ((帧采样.帧[帧采样.帧.length - 1] - 帧采样.帧[0]) / 1000) : 0;
  轮记录.记('室内稳态帧率', 帧率 >= 20, { 帧率: Number(帧率.toFixed(1)), 采样秒: Number(((帧采样.帧[帧采样.帧.length - 1] - 帧采样.帧[0]) / 1000).toFixed(2)) });

  const 截图文件 = await 截图(`轮${轮}-室内`);
  const 汇总 = 轮记录.汇总();
  读数.push({ 轮, 汇总, 步骤: 轮记录.步骤, 截图: 截图文件 });
  console.log(`[室内验收] 第 ${轮} 轮 ${汇总.通过 ? '通过' : `失败 ${汇总.失败项.join('/')}`}`);

  if (轮 < 轮数) {
    for (let 次 = 0; 次 < 6 && (await 读()).室内; 次++) {
      await 朝向前进({ x: 门.x - 室内点.x, z: 门.z - 室内点.z }, 700);
      await 等(300);
    }
    await 等(400);
  }
}

const 全部汇总 = 读数.map(项 => 项.汇总.失败项.join('|'));
const 一致 = new Set(全部汇总).size === 1;
记录.记('连跑结论一致', 一致, { 各轮失败项: 全部汇总 });
记录.记('全部轮次通过', 读数.every(项 => 项.汇总.通过), { 轮数 });
const 已知渲染管线 = 环境.浏览器错误.filter(文本 => /renderPipeline_RenderPipeline_\d+|Invalid RenderPipeline|Invalid CommandBuffer/.test(文本));
const 新增错误 = 环境.浏览器错误.filter(文本 => !/renderPipeline_RenderPipeline_\d+|Invalid RenderPipeline|Invalid CommandBuffer/.test(文本));
记录.记('浏览器无新增 error', 新增错误.length === 0, { 新增数: 新增错误.length, 已知渲染管线错误: 已知渲染管线.length, 样例: 新增错误.slice(0, 5) });

await writeFile(结果文件, JSON.stringify({ 生成时间: new Date().toISOString(), 场所: 场所id, 入口, 轮数, 汇总: 记录.汇总(), 步骤: 记录.步骤, 轮次: 读数, 浏览器错误: 环境.浏览器错误 }, null, 2), 'utf8');
console.log(`[室内验收] ${JSON.stringify(记录.汇总())}`);
退出码 = 记录.汇总().通过 ? 0 : 1;
} finally {
  await 环境.关闭();
}
process.exit(退出码);
