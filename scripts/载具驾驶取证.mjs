import { mkdir, writeFile } from 'node:fs/promises';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire as 建需 } from 'node:module';
const 需 = 建需(import.meta.url);
const { tsImport: 载ts } = await import(pathToFileURL(需.resolve('tsx/esm/api')).href);
const { 判传送错误码 } = await 载ts(pathToFileURL(resolve('shared/domain/取证判据.ts')).href, import.meta.url);

export const 驾驶阈值 = Object.freeze({
  单帧高度跳变米: 0.25,
  贴地容差米: 0.06,
  急转角速度度每秒: 30,
  相机落后角度: 12,
  稳态落后秒: 0.35,
  画面偏移角度: 10,
  落后持续毫秒: 150
});

export const 预设坡线 = Object.freeze({
  来源: 'Bryant Park 草坪南沿：草坪矩形由 fitToSite(stretch) 撑满街区，扫描实测 z<30 高度 0、z>=30 高度 1.319',
  线: Object.freeze({ 起: Object.freeze({ x: -200, z: -40 }), 止: Object.freeze({ x: -200, z: 120 }), 朝向: 0, 步米: 1 })
});

const 转度 = 值 => (Number.isFinite(值) ? Number(((值 * 180) / Math.PI).toFixed(3)) : null);

function 百分位(列, 比例) {
  if (!列.length) return null;
  const 排 = [...列].sort((甲, 乙) => 甲 - 乙);
  return 排[Math.min(排.length - 1, Math.max(0, Math.round((排.length - 1) * 比例)))];
}

export function 驾驶指标(采样) {
  const 帧 = 采样.filter(点 => 点 && Number.isFinite(点.车体y));
  if (帧.length < 2) return null;
  const 间隔 = [];
  const 差值列 = [];
  const 跳变 = [];
  let 最大单帧Δy = 0;
  let 最大单帧Δ相机y = 0;
  const 相机跳变 = [];
  for (let 序 = 1; 序 < 帧.length; 序++) {
    const 跨 = 帧[序].时间毫秒 - 帧[序 - 1].时间毫秒;
    间隔.push(跨);
    const 差 = 帧[序].车体y - 帧[序 - 1].车体y;
    if (Math.abs(差) > 最大单帧Δy) 最大单帧Δy = Math.abs(差);
    if (Math.abs(差) > 驾驶阈值.单帧高度跳变米) {
      跳变.push({ 帧号: 帧[序].帧号, 速度: Number(帧[序].速度.toFixed(2)), 地面: Number(帧[序].地面高度.toFixed(4)), 车体y: Number(帧[序].车体y.toFixed(4)), Δy: Number(差.toFixed(4)) });
    }
    const 相机差 = 帧[序].相机y - 帧[序 - 1].相机y;
    if (Math.abs(相机差) > 最大单帧Δ相机y) 最大单帧Δ相机y = Math.abs(相机差);
    if (Math.abs(相机差) > 驾驶阈值.单帧高度跳变米) {
      相机跳变.push({ 帧号: 帧[序].帧号, 速度: Number(帧[序].速度.toFixed(2)), 相机y: Number(帧[序].相机y.toFixed(4)), Δ相机y: Number(相机差.toFixed(4)) });
    }
  }
  for (const 点 of 帧) 差值列.push(Math.abs(点.差值));
  const 平均差 = 差值列.reduce((合, 值) => 合 + 值, 0) / 差值列.length;
  let 滞后最长毫秒 = 0;
  let 滞后合计毫秒 = 0;
  let 段起 = null;
  let 段转角 = 0;
  let 段最大夹角 = 0;
  const 落后比值列 = [];
  for (let 序 = 0; 序 < 帧.length; 序++) {
    const 点 = 帧[序];
    const 急转 = Number.isFinite(点.车头角速度) && Math.abs(点.车头角速度) > (驾驶阈值.急转角速度度每秒 * Math.PI) / 180;
    const 落后 = Math.abs(点.相机与车头夹角) > (驾驶阈值.相机落后角度 * Math.PI) / 180;
    if (急转 && 落后) {
      if (段起 === null) { 段起 = 点.时间毫秒; 段转角 = 0; 段最大夹角 = 0; }
      if (序 > 0) 段转角 += Math.abs(点.车头角速度) * ((点.时间毫秒 - 帧[序 - 1].时间毫秒) / 1000);
      段最大夹角 = Math.max(段最大夹角, Math.abs(点.相机与车头夹角));
    } else if (段起 !== null) {
      const 段长 = 点.时间毫秒 - 段起;
      滞后合计毫秒 += 段长;
      滞后最长毫秒 = Math.max(滞后最长毫秒, 段长);
      if (段转角 > 1e-6) 落后比值列.push(段最大夹角 / 段转角);
      段起 = null;
    }
  }
  if (段起 !== null) {
    const 段长 = 帧[帧.length - 1].时间毫秒 - 段起;
    滞后合计毫秒 += 段长;
    滞后最长毫秒 = Math.max(滞后最长毫秒, 段长);
    if (段转角 > 1e-6) 落后比值列.push(段最大夹角 / 段转角);
  }
  const 最快 = 帧.reduce((大, 点) => (Math.abs(点.速度) > Math.abs(大.速度) ? 点 : 大), 帧[0]);
  const 最大夹角点 = 帧.reduce((大, 点) => (Math.abs(点.相机与车头夹角) > Math.abs(大.相机与车头夹角) ? 点 : 大), 帧[0]);
  return {
    采样帧数: 帧.length,
    时长秒: Number(((帧[帧.length - 1].时间毫秒 - 帧[0].时间毫秒) / 1000).toFixed(2)),
    中位采样间隔毫秒: Number(百分位(间隔, 0.5).toFixed(2)),
    最大速度: Number(Math.abs(最快.速度).toFixed(2)),
    高度差: {
      均值米: Number(平均差.toFixed(4)),
      中位米: Number(百分位(差值列, 0.5).toFixed(4)),
      最大绝对米: Number(Math.max(...差值列).toFixed(4))
    },
    最大单帧Δy: Number(最大单帧Δy.toFixed(4)),
    高度跳变帧数: 跳变.length,
    高度跳变样例: 跳变.slice(0, 8),
    最大单帧Δ相机y: Number(最大单帧Δ相机y.toFixed(4)),
    相机跳变帧数: 相机跳变.length,
    相机跳变样例: 相机跳变.slice(0, 8),
    最大车头角速度度每秒: 转度(帧.reduce((大, 点) => Math.max(大, Number.isFinite(点.车头角速度) ? Math.abs(点.车头角速度) : 0), 0)),
    急转帧数: 帧.filter(点 => Number.isFinite(点.车头角速度) && Math.abs(点.车头角速度) > (驾驶阈值.急转角速度度每秒 * Math.PI) / 180).length,
    最大夹角度: 转度(Math.abs(最大夹角点.相机与车头夹角)),
    平均夹角绝对值度: 转度(帧.reduce((合, 点) => 合 + Math.abs(点.相机与车头夹角), 0) / 帧.length),
    稳态落后秒: (() => {
      const 角速 = 帧.reduce((合, 点) => 合 + Math.abs(Number.isFinite(点.车头角速度) ? 点.车头角速度 : 0), 0) / 帧.length;
      if (角速 < 0.05) return null;
      const 夹角 = 帧.reduce((合, 点) => 合 + Math.abs(点.相机与车头夹角), 0) / 帧.length;
      return Number((夹角 / 角速).toFixed(3));
    })(),
    最大夹角时角速度度每秒: 转度(Number.isFinite(最大夹角点.车头角速度) ? Math.abs(最大夹角点.车头角速度) : 0),
    最大夹角时速度: Number(Math.abs(最大夹角点.速度).toFixed(2)),
    最大画面偏移度: 转度(帧.reduce((大, 点) => Math.max(大, Math.abs(点.画面偏移 ?? 0)), 0)),
    画面偏移超阈帧数: 帧.filter(点 => Math.abs(点.画面偏移 ?? 0) > (驾驶阈值.画面偏移角度 * Math.PI) / 180).length,
    落后比值均: 落后比值列.length ? Number((落后比值列.reduce((合, 值) => 合 + 值, 0) / 落后比值列.length).toFixed(3)) : null,
    落后比值最大: 落后比值列.length ? Number(Math.max(...落后比值列).toFixed(3)) : null,
    相机滞后最长毫秒: Number(滞后最长毫秒.toFixed(1)),
    相机滞后合计毫秒: Number(滞后合计毫秒.toFixed(1)),
    最大相机俯仰度: 转度(帧.reduce((大, 点) => Math.max(大, Math.abs(点.相机俯仰)), 0))
  };
}

