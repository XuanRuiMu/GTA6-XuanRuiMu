import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import {
  记录静默异常,
  静默异常次数,
  静默异常统计,
  重置静默异常,
  读本地,
  写本地,
  删本地,
  取错误消息,
  type 存储接口
} from '../../shared/domain/静默异常.js';
import { 日志实例 } from '../../shared/domain/日志.js';

const 项目根 = fileURLToPath(new URL('../../', import.meta.url));
const 扫描目录 = ['client', 'server', 'shared', 'desktop'];
const 排除目录 = new Set(['node_modules', 'dist', '.git', 'Leonida', 'SlopNewYork']);
const 记日志标志 = ['记录静默异常(', '记录语音日志(', 'console.error(', 'throw ', '日志实例().错误('];

function 列源文件(目录: string): string[] {
  const 结果: string[] = [];
  const 递归 = (当前: string): void => {
    for (const 项 of readdirSync(当前, { withFileTypes: true })) {
      if (排除目录.has(项.name)) continue;
      const 路径 = join(当前, 项.name);
      if (项.isDirectory()) 递归(路径);
      else if (/\.(ts|js|mjs|cjs)$/.test(项.name)) 结果.push(路径);
    }
  };
  递归(join(项目根, 目录));
  return 结果;
}

function 记录了的(体: string): boolean {
  return 记日志标志.some((标志) => 体.includes(标志));
}

function 配块(源: string, 起点: number): number {
  let 深 = 0;
  for (let 序 = 起点; 序 < 源.length; 序++) {
    if (源[序] === '{') 深++;
    else if (源[序] === '}') {
      深--;
      if (深 === 0) return 序;
    }
  }
  return -1;
}

function 配括号(源: string, 起点: number): number {
  let 深 = 0;
  for (let 序 = 起点; 序 < 源.length; 序++) {
    if (源[序] === '(') 深++;
    else if (源[序] === ')') {
      深--;
      if (深 === 0) return 序;
    }
  }
  return -1;
}

interface 站点 {
  文件: string;
  行: number;
  体: string;
}

function 扫catch(源: string, 文件 = ''): 站点[] {
  const 结果: 站点[] = [];
  let 游标 = 0;
  while ((游标 = 源.indexOf('catch', 游标)) !== -1) {
    if (/[A-Za-z0-9_$.]/.test(源[游标 - 1] ?? '')) {
      游标 += 5;
      continue;
    }
    let 位 = 游标 + 5;
    while (/\s/.test(源[位])) 位++;
    if (源[位] === '(') {
      const 闭 = 配括号(源, 位);
      if (闭 < 0) break;
      位 = 闭 + 1;
      while (/\s/.test(源[位])) 位++;
    }
    if (源[位] !== '{') {
      游标 += 5;
      continue;
    }
    const 终 = 配块(源, 位);
    if (终 < 0) break;
    结果.push({ 文件, 行: 源.slice(0, 游标).split('\n').length, 体: 源.slice(位 + 1, 终) });
    游标 = 位 + 1;
  }
  return 结果;
}

function 扫promiseCatch(源: string, 文件 = ''): 站点[] {
  const 结果: 站点[] = [];
  let 游标 = 0;
  while ((游标 = 源.indexOf('.catch(', 游标)) !== -1) {
    const 开 = 游标 + '.catch('.length;
    const 闭 = 配括号(源, 开 - 1);
    if (闭 < 0) break;
    const 参数 = 源.slice(开, 闭).trim();
    const 行 = 源.slice(0, 游标).split('\n').length;
    游标 = 闭;
    if (记录了的(参数)) continue;
    const 空 = /^\(\s*\w*\s*\)\s*=>\s*\{\s*\}$/.test(参数)
      || /^\(\s*\w*\s*\)\s*=>\s*\(\s*\{\s*\}\s*\)$/.test(参数)
      || /^\(\s*\w*\s*\)\s*=>\s*(null|undefined|false|0|''|""|void 0)$/.test(参数)
      || /^\w+\s*=>\s*\{\s*\}$/.test(参数);
    const 只警告 = /console\.warn/.test(参数);
    if (空 || 只警告) 结果.push({ 文件, 行, 体: 参数.replace(/\s+/g, ' ').slice(0, 160) });
  }
  return 结果;
}

