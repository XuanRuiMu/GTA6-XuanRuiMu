import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, weld, quantize, dequantize, prune, simplify, resample, textureCompress, meshopt, draco } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
import draco3d from 'draco3d';
import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const 项目根 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const 配置 = Object.freeze({
  模型目录: 'public/models',
  服务目录: 'models',
  原件目录: '临时文件/模型原件',
  解码器目录: 'public/models/decoders',
  清单文件: 'public/models/模型清单.json',
  试运行目录: '临时文件/模型脚本/试运行',
  纹理格式: 'webp',
  纹理插值: 'lanczos3',
  顶点量化位: { 位置: 14, 法线: 10, 纹理: 12, 权重: 12 },
  预算字节: 12 * 1024 * 1024,
  单档预算字节: Object.freeze({ 近景: 3 * 1024 * 1024, 中景: 1.5 * 1024 * 1024, 回退: 2 * 1024 * 1024 }),
  中景顶点上限比: 0.5,
  清单版本: 1,
  解码器文件: ['draco_decoder.wasm', 'draco_wasm_wrapper.js', 'meshopt_decoder.mjs']
});

const 档位定义 = Object.freeze([
  Object.freeze({ 键: '近景', 后缀: '', 编码: 'draco', 简化比: 1, 简化误差: 0, 纹理长边: 1024, 纹理质量: 80, 纹理格式: 'webp' }),
  Object.freeze({ 键: '中景', 后缀: '-中景', 编码: 'meshopt', 简化比: 0.2, 简化误差: 0.01, 纹理长边: 512, 纹理质量: 74, 纹理格式: 'webp' }),
  Object.freeze({ 键: '回退', 后缀: '-回退', 编码: '无', 简化比: 0.05, 简化误差: 0.02, 纹理长边: 256, 纹理质量: 78, 纹理格式: 'png' })
]);

const 模型定义 = Object.freeze([
  Object.freeze({ 键: 'CarConcept', 用途: '载具' }),
  Object.freeze({ 键: 'Jason', 用途: '主角' }),
  Object.freeze({ 键: 'Lucia', 用途: '主角' }),
  Object.freeze({ 键: 'CasualMan', 用途: '人群' }),
  Object.freeze({ 键: 'CasualWoman', 用途: '人群' })
]);

const 试运行 = process.argv.includes('--试运行');
const 校验 = process.argv.includes('--校验');

function 绝对(相对) {
  return path.join(项目根, 相对);
}

function 哈希(字节) {
  return createHash('sha256').update(字节).digest('hex');
}

function 取文件哈希(路径) {
  return 哈希(readFileSync(路径));
}

async function 建编码器() {
  await MeshoptEncoder.ready;
  await MeshoptDecoder.ready;
  await MeshoptSimplifier.ready;
  return new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({
      'meshopt.encoder': MeshoptEncoder,
      'draco3d.encoder': await draco3d.createEncoderModule(),
      'draco3d.decoder': await draco3d.createDecoderModule(),
      'meshopt.decoder': MeshoptDecoder
    });
}

function 换变换(矩阵, x, y, z) {
  return [
    矩阵[0] * x + 矩阵[4] * y + 矩阵[8] * z + 矩阵[12],
    矩阵[1] * x + 矩阵[5] * y + 矩阵[9] * z + 矩阵[13],
    矩阵[2] * x + 矩阵[6] * y + 矩阵[10] * z + 矩阵[14]
  ];
}

function 取统计(doc) {
  const 根 = doc.getRoot();
  let 顶点 = 0;
  let 三角 = 0;
  let 有蒙皮 = false;
  let 最低 = [Infinity, Infinity, Infinity];
  let 最高 = [-Infinity, -Infinity, -Infinity];
  for (const 节点 of 根.listNodes()) {
    const 网格 = 节点.getMesh();
    if (!网格) continue;
    const 矩阵 = 节点.getWorldMatrix();
    const 蒙皮 = Boolean(节点.getSkin());
    if (蒙皮) 有蒙皮 = true;
    for (const 图元 of 网格.listPrimitives()) {
      const 位置 = 图元.getAttribute('POSITION');
      if (!位置) continue;
      顶点 += 位置.getCount();
      const 索引 = 图元.getIndices();
      三角 += (索引 ? 索引.getCount() : 位置.getCount()) / 3;
      if (蒙皮) continue;
      const 数组 = 位置.getArray();
      for (let 下标 = 0; 下标 + 2 < 数组.length; 下标 += 3) {
        const 点 = 换变换(矩阵, 数组[下标], 数组[下标 + 1], 数组[下标 + 2]);
        for (let 轴 = 0; 轴 < 3; 轴++) {
          const 值 = 点[轴];
          if (!Number.isFinite(值)) continue;
          if (值 < 最低[轴]) 最低[轴] = 值;
          if (值 > 最高[轴]) 最高[轴] = 值;
        }
      }
    }
  }
  let 骨骼数 = 0;
  for (const 皮肤 of 根.listSkins()) 骨骼数 += 皮肤.listJoints().length;
  let 动画时长 = 0;
  let 关键帧 = 0;
  for (const 动画 of 根.listAnimations()) {
    for (const 通道 of 动画.listChannels()) {
      const 采样 = 通道.getSampler();
      const 时间 = 采样?.getInput();
      if (!时间) continue;
      关键帧 += 时间.getCount();
      const 数组 = 时间.getArray();
      动画时长 = Math.max(动画时长, 数组[数组.length - 1] ?? 0);
    }
  }
  const 尺寸 = [0, 1, 2].map(轴 => {
    if (!Number.isFinite(最低[轴]) || !Number.isFinite(最高[轴])) return 0;
    return +(最高[轴] - 最低[轴]).toFixed(4);
  });
  return {
    顶点: Math.round(顶点),
    三角: Math.round(三角),
    骨骼数,
    动画数: 根.listAnimations().length,
    动画时长: +动画时长.toFixed(3),
    关键帧,
    材质数: 根.listMaterials().length,
    纹理数: 根.listTextures().length,
    蒙皮: 有蒙皮,
    包围盒: 有蒙皮 ? null : { 宽: 尺寸[0], 高: 尺寸[1], 深: 尺寸[2] }
  };
}

