import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const 项目根 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const 清单路径 = path.join(项目根, 'public/models/模型清单.json');
const 清单 = JSON.parse(readFileSync(清单路径, 'utf8'));
const 模型目录 = path.join(项目根, 'public', 清单.模型目录);
const 解码器目录 = path.join(项目根, 'public', 清单.解码器目录);
const 原件目录 = path.join(项目根, '临时文件/模型原件');
const 档位表 = 清单.档位表 as Array<{ 键: string; 后缀: string; 编码: string }>;
const 后缀表 = Object.fromEntries(档位表.map(项 => [项.键, 项.后缀])) as Record<string, string>;
const 档位键表 = 档位表.map(项 => 项.键);

type 档项 = { 文件: string; 字节: number; sha256: string; 编码: string; 顶点: number; 三角: number; 骨骼数: number; 动画时长: number; 关键帧: number; 材质数: number; 纹理数: number; 蒙皮: boolean; 包围盒: { 宽: number; 高: number; 深: number } | null };
type 模型项 = { 键: string; 用途: string; 原始: 档项; 档: Record<string, 档项> };
const 模型表 = 清单.模型 as 模型项[];

const 哈希 = (字节: Uint8Array): string => createHash('sha256').update(字节).digest('hex');
const 静默记录 = { warn() {} } as unknown as Console;

function 解析GLB(路径: string) {
  const 字节 = readFileSync(路径);
  const 魔数 = 字节.subarray(0, 4).toString('ascii');
  const 版本 = 字节.readUInt32LE(4);
  const 声明长度 = 字节.readUInt32LE(8);
  const 区块长度 = 字节.readUInt32LE(12);
  const 区块类型 = 字节.toString('ascii', 16, 20);
  const 文档 = JSON.parse(字节.subarray(20, 20 + 区块长度).toString('utf8'));
  return { 字节, 魔数, 版本, 声明长度, 区块类型, 文档 };
}

function 全部GLB(目录: string): string[] {
  const 结果: string[] = [];
  for (const 名 of readdirSync(目录, { withFileTypes: true })) {
    const 全 = path.join(目录, 名.name);
    if (名.isDirectory()) 结果.push(...全部GLB(全));
    else if (名.name.toLowerCase().endsWith('.glb')) 结果.push(全);
  }
  return 结果;
}

test('模型体积_清单字段齐全且档位后缀统一', () => {
  assert.equal(清单.版本, 1);
  assert.ok(清单.预算字节 > 0);
  assert.ok(清单.中景顶点上限比 > 0 && 清单.中景顶点上限比 < 1);
  assert.deepEqual(档位键表, ['近景', '中景', '回退']);
  assert.deepEqual(档位表.map(项 => 项.后缀), ['', '-中景', '-回退']);
  assert.equal(清单.回退编码, '无');
  assert.notEqual(清单.近景编码, '无');
  assert.equal(模型表.length, 5);
  for (const 模型 of 模型表) {
    assert.deepEqual(Object.keys(模型.档).sort(), [...档位键表].sort(), 模型.键);
    assert.ok(['载具', '主角', '人群'].includes(模型.用途), 模型.键);
  }
});

test('模型体积_每个模型三档文件存在且与清单字节一致', () => {
  for (const 模型 of 模型表) {
    for (const 档 of 档位键表) {
      const 项 = 模型.档[档];
      const 路径 = path.join(模型目录, 项.文件);
      assert.equal(existsSync(路径), true, 项.文件);
      assert.equal(statSync(路径).size, 项.字节, 项.文件);
      assert.ok(项.字节 <= 清单.单档预算字节[档 as keyof typeof 清单.单档预算字节], `${项.文件} 超单档预算`);
    }
  }
});

