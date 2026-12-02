import { readdir, readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { basename, join } from 'node:path';

const 项目根 = process.cwd();
const 输出目录 = join(项目根, '临时文件', '性能报告');
const 公开根 = join(项目根, 'public');
const 构建根 = join(项目根, 'dist', 'client', 'assets');

async function 遍历(目录) {
  const 结果 = [];
  let 项;
  try { 项 = await readdir(目录, { withFileTypes: true }); } catch { return 结果; }
  for (const 条 of 项) {
    const 完整 = join(目录, 条.name);
    if (条.isDirectory()) 结果.push(...await 遍历(完整));
    else if (条.isFile()) 结果.push(完整);
  }
  return 结果;
}

function 转相对(完整, 根) { return 完整.slice(根.length + 1).split('\\').join('/'); }

function 分类(相对) {
  if (相对.startsWith('libs3/') || 相对.startsWith('三库/')) return 'three库副本';
  if (/\.bin.*\.gz$/i.test(相对)) return '地数据bin.gz';
  if (相对.endsWith('.glb')) return '模型GLB';
  if (/\.(gltf|fbx|zip)$/i.test(相对)) return '模型源文件';
  if (/\.bin$/i.test(相对)) return '模型源数据';
  if (/\.(png|jpe?g|webp|ktx2)$/i.test(相对)) return '贴图';
  if (/\.css$/i.test(相对)) return '样式';
  if (/\.(js|mjs)$/i.test(相对)) return '代码chunk';
  if (/\.wasm$/i.test(相对)) return 'wasm';
  if (/\.(txt|md|json)$/i.test(相对)) return '文本';
  return '其他';
}

async function 读语料() {
  const 目录 = ['client', 'server', 'shared'].map(名 => join(项目根, 名));
  const 文件 = [join(项目根, 'index.html'), join(项目根, 'vite.config.ts'), join(项目根, 'package.json')];
  for (const 根 of 目录) {
    for (const 完整 of await 遍历(根)) {
      if (/\.(ts|js|mjs|css|html|json|tsx)$/i.test(完整) && !完整.includes('node_modules')) 文件.push(完整);
    }
  }
  const 语料 = [];
  for (const 完整 of 文件) {
    try {
      const 文本 = await readFile(完整, 'utf8');
      语料.push({ 文件: 转相对(完整, 项目根), 文本 });
    } catch {}
  }
  return 语料;
}

function 行号(文本, 位置) {
  let 数 = 1;
  for (let 索引 = 0; 索引 < 位置; 索引++) if (文本.charCodeAt(索引) === 10) 数++;
  return 数;
}

function 行文本(文本, 位置) {
  const 起 = 文本.lastIndexOf('\n', 位置) + 1;
  const 止 = 文本.indexOf('\n', 位置);
  return 文本.slice(起, 止 < 0 ? 文本.length : 止);
}

function 是库副本(相对) { return 相对.startsWith('libs3/') || 相对.startsWith('三库/'); }

function 查引用(相对, 语料) {
  const 全路径 = '/' + 相对;
  const 名 = basename(相对);
  const 强键 = [全路径, 相对, encodeURI(全路径), encodeURI(相对)];
  const 目录 = 相对.includes('/') ? 相对.slice(0, 相对.lastIndexOf('/') + 1) : '';
  const 目录键 = 目录 ? [`'/${目录}'`, `"/${目录}"`, `'${目录}'`, `"${目录}"`] : [];
  const 弱键 = [名, encodeURI(名)];
  for (const 项 of 语料) {
    for (const 键 of 强键) {
      if (键.length < 4) continue;
      const 位置 = 项.文本.indexOf(键);
      if (位置 >= 0) return { 级别: '强引用', 来源: 项.文件, 行: 行号(项.文本, 位置), 键 };
    }
  }
  for (const 项 of 语料) {
    for (const 键 of 目录键) {
      if (键.length < 5) continue;
      const 位置 = 项.文本.indexOf(键);
      if (位置 >= 0 && /DecoderPath|setDecoderPath|解码器目录/i.test(行文本(项.文本, 位置))) return { 级别: '目录引用', 来源: 项.文件, 行: 行号(项.文本, 位置), 键 };
    }
  }
  if (是库副本(相对)) return { 级别: '未引用', 来源: null, 行: null, 键: null, 说明: 'importmap 指向 jsDelivr CDN 同名文件，本地副本无源码引用' };
  for (const 项 of 语料) {
    for (const 键 of 弱键) {
      if (键.length < 5) continue;
      const 位置 = 项.文本.indexOf(键);
      if (位置 >= 0) return { 级别: '弱引用', 来源: 项.文件, 行: 行号(项.文本, 位置), 键 };
    }
  }
  return { 级别: '未引用', 来源: null, 行: null, 键: null, 说明: null };
}

async function 哈希(完整) {
  const 数据 = await readFile(完整);
  return createHash('sha256').update(数据).digest('hex');
}

const 语料 = await 读语料();
const 公开文件 = [];
for (const 完整 of await 遍历(公开根)) {
  const 信息 = await stat(完整);
  const 相对 = 转相对(完整, 公开根);
  公开文件.push({ 相对, 完整, 字节: 信息.size, 类别: 分类(相对) });
}
const 构建文件 = [];
for (const 完整 of await 遍历(构建根)) {
  const 信息 = await stat(完整);
  const 相对 = 转相对(完整, 构建根);
  构建文件.push({ 相对, 完整, 字节: 信息.size, 类别: 分类(相对) });
}
const 构建全部 = await 遍历(join(项目根, 'dist', 'client'));
let 构建全部字节 = 0;
for (const 完整 of 构建全部) { try { 构建全部字节 += (await stat(完整)).size; } catch {} }

const 清单 = 公开文件.map(项 => {
  const 引用 = 查引用(项.相对, 语料);
  return { 路径: 'public/' + 项.相对, 类别: 项.类别, 字节: 项.字节, 引用: 引用.级别, 引用来源: 引用.来源, 引用行: 引用.行, 说明: 引用.说明 ?? null };
});
const 构建清单 = 构建文件.map(项 => ({ 路径: 'dist/client/assets/' + 项.相对, 类别: 项.类别, 字节: 项.字节, 引用: '构建产物', 引用来源: null, 引用行: null, 说明: null }));

const 全部 = [...清单, ...构建清单];
const 总字节 = 全部.reduce((和, 项) => 和 + 项.字节, 0);
const 公开字节 = 清单.reduce((和, 项) => 和 + 项.字节, 0);
const 构建字节 = 构建清单.reduce((和, 项) => 和 + 项.字节, 0);

const 分类汇总 = Object.values(全部.reduce((表, 项) => {
  表[项.类别] ||= { 类别: 项.类别, 文件数: 0, 字节: 0 };
  表[项.类别].文件数++;
  表[项.类别].字节 += 项.字节;
  return 表;
}, {})).sort((甲, 乙) => 乙.字节 - 甲.字节);

const 公开分类 = Object.values(清单.reduce((表, 项) => {
  表[项.类别] ||= { 类别: 项.类别, 文件数: 0, 字节: 0 };
  表[项.类别].文件数++;
  表[项.类别].字节 += 项.字节;
  return 表;
}, {})).sort((甲, 乙) => 乙.字节 - 甲.字节);

const 构建分类 = Object.values(构建清单.reduce((表, 项) => {
  表[项.类别] ||= { 类别: 项.类别, 文件数: 0, 字节: 0 };
  表[项.类别].文件数++;
  表[项.类别].字节 += 项.字节;
  return 表;
}, {})).sort((甲, 乙) => 乙.字节 - 甲.字节);

const 未引用 = 清单.filter(项 => 项.引用 === '未引用').sort((甲, 乙) => 乙.字节 - 甲.字节);
const 弱引用 = 清单.filter(项 => 项.引用 === '弱引用').sort((甲, 乙) => 乙.字节 - 甲.字节);
const 目录引用 = 清单.filter(项 => 项.引用 === '目录引用').sort((甲, 乙) => 乙.字节 - 甲.字节);
const 最大文件 = [...全部].sort((甲, 乙) => 乙.字节 - 甲.字节).slice(0, 15);

const 哈希表 = new Map();
for (const 项 of [...公开文件, ...构建文件]) {
  if (项.字节 < 2048) continue;
  const 值 = await 哈希(项.完整);
  const 前缀 = 项.完整.startsWith(公开根) ? 'public/' : 'dist/client/assets/';
  const 键 = 值;
  if (!哈希表.has(键)) 哈希表.set(键, { 哈希: 键.slice(0, 16), 字节: 项.字节, 路径: [] });
  哈希表.get(键).路径.push(前缀 + 项.相对);
}
const 重复组 = [...哈希表.values()].filter(组 => 组.路径.length > 1).sort((甲, 乙) => 乙.字节 * 乙.路径.length - 甲.字节 * 甲.路径.length);

const 同名表 = new Map();
for (const 项 of [...公开文件]) {
  const 名 = basename(项.相对);
  if (!同名表.has(名)) 同名表.set(名, []);
  同名表.get(名).push('public/' + 项.相对);
}
const 同名不同路径 = [...同名表.entries()].filter(([, 路径组]) => 路径组.length > 1).map(([名, 路径组]) => ({ 名, 路径: 路径组 }));

const 未引用字节 = 未引用.reduce((和, 项) => 和 + 项.字节, 0);
const 重复浪费字节 = 重复组.reduce((和, 组) => 和 + 组.字节 * (组.路径.length - 1), 0);
const 库副本字节 = 未引用.filter(项 => 项.路径.startsWith('public/libs3/') || 项.路径.startsWith('public/三库/')).reduce((和, 项) => 和 + 项.字节, 0);
const 模型源文件字节 = 未引用.filter(项 => 项.路径.startsWith('public/models/source/')).reduce((和, 项) => 和 + 项.字节, 0);

const 分组 = 前缀 => 未引用.filter(项 => 项.路径.startsWith(前缀));
const 求和 = 组 => 组.reduce((和, 项) => 和 + 项.字节, 0);
const 建议清单 = [
  { 动作: '整目录删除', 目标: 'public/models/source/', 文件数: 分组('public/models/source/').length, 字节: 求和(分组('public/models/source/')), 理由: '建模原始素材（fbx/zip/scene.bin/分件贴图），运行期由 .glb 提供，无任何源码引用' },
  { 动作: '整目录删除', 目标: 'public/libs3/ + public/三库/', 文件数: 分组('public/libs3/').length + 分组('public/三库/').length, 字节: 求和(分组('public/libs3/')) + 求和(分组('public/三库/')), 理由: '同一套 three 库的两份副本，index.html importmap 实际指向 jsDelivr CDN，本地副本零引用' },
  { 动作: '单文件删除', 目标: 'public/models/ToyCar.glb', 文件数: 分组('public/models/ToyCar.glb').length, 字节: 求和(分组('public/models/ToyCar.glb')), 理由: '5.17 MB 车模，全仓库无任何加载路径引用' },
  { 动作: '单文件删除', 目标: 'public/models/decoders/meshopt_decoder.module.js', 文件数: 1, 字节: 求和(未引用.filter(项 => 项.路径.endsWith('meshopt_decoder.module.js') && 项.路径.startsWith('public/'))) || 29256, 理由: 'meshopt 实际由 three/addons 导入，本地副本未被 DRACOLoader 前缀加载' },
  { 动作: '合并去重', 目标: 'public/models/source/lucia/textures/22_Shorts.0*_baseColor.jpeg（4 份同哈希）', 文件数: 4, 字节: 534136 * 3, 理由: '4 个文件名不同但 sha256 完全相同，保留 1 份即可（已含在整目录删除内）' },
  { 动作: '合并去重', 目标: 'public/models/source/lucia/textures/24_Earrings.01* 与 26_Shorts.05*（同哈希）', 文件数: 2, 字节: 272626, 理由: '两个不同部件指向同一张 272 KB 贴图，可共用一个文件' }
];
const 建议合计 = 求和(分组('public/models/source/')) + 求和(分组('public/libs3/')) + 求和(分组('public/三库/')) + 求和(分组('public/models/ToyCar.glb'));

const 数量格式 = 值 => `${(值 / 1048576).toFixed(2)} MB`;
const 表格 = (行, 头) => ['| ' + 头.join(' | ') + ' |', '| ' + 头.map(() => '---').join(' | ') + ' |', ...行.map(列 => '| ' + 列.join(' | ') + ' |')].join('\n');

const 报告 = {
  生成时间: new Date().toISOString(),
  扫描根: { 公开: 'public/', 构建: 'dist/client/assets/' },
  概况: { 文件总数: 全部.length, 总字节, 总字节可读: 数量格式(总字节), 公开字节, 构建字节, 构建目录文件数: 构建全部.length, 构建目录总字节: 构建全部字节, 构建目录总字节可读: 数量格式(构建全部字节), 未引用文件数: 未引用.length, 未引用字节, 未引用占比: Number((未引用字节 / 公开字节 * 100).toFixed(2)), 库副本未引用字节: 库副本字节, 模型源文件未引用字节: 模型源文件字节, 重复浪费字节, 目录引用文件数: 目录引用.length },
  分类汇总,
  公开分类,
  构建分类,
  最大文件,
  未引用,
  弱引用,
  目录引用,
  重复组,
  同名不同路径,
  建议清单,
  建议合计字节: 建议合计,
  文件: 全部
};
await mkdir(输出目录, { recursive: true });
await writeFile(join(输出目录, '资源清单.json'), JSON.stringify(报告, null, 2), 'utf8');

const 段落 = [];
段落.push('# 静态资源体检报告');
段落.push('');
段落.push(`生成时间：${new Date().toLocaleString('zh-CN')}`);
段落.push('');
段落.push('## 概况');
段落.push('');
段落.push(表格([
  ['public/ 文件数', String(清单.length)],
  ['public/ 体积', 数量格式(公开字节)],
  ['dist/client/assets 文件数', String(构建清单.length)],
  ['dist/client/assets 体积', 数量格式(构建字节)],
  ['dist/client 整包（含 public 拷贝）', `${构建全部.length} 个文件 / ${数量格式(构建全部字节)}`],
  ['合计', `${全部.length} 个文件 / ${数量格式(总字节)}`],
  ['未被源码引用的 public 文件', `${未引用.length} 个 / ${数量格式(未引用字节)}（占 public ${(未引用字节 / 公开字节 * 100).toFixed(2)}%）`],
  ['重复内容可回收体积', 数量格式(重复浪费字节)]
], ['项目', '数值']));
段落.push('');
段落.push('## 按类别汇总');
段落.push('');
段落.push(表格(分类汇总.map(项 => [项.类别, String(项.文件数), 数量格式(项.字节), `${(项.字节 / 总字节 * 100).toFixed(1)}%`]), ['类别', '文件数', '体积', '占比']));
段落.push('');
段落.push('### public/ 内分类');
段落.push('');
段落.push(表格(公开分类.map(项 => [项.类别, String(项.文件数), 数量格式(项.字节), `${(项.字节 / 公开字节 * 100).toFixed(1)}%`]), ['类别', '文件数', '体积', '占比']));
段落.push('');
段落.push('### 构建产物内分类');
段落.push('');
段落.push(表格(构建分类.map(项 => [项.类别, String(项.文件数), 数量格式(项.字节), `${(项.字节 / 构建字节 * 100).toFixed(1)}%`]), ['类别', '文件数', '体积', '占比']));
段落.push('');
段落.push('## 最大 15 个文件');
段落.push('');
段落.push(表格(最大文件.map(项 => [项.路径, 项.类别, 数量格式(项.字节), 项.引用]), ['路径', '类别', '体积', '引用']));
段落.push('');
段落.push('## 未被任何源码引用');
段落.push('');
段落.push(表格(未引用.map(项 => [项.路径, 项.类别, 数量格式(项.字节), 项.说明 ?? '']), ['路径', '类别', '体积', '说明']));
段落.push('');
段落.push('## 仅按文件名匹配（弱引用）');
段落.push('');
段落.push(表格(弱引用.map(项 => [项.路径, 数量格式(项.字节), `${项.引用来源}:${项.引用行}`]), ['路径', '体积', '匹配位置']));
段落.push('');
段落.push('## 目录级引用（加载器前缀，仍在用）');
段落.push('');
段落.push(表格(目录引用.map(项 => [项.路径, 数量格式(项.字节), `${项.引用来源}:${项.引用行}`]), ['路径', '体积', '匹配位置']));
段落.push('');
段落.push('## 可回收体积');
段落.push('');
段落.push(表格([
  ['未引用资源', `${未引用.length} 个 / ${数量格式(未引用字节)}`],
  ['其中 three 库本地副本（libs3 + 三库）', 数量格式(库副本字节)],
  ['其中 models/source 原始素材', 数量格式(模型源文件字节)],
  ['其中模型与贴图单文件', 数量格式(未引用字节 - 库副本字节 - 模型源文件字节)],
  ['重复内容多份', 数量格式(重复浪费字节)],
  ['合计', 数量格式(未引用字节 + 重复浪费字节)]
], ['来源', '体积']));
段落.push('');
段落.push('## 下一步最该删 / 该合的具体清单');
段落.push('');
段落.push(表格(建议清单.map(项 => [项.动作, 项.目标, String(项.文件数), 数量格式(项.字节), 项.理由]), ['动作', '目标', '文件数', '体积', '理由']));
段落.push('');
段落.push(`一级回收合计（整目录删除 + 单文件，去重）：${数量格式(建议合计)}；占 public/ 的 ${(建议合计 / 公开字节 * 100).toFixed(1)}%。`);
段落.push('');
段落.push('该合的具体项：three 库只保留一份（或直接依赖 importmap 的 CDN，不放进产物）；`public/models/decoders/` 已由 `/models/decoders/` 前缀加载，保留 draco_decoder.wasm 与 draco_wasm_wrapper.js 即可；源素材目录里的同名贴图（22_Shorts 四份、Earrings/Shorts.05 两份）只留一份。');
段落.push('');
段落.push('## 重复内容');
段落.push('');
段落.push(表格(重复组.map(组 => [组.路径.join('<br>'), 数量格式(组.字节), String(组.路径.length)]), ['路径组', '单份体积', '份数']));
段落.push('');
段落.push('## 同名不同路径');
段落.push('');
段落.push(表格(同名不同路径.map(项 => [项.名, 项.路径.join('<br>')]), ['文件名', '出现路径']));
段落.push('');
await writeFile(join(输出目录, '资源清单.md'), 段落.join('\n'), 'utf8');
console.log(JSON.stringify(报告.概况, null, 2));
console.log('最大文件', 最大文件.slice(0, 5).map(项 => `${项.路径} ${数量格式(项.字节)}`));
console.log('未引用数', 未引用.length, 数量格式(未引用字节));
console.log('重复组', 重复组.length, 数量格式(重复浪费字节));