test('静默吞错_扫描器能抓到空catch与只警告catch', () => {
  const 样本 = [
    'function 甲() { try { 跑(); } catch {} }',
    'function 乙() { try { 跑(); } catch (错误) { console.warn("失败", 错误); } }',
    'function 丙() { try { 跑(); } catch (错误) { 记录静默异常("模块", "事件", 错误); } }',
    'function 丁() { try { 跑(); } catch (错误) { 跑(); try { 再跑(); } catch {} } }'
  ].join('\n');
  const 站点 = 扫catch(样本);
  assert.equal(站点.length, 5, '扫描器必须连嵌套在 catch 体里的 catch 一起数');
  assert.equal(站点.filter((项) => 项.体.trim() === '').length, 2, '空 catch（含嵌套）应被识别');
  assert.equal(站点.filter((项) => 项.体.includes('console.warn') && !记录了的(项.体)).length, 1, '只警告的 catch 应被识别');
  assert.equal(站点.filter((项) => 记录了的(项.体)).length, 1, '记录日志的 catch 不应被判为吞错');
});

test('静默吞错_扫描器能抓到空promise catch与只警告promise catch', () => {
  const 样本 = [
    '甲().catch(() => {});',
    '乙().catch(() => ({}));',
    '丙().catch(() => null);',
    '丁().catch((错误) => { console.warn("失败", 错误); });',
    '戊().catch((错误) => { 记录静默异常("模块", "事件", 错误); });',
    '己().catch(() => { 标记失败(); })'
  ].join('\n');
  const 站点 = 扫promiseCatch(样本);
  assert.deepEqual(站点.map((项) => 项.行), [1, 2, 3, 4], '只该拦空返回与只警告；有显式副作用的 .catch 放行');
});

test('静默吞错_全仓不再有空catch与只警告catch', () => {
  const 空: string[] = [];
  const 只警告: string[] = [];
  for (const 目录 of 扫描目录) {
    for (const 文件 of 列源文件(目录)) {
      const 源 = readFileSync(文件, 'utf8');
      for (const 站点 of 扫catch(源, relative(项目根, 文件).replace(/\\/g, '/'))) {
        if (站点.体.trim() === '') 空.push(`${站点.文件}:${站点.行}`);
        else if (!记录了的(站点.体) && /console\.warn/.test(站点.体)) 只警告.push(`${站点.文件}:${站点.行}`);
      }
    }
  }
  assert.deepEqual(空, [], `这些 catch 是空地雷，异常被吞掉后功能坏了没人知道：\n${空.join('\n')}`);
  assert.deepEqual(只警告, [], `这些 catch 只打警告没有错误级记录与计数：\n${只警告.join('\n')}`);
});

test('静默吞错_全仓不再有空promise catch与只警告promise catch', () => {
  const 命中: string[] = [];
  for (const 目录 of 扫描目录) {
    for (const 文件 of 列源文件(目录)) {
      const 源 = readFileSync(文件, 'utf8');
      for (const 站点 of 扫promiseCatch(源, relative(项目根, 文件).replace(/\\/g, '/'))) 命中.push(`${站点.文件}:${站点.行} ${站点.体}`);
    }
  }
  assert.deepEqual(命中, [], `这些 .catch 把 Promise 拒绝吞掉了：\n${命中.join('\n')}`);
});