test('模型体积_文件名按档位后缀成对出现', () => {
  for (const 模型 of 模型表) {
    for (const 档 of 档位键表) {
      assert.equal(模型.档[档].文件, `${模型.键}${后缀表[档]}.glb`, 模型.键);
    }
    for (const 档 of 档位键表.slice(1)) {
      assert.equal(existsSync(path.join(模型目录, `${模型.键}${后缀表[档]}.glb`)), true, `${模型.键} 缺 ${档}`);
    }
  }
});

test('模型体积_GLB头部合法且长度与文件一致', () => {
  for (const 文件 of 全部GLB(模型目录)) {
    const { 字节, 魔数, 版本, 声明长度, 区块类型 } = 解析GLB(文件);
    assert.equal(魔数, 'glTF', 文件);
    assert.equal(版本, 2, 文件);
    assert.equal(声明长度, 字节.length, 文件);
    assert.equal(区块类型, 'JSON', 文件);
  }
});

test('模型体积_压缩后总字节不超过预算', () => {
  const 总字节 = 全部GLB(模型目录).reduce((和, 文件) => 和 + statSync(文件).size, 0);
  assert.ok(总字节 <= 清单.预算字节, `总字节 ${总字节} 超预算 ${清单.预算字节}`);
  const 清单字节 = 模型表.reduce((和, 模型) => 和 + 档位键表.reduce((份, 档) => 份 + 模型.档[档].字节, 0), 0);
  assert.equal(清单字节, 总字节);
});

test('模型体积_近景用压缩编码回退用未压缩编码', () => {
  for (const 模型 of 模型表) {
    const 近 = 解析GLB(path.join(模型目录, 模型.档.近景.文件)).文档;
    const 回 = 解析GLB(path.join(模型目录, 模型.档.回退.文件)).文档;
    const 近扩展 = (近.extensionsUsed ?? []) as string[];
    const 回扩展 = (回.extensionsUsed ?? []) as string[];
    const 近压缩 = 近扩展.includes('KHR_draco_mesh_compression') || 近扩展.includes('EXT_meshopt_compression');
    assert.ok(近压缩, `${模型.键} 近景未压缩`);
    assert.equal(回扩展.includes('KHR_draco_mesh_compression'), false, `${模型.键} 回退仍压缩`);
    assert.equal(回扩展.includes('EXT_meshopt_compression'), false, `${模型.键} 回退仍压meshopt`);
    const 蒙皮 = Boolean(模型.档.近景.蒙皮);
    if (蒙皮) assert.equal(回扩展.includes('KHR_mesh_quantization'), false, `${模型.键} 蒙皮模型回退仍量化`);
    else assert.equal(回扩展.includes('KHR_mesh_quantization'), true, `${模型.键} 回退未量化`);
  }
});

test('模型体积_近中景纹理转WebP回退保留PNG兜底', () => {
  for (const 模型 of 模型表) {
    for (const 档 of ['近景', '中景']) {
      const 文档 = 解析GLB(path.join(模型目录, 模型.档[档].文件)).文档;
      const 图片 = (文档.images ?? []) as Array<{ mimeType?: string }>;
      assert.ok(图片.length > 0, `${模型.键} ${档}`);
      for (const 图 of 图片) assert.equal(图.mimeType, 'image/webp', `${模型.键} ${档} 纹理未转 WebP`);
      assert.ok(((文档.extensionsUsed ?? []) as string[]).includes('EXT_texture_webp'), `${模型.键} ${档}`);
    }
    const 回 = 解析GLB(path.join(模型目录, 模型.档.回退.文件)).文档;
    for (const 图 of (回.images ?? []) as Array<{ mimeType?: string }>) assert.equal(图.mimeType, 'image/png', `${模型.键} 回退应为 PNG`);
    assert.equal(((回.extensionsUsed ?? []) as string[]).includes('EXT_texture_webp'), false, `${模型.键} 回退不应依赖 WebP`);
  }
});

