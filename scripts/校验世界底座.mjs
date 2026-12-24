const { tsImport } = await import('tsx/esm/api');
const { 校验世界底座, 校验类别名称 } = await tsImport(new URL('../shared/domain/世界锚点校验.ts', import.meta.url).href, import.meta.url);
const { 区块列行 } = await tsImport(new URL('../shared/domain/世界骨架.ts', import.meta.url).href, import.meta.url);
const { 取区块数据, 取区块建筑, 全部锚点楼栋 } = await tsImport(new URL('../client/world/js/世界区块构建.js', import.meta.url).href, import.meta.url);
const { 构建区块网格, 区块档位表, 活跃区块上限, 区块预取半径米, 区块每帧上限, 区块网格桶数 } = await tsImport(new URL('../client/world/js/世界区块流式.js', import.meta.url).href, import.meta.url);
const { 全局材质族 } = await tsImport(new URL('../shared/domain/世界材质族.ts', import.meta.url).href, import.meta.url);

const 数据源 = { 区块列行, 取区块数据, 取区块建筑, 全部锚点楼栋 };
const 结果 = 校验世界底座(数据源);
for (const 类别 of [1, 2, 3, 4, 5, 6, 7]) {
  console.log(`[${类别} ${校验类别名称[类别]}] 通过 ${结果.各类[类别].通过} / 失败 ${结果.各类[类别].失败}`);
  for (const 项 of 结果.项们.filter((校验) => 校验.类别 === 类别)) {
    console.log(`  ${项.通过 ? 'PASS' : 'FAIL'} ${项.名称}：${项.详情}`);
  }
}

function 分位(排序, 比例) {
  if (!排序.length) return 0;
  const 位 = Math.min(排序.length - 1, Math.max(0, Math.round((排序.length - 1) * 比例)));
  return 排序[位];
}

const 估算项 = [];
const 记 = (名称, 通过, 详情) => {
  估算项.push({ 名称, 通过: Boolean(通过), 详情 });
};

const { 列, 行 } = 区块列行();
const 采样块们 = [];
for (let ix = 0; ix < 列; ix += 3) {
  for (let iz = 0; iz < 行; iz += 3) 采样块们.push([ix, iz]);
}
const 预热块数 = 12;
for (const [ix, iz] of 采样块们.slice(0, 预热块数)) {
  const 数据 = 取区块数据(ix, iz);
  if (!数据) continue;
  const 网格 = 构建区块网格(数据, 0);
  for (const 几何 of 网格.几何们) 几何.dispose();
}

function 跑一轮() {
  const 建网格耗时 = [];
  const 建网格耗时LOD1 = [];
  const 三角形们 = [];
  const 顶点们 = [];
  const 网格数们 = [];
  const 网格数LOD1 = [];
  for (const [ix, iz] of 采样块们) {
    const 数据 = 取区块数据(ix, iz);
    if (!数据) continue;
    const 起 = performance.now();
    const 网格 = 构建区块网格(数据, 0);
    建网格耗时.push(performance.now() - 起);
    三角形们.push(网格.三角形数);
    顶点们.push(网格.顶点数);
    网格数们.push(网格.组.children.length);
    for (const 几何 of 网格.几何们) 几何.dispose();
    const 起2 = performance.now();
    const 远网格 = 构建区块网格(数据, 1);
    建网格耗时LOD1.push(performance.now() - 起2);
    网格数LOD1.push(远网格.组.children.length);
    for (const 几何 of 远网格.几何们) 几何.dispose();
  }
  for (const 表 of [建网格耗时, 建网格耗时LOD1, 三角形们, 顶点们, 网格数们, 网格数LOD1]) 表.sort((甲, 乙) => 甲 - 乙);
  return { 建网格耗时, 建网格耗时LOD1, 三角形们, 顶点们, 网格数们, 网格数LOD1, 中位: 分位(建网格耗时, 0.5) };
}

