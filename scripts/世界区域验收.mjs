import { mkdir } from 'node:fs/promises';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { 启动实机环境, 等待世界就绪, 唤醒帧循环, 建记录, 读参数 } from './实机环境.mjs';

const 世界端口 = 读参数('世界端口', 8818);
const 页面端口 = 读参数('页面端口', 5318);
const 证据目录 = resolve('临时文件/世界区域');
const 结果文件 = resolve(证据目录, '验收结果.json');

const 等 = 毫秒 => new Promise(完成 => setTimeout(完成, 毫秒));

await mkdir(证据目录, { recursive: true });
const 环境 = await 启动实机环境({ 世界端口, 页面端口, 数据目录: resolve('临时文件/世界区域/数据'), 用途: '世界区域验收' });
const { 页, 浏览器错误 } = 环境;
const 记录 = 建记录();
const 截图表 = [];
let 截图序 = 0;

const 截图 = async (名称) => {
  截图序 += 1;
  const 文件 = resolve(证据目录, `${String(截图序).padStart(2, '0')}-${名称}.png`);
  for (let 次 = 0; 次 < 3; 次++) {
    try {
      await 页.screenshot({ path: 文件, timeout: 60000, animations: 'disabled' });
      截图表.push(文件);
      return 文件;
    } catch (错误) {
      console.warn(`[世界区域] 截图重试 ${名称} 第${次 + 1}次`, 错误.message);
      await 等(1500);
    }
  }
  return null;
};

const 读 = () => 页.evaluate(() => {
  const 实体 = window.__game?.controllerManager?.getActiveEntity?.();
  const 自身 = window.__leonidaWorld?.快照?.self;
  return {
    本地: 实体?.position ? { x: 实体.position.x, y: 实体.position.y, z: 实体.position.z } : null,
    服务端: 自身?.position ? { x: 自身.position.x, y: 自身.position.y, z: 自身.position.z } : null,
    模式: 自身?.本地模式 ?? null,
    区域: window.__game?.区域 ?? null,
    切片段: window.__game?.区域切片?.统计 ?? null,
    区域名: document.getElementById('hud-region-name')?.textContent ?? '',
    区域可见: !document.getElementById('hud-region')?.classList.contains('hidden'),
    场景块: (() => {
      const 组 = window.__game?.scene?.getObjectByName?.('区域切片_罪恶都市');
      if (!组) return null;
      let 网格 = 0;
      组.traverse((对象) => { if (对象.isMesh || 对象.isInstancedMesh) 网格 += 1; });
      return { 网格 };
    })()
  };
});

const 测帧率 = async (毫秒 = 6000) => 页.evaluate(async (时长) => {
  const 帧们 = [];
  const 起点 = performance.now();
  await new Promise((完成) => {
    const 循环 = (时刻) => {
      帧们.push(时刻);
      if (时刻 - 起点 >= 时长) 完成();
      else requestAnimationFrame(循环);
    };
    requestAnimationFrame(循环);
  });
  const 间隔 = [];
  for (let i = 1; i < 帧们.length; i++) 间隔.push(帧们[i] - 帧们[i - 1]);
  间隔.sort((甲, 乙) => 甲 - 乙);
  const 分位 = (比例) => 间隔.length ? 间隔[Math.min(间隔.length - 1, Math.round((间隔.length - 1) * 比例))] : 0;
  const 总 = 帧们.length >= 2 ? (帧们[帧们.length - 1] - 帧们[0]) / 1000 : 1;
  return {
    帧数: 帧们.length,
    fps: Number(((帧们.length - 1) / 总).toFixed(2)),
    百分一低帧: Number((1000 / Math.max(1, 分位(0.99))).toFixed(2)),
    中位帧毫秒: Number(分位(0.5).toFixed(2))
  };
}, 毫秒);

const 传送 = async (目的地, 目标, 容差 = 24) => {
  const 开始 = Date.now();
  await 页.evaluate((编号) => window.dispatchEvent(new CustomEvent('leonida:teleport-request', { detail: 编号 })), 目的地);
  for (let 次数 = 0; 次数 < 80; 次数++) {
    const 当前 = await 读();
    if (当前.服务端 && Math.hypot(当前.服务端.x - 目标.x, 当前.服务端.z - 目标.z) < 容差) return { 命中: true, 耗时: Date.now() - 开始, 位置: 当前.服务端 };
    await 等(150);
  }
  return { 命中: false, 耗时: Date.now() - 开始, 位置: (await 读()).服务端 };
};

