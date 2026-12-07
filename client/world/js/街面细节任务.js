const 默认工厂 = () => new Worker(new URL('./街面细节worker.js', import.meta.url), { type: 'module' });

export function 创建街面细节任务({ 工厂 = 默认工厂 } = {}) {
  const 工作线程 = 工厂();
  const 待答复 = new Map();
  let 序号 = 0;

  工作线程.onmessage = ({ data }) => {
    const 项 = 待答复.get(data?.编号);
    if (!项) return;
    待答复.delete(data.编号);
    if (data.失败) 项.拒绝(new Error(data.失败));
    else 项.兑现(data.结果);
  };
  工作线程.onerror = (事件) => {
    const 错 = new Error(String((事件 && 事件.message) || '街面细节 worker 异常'));
    for (const 项 of 待答复.values()) 项.拒绝(错);
    待答复.clear();
  };

  const 请求 = (类型, 数据, 转移 = []) => new Promise((兑现, 拒绝) => {
    const 编号 = ++序号;
    待答复.set(编号, { 兑现, 拒绝 });
    工作线程.postMessage({ 编号, 类型, 数据 }, 转移);
  });

  return {
    布放灯杆: (数据) => 请求('布放灯杆', 数据),
    布放树木: (数据) => 请求('布放树木', 数据),
    图集: (数据) => 请求('图集', 数据, [数据.像素.buffer]),
    销毁: () => 工作线程.terminate()
  };
}
