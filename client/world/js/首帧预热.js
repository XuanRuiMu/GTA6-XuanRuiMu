export function 建首帧预热({ 渲染器, 场景, 相机, 准备 = null, 恢复 = null, 记录 = null }) {
  const 统计 = { 对象: 0, 毫秒: 0, 失败: 0 };

  async function 首屏编译(进度 = null) {
    const 起 = performance.now();
    let 上报 = 0;
    准备?.();
    try {
      await 渲染器.compileAsync(场景, 相机, null, (事件) => {
        const 总 = Math.max(1, Number(事件.total) || 1);
        const 已 = Math.min(总, Number(事件.loaded) || 0);
        统计.对象 = 总;
        if (!进度 || 已 - 上报 < 8) return;
        上报 = 已;
        进度(已, 总);
      });
    } catch (错误) {
      统计.失败 += 1;
      记录?.warn?.('[首帧预热] 首屏编译失败，退回首帧同步编译', 错误 instanceof Error ? 错误.message : 错误);
    } finally {
      恢复?.();
    }
    统计.毫秒 = Math.round(performance.now() - 起);
    进度?.(1, 1);
    记录?.info?.(`[首帧预热] 首屏 ${统计.对象} 组 ${统计.毫秒}ms`);
    return 统计;
  }

  return { 首屏编译, 统计 };
}