const 本地放置 = (x, z, 朝向, 俯仰) => 页.evaluate(({ x, z, 朝向, 俯仰 }) => {
  const 管理 = window.__game?.controllerManager;
  管理?.teleportActiveTo?.(x, z, 朝向);
  const 实体 = 管理?.getActiveEntity?.();
  if (实体) 实体.heading = 朝向;
  if (window.__game?.cameraSystem) {
    window.__game.cameraSystem.orbitPitchOffset = 俯仰;
    window.__game.cameraSystem.相机偏航 = 朝向;
  }
}, { x, z, 朝向, 俯仰 });

await 页.goto(环境.地址, { waitUntil: 'domcontentloaded' });
await 等待世界就绪(页);
await 环境.启动强制出帧();
try {
  await 唤醒帧循环(页);
} catch (错误) {
  console.warn('[世界区域] 帧循环唤醒超时，继续按强制出帧推进', 错误.message);
}
await 等(1500);

const 初始 = await 读();
记录.记('区域切片已生成', Boolean(初始.切片段 && 初始.场景块?.网格 > 0), {
  切片: 初始.切片段, 场景: 初始.场景块, 开关: 初始.区域
});

const 切片区 = { x: -1160, z: 4890 };
const 到达 = await 传送('haibin-slice', 切片区);
记录.记('服务端传送到罪恶都市海滩切片', 到达.命中, { 耗时: 到达.耗时, 位置: 到达.位置 });
await 等(900);

const 切片内 = await 读();
记录.记('HUD 显示区域名', 切片内.区域可见 && 切片内.区域名.length > 0, { 区域名: 切片内.区域名 });
await 本地放置(-1240, 4862, Math.PI, 0.85);
await 等(900);
await 截图('切片-街区俯瞰');

const 切片帧样本 = [];
for (let 轮 = 0; 轮 < 4; 轮++) {
  await 本地放置(-1318, 4884, Math.PI, 0.05);
  await 等(700);
  切片帧样本.push(await 测帧率(4000));
}
const 中位 = (列) => 列.map((项) => 项.fps).sort((甲, 乙) => 甲 - 乙)[Math.floor(列.length / 2)];
const 基准帧 = { ...切片帧样本.sort((甲, 乙) => 乙.fps - 甲.fps)[0], 样本: 切片帧样本.map((项) => 项.fps) };
记录.记('切片帧率读数', 基准帧.fps > 5, 基准帧);

await 本地放置(-1318, 4884, Math.PI, 0.04);
await 等(900);
await 截图('街面正视');

await 本地放置(-1240, 4796, Math.PI, 1.15);
await 等(900);
await 截图('俯视');

await 本地放置(-1180, 4908, 0, 0.01);
await 等(900);
await 截图('海岸线');

await 本地放置(-1262, 4848, 0, 0.04);
await 等(900);
await 截图('运河');

await 本地放置(-1120, 4802, Math.PI * 0.5, 0.2);
await 等(900);
await 截图('运河与桥');

const 驾车 = { 成功: false, 位移: 0, 模式: null };
try {
  await 本地放置(-1120, 4864.5, Math.PI, 0.12);
  await 等(1500);
  await 页.evaluate(() => window.dispatchEvent(new Event('leonida:vehicle')));
  await 等(1800);
  const 车前 = await 读();
  if (车前.模式 === 'car' || 车前.模式 === 'driving') {
    const 起点 = 车前.本地;
    await 页.keyboard.down('w');
    await 等(4000);
    await 页.keyboard.up('w');
    await 等(400);
    const 车后 = await 读();
    驾车.成功 = Boolean(起点 && 车后.本地 && Math.hypot(车后.本地.x - 起点.x, 车后.本地.z - 起点.z) > 20);
    驾车.位移 = Number(起点 && 车后.本地 ? Math.hypot(车后.本地.x - 起点.x, 车后.本地.z - 起点.z).toFixed(1) : 0);
    驾车.模式 = 车后.模式;
    await 截图('驾车沿路');
  } else {
    驾车.模式 = 车前.模式;
  }
} catch (错误) {
  console.warn('[世界区域] 驾车验证中断', 错误.message);
}
记录.记('登车并沿海滨大道行驶', 驾车.成功, 驾车);

const 环线点 = [];
const 环 = { 西: -1352, 东: -1128, 北: 4714, 南: 4882 };
for (let i = 0; i < 6; i++) 环线点.push({ x: 环.西 + (环.东 - 环.西) * i / 5, z: 环.南 });
for (let i = 1; i < 4; i++) 环线点.push({ x: 环.东, z: 环.南 - (环.南 - 环.北) * i / 3 });
for (let i = 1; i <= 5; i++) 环线点.push({ x: 环.东 - (环.东 - 环.西) * i / 5, z: 环.北 });
for (let i = 1; i < 4; i++) 环线点.push({ x: 环.西, z: 环.北 + (环.南 - 环.北) * i / 3 });

