import { 创建自适应画质, 安装性能诊断 } from './自适应画质.js';
import { 天气参数表 } from '../../../shared/domain/天气.js';
import { 分辨率缩放范围 } from '../../../shared/domain/性能预算.js';

const 画质接线常量 = Object.freeze({
  最小渲染缩放: 分辨率缩放范围.最小,
  最大渲染缩放: 分辨率缩放范围.最大,
  缩放写回步进: 0.004
});

function 夹缩放(值) {
  if (!Number.isFinite(值)) return 画质接线常量.最大渲染缩放;
  return Math.max(画质接线常量.最小渲染缩放, Math.min(画质接线常量.最大渲染缩放, 值));
}

export function 建树木风速源(取参数) {
  return () => {
    const 参数 = typeof 取参数 === 'function' ? 取参数() : null;
    const 风速 = Number(参数?.风速);
    return Number.isFinite(风速) ? 风速 : 天气参数表.晴.风速;
  };
}

export function 应用画质预算(预设, 依赖 = {}) {
  if (!预设 || typeof 预设 !== 'object') return null;
  if (typeof 依赖.设置剔除预算 === 'function') 依赖.设置剔除预算({ 档位: 预设.档位, 视距米: 预设.视距米 });
  if (typeof 依赖.设置后处理预算 === 'function') 依赖.设置后处理预算(预设.档位, 0);
  if (typeof 依赖.设置树阵画质 === 'function') 依赖.设置树阵画质(预设.档位);
  return 预设.档位;
}

export function 建每帧画质(控制器, 依赖 = {}) {
  const 取用户缩放 = typeof 依赖.取用户缩放 === 'function' ? 依赖.取用户缩放 : () => 1;
  const 写渲染缩放 = typeof 依赖.写渲染缩放 === 'function' ? 依赖.写渲染缩放 : null;
  let 上次写入 = null;
  return {
    每帧(帧dt, 毫秒) {
      if (!控制器) return null;
      控制器.记录帧(毫秒);
      const 用户缩放 = Number(取用户缩放());
      const 基缩放 = 控制器.推进渲染缩放(帧dt);
      const 缩放 = 夹缩放(基缩放 * (Number.isFinite(用户缩放) && 用户缩放 > 0 ? 用户缩放 : 1));
      if (写渲染缩放 && (上次写入 === null || Math.abs(缩放 - 上次写入) >= 画质接线常量.缩放写回步进)) {
        上次写入 = 缩放;
        写渲染缩放(缩放);
      }
      return 缩放;
    },
    已写缩放: () => 上次写入,
    重置() { 上次写入 = null; }
  };
}

export function 同步控制器档位(控制器, 档位, 来源 = '用户') {
  if (!控制器 || 来源 === '自适应') return false;
  if (控制器.档位 === 档位) return false;
  return 控制器.设置档位(档位) === true;
}

export function 建画质控制器(选项 = {}) {
  const 控制器 = 创建自适应画质(选项);
  const 诊断 = 选项.安装诊断 === false ? null : 安装性能诊断(控制器);
  return { 控制器, 诊断 };
}

export { 画质接线常量 };