test('静默吞错_热路径站点的记录必须带频控', () => {
  const 表 = [
    { 文件: 'client/world/js/帧回调.js', 片段: "记录静默异常('帧回调', '回调异常', 错误, { 频控: 600" },
    { 文件: 'client/world/js/载具细节.js', 片段: "记录静默异常('载具细节', '帧异常', 错误, { 频控: 60" },
    { 文件: 'client/world/js/载具细节.js', 片段: "记录静默异常('载具细节', '同步车况失败', 错误, { 频控: 60" },
    { 文件: 'client/world/js/载具细节.js', 片段: "记录静默异常('载具细节', '玩家位置读取失败', 错误, { 频控: 600" },
    { 文件: 'client/world/js/绘制计数器.ts', 片段: "记录静默异常('绘制', '每帧钩子失败', 错误, { 频控: 300" },
    { 文件: 'client/input/意图.js', 片段: "记录静默异常('输入', '意图提供者失败', 错误, { 频控: 300" },
    { 文件: 'client/world/js/摄像机.js', 片段: "记录静默异常('摄像机', '碰撞震动失败', 错误, { 频控: 60" }
  ];
  const 缺 = 表.filter((项) => !readFileSync(join(项目根, 项.文件), 'utf8').includes(项.片段));
  assert.deepEqual(缺.map((项) => `${项.文件} ${项.片段}`), [], '热路径（每帧/每事件）上的错误级记录必须带频控，否则会 60 次/秒刷日志');
});

test('静默吞错_被点名的退化热点必须记录错误级日志', () => {
  const 断言表 = [
    { 文件: 'client/gameplay/世界客户端.ts', 片段: "记录静默异常('成就', '推进失败', 错误" },
    { 文件: 'client/gameplay/世界客户端.ts', 片段: "记录静默异常('好友', '列表加载失败', 错误" },
    { 文件: 'client/gameplay/世界客户端.ts', 片段: "记录静默异常('字幕', '语音合成播放失败', 错误" },
    { 文件: 'client/world/js/帧回调.js', 片段: "记录静默异常('帧回调', '回调异常', 错误" },
    { 文件: 'client/world/js/载具细节.js', 片段: "记录静默异常('载具细节', '帧异常', 错误" },
    { 文件: 'client/world/js/控制器.js', 片段: "记录静默异常('控制器', '车辆模型加载失败', 错误" },
    { 文件: 'client/gameplay/手机系统.ts', 片段: "记录静默异常('手机', '截图失败', 错误" },
    { 文件: 'client/gameplay/手机系统.ts', 片段: "记录静默异常('手机', '铃声试听失败', 错误" },
    { 文件: 'client/gameplay/手机系统.ts', 片段: "记录静默异常('手机', '短信提示音失败', 错误" },
    { 文件: 'client/audio/音响引擎.ts', 片段: "记录静默异常('音响', '释放警笛声部失败', 错误" },
    { 文件: 'client/world/js/音频系统.js', 片段: "记录静默异常('音频', '引擎音源不可用', 错误" },
    { 文件: 'desktop/主进程.cjs', 片段: "记录静默异常('主进程', '端口文件写入失败', 错误" },
    { 文件: 'desktop/上游连接.cjs', 片段: "记录静默异常('上游连接', '会话记录失败', 错误" }
  ];
  const 缺 = 断言表.filter((项) => !readFileSync(join(项目根, 项.文件), 'utf8').includes(项.片段));
  assert.deepEqual(缺.map((项) => `${项.文件} ${项.片段}`), [], '这些点位的错误级记录被删掉了：异常会重新变成静默');
});

