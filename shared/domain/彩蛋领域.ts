import { 按类型取锚点 } from './地点注册表.js';
import { 约束世界坐标, 是可行走陆地, 是水域坐标, 水面高度 } from './罪恶都市世界.js';
import { 发现注册表 } from './潜水领域.js';
import { 归一游戏分钟 } from './世界时钟.js';

export type 彩蛋编号 = '字面蛋' | '传送门2002' | 'HADYOU' | '忍者神龟' | '寂静岭酒店' | '亚瑟帽' | '摩托艇狗';

export type 彩蛋台账 = Readonly<{
  编号: 彩蛋编号;
  名称键: string;
  台账条目: readonly string[];
  来源: readonly string[];
  触发摘要: string;
}>;

export const 彩蛋台账表: readonly 彩蛋台账[] = Object.freeze([
  Object.freeze({
    编号: '字面蛋' as const,
    名称键: '地标.塔顶.鸟巢',
    台账条目: Object.freeze(['IN-99', 'A-01', 'CN-04']),
    来源: Object.freeze(['国外《02-彩蛋与细节》A1 [S62][S67][S68][S66]', '国内《02-彩蛋与细节》§1.4 [S53][S71][S45]', '国内《02-彩蛋与细节》#99 [S45]']),
    触发摘要: '塔基检修台的鸟巢，拾起彩绘蛋再抛出，砸中过路车挡风玻璃'
  }),
  Object.freeze({
    编号: '传送门2002' as const,
    名称键: '提示.支线.线圈',
    台账条目: Object.freeze(['A-02', 'CN-01']),
    来源: Object.freeze(['国外《02-彩蛋与细节》A2 [S64][S68][S53][S48]', '国内《02-彩蛋与细节》§1.1 [S49][S59][S69][S70]']),
    触发摘要: '12 座 LPL 变电站拼出 LIFE IS PASSING ME BY，夜间到 Reactor 2 走进传送门'
  }),
  Object.freeze({
    编号: 'HADYOU' as const,
    名称键: '提示.支线.绿车',
    台账条目: Object.freeze(['A-07', 'IN-23', 'CN-02']),
    来源: Object.freeze(['国外《02-彩蛋与细节》A7 [S64][S67]', '国内《02-彩蛋与细节》§1.2 [S45][S53]', '国内《02-彩蛋与细节》#23 [S45]']),
    触发摘要: 'Vespucci 上锁别墅车库撬开后有绿色 1995 款跑车，车牌 HAD YOU'
  }),
  Object.freeze({
    编号: '忍者神龟' as const,
    名称键: '提示.支线.下水道',
    台账条目: Object.freeze(['A-10', 'CN-16']),
    来源: Object.freeze(['国外《02-彩蛋与细节》A10 [S61][S64]', '国内《02-彩蛋与细节》§1.10 [S52]']),
    触发摘要: '22:00 后下水道口的绿色微光，慢速靠近能看到四龟一鼠与披萨盒'
  }),
  Object.freeze({
    编号: '寂静岭酒店' as const,
    名称键: '提示.支线.海雾',
    台账条目: Object.freeze(['A-11', 'A-14-05']),
    来源: Object.freeze(['国外《02-彩蛋与细节》A11 [S63][S64]']),
    触发摘要: 'Crosstown 南部挂 For Sale 的废弃酒店，后门进屋即全城浓雾，保险箱 955214'
  }),
  Object.freeze({
    编号: '亚瑟帽' as const,
    名称键: '提示.拍卖.亚瑟帽',
    台账条目: Object.freeze(['A-12', 'CN-08', 'IN-90']),
    来源: Object.freeze(['国内《02-彩蛋与细节》§1.8 [S46][S45]', '国外《02-彩蛋与细节》A12 [S64][S65]', '国内《02-彩蛋与细节》#90 [S45]']),
    触发摘要: '盖尔霍恩港南部庭院旧货摊上亚瑟·摩根的牛仔帽，35 美元 / 很便宜两说并列'
  }),
  Object.freeze({
    编号: '摩托艇狗' as const,
    名称键: '提示.支线.摩托艇狗',
    台账条目: Object.freeze(['A-06', 'CN-06']),
    来源: Object.freeze(['国外《02-彩蛋与细节》A6 [S66][S67][S68][S21][S62]', '国内《02-彩蛋与细节》§1.6 [S53][S57]']),
    触发摘要: '离岸游泳时戴护目镜的狗开着水上摩托来接，带到岛上挖出现金箱'
  })
]);

