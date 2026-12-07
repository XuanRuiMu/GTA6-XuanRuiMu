import { chromium } from 'playwright';
import { spawn, execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { 杀残留取证浏览器, 清理旧临时配置目录 } from './浏览器收尸.mjs';

const 网页端口 = 5178;
const 服务端口 = 8790;
const 输出目录 = resolve(process.env.GTA6_OUT_DIR || '临时文件/性能/2026-12-07');
const 基线模式 = process.env.GTA6_MODE === 'base';
const 只跑画质 = process.env.GTA6_QUALITY_ONLY === '1';
const 网页地址 = `http://127.0.0.1:${网页端口}/`;
const 数据库 = resolve(输出目录, '复测.sqlite');
const 视口 = { 宽: 1280, 高: 720 };
const 轮数 = 3;
const 采样毫秒 = 8000;
const 自适应观察毫秒 = 25000;

const 机位表 = [
  { 名: '街道', x: 4, z: 480, 偏航: Math.PI, 俯仰: 0.05 },
  { 名: '密集街区', x: 467.2, z: -880.4, 偏航: Math.PI * 0.75, 俯仰: 0.05 },
  { 名: '掠射', x: 4, z: 480, 偏航: Math.PI / 2, 俯仰: -0.02, 仅画质: true }
];
const 档位表 = ['low', 'medium', 'high'];

process.env.GTA6_JWT_SECRET ||= 'local-development-secret-change-me-32-bytes-minimum';
const 密钥 = process.env.GTA6_JWT_SECRET;
const 引入 = createRequire(import.meta.url);
const { tsImport } = await import(pathToFileURL(引入.resolve('tsx/esm/api')).href);
const { 本地账号桥 } = await tsImport(pathToFileURL(resolve('server/persistence/账号桥接.ts')).href, import.meta.url);
const 令牌 = 本地账号桥().sign('11111111-1111-4111-8111-111111111111', 'LUCIA_TEST');

const 子进程 = [];
const 记 = (...内容) => console.log('[性能复测]', ...内容);

function 查端口进程(端口) {
  try {
    const 输出 = execSync(`netstat -ano | findstr ":${端口} .*LISTENING"`, { encoding: 'utf8', shell: 'cmd.exe' });
    return [...new Set(输出.split('\n').map(行 => 行.trim().split(/\s+/).pop()).filter(值 => /^\d+$/.test(值)))];
  } catch { return []; }
}

function 属于本项目(进程号) {
  try {
    const 命令行 = execSync(`powershell -NoProfile -Command "(Get-CimInstance Win32_Process -Filter 'ProcessId=${进程号}').CommandLine"`, { encoding: 'utf8', shell: 'cmd.exe' });
    return /GTA6内测版|世界服务|vite/i.test(命令行) && !/和我恋爱吧|lianaiba/i.test(命令行);
  } catch { return false; }
}

function 清理端口(端口) {
  for (const 进程号 of 查端口进程(端口)) {
    if (String(进程号) === String(process.pid)) continue;
    if (!属于本项目(进程号)) continue;
    try { execSync(`taskkill /PID ${进程号} /T /F`, { stdio: 'ignore', shell: 'cmd.exe' }); } catch {}
  }
}

function 结束子进程() {
  for (const 项 of 子进程) { try { execSync(`taskkill /PID ${项.pid} /T /F`, { stdio: 'ignore', shell: 'cmd.exe' }); } catch {} }
}

const 测量脚本 = () => {
  const 等帧 = (次数 = 2) => new Promise(完成 => {
    let 余 = 次数;
    const 步 = () => { if (--余 <= 0) 完成(); else requestAnimationFrame(步); };
    requestAnimationFrame(步);
  });

  const 取画布 = () => {
    const 画布 = document.querySelector('#canvas-container canvas');
    if (!画布) return null;
    const 临 = document.createElement('canvas');
    临.width = 画布.width;
    临.height = 画布.height;
    const 笔 = 临.getContext('2d', { willReadFrequently: true });
    笔.drawImage(画布, 0, 0);
    return 笔.getImageData(0, 0, 画布.width, 画布.height);
  };

  const 亮度 = (数据, 序) => (0.2126 * 数据[序] + 0.7152 * 数据[序 + 1] + 0.0722 * 数据[序 + 2]) / 255;

  const 建亮图 = 数据 => {
    const 宽 = 数据.width, 高 = 数据.height;
    const 亮 = new Float64Array(宽 * 高);
    for (let 序 = 0; 序 < 宽 * 高; 序++) 亮[序] = 亮度(数据.data, 序 * 4);
    return { 宽, 高, 亮, 数据 };
  };

  const 积分 = 亮 => {
    const { 宽, 高 } = 亮;
    const 和 = new Float64Array((宽 + 1) * (高 + 1));
    const 方 = new Float64Array((宽 + 1) * (高 + 1));
    for (let y = 0; y < 高; y++) {
      let 行和 = 0, 行方 = 0;
      for (let x = 0; x < 宽; x++) {
        const 值 = 亮.亮[y * 宽 + x];
        行和 += 值;
        行方 += 值 * 值;
        const 基 = (y + 1) * (宽 + 1) + (x + 1);
        和[基] = 和[基 - 宽 - 1] + 行和;
        方[基] = 方[基 - 宽 - 1] + 行方;
      }
    }
    return { 和, 方 };
  };

  const 取块 = (累计, 宽, x0, y0, x1, y1) => 累计[(y1 + 1) * (宽 + 1) + (x1 + 1)] - 累计[y0 * (宽 + 1) + (x1 + 1)] - 累计[(y1 + 1) * (宽 + 1) + x0] + 累计[y0 * (宽 + 1) + x0];

  const 局部统计 = (图, 矩形, 半窗 = 2, 掩膜 = null) => {
    const { 宽, 高 } = 图;
    const { 和, 方 } = 积分(图);
    const 左 = Math.max(半窗, Math.round(矩形.x0));
    const 右 = Math.min(宽 - 1 - 半窗, Math.round(矩形.x1));
    const 上 = Math.max(半窗, Math.round(矩形.y0));
    const 下 = Math.min(高 - 1 - 半窗, Math.round(矩形.y1));
    const 标准差们 = [];
    let 亮和 = 0, 亮数 = 0, 梯度 = 0, 梯数 = 0;
    for (let y = 上; y <= 下; y++) {
      for (let x = 左; x <= 右; x++) {
        if (掩膜 && !掩膜[y * 宽 + x]) continue;
        const x0 = x - 半窗, y0 = y - 半窗, x1 = x + 半窗, y1 = y + 半窗;
        const 个 = (x1 - x0 + 1) * (y1 - y0 + 1);
        const 总 = 取块(和, 宽, x0, y0, x1, y1);
        const 总方 = 取块(方, 宽, x0, y0, x1, y1);
        const 方差 = Math.max(0, 总方 / 个 - (总 / 个) ** 2);
        标准差们.push(Math.sqrt(方差));
        亮和 += 图.亮[y * 宽 + x];
        亮数++;
        const 右值 = 图.亮[y * 宽 + x + 1];
        const 下值 = 图.亮[(y + 1) * 宽 + x];
        梯度 += Math.abs(右值 - 图.亮[y * 宽 + x]) + Math.abs(下值 - 图.亮[y * 宽 + x]);
        梯数++;
      }
    }
    if (!标准差们.length) return null;
    const 排 = 标准差们.slice().sort((甲, 乙) => 甲 - 乙);
    const 分 = 比例 => 排[Math.min(排.length - 1, Math.floor(比例 * 排.length))];
    const 均亮 = 亮和 / 亮数;
    return {
      样本: 标准差们.length,
      局部标准差中位数: Number(分(0.5).toFixed(5)),
      局部标准差P90: Number(分(0.9).toFixed(5)),
      平均亮度: Number(均亮.toFixed(4)),
      纹理能量: Number((梯度 / 梯数 / Math.max(1e-6, 均亮)).toFixed(5))
    };
  };

  window.__测量 = {
    async 整帧() {
      await 等帧(3);
      const 数据 = 取画布();
      if (!数据) return { 失败: '无画布' };
      const 图 = 建亮图(数据);
      let 白 = 0, 品红 = 0, 暗 = 0, 亮总 = 0;
      const 总 = 数据.width * 数据.height;
      for (let 序 = 0; 序 < 总; 序++) {
        const r = 数据.data[序 * 4], g = 数据.data[序 * 4 + 1], b = 数据.data[序 * 4 + 2];
        亮总 += 图.亮[序];
        if (r >= 245 && g >= 245 && b >= 245) 白++;
        if (r >= 200 && b >= 200 && g <= 60) 品红++;
        if (r + g + b < 30) 暗++;
      }
      const 统计 = 局部统计(图, { x0: 0, y0: 0, x1: 数据.width - 1, y1: 数据.height - 1 }, 2);
      const 上区 = 局部统计(图, { x0: 数据.width * 0.25, y0: 数据.height * 0.14, x1: 数据.width * 0.75, y1: 数据.height * 0.46 }, 2);
      return {
        宽: 数据.width, 高: 数据.height,
        平均亮度: Number((亮总 / 总).toFixed(4)),
        局部标准差中位数: 统计.局部标准差中位数,
        纹理能量: 统计.纹理能量,
        立面上部局部标准差中位数: 上区?.局部标准差中位数 ?? null,
        立面上部纹理能量: 上区?.纹理能量 ?? null,
        白像素数: 白, 白像素占比: Number((白 / 总).toFixed(6)),
        品红像素数: 品红,
        近黑占比: Number((暗 / 总).toFixed(4))
      };
    },
    async 路面掩膜() {
      const 场景 = window.__game?.scene;
      if (!场景) return { 失败: '无场景' };
      const 隐藏表 = [];
      const 颜色名 = 对象 => {
        const 材质 = 对象.material;
        if (!材质) return '';
        if (Array.isArray(材质)) return 材质.map(项 => 项?.name ?? '').join('|');
        return 材质.name ?? '';
      };
      const 是路面 = 对象 => 颜色名(对象).split('|').every(名 => 名 === '路面');
      const 遍历 = 对象 => {
        const 命中 = [];
        const 走 = 项 => {
          if (项.isMesh || 项.isPoints) {
            命中.push({ 对象: 项, 原可见: 项.visible, 路面: 是路面(项) });
            return;
          }
          for (const 子 of 项.children ?? []) 走(子);
        };
        走(对象);
        return 命中;
      };
      const 列表 = 遍历(场景);
      const 路面数 = 列表.filter(项 => 项.路面).length;
      if (!路面数) return { 失败: '未找到路面网格' };
      await 等帧(3);
      const 甲 = 取画布();
      for (const 项 of 列表) if (!项.路面 && 项.原可见) { 项.对象.visible = false; 隐藏表.push(项.对象); }
      await 等帧(3);
      const 路面照 = 取画布();
      for (const 项 of 列表) 项.对象.visible = false;
      await 等帧(3);
      const 乙 = 取画布();
      for (const 项 of 列表) 项.对象.visible = 项.原可见;
      await 等帧(3);
      if (!甲 || !路面照 || !乙) return { 失败: '截图失败' };
      const 宽 = 甲.width, 高 = 甲.height;
      const 掩膜 = new Uint8Array(宽 * 高);
      let 覆盖 = 0, 左 = 宽, 右 = 0, 上 = 高, 下 = 0;
      for (let 序 = 0; 序 < 宽 * 高; 序++) {
        const 差 = Math.abs(路面照.data[序 * 4] - 乙.data[序 * 4]) + Math.abs(路面照.data[序 * 4 + 1] - 乙.data[序 * 4 + 1]) + Math.abs(路面照.data[序 * 4 + 2] - 乙.data[序 * 4 + 2]);
        if (差 > 12) {
          掩膜[序] = 1;
          覆盖++;
          const x = 序 % 宽, y = Math.floor(序 / 宽);
          if (x < 左) 左 = x; if (x > 右) 右 = x;
          if (y < 上) 上 = y; if (y > 下) 下 = y;
        }
      }
      const 图 = 建亮图(甲);
      const 统计 = 覆盖 > 0 ? 局部统计(图, { x0: 左, y0: 上, x1: 右, y1: 下 }, 2, 掩膜) : null;
      return {
        路面网格数: 路面数,
        路面覆盖占比: Number((覆盖 / (宽 * 高)).toFixed(4)),
        路面局部标准差中位数: 统计?.局部标准差中位数 ?? null,
        路面纹理能量: 统计?.纹理能量 ?? null,
        路面平均亮度: 统计?.平均亮度 ?? null
      };
    },
    旧投影覆盖率() {
      const 游戏 = window.__game;
      const 相机 = 游戏?.camera, 场景 = 游戏?.scene;
      if (!相机 || !场景) return null;
      const 列表 = [];
      场景.traverseVisible(对象 => {
        if (!对象.castShadow) return;
        if (!(对象.isMesh || 对象.isPoints || 对象.isInstancedMesh)) return;
        const 几何 = 对象.geometry;
        if (!几何) return;
        if (!几何.boundingSphere) 几何.computeBoundingSphere();
        const 球 = 几何.boundingSphere;
        if (!球 || !Number.isFinite(球.radius)) return;
        const 中心 = 球.center.clone().applyMatrix4(对象.matrixWorld);
        列表.push({ x: 中心.x, y: 中心.y, z: 中心.z, r: 球.radius });
      });
      const 向量 = new 相机.position.constructor();
      const 点 = (x, y, z) => {
        向量.set(x, y, z).project(相机);
        return { x: (向量.x * 0.5 + 0.5) * 1280, y: (-向量.y * 0.5 + 0.5) * 720, 有效: 向量.z <= 1 };
      };
      let 命中 = 0, 总数 = 0;
      const 格宽 = 32, 格高 = 18;
      for (let 行 = 0; 行 < 格高; 行++) {
        for (let 列 = 0; 列 < 格宽; 列++) {
          const x = (列 + 0.5) * (1280 / 格宽), y = (行 + 0.5) * (720 / 格高);
          总数++;
          let 命中格 = false;
          for (const 球 of 列表) {
            const 投影 = 点(球.x, 球.y, 球.z);
            if (!投影.有效) continue;
            const 距 = Math.hypot(球.x - 相机.position.x, 球.y - 相机.position.y, 球.z - 相机.position.z);
            const 像素半径 = Math.max(2, (球.r / Math.max(1, 距)) * (720 / (2 * Math.tan((相机.fov * Math.PI / 180) / 2))));
            if (Math.hypot(投影.x - x, 投影.y - y) <= 像素半径) { 命中格 = true; break; }
          }
          if (命中格) 命中++;
        }
      }
      return { 投影网格数: 列表.length, 投影覆盖率: Number((命中 / 总数).toFixed(4)) };
    },
    async 阴影像素() {
      const 游戏 = window.__game;
      const 渲染器 = 游戏?.renderer;
      let 光 = 游戏?.lightingSystem?.sunLight ?? null;
      if (!光 && 游戏?.scene) 游戏.scene.traverse(对象 => { if (!光 && 对象.isDirectionalLight && 对象.castShadow) 光 = 对象; });
      if (!渲染器 || !光) return { 失败: '无阴影光源' };
      await 等帧(3);
      const 甲 = 取画布();
      const 原阴影 = 渲染器.shadowMap.enabled;
      const 原投射 = 光.castShadow;
      const 原强度 = 光.shadow.intensity;
      渲染器.shadowMap.enabled = false;
      光.castShadow = false;
      光.shadow.intensity = 0;
      await 等帧(4);
      const 乙 = 取画布();
      渲染器.shadowMap.enabled = 原阴影;
      光.castShadow = 原投射;
      光.shadow.intensity = 原强度;
      await 等帧(4);
      if (!甲 || !乙) return null;
      let 变暗 = 0;
      const 总 = 甲.width * 甲.height;
      for (let 序 = 0; 序 < 总; 序++) {
        if (亮度(乙.data, 序 * 4) - 亮度(甲.data, 序 * 4) > 0.015) 变暗++;
      }
      return { 阴影像素占比: Number((变暗 / 总).toFixed(4)) };
    },
    纹理内存() {
      const 场景 = window.__game?.scene;
      if (!场景) return null;
      const 纹理们 = new globalThis.Map();
      const 收集 = (值, 深 = 0) => {
        if (!值 || typeof 值 !== 'object' || 深 > 3) return;
        const 图 = 值.image;
        if (图 && typeof 图.width === 'number' && typeof 图.height === 'number') {
          纹理们.set(值.uuid ?? `${图.width}x${图.height}:${纹理们.size}`, { 宽: 图.width, 高: 图.height });
          return;
        }
        if (深 < 3) {
          for (const 键 of Object.keys(值)) {
            if (键 === 'parent' || 键 === 'children' || 键 === 'geometry') continue;
            let 子;
            try { 子 = 值[键]; } catch { continue; }
            if (子 && typeof 子 === 'object' && !Array.isArray(子)) 收集(子, 深 + 1);
          }
        }
      };
      场景.traverse(对象 => {
        const 材质 = 对象.material;
        if (!材质) return;
        for (const 项 of Array.isArray(材质) ? 材质 : [材质]) 收集(项);
      });
      let 字节 = 0;
      for (const 项 of 纹理们.values()) 字节 += 项.宽 * 项.高 * 4 * 1.333;
      return { 纹理所见数: 纹理们.size, 纹理字节估算: Math.round(字节) };
    },
    诊断() {
      const 诊断 = globalThis.__GTA6性能诊断;
      if (!诊断) return null;
      return {
        平均帧时间: 诊断.平均帧时间,
        p95帧时间: 诊断.p95帧时间,
        当前档位: 诊断.当前档位,
        当前降载级别: 诊断.当前降载级别,
        自适应触发次数: 诊断.自适应触发次数,
        升档次数: 诊断.升档次数,
        降档档数: 诊断.降档档数,
        锁定: 诊断.锁定,
        手动: 诊断.手动,
        drawCall: 诊断.drawCall,
        可见三角形: 诊断.可见三角形,
        渲染缩放: 诊断.渲染缩放,
        当前渲染缩放: 诊断.当前渲染缩放,
        后处理: 诊断.后处理
      };
    },
    状态() {
      const 渲染器 = window.__game?.renderer;
      const 诊断 = globalThis.__GTA6性能诊断;
      return {
        drawCalls: 渲染器?.info?.render?.calls ?? 诊断?.drawCall ?? null,
        triangles: 渲染器?.info?.render?.triangles ?? null,
        几何体数: 渲染器?.info?.memory?.geometries ?? null,
        纹理数: 渲染器?.info?.memory?.textures ?? null,
        程序数: Array.isArray(渲染器?.info?.programs) ? 渲染器.info.programs.length : null,
        js堆字节: typeof performance.memory?.usedJSHeapSize === 'number' ? performance.memory.usedJSHeapSize : null,
        js堆上限: typeof performance.memory?.jsHeapSizeLimit === 'number' ? performance.memory.jsHeapSizeLimit : null,
        像素比: typeof 渲染器?.getPixelRatio === 'function' ? 渲染器.getPixelRatio() : null,
        档位: window.__game?.quality?.档位 ?? null,
        界面状态: document.body.dataset.gameState ?? null
      };
    }
  };
};

const 启动脚本 = () => {
  window.__启动 = { 导航开始: 0 };
  window.addEventListener('DOMContentLoaded', () => { window.__启动.文档就绪 = performance.now(); }, { once: true });
  window.addEventListener('leonida:world-ready', () => { window.__启动.世界就绪 = performance.now(); }, { once: true });
};

await mkdir(输出目录, { recursive: true });
杀残留取证浏览器();
清理旧临时配置目录(0);
清理端口(网页端口);
清理端口(服务端口);
for (const 后缀 of ['', '-wal', '-shm']) { try { await rm(`${数据库}${后缀}`, { force: true }); } catch {} }

const 环境 = { ...process.env, PORT: String(服务端口), GTA6_ACCOUNT_MODE: 'local', GTA6_SQLITE_PATH: 数据库, GTA6_JWT_SECRET: 密钥, FORCE_COLOR: '0', GTA6_WORLD_PORT: String(服务端口) };
子进程.push(spawn(process.execPath, ['--import', 'tsx', 'server/网络/世界服务.ts'], { stdio: 'ignore', env: 环境 }));
子进程.push(spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--config', 'scripts/性能测量.vite配置.mjs'], { stdio: 'ignore', env: 环境 }));

let 服务就绪 = false;
for (let 次 = 0; 次 < 160; 次++) {
  await new Promise(延迟 => setTimeout(延迟, 500));
  try {
    const 响应 = await fetch(网页地址, { signal: AbortSignal.timeout(1500) });
    if (响应.ok) { 服务就绪 = true; break; }
  } catch {}
}
if (!服务就绪) { console.error('服务未就绪'); 结束子进程(); process.exit(1); }

function 统计帧(帧) {
  if (!Array.isArray(帧) || 帧.length < 3) return null;
  const 间隔 = [];
  for (let 序 = 1; 序 < 帧.length; 序++) 间隔.push(帧[序] - 帧[序 - 1]);
  const 时长 = (帧[帧.length - 1] - 帧[0]) / 1000;
  const 平均 = (帧.length - 1) / 时长;
  const 排序 = [...间隔].sort((甲, 乙) => 甲 - 乙);
  const 分位 = 比例 => 排序[Math.min(排序.length - 1, Math.max(0, Math.ceil(比例 * 排序.length) - 1))];
  return {
    帧数: 帧.length,
    采样秒: Number(时长.toFixed(2)),
    平均FPS: Number(平均.toFixed(2)),
    p50帧时间: Number(分位(0.5).toFixed(2)),
    p95帧时间: Number(分位(0.95).toFixed(2)),
    最长帧: Number(排序[排序.length - 1].toFixed(2))
  };
}

const 中位 = 值们 => {
  const 排 = 值们.filter(值 => typeof 值 === 'number' && Number.isFinite(值)).sort((甲, 乙) => 甲 - 乙);
  if (!排.length) return null;
  const 中 = Math.floor(排.length / 2);
  return 排.length % 2 ? 排[中] : Number(((排[中 - 1] + 排[中]) / 2).toFixed(2));
};

async function 采样(page, 毫秒) {
  await page.evaluate(时长 => {
    window.__采样 = { 帧: [], 结束: false };
    const 起点 = performance.now();
    const 步 = 时间 => {
      window.__采样.帧.push(时间);
      if (时间 - 起点 < 时长) requestAnimationFrame(步); else window.__采样.结束 = true;
    };
    requestAnimationFrame(步);
  }, 毫秒);
  await page.waitForFunction(() => window.__采样 && window.__采样.结束 === true, null, { timeout: 毫秒 + 60000 });
  return page.evaluate(() => window.__采样.帧);
}

async function 载入(page, 位置, 偏航, 俯仰) {
  await page.evaluate(({ x, z }) => {
    const 管理 = window.__game?.controllerManager;
    管理?.setMode?.('person');
    管理?.teleportActiveTo?.(x, z, 0);
  }, 位置);
  for (let 次 = 0; 次 < 30; 次++) {
    await page.waitForTimeout(250);
    const 距 = await page.evaluate(({ x, z }) => {
      const 实体 = window.__game?.controllerManager?.getActiveEntity?.();
      if (!实体?.position) return null;
      return Math.hypot(实体.position.x - x, 实体.position.z - z);
    }, 位置);
    if (距 !== null && 距 < 2.5) break;
  }
  await page.evaluate(() => window.__game?.cameraSystem?.resetForTeleport?.());
  await page.evaluate(({ 值, 俯 }) => {
    const 相机 = window.__game?.cameraSystem;
    if (!相机) return;
    相机.相机偏航 = 值;
    相机._偏航参照 = 值;
    相机.orbitPitchOffset = 俯;
  }, { 值: 偏航, 俯: 俯仰 });
  await page.waitForTimeout(2600);
}

async function 切档(page, 档位, 自适应) {
  await page.evaluate(({ 目标, 自适应开 }) => {
    window.dispatchEvent(new CustomEvent('leonida:quality', {
      detail: {
        档位: 目标,
        帧率上限: 0,
        开关: { 阴影: true, 反射: true, 环境光遮蔽: true, 泛光: true, 云: true, 粒子: true, 植被: true },
        自适应: 自适应开,
        缩放比例: 1
      }
    }));
  }, { 目标: 档位, 自适应开: 自适应 });
  await page.waitForTimeout(2500);
}

const 结果 = { 生成时间: new Date().toISOString(), 视口: `${视口.宽}x${视口.高}`, 机位: 机位表, 帧率: [], 画质: [], 自适应: [], 启动: [], 内存: [], 错误: [] };
let 浏览器 = null;

try {
  浏览器 = await chromium.launch({
    executablePath: process.env.GTA6_CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: false,
    args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--enable-features=Vulkan', '--no-first-run', '--no-default-browser-check', '--mute-audio', '--enable-precise-memory-info', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', `--window-size=${视口.宽 + 40},${视口.高 + 120}`]
  });

  for (const 档位 of 档位表) {
    const 上下文 = await 浏览器.newContext({ viewport: { width: 视口.宽, height: 视口.高 }, deviceScaleFactor: 1 });
    await 上下文.addInitScript(({ 令牌值, 档 }) => {
      localStorage.setItem('leonida.token', 令牌值);
      localStorage.setItem('leonida.character', 'lucia');
      localStorage.setItem('leonida.tutorial.enabled', '0');
      localStorage.setItem('leonida.autoLogin', '1');
      localStorage.setItem('leonida.quality', 档);
      localStorage.setItem('leonida.adaptive', '0');
      localStorage.setItem('leonida.fps', '0');
      localStorage.setItem('leonida.render-scale', '1');
      localStorage.setItem('leonida.sound', '0');
    }, { 令牌值: 令牌, 档: 档位 });
    await 上下文.addInitScript(启动脚本);
    await 上下文.addInitScript(测量脚本);
    const page = await 上下文.newPage();
    const 错误 = [];
    page.on('pageerror', 错 => { if (错误.length < 10) 错误.push(`页面异常:${String(错.message).slice(0, 180)}`); });
    page.on('console', 消息 => {
      if (消息.type() === 'error' && 错误.length < 10) 错误.push(`控制台:${消息.text().slice(0, 180)}`);
      if (消息.text().startsWith('[init]')) 结果.启动.push({ 档位, init: 消息.text().replace('[init] ', '') });
    });
    const 起点 = Date.now();
    await page.goto(网页地址, { waitUntil: 'domcontentloaded', timeout: 120000 });
    let 就绪 = false;
    try {
      await page.waitForFunction(() => Boolean(window.__启动?.世界就绪) && Boolean(window.__leonidaWorld?.快照?.self), null, { timeout: 180000 });
      就绪 = true;
    } catch { 错误.push('世界未就绪'); }
    const 启动读数 = await page.evaluate(() => ({
      文档就绪: window.__启动?.文档就绪 ?? null,
      世界就绪: window.__启动?.世界就绪 ?? null,
      加载层隐藏: document.getElementById('loading-overlay')?.classList.contains('hidden') ?? null
    }));
    结果.启动.push({ 档位, 导航到就绪毫秒: Date.now() - 起点, ...启动读数, 就绪 });
    if (!就绪) { await 上下文.close(); continue; }
    await page.waitForTimeout(2000);

    await 切档(page, 档位, false);
    for (const 机位 of 只跑画质 ? [] : 机位表.filter(项 => !项.仅画质)) {
      await 载入(page, { x: 机位.x, z: 机位.z }, 机位.偏航, 机位.俯仰);
      const 轮次 = [];
      for (let 轮 = 1; 轮 <= 轮数; 轮++) {
        const 帧 = await 采样(page, 采样毫秒);
        轮次.push({ 轮, ...统计帧(帧) });
      }
      结果.帧率.push({
        档位, 机位: 机位.名, 轮次,
        中位FPS: 中位(轮次.map(项 => 项.平均FPS)),
        中位p95: 中位(轮次.map(项 => 项.p95帧时间)),
        诊断: await page.evaluate(() => window.__测量.诊断()),
        状态: await page.evaluate(() => window.__测量.状态())
      });
      记('帧率', 档位, 机位.名, JSON.stringify(轮次.map(项 => `${项.平均FPS}/${项.p95帧时间}`)));
    }

    for (const 机位 of 机位表.filter(项 => 项.仅画质 || 项.名 === '街道')) {
      await 载入(page, { x: 机位.x, z: 机位.z }, 机位.偏航, 机位.俯仰);
      const 文件 = resolve(输出目录, `画质-${档位}-${机位.名}.png`);
      await page.screenshot({ path: 文件 });
      const 整帧 = await page.evaluate(() => window.__测量.整帧());
      const 路面 = await page.evaluate(() => window.__测量.路面掩膜());
      const 阴影 = await page.evaluate(() => window.__测量.阴影像素());
      结果.画质.push({ 档位, 机位: 机位.名, 截图: 文件.replaceAll('\\', '/'), 整帧, 路面, 阴影 });
      记('画质', 档位, 机位.名, JSON.stringify({ 整帧, 路面, 阴影 }));
    }

    const 内存 = await page.evaluate(() => ({ 状态: window.__测量.状态(), 纹理: window.__测量.纹理内存() }));
    结果.内存.push({ 档位, ...内存 });
    结果.错误.push({ 档位, 错误 });
    await 上下文.close();
  }

  for (const 档位 of 基线模式 || 只跑画质 ? [] : ['medium', 'high']) {
    const 上下文 = await 浏览器.newContext({ viewport: { width: 视口.宽, height: 视口.高 }, deviceScaleFactor: 1 });
    await 上下文.addInitScript(({ 令牌值, 档 }) => {
      localStorage.setItem('leonida.token', 令牌值);
      localStorage.setItem('leonida.character', 'lucia');
      localStorage.setItem('leonida.tutorial.enabled', '0');
      localStorage.setItem('leonida.autoLogin', '1');
      localStorage.setItem('leonida.quality', 档);
      localStorage.setItem('leonida.adaptive', '1');
      localStorage.setItem('leonida.fps', '0');
      localStorage.setItem('leonida.render-scale', '1');
      localStorage.setItem('leonida.sound', '0');
    }, { 令牌值: 令牌, 档: 档位 });
    await 上下文.addInitScript(测量脚本);
    const page = await 上下文.newPage();
    await page.goto(网页地址, { waitUntil: 'domcontentloaded', timeout: 120000 });
    try {
      await page.waitForFunction(() => Boolean(window.__leonidaWorld?.快照?.self) && Boolean(globalThis.__GTA6性能诊断), null, { timeout: 180000 });
    } catch { 记('自适应观察未就绪', 档位); await 上下文.close(); continue; }
    await page.waitForTimeout(2000);
    await 切档(page, 档位, true);
    for (const 机位 of 机位表.filter(项 => !项.仅画质)) {
      await 载入(page, { x: 机位.x, z: 机位.z }, 机位.偏航, 机位.俯仰);
      const 起始 = await page.evaluate(() => window.__测量.诊断());
      await 采样(page, 自适应观察毫秒);
      const 结束 = await page.evaluate(() => window.__测量.诊断());
      结果.自适应.push({ 档位, 机位: 机位.名, 起始, 结束, 触发次数增量: (结束?.自适应触发次数 ?? 0) - (起始?.自适应触发次数 ?? 0) });
      记('自适应', 档位, 机位.名, JSON.stringify({ 起始, 结束 }));
    }
    await 上下文.close();
  }
} finally {
  try { await 浏览器?.close(); } catch {}
  结束子进程();
  await new Promise(延迟 => setTimeout(延迟, 1200));
  清理端口(网页端口);
  清理端口(服务端口);
  杀残留取证浏览器();
  清理旧临时配置目录(0);
}

await writeFile(resolve(输出目录, 只跑画质 ? '画质.json' : 基线模式 ? '基线.json' : '本轮.json'), JSON.stringify(结果, null, 2), 'utf8');
console.log(JSON.stringify({
  帧率: 结果.帧率.map(项 => ({ 档位: 项.档位, 机位: 项.机位, 中位FPS: 项.中位FPS, 中位p95: 项.中位p95, 轮次: 项.轮次.map(轮 => 轮.平均FPS) })),
  启动: 结果.启动,
  画质: 结果.画质
}, null, 2));
process.exit(0);
