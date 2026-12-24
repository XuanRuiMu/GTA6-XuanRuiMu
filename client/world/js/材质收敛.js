const 默认根表 = Object.freeze([
  '罪恶都市街区',
  'Boroughs',
  '罪恶都市街道细节',
  'RoadMarkings',
  'Trees',
  'SurveyedBuildings',
  '立面近景',
  '区域切片_罪恶都市',
  '彩蛋物件',
  '室内入口门面',
  '街道家具',
  '世界地面',
  '世界天际线',
  '世界地标'
]);

const 节点槽 = Object.freeze([
  'colorNode', 'roughnessNode', 'metalnessNode', 'normalNode', 'emissiveNode', 'opacityNode',
  'alphaTestNode', 'positionNode', 'displacementNode', 'aoNode', 'envNode', 'clearcoatNode',
  'clearcoatRoughnessNode', 'transmissionNode', 'thicknessNode', 'sheenNode', 'sheenRoughnessNode',
  'iridescenceNode', 'iridescenceThicknessNode', 'specularColorNode', 'specularIntensityNode',
  'anisotropyNode', 'attenuationColorNode', 'attenuationDistanceNode', 'dispersionNode',
  'layerNode', 'depthNode', 'maskNode', 'outputNode', 'fragmentNode', 'vertexNode',
  'castShadowNode', 'receivedShadowNode', 'backdropNode', 'varyingNode', 'mrtNode'
]);

const 数值槽 = Object.freeze([
  'transparent', 'opacity', 'alphaTest', 'alphaHash', 'alphaToCoverage', 'side', 'shadowSide',
  'depthTest', 'depthWrite', 'depthFunc', 'blending', 'premultipliedAlpha', 'vertexColors',
  'flatShading', 'toneMapped', 'wireframe', 'fog', 'roughness', 'metalness', 'emissiveIntensity',
  'clearcoat', 'clearcoatRoughness', 'transmission', 'thickness', 'ior', 'reflectivity',
  'iridescence', 'iridescenceIOR', 'anisotropy', 'anisotropyRotation', 'sheen', 'sheenRoughness',
  'specularIntensity', 'dispersion', 'aoMapIntensity', 'envMapIntensity', 'lightMapIntensity',
  'bumpScale', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits', 'dithering',
  'forceSinglePass', 'sizeAttenuation', 'rotation', 'clipShadows'
]);

const 颜色槽 = Object.freeze(['color', 'emissive', 'specular', 'attenuationColor', 'sheenColor']);

const 向量槽 = Object.freeze(['normalScale', 'clearcoatNormalScale', 'anisotropyVector', 'attenuationDistance']);

const 贴图槽 = Object.freeze([
  'map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap',
  'bumpMap', 'displacementMap', 'lightMap', 'envMap', 'clearcoatMap', 'clearcoatNormalMap',
  'clearcoatRoughnessMap', 'transmissionMap', 'thicknessMap', 'sheenColorMap',
  'sheenRoughnessMap', 'specularColorMap', 'specularIntensityMap', 'anisotropyMap',
  'iridescenceMap', 'iridescenceThicknessMap', 'gradientMap'
]);

function 数值文本(值) {
  if (值 === undefined || 值 === null) return '无';
  if (typeof 值 === 'number') return Number.isFinite(值) ? String(Math.round(值 * 1e5) / 1e5) : String(值);
  if (typeof 值 === 'boolean' || typeof 值 === 'string') return String(值);
  return '对象';
}

function 取签名(材质) {
  const 类型 = 材质?.constructor?.name || 材质?.type || '未知';
  const 部件 = [类型];
  for (const 槽 of 数值槽) 部件.push(`${槽}=${数值文本(材质[槽])}`);
  for (const 槽 of 颜色槽) {
    const 值 = 材质[槽];
    部件.push(`${槽}=${值?.isColor ? 值.getHexString() : 数值文本(值)}`);
  }
  for (const 槽 of 向量槽) {
    const 值 = 材质[槽];
    if (值?.isVector2) 部件.push(`${槽}=${数值文本(值.x)},${数值文本(值.y)}`);
    else if (值?.isVector3) 部件.push(`${槽}=${数值文本(值.x)},${数值文本(值.y)},${数值文本(值.z)}`);
    else if (Array.isArray(值)) 部件.push(`${槽}=${值.join(',')}`);
    else 部件.push(`${槽}=${数值文本(值)}`);
  }
  for (const 槽 of 贴图槽) 部件.push(`${槽}=${材质[槽]?.uuid ?? '无'}`);
  for (const 槽 of 节点槽) {
    const 值 = 材质[槽];
    if (值 !== undefined && 值 !== null) 部件.push(`${槽}图=${节点值签名(值)}`);
  }
  const 裁剪 = 材质.clippingPlanes;
  部件.push(`裁剪=${Array.isArray(裁剪) && 裁剪.length ? 裁剪.map((面) => 面.normal?.toArray?.().join(',') + '|' + 面.constant).join(';') : '无'}`);
  return 部件.join('|');
}

