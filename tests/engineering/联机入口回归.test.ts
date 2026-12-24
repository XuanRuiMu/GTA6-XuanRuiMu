import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { 文本 as 中文 } from '../../client/locales/zh-CN.js';
import { 文本 as 英文 } from '../../client/locales/en-US.js';
import { 设置标签定义 } from '../../client/ui/设置与引导.js';
import { 暂停页签定义 } from '../../shared/domain/暂停菜单结构.js';

const 中文表: Record<string, string> = 中文;
const 英文表: Record<string, string> = 英文;
const 项目根 = fileURLToPath(new URL('../../', import.meta.url));
const 读文件 = (路径: string): string => readFileSync(`${项目根}${路径}`, 'utf8');

const 页面 = 读文件('index.html');
const 暂停面板 = 读文件('client/ui/界面/暂停/暂停面板.vue');
const 暂停源码 = 读文件('client/ui/暂停菜单.ts');
const 设置源码 = 读文件('client/ui/设置与引导.ts');
const 设置面板源码 = 读文件('client/ui/界面/设置/界面设置面板.vue');
const 账号源码 = 读文件('client/ui/账号界面.ts');

test('暂停菜单_六页签结构里没有联机标签也没有联机页', () => {
  const 编号表 = 暂停页签定义.map(项 => 项.编号);
  assert.deepEqual(编号表, ['地图', '游戏', '商店', '帮助', '摄影棚', '设置'], '页签只能是原版六项');
  assert.equal(编号表.includes('联机' as never), false, '联机不得成为页签');
  assert.equal(暂停面板.includes('pause-page-联机'), false, '联机页容器必须彻底删除，不是运行时移除');
  assert.equal(暂停面板.includes('pause-menu-online'), false, '平铺联机入口必须彻底删除');
  assert.equal(暂停源码.includes("'联机'"), false, '暂停菜单不得再出现联机字样');
  assert.equal(暂停源码.includes('渲染联机'), false, '联机页渲染必须删除');
  assert.equal(暂停源码.includes('pause-page-联机'), false, '暂停脚本不得再残留联机页引用');
  assert.ok(暂停面板.includes('id="pause-friends"'), '好友与任务面板入口需要保留');
  assert.ok(暂停面板.includes('id="pause-tab-help"'), '好友入口落在帮助页签');
  assert.ok(暂停源码.includes("绑定('pause-friends'"), '暂停菜单必须绑定好友面板按钮');
  assert.ok(暂停源码.includes("document.getElementById('social-panel')?.classList.remove('hidden')"), '好友面板按钮要显示社交面板');
  assert.ok(暂停源码.includes('加载好友'), '好友面板按钮要刷新好友');
  assert.equal(账号源码.includes("'pause-friends'"), false, '账号界面的好友面板死绑定已在 B4 清理，绑定职责归 暂停菜单.ts 的 绑定系统按钮');
  assert.equal(账号源码.includes("'pause-resume'") || 账号源码.includes("'pause-logout'"), false, '账号界面的暂停/登出死绑定由暂停菜单接管');
  assert.ok(账号源码.includes("'social-panel'"), '账号界面仍负责在认证回边时收起社交面板');
});

test('暂停菜单_联机相关旧文案仍然双语齐全但不渲染', () => {
  for (const 键 of ['暂停.联机', '暂停.在线玩家', '暂停.队伍状态', '暂停.队伍.无', '暂停.队伍.邀请', '暂停.队伍.已组队', '暂停.邀请组队', '暂停.打开好友面板', '暂停.刷新好友', '暂停.好友空']) {
    assert.notEqual(中文表[键], undefined, `缺少中文：${键}`);
    assert.notEqual(英文表[键], undefined, `缺少英文：${键}`);
  }
});

