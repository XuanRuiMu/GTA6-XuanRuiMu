import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const 根 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(根);

if (!process.execArgv.includes('tsx')) {
  const 重入 = spawnSync(process.execPath, ['--import', 'tsx', fileURLToPath(import.meta.url), ...process.argv.slice(2)], { stdio: 'inherit', cwd: 根 });
  process.exit(重入.status ?? 1);
}

const 假图 = () => {
  const 监听 = new Map();
  return {
    addEventListener(类型, 函数) { 监听.set(类型, 函数); if (类型 === 'load') setTimeout(() => 函数?.({ target: this }), 0); },
    removeEventListener() {},
    set src(值) { this._src = 值; },
    get src() { return this._src; },
    width: 4, height: 4, naturalWidth: 4, naturalHeight: 4, style: {}, crossOrigin: null, decoding: ''
  };
};

function 跑一层() {
  const 结果 = spawnSync(process.execPath, ['--import', 'tsx', '--test', 'tests/engineering/穿模不变量.test.ts'], { stdio: 'inherit', cwd: 根 });
  return 结果.status ?? 1;
}

const 四 = (值) => Math.round(值 * 1000) / 1000;

async function 解码近景(缓冲) {
  const require = createRequire(import.meta.url);
  const draco3d = require('draco3d');
  let 偏移 = 12, 描述 = null, 二进制 = null;
  while (偏移 < 缓冲.length) {
    const 块长 = 缓冲.readUInt32LE(偏移);
    const 块型 = 缓冲.readUInt32LE(偏移 + 4);
    const 数据 = 缓冲.subarray(偏移 + 8, 偏移 + 8 + 块长);
    if (块型 === 0x4e4f534a) 描述 = JSON.parse(数据.toString('utf8'));
    else if (块型 === 0x004e4942) 二进制 = 数据;
    偏移 += 8 + 块长;
  }
  const 解码器 = await draco3d.createDecoderModule({});
  const 分量字节 = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
  const 分量读 = {
    5120: (dv, o) => dv.getInt8(o), 5121: (dv, o) => dv.getUint8(o),
    5122: (dv, o) => dv.getInt16(o, true), 5123: (dv, o) => dv.getUint16(o, true),
    5125: (dv, o) => dv.getUint32(o, true), 5126: (dv, o) => dv.getFloat32(o, true)
  };
  const 归一 = {
    5120: (v) => Math.max(v / 127, -1), 5121: (v) => v / 255,
    5122: (v) => Math.max(v / 32767, -1), 5123: (v) => v / 65535,
    5125: (v) => v / 4294967295, 5126: (v) => v
  };
  const 读访问器位置 = (访问器序) => {
    const 访问 = 描述.accessors[访问器序];
    const 视图 = 描述.bufferViews[访问.bufferView];
    const 字节宽 = 分量字节[访问.componentType];
    const 步长 = 视图.byteStride ?? 字节宽 * 3;
    const 起 = (视图.byteOffset ?? 0) + (访问.byteOffset ?? 0);
    const 数据 = new DataView(二进制.buffer, 二进制.byteOffset + 起, 访问.count * 步长);
    const 读 = 分量读[访问.componentType];
    const 转 = 访问.normalized ? 归一[访问.componentType] : (v) => v;
    const 点 = [];
    for (let i = 0; i < 访问.count; i++) {
      const o = i * 步长;
      点.push([转(读(数据, o)), 转(读(数据, o + 字节宽)), 转(读(数据, o + 字节宽 * 2))]);
    }
    return 点;
  };
  const 解码图元位置 = (图元) => {
    const 压缩 = 图元.extensions?.KHR_draco_mesh_compression;
    if (!压缩) {
      if (图元.attributes?.POSITION === undefined) return [];
      return 读访问器位置(图元.attributes.POSITION);
    }
    const 视图 = 描述.bufferViews[压缩.bufferView];
    const 起 = 视图.byteOffset ?? 0;
    const 字节 = 二进制.subarray(起, 起 + 视图.byteLength);
    const 解码 = new 解码器.Decoder();
    const 缓冲器 = new 解码器.DecoderBuffer();
    缓冲器.Init(new Int8Array(字节.buffer, 字节.byteOffset, 字节.byteLength), 字节.byteLength);
    const 网格 = new 解码器.Mesh();
    const 状态 = 解码.DecodeBufferToMesh(缓冲器, 网格);
    if (!状态.ok()) throw new Error(`draco 解码失败: ${状态.error_msg()}`);
    const 属性 = 解码.GetAttributeByUniqueId(网格, 压缩.attributes.POSITION);
    const 数组 = new 解码器.DracoFloat32Array();
    解码.GetAttributeFloatForAllPoints(网格, 属性, 数组);
    const 数 = 数组.size();
    const 访问 = 图元.attributes?.POSITION !== undefined ? 描述.accessors[图元.attributes.POSITION] : null;
    const 转 = 访问?.normalized ? 归一[访问.componentType] : (v) => v;
    const 点 = [];
    for (let i = 0; i < 数; i += 3) 点.push([转(数组.GetValue(i)), 转(数组.GetValue(i + 1)), 转(数组.GetValue(i + 2))]);
    解码器.destroy(数组);
    解码器.destroy(网格);
    解码器.destroy(缓冲器);
    解码器.destroy(解码);
    return 点;
  };
  const 旧视图数 = 描述.bufferViews.length;
  const 旧访问器数 = 描述.accessors.length;
  const 新二进制块 = [];
  let 新长度 = 0;
  const 追加 = (字节) => {
    const 对齐 = (4 - (新长度 % 4)) % 4;
    if (对齐) { 新二进制块.push(Buffer.alloc(对齐)); 新长度 += 对齐; }
    const 偏移量 = 新长度;
    新二进制块.push(字节);
    新长度 += 字节.length;
    return 偏移量;
  };
  const 新视图 = [];
  const 新访问器 = [];
  const 加位置访问器 = (点们) => {
    const 字节 = Buffer.alloc(点们.length * 12);
    const 最小 = [Infinity, Infinity, Infinity], 最大 = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < 点们.length; i++) {
      for (let k = 0; k < 3; k++) {
        字节.writeFloatLE(点们[i][k], i * 12 + k * 4);
        最小[k] = Math.min(最小[k], 点们[i][k]);
        最大[k] = Math.max(最大[k], 点们[i][k]);
      }
    }
    const 视图序 = 新视图.length;
    新视图.push({ buffer: 0, byteOffset: 追加(字节), byteLength: 字节.length });
    const 访问序 = 旧访问器数 + 新访问器.length;
    新访问器.push({ bufferView: 旧视图数 + 视图序, componentType: 5126, count: 点们.length, type: 'VEC3', min: 最小, max: 最大 });
    return 访问序;
  };
  for (const 网格 of 描述.meshes) {
    for (const 图元 of 网格.primitives ?? []) {
      const 点们 = 解码图元位置(图元);
      const 访问序 = 加位置访问器(点们);
      图元.attributes = { POSITION: 访问序 };
      delete 图元.indices;
      delete 图元.extensions;
    }
  }
  描述.accessors = [...描述.accessors, ...新访问器];
  描述.bufferViews = [...描述.bufferViews, ...新视图];
  描述.buffers = [{ byteLength: 新长度 }];
  描述.extensionsUsed = (描述.extensionsUsed ?? []).filter(e => e !== 'KHR_draco_mesh_compression' && e !== 'KHR_mesh_quantization');
  描述.extensionsRequired = (描述.extensionsRequired ?? []).filter(e => e !== 'KHR_draco_mesh_compression' && e !== 'KHR_mesh_quantization');
  if (!描述.extensionsUsed.length) delete 描述.extensionsUsed;
  if (!描述.extensionsRequired.length) delete 描述.extensionsRequired;
  const 二进制合并 = Buffer.concat(新二进制块);
  const json文本 = JSON.stringify(描述);
  const json填充 = (4 - (Buffer.byteLength(json文本) % 4)) % 4;
  const json块 = Buffer.from(json文本 + ' '.repeat(json填充), 'utf8');
  const bin填充 = (4 - (二进制合并.length % 4)) % 4;
  const bin块 = Buffer.concat([二进制合并, Buffer.alloc(bin填充)]);
  const 总长 = 12 + 8 + json块.length + 8 + bin块.length;
  const 头 = Buffer.alloc(12);
  头.writeUInt32LE(0x46546c67, 0);
  头.writeUInt32LE(2, 4);
  头.writeUInt32LE(总长, 8);
  const json头 = Buffer.alloc(8);
  json头.writeUInt32LE(json块.length, 0);
  json头.writeUInt32LE(0x4e4f534a, 4);
  const bin头 = Buffer.alloc(8);
  bin头.writeUInt32LE(bin块.length, 0);
  bin头.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([头, json头, json块, bin头, bin块]);
}