function 底层值文本(值) {
  if (值 === null || 值 === undefined) return '无';
  if (typeof 值 !== 'object') return 数值文本(值);
  if (值.isColor) return 值.getHexString();
  if (值.isTexture) return 值.uuid;
  if (typeof 值.toArray === 'function') return 值.toArray().map((项) => 数值文本(项)).join(',');
  if (typeof 值.length === 'number') return Array.from(值).slice(0, 32).map((项) => 数值文本(项)).join(',');
  const 原型 = Object.getPrototypeOf(值);
  if (原型 === Object.prototype || 原型 === null) {
    const 部件 = [];
    for (const 键 of Object.keys(值).sort()) {
      const 项 = 值[键];
      if (typeof 项 === 'object' && 项 !== null) 部件.push(`${键}=对象`);
      else 部件.push(`${键}=${数值文本(项)}`);
    }
    return `对象(${部件.join(',')})`;
  }
  return '未知对象';
}

function 节点值签名(节点, 访问 = new Set(), 深度 = 0) {
  if (!节点 || typeof 节点 !== 'object' || 深度 > 10 || 访问.has(节点)) return '';
  访问.add(节点);
  const 部件 = [`型${节点.constructor?.name || 节点.type || '节点'}`];
  if (typeof 节点.op === 'string') 部件.push(`算${节点.op}`);
  if (typeof 节点.nodeType === 'string') 部件.push(`态${节点.nodeType}`);
  if ('value' in 节点) 部件.push(`值${底层值文本(节点.value)}`);
  if (typeof 节点.getChildren === 'function') {
    let 子们 = [];
    try { 子们 = 节点.getChildren() ?? []; } catch { 子们 = []; }
    for (const 子 of 子们) 部件.push(节点值签名(子, 访问, 深度 + 1));
  }
  访问.delete(节点);
  return 部件.join('|');
}

function 带自定义节点(材质) {
  for (const 槽 of 节点槽) {
    const 值 = 材质[槽];
    if (值 !== undefined && 值 !== null) return true;
  }
  return false;
}

function 可收敛(材质) {
  if (!材质 || Array.isArray(材质)) return false;
  if (材质.userData?.禁止材质合并) return false;
  const 类型 = 材质.constructor?.name || 材质.type || '';
  if (!/(NodeMaterial|Material)$/.test(类型)) return false;
  if (材质.isShaderMaterial || 材质.isRawShaderMaterial || 材质.isSpriteMaterial) return false;
  if (带自定义节点(材质)) {
    const 签名 = 取签名(材质);
    if (签名.includes('未知对象')) return false;
    if (签名.includes('图=|') || 签名.endsWith('图=')) return false;
  }
  return true;
}

export function 材质签名(材质) {
  return 取签名(材质);
}

export function 收敛材质(场景, 选项 = {}) {
  const 根表 = 选项.根表 ?? 默认根表;
  const 统计 = { 合并前: 0, 合并后: 0, 合并数: 0, 跳过节点材质: 0, 跳过动态: 0, 组数: 0 };
  if (!场景) return 统计;
  const 根们 = [];
  const 见过根 = new Set();
  for (const 名 of 根表) {
    const 根 = typeof 名 === 'string' ? 场景.getObjectByName(名) : 名;
    if (!根 || 见过根.has(根)) continue;
    见过根.add(根);
    根们.push(根);
  }
  const 全部材质 = new Set();
  const 目标 = [];
  for (const 根 of 根们) {
    根.traverse((对象) => {
      if (!对象.isMesh) return;
      const 材质们 = Array.isArray(对象.material) ? 对象.material : [对象.material];
      for (const 材质 of 材质们) {
        if (!材质) continue;
        全部材质.add(材质);
        if (!可收敛(材质)) {
          if (带自定义节点(材质)) 统计.跳过节点材质 += 1;
          continue;
        }
        目标.push({ 对象, 材质 });
      }
    });
  }
  统计.合并前 = 全部材质.size;
  const 规范化 = new Map();
  for (const { 对象, 材质 } of 目标) {
    const 键 = 取签名(材质);
    let 代表 = 规范化.get(键);
    if (!代表) {
      规范化.set(键, 材质);
      代表 = 材质;
    } else if (代表 !== 材质) {
      统计.合并数 += 1;
      if (Array.isArray(对象.material)) {
        对象.material = 对象.material.map((项) => (项 === 材质 ? 代表 : 项));
      } else {
        对象.material = 代表;
      }
    }
  }
  统计.组数 = 规范化.size;
  const 现存 = new Set();
  场景.traverse((对象) => {
    if (!对象.isMesh) return;
    const 材质们 = Array.isArray(对象.material) ? 对象.material : [对象.material];
    for (const 材质 of 材质们) if (材质) 现存.add(材质);
  });
  统计.合并后 = 现存.size;
  return 统计;
}

export { 默认根表 as 材质收敛根表 };