function 备份原件() {
  const 目录 = 绝对(配置.原件目录);
  mkdirSync(目录, { recursive: true });
  const 记录 = [];
  for (const 模型 of 模型定义) {
    const 源 = 绝对(path.join(配置.模型目录, `${模型.键}.glb`));
    const 备份 = path.join(目录, `${模型.键}.glb`);
    if (!existsSync(备份)) {
      if (!existsSync(源)) throw new Error(`原件缺失:${模型.键}`);
      copyFileSync(源, 备份);
      记录.push(`备份 ${模型.键}.glb`);
    }
    校验原件(备份, 模型.键);
  }
  return 记录;
}

function 校验原件(备份, 键) {
  const 字节 = readFileSync(备份);
  const 魔数 = 字节.subarray(0, 4).toString('ascii');
  const 版本 = 字节.readUInt32LE(4);
  const 声明长度 = 字节.readUInt32LE(8);
  if (魔数 !== 'glTF' || 版本 !== 2 || 声明长度 !== 字节.length) throw new Error(`原件不合法:${键}`);
}

function 合并重复皮肤(doc) {
  const 代表 = new Map();
  for (const 节点 of doc.getRoot().listNodes()) {
    const 皮肤 = 节点.getSkin();
    if (!皮肤) continue;
    const 签名 = 皮肤.listJoints().map(骨 => 骨.getName()).join('|');
    const 已有 = 代表.get(签名);
    if (!已有) {
      代表.set(签名, 皮肤);
      continue;
    }
    节点.setSkin(已有);
  }
  return 代表.size;
}

async function 编码档位(io, 原件路径, 档位) {
  const doc = await io.read(原件路径);
  const 有蒙皮 = doc.getRoot().listSkins().length > 0;
  const 步骤 = [prune(), dedup(), weld(), resample()];
  if (档位.简化比 < 1) 步骤.push(simplify({ simplifier: MeshoptSimplifier, ratio: 档位.简化比, error: 档位.简化误差, lockBorder: false }));
  if (!有蒙皮) 步骤.push(quantize({
    quantizePosition: 配置.顶点量化位.位置,
    quantizeNormal: 配置.顶点量化位.法线,
    quantizeTexcoord: 配置.顶点量化位.纹理,
    quantizeWeight: 配置.顶点量化位.权重
  }));
  步骤.push(textureCompress({ targetFormat: 档位.纹理格式, encoder: sharp, quality: 档位.纹理质量, resize: [档位.纹理长边, 档位.纹理长边], filter: 配置.纹理插值 }));
  if (档位.编码 === 'draco') 步骤.push(draco({ method: 'edgebreaker' }));
  if (档位.编码 === 'meshopt') 步骤.push(meshopt({ encoder: MeshoptEncoder, level: 'high' }));
  await doc.transform(...步骤);
  合并重复皮肤(doc);
  await doc.transform(prune());
  const 字节 = Buffer.from(await io.writeBinary(doc));
  const 回读 = await io.readBinary(字节);
  await 回读.transform(dequantize());
  const 统计 = 取统计(回读);
  return { 字节, 统计 };
}

function 写文件(路径, 字节) {
  const 旧 = existsSync(路径) ? readFileSync(路径) : null;
  if (旧 && 旧.equals(字节)) return false;
  mkdirSync(path.dirname(路径), { recursive: true });
  writeFileSync(路径, 字节);
  return true;
}

