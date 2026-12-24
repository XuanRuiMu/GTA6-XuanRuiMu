export function 创建点击节流(间隔毫秒 = 300, 时钟: () => number = () => (typeof performance === 'undefined' ? Date.now() : performance.now())): () => boolean {
  let 上次 = -Infinity;
  return () => {
    const 当前 = 时钟();
    if (当前 - 上次 < 间隔毫秒) return false;
    上次 = 当前;
    return true;
  };
}
