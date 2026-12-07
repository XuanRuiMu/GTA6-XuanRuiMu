import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { spawn, execSync } from 'node:child_process';
import { resolve } from 'node:path';
import { 拿浏览器锁, 放浏览器锁 } from './浏览器锁.mjs';

process.env.GTA6_JWT_SECRET ||= 'local-development-secret-change-me-32-bytes-minimum';
const 引入 = createRequire(import.meta.url);
const { tsImport } = await import(pathToFileURL(引入.resolve('tsx/esm/api')).href);
const { 本地账号桥 } = await tsImport(pathToFileURL(resolve('server/persistence/账号桥接.ts')).href, import.meta.url);
const 桥 = 本地账号桥();
const 票 = 桥.sign('11111111-1111-4111-8111-111111111111', 'LUCIA_RUN');

const 端口世界 = Number(process.env.GTA6_WORLD_PORT || 8809);
const 端口页面 = Number(process.env.GTA6_DEV_PORT || 5309);
const 地址 = `http://127.0.0.1:${端口页面}/`;
const 输出目录 = resolve('临时文件/人物核验');
const 子进程 = [];
const 角色 = process.env.GTA6_CHARACTER || 'lucia';
const 结果 = { 角色, 身份: {}, 请求: [], 错误: [], 机位: {} };
const 模式 = process.env.GTA6_CAPTURE_MODE || 'all';
const 实机尺寸 = { 宽: 1440, 高: 900 };
const 轮廓尺寸 = { 宽: 1440, 高: 900 };

function 记(...内容) { console.log('[人物取证]', ...内容); }

function 清端口(端口) {
  try {
    const 输出 = execSync(`netstat -ano | findstr ":${端口} .*LISTENING"`, { encoding: 'utf8', shell: 'cmd.exe' });
    for (const 进程号 of [...new Set(输出.split('\n').map(行 => 行.trim().split(/\s+/).pop()).filter(值 => /^\d+$/.test(值) && 值 !== '0'))]) {
      let 命令 = '';
      try { 命令 = execSync(`powershell -NoProfile -Command "(Get-CimInstance Win32_Process -Filter 'ProcessId=${进程号}').CommandLine"`, { encoding: 'utf8' }); } catch {}
      if (/GTA6内测版|jam_|vite\.js|世界服务/i.test(命令) && !/和我恋爱吧|lianaiba/i.test(命令)) execSync(`taskkill /PID ${进程号} /T /F`, { stdio: 'ignore', shell: 'cmd.exe' });
    }
  } catch {}
}