export function 取彩蛋台账(编号: 彩蛋编号): 彩蛋台账 {
  const 条目 = 彩蛋台账表.find((项) => 项.编号 === 编号);
  if (!条目) throw new Error(`未登记的彩蛋：${编号}`);
  return 条目;
}

function 首锚点(设施: string): { id: string; x: number; z: number } {
  const 锚点 = 按类型取锚点(设施 as never)[0];
  if (!锚点) throw new Error(`彩蛋落点缺少 ${设施} 锚点`);
  return { id: 锚点.id, x: 锚点.x, z: 锚点.z };
}

function 最近发现点(点: { x: number; z: number }): { x: number; z: number } {
  let 结果 = 发现注册表[0] ?? { x: 0, z: 0 };
  let 最近 = Infinity;
  for (const 发现 of 发现注册表) {
    const 距离 = Math.hypot(发现.x - 点.x, 发现.z - 点.z);
    if (距离 < 最近) {
      最近 = 距离;
      结果 = 发现;
    }
  }
  return { x: 结果.x, z: 结果.z };
}

export function 朝水偏移(点: { x: number; z: number }, 米: number, 朝水: boolean): { x: number; z: number } {
  const 水 = 最近发现点(点);
  const 长 = Math.max(1e-6, Math.hypot(水.x - 点.x, 水.z - 点.z));
  const 方向 = 朝水 ? 1 : -1;
  return 约束世界坐标({ x: 点.x + ((水.x - 点.x) / 长) * 米 * 方向, z: 点.z + ((水.z - 点.z) / 长) * 米 * 方向 });
}

const 塔锚点 = 首锚点('信号塔');
const 水泥厂锚点 = 首锚点('水泥厂');
const 豪宅锚点 = 首锚点('豪宅');
const 码头锚点 = 首锚点('码头');
const 酒店锚点 = 首锚点('酒店');
const 营地锚点 = 首锚点('房车营地');

export const 鸟巢落点 = Object.freeze({ 锚点: 塔锚点.id, x: 朝水偏移(塔锚点, 3.2, false).x, z: 朝水偏移(塔锚点, 3.2, false).z, 离地米: 1.2 });
export const 反应堆落点 = Object.freeze({ 锚点: 水泥厂锚点.id, x: 朝水偏移(水泥厂锚点, 22, false).x, z: 朝水偏移(水泥厂锚点, 22, false).z });
export const 车库落点 = Object.freeze({ 锚点: 豪宅锚点.id, x: 朝水偏移(豪宅锚点, 8.5, false).x, z: 朝水偏移(豪宅锚点, 8.5, false).z });
export const 下水道落点 = Object.freeze({ 锚点: 码头锚点.id, x: 朝水偏移(码头锚点, 6, false).x, z: 朝水偏移(码头锚点, 6, false).z });
export const 酒店后门落点 = Object.freeze({ 锚点: 酒店锚点.id, x: 朝水偏移(酒店锚点, 9.5, false).x, z: 朝水偏移(酒店锚点, 9.5, false).z });
export const 旧货摊落点 = Object.freeze({ 锚点: 营地锚点.id, x: 朝水偏移(营地锚点, 6.5, false).x, z: 朝水偏移(营地锚点, 6.5, false).z });

export function 离岸最远点(): { x: number; z: number } {
  let 最远 = { x: 发现注册表[0]?.x ?? 0, z: 发现注册表[0]?.z ?? 0 };
  let 水深 = -1;
  for (const 发现 of 发现注册表) {
    const 值 = 离岸距离({ x: 发现.x, z: 发现.z });
    if (值 > 水深) {
      水深 = 值;
      最远 = { x: 发现.x, z: 发现.z };
    }
  }
  return 最远;
}

export const 狗船起点 = Object.freeze(离岸最远点());

export type 彩蛋落点 = Readonly<{ 编号: 彩蛋编号; 锚点: string; x: number; z: number; 离地米: number; 说明: string }>;

