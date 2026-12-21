import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { 启动实机环境, 等待世界就绪, 唤醒帧循环, 建记录 } from './实机环境.mjs';

const 世界端口 = 8796;
const 页面端口 = 5196;
const 数据目录 = resolve('临时文件/P-W-实机');
const 账户 = '9a1b7c5e-0000-4000-8000-00000000a001';
const 存档库路径 = resolve('data/gta6.sqlite');
const 节点密码 = 'local-development-secret-change-me-32-bytes-minimum';

process.env.GTA6_JWT_SECRET = 节点密码;
await mkdir(数据目录, { recursive: true });
const { tsImport } = await import('tsx/esm/api');
const { 本地账号桥 } = await tsImport(pathToFileURL(resolve('server/persistence/账号桥接.ts')).href, import.meta.url);
const { 初始玩家存档 } = await tsImport(pathToFileURL(resolve('shared/domain/玩家状态.ts')).href, import.meta.url);
const { 建规范快照, 权威表SQLite建表语句 } = await tsImport(pathToFileURL(resolve('server/persistence/存档库.ts')).href, import.meta.url);

const 桥 = 本地账号桥();
const 票 = 桥.sign(账户, 'LUCIA_E2E');
const 存档 = { ...初始玩家存档(), cash: 20000, saveVersion: Date.now(), weapons: { fists: { magazine: 0, reserve: 0 }, smg: { magazine: 400, reserve: 400 } }, currentWeapon: 'smg' };
const 库 = new DatabaseSync(存档库路径);
库.exec(权威表SQLite建表语句);
const 快照 = 建规范快照(账户, 存档, Number(存档.saveVersion) || 1, Date.now());
库.prepare('INSERT INTO "GTA6存档权威"(用户id, 修订号, 更新时间) VALUES(?, ?, ?) ON CONFLICT(用户id) DO UPDATE SET 修订号 = excluded.修订号, 更新时间 = excluded.更新时间')
  .run(账户, 快照.修订号 ?? 1, Date.now());
库.prepare('INSERT INTO "GTA6玩家快照"(用户id, 快照, 更新时间) VALUES(?, ?, ?) ON CONFLICT(用户id) DO UPDATE SET 快照 = excluded.快照, 更新时间 = excluded.更新时间')
  .run(账户, JSON.stringify(快照), Date.now());
库.close();