test('设置_反馈页签存在且提交走真实联机通道', () => {
  const 编号们 = 设置标签定义.map(定义 => 定义.编号);
  assert.equal(编号们.includes('反馈'), true, '设置缺少反馈页签');
  assert.deepEqual(编号们, ['显示', '画面', '音量', '控制', '游戏', '无障碍', '账号', '反馈', '关于']);
  assert.ok(设置面板源码.includes('设置页-反馈'), '反馈页签没有页面');
  assert.ok(设置源码.includes('创建反馈内容('), '反馈页签没有内容构建');
  assert.ok(设置源码.includes("from './意见反馈.js'"), '反馈页签没有挂载意见反馈模块');
  assert.ok(读文件('client/ui/意见反馈.ts').includes("发送('反馈:提交'"), '反馈没有提交到服务端');
});

test('玩家可见文案_不得出现防御性说明字样', () => {
  const 禁用字样 = ['自拟', '可玩性', '非真实', '派生', '未接入', '尚未提供', '服务器确认', '仅供测试', '内测', '复刻', '联机版', '不代表实际', '待补充', '可核验', '当前项目'];
  const 英文禁用字样 = [/self-authored/, /for playability/i, /not a real (video|item)/i, /is derived/i, /not wired/i, /not yet provided/i, /server-confirmed/i, /for testing only/i, /internal playtest/i, /replica of/i, /placeholder text/i];
  const 命中: string[] = [];
  for (const [键, 值] of Object.entries(中文 as Record<string, string>)) for (const 字样 of 禁用字样) if (值.includes(字样)) 命中.push(`zh-CN ${键}：${值}`);
  for (const [键, 值] of Object.entries(英文 as Record<string, string>)) for (const 规则 of 英文禁用字样) if (规则.test(值)) 命中.push(`en-US ${键}：${值}`);
  assert.deepEqual(命中, [], `玩家可见文案夹带防御性说明：\n${命中.join('\n')}`);
});

test('反多余内容_原版没有的说明与彩蛋仍然保持删除', () => {
  for (const 键 of ['设置.关于说明', '设置.关于作者', '设置.关于公司', '设置.关于语言', '手机.短视频.说明', '统计.标题', '手机.应用.统计', '收藏.彩蛋01', '收藏.彩蛋02']) {
    assert.equal(中文表[键], undefined, `多余的键又回来了：${键}`);
    assert.equal(英文表[键], undefined, `多余的键又回来了：${键}`);
  }
  assert.equal(页面.includes('内测版，所有数值为可玩性自拟数据'), false);
  assert.equal(页面.includes('侠盗猎车手开放世界联机作品'), false, 'meta 不得回退到自拟说明');
  assert.equal(暂停源码.includes('手机.应用.统计'), false, '暂停菜单不得重新渲染手机统计 App');
});

import { 建输入节拍, 推进输入节拍, 取输入序号, 建远端回放 } from '../../client/gameplay/世界客户端.js';
import { 阻尼收敛, 阻尼收敛角度, 网络校正参数, 第三人称控制器管理 } from '../../client/world/js/控制器.js';
import { 取瞬移标记, 清除瞬移标记 } from '../../client/world/js/模拟时钟.js';

test('联机_输入20Hz网格对齐且序号严格单调', () => {
  const 节拍 = 建输入节拍(0);
  const 抖动 = [7, 3, 9, 4, 6];
  const 网格: number[] = [];
  const 序号: number[] = [];
  let 现在 = 0;
  let 索引 = 0;
  while (现在 < 60000) {
    现在 += 抖动[索引 % 抖动.length];
    索引 += 1;
    const 推进 = 推进输入节拍(节拍, 现在);
    for (let 拍 = 0; 拍 < 推进.拍数; 拍 += 1) {
      网格.push(节拍.基准毫秒);
      序号.push(取输入序号(节拍));
    }
  }
  assert.ok(网格.length >= 1199 && 网格.length <= 1200, `60 秒必须 1200±1 拍（20Hz），实际 ${网格.length}`);
  assert.ok(网格.every(值 => 值 % 50 === 0), '每一拍必须落在 50ms 网格上，不得跟随时钟漂移');
  for (let 序 = 1; 序 < 网格.length; 序 += 1) assert.equal(网格[序] - 网格[序 - 1], 50, '相邻两拍间隔必须正好 50ms');
  序号.forEach((值, 序) => assert.equal(值, 序 + 1, '序号必须从 1 起严格 +1'));
  assert.equal(new Set(序号).size, 序号.length, '序号不得重复，服务端按 <= 丢弃重复/乱序');

  const 卡顿 = 建输入节拍(0);
  const 首拍 = 推进输入节拍(卡顿, 50);
  const 卡后 = 推进输入节拍(卡顿, 550);
  assert.equal(首拍.拍数, 1);
  assert.equal(卡后.拍数, 1, `卡顿 500ms 后最多补 1 拍，实际 ${卡后.拍数}`);
  assert.equal(卡顿.基准毫秒, 550, '补拍后必须重新贴回 50ms 网格');
  assert.equal(卡后.下次毫秒, 600);

  const 服务端源码 = 读文件('server/world/世界房间.ts');
  assert.ok(服务端源码.includes('input.sequence <= player.lastInputSequence'), '服务端必须继续丢弃重复/乱序/过时序号');
});