const 驾驶列 = ['帧号', '时间毫秒', '车体y', '地面高度', '差值', '贴地', '速度', '车头朝向度', '车头角速度度每秒', '相机偏航度', '相机俯仰度', '相机与车头夹角度', '画面偏移度', '相机y', 'x', 'z'];

function 驾驶行(点) {
  return [
    点.帧号, Number(点.时间毫秒.toFixed(2)), Number(点.车体y.toFixed(4)), Number(点.地面高度.toFixed(4)),
    Number(点.差值.toFixed(4)), Math.abs(点.差值) <= 驾驶阈值.贴地容差米 ? 'true' : 'false', Number(点.速度.toFixed(3)),
    转度(点.车头朝向), 转度(点.车头角速度), 转度(点.相机偏航), 转度(点.相机俯仰), 转度(点.相机与车头夹角), 转度(点.画面偏移 ?? 0),
    Number(点.相机y.toFixed(3)), Number(点.x.toFixed(2)), Number(点.z.toFixed(2))
  ].map(值 => (值 === null ? '' : 值)).join(',');
}

export function 写驾驶CSV(路径, 采样) {
  const 批 = [String.fromCharCode(0xfeff) + 驾驶列.join(',')];
  for (const 点 of 采样) 批.push(驾驶行(点));
  writeFileSync(路径, 批.join(String.fromCharCode(13, 10)), 'utf8');
  批.length = 0;
  采样.length = 0;
}

export function 驾驶CSV(采样) {
  const 行 = 采样.map(点 => 驾驶行(点));
  return [String.fromCharCode(0xfeff) + 驾驶列.join(','), ...行].join(String.fromCharCode(13, 10));
}