async function 跑二层() {
  globalThis.document = { createElementNS: () => 假图(), createElement: () => 假图() };
  globalThis.self = globalThis;
  globalThis.URL.createObjectURL = () => 'blob:fake';
  globalThis.URL.revokeObjectURL = () => {};
  const THREE = await import('three/webgpu');
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const { 准备人物模型 } = await import('../client/world/js/人物资源.js');
  const { 追加程序化动作 } = await import('../client/world/js/程序化动作.js');
  const { 概念车锚点 } = await import('../shared/domain/载具锚点.js');
  const { 上下车进度 } = await import('../shared/domain/动画过渡.js');

  const 读 = (文件) => new Promise((resolve, reject) => {
    const 数据 = fs.readFileSync(path.join(根, 文件));
    const 缓冲 = 数据.buffer.slice(数据.byteOffset, 数据.byteOffset + 数据.byteLength);
    new GLTFLoader().parse(缓冲, '', resolve, reject);
  });
  const 读缓冲 = (缓冲) => new Promise((resolve, reject) => new GLTFLoader().parse(缓冲.buffer.slice(缓冲.byteOffset, 缓冲.byteOffset + 缓冲.byteLength), '', resolve, reject));

  const 违规 = [];
  const 汇总 = { 近景: {}, 回退: {}, 角色: {} };

  const 近景 = await 读缓冲(await 解码近景(fs.readFileSync(path.join(根, 'public/models/CarConcept.glb'))));
  const 近景模型 = 近景.scene;
  近景模型.updateMatrixWorld(true);
  const 包围 = new THREE.Box3().setFromObject(近景模型);
  const 尺寸 = 包围.getSize(new THREE.Vector3());
  const 中心 = 包围.getCenter(new THREE.Vector3());
  const 比例 = 4.5 / 尺寸.z;
  const 转 = (v) => new THREE.Vector3((v.x - 中心.x) * 比例, (v.y - 包围.min.y) * 比例, (v.z - 中心.z) * 比例);
  const 属组 = (节, 组名) => {
    for (let 父 = 节; 父; 父 = 父.parent) if (父.name === 组名) return true;
    return false;
  };
  const 节点点 = (匹配) => {
    const 点们 = [];
    近景模型.traverse(节 => {
      if (!节.isMesh || !匹配(节)) return;
      const 位置 = 节.geometry.attributes.position;
      for (let i = 0; i < 位置.count; i++) {
        const v = new THREE.Vector3().fromBufferAttribute(位置, i).applyMatrix4(节.matrixWorld);
        点们.push(转(v));
      }
    });
    return 点们;
  };
  const 近 = {
    半宽: Math.max(Math.abs(包围.min.x - 中心.x), Math.abs(包围.max.x - 中心.x)) * 比例,
    顶外: 包围.max.y * 比例 - 包围.min.y * 比例,
    车长半: 尺寸.z * 比例 / 2
  };
  const 顶内点 = 节点点(节 => 节.name === 'InteriorCage').filter(p => Math.abs(p.x) < 0.8 && p.z > -0.6 && p.z < 0.8);
  近.顶内 = Math.max(...顶内点.map(p => p.y));
  const 地板点 = 节点点(节 => 节.name === 'InteriorFloormats').filter(p => p.z > 0.3);
  近.地板 = Math.max(...地板点.map(p => p.y));
  const 门槛点 = 节点点(节 => 节.name === 'mesh_85_1' || 节.name === 'mesh_88').filter(p => p.x > 0.84 && p.x < 1.08 && p.z > 0.25 && p.z < 0.45 && p.y > 0.2 && p.y < 0.6);
  近.门槛 = Math.max(...门槛点.map(p => p.y));
  const 仪表点 = 节点点(节 => 节.name === 'InteriorDashMid');
  近.仪表台z = Math.min(...仪表点.map(p => p.z));
  const 车门点 = 节点点(节 => 属组(节, 'BodyDoorLColor1'));
  const 门饰点 = 节点点(节 => /^InteriorDoorL0[2-6]$/.test(节.name));
  近.车门内沿x = Math.min(...门饰点.map(p => p.x));
  近.开口前z = Math.max(...车门点.map(p => p.z));
  近.开口后z = Math.min(...车门点.map(p => p.z));
  const 座垫点 = 节点点(节 => 节.name === 'InteriorSeatsColor1' || 节.name === 'InteriorSeatsColor2').filter(p => Math.abs(p.x) < 0.3 && p.z > 0.2 && p.z < 0.55 && p.y < 0.5);
  近.坐垫前z = Math.max(...座垫点.map(p => p.z));
  近.坐垫后z = Math.min(...座垫点.map(p => p.z));
  近.坐垫高 = Math.max(...座垫点.map(p => p.y));
  const 靠背点 = 节点点(节 => /^InteriorSeats/.test(节.name)).filter(p => Math.abs(p.x) < 0.15 && p.y > 0.45 && p.y < 1.25 && p.z > -0.2 && p.z < 0.2);
  const 靠背剖面 = (y) => {
    const 段 = 靠背点.filter(p => Math.abs(p.y - y) < 0.03);
    return 段.length ? Math.max(...段.map(p => p.z)) : null;
  };
  const 靠背低 = 靠背剖面(0.5);
  const 靠背高 = 靠背剖面(1.1);
  近.靠背后仰 = 靠背低 !== null && 靠背高 !== null ? Math.atan2(靠背低 - 靠背高, 1.1 - 0.5) : null;
  const 后座点 = 节点点(节 => /^InteriorSeats/.test(节.name)).filter(p => p.x > 0.2 && p.x < 0.85 && p.z > -0.5 && p.z < -0.15 && p.y < 0.36);
  近.后座侧移 = (Math.min(...后座点.map(p => p.x)) + Math.max(...后座点.map(p => p.x))) / 2;
  近.后座前z = Math.max(...后座点.map(p => p.z));
  近.后座后z = Math.min(...后座点.map(p => p.z));
  近.后座坐垫高 = Math.max(...后座点.filter(p => Math.abs(p.x - 近.后座侧移) < 0.12 && p.z > -0.47 && p.z < -0.4 && p.y < 0.4).map(p => p.y));
  const 后靠点 = 节点点(节 => /^InteriorSeats/.test(节.name)).filter(p => p.x > 0.35 && p.x < 0.65 && p.z > -0.85 && p.z < -0.4 && p.y > 0.45 && p.y < 1.25);
  const 后靠剖面 = (y) => {
    const 段 = 后靠点.filter(p => Math.abs(p.y - y) < 0.03);
    return 段.length ? Math.max(...段.map(p => p.z)) : null;
  };
  const 后靠低 = 后靠剖面(0.5);
  近.后座前后 = 后靠低 !== null ? (后靠低 + 近.后座前z) / 2 : null;
  const 后靠布点 = 节点点(节 => /^InteriorSeatsColor/.test(节.name)).filter(p => p.x > 0.35 && p.x < 0.65 && p.z > -0.85 && p.z < -0.4 && p.y > 0.45 && p.y < 1.25);
  const 后靠段们 = [];
  for (let y = 0.45; y < 1.25; y += 0.05) {
    const 段 = 后靠布点.filter(p => p.y >= y && p.y < y + 0.05);
    if (段.length) 后靠段们.push([y + 0.025, Math.max(...段.map(p => p.z))]);
  }
  const 后靠均y = 后靠段们.reduce((和, [y]) => 和 + y, 0) / 后靠段们.length;
  const 后靠均z = 后靠段们.reduce((和, [, z]) => 和 + z, 0) / 后靠段们.length;
  const 后靠协 = 后靠段们.reduce((和, [y, z]) => 和 + (y - 后靠均y) * (z - 后靠均z), 0);
  const 后靠方 = 后靠段们.reduce((和, [y]) => 和 + (y - 后靠均y) * (y - 后靠均y), 0);
  近.后座靠背后仰 = 后靠段们.length > 2 ? -Math.atan(后靠协 / 后靠方) : null;
  const 后排布点 = 节点点(节 => /^InteriorSeatsColor/.test(节.name)).filter(p => Math.abs(p.x) < 0.3 && p.z > -1.75 && p.z < -1.25 && p.y > 0.45 && p.y < 1.25);
  const 后排靠背 = [];
  for (let y = 0.45; y < 1.25; y += 0.05) {
    const 段 = 后排布点.filter(p => p.y >= y && p.y < y + 0.05);
    if (段.length) 后排靠背.push([y + 0.025, 四(Math.max(...段.map(p => p.z)))]);
  }
  汇总.后排靠背 = 后排靠背;
  const 轮点 = 节点点(节 => /^InteriorSteeringWheel0[1-4]$/.test(节.name));
  const 轮心 = new THREE.Vector3();
  for (const p of 轮点) 轮心.add(p);
  轮心.divideScalar(轮点.length);
  近.方向盘 = { x: 轮心.x, y: 轮心.y, z: 轮心.z, 半径米: Math.max(...轮点.map(p => Math.hypot(p.x - 轮心.x, p.y - 轮心.y, p.z - 轮心.z))) };
  const 油门点 = 节点点(节 => 节.name === 'InteriorPedalAccel');
  const 刹车点 = 节点点(节 => 节.name === 'InteriorPedalBrake');
  const 均值 = (点们) => { const 和 = new THREE.Vector3(); for (const p of 点们) 和.add(p); 和.divideScalar(点们.length); return [和.x, 和.y, 和.z]; };
  近.油门 = 均值(油门点);
  近.刹车 = 均值(刹车点);
  汇总.近景 = {
    半宽: 四(近.半宽), 顶内: 四(近.顶内), 顶外: 四(近.顶外), 地板: 四(近.地板), 门槛: 四(近.门槛),
    仪表台z: 四(近.仪表台z), 车门内沿x: 四(近.车门内沿x), 车长半: 四(近.车长半),
    开口前z: 四(近.开口前z), 开口后z: 四(近.开口后z), 坐垫前z: 四(近.坐垫前z), 坐垫后z: 四(近.坐垫后z), 坐垫高: 四(近.坐垫高),
    靠背后仰: 近.靠背后仰 === null ? null : 四(近.靠背后仰), 后座侧移: 四(近.后座侧移), 后座前后: 近.后座前后 === null ? null : 四(近.后座前后), 后座坐垫高: 四(近.后座坐垫高), 后座靠背后仰: 近.后座靠背后仰 === null ? null : 四(近.后座靠背后仰),
    方向盘: { x: 四(近.方向盘.x), y: 四(近.方向盘.y), z: 四(近.方向盘.z), 半径米: 四(近.方向盘.半径米) },
    油门: 近.油门.map(四), 刹车: 近.刹车.map(四)
  };
  const 锚 = 概念车锚点;
  const 近校验 = [
    ['车体半宽米', 锚.车体半宽米, 近.半宽, 0.02],
    ['车顶内饰高米', 锚.车顶内饰高米, 近.顶内, 0.02],
    ['车顶外沿高米', 锚.车顶外沿高米, 近.顶外, 0.02],
    ['地板高米', 锚.地板高米, 近.地板, 0.02],
    ['门槛高米', 锚.门槛高米, 近.门槛, 0.02],
    ['仪表台z', 锚.仪表台z, 近.仪表台z, 0.02],
    ['车门内沿x', 锚.车门内沿x, 近.车门内沿x, 0.02],
    ['车长半米', 锚.车长半米, 近.车长半, 0.02],
    ['车门.开口前z', 锚.车门.开口前z, 近.开口前z, 0.02],
    ['车门.开口后z', 锚.车门.开口后z, 近.开口后z, 0.02],
    ['座位.坐垫高米', 锚.座位.坐垫高米, 近.坐垫高, 0.03],
    ['座位.靠背后仰弧度', 锚.座位.靠背后仰弧度, 近.靠背后仰, 0.06],
    ['副驾.侧移米', 锚.副驾.侧移米, 近.后座侧移, 0.06],
    ['副驾.前后米', 锚.副驾.前后米, 近.后座前后, 0.06],
    ['副驾.坐垫高米', 锚.副驾.坐垫高米, 近.后座坐垫高, 0.03],
    ['副驾.靠背后仰弧度', 锚.副驾.靠背后仰弧度, 近.后座靠背后仰, 0.06],
    ['方向盘.x', 锚.方向盘.x, 近.方向盘.x, 0.02],
    ['方向盘.y', 锚.方向盘.y, 近.方向盘.y, 0.02],
    ['方向盘.z', 锚.方向盘.z, 近.方向盘.z, 0.02],
    ['方向盘.半径米', 锚.方向盘.半径米, 近.方向盘.半径米, 0.02],
    ['踏板.油门.x', 锚.踏板.油门[0], 近.油门[0], 0.03],
    ['踏板.油门.y', 锚.踏板.油门[1], 近.油门[1], 0.03],
    ['踏板.油门.z', 锚.踏板.油门[2], 近.油门[2], 0.03],
    ['踏板.刹车.x', 锚.踏板.刹车[0], 近.刹车[0], 0.03],
    ['踏板.刹车.y', 锚.踏板.刹车[1], 近.刹车[1], 0.03],
    ['踏板.刹车.z', 锚.踏板.刹车[2], 近.刹车[2], 0.03]
  ];
  for (const [名, 锚值, 量值, 容差] of 近校验) {
    if (量值 === null || !Number.isFinite(量值) || Math.abs(锚值 - 量值) > 容差) 违规.push(`锚点 ${名}=${锚值} 与近景量测 ${量值 === null ? 'null' : 四(量值)} 偏差超过 ${容差}`);
  }
  if (!(锚.座位.前后米 >= 近.坐垫后z && 锚.座位.前后米 <= 近.坐垫前z)) 违规.push(`座位.前后米 ${锚.座位.前后米} 不在近景前座坐垫 z ${四(近.坐垫后z)}..${四(近.坐垫前z)} 内`);
  if (!(锚.副驾.侧移米 >= 0.3 && 锚.副驾.侧移米 <= 0.81)) 违规.push(`副驾.侧移米 ${锚.副驾.侧移米} 不在近景后座 x 0.30..0.81 内`);
  if (!(锚.副驾.前后米 >= 近.后座后z && 锚.副驾.前后米 <= 近.后座前z)) 违规.push(`副驾.前后米 ${锚.副驾.前后米} 不在近景后座坐垫 z ${四(近.后座后z)}..${四(近.后座前z)} 内`);

  const 回退 = await 读('public/models/CarConcept-回退.glb');
  const 回退模型 = 回退.scene;
  回退模型.updateMatrixWorld(true);
  const 回退包围 = new THREE.Box3().setFromObject(回退模型);
  const 回退尺寸 = 回退包围.getSize(new THREE.Vector3());
  const 回退中心 = 回退包围.getCenter(new THREE.Vector3());
  const 回退比例 = 4.5 / 回退尺寸.z;
  汇总.回退 = { 半宽: 四(Math.max(Math.abs(回退包围.min.x - 回退中心.x), Math.abs(回退包围.max.x - 回退中心.x)) * 回退比例), 顶外: 四(回退尺寸.y * 回退比例), 车长半: 四(回退尺寸.z * 回退比例 / 2) };
  if (Math.abs(汇总.回退.半宽 - 锚.车体半宽米) > 0.03) 违规.push(`回退壳半宽 ${汇总.回退.半宽} 与锚点 ${锚.车体半宽米} 偏差过大`);
  if (Math.abs(汇总.回退.顶外 - 锚.车顶外沿高米) > 0.03) 违规.push(`回退壳顶外 ${汇总.回退.顶外} 与锚点 ${锚.车顶外沿高米} 偏差过大`);

  const 车 = {
    半宽: 锚.车体半宽米, 顶内: 锚.车顶内饰高米, 顶外: 锚.车顶外沿高米, 地板: 锚.地板高米, 门槛: 锚.门槛高米,
    门内: 锚.车门内沿x, 门后: 锚.车门.开口后z, 门前: 锚.车门.开口前z, 长: 锚.车长半米, 仪表z: 锚.仪表台z, 脚坑前z: 锚.踏板.油门[2] + 0.05, 顶余量: 0.02
  };
  const 车壳碰撞 = (p) => {
    const ax = Math.abs(p.x);
    if (ax > 车.半宽 || Math.abs(p.z) > 车.长 || p.y > 车.顶外 || p.y < 0) return null;
    if (ax < 车.门内) {
      if (p.y < 车.地板 - 0.015) return '低于地板';
      if (p.y > 车.顶内 - 车.顶余量) return '穿车顶';
      if (p.z > 车.仪表z && p.y > 0.60 && p.y < 1.03) return '穿仪表台';
      return null;
    }
    if (p.z >= 车.门后 && p.z <= 车.门前) {
      if (ax <= 1.10 && p.y < 车.门槛) return '车侧或门槛';
      return null;
    }
    if (p.z > 车.门前) return p.y < 1.05 ? '车侧或门槛' : null;
    return p.y < 1.30 ? '车侧或门槛' : null;
  };
  const 前座靠背 = [[0.46, 0.143], [0.50, 0.118], [0.52, 0.109], [0.54, 0.096], [0.56, 0.082], [0.58, 0.073], [0.60, 0.053], [0.62, 0.144], [0.64, 0.137], [0.66, 0.128], [0.70, 0.098], [0.76, 0.068], [0.78, 0.064], [0.80, 0.056], [0.82, 0.049], [0.84, 0.050], [0.96, 0.028], [0.98, 0.025], [1.04, 0.009], [1.12, -0.024], [1.22, -0.038]];
  const 后座靠背 = [[0.45, -0.50], [0.55, -0.58], [0.65, -0.64], [0.75, -0.70], [0.85, -0.73], [0.95, -0.76], [1.05, -0.79], [1.15, -0.81]];
  const 插值线 = (点, y) => {
    if (y <= 点[0][0]) return 点[0][1] + (点[0][0] - y) * 0.6;
    for (let i = 1; i < 点.length; i++) if (y <= 点[i][0]) { const a = 点[i - 1], b = 点[i]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); }
    return 点[点.length - 1][1];
  };

  const 向量 = new THREE.Vector3();
  for (const [名, 文件] of [['jason', 'public/models/Jason-回退.glb'], ['lucia', 'public/models/Lucia-回退.glb']]) {
    const gltf = await 读(文件);
    const 容器 = 准备人物模型(gltf.scene);
    const 动作表 = new Map();
    const mixer = new THREE.AnimationMixer(容器);
    追加程序化动作(动作表, 容器, 片段 => mixer.clipAction(片段));
    const 场景 = new THREE.Scene();
    场景.add(容器);
    const 网格们 = [];
    容器.traverse(节点 => { if (节点.isSkinnedMesh && 节点.visible && !/weapon/i.test(节点.name || '')) 网格们.push(节点); });
    const 摆 = (动作, 相位, 根位置, 朝向 = 0) => {
      容器.position.set(根位置[0], 根位置[1], 根位置[2]);
      容器.rotation.y = 朝向;
      for (const 项 of 动作表.values()) 项.stop();
      const 动 = 动作表.get(动作);
      动.reset();
      动.enabled = true;
      动.setEffectiveWeight(1);
      动.paused = true;
      动.time = 相位 * 动.getClip().duration;
      动.play();
      mixer.update(0);
      容器.updateMatrixWorld(true);
      for (const 网 of 网格们) 网.skeleton?.update();
    };
    const 扫 = (回调) => {
      for (const 网 of 网格们) {
        const 位置 = 网.geometry.attributes.position;
        const 步 = Math.max(1, Math.floor(位置.count / 2500));
        for (let i = 0; i < 位置.count; i += 步) {
          向量.fromBufferAttribute(位置, i);
          网.applyBoneTransform(i, 向量);
          向量.applyMatrix4(网.matrixWorld);
          if (Number.isFinite(向量.x) && Number.isFinite(向量.y) && Number.isFinite(向量.z)) 回调(向量);
        }
      }
    };
    const 骨 = (骨名) => { const 节 = 容器.getObjectByName(骨名); return 节 ? 节.getWorldPosition(new THREE.Vector3()) : null; };
    const 记录 = { 站立髋高: 容器.userData.站立髋高, 鞋底高: 容器.userData.鞋底高, 比例: 容器.userData.比例, 动作: {}, 坐姿: {}, 上车: {}, 下车: {} };

    for (const 动作 of ['idle', 'walk', 'run', 'sprint', 'jump', 'crouch', 'death', 'meleeLeft', 'meleeRight', 'meleeKick', 'draggedOut']) {
      let 最低 = Infinity;
      for (let i = 0; i <= 24; i++) {
        摆(动作, i / 24, [0, 0, 0]);
        扫(p => { if (p.y < 最低) 最低 = p.y; });
      }
      记录.动作[动作] = 四(最低);
      const 下限 = 动作 === 'death' ? -0.03 : 动作 === 'jump' ? -0.02 : -0.015;
      if (最低 < 下限) 违规.push(`${名}/${动作} 脚底 ${四(最低)} < ${下限}`);
      if (动作 === 'crouch' && 最低 > 0.03) 违规.push(`${名}/${动作} 悬空 ${四(最低)}`);
    }

    for (const [动作, 座, 靠背, 是驾驶, 座位名] of [['vehicleDrive', 锚.座位, 前座靠背, true, 'driver'], ['vehiclePassenger', 锚.副驾, 后座靠背, false, 'passenger'], ['vehiclePassenger', 锚.左座, 后座靠背, false, 'left'], ['vehiclePassenger', 锚.后排中座, 后排靠背, false, 'rear']]) {
      let 最低 = Infinity, 最高 = -Infinity, 臀最低 = Infinity, 背穿 = 0, 脚z最大 = -Infinity, 侧最大 = -Infinity;
      for (let i = 0; i <= 24; i++) {
        摆(动作, i / 24, [座.侧移米, 0, 座.前后米]);
        扫(p => {
          if (p.y < 最低) 最低 = p.y;
          if (p.y > 最高) 最高 = p.y;
          if (Math.abs(p.x - 座.侧移米) < 0.3 && p.z > 座.前后米 - 0.25 && p.z < 座.前后米 + 0.35 && p.y < 臀最低) 臀最低 = p.y;
          if (Math.abs(p.x - 座.侧移米) < 0.25 && p.y > 0.45 && p.y < 1.25) {
            const 前 = 插值线(靠背, p.y);
            if (p.z < 前) 背穿 = Math.max(背穿, 前 - p.z);
          }
          if (p.y < 0.45) 脚z最大 = Math.max(脚z最大, p.z);
          if (Math.abs(p.x) > 侧最大) 侧最大 = Math.abs(p.x);
          const 错 = 车壳碰撞(p);
          if (错) 违规.push(`${名}/${动作}/${i} ${错} (${四(p.x)},${四(p.y)},${四(p.z)})`);
        });
      }
      const 手距 = 是驾驶 ? Math.max(...[骨('Hand_L'), 骨('Hand_R')].map(h => h ? Math.hypot(h.x - 锚.方向盘.x, h.y - 锚.方向盘.y, h.z - 锚.方向盘.z) : 9)) : null;
      记录.坐姿[座位名] = { 最低: 四(最低), 最高: 四(最高), 臀最低: 四(臀最低), 背穿: 四(背穿), 脚z最大: 四(脚z最大), 侧最大: 四(侧最大), 手距轮心: 手距 === null ? null : 四(手距) };
      if (最低 < 车.地板 - 0.015) 违规.push(`${名}/${动作}/${座位名} 脚底 ${四(最低)} 低于地板`);
      if (最高 > 车.顶内 - 0.05) 违规.push(`${名}/${动作}/${座位名} 头顶 ${四(最高)} 超过顶内-0.05 ${四(车.顶内 - 0.05)}`);
      if (Math.abs(臀最低 - 座.坐垫高米) > 0.05) 违规.push(`${名}/${动作}/${座位名} 臀底 ${四(臀最低)} 未贴坐垫 ${座.坐垫高米}`);
      if (背穿 > 0.012) 违规.push(`${名}/${动作}/${座位名} 背穿靠背 ${四(背穿)}`);
      if (脚z最大 > 车.脚坑前z) 违规.push(`${名}/${动作}/${座位名} 脚越过仪表台 z=${四(脚z最大)}`);
      if (!是驾驶 && 侧最大 >= 车.门内) 违规.push(`${名}/${动作}/${座位名} 越车门内沿 x=${四(侧最大)}`);
      if (是驾驶 && 手距 !== null && 手距 > 锚.方向盘.半径米 + 0.06) 违规.push(`${名}/${动作}/${座位名} 手离方向盘 ${四(手距)} 超过半径+0.06`);
    }

    for (const 座位 of ['driver', 'passenger', 'left', 'rear']) {
      const 座 = 锚.座位表[座位];
      for (const 类型 of ['上车', '下车']) {
        const 动作 = 类型 === '上车' ? 'enterVehicle' : 'exitVehicle';
        let 车内最高 = -Infinity, 门外最低 = Infinity, 车内最低 = Infinity;
        for (let 毫秒 = 0; 毫秒 <= 1200; 毫秒 += 50) {
          const 进度 = 上下车进度(类型, 毫秒, { 站立髋高米: 记录.站立髋高, 座位 });
          摆(动作, 毫秒 / 1200, [进度.侧移米, 进度.高度米, 进度.前后米]);
          const 允许侧宽 = Math.abs(座.侧移米) + 0.34;
         扫(p => {
            const 错 = Math.abs(p.x) <= 允许侧宽 && p.z > 车.门后 && p.z < 车.门前 ? null : 车壳碰撞(p);
            if (错) 违规.push(`${名}/${类型}/${座位}/${毫秒}ms ${错} (${四(p.x)},${四(p.y)},${四(p.z)})`);
            if (Math.abs(p.x) < 车.门内 && p.y > 车内最高) 车内最高 = p.y;
            if (Math.abs(p.x) < 车.门内 && p.y < 车内最低) 车内最低 = p.y;
            if (Math.abs(进度.侧移米) > 车.半宽 && p.y < 门外最低) 门外最低 = p.y;
          });
        }
        记录[`${类型}.${座位}`] = { 车内最高: 四(车内最高), 车内最低: 四(车内最低), 门外最低: 四(门外最低) };
        if (车内最高 > 车.顶内 - 车.顶余量) 违规.push(`${名}/${类型}/${座位} 车内头顶 ${四(车内最高)} 穿顶`);
        if (门外最低 < -0.015) 违规.push(`${名}/${类型}/${座位} 门外脚底 ${四(门外最低)} 陷地`);
        if (座.侧移米 < 0 && 门外最低 === Infinity) 违规.push(`${名}/${类型}/${座位} 左座未走到左侧门外`);
      }
    }
    汇总.角色[名] = 记录;
  }

  const { 行人骨架, 行人骨骼表, 被拽骨盆高, 行人鞋底最低, 登记司机姿态, 清空司机姿态, 司机姿态挂点 } = await import('../client/world/js/行人.js');
  const 司机骨架 = new 行人骨架({ seed: 5, female: false, scale: 0.98, girth: 1.03, hair: 0.12, armSwing: 1, stride: 1 });
  const 司机骨 = 行人骨骼表;
  const 司机骨底 = () => Math.min(...[司机骨.FOOT_L, 司机骨.FOOT_R, 司机骨.TOE_L, 司机骨.TOE_R].map(b => 司机骨架.骨世界位置(b).y)) - 0.08 * 司机骨架.s;
  let 被拽骨最低 = Infinity, 被拽鞋最低 = Infinity, 被拽最低相位 = 0;
  for (let i = 0; i <= 48; i++) {
    const 相位 = i / 48;
    司机骨架.摆姿('draggedOut', 相位, { x: 0, z: 0, 朝向: 0 }, 被拽骨盆高(相位) * 司机骨架.s);
    const 骨低 = 司机骨底();
    const 鞋低 = 行人鞋底最低(司机骨架);
    if (骨低 < 被拽骨最低) { 被拽骨最低 = 骨低; 被拽最低相位 = 相位; }
    if (鞋低 < 被拽鞋最低) 被拽鞋最低 = 鞋低;
  }
  if (被拽骨最低 < -0.02) 违规.push(`行人/draggedOut/${四(被拽最低相位)} 骨架脚底 ${四(被拽骨最低)} < -0.02`);
  if (被拽鞋最低 < -0.02) 违规.push(`行人/draggedOut 鞋底 ${四(被拽鞋最低)} < -0.02`);
  清空司机姿态();
  const 司机id = '穿模门禁-司机';
  const 司机时长 = 600;
  const 司机关键骨 = [司机骨.HEAD, 司机骨.PELVIS, 司机骨.FOOT_L, 司机骨.FOOT_R, 司机骨.TOE_L, 司机骨.TOE_R];
  const 取司机骨 = () => 司机关键骨.map(b => 司机骨架.骨世界位置(b));
  const 摆司机帧 = (已过, 期望阶段) => {
    for (let 次 = 0; 次 < 5; 次++) {
      const 起手 = performance.now() - 已过;
      const 条目 = 登记司机姿态({ 目标id: 司机id, 片段: 'draggedOut', 起手毫秒: 起手, 时长毫秒: 司机时长, 起点: { x: 0.36, z: -0.52 }, 落点: { x: 1.6, z: 0.9 } });
      if (!条目) continue;
      if (司机骨架.应用司机姿态({ 目标id: 司机id }) && 司机姿态挂点.阶段 === 期望阶段) return 取司机骨();
    }
    return null;
  };
  const 被拽末帧 = 摆司机帧(司机时长 - 1, '被拽出');
  if (!被拽末帧) 违规.push('行人/被拽末帧 未由姿态通道接管');
  const 起身首帧 = 摆司机帧(司机时长 + 1, '起身');
  if (!起身首帧) 违规.push('行人/起身首帧 未由姿态通道接管');
  const 起身跳变 = 被拽末帧 && 起身首帧 ? Math.max(...被拽末帧.map((p, i) => Math.hypot(p.x - 起身首帧[i].x, p.y - 起身首帧[i].y, p.z - 起身首帧[i].z))) : Infinity;
  if (起身跳变 > 0.05) 违规.push(`行人/起身首帧 与被拽末帧跳变 ${四(起身跳变)} > 0.05`);
  let 起身鞋最低 = Infinity, 起身最低毫秒 = 0;
  for (let 毫秒 = 0; 毫秒 <= 2600; 毫秒 += 50) {
    const 帧 = 摆司机帧(司机时长 + 1 + 毫秒, '起身');
    if (!帧) { 违规.push(`行人/起身/${毫秒}ms 未由姿态通道接管`); continue; }
    const 鞋低 = 行人鞋底最低(司机骨架);
    if (鞋低 < 起身鞋最低) { 起身鞋最低 = 鞋低; 起身最低毫秒 = 毫秒; }
  }
  if (起身鞋最低 < -0.02) 违规.push(`行人/起身/${起身最低毫秒}ms 鞋底 ${四(起身鞋最低)} < -0.02`);
  清空司机姿态();
  汇总.行人 = { 被拽骨最低: 四(被拽骨最低), 被拽鞋最低: 四(被拽鞋最低), 起身跳变: 四(起身跳变), 起身鞋最低: 四(起身鞋最低) };

  console.log(JSON.stringify({ 汇总, 违规 }, null, 1));
  if (违规.length) {
    console.error(`穿模门禁 L2 失败：${违规.length} 项`);
    return 1;
  }
  console.log('穿模门禁 L2 通过');
  return 0;
}

const 一层 = 跑一层();
if (一层 !== 0) process.exit(一层);
const 二层 = await 跑二层();
process.exit(二层);