export const 彩蛋落点表: readonly 彩蛋落点[] = Object.freeze([
  Object.freeze({ 编号: '字面蛋' as const, 锚点: 鸟巢落点.锚点, x: 鸟巢落点.x, z: 鸟巢落点.z, 离地米: 鸟巢落点.离地米, 说明: '信号塔塔基检修台' }),
  Object.freeze({ 编号: '传送门2002' as const, 锚点: 反应堆落点.锚点, x: 反应堆落点.x, z: 反应堆落点.z, 离地米: 0, 说明: 'Reactor 2 站台' }),
  Object.freeze({ 编号: 'HADYOU' as const, 锚点: 车库落点.锚点, x: 车库落点.x, z: 车库落点.z, 离地米: 0, 说明: 'Vespucci 别墅车库' }),
  Object.freeze({ 编号: '忍者神龟' as const, 锚点: 下水道落点.锚点, x: 下水道落点.x, z: 下水道落点.z, 离地米: 0, 说明: '下水道排水口' }),
  Object.freeze({ 编号: '寂静岭酒店' as const, 锚点: 酒店后门落点.锚点, x: 酒店后门落点.x, z: 酒店后门落点.z, 离地米: 0, 说明: 'Marbelle 酒店后门' }),
  Object.freeze({ 编号: '亚瑟帽' as const, 锚点: 旧货摊落点.锚点, x: 旧货摊落点.x, z: 旧货摊落点.z, 离地米: 0, 说明: '庭院旧货摊' }),
  Object.freeze({ 编号: '摩托艇狗' as const, 锚点: 'qianshui', x: 狗船起点.x, z: 狗船起点.z, 离地米: 0, 说明: '离岸水域' })
]);

export function 取彩蛋落点(编号: 彩蛋编号): 彩蛋落点 {
  const 落点 = 彩蛋落点表.find((项) => 项.编号 === 编号);
  if (!落点) throw new Error(`未登记的彩蛋落点：${编号}`);
  return 落点;
}

export const 拼码短语 = 'LIFE IS PASSING ME BY';
export const 拼码字母: readonly string[] = Object.freeze(拼码短语.split('').filter((字) => 字 !== ' '));

export const 变电站字母分组: readonly string[] = Object.freeze(['LI', 'F', 'E', 'IS', 'P', 'A', 'SS', 'IN', 'G', 'ME', 'B', 'Y']);

export const 变电站候选设施: readonly string[] = Object.freeze(['信号塔', '水泥厂', '塔楼', '仓库', '码头']);

export const 变电站最小间距米 = 18;

export type 变电站 = Readonly<{ 站号: number; 锚点: string; x: number; z: number; 字母: string }>;

function 派生变电站(): readonly 变电站[] {
  const 候选 = 变电站候选设施.flatMap((设施) => 按类型取锚点(设施 as never).map((锚点) => ({ 锚点: 锚点.id, x: 锚点.x, z: 锚点.z })));
  const 合格 = 候选
    .filter((点) => 是可行走陆地(点) && !是水域坐标({ x: 点.x, y: 水面高度, z: 点.z }))
    .sort((甲, 乙) => 甲.锚点.localeCompare(乙.锚点));
  const 选定: { 锚点: string; x: number; z: number }[] = [];
  for (const 点 of 合格) {
    if (选定.length >= 变电站字母分组.length) break;
    if (选定.some((已选) => Math.hypot(已选.x - 点.x, 已选.z - 点.z) < 变电站最小间距米)) continue;
    选定.push(点);
  }
  if (选定.length < 变电站字母分组.length) throw new Error(`变电站候选不足：${选定.length}`);
  return Object.freeze(选定.map((点, 序) => Object.freeze({ 站号: 序 + 1, 锚点: 点.锚点, x: 点.x, z: 点.z, 字母: 变电站字母分组[序] })));
}

export const 变电站台: readonly 变电站[] = 派生变电站();
export const 变电站数 = 变电站台.length;

export type 拼码状态 = Readonly<{ 已拨: readonly number[]; 完成: boolean }>;

export const 拼码初始: 拼码状态 = Object.freeze({ 已拨: Object.freeze([]) as readonly number[], 完成: false });

export type 拨闸结果 = Readonly<{ 状态: 拼码状态; 接受: boolean; 重置: boolean; 亮站: readonly number[]; 拼出: string }>;

export function 已拼文字(已拨: readonly number[]): string {
  const 片段 = 已拨.map((站号) => 变电站台.find((站) => 站.站号 === 站号)?.字母 ?? '').join('');
  const 拼 = 拼码字母.join('');
  if (拼.startsWith(片段) === false) return '';
  return 片段;
}