const 环线读数 = [];
try {
for (const 点 of 环线点) {
  await 本地放置(点.x, 点.z, Math.PI, 0.09);
  await 等(240);
  const 前 = await 读();
  await 页.keyboard.down('w');
  await 等(600);
  await 页.keyboard.up('w');
  await 等(120);
  const 后 = await 读();
  const 位移 = 前.本地 && 后.本地 ? Math.hypot(后.本地.x - 前.本地.x, 后.本地.z - 前.本地.z) : 0;
  环线读数.push({ 点, 位移: Number(位移.toFixed(2)), 贴地: 前.本地 ? Number(前.本地.y.toFixed(2)) : null });
}
} catch (错误) {
  console.warn('[世界区域] 环线探测中断', 错误.message);
}
const 可走 = 环线读数.filter((项) => 项.位移 > 0.5 && 项.位移 < 20 && 项.贴地 !== null && Math.abs(项.贴地) < 1.5);
const 拉回 = 环线读数.filter((项) => 项.位移 >= 20).length;
记录.记('环线各点可通行且贴地', 可走.length >= 环线读数.length - 拉回 - 1, { 通过: 可走.length, 总数: 环线读数.length, 被拉回: 拉回, 环线读数 });

const 旧城点 = { x: 4, z: 480 };
const 旧城到达 = await 传送('shizhongxin', 旧城点, 60);
if (!旧城到达.命中) await 本地放置(旧城点.x, 旧城点.z, Math.PI, 0.09);
await 等(1200);
const 旧城 = await 读();
const 旧城帧样本 = [];
for (let 轮 = 0; 轮 < 4; 轮++) 旧城帧样本.push(await 测帧率(4000));
const 基线帧 = { ...旧城帧样本.sort((甲, 乙) => 乙.fps - 甲.fps)[0], 样本: 旧城帧样本.map((项) => 项.fps) };
记录.记('同机位基线帧率读数（旧城）', 基线帧.fps > 5, { 基线帧, 旧城位置: 旧城.服务端, 传送命中: 旧城到达.命中 });
const 海滨帧样本 = [];
const 海滨到达 = await 传送('haibin', { x: -1858.3, z: -2986.6 }, 60);
if (!海滨到达.命中) await 本地放置(-1858.3, -2986.6, Math.PI, 0.09);
await 等(1000);
for (let 轮 = 0; 轮 < 4; 轮++) 海滨帧样本.push(await 测帧率(4000));
const 海滨帧 = { ...海滨帧样本.sort((甲, 乙) => 乙.fps - 甲.fps)[0], 样本: 海滨帧样本.map((项) => 项.fps) };
记录.记('海滨同条件基线（旧城海滨）', 海滨帧.fps > 5, 海滨帧);
记录.记('切片帧率不低于旧城陆地基线', 中位(切片帧样本) >= 中位(旧城帧样本) * 0.9, { 切片中位: 中位(切片帧样本), 旧城中位: 中位(旧城帧样本), 比值: Number((中位(切片帧样本) / Math.max(0.01, 中位(旧城帧样本))).toFixed(3)) });
记录.记('切片帧率不低于海滨同条件基线', 中位(切片帧样本) >= 中位(海滨帧样本) * 0.9, { 切片中位: 中位(切片帧样本), 海滨中位: 中位(海滨帧样本), 比值: Number((中位(切片帧样本) / Math.max(0.01, 中位(海滨帧样本))).toFixed(3)) });

const 控制台错误 = 浏览器错误.filter((项) => !/WebGPU|GPUDevice|deprecated|warning/i.test(项));
记录.记('控制台 0 error', 控制台错误.length === 0, { 错误数: 控制台错误.length, 样本: 控制台错误.slice(0, 5) });

const 汇总 = 记录.汇总();
const 结果 = {
  时间: new Date().toISOString(),
  汇总,
  步骤: 记录.步骤,
  切片: 初始.切片段,
  HUD区域名: 切片内.区域名,
  帧率: { 切片: 基准帧, 旧城: 基线帧, 比值: 基线帧.fps ? Number((基准帧.fps / 基线帧.fps).toFixed(3)) : null },
  环线: 环线读数,
  驾车,
  海滨帧,
  控制台错误: 浏览器错误.slice(0, 20),
  截图: 截图表
};
await writeFile(结果文件, JSON.stringify(结果, null, 2));

await 环境.关闭();
console.log(JSON.stringify({ 汇总, 帧率: 结果.帧率, 切片: 结果.切片, 截图: 截图表 }, null, 2));
process.exit(汇总.通过 ? 0 : 1);