test('联机_远端实体按到达时间缓冲回放且不跳变', () => {
  const 回放 = 建远端回放();
  回放.压入(1000, [{ id: 'p2', position: { x: 0, y: 0, z: 0 }, heading: 0, alive: true }]);
  回放.压入(1050, [{ id: 'p2', position: { x: 0.5, y: 0, z: 0 }, heading: Math.PI / 2, alive: true }]);
  const 延迟 = 回放.取延迟毫秒();
  assert.ok(延迟 >= 100 && 延迟 <= 200, `回放延迟必须落在 100–200ms，实际 ${延迟}`);

  const 取 = (现在: number) => 回放.取回放(现在)[0] as { position: { x: number }; heading: number; alive: boolean };
  assert.equal(取(1100).position.x, 0, '未到回放时刻必须仍是首帧（收到不贴）');
  assert.ok(Math.abs(取(1000 + 延迟 + 50).position.x - 0.5) < 1e-9, '延迟到点必须已经回放到第二帧');
  assert.ok(Math.abs(取(1000 + 延迟 + 50).heading - Math.PI / 2) < 1e-9, '朝向同样按时间插值');
  assert.equal(取(1200).alive, true, '非位置字段取时间点上那帧');

  let 最大步 = 0;
  let 前 = 取(1000).position.x;
  for (let 毫秒 = 1000 + 1000 / 60; 毫秒 <= 1600; 毫秒 += 1000 / 60) {
    const 现 = 取(毫秒).position.x;
    最大步 = Math.max(最大步, Math.abs(现 - 前));
    前 = 现;
  }
  assert.ok(最大步 < 0.2, `回放必须连续：单帧最大位移 ${最大步.toFixed(4)} m`);
  assert.ok(最大步 < 0.25, `必须显著小于硬贴单帧 0.5 m（硬贴基准），实际 ${最大步.toFixed(4)}`);
});