export function 拨闸(状态: 拼码状态, 站号: number): 拨闸结果 {
  const 站 = 变电站台.find((项) => 项.站号 === 站号);
  if (!站) return Object.freeze({ 状态, 接受: false, 重置: false, 亮站: 状态.已拨, 拼出: 已拼文字(状态.已拨) });
  if (状态.完成 || 状态.已拨.includes(站号)) {
    return Object.freeze({ 状态, 接受: false, 重置: false, 亮站: 状态.已拨, 拼出: 已拼文字(状态.已拨) });
  }
  const 期望 = 状态.已拨.length + 1;
  if (站号 !== 期望) {
    const 空 = Object.freeze({ 已拨: Object.freeze([]) as readonly number[], 完成: false });
    return Object.freeze({ 状态: 空, 接受: false, 重置: true, 亮站: 空.已拨, 拼出: '' });
  }
  const 已拨 = Object.freeze([...状态.已拨, 站号]);
  const 完成 = 已拨.length === 变电站数;
  const 状态2 = Object.freeze({ 已拨, 完成 });
  return Object.freeze({ 状态: 状态2, 接受: true, 重置: false, 亮站: 已拨, 拼出: 已拼文字(已拨) });
}

export const 夜间开始分钟 = 20 * 60;
export const 夜间结束分钟 = 4 * 60;

export function 是夜间(游戏分钟: number): boolean {
  const 分 = 归一游戏分钟(游戏分钟);
  return 分 >= 夜间开始分钟 || 分 < 夜间结束分钟;
}

export const 传送门就绪半径米 = 6;

export function 传送门就绪(状态: 拼码状态, 游戏分钟: number, 玩家: { x: number; z: number }): boolean {
  if (!状态.完成) return false;
  if (!是夜间(游戏分钟)) return false;
  return Math.hypot(玩家.x - 反应堆落点.x, 玩家.z - 反应堆落点.z) <= 传送门就绪半径米;
}

export type 鸟巢阶段 = '远处' | '可拾取' | '已持蛋' | '已投出' | '已落地';

export const 鸟巢交互半径米 = 3;
export const 蛋抛初速米每秒 = 6.5;
export const 蛋抛仰角 = 0.22;
export const 蛋命中半径米 = 7;
export const 重力米每秒平方 = 9.8;

export type 抛掷参数 = Readonly<{ x: number; y: number; z: number; 朝向: number; 初速: number; 仰角: number }>;
export type 抛掷结果 = Readonly<{ 落点: { x: number; y: number; z: number }; 落地秒: number }>;

export function 求解抛掷(参数: 抛掷参数, 地面高度: number): 抛掷结果 {
  const 平面速 = Math.max(0, 参数.初速) * Math.cos(Math.max(-1.4, Math.min(1.4, 参数.仰角)));
  const 竖速 = Math.max(0, 参数.初速) * Math.sin(Math.max(-1.4, Math.min(1.4, 参数.仰角)));
  const 落差 = Math.max(0.05, 参数.y - 地面高度);
  const 秒 = (竖速 + Math.sqrt(竖速 * 竖速 + 2 * 重力米每秒平方 * 落差)) / 重力米每秒平方;
  return Object.freeze({
    落点: Object.freeze({
      x: 参数.x + Math.sin(参数.朝向) * 平面速 * 秒,
      y: 地面高度,
      z: 参数.z + Math.cos(参数.朝向) * 平面速 * 秒
    }),
    落地秒: 秒
  });
}

export function 命中车辆(落点: { x: number; z: number }, 车辆们: readonly { x: number; z: number }[], 半径米: number = 蛋命中半径米): number {
  let 命中 = -1;
  let 最近 = 半径米;
  for (let 序 = 0; 序 < 车辆们.length; 序++) {
    const 车 = 车辆们[序];
    if (!Number.isFinite(车.x) || !Number.isFinite(车.z)) continue;
    const 距离 = Math.hypot(车.x - 落点.x, 车.z - 落点.z);
    if (距离 <= 最近) {
      最近 = 距离;
      命中 = 序;
    }
  }
  return 命中;
}

