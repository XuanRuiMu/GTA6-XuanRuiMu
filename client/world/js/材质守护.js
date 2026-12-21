import * as THREE from 'three/webgpu';
import { vec4 } from 'three/tsl';
import { 材质节点字段, 坏节点字段, 材质缺外观, 白模放行 } from '../../../shared/domain/材质校验.js';

const 品红 = 0xff00ff;
const 轮询间隔 = 500;

export function 创建材质守护({ 场景, 容器, 记录 = console }) {
  const 失败 = new Map();
  const 已替换 = new WeakSet();
  let 渲染错误数 = 0;
  let 最后错误 = '';
  let 白模 = [];
  let 白模明细 = [];
  let 放行明细 = [];

  const 原error = console.error.bind(console);
  const 渲染错误分组 = new Map();
  const 错误键 = (文本) => 文本.replace(/[-+]?\d+(?:\.\d+)?/g, '#').slice(0, 200);
  console.error = (...参数) => {
    const 文本 = 参数.map((值) => (值 instanceof Error ? 值.message : String(值))).join(' ');
    if (!/THREE\.TSL|not a function|is not a function/i.test(文本)) {
      原error(...参数);
      return;
    }
    渲染错误数 += 1;
    最后错误 = 文本.slice(0, 160);
    if (!/THREE\.TSL/i.test(文本)) {
      原error('[材质守护] 渲染期异常 ' + 渲染错误数, 文本.slice(0, 200));
      原error(...参数);
      刷新标记();
      return;
    }
    const 键 = 错误键(文本);
    const 次数 = (渲染错误分组.get(键) ?? 0) + 1;
    渲染错误分组.set(键, 次数);
    if (次数 === 1) {
      原error('[材质守护] 渲染期 TSL 错误 ' + 渲染错误数, 文本.slice(0, 200));
      原error(...参数);
      刷新标记();
    } else if (次数 === 2) {
      原error('[材质守护] 渲染期 TSL 错误重复：同一错误后续只计数，不再逐条打印', 键.slice(0, 120));
    }
  };

  const 原setupOutput = THREE.NodeMaterial.prototype.setupOutput;
  THREE.NodeMaterial.prototype.setupOutput = function 守护输出(builder, 节点) {
    try {
      return 原setupOutput.call(this, builder, 节点);
    } catch (错) {
      const 名称 = this.name || this.type || '(无名材质)';
      if (!失败.has(this)) {
        失败.set(this, { 名称, 字段: ['setupOutput'], 对象: String(错 && 错.message).slice(0, 120) });
        原error('[材质守护] 材质构建失败，已替换为品红', 名称, String(错 && 错.message).slice(0, 160));
        刷新标记();
      }
      return vec4(1.0, 0.0, 1.0, 1.0);
    }
  };

  const 取节点原型 = () => {
    let 原型 = Object.getPrototypeOf(vec4(1, 0, 1, 1));
    let 最高 = null;
    while (原型) {
      if (typeof 原型.build === 'function') 最高 = 原型;
      原型 = Object.getPrototypeOf(原型);
    }
    return 最高;
  };
  const 节点原型 = 取节点原型();
  const 原build = 节点原型 && 节点原型.build;
  if (节点原型) {
    节点原型.build = function 守护构建(builder, 输出) {
      try {
        return 原build.call(this, builder, 输出);
      } catch (错) {
        const 名称 = (this.constructor && this.constructor.name) || this.type || '(未知节点)';
        const 材质 = builder && builder.material;
        const 材质名 = (材质 && (材质.name || 材质.type)) || '(未知材质)';
        const 键 = '节点:' + 名称 + ':' + 材质名;
        if (!失败.has(键)) {
          失败.set(键, { 名称, 字段: [this.type || '-'], 对象: 材质名 + '｜' + String(错 && 错.message).slice(0, 100), 栈: String(错 && 错.stack).split(String.fromCharCode(10)).slice(0, 6).join(' | ').slice(0, 400) });
          原error('[材质守护] 节点构建失败', 名称, this.type || '-', '材质=' + 材质名, String(错 && 错.message).slice(0, 140));
          刷新标记();
        }
        throw 错;
      }
    };
  }

  const 品红材质 = new THREE.MeshBasicNodeMaterial({ color: 品红 });
  品红材质.name = '材质构建失败';

  const 替换 = (对象, 材质) => {
    if (已替换.has(材质)) return;
    已替换.add(材质);
    对象.material = Array.isArray(对象.material)
      ? 对象.material.map(() => 品红材质)
      : 品红材质;
  };

  const 标记 = document.createElement('div');
  标记.style.cssText = [
    'position:fixed',
    'left:12px',
    'bottom:12px',
    'z-index:2147483000',
    'padding:4px 10px',
    'border-radius:6px',
    'background:rgba(190,0,120,0.86)',
    'color:#fff',
    'font:12px/1.4 ui-monospace,Menlo,Consolas,monospace',
    'pointer-events:none',
    'display:none',
    'white-space:pre'
  ].join(';');
  (容器 || document.body).appendChild(标记);

  const 刷新标记 = () => {
    const 总数 = 失败.size + (渲染错误数 > 0 ? 1 : 0);
    if (!总数) {
      标记.style.display = 'none';
      return;
    }
    const 行们 = [...失败.values()].slice(0, 4).map((项) => `${项.名称}：${项.字段.join(',')}`);
    标记.textContent = ['材质构建失败 ' + 失败.size + ' 个' + (渲染错误数 ? '／渲染期 TSL 错误 ' + 渲染错误数 + ' 次' : ''), ...行们, 最后错误].filter(Boolean).join('\n');
    标记.style.display = 'block';
  };

  const 白模巡检 = () => {
    const 命中 = [];
    const 明细 = [];
    const 放行 = [];
    场景.traverse((对象) => {
      if (!对象.visible || (!对象.isMesh && !对象.isPoints)) return;
      const 材质们 = Array.isArray(对象.material) ? 对象.material : [对象.material];
      for (const 材质 of 材质们) {
        if (!材质) continue;
        const 外观 = {
          类型: 材质.type,
          颜色: '#' + (材质.color?.getHexString?.() ?? '无'),
          顶点色: !!材质.vertexColors,
          实例色: !!对象.instanceColor,
          有色节点: !!材质.colorNode,
          有贴图: !!材质.map,
          有法线贴图: !!材质.normalMap,
          金属度: Number(材质.metalness) || 0,
          透明: !!材质.transparent || Number(材质.transmission) > 0,
          自发光: '#' + (材质.emissive?.getHexString?.() ?? '000000')
        };
        if (!材质缺外观(外观)) continue;
        const 对象名 = 对象.name || 对象.type;
        const 材质名 = 材质.name || 材质.type;
        const 原因 = 白模放行(材质名);
        if (原因) {
          放行.push({ 对象: 对象名, 材质: 材质名, 原因 });
          continue;
        }
        if (命中.length < 20) 命中.push(对象名 + '｜' + 材质名);
        if (明细.length < 50) {
          明细.push({
            对象: 对象名,
            类型: 对象.type,
            几何: 对象.geometry?.type || '',
            材质: 材质名,
            颜色: 外观.颜色,
            有贴图: 外观.有贴图,
            有法线贴图: 外观.有法线贴图,
            有节点: 外观.有色节点,
            顶点色: 外观.顶点色,
            实例色: 外观.实例色,
            自发光: 外观.自发光,
            数量: 对象.isInstancedMesh ? 对象.count : 1
          });
        }
      }
    });
    白模 = 命中;
    白模明细 = 明细;
    放行明细 = 放行;
  };

  const 巡检 = () => {
    白模巡检();
    let 新增 = 0;
    场景.traverse((对象) => {
      if (!对象.isMesh && !对象.isPoints && !对象.isLine && !对象.isSprite) return;
      const 材质们 = Array.isArray(对象.material) ? 对象.material : [对象.material];
      for (const 材质 of 材质们) {
        if (!材质 || 已替换.has(材质)) continue;
        const 字段 = 坏节点字段(材质, 材质节点字段);
        if (!字段.length) continue;
        const 名称 = 材质.name || 材质.type || '(无名材质)';
        记录.error('[材质守护] 材质节点不是 TSL 节点，已替换为品红', 名称, 字段.join(','));
        失败.set(材质, { 名称, 字段, 对象: 对象.name || 对象.type });
        替换(对象, 材质);
        新增 += 1;
      }
    });
    if (新增) 刷新标记();
  };

  let 计时 = 0;
  const 句柄 = setInterval(() => {
    计时 += 轮询间隔;
    巡检();
    if (计时 >= 12000) clearInterval(句柄);
  }, 轮询间隔);
  巡检();
  刷新标记();

  return {
    巡检,
    停止() {
      clearInterval(句柄);
      console.error = 原error;
      THREE.NodeMaterial.prototype.setupOutput = 原setupOutput;
      if (节点原型 && 原build) 节点原型.build = 原build;
      标记.remove();
    },
    状态() {
      return { 失败数: 失败.size, 渲染错误数, 渲染错误分组: [...渲染错误分组].map(([键, 次数]) => ({ 键, 次数 })), 白模数: 白模.length, 白模: [...白模], 白模明细: 白模明细.map((项) => ({ ...项 })), 白模放行: 放行明细.map((项) => ({ ...项 })), 失败: [...失败.values()].map((项) => ({ 名称: 项.名称, 字段: 项.字段, 对象: 项.对象, 栈: 项.栈 || '' })), 最后错误 };
    }
  };
}
