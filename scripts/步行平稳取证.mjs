import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawn, execSync } from 'node:child_process';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const { tsImport } = await import(import.meta.resolve('tsx/esm/api'));
const { 相机晃动均方根, 步行平稳阈值, 步行平稳双口径判定, 抖动地板 } = await tsImport(
  pathToFileURL(resolve('shared/domain/镜头语言.ts')).href,
  import.meta.url
);

const 参数 = new Map();
for (const 项 of process.argv.slice(2)) {
  const 命中 = /^--([^=]+)=(.*)$/.exec(项);
  if (命中) 参数.set(命中[1], 命中[2]);
}
const 取参 = (名, 缺省) => 参数.get(名) ?? 缺省;
const 模式 = 取参('模式', '步行');
const 输出目录 = resolve(取参('输出', '开发文档/第三次进一步开发/XHGC-三轮整改/artifacts/C3'));
const 窗口秒 = Number(取参('窗口秒', '60'));
const 预热秒 = Number(取参('预热秒', '2'));
const 重复 = Number(取参('重复', '3'));
const 页面端口 = Number(取参('页面端口', '5261'));
const 浏览器路径 = 取参('浏览器', process.env.GTA6_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe');
const 相机文件 = resolve('client/world/js/摄像机.js');
const 镜头手感文件 = resolve('client/world/js/镜头手感.js');
const 相机指纹 = createHash('sha256').update(await readFile(相机文件)).digest('hex');
const 手感指纹 = createHash('sha256').update(await readFile(镜头手感文件)).digest('hex');
const 采集时刻 = new Date().toISOString();
const 米 = 值 => Number(Number.isFinite(值) ? 值.toFixed(6) : 0);
const 微 = 值 => Number(Number.isFinite(值) ? 值.toFixed(9) : 0);
const 中位 = 列 => {
  const 排 = [...列].filter(Number.isFinite).sort((甲, 乙) => 甲 - 乙);
  if (!排.length) return 0;
  const 中 = Math.floor(排.length / 2);
  return 排.length % 2 ? 排[中] : (排[中 - 1] + 排[中]) / 2;
};
const 转度 = 值 => Number(((值 * 180) / Math.PI).toFixed(3));

function 端口占用(端口) {
  try {
    const 输出 = execSync(`netstat -ano | findstr ":${端口} .*LISTENING"`, { encoding: 'utf8', shell: 'cmd.exe' });
    return 输出.trim().length > 0;
  } catch {
    return false;
  }
}

async function 启动台架() {
  if (端口占用(页面端口)) throw new Error(`台架端口 ${页面端口} 已被占用，换 --页面端口`);
  const 台架配置 = resolve('临时文件/c3-bench/vite台架.config.mjs');
  const 配置参数 = existsSync(台架配置) ? ['--config', 台架配置] : [];
  const vite = spawn(process.execPath, [
    'node_modules/vite/bin/vite.js', ...配置参数, '--port', String(页面端口), '--host', '127.0.0.1', '--strictPort', '--bypass-lock'
  ], { stdio: 'ignore', env: { ...process.env, GTA6_PREFIX: '' } });
  const 地址 = `http://127.0.0.1:${页面端口}/临时文件/c3-bench/bench.html`;
  let 浏览器 = null;
  try {
    let 就绪 = false;
    for (let 次 = 0; 次 < 90; 次 += 1) {
      await new Promise(完成 => setTimeout(完成, 500));
      try {
        const 探针 = await fetch(`http://127.0.0.1:${页面端口}/`, { signal: AbortSignal.timeout(1500) });
        if (探针.ok) { 就绪 = true; break; }
      } catch {}
    }
    if (!就绪) throw new Error('台架页面服务未起来');
    浏览器 = await chromium.launch({
      executablePath: 浏览器路径,
      headless: true,
      args: [
        '--no-first-run', '--mute-audio', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
        '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'
      ]
    });
    const 上下文 = await 浏览器.newContext({ viewport: { width: 1920, height: 1080 } });
    const 页 = await 上下文.newPage();
    const 页面错误 = [];
    页.on('console', 消息 => {
      if (消息.type() !== 'error') return;
      const 文本 = 消息.text();
      if (/Failed to load resource|favicon/.test(文本)) return;
      页面错误.push(文本.slice(0, 300));
    });
    页.on('pageerror', 错 => 页面错误.push(`pageerror:${错.message.slice(0, 300)}`));
    await 页.goto(地址, { waitUntil: 'load', timeout: 60000 });
    await 页.waitForFunction(() => globalThis.__台架就绪 === true, null, { timeout: 90000 });
    // 预热一次：vite 首次装载会对依赖做一次优化并整页 reload，先让它发生，避免打断正式采集
    await 页.reload({ waitUntil: 'load', timeout: 60000 }).catch(() => {});
    await 页.waitForFunction(() => globalThis.__台架就绪 === true, null, { timeout: 90000 });
    await new Promise(完成 => setTimeout(完成, 1200));
    return { 页, 浏览器, vite, 页面错误, 地址 };
  } catch (错) {
    try { await 浏览器?.close(); } catch {}
    try { vite.kill(); } catch {}
    throw 错;
  }
}

async function 关闭台架(环境) {
  try { await 环境.浏览器?.close(); } catch {}
  try { 环境.vite?.kill(); } catch {}
}

function 步行页内(配置) {
  return (async () => {
    const { 摄像机 } = globalThis.__台架;
    const 画布 = {
      style: {}, addEventListener() {}, removeEventListener() {},
      requestPointerLock() {}, hasPointerCapture: () => false, releasePointerCapture() {}, setPointerCapture() {}
    };
    const 地面 = () => 0;
    const 近处 = () => [];
    const 起点域 = performance.now();
    const 实体表 = [];
    const 相机表 = [];
    const 采样 = [];
    for (const 场 of 配置.场景) {
      for (let 序 = 0; 序 < 配置.重复; 序 += 1) {
        const 实体 = {
          type: 'person',
          position: { x: 序 * 6, y: 0, z: 序 * 40 },
          heading: 0,
          speed: 场.速度,
          cameraTargetOffset: { x: 0, y: 1.55, z: 0 },
          chaseDistance: 4.3,
          chaseHeight: 1.95
        };
        const 控制 = {
          activeMode: 'person',
          getActiveEntity: () => 实体,
          nearColliders: 近处,
          getGroundHeight: 地面,
          reportCollision() {},
          setCollisionListener() {}
        };
        实体表.push(实体);
        相机表.push(new 摄像机.摄像机系统(画布, 控制, { 取瞄准: () => false }));
        采样.push([]);
      }
    }
    const 时钟 = 实体表.map(() => 0);
    let 上帧 = 起点域;
    let 总帧 = 0;
    await new Promise(解决 => {
      const 保护 = setTimeout(解决, (配置.预热秒 + 配置.窗口秒 + 20) * 1000);
      const 循环 = () => {
        const 今 = performance.now();
        const dt = Math.min(0.05, Math.max(1 / 240, (今 - 上帧) / 1000));
        上帧 = 今;
        const 时段 = (今 - 起点域) / 1000;
        总帧 += 1;
        for (let 序 = 0; 序 < 实体表.length; 序 += 1) {
          const 实体 = 实体表[序];
          if (时段 >= 配置.预热秒 && 实体.speed > 0) 实体.position.z += 实体.speed * dt;
          时钟[序] += dt;
          相机表[序].update(dt, 时钟[序]);
          if (时段 >= 配置.预热秒 && 时段 <= 配置.预热秒 + 配置.窗口秒) {
            const 位 = 相机表[序].camera.position;
            采样[序].push({ x: 位.x, y: 位.y, z: 位.z });
          }
        }
        if (时段 < 配置.预热秒 + 配置.窗口秒) requestAnimationFrame(循环);
        else { clearTimeout(保护); 解决(); }
      };
      requestAnimationFrame(循环);
    });
    const 时长 = Math.max(0.001, performance.now() - 起点域 - 配置.预热秒 * 1000);
    return {
      帧率: Number((总帧 / (时长 / 1000)).toFixed(2)),
      窗口: 实体表.map((实体, 序) => ({
        场景: 配置.场景[Math.floor(序 / 配置.重复)].名,
        速度: 实体.speed,
        序号: 序 % 配置.重复,
        帧数: 采样[序].length,
        样本: 采样[序]
      }))
    };
  })();
}

async function 跑页内(环境, 页内函数, 参数) {
  const 重试上限 = 4;
  for (let 尝试 = 0; 尝试 < 重试上限; 尝试 += 1) {
    try {
      return await 环境.页.evaluate(页内函数, 参数);
    } catch (错) {
      const 可重试 = /Execution context was destroyed|Target closed|navigat|interrupted/i.test(String(错 && 错.message));
      if (!可重试 || 尝试 === 重试上限 - 1) throw 错;
      console.log(`[台架] 页面被导航打断（${String(错.message).slice(0, 60)}），等它落定后重跑（第 ${尝试 + 1} 次重试）`);
      await new Promise(完成 => setTimeout(完成, 3000 + 尝试 * 2000));
      try {
        await 环境.页.waitForLoadState('load', { timeout: 20000 });
        await 环境.页.waitForFunction(() => globalThis.__台架就绪 === true, null, { timeout: 60000 });
      } catch {
        console.log('[台架] 页面未自行恢复，重新打开台架页面');
      }
      try {
        const 就绪 = await 环境.页.evaluate(() => globalThis.__台架就绪 === true).catch(() => false);
        if (!就绪) {
          await 环境.页.goto(环境.地址, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
          await 环境.页.waitForFunction(() => globalThis.__台架就绪 === true, null, { timeout: 90000 }).catch(() => {});
        }
      } catch {}
      await new Promise(完成 => setTimeout(完成, 1500));
    }
  }
  throw new Error('页内执行重试耗尽');
}

async function 跑步行() {
  const 环境 = await 启动台架();
  try {
    const 结果 = await 跑页内(环境, 步行页内, { 窗口秒, 预热秒, 重复, 场景: [{ 名: '静止站立', 速度: 0 }, { 名: '直行四米每秒', 速度: 4 }, { 名: '匀速步行', 速度: 2.2 }] });
    const 每窗口 = [];
    for (const 窗 of 结果.窗口) {
      const 均方根 = 相机晃动均方根(窗.样本);
      每窗口.push(微(均方根));
      console.log(`[步行] ${窗.场景} 第${窗.序号 + 1}次 帧数=${窗.帧数} RMS=${均方根.toFixed(9)}`);
    }
    const 场景表 = [...new Set(结果.窗口.map(窗 => 窗.场景))];
    const 场景中位 = {};
    for (const 名 of 场景表) {
      const 列 = 结果.窗口.filter(窗 => 窗.场景 === 名).map(窗 => 相机晃动均方根(窗.样本));
      场景中位[名] = 微(中位(列));
    }
    const 基线B = 微(中位(Object.values(场景中位)));
    await mkdir(输出目录, { recursive: true });
    const 汇总 = {
      采集时刻, 相机指纹, 手感指纹,
      模式: '步行', 台架: '真实 Chrome + 真实 摄像机.js + 真实 rAF（平地，无碰撞体）',
      窗口秒, 预热秒, 重复, 帧率: 结果.帧率, 视口: '1920×1080',
      场景中位, 基线B, 每窗口, 阈值: 步行平稳阈值
    };
    await writeFile(join(输出目录, '步行平稳-汇总.json'), JSON.stringify(汇总, null, 1), 'utf8');
    const 行 = ['场景,窗口,帧数,均方根'];
    结果.窗口.forEach((窗, 序) => 行.push(`${窗.场景},${窗.序号 + 1},${窗.帧数},${每窗口[序]}`));
    await writeFile(join(输出目录, '步行平稳-窗口.csv'), String.fromCharCode(0xfeff) + 行.join(String.fromCharCode(13, 10)), 'utf8');
    if (取参('基线', 'auto') === 'write') {
      await writeFile(join(输出目录, '基线B.json'), JSON.stringify(汇总, null, 1), 'utf8');
      console.log(`[步行] 基线 B = ${基线B.toFixed(9)} m 已写入 基线B.json（相机 ${相机指纹.slice(0, 12)} 帧率 ${结果.帧率}）`);
      return { 基线B };
    }
    let 基线 = null;
    try { 基线 = JSON.parse(await readFile(join(输出目录, '基线B.json'), 'utf8')); } catch {}
    if (!基线) {
      await writeFile(join(输出目录, '基线B.json'), JSON.stringify(汇总, null, 1), 'utf8');
      console.log(`[步行] 基线 B = ${基线B.toFixed(9)} m（首次采集）`);
      return { 基线B };
    }
    const 固定步长 = await 测固定步长();
    const 固定步长最大 = Math.max(...Object.values(固定步长));
    const 判据 = 步行平稳双口径判定(固定步长最大, 基线B, 基线.基线B);
    const 地板 = 微(抖动地板(0.006, 0.001588, 4));
    const 复测 = {
      采集时刻, 相机指纹, 手感指纹,
      基线: { 采集时刻: 基线.采集时刻, 相机指纹: 基线.相机指纹, 基线B: 基线.基线B, 场景中位: 基线.场景中位 },
      复测: { 场景中位, 基线B, 帧率: 结果.帧率 },
      口径: 'D142 双口径（两条都必须满足）',
      固定步长: { 场景均方根: 固定步长, 实测: 微(判据.固定步长.实测), 上限: 判据.固定步长.上限, 通过: 判据.固定步长.通过 },
      相对: { 实测: 微(判据.相对.实测), 上限: 微(判据.相对.上限), 倍数: 微(基线B / (基线.基线B || 1)), 通过: 判据.相对.通过 },
      抖动地板: { 帧间隔中位秒: 0.006, 帧间隔差均方根秒: 0.001588, 四米每秒地板: 地板, 说明: '真机 rAF 采样下二阶差分均方根的地板，原 0.004 m 绝对线因此作废' },
      通过: 判据.通过
    };
    await writeFile(join(输出目录, '步行平稳-复测.json'), JSON.stringify(复测, null, 1), 'utf8');
    console.log(`[步行] 绝对口径（定步长 60Hz）实测 ${判据.固定步长.实测.toExponential(3)} 上限 ${判据.固定步长.上限} ${判据.固定步长.通过 ? '通过' : '失败'}`);
    console.log(`[步行] 相对口径（真机 rAF）实测 ${判据.相对.实测.toFixed(9)} 上限 ${判据.相对.上限.toFixed(9)}（${(判据.相对.实测 / 判据.相对.上限).toFixed(3)}×B）${判据.相对.通过 ? '通过' : '失败'}`);
    console.log(`[步行] 抖动地板 ${地板} m（中位 6.00 ms / Δdt RMS 1.588 ms @ 4 m/s），原 0.004 m 绝对线已作废`);
    console.log(`[步行] 双口径 ${判据.通过 ? '通过' : '失败'}`);
    if (!判据.通过) process.exitCode = 1;
    return { 基线B, 判据 };
  } finally {
    if (环境.页面错误.length) console.log(`[步行] 页面错误 ${JSON.stringify(环境.页面错误.slice(0, 5))}`);
    await 关闭台架(环境);
  }
}

function 驾驶页内(配置) {
  return (async () => {
    const { 车辆, 辅助, 姿态, 摄像机 } = globalThis.__台架;
    const 画布 = {
      style: {}, addEventListener() {}, removeEventListener() {},
      requestPointerLock() {}, hasPointerCapture: () => false, releasePointerCapture() {}, setPointerCapture() {}
    };
    const 墙表 = [
      { minX: -9, maxX: 9, minZ: 150, maxZ: 152, minY: 0, maxY: 9 },
      { minX: -9, maxX: 9, minZ: 260, maxZ: 262, minY: 0, maxY: 9 },
      { minX: -9, maxX: 9, minZ: 380, maxZ: 382, minY: 0, maxY: 9 }
    ];
    const 计数器 = { 近处查询: 0, 投影重建: 0 };
    const 近处 = (x, z, 半径) => {
      计数器.近处查询 += 1;
      return 墙表.filter(墙 => x + 半径 > 墙.minX && x - 半径 < 墙.maxX && z + 半径 > 墙.minZ && z - 半径 < 墙.maxZ);
    };
    const 地面 = () => 0;
    const 参数 = 车辆.取车辆参数按车型('sedan');
    let 状态 = 车辆.初始车辆状态(参数, 0);
    let 姿态值 = { ...姿态.初始姿态 };
    let 遥测 = null;
    const 实体 = {
      type: 'car',
      position: { x: 0, y: 0, z: 0 },
      heading: 0,
      speed: 0,
      cameraTargetOffset: { x: 0, y: 0.96, z: 0 },
      chaseDistance: 5.5,
      chaseHeight: 2.12,
      mesh: { rotation: { x: 0, y: 0, z: 0, order: 'YXZ' } },
      车辆遥测: null
    };
    const 控制 = {
      activeMode: 'car',
      getActiveEntity: () => 实体,
      nearColliders: 近处,
      getGroundHeight: 地面,
      reportCollision() {},
      setCollisionListener() {}
    };
    const 相机 = new 摄像机.摄像机系统(画布, 控制, { 取瞄准: () => false });
    const 原重建 = 相机.camera.updateProjectionMatrix.bind(相机.camera);
    相机.camera.updateProjectionMatrix = () => { 计数器.投影重建 += 1; return 原重建(); };
    const 采样 = [];
    const 起点域 = performance.now();
    let 上帧 = 起点域;
    let 时钟 = 0;
    let 扶正秒 = 0;
    await new Promise(解决 => {
      const 保护 = setTimeout(解决, (配置.时长 + 20) * 1000);
      const 循环 = () => {
        const 今 = performance.now();
        const dt = Math.min(0.05, Math.max(1 / 240, (今 - 上帧) / 1000));
        上帧 = 今;
        时钟 += dt;
        const 段 = 配置.时间轴.find(项 => 时钟 < 项.至) || 配置.时间轴[配置.时间轴.length - 1];
        const 转向 = Number.isFinite(段.摆幅) ? 段.摆幅 * Math.sin((2 * Math.PI * 时钟) / 段.周期) : (段.转向 || 0);
        const 结果 = 车辆.步进车辆状态(状态, { 油门: 段.油门, 刹车: 段.刹车, 转向 }, 参数, 辅助.辅助默认, dt);
        状态 = 结果.状态;
        遥测 = 结果.遥测;
        if (段.扶正) {
          // 与 client/world/js/车辆手感.js:212-223 的 扶正推进 同步：900 ms 内把姿态插值回正
          扶正秒 += dt;
          const 进度 = Math.min(1, 扶正秒 / 0.9);
          const 插值 = 姿态.扶正插值(姿态值, 进度);
          姿态值 = { 横滚: 插值.横滚, 俯仰: 插值.俯仰, 横滚速度: 0, 俯仰速度: 0, 状态: 姿态.判定姿态状态(插值.横滚, 插值.俯仰) };
        } else {
          姿态值 = 姿态.步进姿态(姿态值, {
            速度: 遥测.速度,
            转向率: 遥测.横摆角速度,
            横向加速度: 遥测.侧向加速度,
            纵向加速度: 遥测.纵向加速度,
            横滚冲击: 段.横滚冲击 || 0,
            俯仰冲击: 段.俯仰冲击 || 0
          }, dt);
        }
        实体.position.x = 状态.x;
        实体.position.z = 状态.z;
        实体.position.y = 0;
        实体.heading = 状态.朝向;
        实体.speed = 遥测.速度;
        实体.车辆遥测 = 遥测;
        实体.mesh.rotation.x = 姿态值.俯仰;
        实体.mesh.rotation.z = 姿态值.横滚;
        相机.update(dt, 时钟);
        const 位 = 相机.camera.position;
        const 距离 = Math.hypot(位.x - 实体.position.x, 位.z - 实体.position.z);
        const 方位 = Math.atan2(位.x - 实体.position.x, 位.z - 实体.position.z);
        const 夹角 = Math.atan2(Math.sin(方位 - (实体.heading + Math.PI)), Math.cos(方位 - (实体.heading + Math.PI)));
        const 抖动 = Math.hypot(位.x - 相机.currentPos.x, 位.y - 相机.currentPos.y, 位.z - 相机.currentPos.z);
        采样.push({
          t: Number(时钟.toFixed(3)), 段: 段.名,
          速度: 遥测.速度, 纵向G: 遥测.纵向加速度, 侧向G: 遥测.侧向加速度, 横摆: 遥测.横摆角速度, 转向,
          偏航: 实体.heading, 相机偏航: 相机.取视角偏航(), 横滚: 姿态值.横滚, 俯仰: 姿态值.俯仰, 姿态: 姿态值.状态,
          翻覆进度: 相机.翻覆进度 ?? 0,
          视野: 相机.camera.fov, 距离, 眼高: 位.y, 夹角,
          前瞻: 相机.前瞻偏移 ?? 0, 抖动, 遮挡: 相机.遮挡,
          遮挡采样: 相机.遮挡采样次数 ?? 0, 遮挡跳过: 相机.遮挡跳过次数 ?? 0, 视野重建: 相机.视野重建次数 ?? 0,
          近处查询: 计数器.近处查询, 投影重建: 计数器.投影重建,
          相机x: 位.x, 相机y: 位.y, 相机z: 位.z
        });
        if (时钟 < 配置.时长) requestAnimationFrame(循环);
        else { clearTimeout(保护); 解决(); }
      };
      requestAnimationFrame(循环);
    });
    return { 采样 };
  })();
}

const 时间轴 = [
  { 至: 5, 名: '起步', 油门: 0, 刹车: 0, 转向: 0 },
  { 至: 20, 名: '直道加速', 油门: 1, 刹车: 0, 转向: 0 },
  { 至: 24, 名: '匀速巡航', 油门: 0.35, 刹车: 0, 转向: 0 },
  { 至: 27, 名: '急刹', 油门: 0, 刹车: 1, 转向: 0 },
  { 至: 29, 名: '停稳', 油门: 0, 刹车: 0, 转向: 0 },
  { 至: 47, 名: '连续弯', 油门: 0.55, 刹车: 0, 转向: 0, 摆幅: 0.62, 周期: 2.4 },
  { 至: 49, 名: '回正', 油门: 0.5, 刹车: 0, 转向: 0 },
  { 至: 50.4, 名: '翻覆', 油门: 0.8, 刹车: 0, 转向: 0.3, 横滚冲击: 32 },
  { 至: 55, 名: '翻覆静止', 油门: 0, 刹车: 0.4, 转向: 0 },
  { 至: 57, 名: '扶正', 油门: 0, 刹车: 0, 转向: 0, 扶正: true },
  { 至: 60, 名: '扶正后起步', 油门: 0.6, 刹车: 0, 转向: 0 }
];

async function 跑驾驶() {
  const 环境 = await 启动台架();
  try {
    const 结果 = await 跑页内(环境, 驾驶页内, { 时长: 60, 时间轴 });
    const 采样 = 结果.采样;
    await mkdir(输出目录, { recursive: true });
    const 列 = ['时间秒', '段', '速度', '纵向G', '侧向G', '横摆', '转向', '车头度', '相机偏航度', '横滚度', '俯仰度', '姿态', '翻覆进度', '视野', '距离', '眼高', '夹角度', '前瞻', '抖动', '遮挡', '遮挡采样', '遮挡跳过', '视野重建', '近处查询', '投影重建', '相机x', '相机y', '相机z'];
    const 行 = [String.fromCharCode(0xfeff) + 列.join(',')];
    for (const 点 of 采样) {
      行.push([
        点.t, 点.段, 米(点.速度), 米(点.纵向G), 米(点.侧向G), 米(点.横摆), 米(点.转向),
        转度(点.偏航), 转度(点.相机偏航), 转度(点.横滚), 转度(点.俯仰), 点.姿态, 微(点.翻覆进度),
        米(点.视野), 米(点.距离), 米(点.眼高), 转度(点.夹角), 米(点.前瞻), 米(点.抖动),
        米(点.遮挡), 点.遮挡采样, 点.遮挡跳过, 点.视野重建, 点.近处查询, 点.投影重建,
        米(点.相机x), 米(点.相机y), 米(点.相机z)
      ].join(','));
    }
    await writeFile(join(输出目录, '驾驶曲线.csv'), 行.join(String.fromCharCode(13, 10)), 'utf8');
    const 段表 = [...new Set(采样.map(点 => 点.段))];
    const 段汇总 = {};
    for (const 段 of 段表) {
      const 列点 = 采样.filter(点 => 点.段 === 段);
      if (!列点.length) continue;
      const 视野 = 列点.map(点 => 点.视野);
      const 视野跳变 = [];
      for (let 序 = 1; 序 < 视野.length; 序 += 1) 视野跳变.push(Math.abs(视野[序] - 视野[序 - 1]));
      视野跳变.sort((甲, 乙) => 甲 - 乙);
      const 分位 = (列, 比) => (列.length ? 列[Math.min(列.length - 1, Math.floor(列.length * 比))] : 0);
      const 最大视野跳变 = 视野跳变.length ? 视野跳变[视野跳变.length - 1] : 0;
      const 视野跳变均值 = 视野跳变.length ? 视野跳变.reduce((合, 值) => 合 + 值, 0) / 视野跳变.length : 0;
      const 视野跳变p99 = 分位(视野跳变, 0.99);
      const 视野跳变超零点零三 = 视野跳变.filter(值 => 值 > 0.03).length;
      const 角度 = 列点.map(点 => Math.abs(点.夹角));
      const 偏航 = 列点.map(点 => 点.相机偏航);
      let 偏航角速度峰值 = 0;
      for (let 序 = 1; 序 < 偏航.length; 序 += 1) {
        const 间隔 = Number(列点[序].t) - Number(列点[序 - 1].t);
        if (!(间隔 > 1e-4)) continue;
        const 差 = Math.abs(偏航[序] - 偏航[序 - 1]);
        偏航角速度峰值 = Math.max(偏航角速度峰值, Math.min(差, Math.PI) / 间隔);
      }
      段汇总[段] = {
        帧数: 列点.length,
        速度范围: [米(Math.min(...列点.map(点 => 点.速度))), 米(Math.max(...列点.map(点 => 点.速度)))],
        视野范围: [米(Math.min(...视野)), 米(Math.max(...视野))],
        最大单帧视野跳变: 米(最大视野跳变),
        视野跳变均值: 米(视野跳变均值),
        视野跳变p99: 米(视野跳变p99),
        视野跳变超零点零三帧数: 视野跳变超零点零三,
        偏航角速度峰值度每秒: 转度(偏航角速度峰值),
        夹角最大度: 转度(Math.max(...角度)),
        夹角均方根度: 转度(Math.sqrt(角度.reduce((合, 值) => 合 + 值 * 值, 0) / 角度.length)),
        前瞻范围: [米(Math.min(...列点.map(点 => 点.前瞻))), 米(Math.max(...列点.map(点 => 点.前瞻)))],
        抖动最大: 米(Math.max(...列点.map(点 => 点.抖动))),
        遮挡最大: 米(Math.max(...列点.map(点 => 点.遮挡))),
        遮挡采样增量: 列点[列点.length - 1].遮挡采样 - 列点[0].遮挡采样,
        遮挡跳过增量: 列点[列点.length - 1].遮挡跳过 - 列点[0].遮挡跳过,
        视野重建增量: 列点[列点.length - 1].视野重建 - 列点[0].视野重建,
        近处查询增量: 列点[列点.length - 1].近处查询 - 列点[0].近处查询,
        投影重建增量: 列点[列点.length - 1].投影重建 - 列点[0].投影重建,
        横滚最大度: 转度(Math.max(...列点.map(点 => Math.abs(点.横滚)))),
        相机偏航摆幅度: 转度(Math.max(...列点.map(点 => 点.相机偏航)) - Math.min(...列点.map(点 => 点.相机偏航))),
        相机二阶差分均方根: 微(相机晃动均方根(列点.map(点 => ({ x: 点.相机x, y: 点.相机y, z: 点.相机z }))))
      };
    }
    const 翻覆段 = 采样.filter(点 => 点.姿态 === '翻覆');
    const 汇总 = {
      采集时刻, 相机指纹, 手感指纹,
      模式: '驾驶',
      台架: '真实 Chrome + 真实 车辆驱动模型/车辆姿态/摄像机.js + 真实 rAF（平地，3 处合成遮挡墙）',
      时长秒: 60, 帧数: 采样.length,
      段汇总,
      翻覆: {
        帧数: 翻覆段.length,
        车头偏航摆幅度: 翻覆段.length > 1 ? 转度(Math.max(...翻覆段.map(点 => 点.偏航)) - Math.min(...翻覆段.map(点 => 点.偏航))) : 0,
        相机偏航摆幅度: 翻覆段.length > 1 ? 转度(Math.max(...翻覆段.map(点 => 点.相机偏航)) - Math.min(...翻覆段.map(点 => 点.相机偏航))) : 0,
        最大翻覆进度: 微(Math.max(...采样.map(点 => 点.翻覆进度))),
        翻覆段视野范围: 翻覆段.length ? [米(Math.min(...翻覆段.map(点 => 点.视野))), 米(Math.max(...翻覆段.map(点 => 点.视野)))] : null
      },
      总遮挡采样: 采样[采样.length - 1].遮挡采样,
      总遮挡跳过: 采样[采样.length - 1].遮挡跳过,
      总视野重建: 采样[采样.length - 1].视野重建,
      总近处查询: 采样[采样.length - 1].近处查询,
      总投影重建: 采样[采样.length - 1].投影重建,
      总帧数: 采样.length
    };
    await writeFile(join(输出目录, '驾驶曲线-汇总.json'), JSON.stringify(汇总, null, 1), 'utf8');
    console.log(`[驾驶] 帧数 ${采样.length} 遮挡采样 ${汇总.总遮挡采样} 跳过 ${汇总.总遮挡跳过} 视野重建 ${汇总.总视野重建} 近处查询 ${汇总.总近处查询} 投影重建 ${汇总.总投影重建}`);
    for (const 段 of 段表) {
      const 项 = 段汇总[段];
      if (项) console.log(`[驾驶] ${段} 速度 ${项.速度范围[0]}→${项.速度范围[1]} 视野 ${项.视野范围[0]}→${项.视野范围[1]} 跳变 p99 ${项.视野跳变p99} 均值 ${项.视野跳变均值} 超0.03帧 ${项.视野跳变超零点零三帧数}/${项.帧数} max ${项.最大单帧视野跳变} 偏航角速度峰值 ${项.偏航角速度峰值度每秒}°/s 夹角≤${项.夹角最大度}° 前瞻≤${项.前瞻范围[1]}`);
    }
    console.log(`[驾驶] 翻覆段 ${汇总.翻覆.帧数} 帧 车头偏航摆幅 ${汇总.翻覆.车头偏航摆幅度}° 相机偏航摆幅 ${汇总.翻覆.相机偏航摆幅度}° 最大进度 ${汇总.翻覆.最大翻覆进度}`);
    return 汇总;
  } finally {
    if (环境.页面错误.length) console.log(`[驾驶] 页面错误 ${JSON.stringify(环境.页面错误.slice(0, 5))}`);
    await 关闭台架(环境);
  }
}

async function 测固定步长(场景 = [{ 名: '静止站立', 速度: 0 }, { 名: '直行四米每秒', 速度: 4 }, { 名: '匀速步行', 速度: 2.2 }]) {
  globalThis.window = { innerWidth: 1920, innerHeight: 1080, addEventListener() {}, removeEventListener() {} };
  globalThis.document = { body: { classList: { toggle() {}, add() {}, remove() {} } }, hidden: false, pointerLockElement: null, addEventListener() {}, removeEventListener() {} };
  const { 摄像机系统 } = await tsImport(pathToFileURL(resolve('client/world/js/摄像机.js')).href, import.meta.url);
  const 画布 = { style: {}, addEventListener() {}, removeEventListener() {}, requestPointerLock() {}, hasPointerCapture: () => false, releasePointerCapture() {}, setPointerCapture() {} };
  const dt = 1 / 60;
  const 场景均方根 = {};
  for (const 场 of 场景) {
    const 实体 = { type: 'person', position: { x: 0, y: 0, z: 0 }, heading: 0, speed: 场.速度, cameraTargetOffset: { x: 0, y: 1.55, z: 0 }, chaseDistance: 4.3, chaseHeight: 1.95 };
    const 控制 = { activeMode: 'person', getActiveEntity: () => 实体, nearColliders: () => [], getGroundHeight: () => 0, reportCollision() {}, setCollisionListener() {} };
    const 相机 = new 摄像机系统(画布, 控制, { 取瞄准: () => false });
    const 样本 = [];
    for (let 帧 = 0; 帧 < Math.round((预热秒 + 窗口秒) * 60); 帧 += 1) {
      实体.position.z += 场.速度 * dt;
      相机.update(dt, 帧 * dt);
      if (帧 >= Math.round(预热秒 * 60)) 样本.push({ x: 相机.camera.position.x, y: 相机.camera.position.y, z: 相机.camera.position.z });
    }
    场景均方根[场.名] = 微(相机晃动均方根(样本));
  }
  return 场景均方根;
}

async function 跑基准() {
  globalThis.window = { innerWidth: 1920, innerHeight: 1080, addEventListener() {}, removeEventListener() {} };
  globalThis.document = { body: { classList: { toggle() {}, add() {}, remove() {} } }, hidden: false, pointerLockElement: null, addEventListener() {}, removeEventListener() {} };
  const { 摄像机系统 } = await import('../client/world/js/摄像机.js');
  const 画布 = { style: {}, addEventListener() {}, removeEventListener() {}, requestPointerLock() {}, hasPointerCapture: () => false, releasePointerCapture() {}, setPointerCapture() {} };
  const 场景 = [{ 名: '静止站立', 速度: 0 }, { 名: '直行四米每秒', 速度: 4 }, { 名: '匀速步行', 速度: 2.2 }];
  const dt = 1 / 60;
  const 场景中位 = {};
  for (const 场 of 场景) {
    const 列 = [];
    for (let 次 = 0; 次 < 重复; 次 += 1) {
      const 实体 = { type: 'person', position: { x: 0, y: 0, z: 次 * 20 }, heading: 0, speed: 场.速度, cameraTargetOffset: { x: 0, y: 1.55, z: 0 }, chaseDistance: 4.3, chaseHeight: 1.95 };
      const 控制 = { activeMode: 'person', getActiveEntity: () => 实体, nearColliders: () => [], getGroundHeight: () => 0, reportCollision() {}, setCollisionListener() {} };
      const 相机 = new 摄像机系统(画布, 控制, { 取瞄准: () => false });
      const 样本 = [];
      for (let 帧 = 0; 帧 < Math.round((预热秒 + 窗口秒) * 60); 帧 += 1) {
        实体.position.z += 场.速度 * dt;
        相机.update(dt, 帧 * dt);
        if (帧 >= Math.round(预热秒 * 60)) 样本.push({ x: 相机.camera.position.x, y: 相机.camera.position.y, z: 相机.camera.position.z });
      }
      列.push(相机晃动均方根(样本));
    }
    场景中位[场.名] = 微(中位(列));
  }
  const 基线B = 微(中位(Object.values(场景中位)));
  await mkdir(输出目录, { recursive: true });
  await writeFile(join(输出目录, '步行平稳-基准节点.json'), JSON.stringify({ 采集时刻, 相机指纹, 手感指纹, 模式: '基准', 来源: 'Node 确定性 60Hz', 窗口秒, 预热秒, 重复, 场景中位, 基线B, 阈值: 步行平稳阈值 }, null, 1), 'utf8');
  console.log(`[基准] Node 确定性 中位数 ${基线B.toFixed(9)} m（相机 ${相机指纹.slice(0, 12)}）`);
  return { 基线B };
}

if (模式 === '步行') await 跑步行();
else if (模式 === '驾驶') await 跑驾驶();
else if (模式 === '基准') await 跑基准();
else throw new Error(`未知模式 ${模式}`);