export function 推进鸟巢(阶段: 鸟巢阶段, 事件: '拾起' | '抛出' | '落地' | '重置'): 鸟巢阶段 {
  if (事件 === '重置') return '可拾取';
  if (阶段 === '远处') return 事件 === '拾起' ? '已持蛋' : '远处';
  if (阶段 === '可拾取') return 事件 === '拾起' ? '已持蛋' : '可拾取';
  if (阶段 === '已持蛋') return 事件 === '抛出' ? '已投出' : '已持蛋';
  if (阶段 === '已投出') return 事件 === '落地' ? '已落地' : '已投出';
  return '已落地';
}

export type 撬门阶段 = '锁着' | '撬开中' | '开着';

export const 撬门时长秒 = 0.8;
export const 车库交互半径米 = 3.5;

export function 推进撬门(阶段: 撬门阶段, 经过秒: number, 触发: boolean): 撬门阶段 {
  if (阶段 === '锁着') return 触发 ? '撬开中' : '锁着';
  if (阶段 === '撬开中') return 经过秒 >= 撬门时长秒 ? '开着' : '撬开中';
  return '开着';
}

export function 门开度(阶段: 撬门阶段, 经过秒: number): number {
  if (阶段 === '锁着') return 0;
  if (阶段 === '开着') return 1;
  return Math.max(0, Math.min(1, 经过秒 / 撬门时长秒));
}

export type 龟群阶段 = '无' | '隐匿' | '探头' | '围观';

export const 龟群开始分钟 = 22 * 60;
export const 龟群结束分钟 = 4 * 60;
export const 龟群慢速阈值 = 2;
export const 龟群围观半径米 = 6;
export const 龟群隐匿半径米 = 12;
export const 龟群冷却秒 = 20;

export type 龟群输入 = Readonly<{ 距离: number; 速度: number; 冷却剩余秒: number }>;
export type 龟群结果 = Readonly<{ 阶段: 龟群阶段; 冷却剩余秒: number }>;

export function 龟群显示(游戏分钟: number): boolean {
  const 分 = 归一游戏分钟(游戏分钟);
  return 分 >= 龟群开始分钟 || 分 < 龟群结束分钟;
}

export function 推进龟群(当前: 龟群阶段, 输入: 龟群输入): 龟群结果 {
  if (输入.距离 > 龟群隐匿半径米) return Object.freeze({ 阶段: '无' as const, 冷却剩余秒: 0 });
  const 冷却 = Math.max(0, 输入.冷却剩余秒);
  if (冷却 > 0) return Object.freeze({ 阶段: '隐匿' as const, 冷却剩余秒: 冷却 });
  if (输入.速度 > 龟群慢速阈值) return Object.freeze({ 阶段: '隐匿' as const, 冷却剩余秒: 龟群冷却秒 });
  if (输入.距离 <= 龟群围观半径米) return Object.freeze({ 阶段: '围观' as const, 冷却剩余秒: 0 });
  if (当前 === '围观') return Object.freeze({ 阶段: '围观' as const, 冷却剩余秒: 0 });
  return Object.freeze({ 阶段: '探头' as const, 冷却剩余秒: 0 });
}

export const 保险箱码 = '955214';
export const 保险箱码位数 = 6;
export const 酒店交互半径米 = 4;
export const 浓雾目标密度 = 0.02;
export const 浓雾爬升秒 = 2.5;

export type 键盘状态 = Readonly<{ 输入: string; 开锁: boolean }>;
export type 键盘结果 = Readonly<{ 状态: 键盘状态; 判定: '继续' | '正确' | '错误' | '已开' }>;

export function 键盘输入(状态: 键盘状态, 键: string): 键盘结果 {
  if (状态.开锁) return Object.freeze({ 状态, 判定: '已开' as const });
  if (键 === '清除') return Object.freeze({ 状态: Object.freeze({ 输入: '', 开锁: false }), 判定: '继续' as const });
  if (键 === '退格') return Object.freeze({ 状态: Object.freeze({ 输入: 状态.输入.slice(0, -1), 开锁: false }), 判定: '继续' as const });
  if (!/^[0-9]$/.test(键)) return Object.freeze({ 状态, 判定: '继续' as const });
  const 输入 = (状态.输入 + 键).slice(0, 保险箱码位数);
  if (输入.length < 保险箱码位数) return Object.freeze({ 状态: Object.freeze({ 输入, 开锁: false }), 判定: '继续' as const });
  if (输入 === 保险箱码) return Object.freeze({ 状态: Object.freeze({ 输入, 开锁: true }), 判定: '正确' as const });
  return Object.freeze({ 状态: Object.freeze({ 输入: '', 开锁: false }), 判定: '错误' as const });
}