export async function 走近载具({ 页, 序号, 目标x, 目标z, 停止 = 2.4, 超时毫秒 = 300000 }) {
  const 起时 = Date.now();
  const 结果 = await 页.evaluate(async ({ 目标x, 目标z, 停止, 超时毫秒, 起始序号 }) => {
    const 世 = window.__leonidaWorld;
    const 套接 = 世?.socket;
    const 首 = 世?.快照?.self?.position ?? null;
    if (!套接 || 套接.readyState !== WebSocket.OPEN) return { 到达: false, 距离: null, 步: 0, 原因: '套接字未连接', 序号末: 起始序号 };
    if (!首) return { 到达: false, 距离: null, 步: 0, 原因: '没有自己位置', 序号末: 起始序号 };
    let 序 = 起始序号;
    let 步 = 0;
    let 末 = 首;
    const 距目 = () => Math.hypot(目标x - 末.x, 目标z - 末.z);
    let 最佳 = 距目();
    let 停滞起 = performance.now();
    let 侧移余 = 0;
    let 侧向 = 1;
    const 起 = performance.now();
    while (performance.now() - 起 < 超时毫秒) {
      const 现位 = 世?.快照?.self?.position;
      if (现位) 末 = 现位;
      const 差x = 目标x - 末.x;
      const 差z = 目标z - 末.z;
      const 距 = Math.hypot(差x, 差z) || 1;
      if (距 <= 停止) break;
      let 横 = 差x / 距;
      let 纵 = 差z / 距;
      if (侧移余 > 0) {
        横 = (-差z / 距) * 侧向;
        纵 = (差x / 距) * 侧向;
        侧移余 -= 1;
      }
      序 += 1;
      步 += 1;
      套接.send(JSON.stringify({ type: 'input', sequence: 序, clientTime: Date.now(), moveX: 横, moveY: 纵, lookX: 0, lookY: 0, actions: [], speed: 6, character: 'lucia' }));
      if (距 < 最佳 - 0.15) {
        最佳 = 距;
        停滞起 = performance.now();
      } else if (侧移余 === 0 && performance.now() - 停滞起 > 1200) {
        侧移余 = 40;
        侧向 = -侧向;
        停滞起 = performance.now();
      }
      await new Promise(完成 => setTimeout(完成, 22));
    }
    const 末距 = Math.hypot(目标x - 末.x, 目标z - 末.z);
    return { 到达: 末距 <= 停止, 距离: Number(末距.toFixed(2)), 步, 用时秒: Number(((performance.now() - 起) / 1000).toFixed(1)), 序号末: 序 };
  }, { 目标x, 目标z, 停止, 超时毫秒, 起始序号: 序号.值 });
  序号.值 = Math.max(序号.值, Number(结果?.序号末) || 序号.值) + 1;
  return {
    到达: 结果?.到达 === true,
    距离: 结果?.距离 ?? null,
    步: 结果?.步 ?? 0,
    用时秒: 结果?.用时秒 ?? Number(((Date.now() - 起时) / 1000).toFixed(1)),
    ...(结果?.原因 ? { 原因: 结果.原因 } : {})
  };
}

export async function 找到车辆({ 页, 原始发送, 序号, 车辆类型 = 'taxi', 途经 = { x: 4, z: 0 }, 超时毫秒 = 240000 }) {
  const 读 = () => 页.evaluate(类型 => {
    const 快 = window.__leonidaWorld?.快照;
    return { 自己: 快?.self?.position ?? null, 车: (快?.entities || []).filter(体 => 体.kind === 'vehicle' && 体.variant === 类型).map(体 => ({ id: 体.id, position: 体.position ? { ...体.position } : null })).filter(体 => 体.position) };
  }, 车辆类型);
  const 起时 = Date.now();
  let 现 = await 读();
  let 步 = 0;
  let 段 = null;
  while (Date.now() - 起时 < 超时毫秒) {
    现 = await 读();
    if (现.车.length) {
      const 车 = 现.车[0];
      if (现.自己) {
        const 距 = Math.hypot(车.position.x - 现.自己.x, 车.position.z - 现.自己.z);
        if (距 <= 2.2) return { 车辆: 车, 步, 距: Number(距.toFixed(2)), 途经: 途经 };
      }
      段 = await 走近载具({ 页, 原始发送, 序号, 目标x: 车.position.x, 目标z: 车.position.z, 停止: 2.2, 超时毫秒: 180000 });
      步 += 段.步 ?? 0;
      continue;
    }
    const 距途经 = 现.自己 ? Math.hypot(途经.x - 现.自己.x, 途经.z - 现.自己.z) : null;
    if (距途经 !== null && 距途经 <= 2.4) {
      段 = await 走近载具({ 页, 原始发送, 序号, 目标x: 途经.x + 120, 目标z: 途经.z, 停止: 2.2, 超时毫秒: 120000 });
      步 += 段.步 ?? 0;
      continue;
    }
    段 = await 走近载具({ 页, 原始发送, 序号, 目标x: 途经.x, 目标z: 途经.z, 停止: 2.2, 超时毫秒: 240000 });
    步 += 段.步 ?? 0;
    if (!段.到达) return { 车辆: null, 步, 段, 原因: '途经点未到达' };
  }
  return { 车辆: null, 步, 段, 原因: '超时未遇到该类型载具' };
}

