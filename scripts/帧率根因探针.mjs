import { chromium } from 'playwright';
import { spawn, execSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import { 获取浏览器锁, 浏览器锁路径, 等待世界就绪, 唤醒帧循环, 启动实机环境, 读参数 } from './实机环境.mjs';
import { readFileSync, rmSync } from 'node:fs';

const 秒数 = 读参数('秒', 60);
const 宽 = 读参数('宽', 1280);
const 高 = 读参数('高', 720);
const 源 = process.argv.find((项) => 项.startsWith('--源='))?.split('=')[1] ?? 'dev';
const 机位 = process.argv.find((项) => 项.startsWith('--机位='))?.split('=')[1] ?? '';
const 备注 = process.argv.find((项) => 项.startsWith('--备注='))?.split('=')[1] ?? '';
const 段阈值 = 读参数('段阈值', 0);
const 剖析毫秒 = 读参数('剖析', 0);
const 静止 = process.argv.includes('--静止');
const 关阴影 = process.argv.includes('--关阴影');
const 世界端口 = 源 === 'dist' ? 8790 : 读参数('世界端口', 8790);
const 页面端口 = 源 === 'dist' ? 5179 : 读参数('页面端口', 5178);
const 输出目录 = resolve('临时文件/帧率根因');

function frame_line(帧) { return (帧.lineNumber ?? 0) + 1; }
const 标签 = `${源}-${宽}x${高}${机位 ? `-${机位}` : ''}${备注 ? `-${备注}` : ''}`;

function 分位(排序, 比例) {
  if (!排序.length) return 0;
  return 排序[Math.min(排序.length - 1, Math.max(0, Math.ceil(比例 * 排序.length) - 1))];
}

function 统计帧(帧) {
  const 间隔 = [];
  for (let 序 = 1; 序 < 帧.length; 序++) 间隔.push(帧[序].t - 帧[序 - 1].t);
  if (间隔.length < 3) return null;
  const 排序 = [...间隔].sort((甲, 乙) => 甲 - 乙);
  const 时长 = (帧[帧.length - 1].t - 帧[0].t) / 1000;
  const 直方 = { '<=9': 0, '9-15': 0, '15-18': 0, '18-20': 0, '20-26': 0, '26-34': 0, '34-50': 0, '>50': 0 };
  for (const 值 of 间隔) {
    if (值 <= 9) 直方['<=9']++;
    else if (值 <= 15) 直方['9-15']++;
    else if (值 <= 18) 直方['15-18']++;
    else if (值 <= 20) 直方['18-20']++;
    else if (值 <= 26) 直方['20-26']++;
    else if (值 <= 34) 直方['26-34']++;
    else if (值 <= 50) 直方['34-50']++;
    else 直方['>50']++;
  }
  const 脚本 = 帧.map((项) => 项.毫秒).sort((甲, 乙) => 甲 - 乙);
  return {
    采样秒: Number(时长.toFixed(2)),
    帧数: 帧.length,
    平均FPS: Number(((帧.length - 1) / 时长).toFixed(2)),
    平均帧间隔: Number((间隔.reduce((甲, 乙) => 甲 + 乙, 0) / 间隔.length).toFixed(2)),
    p1FPS: Number((1000 / 分位(排序, 0.99)).toFixed(2)),
    p5FPS: Number((1000 / 分位(排序, 0.95)).toFixed(2)),
    中位帧间隔: Number(分位(排序, 0.5).toFixed(2)),
    超50毫秒: 间隔.filter((值) => 值 > 50).length,
    直方,
    脚本毫秒: {
      平均: Number((脚本.reduce((甲, 乙) => 甲 + 乙, 0) / 脚本.length).toFixed(2)),
      p50: Number(分位(脚本, 0.5).toFixed(2)),
      p90: Number(分位(脚本, 0.9).toFixed(2)),
      p95: Number(分位(脚本, 0.95).toFixed(2)),
      p99: Number(分位(脚本, 0.99).toFixed(2)),
      最大: Number(脚本[脚本.length - 1].toFixed(2)),
      超6毫秒: 脚本.filter((值) => 值 > 6.06).length,
      超10毫秒: 脚本.filter((值) => 值 > 10).length,
      超12毫秒: 脚本.filter((值) => 值 > 12.2).length,
      超14毫秒: 脚本.filter((值) => 值 > 14).length,
      超18毫秒: 脚本.filter((值) => 值 > 18.2).length
    },
    回调数分布: 帧.reduce((计, 项) => { 计[项.次] = (计[项.次] ?? 0) + 1; return 计; }, {})
  };
}

function 查端口进程(端口) {
  try {
    const 输出 = execSync(`netstat -ano | findstr ":${端口} .*LISTENING"`, { encoding: 'utf8', shell: 'cmd.exe' });
    return [...new Set(输出.split('\n').map((行) => 行.trim().split(/\s+/).pop()).filter((值) => /^\d+$/.test(值)))];
  } catch { return []; }
}

function 清理端口(端口) {
  for (const 进程号 of 查端口进程(端口)) {
    if (String(进程号) === String(process.pid)) continue;
    try { execSync(`taskkill /PID ${进程号} /T /F`, { stdio: 'ignore', shell: 'cmd.exe' }); } catch {}
  }
}

await mkdir(输出目录, { recursive: true });
await mkdir(resolve(输出目录, '数据'), { recursive: true });

const 结果 = { 生成时间: new Date().toISOString(), 标签, 源, 秒数, 错误: [], 采样: null, 段: null, 长任务: null, 快照: [], 顶部慢帧: [], 分段样本: [] };
const 全部帧 = [];
const 段计数 = new Map();
const 段毫秒 = new Map();
const 长任务 = [];
let 定时器 = null;
let 移动计时器 = null;
let 转向计时器 = null;
let 环境 = null;
let 子进程 = [];
let 锁 = null;

try {
  let 页;
  if (源 === 'dist') {
    锁 = 获取浏览器锁(`帧率根因-${标签}`);
    const { tsImport } = await import('tsx/esm/api');
    process.env.GTA6_JWT_SECRET ||= 'local-development-secret-change-me-32-bytes-minimum';
    const { 本地账号桥 } = await tsImport(pathToFileURL(resolve('server/persistence/账号桥接.ts')).href, import.meta.url);
    const 票 = 本地账号桥().sign('11111111-1111-4111-8111-111111111111', 'LUCIA_E2E');
    const 环境变量 = {
      ...process.env,
      GTA6_ACCOUNT_MODE: 'local',
      GTA6_SQLITE_PATH: resolve(输出目录, '数据', `${标签}.sqlite`),
      GTA6_JWT_SECRET: process.env.GTA6_JWT_SECRET,
      GTA6_PREFIX: '',
      PORT: String(世界端口),
      GTA6_WORLD_PORT: String(世界端口)
    };
    清理端口(世界端口);
    清理端口(页面端口);
    await new Promise((完成) => setTimeout(完成, 800));
    子进程 = [
      spawn(process.execPath, ['--import', 'tsx', 'server/网络/世界服务.ts'], { stdio: 'ignore', env: 环境变量 }),
      spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--config', 'scripts/帧率根因.vite配置.mjs', '--port', String(页面端口), '--host', '127.0.0.1', '--strictPort'], { stdio: 'ignore', env: 环境变量 })
    ];
    const 地址 = `http://127.0.0.1:${页面端口}/`;
    let 就绪 = false;
    for (let 次 = 0; 次 < 160; 次++) {
      await new Promise((完成) => setTimeout(完成, 500));
      try { if ((await fetch(地址, { signal: AbortSignal.timeout(1500) })).ok) { 就绪 = true; break; } } catch {}
    }
    if (!就绪) throw new Error('预览服务未就绪');
    const 浏览器 = await chromium.launch({
      executablePath: process.env.GTA6_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
      headless: false,
      args: [
        '--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--no-first-run', '--mute-audio', '--window-position=0,0',
        '--disable-renderer-backgrounding', '--disable-background-timer-throttling',
        '--disable-backgrounding-occluded-windows', '--disable-features=CalculateNativeWinOcclusion',
        '--enable-precise-memory-info'
      ]
    });
    const 上下文 = await 浏览器.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    await 上下文.addInitScript(({ 票值 }) => {
      localStorage.setItem('leonida.token', 票值);
      localStorage.setItem('leonida.character', 'lucia');
      localStorage.setItem('leonida.tutorial.enabled', '0');
      localStorage.setItem('leonida.autoLogin', '1');
    }, { 票值: 票 });
    页 = await 上下文.newPage();
    环境 = { 页, 浏览器, 地址, 关闭: async () => { try { await 浏览器.close(); } catch {} } };
  } else {
    环境 = await 启动实机环境({
      世界端口,
      页面端口,
      数据目录: resolve(输出目录, '数据', 标签),
      用途: `帧率根因-${标签}`,
      页面配置: 'scripts/性能测量.vite配置.mjs'
    });
    页 = 环境.页;
  }
  页.on('pageerror', (错) => { if (结果.错误.length < 8) 结果.错误.push(`页面异常:${String(错.message).slice(0, 200)}`); });
  页.on('console', (消息) => { if (消息.type() === 'error' && 结果.错误.length < 8) 结果.错误.push(`控制台:${消息.text().slice(0, 240)}`); });
  await 页.setViewportSize({ width: 宽, height: 高 });
  await 页.addInitScript((阈值) => {
    if (阈值 > 0) globalThis.__GTA6长帧配置 = { 长帧毫秒: 阈值, 容量: 20000, 段上限: 12 };
  }, 段阈值);
  await 页.addInitScript(() => {
    const 原 = window.requestAnimationFrame.bind(window);
    const 测 = (globalThis.__帧测 = { 帧: new Map(), 长任务: [] });
    window.requestAnimationFrame = (回调) => {
      if (typeof 回调 !== 'function') return 原(回调);
      return 原((时间) => {
        const 起 = performance.now();
        try { 回调(时间); } finally {
          const 毫秒 = performance.now() - 起;
          const 记 = 测.帧.get(时间);
          if (记) { 记.毫秒 += 毫秒; 记.次 += 1; } else 测.帧.set(时间, { t: 时间, 毫秒, 次: 1 });
        }
      });
    };
    try { new globalThis.PerformanceObserver((表) => { for (const 项 of 表.getEntries()) 测.长任务.push({ 起: 项.startTime, 毫秒: 项.duration }); }).observe({ entryTypes: ['longtask'] }); } catch {}
  });
  await 页.goto(环境.地址, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await 等待世界就绪(页);
  await 唤醒帧循环(页, { 宽, 高 });
  await 页.evaluate(() => { window.__game?.controllerManager?.setMode?.('person'); });
  if (机位) {
    const [x, z, 偏航] = 机位.split(',').map(Number);
    await 页.evaluate(({ x, z, 偏航 }) => {
      const 管理 = window.__game?.controllerManager;
      if (管理) 管理.同步服务器位置 = () => {};
      管理?.teleportActiveTo?.(x, z, Number.isFinite(偏航) ? 偏航 : 0);
      const 相机 = window.__game?.cameraSystem;
      if (相机 && Number.isFinite(偏航)) { 相机.相机偏航 = 偏航; 相机._偏航参照 = 偏航; 相机.orbitPitchOffset = 0.05; }
    }, { x, z, 偏航 });
  }
  if (关阴影) {
    await 页.evaluate(() => {
      window.__game?.scene?.traverse((对象) => { if (对象.isDirectionalLight) 对象.castShadow = false; });
      if (window.__game?.renderer?.shadowMap) window.__game.renderer.shadowMap.enabled = false;
    });
  }
  await 页.waitForTimeout(2000);
  await 页.evaluate(() => {
    const 世 = window.__leonidaWorld;
    window.__快照耗时 = [];
    window.__快照分段 = {};
    if (世 && typeof 世.应用快照 === 'function') {
      const 原 = 世.应用快照.bind(世);
      世.应用快照 = (snapshot) => {
        const 起 = performance.now();
        原(snapshot);
        window.__快照耗时.push(Number((performance.now() - 起).toFixed(2)));
      };
    }
    const 原发 = window.dispatchEvent.bind(window);
    window.dispatchEvent = (事件) => {
      const 名 = 事件?.type;
      if (名 === 'leonida:world-snapshot' || 名 === 'leonida:assets' || 名 === 'leonida:missions') {
        const 起 = performance.now();
        const 果 = 原发(事件);
        window.__快照分段[名] = [...(window.__快照分段[名] ?? []), Number((performance.now() - 起).toFixed(2))];
        return 果;
      }
      return 原发(事件);
    };
  });
  await 页.waitForTimeout(2000);
   await 页.evaluate(() => { const 测 = globalThis.__帧测; if (测) 测.帧.clear(); });

  结果.环境状态 = await 页.evaluate(() => {
    const 画布 = document.querySelector('#canvas-container canvas');
    const 自己 = window.__leonidaWorld?.快照?.self?.position;
    return {
      渲染器: window.__game?.renderer?.backend?.constructor?.name ?? null,
      画布: 画布 ? { css宽: 画布.clientWidth, 缓冲宽: 画布.width, 缓冲高: 画布.height } : null,
      位置: 自己 ? { x: Number(自己.x.toFixed(1)), z: Number(自己.z.toFixed(1)) } : null,
      画质: window.__game?.quality ? { 档位: window.__game.quality.档位, 帧间隔: window.__game.quality.帧间隔, 有效渲染缩放: window.__game.quality.有效渲染缩放, 自适应: window.__game.quality.自适应 } : null,
      诊断: window.__GTA6性能诊断 ? { drawCall: window.__GTA6性能诊断.drawCall, 可见三角形: window.__GTA6性能诊断.可见三角形 } : null
    };
  });

  let 排水中 = false;
  let 上次快照 = 0;
  let 清理会话 = null;
  if (process.argv.includes('--主动GC')) {
    清理会话 = await 页.context().newCDPSession(页);
    await 清理会话.send('HeapProfiler.enable');
  }
  let 上次清理 = Date.now();
  定时器 = setInterval(async () => {
    if (排水中) return;
    排水中 = true;
    try {
      const 批 = await 页.evaluate(() => {
        const 测 = globalThis.__帧测;
        const 出 = [];
        if (测) { for (const 项 of 测.帧.values()) 出.push(项); 测.帧.clear(); }
        const 长 = 测?.长任务?.splice(0, 测.长任务.length) ?? [];
        const 诊断 = globalThis.__GTA6性能诊断;
        const 探针 = globalThis.__GTA6长帧;
        const 慢帧 = [];
        if (探针) {
          const 表 = 探针.长帧表();
          for (const 项 of 表) 慢帧.push({ 毫秒: 项.毫秒, 段: 项.段 });
          表.length = 0;
        }
        return {
          帧: 出,
          长,
          慢帧,
          快照: {
            时刻: Number(performance.now().toFixed(0)),
            平均帧时间: 诊断?.平均帧时间 ?? null,
            p95帧时间: 诊断?.p95帧时间 ?? null,
            drawCall: 诊断?.drawCall ?? null,
            可见三角形: 诊断?.可见三角形 ?? null,
            渲染缩放: 诊断?.当前渲染缩放 ?? null,
            档位: 诊断?.当前档位 ?? null,
            降载: 诊断?.当前降载级别 ?? null,
            自适应触发: 诊断?.自适应触发次数 ?? null,
            堆MB: Number(((performance.memory?.usedJSHeapSize ?? 0) / 1048576).toFixed(1)),
            节点数: document.getElementsByTagName('*').length,
            场景子数: window.__game?.scene?.children?.length ?? null,
            服务器行人: window.__leonidaServerPedCount ?? null,
            服务器车辆: window.__leonidaServerVehicleCount ?? null,
            纹理数: window.__game?.renderer?.info?.memory?.textures ?? null,
            几何数: window.__game?.renderer?.info?.memory?.geometries ?? null,
            重算次数: window.__game?.街面涂鸦 ? (window.__game.__街面涂鸦重建 ?? null) : null
          }
        };
      });
      全部帧.push(...批.帧);
      长任务.push(...批.长);
      if (批.慢帧.length) 结果.分段样本.push(...批.慢帧.slice(0, 400).map((项) => ({ 毫秒: 项.毫秒, 段: 项.段.map((段) => [段.名, 段.毫秒]) })));
      if (结果.分段样本.length > 6000) 结果.分段样本.splice(0, 结果.分段样本.length - 6000);
      for (const 慢 of 批.慢帧) for (const 段 of 慢.段) {
        段计数.set(段.名, (段计数.get(段.名) ?? 0) + 1);
        段毫秒.set(段.名, (段毫秒.get(段.名) ?? 0) + 段.毫秒);
      }
      if (批.快照.时刻 - 上次快照 > 2000) { 上次快照 = 批.快照.时刻; 结果.快照.push(批.快照); }
      if (清理会话 && Date.now() - 上次清理 > 4000) { 上次清理 = Date.now(); await 清理会话.send('HeapProfiler.collectGarbage'); }
      for (const 帧 of 批.帧) 帧.序号 = 全部帧.length + 1;
    } catch {} finally { 排水中 = false; }
  }, 400);

  const 键组 = 静止 ? [['w'], ['s']] : [['w'], ['w', 'd'], ['d'], ['s', 'd'], ['s'], ['s', 'a'], ['a'], ['w', 'a']];
  let 组序 = 0;
  if (!静止) 移动计时器 = setInterval(async () => {
    try {
      const 前 = 键组[组序 % 键组.length];
      const 后 = 键组[(组序 + 1) % 键组.length];
      组序++;
      for (const 键 of 前) if (!后.includes(键)) await 页.keyboard.up(键).catch(() => {});
      for (const 键 of 后) if (!前.includes(键)) await 页.keyboard.down(键).catch(() => {});
    } catch {}
  }, 1500);
  if (!静止) 转向计时器 = setInterval(async () => {
    try { await 页.mouse.move(宽 / 2 + (Math.random() - 0.5) * 60, 高 / 2 + (Math.random() - 0.5) * 20); } catch {}
  }, 600);

  if (读参数('堆剖析', 0) > 0) {
    const 会话 = await 页.context().newCDPSession(页);
    await 会话.send('HeapProfiler.enable');
    await 会话.send('HeapProfiler.startSampling', { samplingInterval: 32768, includeObjectsCollectedByMajorGC: false, includeObjectsCollectedByMinorGC: false });
    await 页.waitForTimeout(读参数('堆剖析', 0));
    const { profile: 堆 } = await 会话.send('HeapProfiler.stopSampling');
    const 汇总 = new Map();
    const 来源 = new Map();
    const 名之 = (帧) => {
      const 文件 = decodeURIComponent((帧.url || '').replace(/^https?:\/\/[^/]+\//, '')).split('?')[0];
      return { 名: `${帧.functionName || '(匿名)'} @ ${文件}:${frame_line(帧)}`, 文件 };
    };
    const 遍历 = (节点, 栈) => {
      const 帧 = 节点.callFrame ?? {};
      const 键 = 名之(帧).名;
      const 自 = 节点.selfSize ?? 0;
      if (自 > 0) {
        汇总.set(键, (汇总.get(键) ?? 0) + 自);
        let 目标 = null;
        for (const 上 of [...栈].reverse()) {
          const 析 = 名之(上);
          if (析.文件.startsWith('client/') && !析.文件.includes('/three')) { 目标 = 析.名; break; }
        }
        if (!目标 && 栈.length) 目标 = 名之(栈[栈.length - 1]).名;
        if (目标) 来源.set(目标, (来源.get(目标) ?? 0) + 自);
      }
      for (const 子 of 节点.children ?? []) 遍历(子, [...栈, 帧]);
    };
    遍历(堆.head, []);
    const 总 = [...汇总.values()].reduce((甲, 乙) => 甲 + 乙, 0);
    const 排 = (表) => [...表.entries()].map(([名, 字节]) => ({ 名, MB: Number((字节 / 1048576).toFixed(1)), 占比: Number((字节 / Math.max(1, 总)).toFixed(3)) })).sort((甲, 乙) => 乙.MB - 甲.MB).slice(0, 40);
    结果.堆剖析 = {
      总MB: Number((总 / 1048576).toFixed(1)),
      采样数: 堆.samples?.length ?? 0,
      排: 排(汇总),
      来源: 排(来源)
    };
  }
  if (剖析毫秒 > 0) {
    const 会话 = await 页.context().newCDPSession(页);
    await 会话.send('Profiler.enable');
    await 会话.send('Profiler.setSamplingInterval', { interval: 200 });
    await 会话.send('Profiler.start');
    await 页.waitForTimeout(剖析毫秒);
    const { profile } = await 会话.send('Profiler.stop');
    const 节点表 = new Map();
    const 父表 = new Map();
    for (const 节点 of profile.nodes) {
      节点表.set(节点.id, 节点);
      for (const 子 of 节点.children ?? []) 父表.set(子, 节点.id);
    }
    const 自身 = new Map();
    const 文件计 = new Map();
    const 含 = new Map();
    const 样本 = profile.samples ?? [];
    const 总样本 = 样本.length;
    const 时间差 = (profile.endTime - profile.startTime) / 1000;
    const 单位 = 时间差 / Math.max(1, 总样本);
    for (const 编号 of 样本) {
      const 节点 = 节点表.get(编号);
      if (!节点) continue;
      const 帧 = 节点.callFrame;
      const 文件 = decodeURIComponent((帧.url || '').replace(/^https?:\/\/[^/]+\//, '')).split('?')[0];
      const 键 = `${帧.functionName || '(匿名)'} @ ${文件}:${frame_line(帧)}`;
      自身.set(键, (自身.get(键) ?? 0) + 1);
      文件计.set(文件 || '(vm)', (文件计.get(文件 || '(vm)') ?? 0) + 1);
      const 已见 = new Set();
      let 当前 = 编号;
      for (let 层 = 0; 层 < 64 && 当前; 层++) {
        const 上 = 节点表.get(当前);
        if (!上) break;
        const 上帧 = 上.callFrame;
        const 上文件 = decodeURIComponent((上帧.url || '').replace(/^https?:\/\/[^/]+\//, '')).split('?')[0];
        const 上键 = `${上帧.functionName || '(匿名)'} @ ${上文件}:${frame_line(上帧)}`;
        if (!已见.has(上键)) { 已见.add(上键); 含.set(上键, (含.get(上键) ?? 0) + 1); }
        if (上文件.includes('client/') && !上文件.includes('three')) break;
        当前 = 父表.get(当前);
      }
    }
    结果.剖析 = {
      时长秒: Number(时间差.toFixed(2)),
      样本: 总样本,
      文件: [...文件计.entries()].map(([名, 数]) => ({ 名, 毫秒: Number((数 * 单位).toFixed(1)), 占比: Number((数 / 总样本).toFixed(4)) })).sort((甲, 乙) => 乙.毫秒 - 甲.毫秒).slice(0, 30),
      自身时间毫秒: [...自身.entries()].map(([名, 数]) => ({ 名, 毫秒: Number((数 * 单位).toFixed(1)), 占比: Number((数 / 总样本).toFixed(4)) })).sort((甲, 乙) => 乙.毫秒 - 甲.毫秒).slice(0, 40),
      含时间毫秒: [...含.entries()].map(([名, 数]) => ({ 名, 毫秒: Number((数 * 单位).toFixed(1)), 占比: Number((数 / 总样本).toFixed(4)) })).sort((甲, 乙) => 乙.毫秒 - 甲.毫秒).slice(0, 40)
    };
  }
  await 页.waitForTimeout(秒数 * 1000);
  clearInterval(定时器); 定时器 = null;
  clearInterval(移动计时器); 移动计时器 = null;
  clearInterval(转向计时器); 转向计时器 = null;
  for (const 键 of ['w', 'a', 's', 'd']) await 页.keyboard.up(键).catch(() => {});
  const 快照诊断 = await 页.evaluate(() => {
    const 统计 = (表) => {
      if (!表 || !表.length) return null;
      const 排 = [...表].sort((甲, 乙) => 甲 - 乙);
      const 均 = 表.reduce((甲, 乙) => 甲 + 乙, 0) / 表.length;
      return { 次: 表.length, 均: Number(均.toFixed(2)), p50: 排[Math.floor(排.length * 0.5)], p90: 排[Math.floor(排.length * 0.9)], 最大: 排[排.length - 1] };
    };
    const 分段 = {};
    for (const [名, 值] of Object.entries(window.__快照分段 ?? {})) 分段[名] = 统计(值);
    return { 应用快照: 统计(window.__快照耗时 ?? []), 事件: 分段 };
  });
  结果.快照诊断 = 快照诊断;
  const 尾 = await 页.evaluate(() => {
    const 测 = globalThis.__帧测;
    const 出 = [];
    if (测) { for (const 项 of 测.帧.values()) 出.push(项); 测.帧.clear(); }
    return 出;
  });
  全部帧.push(...尾);

  const 稳定 = 全部帧.filter((项) => 项.t - 全部帧[0].t > 5000);
  结果.采样 = { 全量: 统计帧(全部帧), 稳定段: 统计帧(稳定) };
  if (段毫秒.size) {
    const 总 = [...段毫秒.values()].reduce((甲, 乙) => 甲 + 乙, 0);
    结果.段 = [...段毫秒.entries()].map(([名, 和]) => ({
      名,
      次数: 段计数.get(名) ?? 0,
      合计毫秒: Number(和.toFixed(1)),
      每次均毫秒: Number((和 / Math.max(1, 段计数.get(名) ?? 1)).toFixed(2)),
      占比: Number((和 / Math.max(1, 总)).toFixed(3))
    })).sort((甲, 乙) => 乙.合计毫秒 - 甲.合计毫秒);
  }
  结果.长任务 = {
    次数: 长任务.length,
    每秒: Number((长任务.length / 秒数).toFixed(2)),
    合计毫秒: Number(长任务.reduce((甲, 乙) => 甲 + 乙.毫秒, 0).toFixed(1)),
    最长: Number(长任务.reduce((甲, 乙) => Math.max(甲, 乙.毫秒), 0).toFixed(1))
  };
   结果.分段样本.sort((甲, 乙) => 甲.毫秒 - 乙.毫秒);
  结果.顶部慢帧 = [...全部帧].sort((甲, 乙) => 乙.毫秒 - 甲.毫秒).slice(0, 15).map((项) => ({ 毫秒: Number(项.毫秒.toFixed(2)), 次: 项.次 }));
  结果.慢帧序列 = [...全部帧].filter((项) => 项.毫秒 > 12).slice(0, 400).map((项) => ({ t: Number(项.t.toFixed(0)), 毫秒: Number(项.毫秒.toFixed(1)), 次: 项.次 }));
  结果.逐帧样本 = 全部帧.slice(-600).map((项) => [Number(项.t.toFixed(0)), Number(项.毫秒.toFixed(1)), 项.次]);
  console.log(JSON.stringify({ 环境: 结果.环境状态, 采样: 结果.采样, 段: 结果.段, 长任务: 结果.长任务, 剖析: 结果.剖析, 错误: 结果.错误.slice(0, 4) }, null, 2));
} catch (错) {
  结果.异常 = String(错?.message ?? 错);
  console.error('探针异常', 结果.异常);
} finally {
  if (定时器) clearInterval(定时器);
  if (移动计时器) clearInterval(移动计时器);
  if (转向计时器) clearInterval(转向计时器);
  try { await 环境?.关闭?.(); } catch {}
  for (const 子进程1 of 子进程) { try { execSync(`taskkill /PID ${子进程1.pid} /T /F`, { stdio: 'ignore', shell: 'cmd.exe' }); } catch {} }
  await new Promise((完成) => setTimeout(完成, 1200));
  清理端口(世界端口);
  清理端口(页面端口);
  if (锁) {
    try { if (readFileSync(浏览器锁路径, 'utf8').trim() === 锁) rmSync(浏览器锁路径, { force: true }); } catch {}
  }
}

await writeFile(resolve(输出目录, `探针-${标签}.json`), JSON.stringify(结果, null, 2), 'utf8');
process.exit(结果.异常 ? 1 : 0);