async function 启动服务() {
  清端口(端口世界);
  清端口(端口页面);
  await new Promise(完成 => setTimeout(完成, 900));
  const 环境 = {
    ...process.env,
    GTA6_PREFIX: '',
    GTA6_ACCOUNT_MODE: 'local',
    GTA6_SQLITE_PATH: resolve('临时文件/人物核验/取证.sqlite'),
    GTA6_JWT_SECRET: process.env.GTA6_JWT_SECRET,
    PORT: String(端口世界),
    GTA6_WORLD_PORT: String(端口世界),
    GTA6_DEV_PORT: String(端口页面)
  };
  子进程.push(spawn(process.execPath, ['--import', 'tsx', 'server/网络/世界服务.ts'], { stdio: 'ignore', env: 环境 }));
  子进程.push(spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', String(端口页面), '--host', '127.0.0.1', '--strictPort'], { stdio: 'ignore', env: 环境 }));
  for (let 次数 = 0; 次数 < 180; 次数++) {
    await new Promise(完成 => setTimeout(完成, 500));
    try { const 响应 = await fetch(地址, { signal: AbortSignal.timeout(1500) }); if (响应.ok) return; } catch {}
  }
  throw new Error('取证服务启动失败');
}

const 已拿锁 = await 拿浏览器锁('人物一致性核验-游戏内', 600000, 记);
if (!已拿锁) { 记('浏览器锁等待超时'); process.exit(2); }
let 浏览器 = null;
try {
  await mkdir(输出目录, { recursive: true });
  await 启动服务();
  浏览器 = await chromium.launch({
    executablePath: process.env.GTA6_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: false,
    args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--no-first-run', '--mute-audio']
  });
  const 上下文 = await 浏览器.newContext({ viewport: 模式 === 'shots' ? { width: 实机尺寸.宽, height: 实机尺寸.高 } : { width: 轮廓尺寸.宽, height: 轮廓尺寸.高 }, deviceScaleFactor: 1 });
  await 上下文.addInitScript(({ 票值, 角色 }) => {
    localStorage.setItem('leonida.token', 票值);
    localStorage.setItem('leonida.character', 角色);
    localStorage.setItem('leonida.tutorial.enabled', '0');
    localStorage.setItem('leonida.autoLogin', '1');
  }, { 票值: 票, 角色 });
  const 页 = await 上下文.newPage();
  页.on('pageerror', 错 => 结果.错误.push(`pageerror:${错.message}`));
  页.on('console', 消息 => { if (消息.type() === 'error') 结果.错误.push(`console:${消息.text()}`); });
  页.on('request', 请求 => { if (/\/models\/.+\.glb/.test(请求.url())) 结果.请求.push(请求.url().replace(`http://127.0.0.1:${端口页面}`, '')); });
  await 页.goto(地址, { waitUntil: 'domcontentloaded' });
  await 页.waitForFunction(() => Boolean(window.__game?.controllerManager?.getActiveEntity?.()), null, { timeout: 300000 });
  await 页.waitForFunction(() => Boolean(window.__game?.controllerManager?.getActiveEntity?.()?.真实人物), null, { timeout: 300000 });
  await 页.waitForTimeout(6000);

  结果.身份 = await 页.evaluate(() => {
    const G = window.__game;
    const 实体 = G.controllerManager.getActiveEntity();
    const 状态 = 实体.真实人物;
    let 骨骼数 = 0; let 网格数 = 0; let 蒙皮数 = 0; let 贴图引用数 = 0;
    const 贴图集 = new Set(); const 材质集 = new Set();
    状态.容器.traverse(节点 => {
      if (节点.isSkinnedMesh) { 蒙皮数++; 骨骼数 = Math.max(骨骼数, 节点.skeleton?.bones?.length ?? 0); }
      if (!节点.isMesh) return;
      网格数++;
      for (const 材质 of (Array.isArray(节点.material) ? 节点.material : [节点.material])) {
        if (!材质) continue;
        材质集.add(材质.uuid);
        for (const 项 of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) if (材质[项]) { 贴图集.add(材质[项].uuid); 贴图引用数++; }
      }
    });
    return {
      角色: localStorage.getItem('leonida.character'),
      真实人物: Boolean(状态), 网格数, 蒙皮数, 材质数: 材质集.size, 贴图数: 贴图集.size, 贴图引用数, 骨骼数,
      位置: 实体.position.toArray().map(值 => Number(值.toFixed(3))),
      模式: G.controllerManager.activeMode,
      画质档位: G.quality?.档位 ?? null
    };
  });
  记('身份', JSON.stringify(结果.身份));

  await 页.evaluate(async () => {
    const G = window.__game;
    const 已载入 = performance.getEntriesByType('resource').map(项 => 项.name).filter(名 => 名.includes('three.webgpu.js'));
    const 模块地址 = 已载入.find(名 => 名.includes('?v=')) ?? 已载入[0];
    const T = await import(模块地址);
    const 场景 = G.scene;
    const 实体 = G.controllerManager.getActiveEntity();
    const 玩家根 = 实体.mesh;
    const 状态 = 实体.真实人物;

    const 量包围 = () => {
      const 点 = G.camera.position.clone();
      let 最小x = Infinity, 最小y = Infinity, 最小z = Infinity, 最大x = -Infinity, 最大y = -Infinity, 最大z = -Infinity;
      const 收 = (v) => {
        最小x = Math.min(最小x, v.x); 最大x = Math.max(最大x, v.x);
        最小y = Math.min(最小y, v.y); 最大y = Math.max(最大y, v.y);
        最小z = Math.min(最小z, v.z); 最大z = Math.max(最大z, v.z);
      };
      状态.容器.updateMatrixWorld(true);
      状态.容器.traverse(节点 => {
        if (节点.isBone) { 收(节点.getWorldPosition(点)); return; }
        if (节点.isSkinnedMesh) return;
        if (节点.isMesh && 节点.geometry) {
          if (!节点.geometry.boundingBox) 节点.geometry.computeBoundingBox();
          const 盒 = 节点.geometry.boundingBox;
          for (const x of [盒.min.x, 盒.max.x]) for (const y of [盒.min.y, 盒.max.y]) for (const z of [盒.min.z, 盒.max.z]) {
            点.set(x, y, z).applyMatrix4(节点.matrixWorld);
            收(点);
          }
        }
      });
      return {
        最小: { x: 最小x, y: 最小y, z: 最小z }, 最大: { x: 最大x, y: 最大y, z: 最大z },
        尺寸: { x: 最大x - 最小x, y: 最大y - 最小y, z: 最大z - 最小z },
        中心: { x: (最小x + 最大x) / 2, y: (最小y + 最大y) / 2, z: (最小z + 最大z) / 2 }
      };
    };
    window.__人物盒 = 量包围;

    const 网格材质 = [];
    状态.容器.traverse(节点 => { if (节点.isMesh) 网格材质.push([节点, 节点.material]); });
    const 平涂材质 = new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide });

    const 算机位 = (方位, 占高比, 视场角, 目标高度比) => {
      const 盒 = 量包围();
      const 高 = 盒.尺寸.y;
      const θ = 方位 * Math.PI / 180;
      const 距 = (高 * 占高比 / 2) / Math.tan(视场角 * Math.PI / 360);
      const 目标y = 盒.最小.y + 高 * 目标高度比;
      return {
        高, 距, 视场角, 目标高度比,
        位置: { x: 盒.中心.x + Math.sin(θ) * 距, y: 目标y, z: 盒.中心.z + Math.cos(θ) * 距 },
        目标: { x: 盒.中心.x, y: 目标y, z: 盒.中心.z },
        盒
      };
    };

    const 应用机位 = (机位, 宽, 高) => {
      const 相机 = G.camera;
      相机.fov = 机位.视场角;
      相机.aspect = 宽 / 高;
      相机.near = 0.01;
      相机.far = 5000;
      相机.position.set(机位.位置.x, 机位.位置.y, 机位.位置.z);
      相机.lookAt(机位.目标.x, 机位.目标.y, 机位.目标.z);
      相机.updateProjectionMatrix();
      相机.updateMatrixWorld(true);
    };

    let 离屏 = null;
    const 取离屏 = (宽, 高) => {
      if (离屏 && 离屏.width === 宽 && 离屏.height === 高) return 离屏;
      离屏?.dispose?.();
      离屏 = new T.RenderTarget(宽, 高, { type: T.UnsignedByteType });
      return 离屏;
    };
    const 转PNG = async (像素, 宽, 高) => {
      const 画布 = new OffscreenCanvas(宽, 高);
      const 上下文 = 画布.getContext('2d');
      const 图 = 上下文.createImageData(宽, 高);
      for (let y = 0; y < 高; y++) {
        const 源行 = (高 - 1 - y) * 宽 * 4;
        图.data.set(像素.subarray(源行, 源行 + 宽 * 4), y * 宽 * 4);
      }
      上下文.putImageData(图, 0, 0);
      const 斑点 = await 画布.convertToBlob({ type: 'image/png' });
      const 缓冲 = new Uint8Array(await 斑点.arrayBuffer());
      let 二进制 = '';
      const 块 = 8192;
      for (let i = 0; i < 缓冲.length; i += 块) 二进制 += String.fromCharCode(...缓冲.subarray(i, i + 块));
      return btoa(二进制);
    };

    window.__取证 = {
      场景, 玩家根, 状态, 网格材质, 量包围, 算机位,
      原背景: 场景.background,
      原雾: 场景.fog,
      绑定姿势() {
        const 骨架 = [];
        状态.容器.traverse(节点 => { if (节点.isSkinnedMesh && 节点.skeleton) 骨架.push(节点.skeleton); });
        for (const 骨 of 骨架) 骨.pose();
        状态.容器.updateMatrixWorld(true);
        return 骨架.length;
      },
      播放(名称) {
        const 动作 = 状态.动作表?.get(String(名称).toLowerCase());
        if (!动作) return { 缺: true, 已有: [...(状态.动作表?.keys?.() ?? [])].slice(0, 20) };
        for (const 其它 of 状态.动作表.values()) 其它.stop();
        动作.reset().setEffectiveWeight(1).play();
        动作.setLoop(2201, Infinity);
        状态.mixer?.update(0.05);
        状态.容器.updateMatrixWorld(true);
        return { 名: 名称, 时长: 动作.getClip().duration, 轨道: 动作.getClip().tracks.length };
      },
      隐藏世界(开) {
        if (开) {
          if (!window.__原可见) window.__原可见 = 场景.children.map(子 => [子, 子.visible]);
          for (const 子 of 场景.children) 子.visible = 子 === 玩家根;
          for (const 子 of 玩家根.children) 子.visible = 子 === 状态.容器;
          状态.容器.visible = true;
        } else if (window.__原可见) {
          for (const [子, 可见] of window.__原可见) 子.visible = 可见;
          状态.容器.visible = true;
        }
        return true;
      },
      背景隔离() { return 场景.background ? 'unchanged' : 'none'; },
      同帧双渲染: async ({ 方位, 占高比 = 0.8, 视场角 = 30, 宽, 高 }) => {
        const 渲染器 = G.renderer;
        const 相机 = G.camera;
        const 中心 = new T.Vector3();
        状态.容器.getWorldPosition(中心);
        const 四元 = new T.Quaternion();
        状态.容器.getWorldQuaternion(四元);
        const 身高中点 = 1.75 * 0.5;
        const 距 = (1.75 * 占高比 / 2) / Math.tan(视场角 * Math.PI / 360);
        const θ = 方位 * Math.PI / 180;
        const 偏移 = new T.Vector3(Math.sin(θ) * 距, 身高中点, Math.cos(θ) * 距).applyQuaternion(四元);
        相机.fov = 视场角;
        相机.aspect = 宽 / 高;
        相机.near = 0.01;
        相机.far = 5000;
        相机.position.copy(中心).add(偏移);
        相机.lookAt(中心.x, 中心.y + 身高中点, 中心.z);
        相机.updateProjectionMatrix();
        相机.updateMatrixWorld(true);
        const 目标 = new T.RenderTarget(宽, 高, { type: T.UnsignedByteType });
        const 读 = async () => { const 缓冲 = await 渲染器.readRenderTargetPixelsAsync(目标, 0, 0, 宽, 高); return 缓冲; };
        渲染器.setRenderTarget(目标);
        渲染器.render(场景, 相机);
        const 甲 = await 读();
        状态.容器.visible = false;
        渲染器.render(场景, 相机);
        const 乙 = await 读();
        状态.容器.visible = true;
        渲染器.setRenderTarget(null);
        if (!甲 || !乙) throw new Error("读回失败");
        const 掩 = new Uint8Array(宽 * 高);
        const 差图 = new Uint8Array(宽 * 高 * 3);
        let 面积 = 0, 最小x = 宽, 最小y = 高, 最大x = -1, 最大y = -1;
        for (let y = 0; y < 高; y++) for (let x = 0; x < 宽; x++) {
          const i = ((高 - 1 - y) * 宽 + x) * 4;
          const d = Math.abs(甲[i] - 乙[i]) + Math.abs(甲[i + 1] - 乙[i + 1]) + Math.abs(甲[i + 2] - 乙[i + 2]);
          const 在 = d > 24;
          if (在) { 掩[y * 宽 + x] = 255; 面积++; if (x < 最小x) 最小x = x; if (x > 最大x) 最大x = x; if (y < 最小y) 最小y = y; if (y > 最大y) 最大y = y; }
          const k = (y * 宽 + x) * 3;
          差图[k] = 在 ? 255 : 0; 差图[k + 1] = 在 ? 255 : 0; 差图[k + 2] = 在 ? 255 : 0;
        }
        const 剪影 = new Uint8Array(宽 * 高 * 3);
        for (let i = 0; i < 宽 * 高; i++) { const v = 掩[i]; 剪影[i * 3] = v; 剪影[i * 3 + 1] = v; 剪影[i * 3 + 2] = v; }
        const 编码 = async (数据) => {
          const 画布 = new OffscreenCanvas(宽, 高);
          const 上下文 = 画布.getContext("2d");
          const 图 = 上下文.createImageData(宽, 高);
          图.data.set(数据.buffer ? new Uint8ClampedArray(数据.buffer) : 数据);
          for (let i = 3; i < 图.data.length; i += 4) 图.data[i] = 255;
          上下文.putImageData(图, 0, 0);
          const 斑点 = await 画布.convertToBlob({ type: "image/png" });
          const 缓冲 = new Uint8Array(await 斑点.arrayBuffer());
          let 二进制 = "";
          for (let i = 0; i < 缓冲.length; i += 8192) 二进制 += String.fromCharCode(...缓冲.subarray(i, i + 8192));
          return btoa(二进制);
        };
        return { 剪影: await 编码(剪影), 差图: await 编码(差图), 面积, 框: 最大x >= 0 ? [最大x - 最小x + 1, 最大y - 最小y + 1] : [0, 0], 相机: [相机.position.x, 相机.position.y, 相机.position.z].map(v => Number(v.toFixed(3))) };
      }
    };
    return true;
  });


  const 同帧拍 = async (名, 方位) => {
    const 起 = Date.now();
    const 出 = await 页.evaluate(async (参数) => window.__取证.同帧双渲染(参数), { 方位, 宽: 轮廓尺寸.宽, 高: 轮廓尺寸.高 });
    await writeFile(`${输出目录}/${名}.png`, Buffer.from(出.剪影, "base64"));
    await writeFile(`${输出目录}/差异-${名}.png`, Buffer.from(出.差图, "base64"));
    记("同帧", 名, `面积${出.面积} 框${出.框.join("x")} ${Date.now() - 起}ms`);
    return 出;
  };

  const 实机机位表 = [
    ['全身正面', [0, 0.78, 42, 0.52], 'idle'],
    ['面部特写', [0, 0.16, 34, 0.88], null],
    ['与行人同框', [0, 2.6, 42, 0.5], null],
    ['侧后四十五度', [120, 0.9, 42, 0.55], 'walk'],
    ['行走中', [35, 0.8, 42, 0.52], 'run']
  ];
  for (const [名, 参数, 动作] of 实机机位表) {
    if (模式 !== 'shots') break;
    await 页.evaluate((动作) => (动作 ? window.__取证.播放(动作) : null), 动作);
    await 拍(`实机-${角色}-${名}`, { 方位: 参数[0], 占高比: 参数[1], 视场角: 参数[2], 目标高度比: 参数[3], ...实机尺寸 });
  }

  if (模式 !== 'shots') {
  await 页.evaluate(() => window.__取证.绑定姿势());
  for (const 方位 of [0, 90, 180, 270]) {
    结果.机位[`方位${方位}`] = await 同帧拍(`游戏内-${角色}-方位${方位}-平涂`, 方位);
  }
  const 待机动作 = await 页.evaluate(() => window.__取证.播放("idle"));
  记("待机动作", JSON.stringify(待机动作));
  await 页.evaluate(() => window.__取证.播放("idle"));
  结果.机位.待机 = await 同帧拍(`游戏内-${角色}-待机-平涂`, 0);
  }



  await writeFile(`${输出目录}/游戏内信息-${角色}.json`, JSON.stringify(结果, null, 2));
  记('请求', JSON.stringify([...new Set(结果.请求)]));
  记('错误', JSON.stringify(结果.错误.slice(0, 6)));
} finally {
  try { if (浏览器) await 浏览器.close(); } catch {}
  for (const 子 of 子进程) { try { spawn('taskkill', ['/pid', String(子.pid), '/T', '/F'], { stdio: 'ignore' }); } catch {} try { 子.kill(); } catch {} }
  清端口(端口世界);
  清端口(端口页面);
  放浏览器锁();
}
