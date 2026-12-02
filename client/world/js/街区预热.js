import { 规划预热批次 } from '../../../shared/domain/街区预热.js';

const 街区命名 = /^(SurveyedBuildingChunk|RoadMarkingsChunk|BoroughBuildings|Trees_|ShadowProxy$)/;
const 默认单批字节 = 4 * 1024 * 1024;
const 默认总预算字节 = 128 * 1024 * 1024;

function 收集项(scene) {
  const 项表 = [];
  const 已见 = new Set();
  scene.traverse((对象) => {
    const 几何 = 对象.geometry;
    if (!几何 || !几何.attributes || !几何.attributes.position) return;
    if (已见.has(几何.uuid)) return;
    const 名 = 对象.name || 对象.parent?.name || '';
    if (!街区命名.test(名)) return;
    已见.add(几何.uuid);
    let 字节 = 0;
    for (const 属性 of Object.values(几何.attributes)) 字节 += 属性.array?.byteLength ?? 0;
    if (几何.index) 字节 += 几何.index.array?.byteLength ?? 0;
    项表.push({ 键: 几何.uuid, 字节, 几何 });
  });
  return 项表;
}

function 上传几何(后端, 几何) {
  for (const 属性 of Object.values(几何.attributes)) 后端.createAttribute(属性);
  if (几何.index) 后端.createIndexAttribute(几何.index);
}

export function 创建街区预热(renderer, scene, 选项 = {}) {
  const 单批字节 = 选项.单批字节 ?? 默认单批字节;
  const 总预算字节 = 选项.总预算字节 ?? 默认总预算字节;
  const 进度 = { 完成: false, 取消: false, 几何: 0, 兆字节: 0, 毫秒: 0 };
  let 已开始 = false;

  function 开始() {
    if (已开始) return Promise.resolve(进度);
    已开始 = true;
    const 后端 = renderer.backend;
    if (!后端 || typeof 后端.createAttribute !== 'function') {
      进度.完成 = true;
      console.warn('[预热] 渲染后端不支持缓冲预建，跳过街区预热');
      return Promise.resolve(进度);
    }
    const 项表 = 收集项(scene);
    const 项索引 = new Map(项表.map((项) => [项.键, 项]));
    const 批次表 = 规划预热批次(项表, 单批字节, 总预算字节);
    const 起重 = performance.now();
    const 跑 = async () => {
      for (const 批次 of 批次表) {
        if (进度.取消) break;
        for (const 项 of 批次) {
          const 记录 = 项索引.get(项.键);
          if (!记录) continue;
          try {
            上传几何(后端, 记录.几何);
          } catch (错误) {
            console.warn('[预热] 缓冲预建失败', 错误);
          }
          进度.几何 += 1;
          进度.兆字节 += 项.字节 / 1048576;
        }
        await new Promise((完成) => requestAnimationFrame(() => 完成()));
      }
      进度.毫秒 = Math.round(performance.now() - 起重);
      进度.兆字节 = Math.round(进度.兆字节 * 10) / 10;
      进度.完成 = !进度.取消;
      console.info(`[预热] 街区几何 ${进度.几何} 个，${进度.兆字节}MB，${进度.毫秒}ms`);
    };
    跑();
    return Promise.resolve(进度);
  }

  function 停止() {
    进度.取消 = true;
  }

  return { 开始, 停止, 状态: () => ({ ...进度 }) };
}
