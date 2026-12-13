import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { 启动实机环境, 等待世界就绪, 唤醒帧循环, 建记录, 读参数 } from './实机环境.mjs';

const 世界端口 = 读参数('世界端口', 8840);
const 页面端口 = 读参数('页面端口', 5340);
const 证据目录 = resolve('临时文件/天气区域');
const 结果文件 = resolve(证据目录, '边界验收.json');
const 边界Z = 2400;

process.env.GTA6_天气调度 = '1';
process.env.GTA6_天气覆盖 = '罪恶都市=晴;草河=大雨;盖尔霍恩港=大雨';
process.env.GTA6_季节日程 = '标准';
process.env.GTA6_VITE_ARGS = process.env.GTA6_VITE_ARGS || '--bypass-lock';

const 等 = 毫秒 => new Promise(完成 => setTimeout(完成, 毫秒));

await mkdir(证据目录, { recursive: true });
const 起环境 = async () => {
  for (let 次 = 0; 次 < 90; 次++) {
    try {
      return await 启动实机环境({ 世界端口, 页面端口, 数据目录: resolve(证据目录, '数据'), 用途: '天气区域边界取证', 页面配置: '临时文件/天气区域/静态.vite配置.mjs' });
    } catch (错误) {
      if (!String(错误?.message ?? '').includes('浏览器锁')) throw 错误;
      console.log('[边界取证] 浏览器锁被占用，20 s 后重试');
      await 等(20000);
    }
  }
  throw new Error('浏览器锁长期被占用');
};
const 环境 = await 起环境();
const { 页, 浏览器错误 } = 环境;
const 记录 = 建记录();
const 截图表 = [];
let 截图序 = 0;

const 截图 = async (名称) => {
  截图序 += 1;
  const 文件 = resolve(证据目录, `边界-${String(截图序).padStart(2, '0')}-${名称}.png`);
  try {
    await 页.screenshot({ path: 文件, timeout: 60000, animations: 'disabled' });
    截图表.push(文件);
    return 文件;
  } catch (错误) {
    console.warn(`[边界取证] 截图失败 ${名称} ${错误.message}`);
    return null;
  }
};

const 读 = () => 页.evaluate(() => {
  const 实体 = window.__game?.controllerManager?.getActiveEntity?.();
  return {
    位置: 实体?.position ? { x: Number(实体.position.x.toFixed(1)), y: Number(实体.position.y.toFixed(1)), z: Number(实体.position.z.toFixed(1)) } : null,
    模式: window.__leonidaWorld?.快照?.self?.本地模式 ?? null,
    天气: window.__game?.区域天气 ?? null
  };
});

const 面向 = (朝向, 俯仰 = 0.05) => 页.evaluate(({ 朝向, 俯仰 }) => {
  const 实体 = window.__game?.controllerManager?.getActiveEntity?.();
  if (实体) 实体.heading = 朝向;
  if (window.__game?.cameraSystem) {
    window.__game.cameraSystem.orbitPitchOffset = 俯仰;
    window.__game.cameraSystem.相机偏航 = 朝向;
  }
}, { 朝向, 俯仰 });

await 页.goto(环境.地址, { waitUntil: 'domcontentloaded' });
await 等待世界就绪(页);
await 环境.启动强制出帧();
try { await 唤醒帧循环(页); } catch (错误) { console.warn('[边界取证] 帧循环唤醒异常', 错误.message); }
await 等(1000);

if ((await 读()).模式 !== 'person') {
  await 页.keyboard.press('e');
  await 等(2200);
}
await 页.evaluate(() => window.dispatchEvent(new CustomEvent('leonida:teleport-request', { detail: 'qianshui18' })));
await 等(3200);
const 起点 = await 读();
记录.记('落地草河水域（离边界 120 m）', Boolean(起点.位置) && (起点.位置?.z ?? 0) < 2300, 起点.位置 ?? {});

await 面向(0, 0.04);
await 等(500);
const 北向 = 0;
await 页.keyboard.down('w');
let 上次 = (await 读()).位置;
let 停滞 = 0;
const 轨迹 = [];
let 边界样本 = null;
for (let 秒 = 0; 秒 < 240; 秒++) {
  await 等(1000);
  const 当前 = await 读();
  if (!当前.位置) continue;
  停滞 = 上次 && Math.abs(当前.位置.z - 上次.z) < 0.4 ? 停滞 + 1 : 0;
  上次 = 当前.位置;
  if (秒 % 5 === 0) 轨迹.push({ 秒, x: 当前.位置.x, z: 当前.位置.z });
  if (边界样本 === null && 当前.位置.z > 2404) 边界样本 = 当前;
  if (当前.位置.z > 2408) break;
  if (停滞 >= 8) break;
}
await 页.keyboard.up('w');
await 等(1500);
const 南端 = 边界样本 ?? await 读();
记录.记('走到草河/罪恶都市边界', (南端.位置?.z ?? 0) > 2396 && (南端.位置?.z ?? 0) < 2415, { 位置: 南端.位置, 模式: 南端.模式, 轨迹 });