async function 主流程() {
  const io = await 建编码器();
  const 备份记录 = 备份原件();
  const 输出目录 = 试运行 ? 绝对(配置.试运行目录) : 绝对(配置.模型目录);
  const 模型结果 = [];
  const 哈希表 = {};
  let 总字节 = 0;
  let 原始总字节 = 0;
  for (const 模型 of 模型定义) {
    const 原件 = path.join(绝对(配置.原件目录), `${模型.键}.glb`);
    const 原件字节 = readFileSync(原件);
    原始总字节 += 原件字节.length;
    const 原始统计 = 取统计(await io.read(原件));
    const 档结果 = {};
    for (const 档位 of 档位定义) {
      const { 字节, 统计 } = await 编码档位(io, 原件, 档位);
      const 文件 = `${模型.键}${档位.后缀}.glb`;
      const 目标 = path.join(输出目录, 文件);
      const 改变 = 试运行 || 校验 ? false : 写文件(目标, 字节);
      const 现哈希 = 哈希(字节);
      哈希表[文件] = 现哈希;
      if (!试运行) {
        const 已知 = existsSync(目标) ? 取文件哈希(目标) : '';
        if (校验 && 已知 !== 现哈希) throw new Error(`幂等失败:${文件}`);
      }
      if (!试运行) 总字节 += 字节.length;
      档结果[档位.键] = {
        文件,
        字节: 字节.length,
        sha256: 现哈希,
        编码: 档位.编码,
        纹理格式: 档位.纹理格式,
        简化比: 档位.简化比,
        纹理长边: 档位.纹理长边,
        ...统计,
        变更: 改变
      };
    }
    模型结果.push({
      键: 模型.键,
      用途: 模型.用途,
      原始: {
        文件: `${模型.键}.glb`,
        字节: 原件字节.length,
        sha256: 哈希(原件字节),
        ...原始统计
      },
      档: 档结果
    });
  }
  for (const 模型 of 模型结果) {
    for (const 档位 of 档位定义) {
      const 项 = 模型.档[档位.键];
      const 上限 = 配置.单档预算字节[档位.键];
      if (项.字节 > 上限) throw new Error(`单档超预算:${项.文件} ${项.字节}>${上限}`);
    }
    if (模型.档.中景.顶点 > 模型.档.近景.顶点 * 配置.中景顶点上限比) throw new Error(`中景顶点未降够:${模型.键}`);
  }
  const 清单 = {
    版本: 配置.清单版本,
    预算字节: 配置.预算字节,
    单档预算字节: 配置.单档预算字节,
    中景顶点上限比: 配置.中景顶点上限比,
    解码器文件: 配置.解码器文件,
    模型目录: 配置.服务目录,
    解码器目录: `${配置.服务目录}/decoders/`,
    纹理格式: 配置.纹理格式,
    档位表: 档位定义.map(档位 => ({ 键: 档位.键, 后缀: 档位.后缀, 编码: 档位.编码, 纹理格式: 档位.纹理格式 })),
    近景编码: 档位定义[0].编码,
    回退编码: 档位定义[2].编码,
    模型: 模型结果
  };
  if (试运行) {
    const 报告 = Object.entries(哈希表).map(([文件, 值]) => `${文件} ${值}`).join('\n');
    mkdirSync(绝对(配置.试运行目录), { recursive: true });
    writeFileSync(path.join(绝对(配置.试运行目录), '哈希.txt'), `${报告}\n`);
    console.log(报告);
    console.log(`试运行完成 ${模型定义.length} 个模型 × ${档位定义.length} 档`);
    return;
  }
  for (const 文件 of 配置.解码器文件) {
    if (!existsSync(path.join(绝对(配置.解码器目录), 文件))) throw new Error(`解码器缺失:${文件}`);
  }
  if (总字节 > 配置.预算字节) throw new Error(`超预算:${总字节}>${配置.预算字节}`);
  if (!校验) 写文件(绝对(配置.清单文件), Buffer.from(`${JSON.stringify(清单, null, 2)}\n`));
  const 行 = 模型结果.map(模型 => {
    const 近 = 模型.档.近景;
    const 中 = 模型.档.中景;
    const 回 = 模型.档.回退;
    return `${模型.键} 原始 ${(模型.原始.字节 / 1048576).toFixed(2)}MB → 近 ${(近.字节 / 1048576).toFixed(2)}MB 中 ${(中.字节 / 1048576).toFixed(2)}MB 回 ${(回.字节 / 1048576).toFixed(2)}MB | 顶点 ${模型.原始.顶点}→${近.顶点}/${中.顶点}/${回.顶点} | 骨骼 ${模型.原始.骨骼数} | 动画 ${模型.原始.动画时长}s`;
  });
  console.log(备份记录.join('\n'));
  console.log(行.join('\n'));
  console.log(`总计 ${(总字节 / 1048576).toFixed(2)}MB / 预算 ${(配置.预算字节 / 1048576).toFixed(2)}MB（原始 ${(原始总字节 / 1048576).toFixed(2)}MB，降幅 ${(100 * (1 - 总字节 / 原始总字节)).toFixed(1)}%）`);
  if (校验) console.log('幂等校验通过');
}

await 主流程();