const 记录 = 建记录();
const 等 = 毫秒 => new Promise(完成 => setTimeout(完成, 毫秒));
let 环境;
let 上下文;
for (let 次 = 1; !环境; 次++) {
  try {
    环境 = await 启动实机环境({ 世界端口, 页面端口, 数据目录, 用途: 'P-W 三档实机' });
  } catch (错) {
    if (!String(错?.message ?? '').includes('浏览器锁') || 次 >= 5) throw 错;
    console.log(`浏览器锁被别的线程占用，第 ${次} 次等待 150 秒后重试`);
    await 等(150_000);
  }
}
const 浏览器错误 = [];
try {
  上下文 = await 环境.浏览器.newContext({ viewport: { width: 1280, height: 720 } });
  await 上下文.addInitScript(({ 票值 }) => {
    localStorage.setItem('leonida.token', 票值);
    localStorage.setItem('leonida.character', 'lucia');
    localStorage.setItem('leonida.tutorial.enabled', '0');
    localStorage.setItem('leonida.autoLogin', '1');
  }, { 票值: 票 });
  const 页 = await 上下文.newPage();
  页.on('pageerror', 错 => 浏览器错误.push(`pageerror:${错.message}`));
  页.on('console', 消息 => { if (消息.type() === 'error') 浏览器错误.push(`console:${消息.text()}`); });
  await 页.goto(环境.地址, { waitUntil: 'domcontentloaded' });
  await 等待世界就绪(页);
  await 唤醒帧循环(页);
  await 等(2500);
  await 等待世界就绪(页);

  const 诊断 = await 页.evaluate(() => {
    const 自己 = window.__leonidaWorld?.快照?.self;
    return { id: 自己?.id ?? null, 武器: 自己?.weapon ?? null, 持有: Object.keys(自己?.weapons ?? {}), 现金: 自己?.cash ?? null, 弹药: 自己?.weapons?.smg?.magazine ?? null };
  });
  console.log('诊断', JSON.stringify(诊断));
  记录.记('持枪就绪', 诊断.武器 === 'smg', 诊断);

  await 页.evaluate(() => {
    window.__档位震动 = { 次数: 0, 峰值: 0 };
    const 相机 = window.__game?.相机系统;
    if (相机 && typeof 相机.震动 === 'function' && !相机.__P档位计数) {
      const 原 = 相机.震动.bind(相机);
      相机.__P档位计数 = true;
      相机.震动 = (峰值, 秒) => {
        window.__档位震动.次数 += 1;
        window.__档位震动.峰值 = Number(峰值);
        return 原(峰值, 秒);
      };
    }
    window.__三档计数 = { 服务端: 0, 客户端: 0, 开火: 0 };
    const 自己 = () => window.__leonidaWorld?.快照?.self?.id;
    window.addEventListener('leonida:world-event', 事件 => {
      const 详情 = 事件?.detail;
      if (详情?.type === 'combat:shot' && 详情.actorId === 自己()) window.__三档计数.服务端 += 1;
    });
    window.addEventListener('leonida:bullet-impact', () => { window.__三档计数.客户端 += 1; });
    window.addEventListener('leonida:fire', () => { window.__三档计数.开火 += 1; });
  });

  const 计数清零 = () => 页.evaluate(() => { window.__三档计数 = { 服务端: 0, 客户端: 0, 开火: 0 }; window.__档位震动 = { 次数: 0, 峰值: 0 }; });
  const 读计数 = async () => ({ ...(await 页.evaluate(() => window.__三档计数)), 震动: await 页.evaluate(() => window.__档位震动) });
  const 设瞄准 = 开 => 页.evaluate(值 => window.__game?.战斗输入?.设置键鼠?.({ 瞄准: 值 }), 开);
  const 后坐读数 = () => 页.evaluate(() => {
    const 相机 = window.__game?.相机系统?.camera;
    return 相机 ? { 俯仰: Number(相机.rotation.x.toFixed(4)), 偏航: Number(相机.rotation.y.toFixed(4)) } : null;
  });

  await 页.mouse.move(640, 360);
  await 页.mouse.click(640, 360);
  await 等(600);

  await 计数清零();
  const 连发前 = await 后坐读数();
  await 页.mouse.down({ button: 'left' });
  await 等(2000);
  await 页.mouse.up({ button: 'left' });
  const 连发后 = await 后坐读数();
  const 连发 = await 读计数();
  记录.记('连发_按住两秒', 连发.震动.次数 >= 15, { ...连发, 每秒钟响: +(连发.震动.次数 / 2).toFixed(2), 后坐: { 前: 连发前, 后: 连发后 } });

  await 等(700);
  await 计数清零();
  await 设瞄准(true);
  await 等(300);
  const 瞄准生效 = await 页.evaluate(() => window.__game?.战斗输入?.取状态?.().瞄准 === true);
  await 页.mouse.down({ button: 'left' });
  await 等(2000);
  await 页.mouse.up({ button: 'left' });
  await 设瞄准(false);
  const 精准 = await 读计数();
  记录.记('精准_瞄准按住两秒', 瞄准生效 && 精准.震动.次数 >= 4 && 精准.震动.次数 < 连发.震动.次数, { 瞄准生效, ...精准, 每秒钟响: +(精准.震动.次数 / 2).toFixed(2) });

  await 等(700);
  await 计数清零();
  for (let 次 = 0; 次 < 18; 次++) {
    await 页.mouse.down({ button: 'left' });
    await 等(35);
    await 页.mouse.up({ button: 'left' });
    await 等(85);
  }
  const 点射 = await 读计数();
  记录.记('点射_快速点按两秒', 点射.震动.次数 >= 4 && 点射.震动.次数 < 连发.震动.次数 && 点射.震动.次数 > 精准.震动.次数, { ...点射, 每秒钟响: +(点射.震动.次数 / 2).toFixed(2) });

  const 截图 = resolve(数据目录, 'P-W-三档实机.png');
  await 页.screenshot({ path: 截图, fullPage: false });
  记录.记('截图落盘', true, { 截图 });

  记录.记('浏览器控制台零错误', 浏览器错误.length === 0, { 错误数: 浏览器错误.length, 错误: 浏览器错误.slice(0, 5) });
  const 汇总 = 记录.汇总();
  await writeFile(resolve(数据目录, 'P-W-实机.json'), JSON.stringify({ 时间: new Date().toISOString(), 汇总, 步骤: 记录.步骤, 浏览器错误, 截图 }, null, 2));
  console.log(JSON.stringify(汇总, null, 2));
} finally {
  await 上下文?.close?.();
  await 环境?.关闭?.();
}
