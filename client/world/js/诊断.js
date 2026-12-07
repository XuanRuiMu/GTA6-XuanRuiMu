const 存储键 = 'leonida.diagnostics';
const 采集间隔毫秒 = 2000;
const 缓冲上限 = 150;

const 诊断参数键 = '诊断';

export function 诊断开启() {
  try {
    const 参数 = new URLSearchParams(globalThis.location?.search || '');
    if (参数.get(诊断参数键) === '1' || 参数.get('diagnostics') === '1') return true;
  } catch {}
  try {
    return globalThis.localStorage?.getItem(存储键) === '1';
  } catch {
    return false;
  }
}

export function 设置诊断开关(开) {
  try {
    if (开) globalThis.localStorage?.setItem(存储键, '1');
    else globalThis.localStorage?.removeItem(存储键);
  } catch {}
  return 诊断开启();
}

function 分位(排序, 比例) {
  if (!排序.length) return 0;
  const 位 = Math.min(排序.length - 1, Math.max(0, Math.round((排序.length - 1) * 比例)));
  return 排序[位];
}

function 取画质档() {
  try {
    const 值 = globalThis.localStorage?.getItem('leonida.quality');
    if (!值) return '默认';
    try {
      const 解析 = JSON.parse(值);
      if (解析 && typeof 解析 === 'object') return String(解析.档位 ?? 解析.预设?.id ?? 值);
    } catch {}
    return 值;
  } catch {
    return '未知';
  }
}

export function 创建诊断({ 渲染器, 取材质守护, 记录 = console }) {
  const 帧时长 = [];
  const 行们 = [];
  let 上次采集 = performance.now();
  let 上次帧数 = 0;
  let 当前场景 = '街道';
  let 渲染统计 = { drawCalls: 0, 三角面: 0, 点: 0, 线: 0 };

  const 记录帧 = (毫秒) => {
    const 值 = Number(毫秒);
    if (!Number.isFinite(值) || 值 <= 0) return;
    帧时长.push(值);
    if (帧时长.length > 6000) 帧时长.splice(0, 帧时长.length - 6000);
  };

  const 重置渲染统计 = () => {
    if (渲染器?.info && typeof 渲染器.info.reset === 'function') 渲染器.info.reset();
  };

  const 记录渲染 = () => {
    const 信息 = 渲染器?.info;
    if (!信息) return;
    const 渲染 = 信息.render;
    渲染统计 = {
      drawCalls: Number(渲染?.calls ?? 渲染?.drawCalls) || 0,
      三角面: Number(渲染?.triangles) || 0,
      点: Number(渲染?.points) || 0,
      线: Number(渲染?.lines) || 0
    };
  };

  const 采集 = () => {
    const 现在 = performance.now();
    const 窗 = 现在 - 上次采集;
    const 帧数 = 帧时长.length;
    const 窗口帧 = 帧时长.slice(上次帧数);
    const 排序 = 窗口帧.slice().sort((甲, 乙) => 甲 - 乙);
    const 守卫 = 取材质守护?.();
    const 状态 = 守卫 && typeof 守卫.状态 === 'function' ? 守卫.状态() : { 白模数: 0, 白模明细: [] };
    const 行 = {
      时刻: new Date().toISOString(),
      场景: 当前场景,
      画质档: 取画质档(),
      渲染尺寸: {
        宽: 渲染器?.domElement?.width ?? 0,
        高: 渲染器?.domElement?.height ?? 0,
        像素比: Number(渲染器?.getPixelRatio?.() ?? 1)
      },
      fps: 窗 > 0 ? Number(((帧数 - 上次帧数) / 窗 * 1000).toFixed(1)) : 0,
      帧时间: {
        p50: Number(分位(排序, 0.5).toFixed(2)),
        p95: Number(分位(排序, 0.95).toFixed(2)),
        最大: Number((排序[排序.length - 1] ?? 0).toFixed(2)),
        样本: 窗口帧.length
      },
      绘制: 渲染统计,
      内存: {
        js堆MB: Number(((globalThis.performance?.memory?.usedJSHeapSize ?? 0) / 1048576).toFixed(1))
      },
      白模数: Number(状态.白模数) || 0,
      白模: (状态.白模明细 ?? []).slice(0, 20)
    };
    上次采集 = 现在;
    上次帧数 = 帧数;
    行们.push(行);
    if (行们.length > 缓冲上限) 行们.splice(0, 行们.length - 缓冲上限);
    记录.log('[诊断] ' + JSON.stringify(行));
    return 行;
  };

  const 计时器 = setInterval(采集, 采集间隔毫秒);

  const 导出 = () => 行们.map((行) => JSON.stringify(行)).join('\n');

  const 导出对象 = () => 行们.slice();

  const 下载 = (文件名 = 'gta6-诊断.txt') => {
    const 文本 = 导出();
    if (!文本) return false;
    const 包 = new Blob([文本], { type: 'text/plain;charset=utf-8' });
    const 地址 = URL.createObjectURL(包);
    const 链 = document.createElement('a');
    链.href = 地址;
    链.download = 文件名;
    链.click();
    setTimeout(() => URL.revokeObjectURL(地址), 10000);
    return true;
  };

  const 句柄 = {
    记录帧,
    重置渲染统计,
    记录渲染,
    采集,
    导出,
    导出对象,
    下载,
    开启: () => 设置诊断开关(true),
    关闭: () => 设置诊断开关(false),
    设置场景: (名) => { 当前场景 = String(名 || '街道'); },
    清空: () => { 行们.length = 0; 帧时长.length = 0; 上次帧数 = 0; 上次采集 = performance.now(); },
    停止: () => clearInterval(计时器)
  };

  globalThis.__GTA6诊断 = 句柄;
  return 句柄;
}