test('联机_本地预测误差阻尼收敛而非阶跃', () => {
  const dt = 1 / 60;
  const 轨迹: number[] = [];
  let 位置 = 1;
  for (let 帧 = 0; 帧 < 90; 帧 += 1) {
    位置 = 阻尼收敛(位置, 0, dt, 网络校正参数.横向半衰期秒);
    轨迹.push(位置);
  }
  assert.ok(Math.abs(轨迹[0] - 0.87952) < 0.0005, `单帧残余必须 = 2^(-(1/60)/0.09) ≈ 0.87952，实际 ${轨迹[0].toFixed(5)}`);
  assert.ok(轨迹[0] > 0.85, '单帧最多收敛 12%，不得一步贴到目标');
  for (let 帧 = 1; 帧 < 5; 帧 += 1) assert.ok(Math.abs(轨迹[帧] / 轨迹[帧 - 1] - 轨迹[0]) < 1e-12, '每帧衰减比必须恒定（指数收敛）');
  assert.ok(轨迹[29] < 0.05, `30 帧残余必须 < 5%，实际 ${轨迹[29].toFixed(4)}`);
  const 角度 = 阻尼收敛角度(3, -3, dt, 网络校正参数.朝向半衰期秒);
  assert.ok(角度 > 3.02 && 角度 < 3.03, `从 3 到 -3 必须走 +0.283 的短弧，实际 ${角度.toFixed(4)}`);

  const 车 = { position: { x: 0, y: 0, z: 0 }, heading: 0 };
  const 假 = Object.create(第三人称控制器管理.prototype) as unknown as {
    仿真秒: number;
    activeMode: string;
    serverVehicleId: string | null;
    serverSwimming: boolean;
    serverParachuting: boolean;
    serverDiving: boolean;
    网络目标: unknown;
    getActiveEntity(): { position: { x: number; y: number; z: number }; heading: number };
    同步高度(): number;
    同步服务器位置(位置: { x: number; y: number; z: number }, 朝向?: number): void;
    应用网络校正(dt: number): void;
  };
  假.仿真秒 = 0;
  假.activeMode = 'car';
  假.serverVehicleId = 'v1';
  假.serverSwimming = false;
  假.serverParachuting = false;
  假.serverDiving = false;
  假.getActiveEntity = () => 车;
  假.同步高度 = () => 0;
  清除瞬移标记(车);
  假.同步服务器位置({ x: 0.2, y: 0, z: 0 }, 0);
  assert.equal(车.position.x, 0, '同步服务器位置只能记录权威目标，不得硬贴');
  for (let 帧 = 0; 帧 < 3; 帧 += 1) {
    假.仿真秒 += dt;
    假.应用网络校正(dt);
  }
  assert.ok(车.position.x > 0.05 && 车.position.x < 0.1, `三帧只收敛 12%^3≈32%，实际位移 ${车.position.x.toFixed(4)} m`);
  assert.equal(取瞬移标记(车), false, '小误差不得走传送路径');

  清除瞬移标记(车);
  假.同步服务器位置({ x: 3.5, y: 0, z: 0 }, 0.4);
  假.仿真秒 += dt;
  假.应用网络校正(dt);
  assert.equal(车.position.x, 3.5, '横向误差 ≥ 2m 必须立即走修正路径');
  assert.equal(取瞬移标记(车), true, '修正路径必须打瞬移标记');
  assert.equal(假.网络目标, null, '修正后必须清空目标，不留两套');
});

test('联机_旧同步路径已删除只剩一条权威路径', () => {
  const 客户端源码 = 读文件('client/gameplay/世界客户端.ts');
  assert.equal(客户端源码.includes('setInterval(this.输入定时器, 25)'), false, '20Hz 节拍器不得退回 setInterval(25)');
  assert.equal(客户端源码.includes('private 序列 = 0'), false, '序号必须只有取输入序号 一个自增点');
  assert.ok(客户端源码.includes('推进输入节拍(this.输入节拍状态, 现在)'), '发送必须走对齐节拍器');
  assert.ok(客户端源码.includes('this.远端回放?.压入(现在毫秒(), snapshot.players)'), '快照只压入缓冲');
  const 控制器源码 = 读文件('client/world/js/控制器.js');
  const 起点 = 控制器源码.indexOf('  同步服务器位置(position, heading = 0) {');
  const 终点 = 控制器源码.indexOf('  应用网络校正(dt) {');
  assert.ok(起点 > 0 && 终点 > 起点, '同步服务器位置与应用网络校正必须都在');
  const 段 = 控制器源码.slice(起点, 终点);
  assert.equal(段.includes('ent.position.x ='), false, '同步服务器位置不得再硬写位置');
  assert.equal(段.includes('mesh.position'), false, '不得保留第二套写网格路径');
  const 更新段 = 控制器源码.slice(控制器源码.indexOf('  update(dt, elapsed) {'), 控制器源码.indexOf('  updatePerson('));
  assert.equal(更新段.split('this.应用网络校正(dt)').length - 1, 1, '固定步内必须且只能应用一次网络校正');
  assert.ok(更新段.includes('this.联机回放?.每固定步(dt)'), '远端回放必须由同一个固定步时钟驱动');
  const 节拍段 = 客户端源码.slice(客户端源码.indexOf('private 安排输入节拍(): void {'), 客户端源码.indexOf('private 发送输入(): void {'));
  assert.ok(节拍段.includes('if (this.已注销) return;'), '注销后节拍器不得继续递归');
  assert.ok(节拍段.includes('window.setTimeout'), '节拍必须自校正重排而不是 setInterval 固定间隔');
});