test('静默吞错_写入失败必须计入可读计数且不外抛', () => {
  重置静默异常();
  const 假存储: 存储接口 = {
    getItem: () => {
      throw new Error('storage-disabled');
    },
    setItem: () => {
      throw new Error('quota-exceeded');
    },
    removeItem: () => {
      throw new Error('storage-disabled');
    }
  };
  assert.equal(写本地('leonida.测试', '1', 假存储), false, '写入失败应返回 false 而不是抛出');
  assert.equal(读本地('leonida.测试', 假存储), null, '读取失败应返回 null');
  assert.equal(删本地('leonida.测试', 假存储), false, '删除失败应返回 false');
  assert.equal(静默异常次数('存储'), 3, '三次失败都要计入存储异常计数');
  const 统计 = 静默异常统计();
  const 键 = Object.keys(统计).filter((项) => 项.startsWith('存储｜'));
  assert.equal(键.length, 3, `每个键位单独计数，实际：${键.join(',')}`);
  const 错误条目 = 日志实例().条目({ 级别: '错误' }).filter((项) => 项.模块 === '存储');
  assert.ok(错误条目.length >= 3, '失败必须进错误级日志缓冲');
  assert.ok(错误条目.some((项) => 项.字段.错误 === 'storage-disabled'), '日志要带错误对象内容');
  assert.ok(错误条目.every((项) => typeof 项.字段.栈 === 'string' && 项.字段.栈.length > 0), '日志要带栈字段');
});

test('静默吞错_记录的次数可读且按频控只打首条', () => {
  重置静默异常();
  const 起始条数 = 日志实例().条目({ 模块: '吞错自检' }).length;
  for (let 次 = 0; 次 < 5; 次 += 1) 记录静默异常('吞错自检', '反复失败', new Error('repeat'), { 频控: 100 });
  assert.equal(静默异常次数('吞错自检', '反复失败'), 5, '计数要如实累加');
  assert.equal(静默异常次数('吞错自检'), 5, '按模块汇总要一致');
  const 新增 = 日志实例().条目({ 模块: '吞错自检' }).length - 起始条数;
  assert.equal(新增, 1, '频控期内只允许打首条，避免刷穿控制台');
  assert.equal(取错误消息(new Error('boom')), 'boom');
  assert.equal(取错误消息(null), '未提供错误对象');
  重置静默异常();
  assert.equal(静默异常次数(), 0);
});

test('静默吞错_桌面主进程侧的记录器同样计数并上报错误级', () => {
  const 桌面 = createRequire(import.meta.url)(join(项目根, 'desktop/静默异常.cjs')) as {
    记录静默异常: (模块: string, 事件: string, 错误: unknown, 选项?: { 频控?: number }) => number;
    静默异常次数: (模块?: string, 事件?: string) => number;
  };
  const 原错误 = console.error;
  const 抓到: unknown[][] = [];
  console.error = (...参数: unknown[]) => {
    抓到.push(参数);
  };
  try {
    assert.equal(桌面.记录静默异常('桌面自检', '失败', new Error('boom')), 1);
    for (let 次 = 0; 次 < 30; 次 += 1) 桌面.记录静默异常('桌面自检', '压缩', new Error('again'), { 频控: 10 });
  } finally {
    console.error = 原错误;
  }
  assert.equal(桌面.静默异常次数('桌面自检', '压缩'), 30, '桌面侧计数必须如实累加');
  assert.equal(抓到.length, 5, '频控 10 时 30 次只允许打首条 + 10/20/30 三条，外加另一事件的 1 条');
  const 首条 = JSON.parse(String(抓到[0][1])) as { 错误: string; 栈: string };
  assert.equal(首条.错误, 'boom');
  assert.ok(首条.栈.includes('boom'), '桌面侧日志要带栈');
});

test('静默吞错_画质初始档位只信玩家写下的选择', async () => {
  const 画质 = await import('../../client/ui/画质设置.js');
  assert.equal(画质.初始有效档位('high', 'low'), 'high', '显式选择遇旧的运行档位残留必须听玩家的');
  assert.equal(画质.初始有效档位('low', 'high'), 'low', '显式选择不得被旧的运行档位抬高');
  assert.equal(画质.初始有效档位('auto', 'low'), 'low', '自动档才读运行档位');
  assert.equal(画质.初始有效档位('auto', ''), 画质.默认画质档位(), '自动档没有运行档位时回探测默认值');
});