export function 浓雾密度(原密度: number, 浓雾秒: number): number {
  if (浓雾秒 <= 0) return 原密度;
  const 比例 = Math.min(1, 浓雾秒 / 浓雾爬升秒);
  const 目标 = Math.max(原密度, 浓雾目标密度);
  return 原密度 + (目标 - 原密度) * 比例;
}

export const 亚瑟帽要价 = 35;
export const 帽子摊位半径米 = 3;

export type 议价判定 = '可买' | '不够钱' | '已买';

export function 议价(口袋现金: number, 已成交: boolean): 议价判定 {
  if (已成交) return '已买';
  return Number.isFinite(口袋现金) && 口袋现金 >= 亚瑟帽要价 ? '可买' : '不够钱';
}

export type 狗船阶段 = '未出现' | '驶来' | '等待' | '航行' | '到岛' | '已挖出';

export const 狗船出现离岸米 = 25;
export const 狗船停靠距离米 = 6;
export const 狗船等待超时秒 = 25;
export const 狗船航程秒 = 8;
export const 狗船航行速度米每秒 = 14;

export type 狗船输入 = Readonly<{ 离岸米: number; 距玩家米: number; 等待秒: number; 航行秒: number }>;
export type 狗船结果 = Readonly<{ 阶段: 狗船阶段; 重置: boolean }>;

export function 推进狗船(当前: 狗船阶段, 输入: 狗船输入, 已上船: boolean): 狗船结果 {
  if (当前 === '已挖出') return Object.freeze({ 阶段: '已挖出' as const, 重置: false });
  if (当前 === '到岛') return Object.freeze({ 阶段: 已上船 ? ('已挖出' as const) : ('到岛' as const), 重置: false });
  if (当前 === '航行') return Object.freeze({ 阶段: 输入.航行秒 >= 狗船航程秒 ? ('到岛' as const) : ('航行' as const), 重置: false });
  if (当前 === '等待') {
    if (已上船) return Object.freeze({ 阶段: '航行' as const, 重置: false });
    if (输入.等待秒 >= 狗船等待超时秒) return Object.freeze({ 阶段: '未出现' as const, 重置: true });
    return Object.freeze({ 阶段: '等待' as const, 重置: false });
  }
  if (当前 === '驶来') {
    if (输入.距玩家米 <= 狗船停靠距离米) return Object.freeze({ 阶段: '等待' as const, 重置: false });
    return Object.freeze({ 阶段: '驶来' as const, 重置: false });
  }
  if (输入.离岸米 >= 狗船出现离岸米) return Object.freeze({ 阶段: '驶来' as const, 重置: false });
  return Object.freeze({ 阶段: '未出现' as const, 重置: false });
}

export function 离岸距离(点: { x: number; z: number }, 最大米: number = 260, 步长米: number = 10): number {
  let 最近 = 最大米;
  for (let 方向 = 0; 方向 < 8; 方向++) {
    const 角 = (Math.PI / 4) * 方向;
    for (let 距离 = 步长米; 距离 <= 最大米; 距离 += 步长米) {
      const 采样 = { x: 点.x + Math.sin(角) * 距离, z: 点.z + Math.cos(角) * 距离 };
      if (是可行走陆地(采样)) {
        最近 = Math.min(最近, 距离);
        break;
      }
    }
  }
  return 最近;
}

export type 彩蛋进度 = Readonly<Record<彩蛋编号, boolean>>;

export const 彩蛋全表: readonly 彩蛋编号[] = Object.freeze(['字面蛋', '传送门2002', 'HADYOU', '忍者神龟', '寂静岭酒店', '亚瑟帽', '摩托艇狗']);

export function 空进度(): 彩蛋进度 {
  return Object.freeze({ 字面蛋: false, 传送门2002: false, HADYOU: false, 忍者神龟: false, 寂静岭酒店: false, 亚瑟帽: false, 摩托艇狗: false });
}

export function 记完成(进度: 彩蛋进度, 编号: 彩蛋编号): 彩蛋进度 {
  if (进度[编号]) return 进度;
  return Object.freeze({ ...进度, [编号]: true });
}

export function 完成数(进度: 彩蛋进度): number {
  return 彩蛋全表.filter((编号) => 进度[编号]).length;
}