test('模型体积_中景顶点比近景低至少一半', () => {
  for (const 模型 of 模型表) {
    const 近 = 模型.档.近景.顶点;
    const 中 = 模型.档.中景.顶点;
    assert.ok(中 <= 近 * 清单.中景顶点上限比, `${模型.键} 中景 ${中} / 近景 ${近}`);
    assert.ok(近 < 模型.原始.顶点 * 1.2, `${模型.键} 近景顶点异常膨胀`);
  }
});

test('模型体积_骨骼与动画在压缩后保留', () => {
  for (const 模型 of 模型表) {
    for (const 档 of 档位键表) {
      const 项 = 模型.档[档];
      assert.equal(项.骨骼数, 模型.原始.骨骼数, `${模型.键} ${档} 骨骼数`);
      assert.equal(项.动画时长, 模型.原始.动画时长, `${模型.键} ${档} 动画时长`);
    }
  }
});

test('模型体积_静态模型包围盒在简化后保持不变', () => {
  const 静态 = 模型表.filter(模型 => 模型.原始.蒙皮 === false);
  assert.ok(静态.length > 0);
  for (const 模型 of 静态) {
    assert.ok(模型.原始.包围盒);
    for (const 档 of 档位键表) {
      const 项 = 模型.档[档];
      assert.ok(项.包围盒, `${模型.键} ${档} 缺包围盒`);
      for (const 轴 of ['宽', '高', '深'] as const) {
        const 原: number = 模型.原始.包围盒![轴];
        const 现: number = 项.包围盒![轴];
        assert.ok(现 <= 原 * 1.05 && 现 >= 原 * 0.95, `${模型.键} ${档} ${轴} ${现}/${原}`);
      }
    }
  }
});

test('模型体积_蒙皮模型三角面与骨骼未被破坏', () => {
  const 蒙皮 = 模型表.filter(模型 => 模型.原始.蒙皮 === true);
  assert.ok(蒙皮.length >= 4);
  for (const 模型 of 蒙皮) {
    assert.equal(模型.原始.包围盒, null);
    assert.ok(模型.档.近景.三角 >= 模型.原始.三角 * 0.95, `${模型.键} 近景三角丢失`);
    assert.ok(模型.档.中景.三角 <= 模型.档.近景.三角 * 0.6, `${模型.键} 中景三角未降`);
    assert.ok(模型.档.近景.材质数 <= 模型.原始.材质数, `${模型.键} 材质异常`);
    assert.ok(模型.档.近景.纹理数 <= 模型.原始.纹理数, `${模型.键} 纹理异常`);
  }
});

test('模型体积_解码器文件齐全', () => {
  for (const 文件 of 清单.解码器文件 as string[]) {
    const 路径 = path.join(解码器目录, 文件);
    assert.equal(existsSync(路径), true, 文件);
    assert.ok(statSync(路径).size > 0, 文件);
  }
  const 加载源 = readFileSync(path.join(项目根, 'client/world/js/载具资源.js'), 'utf8');
  assert.equal(加载源.includes('setDecoderPath'), true);
  assert.equal(加载源.includes('setMeshoptDecoder'), true);
});

test('模型体积_回退逻辑在解码失败时返回未压缩资源', async () => {
  const { 按档加载模型 } = await import('../../client/world/js/载具资源.js');
  const 调用: string[] = [];
  const 假加载器 = {
    async loadAsync(地址: string) {
      调用.push(地址);
      if (!地址.includes(后缀表.回退)) throw new Error('解码失败');
      return { scene: { name: '回退场景' } };
    }
  };
  const 结果 = await 按档加载模型({ 键: 'CarConcept', 档: '近景', 加载器: 假加载器, 记录: 静默记录 });
  assert.equal(结果.回退, true);
  assert.equal(结果.档, '回退');
  assert.equal(结果.编码, 清单.回退编码);
  assert.equal(调用.length, 2);
  assert.ok(调用[1].includes(后缀表.回退));
  assert.equal(结果.gltf.scene.name, '回退场景');
});