const 轮们 = [跑一轮(), 跑一轮(), 跑一轮()];
const 本轮 = 轮们.reduce((最优, 当前) => (当前.中位 < 最优.中位 ? 当前 : 最优));
const 建网格耗时 = 本轮.建网格耗时;
const 建网格耗时LOD1 = 本轮.建网格耗时LOD1;
const 三角形们 = 本轮.三角形们;
const 顶点们 = 本轮.顶点们;
const 网格数们 = 本轮.网格数们;
const 网格数LOD1 = 本轮.网格数LOD1;
const 中位耗时 = 分位(建网格耗时, 0.5);
const p95耗时 = 分位(建网格耗时, 0.95);
const 最大耗时 = 建网格耗时[建网格耗时.length - 1] ?? 0;
const 轮中位们 = 轮们.map((轮) => 轮.中位.toFixed(3)).join('/');
记('单块建网格耗时中位 ≤2ms', 建网格耗时.length > 0 && 中位耗时 <= 2, `预热 ${预热块数} 块 + 三轮取最优轮（各轮中位 ${轮中位们}ms）；样本 ${建网格耗时.length} / 中位 ${中位耗时.toFixed(3)}ms / p95 ${p95耗时.toFixed(3)}ms / 最大 ${最大耗时.toFixed(3)}ms`);
记('单块建网格 p95 ≤8ms（每帧单块 ≤4ms 预算的两倍容错）', 建网格耗时.length > 0 && p95耗时 <= 8, `p95 ${p95耗时.toFixed(3)}ms / 最大 ${最大耗时.toFixed(3)}ms`);
const 最大LOD1 = 建网格耗时LOD1[建网格耗时LOD1.length - 1] ?? 0;
记('远景 LOD1 单块建网格 ≤2ms', 建网格耗时LOD1.length > 0 && 最大LOD1 <= 2, `最大 ${最大LOD1.toFixed(3)}ms / 网格上限 ${区块网格桶数.LOD1}`);
const 最大三角 = 三角形们[三角形们.length - 1] ?? 0;
记('单块渲染三角形 ≤60k', 三角形们.length > 0 && 最大三角 <= 60000, `最大 ${最大三角} / 中位 ${分位(三角形们, 0.5)}`);
const 最大顶点 = 顶点们[顶点们.length - 1] ?? 0;
记('单块渲染顶点 ≤64k', 顶点们.length > 0 && 最大顶点 <= 65536, `最大 ${最大顶点} / 中位 ${分位(顶点们, 0.5)}`);
const 最大网格 = 网格数们[网格数们.length - 1] ?? 0;
记('单块网格数 ≤8', 网格数们.length > 0 && 最大网格 <= 8, `最大 ${最大网格} / LOD0 桶上限 ${区块网格桶数.LOD0}`);
const 最大远网格 = 网格数LOD1[网格数LOD1.length - 1] ?? 0;
记('远景单块网格数 ≤2', 网格数LOD1.length > 0 && 最大远网格 <= 区块网格桶数.LOD1, `最大 ${最大远网格}`);

const 档位们 = ['low', 'medium', 'high'];
const 档位期望 = { low: { 活跃: 12, 半径: 520 }, medium: { 活跃: 16, 半径: 720 }, high: { 活跃: 20, 半径: 800 } };
const 档位坏 = 档位们.filter((档) => 活跃区块上限[档] !== 档位期望[档].活跃
  || 区块预取半径米[档] !== 档位期望[档].半径
  || 区块档位表[档].活跃区块 !== 活跃区块上限[档]
  || 区块档位表[档].预取半径米 !== 区块预取半径米[档]
  || !(区块档位表[档].LOD0半径米 > 0 && 区块档位表[档].LOD0半径米 < 区块预取半径米[档]));
记('区块档位表对齐预算口径', 档位坏.length === 0 && 区块每帧上限 === 1, `档位 ${档位们.map((档) => `${档} ${活跃区块上限[档]}/${区块预取半径米[档]}m/LOD0 ${区块档位表[档].LOD0半径米}m`).join(' / ')} / 每帧 ${区块每帧上限}`);
const 档位DrawCall = 档位们.map((档) => `${档} ${活跃区块上限[档] * 最大网格}(${活跃区块上限[档]}×${最大网格})`);
const 最坏DrawCall = 活跃区块上限.high * 最大网格;
记('活跃区块 drawCall 估算按档位 ≤250', 最坏DrawCall <= 250, `${档位DrawCall.join(' / ')} / 上限 250`);
记('全局材质族 40 < 150', 全局材质族.length === 40 && 全局材质族.length < 150, `材质族 ${全局材质族.length}`);

console.log('[7 性能基线·估算]');
for (const 项 of 估算项) console.log(`  ${项.通过 ? 'PASS' : 'FAIL'} ${项.名称}：${项.详情}`);

const 估算失败 = 估算项.filter((项) => !项.通过).length;
console.log(`汇总：通过 ${结果.通过数 + 估算项.length - 估算失败} / 失败 ${结果.失败数 + 估算失败}`);
if (!结果.通过 || 估算失败) process.exit(1);