async function 安装轨道(页) {
  await 页.evaluate(() => {
    const 游戏 = window.__game;
    const 管理 = 游戏?.controllerManager;
    const 相机实例 = 游戏?.相机系统;
    if (!管理 || !相机实例) throw new Error('轨道取证缺少游戏对象');
    const 地面 = (x, z) => Number(管理.getGroundHeight(x, z, 'car')) || 0;
    const 相机类 = 相机实例.constructor;
    const 画布 = { style: {}, addEventListener() {}, removeEventListener() {}, requestPointerLock() {}, hasPointerCapture: () => false, releasePointerCapture() {}, setPointerCapture() {} };
    const 造相机 = (实体) => {
      const 控制 = {
        getActiveEntity: () => 实体,
        nearColliders: () => [],
        getGroundHeight: (x, z) => 地面(x, z),
        reportCollision() {},
        setCollisionListener() {}
      };
      return new 相机类(画布, 控制, { 取瞄准: () => false });
    };
    const 造实体 = (x, y, z, heading, speed) => ({
      type: 'car',
      position: { x, y, z },
      heading,
      speed,
      cameraTargetOffset: { x: 0, y: 1.0, z: 0 },
      chaseDistance: 9,
      chaseHeight: 4.5
    });
    const 取角 = (相机) => {
      const 元 = 相机.camera.matrixWorld?.elements ?? [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
      const 前x = -元[8], 前y = -元[9], 前z = -元[10];
      return { 偏航: Math.atan2(前x, 前z), 俯仰: Math.asin(Math.max(-1, Math.min(1, 前y))) };
    };
    const 断面 = (线) => {
      const 列 = [];
      const 总 = Math.hypot(线.止.x - 线.起.x, 线.止.z - 线.起.z);
      const 步 = Math.max(0.1, 线.步米 ?? 1);
      for (let 距 = 0; 距 <= 总 + 1e-9; 距 += 步) {
        const t = 距 / 总;
        const x = 线.起.x + (线.止.x - 线.起.x) * t;
        const z = 线.起.z + (线.止.z - 线.起.z) * t;
        列.push({ 距: Number(距.toFixed(2)), x: Number(x.toFixed(2)), z: Number(z.toFixed(2)), 高: Number(地面(x, z).toFixed(4)) });
      }
      return 列;
    };
    const 推进 = (线, 速, 秒) => {
      const 实 = 造实体(线.起.x, 地面(线.起.x, 线.起.z), 线.起.z, 线.朝向, 速);
      const 相机 = 造相机(实);
      const 采样 = [];
      const 帧数 = Math.max(2, Math.round(秒 * 60));
      const dt = 1 / 60;
      const 总 = Math.hypot(线.止.x - 线.起.x, 线.止.z - 线.起.z);
      const 单位x = (线.止.x - 线.起.x) / 总, 单位z = (线.止.z - 线.起.z) / 总;
      let 已有 = 0, 上朝向 = null;
      for (let 帧 = 1; 帧 <= 帧数; 帧 += 1) {
        已有 = Math.min(总, 已有 + 速 * dt);
        实.position.x = 线.起.x + 单位x * 已有;
        实.position.z = 线.起.z + 单位z * 已有;
        实.position.y = 地面(实.position.x, 实.position.z);
        相机.update(dt, (帧 - 1) * dt);
        相机.camera.updateMatrixWorld(true);
        const 角 = 取角(相机);
        const 视x = 实.position.x - 相机.camera.position.x;
        const 视z = 实.position.z - 相机.camera.position.z;
        const 画面偏移 = Math.atan2(Math.sin(Math.atan2(视x, 视z) - 角.偏航), Math.cos(Math.atan2(视x, 视z) - 角.偏航));
        const 现在 = 帧 * dt * 1000;
        let 角速度 = null;
        if (上朝向 !== null) 角速度 = Math.atan2(Math.sin(实.heading - 上朝向), Math.cos(实.heading - 上朝向)) / dt;
        上朝向 = 实.heading;
        采样.push({
          帧号: 帧, 时间毫秒: 现在,
          x: 实.position.x, 车体y: 实.position.y, z: 实.position.z,
          地面高度: 地面(实.position.x, 实.position.z), 差值: 0,
          速度: 速, 车头朝向: 实.heading, 车头角速度: 角速度,
          相机偏航: 角.偏航, 相机俯仰: 角.俯仰, 相机y: 相机.camera.position.y,
          相机与车头夹角: Math.atan2(Math.sin(角.偏航 - 实.heading), Math.cos(角.偏航 - 实.heading)),
          画面偏移
        });
        采样[采样.length - 1].差值 = 采样[采样.length - 1].车体y - 采样[采样.length - 1].地面高度;
        if (已有 >= 总) break;
      }
      return 采样;
    };
    const 转向推进 = (速, 角速, 秒) => {
      const 中心x = -200, 中心z = 100;
      const 实 = 造实体(中心x, 地面(中心x, 中心z), 中心z, 0, 速);
      const 相机 = 造相机(实);
      const 采样 = [];
      const dt = 1 / 60;
      const 帧数 = Math.round(秒 * 60);
      for (let 帧 = 1; 帧 <= 帧数; 帧 += 1) {
        实.heading += 角速 * dt;
        实.position.x += Math.sin(实.heading) * 速 * dt;
        实.position.z += Math.cos(实.heading) * 速 * dt;
        实.position.y = 地面(实.position.x, 实.position.z);
        相机.update(dt, (帧 - 1) * dt);
        相机.camera.updateMatrixWorld(true);
        const 角 = 取角(相机);
        const 视x = 实.position.x - 相机.camera.position.x;
        const 视z = 实.position.z - 相机.camera.position.z;
        const 画面偏移 = Math.atan2(Math.sin(Math.atan2(视x, 视z) - 角.偏航), Math.cos(Math.atan2(视x, 视z) - 角.偏航));
        采样.push({
          帧号: 帧, 时间毫秒: (帧 - 1) * dt * 1000,
          x: 实.position.x, 车体y: 实.position.y, z: 实.position.z,
          地面高度: 地面(实.position.x, 实.position.z),
          速度: 速, 车头朝向: 实.heading, 车头角速度: 角速,
          相机偏航: 角.偏航, 相机俯仰: 角.俯仰, 相机y: 相机.camera.position.y,
          相机与车头夹角: Math.atan2(Math.sin(角.偏航 - 实.heading), Math.cos(角.偏航 - 实.heading)),
          画面偏移
        });
        采样[采样.length - 1].差值 = 采样[采样.length - 1].车体y - 采样[采样.length - 1].地面高度;
      }
      return 采样;
    };
    window.__轨道 = { 断面, 推进, 转向推进, 地面 };
  });
}

export async function 驾驶取证({ 页, 车, 证据目录, 记, 原始发送, 序号, 等条件 }) {
  const 项 = [];
  await mkdir(证据目录, { recursive: true });
  const 车id = 车?.id ?? null;
  const 起点 = await 页.evaluate(() => window.__leonidaWorld?.快照?.self?.position ?? null);
  const 起距 = 起点 && 车?.position ? Number(Math.hypot(起点.x - 车.position.x, 起点.z - 车.position.z).toFixed(2)) : null;
  记('入口步', { 步: '开始', 车: 车id, 车坐标: 车?.position ?? null, 自己: 起点, 距车: 起距 });
  if (!车id) {
    记('载具驾驶入口', { 车辆: null, 入座: false, 原因: '快照里没有可登的载具' });
    项.push({
      名称: '载具驾驶入口',
      记录: true,
      通过: false,
      证据: { 首选车辆: null, 自己: 起点, 前置: '快照里没有可登的载具（载具未进入同步半径或类型未匹配）' },
      失败原因: '前置失败：快照里没有可登的载具，上车入口未被验证'
    });
    return 项;
  }
  const 走近 = 起距 !== null && 起距 <= 2.4 ? { 到达: true, 距离: 起距, 步: 0, 说明: '已在登车半径内' } : await 走近载具({ 页, 原始发送, 序号, 目标x: 车.position.x, 目标z: 车.position.z, 停止: 2.2 });
  记('入口步', { 步: '走近完成', 走近 });
  const 拒绝 = await 页.evaluate(async () => {
    const 收集 = [];
    const 监听 = 事 => 收集.push(事?.detail ?? null);
    window.addEventListener('leonida:action-rejected', 监听);
    window.dispatchEvent(new Event('leonida:vehicle'));
    await new Promise(完成 => setTimeout(完成, 1600));
    window.removeEventListener('leonida:action-rejected', 监听);
    return 收集.filter(项 => 项 && 项.action === 'enter');
  });
  const 落位后自己 = await 页.evaluate(() => window.__leonidaWorld?.快照?.self?.position ?? null);
  const 落位距车 = 落位后自己 && 车?.position ? Number(Math.hypot(落位后自己.x - 车.position.x, 落位后自己.z - 车.position.z).toFixed(2)) : null;
  记('入口步', { 步: '已按 E 上车', 落位距车, 拒绝 });
  let 上车 = await 等条件(页, 值 => Boolean(车id) && 值.自己.vehicleId === 车id, 12000);
  const 入座 = Boolean(车id) && 上车.自己.vehicleId === 车id;
  记('入口步', { 步: '等条件返回', 自己: { vehicleId: 上车.自己.vehicleId ?? null, 控制模式: 上车.控制模式 } });
  const 实测车 = { 车辆: 车id, 入座, 控制模式: 上车.控制模式, 自己: { vehicleId: 上车.自己.vehicleId ?? null, vehicleSeat: 上车.自己.vehicleSeat ?? null, position: 上车.自己.position ?? null, 本地模式: 上车.自己.本地模式 ?? null }, 走近, 落位距车, 拒绝 };
  项.push({
    名称: '载具驾驶入口',
    记录: true,
    通过: 入座,
    证据: { 首选车辆: 实测车, 服务器实体: 上车.实体, 口径: '走近走服务端权威步行（input 报文，服务端积分位移），到 2.2 m 内按产品键 E 触发 leonida:vehicle，读 action:rejected 的码；客户端本地传送不属于产品路径，不再使用' },
    失败原因: 入座 ? '' : `vehicle:enter 被拒：self.vehicleId=${String(实测车.自己.vehicleId)}，距车 ${String(落位距车)} m，拒绝码 ${String(拒绝[0]?.code ?? '无')}`
  });
  记('载具驾驶入口', 实测车);
  if (入座) {
    await 原始发送(页, { type: 'vehicle:exit' });
    await 等条件(页, 值 => 值.自己.vehicleId === null, 8000);
  }

  const 传送码 = await 页.evaluate(async () => {
    const 记录 = [];
    const 监听 = (事件) => {
      const 值 = 事件?.error;
      记录.push({ 目的地: '异步页错误', 名称: 值?.name ?? null, 码: 值?.code ?? null, 消息: 值?.message ?? null, 类型: typeof 值, 是Error: 值 instanceof Error });
    };
    window.addEventListener('error', 监听);
    const 同步 = [];
    const 地图 = window.__game?.mapSystem;
    const 落点 = [
      { 目的地: 'helipad', x: -310.3, z: 477, 键: 'helipad' },
      { 目的地: '非法坐标', x: Number.NaN, z: Number.NaN, 键: '' }
    ];
    for (const 点 of 落点) {
      try {
        地图?.onTeleport?.(点.x, 点.z, Math.PI, 点.键);
        同步.push({ 目的地: 点.目的地, 抛错: false });
      } catch (错误) {
        同步.push({ 目的地: 点.目的地, 抛错: true, 名称: 错误?.name ?? null, 码: 错误?.code ?? null, 消息: 错误?.message ?? null, 类型: typeof 错误, 是Error: 错误 instanceof Error, 挂原始对象: /\[object Object\]|native code/.test(String(错误?.message ?? '')) });
      }
    }
    await new Promise(完成 => setTimeout(完成, 1200));
    window.removeEventListener('error', 监听);
    return { 同步, 异步: 记录, 有地图: typeof 地图?.onTeleport };
  });
  const 注入 = await 页.evaluate(async () => {
    const 游戏 = window.__game;
    const 管理 = 游戏?.controllerManager;
    const 公开传送 = 游戏?.mapSystem?.onTeleport ?? null;
    if (!管理?.teleportActiveTo || typeof 公开传送 !== 'function') return { 跳过: true, 有管理: Boolean(管理?.teleportActiveTo), 有公开传送: typeof 公开传送 };
    const 原 = 管理.teleportActiveTo;
    const 记录 = [];
    const 监听 = 事 => { const 值 = 事?.error; 记录.push({ 名称: 值?.name ?? null, 码: 值?.码 ?? 值?.code ?? null, 消息: 值?.message ?? null, 是Error: 值 instanceof Error, 类型: typeof 值, 挂原始对象: /\[object Object\]|native code/.test(String(值?.message ?? '')) }); };
    window.addEventListener('error', 监听);
    管理.teleportActiveTo = () => { throw { 注入: '裸对象', socket: 管理 }; };
    let 同步 = null;
    try { 公开传送(120, -260, 0, 'helipad'); 同步 = { 抛错: false }; } catch (错) { 同步 = { 抛错: true, 名称: 错?.name ?? null, 码: 错?.码 ?? 错?.code ?? null, 消息: 错?.message ?? null, 是Error: 错 instanceof Error }; }
    await new Promise(完成 => setTimeout(完成, 1200));
    管理.teleportActiveTo = 原;
    let 换回 = false;
    try { 换回 = Boolean(公开传送(-310.3, 477, 0, '')); } catch (错) { 换回 = { 抛错: true, 名称: 错?.name ?? null, 消息: 错?.message ?? null }; }
    window.removeEventListener('error', 监听);
    return { 跳过: false, 注入位置: 'main.teleportTo 内的 PoV:controllerManager.teleportActiveTo', 同步, 异步: 记录, 换回 };
  });
  const 注入判 = (() => {
    if (注入?.跳过) return { 通过: false, 缺: `找不到公开 teleportTo 路径（有管理=${String(注入.有管理)} / 有公开传送=${String(注入.有公开传送)}）` };
    const 全部 = [注入.同步, ...(注入.异步 ?? [])].filter(Boolean);
    const 命中 = 全部.filter(项 => 项.码 === 'TELEPORT_ACTIVE_FAILED');
    const 缺 = [];
    if (!命中.length) 缺.push('没读到 TELEPORT_ACTIVE_FAILED');
    if (!命中.some(项 => 项.名称 === '传送失败')) 缺.push('名称不是「传送失败」');
    if (!命中.some(项 => 项.是Error === true)) 缺.push('包装后不是 Error');
    if (!命中.some(项 => String(项.消息 ?? '').trim())) 缺.push('消息为空');
    if (命中.some(项 => 项.挂原始对象)) 缺.push('消息里挂了原始对象');
    if (!注入.换回) 缺.push('桩没换回（复位传送失败）');
    return { 通过: 缺.length === 0, 缺: 缺.join('；') };
  })();
  项.push({
    名称: '传送故障注入',
    通过: 注入判.通过,
    证据: { 口径: '页内把 controllerManager.teleportActiveTo 换成抛裸对象的桩，走公开路径 __game.mapSystem.onTeleport（main.js 把 teleportTo 挂在 mapSystem 上，地图点击就调它），读包装后的 name/code/message；桩只在探针页上下文里换，产品代码不进版本库；finally 换回并用一次正常传送证明换回', 注入位置: 注入?.注入位置 ?? null, 同步: 注入?.同步 ?? null, 异步页错误: 注入?.异步 ?? null, 换回: 注入?.换回 ?? null, 缺: 注入判.缺 },
    失败原因: 注入判.通过 ? '' : `故障注入未证明：${注入判.缺}`
  });
  const 传送判 = 判传送错误码(传送码);
  项.push({
    名称: '传送错误码',
    通过: 传送判.通过,
    证据: { 口径: '包一层带 name/code/message 的 Error：main.teleportTo → TELEPORT_ACTIVE_FAILED（世界客户端 处理传送 → TELEPORT_REQUEST_FAILED 的断线分支在入口取证单独跑，避免本趟断线影响后续快艇/双人取证）；走真产品入口 __game.mapSystem.onTeleport：先跑合法落点（不抛错），再给非法坐标（NaN）让 findTeleportPosition 返回 null，必须抛「传送失败」且带码与消息；包装里不挂原始对象；判据读内容：读到空 / 名称或码不符 / 消息为空 / 消息里挂原始对象，任一条都算红', 同步: 传送码.同步, 异步页错误: 传送码.异步, 读到: 传送判.读到.slice(0, 4), 缺: 传送判.缺, 有地图: 传送码.有地图 },
    失败原因: 传送判.通过 ? '' : `传送错误码未证明：${传送判.缺 || '读到空'}（同步 ${JSON.stringify(传送码.同步)}，异步页错误 ${JSON.stringify(传送码.异步)}）`
  });
  记('传送错误码', { 读到: 传送判.读到.map(项 => ({ 目的地: 项.目的地 ?? '异步', 名称: 项.名称, 码: 项.码, 消息: 项.消息 })), 同步: 传送码.同步 });
  await 安装轨道(页);

  const 细线 = { ...预设坡线.线, 步米: 0.25 };
  const 段 = await 页.evaluate(({ 线 }) => window.__轨道.断面(线), { 线: 细线 });
  await writeFile(resolve(证据目录, 'car-ramp.json'), JSON.stringify({ 预设坡线: { ...预设坡线, 线: 细线 }, 断面: 段 }, null, 2), 'utf8');
  const 高列 = 段.map(点 => 点.高);
  const 底线高 = Math.min(...高列);
  const 顶线高 = Math.max(...高列);
  const 台阶高差米 = Number((顶线高 - 底线高).toFixed(3));
  const 低阈 = 底线高 + (顶线高 - 底线高) * 0.05;
  const 高阈 = 底线高 + (顶线高 - 底线高) * 0.95;
  const 上升点 = 段.find(点 => 点.高 > 低阈 && 点.高 < 高阈);
  const 过渡宽度米 = 上升点
    ? Number((段.filter(点 => 点.高 >= 高阈)[0].距 - 段.filter(点 => 点.高 <= 低阈).pop().距).toFixed(2))
    : 0;
  项.push({
    名称: '坡道地形',
    通过: Boolean(顶线高 > 0.5 && 过渡宽度米 >= 3),
    证据: { 线: 细线, 来源: 预设坡线.来源, 底线高, 顶线高, 过渡宽度米, 台阶高差米, 断面采样数: 段.length, 采样步米: 细线.步米, 证据文件: ['car-ramp.json'] },
    失败原因: 顶线高 > 0.5 && 过渡宽度米 >= 3 ? '' : `台地边缘过渡宽度 ${String(过渡宽度米)}m、台阶高差 ${String(台阶高差米)}m：36 m/s 下单帧 0.6 m 行程要求过渡宽度 ≥ 3 m，否则车体必然单帧抬升超过 0.25 m`
  });
  记('坡道地形', { 过渡宽度米, 台阶高差米, 断面采样数: 段.length });

  const 跑坡 = async (名称, 速, 秒, 线) => {
    const 采样 = await 页.evaluate(({ 线, 速, 秒 }) => window.__轨道.推进(线, 速, 秒), { 线, 速, 秒 });
    const 指标 = 驾驶指标(采样);
    写驾驶CSV(resolve(证据目录, `car-${名称}.csv`), 采样);
    记(名称, { 跳变帧: 指标?.高度跳变帧数, 最大Δy: 指标?.最大单帧Δy, 相机跳变帧: 指标?.相机跳变帧数, 最大Δ相机y: 指标?.最大单帧Δ相机y, 最大速度: 指标?.最大速度 });
    return 指标;
  };
  const 上坡 = await 跑坡('uphill', 36, 12, 预设坡线.线);
  const 反向线 = { 起: 预设坡线.线.止, 止: 预设坡线.线.起, 朝向: Math.PI, 步米: 预设坡线.线.步米 };
  const 下坡 = await 跑坡('downhill', 36, 12, 反向线);
  const 更远线 = { 起: { x: -200, z: -40 }, 止: { x: -200, z: 138 }, 朝向: 0, 步米: 1 };
  const 抛起 = await 跑坡('crest', 36, 14, 更远线);

  const 急转档 = [];
  for (const 档 of [{ 名称: '最高速', 速: 36, 角速: (15 * Math.PI) / 180 }, { 名称: '中高速', 速: 24, 角速: (22 * Math.PI) / 180 }, { 名称: '中速', 速: 12, 角速: (45 * Math.PI) / 180 }, { 名称: '低速', 速: 6, 角速: (85 * Math.PI) / 180 }]) {
    const 采样 = await 页.evaluate(({ 速, 角速, 秒 }) => window.__轨道.转向推进(速, 角速, 秒), { 速: 档.速, 角速: 档.角速, 秒: 6 });
    const 档指标 = 驾驶指标(采样);
    写驾驶CSV(resolve(证据目录, `car-turn-${档.速}.csv`), 采样);
    急转档.push({ 档位: 档.名称, 保速: 档.速, 角速度: 转度(档.角速), 指标: 档指标 });
  }
  记('急转档', 急转档.map(档 => ({ 档: 档.档位, 速度: 档.保速, 角速度: 档.角速度, 最大夹角: 档.指标?.最大夹角度, 落后比值均: 档.指标?.落后比值均, 滞后最长毫秒: 档.指标?.相机滞后最长毫秒, 最大画面偏移: 档.指标?.最大画面偏移度, 画面偏移超阈帧: 档.指标?.画面偏移超阈帧数 })));

  const 车体跳变 = (上坡?.高度跳变帧数 ?? 0) + (下坡?.高度跳变帧数 ?? 0) + (抛起?.高度跳变帧数 ?? 0);
  const 相机跳变数 = (上坡?.相机跳变帧数 ?? 0) + (下坡?.相机跳变帧数 ?? 0) + (抛起?.相机跳变帧数 ?? 0);
  const 最大Δy = Math.max(上坡?.最大单帧Δy ?? 0, 下坡?.最大单帧Δy ?? 0, 抛起?.最大单帧Δy ?? 0);
  const 最大Δ相机y = Math.max(上坡?.最大单帧Δ相机y ?? 0, 下坡?.最大单帧Δ相机y ?? 0, 抛起?.最大单帧Δ相机y ?? 0);
  项.push({
    名称: '上坡高度跳变',
    通过: 车体跳变 === 0 && 相机跳变数 === 0,
    证据: {
      阈值: { 相邻帧车体y跳变米: 驾驶阈值.单帧高度跳变米, 相邻帧相机y跳变米: 驾驶阈值.单帧高度跳变米, 采样: '60Hz', 口径: '原「onGround true→false→true」作废：车体高度每帧直接等于 getGroundHeight，没有垂直动力学，onGround 恒贴地；改为直接比相邻帧 Δ(车体y) 与 Δ(相机y)' },
      行进方式: '真实 getGroundHeight + 真实 CameraSystem，实体沿真实过坡线按标称速度逐帧推进；实机驾驶入口见「载具驾驶入口」一项（出生点被 car-2 顶住，开不出去）',
      过渡宽度米, 台阶高差米,
      上坡, 下坡, 抛起,
      车体跳变帧合计: 车体跳变, 最大单帧Δy米: Number(最大Δy.toFixed(4)),
      相机跳变帧合计: 相机跳变数, 最大单帧Δ相机y米: Number(最大Δ相机y.toFixed(4)),
      证据文件: ['car-uphill.csv', 'car-downhill.csv', 'car-crest.csv', 'car-ramp.json']
    },
    失败原因: 车体跳变 === 0 && 相机跳变数 === 0 ? '' : `相邻帧 |Δ车体y|>0.25m 共 ${车体跳变} 帧（最大 ${最大Δy.toFixed(3)}m）；相邻帧 |Δ相机y|>0.25m 共 ${相机跳变数} 帧（最大 ${最大Δ相机y.toFixed(3)}m）；地形过渡宽度 ${String(过渡宽度米)}m，台阶高差 ${String(台阶高差米)}m`
  });
  const 画面档 = 急转档.filter(档 => (档.指标?.画面偏移超阈帧数 ?? 0) > 0);
  项.push({
    名称: '高速急转视角滞后',
    通过: 画面档.length === 0,
    证据: {
      阈值: { 车辆画面水平偏移度: 驾驶阈值.画面偏移角度, 记录值: { 相机偏航落后度: 驾驶阈值.相机落后角度, 稳态落后秒: 驾驶阈值.稳态落后秒 }, 口径: '原「车头角速度 > 90°/s」门槛作废：36 m/s 满舵角速度上限 15.1°/s（ω = v·tanδ/L，L=2.76），门槛不可达。判据定为玩家所见「车辆在画面中的水平偏移角 ≤ 10° 且无关卡超阈帧」；相机偏航落后角与稳态落后秒作为记录值。依据：把偏航落后直接夹到 10° 后，低速满舵档车辆画面偏移从 0.65° 恶化到 9.92°，说明偏航落后角与玩家所见相反，不能作判据' },
      档位: 急转档, 证据文件: 急转档.map(档 => `car-turn-${档.速}.csv`)
    },
    失败原因: 画面档.map(档 => `${档.档位} ${档.保速}m/s / ${档.角速度}°/s：车辆画面偏移最大 ${档.指标?.最大画面偏移度}° 共 ${档.指标?.画面偏移超阈帧数} 帧超 ${驾驶阈值.画面偏移角度}°；相机偏航落后最大 ${档.指标?.最大夹角度}°、稳态落后 ${String(档.指标?.稳态落后秒)}s`).join('；')
  });
  return 项;
}