test('模型体积_回退与首选都失败时抛出明确错误', async () => {
  const { 按档加载模型 } = await import('../../client/world/js/载具资源.js');
  const 假加载器 = { async loadAsync() { throw new Error('全部失败'); } };
  await assert.rejects(
    () => 按档加载模型({ 键: 'Jason', 档: '中景', 加载器: 假加载器, 记录: 静默记录 }),
    /模型加载失败:Jason:中景/
  );
});

test('模型体积_加载路径按档位选择文件且远景不拉模型', async () => {
  const { 模型文件地址, 取载具LOD几何体 } = await import('../../client/world/js/载具资源.js');
  const { 人物模型地址, 人群模型地址 } = await import('../../client/world/js/人物资源.js');
  assert.ok(模型文件地址('CarConcept', '近景').endsWith('/CarConcept.glb'));
  assert.ok(模型文件地址('CarConcept', '中景').endsWith(`/CarConcept${后缀表.中景}.glb`));
  assert.ok(人物模型地址('lucia', '近景').endsWith('/Lucia.glb'));
  assert.ok(人物模型地址('jason', '中景').endsWith(`/Jason${后缀表.中景}.glb`));
  assert.ok(人群模型地址('lucia').endsWith('/CasualWoman.glb'));
  assert.equal(typeof 取载具LOD几何体, 'function');
  const 源 = readFileSync(path.join(项目根, 'client/world/js/载具资源.js'), 'utf8');
  assert.equal(源.includes("if (档 === '远景') return null;"), true);
});

test('模型体积_未被引用的模型不被打包', () => {
  const 清单文件 = new Set(模型表.flatMap(模型 => 档位键表.map(档 => 模型.档[档].文件)));
  for (const 文件 of 全部GLB(模型目录)) {
    assert.equal(清单文件.has(path.basename(文件)), true, `未登记模型 ${path.basename(文件)}`);
  }
  const 引用集 = new Set<string>();
  for (const 相对 of ['client/world/js/载具资源.js', 'client/world/js/人物资源.js']) {
    const 源 = readFileSync(path.join(项目根, 相对), 'utf8');
    for (const 匹配 of 源.matchAll(/['"`]models\/([^'"`]+\.glb)['"`]/g)) 引用集.add(匹配[1]);
  }
  assert.deepEqual([...引用集], []);
});

test('模型体积_原始备份在临时文件内且不在public中', () => {
  for (const 模型 of 模型表) {
    const 备份 = path.join(原件目录, `${模型.键}.glb`);
    assert.equal(existsSync(备份), true, 模型.键);
    assert.equal(哈希(readFileSync(备份)), 模型.原始.sha256, 模型.键);
    assert.ok(模型.原始.字节 > 模型.档.近景.字节, `${模型.键} 压缩未变小`);
  }
  for (const 文件 of readdirSync(模型目录)) {
    assert.equal(文件.includes('原件'), false, 文件);
    assert.equal(文件.includes('原始'), false, 文件);
  }
  assert.equal(existsSync(path.join(项目根, 'public', 清单.模型目录, '..', '模型原件')), false);
});

test('模型体积_压缩脚本可重复执行且产物字节一致', () => {
  const 旧 = new Map(全部GLB(模型目录).map(文件 => [path.basename(文件), 哈希(readFileSync(文件))]));
  const 结果 = spawnSync(process.execPath, ['scripts/压缩模型.mjs', '--校验'], { cwd: 项目根, encoding: 'utf8', env: { ...process.env } });
  assert.equal(结果.status, 0, 结果.stderr.slice(-800));
  assert.equal(结果.stdout.includes('幂等校验通过'), true, 结果.stdout.slice(-800));
  for (const [文件, 值] of 旧) {
    assert.equal(哈希(readFileSync(path.join(模型目录, 文件))), 值, `${文件} 重跑后字节变化`);
  }
});