const 天气A = 南端.天气;
const 草河 = 天气A?.区域?.find(项 => 项.区域id === '草河');
const 市区 = 天气A?.区域?.find(项 => 项.区域id === '罪恶都市');
const 港口 = 天气A?.区域?.find(项 => 项.区域id === '盖尔霍恩港');
const 双权重 = (天气A?.权重 ?? []).filter(项 => 项.权重 > 0.05);
记录.记('同屏两区域权重并存', 双权重.length >= 2 && 草河?.天气 === '大雨' && 市区?.天气 === '晴', {
  位置: 南端.位置, 权重: 双权重, 草河: 草河 && { 天气: 草河.天气, 雨量: 草河.雨量 }, 市区: 市区 && { 天气: 市区.天气, 雨量: 市区.雨量 },
  港区: 港口 && { 天气: 港口.天气 }, 相机雨量: 天气A?.相机雨量, 玩家雨滴: 天气A?.玩家雨滴, 云量: 天气A?.云量, 光照压暗: 天气A?.光照压暗
});
记录.记('雨区相机下雨', (天气A?.相机雨量 ?? 0) > 0.3 && (天气A?.玩家雨滴 ?? 0) > 0, { 相机雨量: 天气A?.相机雨量, 玩家雨滴: 天气A?.玩家雨滴 });
记录.记('晴区雨量为零', (市区?.雨量 ?? -1) === 0, { 市区雨量: 市区?.雨量 });
记录.记('盖尔霍恩港与市区天气不同', 港口?.天气 === '大雨' && 市区?.天气 === '晴', { 港区: 港口 && { 天气: 港口.天气 }, 市区: 市区 && { 天气: 市区.天气 } });

await 面向(Math.PI, 0.05);
await 等(1300);
await 截图('草河雨中-向南看雨幕');
await 面向(0, 0.05);
await 等(1500);
await 截图('草河雨中-向北看市区晴空');

const 回程起 = 南端.位置;
const 回程时刻 = Date.now();
await 面向(北向, 0.04);
await 页.keyboard.down('w');
let 晴空用时 = null;
const 采样 = [];
let 跨线时刻 = null;
for (let 轮 = 0; 轮 < 700; 轮++) {
  await 等(200);
  const 当前 = await 读();
  const 用时 = Number(((Date.now() - 回程时刻) / 1000).toFixed(2));
  const z = 当前.位置?.z ?? 0;
  if (跨线时刻 === null && z > 边界Z + 2) 跨线时刻 = 用时;
  采样.push({ 用时, z, 相机雨量: 当前.天气?.相机雨量, 光照压暗: 当前.天气?.光照压暗 });
  if (跨线时刻 !== null && (当前.天气?.相机雨量 ?? 1) < 0.03 && (当前.天气?.光照压暗 ?? 1) < 0.06) { 晴空用时 = Number((用时 - 跨线时刻).toFixed(2)); break; }
}
await 页.keyboard.up('w');
await 等(1000);
await 截图('开出雨区-市区晴空');
记录.记('开出雨区 10 s 内看到晴空', 晴空用时 !== null && 晴空用时 <= 10, { 用时秒: 晴空用时, 跨线时刻, 起点: 回程起, 采样尾部: 采样.slice(-2) });

const 汇总 = 记录.汇总();
await writeFile(结果文件, JSON.stringify({
  时间: new Date().toISOString(), 通过: 汇总.通过, 步骤: 记录.步骤, 截图: 截图表,
  浏览器错误: 浏览器错误.slice(0, 10), 边界样本: 天气A, 回程采样: 采样.filter((_, 序) => 序 % 5 === 0).slice(0, 30)
}, null, 2), 'utf8');
console.log('[边界取证] 汇总', JSON.stringify(汇总));
console.log('[边界取证] 浏览器错误', JSON.stringify(浏览器错误.slice(0, 5)));
await 环境.关闭();
process.exit(汇总.通过 ? 0 : 1);
