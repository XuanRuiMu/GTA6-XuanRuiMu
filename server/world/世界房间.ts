import type { 玩家输入, 玩家状态, 玩家存档, 领域事件, 网络实体, 房间快照, 向量, 犯罪类型 } from '../../shared/domain/玩家状态.js';
import type { 快照室内, 快照载具块, 快照载具座位指针 } from '../../shared/domain/快照校验.js';
import { 从存档创建玩家, 导出玩家存档, 初始玩家存档, 最大筹码, 最大现金, 体力参数, 切换主角, 主角页快照, 卡路里参数 } from '../../shared/domain/玩家状态.js';
import { 规范化玩家设置, 自动存档槽位, type 玩家设置存档 } from '../../shared/domain/存档.js';
import { 应用撞击, 规范化损伤, 空损伤, 是车损区域, 损伤等级, 汇总损伤, type 车损区域 as 车损区域类型 } from '../../shared/domain/车辆损伤.js';
import { 加入物品, 取出物品, 拆分物品, 合并物品, 槽位物品, 物品栏快照, 总件数, 取数量, type 物品变化 } from '../../shared/domain/物品栏.js';
import {
  车库状态, 建车库, 登记载具, 注册载具, 取售价, 取登记费, 存车 as 车库存车, 取车 as 车库取车, 召唤 as 车库召唤,
  卖车 as 车库卖车, 找回 as 车库找回, 最近车库点位, 取载具规格, 取车种, 空储物栏, 放入储物 as 放入载具储物,
  取出储物 as 取出载具储物, 储物总件数, 储物格数, 储物总重量,
  车库参数, 载具规格表, type 储物栏, type 储物槽
} from '../../shared/domain/车库领域.js';
import {
  当前等级, 安装 as 安装改装件, 拆除 as 拆除改装件, 检查安装, 规范化改装,
  改装摘要, 保险费, 保险赔付, 是部件类别, type 改装等级
} from '../../shared/domain/载具改装.js';
import { 篮球场地, 篮球投篮上限, 专注单次增益, 专注值上限, 专注增益窗口毫秒, 专注增益窗口上限 } from '../../shared/domain/篮球场地.js';
import { 武器领域, 护甲吸收, 武器射击档位, 散布弹道, 受击击退距离, 受击硬直毫秒, 枪口高度米, 命中柱半径米, 命中身高米, 旁听广播半径米, type 弹道柱体, type 弹道盒体, type 射击拒绝原因 } from '../../shared/domain/武器领域.js';
import { 武器表, 是武器编号, 武器顺序, 规范携行, 是否携行, 携行武器, 替换携行, 卸下携行, 装上携行, 射击间隔, 是近战招式, type 武器编号, type 近战招式 } from '../../shared/domain/武器定义.js';
import {
  新建近战状态, 起手近战, 判定命中, 开始格挡, 结束格挡, 起手闪避, 起手擒拿, 被擒状态, 挣脱擒拿, 释放擒拿,
  可处决, 起手处决, 环境处决, 距离与朝向, 在扇形内, 近战快照, 闪避单位向量, 近战噪音半径米, 处决参数, 倒地参数, 擒拿参数, 应终止擒拿,
  兵器参数, 推进近战, 体力输出系数, 体力输出参数, 反击参数,
  type 近战状态, type 近战拒绝码, type 闪避方向, type 命中结算 as 近战命中结算
} from '../../shared/domain/近战领域.js';
import {
  建动作编排, 动作编排执行器, 编排目录表, 建抓取链,
  推摔参数, 投掷参数, 推摔位移, 投掷位移,
  type 动作编排, type 编排动作名, type 编排结果
} from '../../shared/domain/动作编排.js';
import {
  通缉领域, 通缉梯队, 推进警察行为, 初始化警察行为, 观察判定, 视线受阻, 警察行为参数_待校准,
  警察单位参数_待校准, 特种单位表现, 特种警力种类表, 警察可见参数, 强制转态, 逮捕最高星级, 警察火力_待校准, 热区参数_待校准,
  type 警察单位种类, type 警察行为状态, type 警察单位, type 通缉梯队 as 通缉梯队类型
} from '../../shared/domain/通缉领域.js';
import { 街面命中参数, 街面击杀上报冷却毫秒 } from '../../shared/domain/街面命中领域.js';
import { 赌场领域, type 赌场游戏 } from '../../shared/domain/赌场领域.js';
import { 经济领域, 收购目录, 计算重玩奖励, 任务重玩参数, 口袋现金上限, 入账 as 账户入账, 扣款 as 账户扣款, 存入银行 as 账户存入, 取出到口袋 as 账户取出, 死亡掉落 as 账户死亡掉落, 被抢 as 账户被抢, 规范账户, type 转换记录 } from '../../shared/domain/经济领域.js';
import { 转账参数, 结算转账, 追加转账流水, 转账请求编号合法, type 转账拒绝码, type 转账流水条目 } from '../../shared/domain/转账领域.js';
import { 建队伍状态, 建队伍 as 建队伍领域, 邀请加入 as 邀请加入队伍, 接受邀请 as 接受队伍邀请, 拒绝邀请 as 拒绝队伍邀请, 离开队伍 as 离开队伍领域, 踢出成员 as 踢出队员领域, 转移队长 as 转移队长领域, 清理过期邀请 as 清理过期队伍邀请, 队伍视图 as 取队伍视图, 玩家邀请列表 as 取玩家邀请列表, 队伍成员id列表, type 队伍状态, type 队伍拒绝码, type 队伍视图 as 队伍视图类型, type 队伍邀请视图 } from '../../shared/domain/队伍领域.js';
import { 取物品定义, 取使用效果 } from '../../shared/domain/物品定义.js';
import { 任务领域, 自拟任务定义表, type 任务目标, type 赌场目标, type 抢劫目标, type 通缉清零目标 } from '../../shared/domain/任务领域.js';
import { 原生任务领域, type 世界观测, type 触发区, type 目标状态值, type 任务存档, type 任务存档项, type 追击观测, type 任务视图 } from '../../shared/domain/原生任务领域.js';
import { 按任务取绑定 } from '../../shared/domain/任务地点绑定.js';
import { 按编号取锚点, 按类型取锚点 } from '../../shared/domain/地点注册表.js';
import { 原生任务表 } from '../../shared/domain/任务数据.js';
import type { 原生任务定义, 原型参数, 原型标识 } from '../../shared/domain/任务数据.js';
import { 动物领域 } from '../../shared/domain/动物领域.js';
import { 取掩体, 掩体表, 掩体高度值, 警力配置, 判定命中部位, 命中部位伤害, 射击命中伤害, 射击档位参数, 推进连发记录, 判定命中档位, 允许断肢, type 连发记录, type 命中部位, type 掩体裁剪 } from '../../shared/domain/战斗领域.js';
import { 车型抓地型号 } from '../../shared/domain/手感参数.js';
import { 模拟步长, 解码视角 } from '../../shared/protocol/消息协议.js';
import { 对齐输入主角 } from '../../shared/domain/主角切换领域.js';
import { 约束世界坐标, 约束水域坐标, 约束潜水坐标, 解析目的地, 水面高度, 潜水入水高度, 是水域坐标, 是可行走陆地, 步行入水点, 游泳上岸点, 游泳冲刺速度, 目的地注册表 } from '../../shared/domain/罪恶都市世界.js';
import { 道路表 } from '../../shared/domain/世界路网.js';
import { 创建动作状态, 解析角色动作输入, 求解角色动作, 取地面速度档, 地面速度上限, type 动作状态 } from '../../shared/domain/角色动作.js';
import { 发现注册表, 解析水域目的地, 潜水领域, 潜水参数, type 潜水参与者 } from '../../shared/domain/潜水领域.js';
import { 解析场所入口 } from '../../shared/domain/场所入口.js';
import { 商店, 商店表, 商店库存领域, type 店员状态, type 路人心态, type 警卫状态 } from '../../shared/domain/商店实体.js';
import { 按编号取实体类型, 生成步骤实体, type 实体类型编号, type 实体规格 } from '../../shared/domain/任务实体领域.js';
import { 新建敌兵战术, 推进敌兵战术, 敌兵当前状态, type 敌兵战术状态 } from '../../shared/domain/任务实体领域.js';
import { 武器判定命中 } from '../../shared/domain/武器领域.js';
import { 结算命中, 抽取命中部位, 压制累积, 压制消退, 压制等级, 压制档名表, 解投掷, 剩余引信秒, 投掷物表, type 压制档位, type 命中结算 } from '../../shared/domain/枪战模型.js';
import { 评估掩体, 分配推进角色, 分配包夹点, 增援批次, 掩体评估参数, 士气值, 应投降, type 战术决策, type 掩体候选 } from '../../shared/domain/敌人战术.js';
import { 抢劫领域, type 抢劫快照 } from '../../shared/domain/抢劫领域.js';
import { 玩法领域, 玩法定义表, 计算完成度, type 玩法编号, type 玩法场地 } from '../../shared/domain/玩法领域.js';
import { 收藏领域, 收藏注册表 } from '../../shared/domain/收藏领域.js';
import { 随机事件编排, 取随机事件定义, type 主动介入方式 } from '../../shared/domain/随机事件.js';
import { 敌对单位半径米, 敌对单位身高米, 生成节拍tick } from '../../shared/domain/随机事件参数.js';
import {
  建台球局面, 放置白球, 可击球, 击球, 推进台球, 台球快照, 台球结束,
  type 台球局面, type 台球模式
} from '../../shared/domain/台球领域.js';
import {
  建高尔夫局面, 加入高尔夫, 当前可击球, 放置高尔夫球, 高尔夫击球, 推进高尔夫, 高尔夫快照, 洞内风,
  高尔夫结束, 高尔夫胜者, 退出高尔夫, 建球场,
  type 高尔夫局面, type 高尔夫玩法, type 杆种
} from '../../shared/domain/高尔夫领域.js';
import {
  建全部赛道, 可开始竞速, 建竞速局面, 推进竞速, 竞速快照, 竞速结算, 中止竞速, 竞速进度米, 单人排位,
  type 竞速局面, type 竞速开始状态, type 赛道定义
} from '../../shared/domain/竞速领域.js';
import { 东西道路X, 东西道路Z } from '../../shared/domain/罪恶都市世界.js';
import { 可目击, 报案时长毫秒, 选择报案者, 报案方式, 推进行走, 上车位, type 报案方式 as 街面报案方式 } from '../../shared/domain/街面叙事领域.js';
import { 取街车驾驶座, 取载具座位数, 规范化座位, 座位序号, type 座位标识 } from '../../shared/domain/载具锚点.js';
import { 街面叙事参数 } from '../../shared/domain/街面叙事参数.js';
import { 车道投影, 推进占道秒, 路权评估, 路权阶段名, type 车道矩形 } from '../../shared/domain/街面路权领域.js';
import { 挑衅分值, 挑衅受理, 挑衅冷却秒, 挑衅参数, 挑衅半径米, 是挑衅动作, type 挑衅动作 } from '../../shared/domain/挑衅领域.js';
import { 校验登车, 取空座, 下个空座, 抢车半径米, type 登车拒绝码, type 登车结论 } from '../../shared/domain/登车载具.js';
import {
  判定街面接管, 街面接管文本键, 街面接管参数, 规范化街面车型, 开始抢车QTE, 推进抢车QTE, 提交抢车按键, 抢车QTE快照,
  生成抢车序列, 是抢车按键, 抢车耐力恢复, 抢车QTE参数,
  type 街面接管拒绝码, type 抢车QTE状态
} from '../../shared/domain/街面接管领域.js';
import {
  结算挑战, 结算金牌, 挑战完成数, 金牌完成数, 挑战总数, 金牌总数,
  type 挑战判定输入, type 挑战玩法id
} from '../../shared/domain/挑战领域.js';
import { 最近篮筐锚点, 计算篮筐进度, 篮筐命中半径 } from '../../shared/domain/篮筐点位.js';
import { 建射击靶会话, 射击靶开火, 射击靶结算, 射击靶快照, 射击靶时限毫秒, 靶场中心, type 射击靶会话 } from '../../shared/domain/射击靶领域.js';
import { 建无人机会话, 推进无人机, 无人机结算, 无人机快照, 无人机时限毫秒, 无人机胜利环数, 判定撞楼, type 无人机会话, type 无人机输入 } from '../../shared/domain/无人机领域.js';
import { 取楼顶高度 } from './城市高度.js';
import { 取区域 } from '../../shared/domain/区域表.js';
import { 建钓鱼会话, 钓鱼脉冲, 钓鱼推进, 钓鱼结算, 钓鱼快照, 钓鱼时限毫秒, type 钓鱼会话 } from '../../shared/domain/钓鱼领域.js';
import { 建街机会话, 街机推进, 街机结算, 街机快照, 街机时限毫秒, 街机总波数, type 街机会话 } from '../../shared/domain/电子游戏领域.js';
import { 解析存档加载, 恢复说明 } from '../../shared/domain/存档恢复.js';
import { 载具撞人参数, 初始化撞击状态, 扫掠撞人, 计算撞人反应, 撞人后状态, 推进撞击状态, 推进被撞位移, 可再次撞, 下次冷却, 街面撞人档位, 初始化街面行人身体, 施加街面撞击, 推进街面行人身体, 街面行人可回收, 街面行人参数, type 街面行人身体 } from '../../shared/domain/载具撞人领域.js';
import { 校验反馈, 生成反馈编号, 建反馈限流, 反馈状态, 反馈频繁原因, 反馈未认证原因, 反馈存储失败原因, type 反馈记录, type 反馈结果 } from '../../shared/domain/反馈领域.js';
import { 室内场所表, 房间中心, 房间旋转, 世界位置转局部, 场所碰撞 } from '../../shared/domain/室内场所.js';
import { 在一体内, 取所在室内场所, 解算一体移动 } from '../../shared/domain/可步入楼栋.js';
import { 最近入口, 门口判定距离 } from '../../shared/domain/室内场所.js';
import { 输入已过期 } from '../../shared/domain/移动输入参数.js';
import { 船只手感_待校准, 滑行船只速度 } from '../../shared/domain/船只手感.js';
import { 反序列化成就, 序列化成就, 领取奖励 as 领取成就奖励 } from '../../shared/domain/成就领域.js';
import { 完成度领域 } from '../../shared/domain/完成度领域.js';
import { 规范化服装存档 } from '../../shared/domain/服装领域.js';
import { 初始载具点位 } from '../../shared/domain/世界锚点派生.js';
export type 乘车拒绝码 = 'RIDE_IN_VEHICLE' | 'RIDE_WANTED' | 'RIDE_BUSY' | 'RIDE_INVALID_AMOUNT' | 'RIDE_UNKNOWN_SERVICE' | 'RIDE_UNDERPAID' | 'RIDE_NOT_ENOUGH';

export const 乘车拒绝文案键: Readonly<Record<乘车拒绝码, string>> = Object.freeze({
  RIDE_IN_VEHICLE: '乘车.拒绝.车内有车',
  RIDE_WANTED: '乘车.拒绝.通缉中',
  RIDE_BUSY: '乘车.拒绝.忙碌中',
  RIDE_INVALID_AMOUNT: '乘车.拒绝.金额非法',
  RIDE_UNKNOWN_SERVICE: '乘车.拒绝.未知服务',
  RIDE_UNDERPAID: '乘车.拒绝.车费不符',
  RIDE_NOT_ENOUGH: '乘车.拒绝.余额不足'
});

type 乘车服务定义 = Readonly<{ 编号: 'taxi' | 'zhaowo' | 'rydeme' | 'bus'; 加价: number; 固定车费: number; 跳过费: number; 渠道: '现金' | 'BuckMe' }>;

export const 乘车服务表: Readonly<Record<string, 乘车服务定义>> = Object.freeze({
  taxi: Object.freeze({ 编号: 'taxi' as const, 加价: 1, 固定车费: 0, 跳过费: 100, 渠道: '现金' as const }),
  zhaowo: Object.freeze({ 编号: 'zhaowo' as const, 加价: 1.15, 固定车费: 0, 跳过费: 0, 渠道: '现金' as const }),
  rydeme: Object.freeze({ 编号: 'rydeme' as const, 加价: 1.3, 固定车费: 0, 跳过费: 100, 渠道: 'BuckMe' as const }),
  bus: Object.freeze({ 编号: 'bus' as const, 加价: 0.4, 固定车费: 15, 跳过费: 0, 渠道: '现金' as const })
});

export function 乘车车费(服务: 乘车服务定义, 起点: { x: number; z: number }, 终点: { x: number; z: number }): number {
  if (服务.固定车费 > 0) return 服务.固定车费;
  const 距离米 = Math.round(Math.hypot(Number(终点.x) - Number(起点.x), Number(终点.z) - Number(起点.z)));
  if (!Number.isFinite(距离米)) return 15;
  const 公里 = 距离米 / 1000;
  const 分钟 = Math.max(3, Math.round((公里 / 42) * 60));
  return Math.round(((15 + 公里 * 7 + 分钟 * 1.2) * Math.max(0.5, 服务.加价)) / 5) * 5;
}

const 原生任务编号 = new Set(原生任务表.map((任务) => 任务.id));

function 解析登车座位(值: unknown): 座位标识 | undefined {
  if (typeof 值 === 'string') return 值 === 'driver' || 值 === 'passenger' || 值 === 'left' || 值 === 'rear' ? 值 : undefined;
  if (值 === 1) return 'passenger';
  if (值 === 0) return 'driver';
  return undefined;
}

type 额外进度 = { 成就?: unknown; 完成度?: unknown; 服装?: unknown; 室内探索?: string[]; 载具收集?: string[]; 地名探索?: string[] };

const 探索编号上限 = 200;
const 室内编号集 = new Set(Object.keys(室内场所表));
const 载具车种集 = new Set(Object.keys(载具规格表));
const 地名编号集 = new Set(目的地注册表.map(项 => 项.id));

function 清洗编号表(原始: unknown, 有效集: ReadonlySet<string>): string[] {
  if (!Array.isArray(原始)) return [];
  const 结果: string[] = [];
  for (const 值 of 原始) {
    if (typeof 值 !== 'string') continue;
    const 编号 = 值.slice(0, 64);
    if (编号.length === 0 || !有效集.has(编号) || 结果.includes(编号)) continue;
    结果.push(编号);
    if (结果.length >= 探索编号上限) break;
  }
  return 结果;
}

function 清洗额外进度(原始: unknown): { 值: 额外进度; 接受: string[] } {
  if (!原始 || typeof 原始 !== 'object') return { 值: {}, 接受: [] };
  const 源 = 原始 as Record<string, unknown>;
  const 值: 额外进度 = {};
  const 接受: string[] = [];
  if (源.成就 && typeof 源.成就 === 'object') {
    const 序列 = 序列化成就(反序列化成就(源.成就).状态);
    if (JSON.stringify(序列).length <= 1_000_000) { 值.成就 = 序列; 接受.push('成就'); }
  }
  if (源.完成度 && typeof 源.完成度 === 'object') {
    const 领域 = new 完成度领域();
    领域.恢复(源.完成度);
    const 存档 = 领域.存档();
    if (存档.最近获得.length > 0 || 存档.里程碑已领.length > 0) { 值.完成度 = 存档; 接受.push('完成度'); }
  }
  if (源.服装 && typeof 源.服装 === 'object') {
    const 服装 = 规范化服装存档(源.服装);
    if (JSON.stringify(服装).length <= 100_000) { 值.服装 = 服装; 接受.push('服装'); }
  }
  const 室内 = 清洗编号表(源.室内探索, 室内编号集);
  if (室内.length > 0) { 值.室内探索 = 室内; 接受.push('室内探索'); }
  const 载具 = 清洗编号表(源.载具收集, 载具车种集);
  if (载具.length > 0) { 值.载具收集 = 载具; 接受.push('载具收集'); }
  const 地名 = 清洗编号表(源.地名探索, 地名编号集);
  if (地名.length > 0) { 值.地名探索 = 地名; 接受.push('地名探索'); }
  return { 值, 接受 };
}

function 已记录任务完成(存档: unknown, missionId: string): boolean {
  if (!存档 || typeof 存档 !== 'object') return false;
  const 进度 = (存档 as { missionProgress?: unknown }).missionProgress;
  return Boolean(进度 && typeof 进度 === 'object' && (进度 as Record<string, unknown>)[missionId] === 2);
}

function 损伤自块(块: Record<string, number>): ReturnType<typeof 空损伤> {
  const 结果 = 空损伤();
  for (const 区域 of ['前', '后', '左', '右', '顶'] as const) 结果[区域] = Math.max(0, Math.min(1, Number(块[区域] ?? 0) / 100));
  return 结果;
}

const 抢劫门店关键词: ReadonlyArray<readonly [string, string]> = Object.freeze([  ['金库', 'DaJinKu'],
  ['银行', 'XiaoYinHang'],
  ['珠宝', 'ZhuBaoDian'],
  ['当铺', 'DangPu'],
  ['餐厅', 'CanTing01'],
  ['酒类店', 'JiuLeiDian01'],
  ['二手店', 'ErShouDian01'],
  ['加油站', 'JiaYouZhan01'],
  ['便利店', 'BianLiDian']
]);

type 任务实体项 = {
  id: string;
  kind: 'ped' | 'pickup' | 'terminal' | 'enemy' | 'vehicle';
  类型: string;
  规格: 实体类型编号;
  位置规则: 实体规格['位置规则'];
  行为参数: 实体规格['行为参数'];
  position: 向量;
  任务id: string;
  步骤: number;
  存活: boolean;
  生命: number;
  归属玩家: string;
  战术?: 敌兵战术状态;
  压制值: number;
  弹匣: number;
  开火冷却: number;
  投雷冷却: number;
  连发序号: number;
  上次开火At: number;
};

type 任务敌人增援记录 = { 波次: number; 人数: number; 上次At: number };

type 任务敌人投掷物 = { 敌人id: string; 爆炸At: number; 中心: 向量; 半径米: number; 伤害: number; 压制值: number };

const 掩体候选表: 掩体候选[] = 掩体表.map(掩体 => ({ id: 掩体.id, 位置: { x: 掩体.x, z: 掩体.z }, 朝向: 掩体.朝向, 等级: 掩体.高度 }));

const 任务敌人战术参数 = Object.freeze({
  武器: 'rifle' as const,
  射程米: 90,
  警戒半径米: 30,
  掩体搜索半径米: 60,
  压制人数: 1,
  增援间隔秒: 12,
  投雷冷却秒: 25,
  躲藏判定速度: 0.4,
  追击速度米秒: 2.6,
  撤退速度米秒: 3.4,
  冲锋速度米秒: 3.8,
  到达阈值米: 0.8,
  开火冷却倍率: 1.15,
  投降标记: '投降',
  命中回执档位: '白',
  投掷物种类: '手雷' as const,
  连发重置秒: 1.2,
  压制汇报阈值: 25
});

type 任务临时状态 = {
  键: string;
  步骤开始: number;
  已拾取: Set<string>;
  交互: Array<{ 对象: string; 成功: boolean }>;
  对话: Array<{ 对象: string; 完成: boolean }>;
  目标状态: Record<string, 目标状态值>;
  拍照: number;
  放置: number;
  侦察: number;
  支付: Set<string>;
  支付累计: number;
  改装: Set<string>;
  清场: boolean;
  小游戏: boolean;
  竞速完成: boolean;
  竞速名次: number | null;
  竞速退赛: boolean;
  护送: boolean;
  守住秒: number;
  已选项: string | null;
  场景确认: boolean;
};

type 警员 = { position: 向量; heading: number; cooldown: number; 生命: number; 行为: 警察单位 };

type 特种警力项 = { 种类: 警察单位种类; position: 向量; heading: number; cooldown: number; 生命: number; 行为: 警察单位 };

type 掉落点 = { id: string; 物品id: string; 数量: number; x: number; y: number; z: number; 到期: number };

type 街面报案事件 = 犯罪类型 | 'street_obstruction';

type 街面报案 = { 玩家: string; 事件: 街面报案事件; 位置: 向量; 完成At: number; 方式: 街面报案方式 };

export type 灯光拒绝码 = 'NOT_IN_VEHICLE' | 'NOT_ALIVE' | 'VEHICLE_NOT_FOUND' | 'VEHICLE_UNAVAILABLE';

type 街面路权状态 = { 持续秒: number; 等级: number; 已报警: boolean; 碰撞: boolean; 上次观察: number; 上次报警: number; 上报等级: number; 上报时刻: number; 广播等级: number; 上次广播: number; };

type 街面行人记录 = {
  id: string;
  x: number;
  z: number;
  上X: number;
  上Z: number;
  朝向: number;
  方向X: number;
  方向Z: number;
  出生X: number;
  出生Z: number;
  路轴: 'x' | 'z';
  路距: number;
  身体: 街面行人身体;
  报案: 街面报案 | null;
  上次撞: number;
  出生: number;
  司机: boolean;
  动作阶段?: string;
  动作开始?: number;
};

type 抢车QTE会话 = {
  状态: 抢车QTE状态;
  槽: number;
  请求: { x: number; z: number; heading: number; 型号: string; 槽: number; 拽: boolean };
  上次视图: string;
  vehicleId: string;
};

export type 编排占用 = {
  编排id: string;
  编排: 动作编排;
  发起者id: string;
  目标id: string | null;
  起手于: number;
  触发到: number;
  收招到: number;
  结算过: boolean;
  体力消耗: number;
  数据: unknown;
  判定结果: (占用: 编排占用, 现在: number) => 编排结果;
  应用: (占用: 编排占用, 结果: 编排结果) => number;
};

type 近战裁决 = Extract<ReturnType<typeof 起手近战>, { 通过: true }>;

type 近战编排数据 = { 伤害: number; 结算: 近战命中结算 | null };

export type 编排链会话 = {
  链id: string;
  发起者id: string;
  数据?: unknown;
  编排们: readonly 动作编排[];
  判定: readonly ((占用: 编排占用) => 编排结果)[];
  效果: readonly ((占用: 编排占用, 结果: 编排结果) => number)[];
  序: number;
  下一段到: number;
};

type 街面载具记录 = { 创建At: number; 最后有人At: number; 归属: string };

export type 快照恢复 = {
  位置: 向量;
  朝向: number;
  室内: 快照室内 | null;
  本地模式: string;
  载具: Record<string, 快照载具块>;
  载具座位?: 快照载具座位指针 | null;
  存档槽位: string;
  游玩秒数: number;
  地名: string;
};

export interface 邀请记录 { id: string; fromId: string; toId: string; expiresAt: number; 队伍邀请id?: string }

function 最近路网落点(x: number, z: number): { x: number; z: number } | null {
  let 最近: { x: number; z: number } | null = null;
  let 最短 = Infinity;
  for (const 道路 of 道路表) {
    for (let i = 0; i + 1 < 道路.pts.length; i++) {
      const 甲 = 道路.pts[i];
      const 乙 = 道路.pts[i + 1];
      const dx = 乙.x - 甲.x;
      const dz = 乙.z - 甲.z;
      const 长2 = dx * dx + dz * dz || 1e-9;
      const t = Math.max(0, Math.min(1, ((x - 甲.x) * dx + (z - 甲.z) * dz) / 长2));
      const 点x = 甲.x + t * dx;
      const 点z = 甲.z + t * dz;
      if (!是可行走陆地({ x: 点x, z: 点z })) continue;
      const 距 = Math.hypot(点x - x, 点z - z);
      if (距 < 最短) {
        最短 = 距;
        最近 = { x: 点x, z: 点z };
      }
    }
  }
  return 最近;
}

function 迁入载具坐标(车种: ReturnType<typeof 取车种>, 位置: { x: number; y: number; z: number }): 向量 {
  if (车种 === '快艇') return 约束水域坐标({ x: 位置.x, y: -2.2, z: 位置.z });
  if (是可行走陆地({ x: 位置.x, z: 位置.z })) return { ...约束世界坐标(位置), y: 0 };
  const 路点 = 最近路网落点(位置.x, 位置.z);
  if (路点) return { x: 路点.x, y: 0, z: 路点.z };
  return 约束世界坐标({ x: 位置.x, y: 0, z: 位置.z });
}

export class 世界房间 {
  readonly id: string;
  static readonly 载具半长 = 2.18;
  static readonly 载具半宽 = 0.86;
  static readonly 载具命中高度 = 1.65;
  static readonly 载具同步半径 = 150;
  static readonly 船只同步半径 = 600;
  static readonly 储物互动半径 = 6;
  static readonly 掉落距离 = 1.2;
  static readonly 拾取半径 = 3;
  static readonly 掉落持续毫秒 = 60000;
  static readonly 掉落同步半径 = 80;
  static readonly 掉落上限 = 64;
  static readonly 载具撞击冷却毫秒 = 200;
  static readonly 载具爆炸半径 = 7;
  static readonly 载具爆炸伤害 = 120;
  static readonly 街面爆炸半径 = 6;
  static readonly 街面爆炸伤害 = 45;
  static readonly 街面爆炸上报半径 = 60;
  static readonly 街面爆炸冷却毫秒 = 6000;
  static readonly 街面撞击冷却毫秒 = 2000;
  static readonly 街面撞击上报半径 = 6;
  static readonly 街面撞击车速上限 = 26;
  static readonly 街面撞人最低车速 = 2.2;
  static readonly 街面撞击人速上限 = 14;
  static readonly 街面击杀上报半径 = 街面命中参数.射程;
  static readonly 街面击杀冷却毫秒 = 街面击杀上报冷却毫秒;
  static readonly 街面道路半宽 = 14;
  static readonly 抢车冷却毫秒 = 3000;
  static readonly 抢车拖拽相对速度 = 4.2;
  static readonly 街面行人上限 = 24;
  static readonly 每玩家街面行人 = 10;
  static readonly 街面行人同步半径 = 120;
  static readonly 街面行人回收半径 = 90;
  static readonly 街面行人生成最小米 = 8;
  static readonly 街面行人生成最大米 = 40;
  static readonly 街面行人侧道米 = 10.8;
  static readonly 编排步长毫秒 = Math.round(模拟步长 * 1000);
  static readonly 街面载具上限 = 24;
  static 规范化设置(原始: unknown): 玩家设置存档 | undefined { return 规范化玩家设置(原始); }

  readonly 玩家 = new Map<string, 玩家状态>();
  private readonly 时钟: () => number;
  readonly 邀请 = new Map<string, 邀请记录>();
  private readonly 武器 = new 武器领域();
  private readonly 通缉 = new Map<string, 通缉领域>();
  private readonly 车辆 = new Map<string, 网络实体>();
  private readonly 载具损伤时间 = new Map<string, number>();
  private readonly 已爆载具 = new Set<string>();
  private readonly 街面爆炸时刻 = new Map<string, number>();
  private readonly 街面撞击时刻 = new Map<string, number>();
  private readonly 随机事件拒绝时刻 = new Map<string, number>();
  private readonly 街面路权 = new Map<string, 街面路权状态>();
  private readonly 街面挑衅时刻 = new Map<string, number>();
  private readonly 街面接管时刻 = new Map<string, number>();
  private 街面载具序号 = 0;
  private readonly 抢车时刻 = new Map<string, number>();
  private readonly 街面击杀时刻 = new Map<string, number>();
  private readonly 街面位移速度 = new Map<string, number>();
  private readonly 撞人冷却 = new Map<string, number>();
  private readonly 连发记录 = new Map<string, 连发记录>();
  private readonly 街面行人 = new Map<string, 街面行人记录>();
  private 街面行人序号 = 0;
  private 街面行人创建数 = 0;
  private 街面行人回收数 = 0;
  private readonly 抢车QTE = new Map<string, 抢车QTE会话>();
  private readonly 编排执行器表 = new Map<string, 动作编排执行器>();
  private readonly 编排占用表 = new Map<string, 编排占用>();
  private readonly 编排链表 = new Map<string, 编排链会话>();
  private 编排时刻 = 0;
  private 编排序号 = 0;
  private readonly 街面载具 = new Map<string, 街面载具记录>();
  private readonly 街面载具空闲序号: number[] = [];
  private readonly 抢车耐力 = new Map<string, number>();
  private readonly 抢车反击 = new Map<string, { vehicleId: string; 到期: number }>();
  private readonly 物品变化记录 = new Map<string, 物品变化[]>();
  private readonly 开放储物 = new Map<string, string>();
  private readonly 载具储物表 = new Map<string, 储物栏>();
  private readonly 载具储物修订 = new Map<string, number>();
  private readonly 储物拒绝记录 = new Map<string, { 动作: string; 码: string }>();
  private readonly 车库表 = new Map<string, 车库状态>();
  private readonly 载具所有者 = new Map<string, string>();
  private readonly 载具改装表 = new Map<string, 改装等级>();
  private readonly 停放载具 = new Set<string>();
  private readonly 载具保险 = new Map<string, boolean>();
  private readonly 掉落物表 = new Map<string, 掉落点>();
  private 掉落序号 = 0;
  private readonly 物品拒绝原因 = new Map<string, string>();
  private readonly 台球会话 = new Map<string, 台球局面>();
  private readonly 台球场地 = new Map<string, string>();
  private readonly 台球最近 = new Map<string, { 白球碰库次数: number; 本杆落袋数: number; 开球: boolean; 八号落袋: boolean }>();
  private readonly 高尔夫会话 = new Map<string, { 局面: 高尔夫局面; 玩法id: 高尔夫玩法; 场地id: string }>();
  private readonly 竞速会话 = new Map<string, { 局面: 竞速局面; 赛道: 赛道定义 }>();
  private readonly 射击靶会话 = new Map<string, 射击靶会话>();
  private readonly 无人机会话 = new Map<string, 无人机会话>();
  private readonly 无人机输入表 = new Map<string, 无人机输入>();
  private readonly 无人机冷却 = new Map<string, number>();
  private readonly 钓鱼会话 = new Map<string, 钓鱼会话>();
  private readonly 钓鱼冷却 = new Map<string, number>();
  private readonly 街机会话 = new Map<string, 街机会话>();
  private readonly 街机输入表 = new Map<string, { 移动: number; 开火: boolean }>();
  private readonly 街机冷却 = new Map<string, number>();
  private readonly 射击靶冷却 = new Map<string, number>();
  private 赛道缓存: 赛道定义[] | null = null;
  private readonly 当日玩法 = new Map<string, { 日期: string; 台球场地: string[]; 台球中断: boolean; 高尔夫球场: string[] }>();
  private readonly 会话 = new Map<string, string>();
  private readonly 会话时间 = new Map<string, number>();
  private readonly 上次邀请 = new Map<string, number>();  private readonly 筹码 = new Map<string, number>();
  private readonly 赌场 = new 赌场领域();
  private readonly 赌局序号 = new Map<string, Set<string>>();
  private readonly 赌局结果 = new Map<string, 领域事件>();
  private 赌局计数 = 0;
  private readonly 任务 = new Map<string, 任务领域>();
  private readonly 任务索引 = new Map<string, string>();
  private readonly 原生任务 = new Map<string, 原生任务领域>();
  private readonly 原生任务修订 = new Map<string, number>();
  private readonly 已发任务修订 = new Map<string, number>();
  private readonly 任务临时 = new Map<string, 任务临时状态>();
  private readonly 任务交互时间 = new Map<string, number>();
  private readonly 任务实体 = new Map<string, 任务实体项[]>();
  private readonly 敌人连续死亡 = new Map<string, number>();
  private readonly 敌人增援表 = new Map<string, 任务敌人增援记录>();
  private readonly 敌人投掷物: 任务敌人投掷物[] = [];
  private readonly 敌人躲藏秒 = new Map<string, number>();
  private readonly 待发任务物品 = new Map<string, { 任务id: string; 物品: string }>();
  private readonly 锚点缓存 = new Map<string, 触发区 | null>();
  private readonly 动物 = new 动物领域();
  private readonly 商店库存 = new 商店库存领域();
  private readonly 战姿态 = new Map<string, { 蹲伏: boolean; 瞄准: boolean }>();
  private readonly 视角 = new Map<string, { 偏航: number; 俯仰: number }>();
  private readonly 受击硬直到 = new Map<string, number>();
  private readonly 近战表 = new Map<string, 近战状态>();
  private readonly 近战拒绝原因 = new Map<string, 近战拒绝码>();
  private readonly 收件人缓存 = new WeakMap<领域事件, string[]>();
  private readonly 移动探针玩家 = process.env.GTA6_MOVE_PROBE ?? '';
  private readonly 移动探针记录: Array<Record<string, unknown>> = [];
  取移动探针(): Array<Record<string, unknown>> { const 列 = this.移动探针记录.splice(0, this.移动探针记录.length); return 列; }
  private 记移动探针(项: Record<string, unknown>): void {
    if (!this.移动探针玩家 || this.移动探针记录.length >= 1200) return;
    this.移动探针记录.push({ 时刻: this.时钟(), ...项 });
  }
  private readonly 警力记录 = new Map<string, ReturnType<typeof 警力配置>>();
  private readonly 潜水 = new 潜水领域();
  private readonly 抢劫: 抢劫领域;
  private readonly 玩法: 玩法领域;
  private readonly 收藏: 收藏领域;
  private readonly 随机事件: 随机事件编排;
  private readonly 到达观测 = new Map<string, Map<string, number>>();
  private readonly 存取记录 = new Map<string, 转换记录[]>();
  private readonly 筹码转换记录 = new Map<string, 转换记录[]>();
  private readonly 店铺警卫 = new Map<string, Array<{ x: number; z: number; 冷却: number }>>();
  private readonly 商店NPC = new Map<string, { 店员: 店员状态; 路人: 路人心态; 警卫: 警卫状态; 转态毫秒: number }>();
  private readonly 互动时间 = new Map<string, number>();
  private readonly 互动邀请 = new Map<string, string>();
  private readonly 队伍 = new Map<string, string>();
  private readonly 队伍状态: 队伍状态 = 建队伍状态();
  private readonly 队伍拒绝原因 = new Map<string, 队伍拒绝码>();
  private readonly 转账请求 = new Map<string, { 时间: number; 收款人id: string; 金额: number; 结果: ReturnType<typeof 结算转账> }>();
  private readonly 转账流水表 = new Map<string, 转账流水条目[]>();
  private readonly 转账拒绝原因 = new Map<string, 转账拒绝码>();
  private readonly 乘车拒绝原因 = new Map<string, 乘车拒绝码>();
  private readonly 重玩表 = new Map<string, { 任务id: string; 开始毫秒: number }>();
  private readonly 上次转账 = new Map<string, number>();
  private readonly 重开拒绝原因 = new Map<string, string>();
  private readonly 警察 = new Map<string, Map<number, 警员>>();
  private readonly 特种警力 = new Map<string, Map<string, 特种警力项>>();
  private readonly 警力序号 = new Map<string, number>();
  private readonly 警力冷却 = new Map<string, number>();
  private readonly 增援等级 = new Map<string, number>();
  private readonly 开火槽 = new Map<string, Map<string, number>>();
  private readonly 警察火力窗口 = new Map<string, { 秒: number; 已用: number }>();
  private readonly 首次受伤At = new Map<string, number>();
  private static readonly 容量 = 32;
  private static readonly 会话时长 = 10 * 60 * 1000;
  private static readonly 邀请间隔 = 5;
  private static readonly 邀请上限 = 20;
  private static readonly 篮球总毫秒 = 21301;
  private static readonly 篮球命中窗口 = 0.08;
  private static readonly 篮球冷却毫秒 = 30 * 60 * 1000;
  private tickCount = 0;
  private time = 0;
  private events: 领域事件[] = [];
  private readonly 事件已送达 = new Map<领域事件, Set<string>>();
  private readonly 角色动作 = new Map<string, 动作状态>();
  private readonly 赌场任务记录 = new Map<string, Set<string>>();
  private readonly 载具座位预留 = new Map<string, { 载具id: string; 座位: 座位标识 }>();
  private readonly 载具灯光 = new Map<string, { 转向: '左' | '右' | '关'; 双闪: boolean; 时刻: number }>();
  private readonly 灯光拒绝 = new Map<string, { 次数: number; 码: 灯光拒绝码 }>();
  private 世界载具脏 = false;
  private readonly 游玩起点 = new Map<string, number>();
  private readonly 存档槽位 = new Map<string, string>();
  private readonly 主角字段告警 = new Set<string>();
  private readonly 存档元数据 = new Map<string, { 游玩秒数: number; 地名: string }>();
  private readonly 额外进度 = new Map<string, 额外进度>();
  private readonly 离线奖励 = new Map<string, { missionId: string; reward: number; participants: string[] }>();
  离线存档保存: ((id: string, save: 玩家存档) => void) | null = null;
  资金变动提交: ((ids: readonly string[]) => void) | null = null;
  反馈落库: ((记录: 反馈记录) => Promise<boolean>) | null = null;
  private readonly 反馈限流: ReturnType<typeof 建反馈限流>;
  private 反馈序号 = 0;
  private readonly 日志: (级别: 'info' | 'warn' | 'error', 事件: string, 细节?: Record<string, unknown>) => void;

  private 潜水参与者(player: 玩家状态): 潜水参与者 {
    return { id: player.id, 坐标: { ...player.position }, 存活: player.alive, 在载具中: Boolean(player.vehicleId) };
  }

  private 清理潜水(player: 玩家状态): boolean {
    const 当前 = this.潜水.快照(player.id);
    const 需要清理 = 当前?.active === true || player.本地模式 === 'diving';
    if (需要清理) {
      this.潜水.退出(player.id);
      const 水面 = this.潜水.快照(player.id);
      player.position = { ...player.position, y: 水面?.position.y ?? 水面高度 };
      player.本地模式 = 'swim';
      player.氧气 = 潜水参数.最大氧气;
      player.垂直输入 = 0;
      player.垂直速度 = 0;
    }
    return 需要清理;
  }

  private 浮出(player: 玩家状态, 原因: 'oxygen' | 'surface'): void {
    this.潜水.退出(player.id);
    player.本地模式 = 'swim';
    player.position = { ...player.position, y: 水面高度 };
    player.垂直输入 = 0;
    player.垂直速度 = 0;
    player.移动速度 = 0;
    player.氧气 = 原因 === 'oxygen' ? 0 : 潜水参数.最大氧气;
    this.events.push({ type: 'dive:surfaced', actorId: player.id, payload: { reason: 原因 } });
  }

   private readonly 抽样: () => number;
  private readonly 楼顶高度探测: (x: number, z: number, 半径: number) => number;

  constructor(id = 'leonida-1', 时钟: () => number = Date.now, 抽样: () => number = Math.random, 日志?: (级别: 'info' | 'warn' | 'error', 事件: string, 细节?: Record<string, unknown>) => void, 楼顶高度探测: (x: number, z: number, 半径: number) => number = 取楼顶高度) {
    this.id = id;
    this.时钟 = 时钟;
    this.抽样 = 抽样;
    this.楼顶高度探测 = 楼顶高度探测;
    this.日志 = 日志 ?? ((级别, 事件, 细节) => {
      const 尾巴 = 细节 && Object.keys(细节).length > 0 ? ` ${JSON.stringify(细节)}` : '';
      console[级别](`[抢劫] ${事件}${尾巴}`);
    });
    this.反馈限流 = 建反馈限流(时钟);
    this.抢劫 = new 抢劫领域(抽样);
    this.收藏 = new 收藏领域();
    this.随机事件 = new 随机事件编排(抽样);
    for (const 告警 of this.随机事件.告警) this.日志('warn', '随机事件配置告警', { 告警 });
    this.玩法 = new 玩法领域(抽样);
    const 载具点 = (id: string) => 初始载具点位[id];
    for (const id of ['car-1', 'car-2'] as const) this.车辆.set(id, { id, kind: 'vehicle', position: 约束世界坐标({ x: 载具点(id).x, y: 0, z: 载具点(id).z }), heading: 0, variant: 'taxi', seats: 取载具座位数('taxi'), 损伤: 空损伤() });
    this.车辆.set('car-slice-1', { id: 'car-slice-1', kind: 'vehicle', position: 约束世界坐标({ x: 载具点('car-slice-1').x, y: 0, z: 载具点('car-slice-1').z }), heading: Math.PI, variant: 'race', seats: 取载具座位数('race'), 损伤: 空损伤() });
    this.车辆.set('boat-1', { id: 'boat-1', kind: 'vehicle', position: 约束水域坐标({ x: 载具点('boat-1').x, y: -2.2, z: 载具点('boat-1').z }), heading: Math.PI / 2, variant: 'boat', seats: 2, 损伤: 空损伤() });
    this.车辆.set('boat-2', { id: 'boat-2', kind: 'vehicle', position: 约束水域坐标({ x: 载具点('boat-2').x, y: -2.2, z: 载具点('boat-2').z }), heading: 0, variant: 'boat', seats: 2, 损伤: 空损伤() });
    this.车辆.set('heli-1', { id: 'heli-1', kind: 'vehicle', position: 约束世界坐标({ x: 载具点('heli-1').x, y: 0, z: 载具点('heli-1').z }), heading: 0, variant: 'helicopter', seats: 2, 损伤: 空损伤() });
    this.车辆.set('bike-1', { id: 'bike-1', kind: 'vehicle', position: 约束世界坐标({ x: 载具点('bike-1').x, y: 0, z: 载具点('bike-1').z }), heading: 0, variant: 'bicycle', seats: 1, 损伤: 空损伤() });
    this.车辆.set('moto-1', { id: 'moto-1', kind: 'vehicle', position: 约束世界坐标({ x: 载具点('moto-1').x, y: 0, z: 载具点('moto-1').z }), heading: 0, variant: 'race', seats: 1, 损伤: 空损伤() });
    this.动物.创建('cat-1', { x: 载具点('cat-1').x, y: 0, z: 载具点('cat-1').z });
    this.动物.创建('dog-1', 约束世界坐标({ x: 载具点('dog-1').x, y: 0, z: 载具点('dog-1').z }), { 类型: '狗', 友好: true });
    this.动物.创建('cat-ghost', { x: 载具点('cat-ghost').x, y: 0, z: 载具点('cat-ghost').z }, { 幽灵目标: '宠物公墓' });
  }

  加入(id: string, name: string, save: unknown, 会话令牌?: string, 恢复?: 快照恢复): 玩家状态 {
    if (!id || !this.玩家.has(id) && this.玩家.size >= 世界房间.容量) throw new Error('ROOM_FULL');
    const existing = this.玩家.get(id);
    if (existing) this.离线奖励.delete(id);
    const 最终存档 = typeof save === 'object' && save !== null ? save : {};
    const player = existing ?? 从存档创建玩家(id, name, 最终存档);
    const 待发 = this.离线奖励.get(id);
    const 奖励已落库 = 待发 ? 已记录任务完成(最终存档, 待发.missionId) : false;
    if (待发 && !existing && !奖励已落库) this.分层入账(player, 待发.reward, 'offline:reward');
    if (待发) player.missionProgress[待发.missionId] = 2;
    this.离线奖励.delete(id);
    player.displayName = name.trim().slice(0, 50);
    if (existing) player.lastInputSequence = -1;
    this.玩家.set(id, player);
    if (!this.角色动作.has(id)) this.角色动作.set(id, 创建动作状态(player.character));
    if (!this.通缉.has(id)) this.通缉.set(id, new 通缉领域(player));
    if (!this.筹码.has(id)) this.筹码.set(id, player.casinoChips);
    else player.casinoChips = this.筹码.get(id) ?? 0;
    if (会话令牌) { this.会话.set(会话令牌, id); this.会话时间.set(会话令牌, this.时钟() + 世界房间.会话时长); }
    this.收藏.恢复收集(id, player.收藏条目);
    const 附加进度 = 清洗额外进度(最终存档);
    if (Object.keys(附加进度.值).length > 0) this.额外进度.set(id, 附加进度.值);
    if (恢复 && !existing) this.按快照恢复(id, player, 恢复);
    else if (!existing) this.恢复预留座位(player);
    if (!existing) this.同步室内(player);
    if (!existing) this.游玩起点.set(id, this.时钟());
    this.潜水.恢复(id, this.潜水参与者(player), player.水下发现, player.本地模式 === 'diving', player.氧气);
    this.events.push({ type: existing ? 'player:resumed' : 'player:joined', actorId: id });
    return player;
  }

  有会话(会话令牌: string, 用户ID: string): boolean {
    const 到期时间 = this.会话时间.get(会话令牌) ?? 0;
    if (this.会话.get(会话令牌) !== 用户ID || 到期时间 <= this.时钟()) {
      this.会话.delete(会话令牌);
      this.会话时间.delete(会话令牌);
      return false;
    }
    this.会话时间.set(会话令牌, this.时钟() + 世界房间.会话时长);
    return true;
  }

  离开(id: string): void {
    const player = this.玩家.get(id);
    if (!player) return;
    this.清理任务实体(id);
    this.待发任务物品.delete(id);
    this.任务交互时间.delete(id);
    this.交接待位乘客(player);
    this.记录座位预留(player);
    this.潜水.移除(id);
    this.抢劫.放弃(id, this.时钟());
    this.清理玩法会话(player, '离开');
    this.玩法.移除(id);
    this.射击靶冷却.delete(id);
    this.无人机冷却.delete(id);
    this.无人机输入表.delete(id);
    this.钓鱼冷却.delete(id);
    this.街机会话.delete(id);
    this.街机输入表.delete(id);
    this.街机冷却.delete(id);
    this.收藏.移除(id);
    this.原生任务修订.delete(id);
    this.已发任务修订.delete(id);
    this.当日玩法.delete(id);
    this.到达观测.delete(id);
    player.casinoChips = this.筹码.get(id) ?? player.casinoChips;
    this.玩家.delete(id);
    for (const [载具id, 记录] of [...this.街面载具]) {
      if (记录.归属 !== id) continue;
      if ([...this.玩家.values()].some(其他 => 其他.vehicleId === 载具id)) 记录.最后有人At = this.时钟();
    }
    this.标世界脏();
    this.街面爆炸时刻.delete(id);
    this.街面撞击时刻.delete(id);
    this.街面击杀时刻.delete(id);
    this.抢车QTE.delete(id);
    this.抢车耐力.delete(id);
    this.抢车反击.delete(id);
    this.街面位移速度.delete(id);
    this.连发记录.delete(id);
    this.赌场任务记录.delete(id);
    this.角色动作.delete(id);
    this.游玩起点.delete(id);
    this.存档槽位.delete(id);
    this.主角字段告警.delete(id);
    this.存档元数据.delete(id);
    this.视角.delete(id);
    this.受击硬直到.delete(id);
    this.近战表.delete(id);
    this.近战拒绝原因.delete(id);
    this.通缉.delete(id);
    this.增援等级.delete(id);
    this.警察.delete(id);
    this.筹码.delete(id);
    this.赌局序号.delete(id);
    for (const 键 of this.赌局结果.keys()) if (键.startsWith(`${id}:`)) this.赌局结果.delete(键);
    this.上次邀请.delete(id);
    const 任务索引 = this.任务索引.get(id);
    const 任务 = 任务索引 ? this.任务.get(任务索引) : null;
    const 当前任务 = 任务?.当前(id);
    if (当前任务?.status === 'active' && 当前任务.participants.size === 1) 任务!.放弃(id);
    const 到期时间 = this.时钟() + 世界房间.会话时长;
    for (const [token, owner] of this.会话) if (owner === id) this.会话时间.set(token, 到期时间);
    for (const [key, invite] of this.邀请) if (invite.fromId === id || invite.toId === id) this.邀请.delete(key);
    this.互动时间.delete(id);
    this.互动邀请.delete(id);
    this.任务索引.delete(id);
    for (const [目标, 来源] of this.互动邀请) if (来源 === id) this.互动邀请.delete(目标);
    const 队友 = this.队伍.get(id);
    if (队友) {
      if (this.任务索引.get(id)) this.任务索引.set(队友, this.任务索引.get(id)!);
      this.队伍.delete(队友);
      this.任务索引.delete(id);
    }
    if (任务索引 && ![...this.任务索引.values()].includes(任务索引)) this.任务.delete(任务索引);
    this.队伍.delete(id);
    this.离线退队(id);
    for (const 键 of this.转账请求.keys()) if (键.startsWith(`${id}:`)) this.转账请求.delete(键);
    this.转账流水表.delete(id);
    this.上次转账.delete(id);
    this.转账拒绝原因.delete(id);
    this.重玩表.delete(id);
    this.重开拒绝原因.delete(id);
    this.队伍拒绝原因.delete(id);
    this.清理编排(id);
    this.events = this.events.filter(event => {
      if (event.actorId === id) { this.事件已送达.delete(event); return false; }
      if (event.targetId === id) event.targetId = undefined;
      return true;
    });
    this.events.push({ type: 'player:left', actorId: id });
  }

  提交输入(id: string, input: 玩家输入): boolean {
    const player = this.玩家.get(id);
    if (!player || input.sequence < 1 || input.sequence <= player.lastInputSequence || Math.abs(input.clientTime) > 1e14) return false;
    const 载具 = player.vehicleId ? this.车辆.get(player.vehicleId) : null;
    if (载具?.variant === 'bicycle' && player.本地模式 !== 'cyclist') return false;
    if (载具?.variant === 'bicycle' && input.vehicleMode !== 'cyclist') return false;
    if (player.本地模式 === 'parachute' && input.vehicleMode !== 'parachute') return false;
    if (player.本地模式 === 'diving' && input.vehicleMode !== 'diving') return false;
    if (input.vehicleMode === 'diving' && player.本地模式 !== 'diving') return false;
    if (载具?.variant === 'helicopter') {
      if (player.vehicleSeat === 'driver' && input.vehicleMode !== 'helicopter') return false;
      if (规范化座位(player.vehicleSeat) !== 'driver' && !['person', 'helicopter'].includes(input.vehicleMode ?? '')) return false;
    }
    const 船模式 = 载具?.variant === 'boat' ? 规范化座位(player.vehicleSeat) !== 'driver' ? ['person', 'boat'] : ['boat'] : null;
    if (船模式) {
      if (!input.vehicleMode || !船模式.includes(input.vehicleMode)) return false;
    } else if (player.vehicleId && ['boat', 'swim', 'diving'].includes(input.vehicleMode ?? '')) return false;
    if (player.vehicleId && 载具 && 载具.variant !== 'bicycle' && 载具.variant !== 'boat' && 载具.variant !== 'helicopter') {
      if (input.vehicleMode !== undefined && !['car', 'person'].includes(input.vehicleMode)) return false;
    }
    if (id === this.移动探针玩家) this.记移动探针({ 阶段: '收到', 玩家: id, moveX: input.moveX, moveY: input.moveY, speed: input.speed, vehicleMode: input.vehicleMode ?? null, 载具: player.vehicleId ?? null, 模式: player.本地模式 });
    player.lastInputSequence = input.sequence;
    player.最后输入At = this.时钟();
    this.同步室内(player);
    this.应用输入主角(player, input);
    const 视角 = 解码视角(input.lookX, input.lookY);
    this.视角.set(id, 视角);
    player.heading = 视角.偏航;
    const 动作集 = Array.isArray(input.actions) ? input.actions : [];
    this.战姿态.set(id, { 蹲伏: 动作集.includes('crouch'), 瞄准: 动作集.includes('aim') });
    const 坐定玩法 = this.台球会话.has(id) || this.高尔夫会话.has(id) || this.射击靶会话.has(id) || this.无人机会话.has(id);
    if (this.无人机会话.has(id)) {
      this.无人机输入表.set(id, {
        前: Math.max(-1, Math.min(1, input.moveY)),
        右: Math.max(-1, Math.min(1, input.moveX)),
        上: input.vertical === undefined ? 0 : Math.max(-1, Math.min(1, input.vertical))
      });
    }
    player.移动方向 = 坐定玩法 ? { x: 0, y: 0, z: 0 } : { x: input.moveX, y: 0, z: input.moveY };
    player.垂直输入 = input.vertical === undefined ? 0 : Math.max(-1, Math.min(1, input.vertical));
    const 允许游泳 = input.vehicleMode === 'swim' && (player.本地模式 === 'swim' || 是水域坐标(player.position));
    if (载具?.variant === 'boat') {
      player.本地模式 = 'boat';
    } else if (player.vehicleId) {
      player.本地模式 = input.vehicleMode ?? 'person';
    } else if (允许游泳) {
      player.本地模式 = 'swim';
    } else if (player.本地模式 === 'swim' && input.vehicleMode !== 'diving' && input.vehicleMode !== 'parachute') {
      player.本地模式 = 'swim';
    } else {
      player.本地模式 = input.vehicleMode === 'diving' || input.vehicleMode === 'parachute' ? input.vehicleMode : 'person';
    }
    player.移动速度 = 载具?.variant === 'boat' && 规范化座位(player.vehicleSeat) !== 'driver' ? 0
      : player.本地模式 === 'person' ? 取地面速度档(input.speed ?? 1.5)
      : player.本地模式 === 'swim' ? Math.max(0, Math.min(游泳冲刺速度, input.speed ?? 1.5))
      : Math.max(0, Math.min(52, input.speed ?? 0));
    if (坐定玩法) player.移动速度 = 0;
    if (id === this.移动探针玩家) this.记移动探针({ 阶段: '入库', 玩家: id, 坐定玩法, 移动速度: player.移动速度, 载具: player.vehicleId ?? null, 模式: player.本地模式, 位置: { ...player.position } });
    const 当前动作 = this.角色动作.get(id) ?? 创建动作状态(player.character);
    this.角色动作.set(id, 求解角色动作({ ...解析角色动作输入(input), speed: player.移动速度, vehicleMode: player.本地模式, character: player.character, health: player.health, vehicleId: player.vehicleId, vehicleSeat: player.vehicleSeat, reloadUntil: player.reloadUntil, lastFireAt: player.lastFireAt }, 当前动作, Date.now()));
    player.移动剩余 = player.vehicleId || this.在受击硬直(id) ? 0 : 模拟步长;
    if (player.本地模式 === 'diving') this.潜水.输入(player.id, this.潜水参与者(player), 'vertical', player.垂直输入);
    return true;
  }

  private 应用输入主角(player: 玩家状态, input: 玩家输入): void {
    const 判定 = 对齐输入主角(player.character, input);
    if (判定.告警) {
      if (this.主角字段告警.has(player.id)) return;
      this.主角字段告警.add(player.id);
      this.日志('warn', '输入主角字段非法', { 玩家: player.id, 现值: player.character });
      return;
    }
    if (!判定.切换 || !判定.目标) return;
    切换主角(player, 判定.目标);
    if ((player.本地模式 === 'swim' || player.本地模式 === 'diving') && !是水域坐标(player.position)) {
      this.清理潜水(player);
      player.本地模式 = 'person';
      player.垂直速度 = 0;
      player.移动速度 = 0;
      player.氧气 = 潜水参数.最大氧气;
    }
    this.主角字段告警.delete(player.id);
    this.日志('info', '服务端切换主角', { 玩家: player.id, 主角: 判定.目标, 位置: { ...player.position }, 生命: player.health, 现金: player.cash });
  }

  private 推进体力(player: 玩家状态, dt: number): void {
    if (!player.alive || !Number.isFinite(dt) || dt <= 0) return;
    const 冲刺 = player.本地模式 === 'person' && !player.vehicleId && !player.室内 && player.移动速度 >= 体力参数.冲刺判定速度;
    const 每秒 = 冲刺 ? -体力参数.冲刺每秒消耗_待校准 : 体力参数.恢复每秒_待校准;
    player.体力 = Math.max(0, Math.min(体力参数.上限, player.体力 + 每秒 * dt));
  }

  private 推进卡路里(player: 玩家状态, dt: number): void {
    if (!player.alive || !Number.isFinite(dt) || dt <= 0) return;
    const 游动 = player.本地模式 === 'swim' || player.本地模式 === 'diving';
    const 每秒 = 游动 ? 卡路里参数.游泳每秒消耗 : player.移动速度 >= 体力参数.冲刺判定速度 ? 卡路里参数.冲刺每秒消耗 : player.移动速度 > 卡路里参数.移动判定速度 ? 卡路里参数.步行每秒消耗 : 0;
    if (每秒 <= 0) return;
    player.卡路里 = Math.max(卡路里参数.下限, player.卡路里 - 每秒 * dt);
  }

  private 同步室内(player: 玩家状态): void {
    const 位置 = player.position;
    if (!Number.isFinite(位置.x) || !Number.isFinite(位置.z)) { player.室内 = null; return; }
    if (player.室内) {
      const 场所 = 室内场所表[player.室内.场所];
      if (!场所 || !在一体内(场所, 位置.x, 位置.z)) { player.室内 = null; return; }
      const 解 = 解算一体移动(场所, 位置.x, 位置.z, 0.48, 场所碰撞(场所));
      player.position.x = 解.x;
      player.position.z = 解.z;
      player.室内 = this.建室内状态(场所, player);
      return;
    }
    const 场所 = 取所在室内场所(位置.x, 位置.z);
    if (!场所) return;
    player.室内 = this.建室内状态(场所, player);
  }

  private 建室内状态(场所: NonNullable<ReturnType<typeof 取所在室内场所>>, player: 玩家状态): NonNullable<玩家状态['室内']> {
    const 局部 = 世界位置转局部(场所, player.position.x, player.position.z);
    const 中心 = 房间中心(场所);
    return {
      场所: 场所.id,
      x: 局部.x,
      z: 局部.z,
      heading: player.heading,
      旋转: 房间旋转(场所),
      半宽: 场所.房间.宽 / 2,
      半深: 场所.房间.深 / 2,
      中心: { x: 中心.x, z: 中心.z },
      上次更新: this.时钟()
    };
  }

  private 过期移动输入(player: 玩家状态): void {
    if (!输入已过期(player.最后输入At, this.时钟())) return;
    if (player.移动方向.x === 0 && player.移动方向.z === 0 && player.垂直输入 === 0 && player.移动剩余 === 0 && player.移动速度 === 0) return;
    const 座载具 = player.vehicleId ? this.车辆.get(player.vehicleId) : null;
    const 驾驶船 = 座载具?.variant === 'boat' && player.vehicleSeat === 'driver';
    player.移动剩余 = 0;
    player.垂直输入 = 0;
    if (驾驶船) {
      if (!(player.移动速度 > 0)) player.移动方向 = { x: 0, y: 0, z: 0 };
      return;
    }
    player.移动方向 = { x: 0, y: 0, z: 0 };
    player.移动速度 = 0;
  }

  动作(id: string, action: string, arg?: string | boolean | number, 下注?: number | string | boolean, 局标识?: string, 数量?: number): boolean {
    const player = this.玩家.get(id);
    if (!player) return false;
    if (action === 'invite') return typeof arg === 'string' && this.邀请玩家(id, arg);
    if (action === 'accept') return typeof arg === 'string' && this.接受邀请(id, arg);
    if (action === 'room:decline') return typeof arg === 'string' && this.拒绝队伍邀请(id, arg);
    if (action === 'room:leave') return this.退出队伍(id);
    if (action === 'room:kick') return typeof arg === 'string' && this.踢出队员(id, arg);
    if (action === 'room:transfer') return typeof arg === 'string' && this.转让队长(id, arg);
    if (action === 'respawn') return this.复活(id);
    if (action === 'achievement:claim' && typeof arg === 'string') return this.领取成就(player, arg);
    if (!player.alive) return false;
    if (action === 'player:interact') return this.玩家互动(player, typeof arg === 'string' ? arg : '', String(下注 ?? 'wave'));
    if (action === 'fire') {
      const 开火 = this.武器.开火(player, this.时钟(), arg === true, this.events);
      if (开火 && 是武器编号(player.weapon) && player.weapon !== 'fists' && player.weapon !== 'grenade') this.通缉.get(id)?.犯罪('shot_fired', player.position, true, this.events);
      if (开火 && player.weapon === 'grenade') this.范围伤害(player, player.position, 武器表[player.weapon].range, 武器表[player.weapon].damage);
      return 开火;
    }
    if (action === 'combat:shoot') return this.射击(id, arg === true, 下注 === true);
    if (action === 'combat:melee') return 是近战招式(arg) && this.近战(player, arg, typeof 下注 === 'string' ? 下注 : undefined);
    if (action === 'combat:guard') return this.格挡(player, arg !== false);
    if (action === 'combat:dodge') return typeof arg === 'string' && this.闪避(player, arg as 闪避方向);
    if (action === 'combat:grab') return this.擒拿(player, typeof arg === 'string' ? arg : undefined);
    if (action === 'combat:release') return this.释放(player);
    if (action === 'combat:escape') return this.挣脱(player);
    if (action === 'combat:execute') return this.处决(player, typeof arg === 'string' ? arg : undefined, typeof 下注 === 'string' ? 下注 : undefined);
    if (action === 'traffic:explosion') return this.街面爆炸(player, arg, 下注);
    if (action === 'vehicle:damage' && typeof arg === 'string') return this.载具撞击(player, arg, 下注);
    if (action === 'storage:open' && typeof arg === 'string') return this.打开储物(player, arg);
    if (action === 'storage:close') return this.关闭储物(player);
    if (action === 'storage:put' && typeof arg === 'string') return this.放入储物(player, arg, 下注);
    if (action === 'storage:take' && typeof arg === 'string') return this.取出储物(player, arg, 下注);
    if (action === 'garage:store' && typeof arg === 'string') return this.存车库(player, arg);
    if (action === 'garage:take' && typeof arg === 'string') return this.取车库(player, arg);
    if (action === 'garage:summon' && typeof arg === 'string') return this.召唤车库(player, arg);
    if (action === 'garage:sell' && typeof arg === 'string') return this.出售载具(player, arg);
    if (action === 'garage:insure' && typeof arg === 'string') return this.投保载具(player, arg);
    if (action === 'garage:register' && typeof arg === 'string') return this.登记车库载具(player, arg);
    if (action === 'garage:recover' && typeof arg === 'string') return this.找回车库(player, arg);
    if (action === 'mod:install' && typeof arg === 'string' && typeof 下注 === 'string') return this.购买改装(player, arg, 下注);
    if (action === 'mod:remove' && typeof arg === 'string' && typeof 下注 === 'string') return this.拆除改装(player, arg, 下注);
    if (action === 'offhand:equip' && typeof arg === 'string') return this.武器.装备副手(player, arg, this.events);
    if (action === 'offhand:swap') return this.武器.换手(player, this.events);
    if (action === 'offhand:drop') return this.武器.丢弃副手(player, this.events);
    if (action === 'weapon:cycle' && (arg === 1 || arg === -1)) {
      const 列表 = 携行武器(player.携行);
      if (列表.length === 0) return false;
      const 当前 = 列表.indexOf(player.weapon);
      const 位 = ((当前 >= 0 ? 当前 : 0) + arg + 列表.length) % 列表.length;
      return this.武器.切换(player, 列表[位]!, this.events, this.时钟());
    }
    if (action === 'weapon:swap' && typeof 下注 === 'string' && 是武器编号(下注)) {
      const 变更 = typeof arg === 'string' && 是武器编号(arg)
        ? 替换携行(this.携行拥有表(player), player.携行, arg, 下注)
        : 装上携行(this.携行拥有表(player), player.携行, 下注);
      if (!变更.ok) return false;
      player.携行 = 变更.携行;
      if (arg === player.weapon || player.weapon === 下注) return this.武器.切换(player, 下注, this.events, this.时钟());
      return true;
    }
    if (action === 'reload') return this.武器.装填(player, this.时钟(), this.events);
    if (action === 'equip' && typeof arg === 'string' && 是武器编号(arg)) return 是否携行(player.携行, arg) && this.武器.切换(player, arg, this.events, this.时钟());
    if (action === 'exit') {
      if (player.本地模式 === 'parachute') return false;
      if (this.竞速会话.has(player.id)) this.结算竞速(player, true);
      if (player.本地模式 === 'diving') {
        this.清理潜水(player);
        player.position = 约束水域坐标(player.position);
        player.移动剩余 = 0;
        player.移动方向 = { x: 0, y: 0, z: 0 };
        player.移动速度 = 1.5;
        this.events.push({ type: 'dive:surfaced', actorId: player.id, payload: { reason: 'exit' } });
        return true;
      }
      const 离船位置 = this.离船落点(player);
      const 提交 = (): void => {
        if (player.vehicleSeat === 'driver') this.交接待位乘客(player);
        player.vehicleId = null;
        player.vehicleSeat = 'driver';
        player.本地模式 = 离船位置.y < -1 ? 'swim' : 'person';
        player.position = 离船位置;
        player.移动剩余 = 0;
        this.标世界脏();
        player.移动方向 = { x: 0, y: 0, z: 0 };
        player.移动速度 = player.本地模式 === 'swim' ? 1.5 : 0;
        this.events.push({ type: 'vehicle:exited', actorId: player.id, payload: { mode: player.本地模式 } });
      };
      if (!this.起手载具编排(player, '下车', 提交)) return false;
      return true;
    }
    if (action === 'vehicle:parachute') {
      if (!player.vehicleId || player.本地模式 !== 'helicopter') return false;
      const 飞机 = this.车辆.get(player.vehicleId);
      if (!飞机 || 飞机.position.y < 40) return false;
      player.position = { ...飞机.position };
      player.vehicleId = null;
      player.vehicleSeat = 'driver';
      player.本地模式 = 'parachute';
      player.垂直速度 = -1;
      this.events.push({ type: 'vehicle:parachute', actorId: player.id });
      return true;
    }
    if (action === 'dive:enter') {
      if (player.vehicleId) return false;
      const 水点 = 约束水域坐标(player.position);
      const 距水 = Math.hypot(水点.x - player.position.x, 水点.z - player.position.z);
      const 从岸边 = player.本地模式 === 'person' && 距水 <= 24;
      if (player.本地模式 !== 'swim' && !从岸边) return false;
      const 入水点 = { x: 水点.x, y: 潜水入水高度, z: 水点.z };
      const 结果 = this.潜水.进入(player.id, { id: player.id, 坐标: 入水点, 存活: player.alive, 在载具中: false }, 'enter');
      if (!结果.ok) return false;
      player.本地模式 = 'diving';
      player.position = 从岸边 ? 入水点 : 约束潜水坐标({ ...player.position, y: 潜水入水高度 });
      this.潜水.同步坐标(player.id, player.position);
      player.氧气 = 潜水参数.最大氧气;
      player.垂直输入 = 0;
      player.垂直速度 = 0;
      player.移动剩余 = 0;
      player.移动速度 = 0;
      this.events.push({ type: 'dive:entered', actorId: player.id, payload: { position: { ...player.position } } });
      return true;
    }
    if (action === 'dive:exit') {
      if (player.本地模式 !== 'diving') return false;
      if (player.position.y < 水面高度 - 4) return false;
      this.清理潜水(player);
      player.position = 约束水域坐标(player.position);
      player.移动剩余 = 0;
      player.移动速度 = 1.5;
      this.events.push({ type: 'dive:surfaced', actorId: player.id, payload: { reason: 'exit' } });
      return true;
    }
    if (action === 'dive:discover' && typeof arg === 'string') {
      if (player.本地模式 !== 'diving' || player.氧气 <= 0) return false;
      this.潜水.同步坐标(player.id, player.position);
      const 结果 = this.潜水.发现(player.id, arg, null, this.time);
      if (!结果.ok) return false;
      if (!player.水下发现.includes(arg)) player.水下发现.push(arg);
      this.分层入账(player, 结果.reward, 'dive:reward');
      this.events.push({ type: 'dive:discovered', actorId: player.id, payload: { pointId: arg, count: player.水下发现.length, total: 发现注册表.length, reward: 结果.reward } });
      return true;
    }
    if (action === 'world:teleport' && typeof arg === 'string') return this.地图传送(player, arg);
    if (action === 'enter' && typeof arg === 'string') return this.上车(player, arg, 解析登车座位(下注));
    if (action === 'seat') return this.换座(player, typeof arg === 'string' ? 解析登车座位(arg) : undefined);
    if (action === 'lights') return this.换灯(player, arg === '左' || arg === '右' ? arg : '关', 下注 === 1);
    if (action === 'carjack' && typeof arg === 'string') return this.拉司机下车(player, arg);
    if (action === 'move' && typeof arg === 'string') {
      const direction = { forward: { x: 0, z: 1 }, back: { x: 0, z: -1 }, left: { x: -1, z: 0 }, right: { x: 1, z: 0 } }[arg];
      if (!direction) return false;
      if (player.vehicleId) {
        const vehicle = this.车辆.get(player.vehicleId);
        if (!vehicle) return false;
        vehicle.position = vehicle.variant === 'boat' ? 约束水域坐标({ ...vehicle.position, x: vehicle.position.x + direction.x * 0.4, z: vehicle.position.z + direction.z * 0.6 }) : this.边界({ ...vehicle.position, x: vehicle.position.x + direction.x * 0.4, z: vehicle.position.z + direction.z * 0.6 });
        vehicle.heading = Math.atan2(direction.x, direction.z);
        player.position = { ...vehicle.position };
        player.heading = vehicle.heading;
      } else {
        player.position.x += direction.x * 0.2;
        player.position.z += direction.z * 0.2;
        player.position = this.边界(player.position);
      }
      return true;
    }
    if (action === 'shop:buy' && typeof arg === 'string') return this.购买(player, arg);
    if (action === 'shop:sell' && typeof arg === 'string') return this.卖出(player, arg);
    if (action === 'store:buy' && typeof arg === 'string') return this.线上购买(player, arg);
    if (action === 'store:sell' && typeof arg === 'string') return this.线上卖出(player, arg);
    if (action === 'item:use' && typeof arg === 'string' && typeof 下注 === 'number') return this.使用物品(player, arg, 下注);
    if (action === 'item:drop' && typeof arg === 'string' && typeof 下注 === 'number' && typeof 数量 === 'number') return this.丢弃物品(player, arg, 下注, 数量);
    if (action === 'item:split' && typeof arg === 'string' && typeof 下注 === 'number' && typeof 数量 === 'number') return this.拆分槽(player, arg, 下注, 数量);
    if (action === 'item:merge' && typeof arg === 'string' && typeof 下注 === 'number') return this.合并槽(player, arg, 下注);
    if (action === 'item:pickup' && typeof arg === 'string') return this.拾取掉落(player, arg);
    if (action === 'bank:deposit' && typeof arg === 'number') return this.银行存入(player, arg);
    if (action === 'bank:withdraw' && typeof arg === 'number') return this.银行取出(player, arg);
    if (action === 'ride:pay' && typeof arg === 'string' && typeof 下注 === 'number') return this.乘车付费(player, arg, 下注, typeof 局标识 === 'string' ? 局标识 : '', 数量 === 1);
    if (action === 'bank:transfer' && typeof arg === 'string' && typeof 下注 === 'number' && typeof 局标识 === 'string') return this.玩家转账(player, arg, 下注, 局标识);
    if (action === 'rob:start' && typeof arg === 'string') return this.开始抢劫(player, arg);
    if (action === 'rob:phase' && typeof arg === 'string') return this.抢劫阶段动作(player, arg);
    if (action === 'play:start' && typeof arg === 'string') return this.开始玩法(player, arg);
    if (action === 'play:act' && typeof arg === 'number') return this.玩法动作(player, arg);
    if (action === 'play:fire') return this.射击靶射击(player, typeof arg === 'number' ? arg : Number.NaN);
    if (action === 'play:arcade') return this.街机操作(player, typeof arg === 'number' ? arg : Number.NaN, 下注 === 1);
    if (action === 'play:place' && typeof arg === 'number' && typeof 下注 === 'number') return this.玩法放置(player, arg, 下注);
    if (action === 'play:shot' && typeof arg === 'number' && typeof 下注 === 'number') return this.玩法击球(player, arg, 下注, typeof 局标识 === 'string' ? 局标识 : '');
    if (action === 'play:finish') return this.结算玩法(player);
    if (action === 'play:abort') return this.放弃玩法(player);
    if (action === 'collect:take' && typeof arg === 'string') return this.收集(player, arg);
    if (action === 'event:intervene' && typeof arg === 'string') return this.介入随机事件(player, arg, typeof 下注 === 'string' ? 下注 : '');
    if (action === 'mission:accept') return this.接任务(player, typeof arg === 'string' ? arg : 'welcome-vice-city');
    if (action === 'mission:interact') return this.任务交互(player);
    if (action === 'mission:choose') return this.任务抉择(player, typeof arg === 'string' ? arg : '', typeof 下注 === 'string' ? 下注 : '');
    if (action === 'mission:confirm') return this.任务确认(player);
    if (action === 'mission:attack') return this.任务攻击(player);
    if (action === 'mission:complete') return this.完成任务(player);
    if (action === 'mission:abort') return this.放弃任务(player);
    if (action === 'mission:restart') return this.重开任务(player, typeof arg === 'string' ? arg : '');
    if (action === 'mission:skip') return this.跳过任务检查点(player, typeof arg === 'string' ? arg : '');
    if (action === 'casino:buy' && typeof arg === 'number') return this.购买筹码(player, arg);
    if (action === 'casino:cashout' && typeof arg === 'number') return this.兑换筹码(player, arg);
    if (action === 'casino:play' && typeof arg === 'string') return this.赌博(player, arg, typeof 下注 === 'number' ? 下注 : 100, 局标识);
    if (action === 'animal:interact' && typeof arg === 'string') {
      const interaction = 下注 === 1 ? 'praise' : 下注 === 2 ? 'feed' : 'pet';
      const 坐标 = this.动物.坐标(arg);
      if (!坐标 || 距离(player.position, 坐标) > 4 || this.时钟() < player.动物冷却到) return false;
      player.动物冷却到 = this.时钟() + 1000;
      const result = this.动物.互动(arg, interaction);
      if (result.ok && typeof result.focusReward === 'number') {
        const 增益 = this.收藏.动物互动专注(result.focusReward, interaction === 'feed');
        player.专注值 = Math.min(专注值上限, player.专注值 + 增益);
      }
      this.events.push({ type: result.ok ? 'animal:interacted' : 'animal:interaction:failed', actorId: id, payload: { animalId: arg, state: result.state, focusReward: result.focusReward, focus: player.专注值 } });
      return result.ok;
    }
    if (action === 'basketball:start') return this.篮球开始(player);
    if (action === 'basketball:shoot' && typeof arg === 'number') return this.篮球投篮(player, arg);
    return false;
  }
  private 掷篮球目标(): number {
    return 0.25 + Math.random() * 0.5;
  }
  private 篮球开始(player: 玩家状态): boolean {
    if (player.篮球进行中) return false;
    if (Date.now() < player.篮球冷却到) return false;
    if (!最近篮筐锚点(player.position.x, player.position.z, 篮球场地.半径)) return false;
    player.篮球进行中 = true;
    player.篮球得分 = 0;
    player.篮球投篮数 = 0;
    player.篮球剩余毫秒 = 世界房间.篮球总毫秒;
    player.篮球目标 = this.掷篮球目标();
    this.events.push({ type: 'basketball:started', actorId: player.id });
    return true;
  }
  private 篮球投篮(player: 玩家状态, 释放值: number): boolean {
    if (!player.篮球进行中) return false;
    if (player.篮球投篮数 >= 篮球投篮上限) return false;
    if (!Number.isFinite(释放值) || 释放值 < 0 || 释放值 > 1) return false;
    const 命中 = Math.abs(释放值 - player.篮球目标) <= 世界房间.篮球命中窗口;
    player.篮球投篮数 += 1;
    player.篮球目标 = this.掷篮球目标();
    if (命中) {
      player.篮球得分 += 1;
      this.记篮筐进度(player);
    }
    if (player.篮球投篮数 >= 篮球投篮上限) {
      player.篮球进行中 = false;
      player.篮球冷却到 = Date.now() + 世界房间.篮球冷却毫秒;
    }
    this.events.push({ type: 命中 ? 'basketball:scored' : 'basketball:missed', actorId: player.id, payload: { 得分: player.篮球得分, 投篮数: player.篮球投篮数, 剩余毫秒: player.篮球剩余毫秒 } });
    return true;
  }
  private 记篮筐进度(player: 玩家状态): void {
    const 篮筐 = 最近篮筐锚点(player.position.x, player.position.z, 篮筐命中半径);
    if (!篮筐 || player.篮筐完成表.includes(篮筐.id)) return;
    player.篮筐完成表.push(篮筐.id);
    const 现在 = Date.now();
    player.专注增益记录 = player.专注增益记录.filter(时间 => 现在 - 时间 < 专注增益窗口毫秒);
    const 增益生效 = player.专注增益记录.length < 专注增益窗口上限;
    if (增益生效) {
      player.专注增益记录.push(现在);
      player.专注值 = Math.min(专注值上限, player.专注值 + 专注单次增益);
    }
    const 进度 = 计算篮筐进度(player.篮筐完成表);
    this.events.push({ type: 'basketball:hoop', actorId: player.id, payload: { 篮筐编号: 篮筐.id, 篮筐进度: 进度.已进数, 篮筐总数: 进度.总数, 达标数: 进度.达标数, 是否达标: 进度.是否达标, focus: player.专注值, 增益生效 } });
  }

  private 领取成就(player: 玩家状态, id: string): boolean {
    const 现有 = this.额外进度.get(player.id) ?? {};
    if (!现有.成就 || typeof 现有.成就 !== 'object') return false;
    const 状态 = 反序列化成就(现有.成就).状态;
    const 结果 = 领取成就奖励(状态, id);
    if (!结果.ok || !结果.奖励) return false;
    const 奖励 = 结果.奖励;
    if (奖励.现金 > 0) this.分层入账(player, 奖励.现金, 'achievement:reward');
    this.额外进度.set(player.id, { ...现有, 成就: 序列化成就(状态) });
    this.events.push({ type: 'achievement:claimed', actorId: player.id, payload: { id, 奖励: { ...奖励 }, 现金: player.cash } });
    this.资金变动提交?.([player.id]);
    return true;
  }

  存档(id: string): ReturnType<typeof 导出玩家存档> | null {
    const player = this.玩家.get(id);
    if (player) player.casinoChips = this.筹码.get(id) ?? player.casinoChips;
    if (!player) return null;
    player.存档修订 = Math.min(1e15, player.存档修订 + 1);
    const 结果 = 导出玩家存档(player) as ReturnType<typeof 导出玩家存档> & {
      车库?: unknown;
      载具块?: Record<string, 快照载具块>;
      室内?: unknown;
      游玩秒数?: number;
      地名?: string;
      存档槽位?: string;
    };
    const 当前载具 = player.vehicleId ? this.车辆.get(player.vehicleId) : null;
    if (当前载具) 结果.载具位置 = { 载具id: 当前载具.id, 位置: { ...当前载具.position }, 朝向: 当前载具.heading };
    结果.车库 = this.车库存档(id);
    结果.载具块 = this.玩家载具快照(id);
    if (当前载具) {
      结果.载具座位 = { 载具id: 当前载具.id, 座位: player.vehicleSeat };
      if (!结果.载具块[当前载具.id]) 结果.载具块[当前载具.id] = this.在座载具块(player, 当前载具);
    }
    结果.室内 = player.室内 ? { 场所: player.室内.场所, x: player.室内.x, z: player.室内.z, 旋转: player.室内.旋转, 朝向: player.室内.heading } : null;
    结果.游玩秒数 = this.当前游玩秒数(id);
    结果.地名 = this.当前地名(player);
    结果.存档槽位 = this.取存档槽位(id);
    return { ...结果, ...this.额外进度.get(id) } as typeof 结果;
  }

  private 车库存档(id: string) {
    const 车库 = this.车库(id);
    return {
      上次召唤At: 车库.上次召唤At,
      车位: 车库.车位.map(车 => ({ 载具id: 车.载具id, 车型: 车.车型, 状态: 车.状态, 改装: { ...车.改装 }, 追踪器: 车.追踪器 }))
    };
  }

  玩家载具快照(id: string): Record<string, 快照载具块> {
    const 块表: Record<string, 快照载具块> = {};
    for (const 车 of this.车库(id).车位) {
      if (车.状态 === '已售') continue;
      const 载具 = this.车辆.get(车.载具id);
      const 位置 = 车.状态 === '停放' ? 车.位置 ?? 载具?.position : 载具?.position ?? 车.位置;
      const 朝向 = 载具?.heading ?? 车.位置?.heading ?? 0;
      块表[车.载具id] = {
        型号: 车.车型,
        归属玩家: id,
        位置: { x: 位置?.x ?? 0, y: 位置?.y ?? 0, z: 位置?.z ?? 0 },
        朝向,
        损伤: this.载具损伤块(车.载具id),
        储物: this.载具储物块(车.载具id),
        改装: { ...规范化改装(this.载具改装表.get(车.载具id) ?? 车.改装), 追踪器: 车.追踪器 ? 1 : 0 },
        停放状态: 车.状态,
        座位占用: this.载具座位块(车.载具id),
        最后有人At: this.载具最后有人At(车.载具id)
      };
    }
    return 块表;
  }

  世界载具快照(): Record<string, 快照载具块> {
    const 块表: Record<string, 快照载具块> = {};
    for (const [载具id, 载具] of this.车辆) {
      if (载具.kind !== 'vehicle' || this.载具所有者.has(载具id) || this.停放载具.has(载具id)) continue;
      块表[载具id] = {
        型号: 载具.型号 ?? 载具.variant,
        归属玩家: null,
        位置: { ...载具.position },
        朝向: 载具.heading,
        损伤: this.载具损伤块(载具id),
        储物: this.载具储物块(载具id),
        改装: 规范化改装(this.载具改装表.get(载具id)),
        停放状态: '世界',
        座位占用: this.载具座位块(载具id),
        最后有人At: this.载具最后有人At(载具id)
      };
    }
    return 块表;
  }

  private 在座载具块(player: 玩家状态, 载具: 网络实体): 快照载具块 {
    return {
      型号: 载具.型号 ?? 载具.variant,
      归属玩家: null,
      位置: { ...载具.position },
      朝向: 载具.heading,
      损伤: this.载具损伤块(载具.id),
      储物: this.载具储物块(载具.id),
      改装: 规范化改装(this.载具改装表.get(载具.id)),
      停放状态: '世界',
      座位占用: [{ 座位: player.vehicleSeat, 玩家id: player.id }],
      最后有人At: this.载具最后有人At(载具.id)
    };
  }

  private 载具损伤块(载具id: string): Record<string, number> {
    const 载具 = this.车辆.get(载具id);
    const 结果: Record<string, number> = {};
    for (const [区域, 值] of Object.entries(规范化损伤(载具?.损伤))) 结果[区域] = Math.round(值 * 100);
    return 结果;
  }

  private 载具储物块(载具id: string): Array<{ 物品id: string; 数量: number }> {
    const 栏 = this.载具储物表.get(载具id);
    return 栏 ? 栏.槽.map(槽 => ({ 物品id: 槽.物品id, 数量: 槽.数量 })) : [];
  }

  private 载具座位块(载具id: string): Array<{ 座位: 座位标识; 玩家id: string }> {
    const 结果: Array<{ 座位: 座位标识; 玩家id: string }> = [];
    for (const 玩家 of this.玩家.values()) if (玩家.vehicleId === 载具id) 结果.push({ 座位: 玩家.vehicleSeat, 玩家id: 玩家.id });
    for (const [玩家id, 预留] of this.载具座位预留) if (预留.载具id === 载具id && !结果.some(项 => 项.玩家id === 玩家id)) 结果.push({ 座位: 预留.座位, 玩家id });
    return 结果;
  }

  private 载具最后有人At(载具id: string): number {
    return this.街面载具.get(载具id)?.最后有人At ?? this.时钟();
  }

  private 当前游玩秒数(id: string): number {
    const 旧 = this.存档元数据.get(id)?.游玩秒数 ?? 0;
    const 起点 = this.游玩起点.get(id);
    return 旧 + (起点 === undefined ? 0 : Math.max(0, Math.floor((this.时钟() - 起点) / 1000)));
  }

  private 当前地名(player: 玩家状态): string {
    const 区域 = 取区域(player.position.x, player.position.z);
    return 区域?.id ?? this.存档元数据.get(player.id)?.地名 ?? '';
  }

  private 标世界脏(): void {
    this.世界载具脏 = true;
  }

  取并清除世界载具脏(): boolean {
    const 脏 = this.世界载具脏;
    this.世界载具脏 = false;
    return 脏;
  }

  世界载具需保存(): boolean {
    if (this.世界载具脏) return true;
    for (const 玩家 of this.玩家.values()) if (玩家.vehicleId && !this.载具所有者.has(玩家.vehicleId)) return true;
    return false;
  }

  应用世界载具(块表: Record<string, 快照载具块>): void {
    for (const [载具id, 块] of Object.entries(块表)) {
      if (块.归属玩家 !== null || 块.停放状态 === '已售' || 块.停放状态 === '停放') continue;
      const 车种 = 取车种(块.型号);
      const 位置 = 迁入载具坐标(车种, 块.位置);
      let 载具 = this.车辆.get(载具id);
      if (!载具) {
        载具 = { id: 载具id, kind: 'vehicle', position: 位置, heading: 块.朝向, variant: 块.型号, 型号: 块.型号, seats: 取载具座位数(块.型号 ?? 车种), 损伤: 空损伤() };
        this.车辆.set(载具id, 载具);
        if (载具id.startsWith('街面-')) {
          const 序号 = Number(载具id.slice('街面-'.length));
          this.街面载具.set(载具id, { 创建At: 块.最后有人At, 最后有人At: 块.最后有人At, 归属: '' });
          if (Number.isSafeInteger(序号) && 序号 > this.街面载具序号) this.街面载具序号 = 序号;
        }
      } else {
        载具.position = 位置;
        载具.heading = 块.朝向;
        载具.variant = 块.型号 || 载具.variant;
      }
      const 损伤 = 损伤自块(块.损伤);
      载具.损伤 = 损伤;
      this.载具储物表.set(载具id, { 槽: 块.储物.map(槽 => ({ 物品id: 槽.物品id, 数量: 槽.数量 })) });
      this.载具改装表.set(载具id, 规范化改装(块.改装));
      if (损伤等级(损伤) === '报废') this.已爆载具.add(载具id); else this.已爆载具.delete(载具id);
      for (const 座位 of 块.座位占用) if (!this.玩家.has(座位.玩家id)) this.载具座位预留.set(座位.玩家id, { 载具id, 座位: 座位.座位 });
    }
    for (const 载具id of [...this.车辆.keys()]) if (!块表[载具id] && !this.载具所有者.has(载具id)) this.车辆.delete(载具id);
    this.世界载具脏 = false;
  }

  设置存档槽位(id: string, 槽位: string): void {
    this.存档槽位.set(id, 槽位);
  }

  取存档槽位(id: string): string {
    return this.存档槽位.get(id) ?? 自动存档槽位;
  }

  取存档元数据(id: string): { 游玩秒数: number; 地名: string } | null {
    const 值 = this.存档元数据.get(id);
    return 值 ? { ...值 } : null;
  }

  保存玩家进度(id: string, 消息: unknown): { ok: true; 槽位: string; 接受: string[]; 降级: string[]; 越权: string[] } | { ok: false; 原因: string; 说明: string } {
    const player = this.玩家.get(id);
    if (!player) return { ok: false, 原因: '无玩家', 说明: '玩家不在房间里' };
    const 解析 = 解析存档加载(消息);
    if (!解析.成功) {
      this.日志('warn', '存档保存拒绝', { 玩家: id, 原因: 解析.原因 });
      return { ok: false, 原因: 解析.原因, 说明: 恢复说明(解析.原因) };
    }
    const 请求 = 解析.请求;
    const 越权 = [...请求.越权字段];
    if (请求.原生任务存档) 越权.push('原生任务存档');
    const 降级: string[] = [];
    const 附加 = 清洗额外进度(消息);
    if (附加.接受.length > 0) {
      const 现有 = this.额外进度.get(id) ?? {};
      this.额外进度.set(id, { ...现有, ...附加.值 });
    }
    if (请求.游玩秒数 > 0 || 请求.地名.length > 0) {
      const 旧 = this.存档元数据.get(id);
      this.存档元数据.set(id, { 游玩秒数: Math.max(旧?.游玩秒数 ?? 0, 请求.游玩秒数), 地名: 请求.地名 || 旧?.地名 || '' });
    }
    if (越权.length > 0) this.日志('warn', '存档保存越权字段已忽略', { 玩家: id, 槽位: 请求.槽位, 字段: 越权 });
    this.存档槽位.set(id, 请求.槽位);
    player.存档修订 = Math.min(1e15, player.存档修订 + 1);
    this.events.push({ type: 'save:saved', actorId: id, payload: { 槽位: 请求.槽位, 接受: [], 降级, 越权 } });
    return { ok: true, 槽位: 请求.槽位, 接受: [], 降级, 越权 };
  }

  async 提交反馈(id: string, 原始: unknown): Promise<反馈结果> {
    if (!this.玩家.has(id)) return { ok: false, 原因: 反馈未认证原因 };
    const 校验 = 校验反馈(原始);
    if (!校验.ok) {
      this.日志('warn', '反馈被拒', { 玩家: id, 原因: 校验.原因 });
      return 校验;
    }
    const 配额 = this.反馈限流.占用(id);
    if (!配额.ok) {
      this.日志('warn', '反馈被拒', { 玩家: id, 原因: 反馈频繁原因, 剩余毫秒: 配额.剩余毫秒 });
      return { ok: false, 原因: 反馈频繁原因, 剩余毫秒: 配额.剩余毫秒 };
    }
    this.反馈序号 = Math.min(1e9, this.反馈序号 + 1);
    const 服务器时间 = this.时钟();
    const 记录: 反馈记录 = { 编号: 生成反馈编号(服务器时间, this.反馈序号), 用户id: id, ...校验.提交, 服务器时间, 状态: 反馈状态 };
    if (this.反馈落库) {
      let 已落库 = false;
      try { 已落库 = await this.反馈落库(记录); } catch { 已落库 = false; }
      if (!已落库) {
        this.反馈限流.退还(id);
        this.日志('error', '反馈落库失败', { 玩家: id, 编号: 记录.编号 });
        return { ok: false, 原因: 反馈存储失败原因 };
      }
    }
    this.日志('info', '反馈已收', { 玩家: id, 编号: 记录.编号, 类别: 记录.类别, 长度: [...记录.正文].length, 联系: 记录.联系 !== null, 画面: 记录.画面 !== null });
    return { ok: true, 回执: { 编号: 记录.编号, 状态: 记录.状态, 时间: 服务器时间 } };
  }

  查看存档槽位(id: string, 槽位: string, 快照: 玩家存档 | null): { ok: true; 回执: Record<string, unknown> } | { ok: false; 原因: string; 说明: string } {
    const player = this.玩家.get(id);
    if (!player) return { ok: false, 原因: '无玩家', 说明: '玩家不在房间里' };
    if (!快照) {
      const 回执 = {
        恢复: [], 降级: [], 现金: player.cash, 银行: player.bank, 武器: 0, 物品栏: 0, 收藏: 0,
        位置: { ...player.position }, 载具: player.vehicleId,
        任务: { 进行中: null, 已完成: Object.values(player.missionProgress).filter(进度 => 进度 === 2).length },
        越权: [], 权威: '空槽位', 槽位
      };
      this.events.push({ type: 'save:loaded', actorId: id, payload: 回执 });
      this.日志('warn', '空存档槽位只读回执', { 玩家: id, 槽位 });
      return { ok: true, 回执 };
    }
    const 回执 = {
      恢复: ['槽位快照'], 降级: [], 现金: 快照.cash, 银行: 快照.bank,
      武器: Object.keys(快照.weapons ?? {}).length, 物品栏: 0, 收藏: (快照.收藏条目 ?? []).length,
      位置: { ...(快照.位置 ?? player.position) }, 载具: 快照.载具座位?.载具id ?? null,
      任务: { 进行中: null, 已完成: 0 }, 越权: [], 权威: '服务端', 槽位, 快照
    };
    this.events.push({ type: 'save:loaded', actorId: id, payload: 回执 });
    this.日志('info', '存档槽位只读回执', { 玩家: id, 槽位, 权威: '服务端' });
    return { ok: true, 回执 };
  }

  private 按快照恢复(id: string, player: 玩家状态, 恢复: 快照恢复): void {
    player.position = 是水域坐标(恢复.位置) ? 约束潜水坐标(恢复.位置) : 约束世界坐标(恢复.位置);
    player.heading = 恢复.朝向;
    player.本地模式 = 恢复.本地模式 === 'diving' || 恢复.本地模式 === 'parachute' || 恢复.本地模式 === 'swim'
      ? 恢复.本地模式
      : 是水域坐标(player.position) ? 'swim' : 'person';
    player.室内 = 恢复.室内 ? this.恢复室内(恢复.室内, player) : null;
    this.存档槽位.set(id, 恢复.存档槽位 || 自动存档槽位);
    this.存档元数据.set(id, { 游玩秒数: Math.max(0, 恢复.游玩秒数), 地名: 恢复.地名 });
    this.恢复玩家载具(id, 恢复.载具);
    this.恢复玩家座位(player, 恢复.载具, 恢复.载具座位 ?? null);
    this.恢复预留座位(player);
  }

  private 恢复室内(源: 快照室内, player: 玩家状态): NonNullable<玩家状态['室内']> | null {
    const 场所 = 室内场所表[源.场所];
    if (!场所) return null;
    if (!在一体内(场所, player.position.x, player.position.z)) return null;
    return this.建室内状态(场所, player);
  }

  private 恢复玩家载具(id: string, 块表: Record<string, 快照载具块>): void {
    const 车库 = 建车库(id);
    for (const [载具id, 块] of Object.entries(块表)) {
      if (块.归属玩家 !== id) continue;
      const 改装 = 规范化改装(块.改装);
      this.载具所有者.set(载具id, id);
      this.载具改装表.set(载具id, 改装);
      const 车种 = 取车种(块.型号);
      const 位置 = 迁入载具坐标(车种, 块.位置);
      let 载具 = this.车辆.get(载具id);
      if (!载具) {
        载具 = { id: 载具id, kind: 'vehicle', position: 位置, heading: 块.朝向, variant: 块.型号, 型号: 块.型号, seats: 取载具座位数(块.型号 ?? 车种), 损伤: 损伤自块(块.损伤) };
        this.车辆.set(载具id, 载具);
      }
      const 块损伤 = 损伤自块(块.损伤);
      载具.损伤 = 块损伤;
      if (损伤等级(块损伤) === '报废') this.已爆载具.add(载具id); else this.已爆载具.delete(载具id);
      if (块.停放状态 === '停放') {
        载具.position = { ...载具.position, y: -400 };
        this.停放载具.add(载具id);
      } else {
        载具.position = 位置;
        载具.heading = 块.朝向;
        this.停放载具.delete(载具id);
      }
      载具.variant = 块.型号 || 载具.variant;
      this.载具储物表.set(载具id, { 槽: 块.储物.map(槽 => ({ 物品id: 槽.物品id, 数量: 槽.数量 })) });
      车库.车位.push({
        载具id, 车型: 块.型号, 车种, 所有者: id, 状态: 块.停放状态,
        位置: 块.停放状态 === '世界' ? { x: 块.位置.x, y: 块.位置.y, z: 块.位置.z, heading: 块.朝向 } : null,
        改装, 追踪器: 块.改装.追踪器 === 1
      });
    }
    this.车库表.set(id, 车库);
  }

  private 恢复玩家座位(player: 玩家状态, 块表: Record<string, 快照载具块>, 指针?: 快照载具座位指针 | null): void {
    if (player.vehicleId) return;
    const 按指针 = 指针 ? this.按指针恢复座位(player, 块表, 指针) : false;
    if (按指针) return;
    for (const [载具id, 块] of Object.entries(块表)) {
      const 座位 = 块.座位占用.find(项 => 项.玩家id === player.id);
      if (!座位) continue;
      const 载具 = this.取或恢复快照载具(载具id, 块);
      if (!载具) {
        this.日志('warn', '快照座位未恢复', { 玩家: player.id, 载具: 载具id, 原因: '载具不在世界且不是世界车' });
        return;
      }
      this.入座(player, 载具, 座位.座位, '个人快照载具块');
      return;
    }
  }

  private 按指针恢复座位(player: 玩家状态, 块表: Record<string, 快照载具块>, 指针: 快照载具座位指针): boolean {
    const 块 = 块表[指针.载具id];
    const 载具 = this.取或恢复快照载具(指针.载具id, 块);
    if (!载具) {
      this.日志('warn', '快照座位未恢复', { 玩家: player.id, 载具: 指针.载具id, 原因: '载具不在世界且无块' });
      return false;
    }
    if (!this.座位可用(载具, 指针.座位, player.id)) return false;
    this.入座(player, 载具, 指针.座位, '个人快照载具座位');
    return true;
  }

  private 取或恢复快照载具(载具id: string, 块?: 快照载具块): 网络实体 | null {
    const 已有 = this.车辆.get(载具id);
    if (已有) return this.停放载具.has(载具id) ? null : 已有;
    if (!块 || 块.停放状态 !== '世界') return null;
    const 车种 = 取车种(块.型号);
    const 载具: 网络实体 = {
      id: 载具id,
      kind: 'vehicle',
      position: 迁入载具坐标(车种, 块.位置),
      heading: 块.朝向,
      variant: 块.型号,
      型号: 块.型号,
      seats: 取载具座位数(块.型号 ?? 车种),
      损伤: 损伤自块(块.损伤)
    };
    this.车辆.set(载具id, 载具);
    this.载具储物表.set(载具id, { 槽: 块.储物.map(槽 => ({ 物品id: 槽.物品id, 数量: 槽.数量 })) });
    this.载具改装表.set(载具id, 规范化改装(块.改装));
    if (损伤等级(损伤自块(块.损伤)) === '报废') this.已爆载具.add(载具id);
    if (载具id.startsWith('街面-')) {
      const 序号 = Number(载具id.slice('街面-'.length));
      if (!this.街面载具.has(载具id)) this.街面载具.set(载具id, { 创建At: 块.最后有人At, 最后有人At: 块.最后有人At, 归属: '' });
      if (Number.isSafeInteger(序号) && 序号 > this.街面载具序号) this.街面载具序号 = 序号;
    }
    this.标世界脏();
    return 载具;
  }

  private 恢复预留座位(player: 玩家状态): void {
    const 预留 = this.载具座位预留.get(player.id);
    if (!预留) return;
    this.载具座位预留.delete(player.id);
    if (player.vehicleId) return;
    const 载具 = this.车辆.get(预留.载具id);
    if (!载具) {
      this.日志('warn', '重连座位未恢复', { 玩家: player.id, 载具: 预留.载具id, 原因: '载具不存在' });
      return;
    }
    if (this.停放载具.has(载具.id) || this.已爆载具.has(载具.id)) {
      this.日志('warn', '重连座位未恢复', { 玩家: player.id, 载具: 载具.id, 原因: '载具已停放或报废' });
      return;
    }
    if (!this.座位可用(载具, 预留.座位, player.id)) {
      this.日志('warn', '重连座位未恢复', { 玩家: player.id, 载具: 载具.id, 座位: 预留.座位, 原因: '座位已被占用', 落点: { ...player.position } });
      return;
    }
    this.入座(player, 载具, 预留.座位, '世界载具座位占用');
  }

  private 记录座位预留(player: 玩家状态): void {
    if (!player.vehicleId) return;
    const 载具 = this.车辆.get(player.vehicleId);
    if (!载具 || this.停放载具.has(载具.id) || this.已爆载具.has(载具.id)) return;
    if (!this.座位可用(载具, player.vehicleSeat, player.id)) return;
    this.载具座位预留.set(player.id, { 载具id: 载具.id, 座位: player.vehicleSeat });
    this.标世界脏();
  }

  private 座位可用(载具: 网络实体, 座位: 座位标识, 玩家id: string): boolean {
    const 键 = 规范化座位(座位);
    const 座位总数 = Math.max(1, Math.floor(Number(载具.seats ?? 2)));
    if (座位序号(键) >= 座位总数) return false;
    const 乘员 = [...this.玩家.values()].filter(其他 => 其他.id !== 玩家id && 其他.vehicleId === 载具.id);
    const 编排中 = this.编排中座位占用(载具.id, 玩家id);
    return !乘员.some(项 => 规范化座位(项.vehicleSeat) === 键) && !编排中.some(项 => 项.座位 === 键);
  }

  private 入座(player: 玩家状态, 载具: 网络实体, 座位: 座位标识, 来源: string): void {
    player.vehicleId = 载具.id;
    player.vehicleSeat = 座位;
    player.本地模式 = this.座位模式(载具, 座位);
    player.position = { ...载具.position };
    player.移动速度 = 0;
    player.撞击 = 初始化撞击状态(player.health);
    this.events.push({ type: 'vehicle:seat-restored', actorId: player.id, payload: { vehicleId: 载具.id, 座位, 来源 } });
    this.日志('info', '重连回到原座位', { 玩家: player.id, 载具: 载具.id, 座位, 来源 });
  }

  快照(forId?: string): 房间快照 {
    const 自己 = forId ? this.玩家.get(forId) : undefined;
    if (forId && 自己) this.恢复原生任务(forId);
    const 任务存档修订 = forId ? this.原生任务修订.get(forId) ?? 0 : 0;
    const 需发任务存档 = Boolean(forId && 自己 && this.已发任务修订.get(forId) !== 任务存档修订);
    if (需发任务存档 && forId) this.已发任务修订.set(forId, 任务存档修订);
    const 快照: 房间快照 = {
      tick: this.tickCount,
      serverTime: this.time,
      players: [...this.玩家.values()].map(player => ({ id: player.id, displayName: player.displayName, position: { ...player.position }, heading: player.heading, health: player.health, alive: player.alive, vehicleId: player.vehicleId, vehicleSeat: player.vehicleSeat, character: player.character, weapon: player.weapon, 本地模式: player.本地模式, action: this.角色动作.get(player.id)?.动作 ?? 'idle', actionSpeed: this.角色动作.get(player.id)?.speed ?? 0, actionServerTime: Date.now() })),
      entities: this.网络载具(自己).concat(this.警察实体(自己)).concat(this.街面行人实体(自己)).concat([...this.店铺警卫.entries()].flatMap(([shopId, 警卫列表]) => 警卫列表.map((警卫, 序号) => ({ id: `guard-${shopId}-${序号}`, kind: 'ped' as const, position: { x: 警卫.x, y: 0, z: 警卫.z }, heading: 0, variant: 'security' })))),
      self: 自己 ? { id: 自己.id, displayName: 自己.displayName, position: { ...自己.position }, 室内: 自己.室内 ? { ...自己.室内, 中心: { x: 自己.室内.中心.x, z: 自己.室内.中心.z } } : null, heading: 自己.heading, health: 自己.health, armor: 自己.armor, 体力: Math.round(自己.体力), alive: 自己.alive, vehicleId: 自己.vehicleId, vehicleSeat: 自己.vehicleSeat, 撞击: 自己.撞击 ? { ...自己.撞击 } : undefined, cash: 自己.cash, casinoChips: this.筹码.get(自己.id) ?? 0, bank: 自己.bank, weapon: 自己.weapon, weapons: structuredClone(自己.weapons), 携行: structuredClone(自己.携行), wantedLevel: 自己.wantedLevel, wantedHeat: 自己.wantedHeat, 通缉状态: this.通缉.get(自己.id)?.state ?? 'none', 通缉热区: this.通缉.get(自己.id)?.热区() ?? null, 通缉识别: this.通缉.get(自己.id)?.识别.描述, missionProgress: { ...自己.missionProgress }, character: 自己.character, 本地模式: 自己.本地模式, action: this.角色动作.get(自己.id)?.动作 ?? 'idle', 氧气: 自己.氧气, 水下发现: [...自己.水下发现], 篮球得分: 自己.篮球得分, 篮球剩余毫秒: 自己.篮球剩余毫秒, 篮球投篮数: 自己.篮球投篮数, 篮球目标: 自己.篮球目标, 篮球进行中: 自己.篮球进行中, 篮球冷却到: 自己.篮球冷却到, focus: 自己.专注值, 主角: 主角页快照(自己), 抢劫: this.抢劫.快照(自己.id, this.时钟()), 玩法: this.玩法快照(自己.id), 姿态: { 蹲伏: this.战姿态.get(自己.id)?.蹲伏 === true, 瞄准: this.战姿态.get(自己.id)?.瞄准 === true, 掩体: this.取掩体快照(自己.id) }, 附近警察: this.附近警察(自己), 物品栏: 物品栏快照(自己.物品栏, this.取出物品变化(自己.id)), 副手: 自己.副手 ? { 武器id: 自己.副手.武器id, magazine: 自己.副手.magazine, reserve: 自己.副手.reserve } : null, 收藏: [...自己.收藏条目], 挑战完成: [...自己.挑战状态.挑战完成], 金牌: [...自己.挑战状态.金牌], 篮筐进度: 计算篮筐进度(自己.篮筐完成表), 原生任务修订: 任务存档修订, ...(需发任务存档 ? { 原生任务存档: structuredClone(自己.原生任务存档 ?? {}) } : {}) } : undefined,
      room: { id: this.id, maxPlayers: 世界房间.容量, 掉落物: this.掉落物快照(自己), 动物: this.动物.快照(), 随机事件: this.随机事件.快照(自己 ? 自己.position : null), 商店库存: this.商店库存.快照(forId), invites: [...this.邀请.values()].filter(invite => !forId || invite.toId === forId || invite.fromId === forId), 队伍: forId ? 取队伍视图(this.队伍状态, forId) : null, 队伍邀请: forId ? 取玩家邀请列表(this.队伍状态, forId, this.time) : [], 转账流水: forId ? this.取转账流水(forId) : [], 商店: this.商店快照(), 车库: 自己 ? this.车库快照(自己.id) : null, 载具改装: 自己 ? this.全部载具改装快照() : {}, ...(自己 ? { 完成度: this.完成度(自己) } : {}) },
      missions: forId ? this.任务进度快照(forId) : [],
      legacyMissions: forId ? this.旧任务快照(forId) : [],
      objectives: forId ? this.任务目标快照(forId) : [],
      missionEntities: forId ? this.任务实体快照(forId) : [],
      casino: forId ? { chips: this.筹码.get(forId) ?? 0, games: ['blackjack', 'roulette', 'slots', 'wheel'] } : undefined,
    };
    if (快照.self && 自己) (快照.self as Record<string, unknown>).近战 = 近战快照(this.近战状态(自己.id), this.时钟());
    for (const 项 of 快照.players) {
      if (typeof 项.id !== 'string') continue;
      const 状态 = this.近战表.get(项.id);
      if (状态) (项 as unknown as Record<string, unknown>).近战 = 近战快照(状态, this.时钟());
    }
    return 快照;
  }

  推进(dt = 模拟步长): void {
    if (!Number.isFinite(dt) || dt <= 0 || dt > 5) return;
    const 固定步数 = Math.max(1, Math.round(dt / 模拟步长));
    this.编排时刻 += 固定步数 * 世界房间.编排步长毫秒;
    const 子步数 = Math.max(1, Math.ceil(dt / 0.25));
    const 步长 = dt / 子步数;
    for (let 子步 = 0; 子步 < 子步数; 子步++) this.推进子步(步长);
    this.推进编排结算();
  }

  private 推进编排结算(): void {
    const 现在 = this.编排时刻;
    for (const 执行器 of [...this.编排执行器表.values()]) {
      for (const 条目 of 执行器.推进(现在)) {
        const 占用 = this.编排占用表.get(条目.编排id);
        if (!占用 || 占用.结算过) continue;
        this.结算编排(占用, 现在);
      }
    }
    this.归还收招占用(现在);
    this.推进编排链(现在);
  }

  private 归还收招占用(现在: number): void {
    for (const 占用 of [...this.编排占用表.values()]) {
      if (现在 < 占用.收招到) continue;
      if (占用.结算过) this.编排占用表.delete(占用.编排id);
      else this.取消编排占用(占用, 现在, '超时');
    }
  }

  private 编排未被打断(发起者id: string): boolean {
    const 原始 = this.近战表.get(发起者id);
    if (!原始) return true;
    const 状态 = 推进近战(原始, this.时钟());
    return 状态.阶段 !== '被擒' && 状态.阶段 !== '锁喉' && 状态.阶段 !== '倒地' && 状态.阶段 !== '硬直';
  }

  private 结算编排(占用: 编排占用, 现在: number, 外部取消 = false): boolean {
    if (占用.结算过) return false;
    const 执行器 = this.编排执行器表.get(占用.发起者id);
    if (!执行器) return false;
    const 取消 = 外部取消 || !this.编排未被打断(占用.发起者id);
    const 结果: 编排结果 = 取消 ? '取消' : 占用.判定结果(占用, 现在);
    const 判定 = 执行器.结算({ 编排id: 占用.编排id, 结果, 现在 });
    if (!判定.接受 || !判定.首次) return false;
    占用.结算过 = true;
    const 玩家 = this.玩家.get(占用.发起者id);
    if (玩家 && !取消) 玩家.体力 = Math.max(0, 玩家.体力 - 占用.体力消耗);
    const 伤害 = 占用.应用(占用, 结果);
    this.推送编排结算(占用, 结果, 伤害, 取消 ? (外部取消 ? '主动取消' : '被打断') : null);
    return true;
  }

  private 取消编排占用(占用: 编排占用, 现在: number, 原因: string): boolean {
    if (占用.结算过) return false;
    占用.结算过 = true;
    this.编排执行器表.get(占用.发起者id)?.取消(占用.编排id, 现在);
    this.编排占用表.delete(占用.编排id);
    this.推送编排结算(占用, '取消', 0, 原因);
    return true;
  }

  private 推送编排结算(占用: 编排占用, 结果: 编排结果, 伤害: number, 原因: string | null): void {
    this.events.push({
      type: 'action:resolved',
      actorId: 占用.发起者id,
      targetId: 占用.目标id ?? undefined,
      payload: {
        编排id: 占用.编排id,
        动作: 占用.编排.动作,
        段: 占用.编排.段,
        结果,
        伤害,
        反馈: 结果 === '命中' ? 占用.编排.反馈类别 : null,
        命中帧毫秒: 占用.编排.命中帧毫秒,
        前摇毫秒: 占用.编排.前摇毫秒,
        收招毫秒: 占用.编排.收招毫秒,
        总毫秒: 占用.编排.总毫秒,
        触发毫秒: 占用.编排.结算触发毫秒,
        ...(原因 ? { 原因 } : {})
      }
    });
  }

  取消编排(玩家id: string, 原因 = '主动取消'): boolean {
    for (const 占用 of [...this.编排占用表.values()]) {
      if (占用.发起者id !== 玩家id || 占用.结算过) continue;
      const 窗口 = 占用.编排.可取消窗口;
      if (!窗口 || this.编排时刻 > 占用.起手于 + 窗口.止毫秒) continue;
      return this.取消编排占用(占用, this.编排时刻, 原因);
    }
    return false;
  }

  提交编排结算(编排id: string, 结果: 编排结果 = '命中'): boolean {
    const 占用 = this.编排占用表.get(编排id);
    if (占用) {
      if (占用.结算过) return false;
      if (结果 !== '取消') return this.结算编排(占用, this.编排时刻);
      const 窗口 = 占用.编排.可取消窗口;
      if (!窗口 || this.编排时刻 > 占用.起手于 + 窗口.止毫秒) return false;
      return this.结算编排(占用, this.编排时刻, true);
    }
    for (const 执行器 of this.编排执行器表.values()) {
      const 判定 = 执行器.结算({ 编排id, 结果, 现在: this.编排时刻 });
      if (判定.接受) return 判定.首次;
    }
    return false;
  }

  private 起手载具编排(玩家: 玩家状态, 动作: 编排动作名, 提交: (() => void) | null = null, 数据: unknown = null): 编排占用 | null {
    const 定义 = 编排目录表[动作];
    if (!定义 || this.载具编排冲突(玩家.id, 动作)) return null;
    const 编排结果 = 建动作编排({ 编排id: this.新编排id(玩家.id), 动作, 发起者: 玩家.id });
    if (!('编排' in 编排结果)) return null;
    return this.起手编排({
      编排: 编排结果.编排,
      发起者id: 玩家.id,
      体力消耗: 0,
      数据,
      判定结果: () => '命中',
      应用: () => {
        if (提交) 提交();
        return 0;
      }
    });
  }

  private 载具编排冲突(玩家id: string, 动作: 编排动作名): boolean {
    for (const 占用 of this.编排占用表.values()) {
      if (占用.发起者id !== 玩家id) continue;
      if (占用.编排.动作 === '抢车' || 占用.编排.动作 === '拽司机') return true;
      if (占用.编排.动作 === '上车' || 占用.编排.动作 === '下车') return true;
      if (占用.编排.动作 !== 动作) continue;
      return true;
    }
    return false;
  }

  private 抢车链进行中(玩家id: string): boolean {
    for (const 会话 of this.编排链表.values()) {
      if (会话.发起者id === 玩家id) return true;
    }
    return this.载具编排冲突(玩家id, '抢车');
  }

  private 开始抢车链(玩家: 玩家状态, 载具id: string, 拽司机: () => void, 坐入: () => void): boolean {
    if (this.抢车链进行中(玩家.id)) return false;
    const 链id = this.新编排id(玩家.id);
    const 拽编排结果 = 建动作编排({ 编排id: `${链id}#1`, 动作: '拽司机', 发起者: 玩家.id });
    const 抢编排结果 = 建动作编排({ 编排id: `${链id}#2`, 动作: '抢车', 发起者: 玩家.id });
    if (!('编排' in 拽编排结果) || !('编排' in 抢编排结果)) return false;
    const 编排们 = [拽编排结果.编排, 抢编排结果.编排];
    const 判定 = [() => '命中' as 编排结果, () => '命中' as 编排结果];
    const 效果 = [
      (): number => { 拽司机(); return 0; },
      (): number => { 坐入(); return 0; }
    ];
    return this.起手编排链(链id, 玩家.id, 编排们, 判定, 效果, { 载具id, 座位: 'driver' });
  }

  private 编排中座位占用(载具id: string, 排除id?: string): Array<{ 玩家id: string; 座位: 座位标识 }> {
    const 结果: Array<{ 玩家id: string; 座位: 座位标识 }> = [];
    const 已记 = new Set<string>();
    for (const 占用 of this.编排占用表.values()) {
      if (占用.发起者id === 排除id || 已记.has(占用.发起者id)) continue;
      const 数据 = 占用.数据 as { 载具id?: string; 座位?: unknown } | null;
      if (!数据 || 数据.载具id !== 载具id || !数据.座位) continue;
      if (!this.玩家.get(占用.发起者id)?.alive) continue;
      已记.add(占用.发起者id);
      结果.push({ 玩家id: 占用.发起者id, 座位: 规范化座位(数据.座位) });
    }
    return 结果;
  }

  编排锁住(id: string): boolean {
    for (const 占用 of this.编排占用表.values()) {
      if (占用.发起者id !== id) continue;
      if (占用.编排.动作 === '上车' || 占用.编排.动作 === '下车' || 占用.编排.动作 === '抢车' || 占用.编排.动作 === '拽司机') return true;
    }
    return false;
  }

  private 编排执行器(id: string): 动作编排执行器 {
    const 已有 = this.编排执行器表.get(id);
    if (已有) return 已有;
    const 玩家 = this.玩家.get(id);
    const 新建 = new 动作编排执行器(玩家 ? 玩家.体力 : 体力输出参数.体力上限);
    this.编排执行器表.set(id, 新建);
    return 新建;
  }

  private 同步编排体力(执行器: 动作编排执行器, 体力: number): void {
    const 内部 = 执行器 as unknown as { 体力值?: number };
    if (typeof 内部.体力值 !== 'number') return;
    内部.体力值 = Math.max(0, Math.min(体力输出参数.体力上限, 体力));
  }

  private 新编排id(发起者id: string): string {
    this.编排序号 += 1;
    return `${发起者id}-编排-${this.编排序号}`;
  }

  private 清理编排(id: string): void {
    for (const 占用 of [...this.编排占用表.values()]) {
      if (占用.发起者id === id) this.编排占用表.delete(占用.编排id);
    }
    for (const [链id, 会话] of [...this.编排链表]) {
      if (会话.发起者id === id) this.编排链表.delete(链id);
    }
    this.编排执行器表.delete(id);
  }

  private 起手编排(输入: {
    编排: 动作编排;
    发起者id: string;
    体力消耗: number;
    数据?: unknown;
    判定结果: (占用: 编排占用, 现在: number) => 编排结果;
    应用: (占用: 编排占用, 结果: 编排结果) => number;
  }): 编排占用 | null {
    const 执行器 = this.编排执行器(输入.发起者id);
    const 玩家 = this.玩家.get(输入.发起者id);
    this.同步编排体力(执行器, 玩家 ? 玩家.体力 : 体力输出参数.体力上限);
    const 起手 = 执行器.起手({ 编排: 输入.编排, 现在: this.编排时刻 });
    if (!起手.接受) return null;
    if (!起手.首次) return this.编排占用表.get(输入.编排.编排id) ?? null;
    const 占用: 编排占用 = {
      编排id: 输入.编排.编排id,
      编排: 输入.编排,
      发起者id: 输入.发起者id,
      目标id: 输入.编排.目标,
      起手于: this.编排时刻,
      触发到: this.编排时刻 + 输入.编排.结算触发毫秒,
      收招到: this.编排时刻 + 输入.编排.总毫秒,
      结算过: false,
      体力消耗: 输入.体力消耗,
      数据: 输入.数据 ?? null,
      判定结果: 输入.判定结果,
      应用: 输入.应用
    };
    this.编排占用表.set(占用.编排id, 占用);
    this.events.push({
      type: 'action:started',
      actorId: 输入.发起者id,
      targetId: 输入.编排.目标 ?? undefined,
      payload: {
        编排id: 占用.编排id,
        动作: 输入.编排.动作,
        段: 输入.编排.段,
        动画状态: 输入.编排.动画状态,
        占用层: 输入.编排.占用层,
        前摇毫秒: 输入.编排.前摇毫秒,
        命中帧毫秒: 输入.编排.命中帧毫秒,
        收招毫秒: 输入.编排.收招毫秒,
        总毫秒: 输入.编排.总毫秒,
        触发毫秒: 输入.编排.结算触发毫秒,
        可取消: 输入.编排.可取消窗口 !== null,
        ...(输入.数据 && typeof 输入.数据 === 'object' && '座位' in 输入.数据 ? { 座位: 规范化座位((输入.数据 as { 座位?: unknown }).座位) } : {})
      }
    });
    return 占用;
  }

  private 推进子步(dt: number): void {
    this.tickCount += Math.max(1, Math.round(dt / 模拟步长));
    this.time += dt;
    const 车辆前位 = new Map<string, 向量>();
    for (const [id, 载具] of this.车辆) 车辆前位.set(id, { x: 载具.position.x, y: 载具.position.y, z: 载具.position.z });
    const 玩家前位 = new Map<string, 向量>();
    for (const [id, 玩家] of this.玩家) 玩家前位.set(id, { x: 玩家.position.x, y: 玩家.position.y, z: 玩家.position.z });
    for (const player of this.玩家.values()) {
      const 撞击 = player.撞击 ?? (player.撞击 = 初始化撞击状态(player.health));
      this.过期移动输入(player);
      if (this.抢车QTE.has(player.id)) {
        player.移动剩余 = 0;
        player.移动速度 = 0;
        player.移动方向 = { x: 0, y: 0, z: 0 };
        player.垂直输入 = 0;
      }
      if (this.编排锁住(player.id)) {
        player.移动剩余 = 0;
        player.移动速度 = 0;
        player.移动方向 = { x: 0, y: 0, z: 0 };
        player.垂直输入 = 0;
      }
      const 近战态 = this.近战表.get(player.id);
      if (近战态 && (近战态.阶段 === '被擒' || 近战态.阶段 === '锁喉' || 近战态.阶段 === '倒地')) {
        player.移动剩余 = 0;
        player.移动速度 = 0;
        player.移动方向 = { x: 0, y: 0, z: 0 };
      }
      if (!player.alive && (Math.abs(撞击.冲击X) > 0.01 || Math.abs(撞击.冲击Z) > 0.01 || 撞击.冲击Y > 0.01)) {
        const 位移 = 推进被撞位移(player.position.x, player.position.y, player.position.z, 撞击, dt);
        player.position = this.边界({ x: 位移.x, y: 0, z: 位移.z });
        player.撞击 = 推进撞击状态(撞击, dt, this.时钟());
      }
      if (player.alive && player.vehicleId) {
        const vehicle = this.车辆.get(player.vehicleId);
        if (vehicle) {
          if (player.vehicleSeat === 'driver') {
            if (player.本地模式 === 'helicopter') player.垂直速度 = Math.max(-16, Math.min(16, player.垂直输入 * 16));
            if (vehicle.variant === 'boat' && this.时钟() - player.最后输入At >= 船只手感_待校准.滑行起始毫秒) player.移动速度 = 滑行船只速度(player.移动速度, dt);
            const 方向长度 = Math.hypot(player.移动方向.x, player.移动方向.z);
            if (方向长度 > 0 && player.移动速度 > 0) {
              const 模式速度 = { person: 1.5, car: 36, cyclist: 19, helicopter: 52, boat: 船只手感_待校准.最高速度, swim: 1.5, diving: 4, parachute: 3 }[player.本地模式];
              const 速度 = Math.min(模式速度, player.移动速度) / 方向长度;
              vehicle.position = vehicle.variant === 'boat'
                ? 约束水域坐标({ ...vehicle.position, x: vehicle.position.x + player.移动方向.x * 速度 * dt, z: vehicle.position.z + player.移动方向.z * 速度 * dt })
                : this.边界({ ...vehicle.position, x: vehicle.position.x + player.移动方向.x * 速度 * dt, z: vehicle.position.z + player.移动方向.z * 速度 * dt });
              vehicle.heading = Math.atan2(player.移动方向.x, player.移动方向.z);
            }
            if (player.本地模式 === 'helicopter') {
              vehicle.position.y = Math.max(0, Math.min(380, vehicle.position.y + (player.垂直速度 ?? 0) * dt));
              if (vehicle.position.y === 0 && (player.垂直速度 ?? 0) < 0) player.垂直速度 = 0;
            }
            if (vehicle.variant === 'boat') vehicle.position = 约束水域坐标(vehicle.position);
            else if (player.本地模式 !== 'helicopter') vehicle.position = this.边界(vehicle.position);
          }
          player.position = { x: vehicle.position.x, y: vehicle.position.y, z: vehicle.position.z };
          player.heading = vehicle.heading;
        }
      } else if (player.alive && player.本地模式 === 'parachute') {
        player.垂直速度 = Math.max(-12, (player.垂直速度 ?? -1) - 9.8 * dt);
        player.position.y += player.垂直速度 * dt;
        player.position.x += player.移动方向.x * 3 * dt;
        player.position.z += player.移动方向.z * 3 * dt;
        if (player.position.y <= 0) {
          player.position.y = 0;
          player.本地模式 = 'person';
          player.垂直速度 = 0;
          player.移动速度 = 0;
          this.events.push({ type: 'vehicle:landed', actorId: player.id });
        }
      } else if (player.alive && player.本地模式 === 'diving') {
        const 长度 = Math.hypot(player.移动方向.x, player.移动方向.z);
        if (长度 > 0 && player.移动速度 > 0 && player.氧气 > 0) {
          player.position.x += player.移动方向.x * Math.min(4, player.移动速度) / 长度 * dt;
          player.position.z += player.移动方向.z * Math.min(4, player.移动速度) / 长度 * dt;
          this.定向(player, player.移动方向);
        }
        const 水平 = 约束水域坐标({ ...player.position, y: player.position.y });
        player.position.x = 水平.x;
        player.position.z = 水平.z;
        this.潜水.同步坐标(player.id, player.position);
        const 快照 = this.潜水.推进(player.id, dt);
        if (!快照) {
          this.清理潜水(player);
          player.position = 约束水域坐标(player.position);
        } else {
          player.position.y = 快照.position.y;
          player.氧气 = 快照.oxygen;
          if (!快照.active) {
            player.本地模式 = 'swim';
            player.position.y = 水面高度;
            player.垂直输入 = 0;
            player.垂直速度 = 0;
            player.移动速度 = 0;
            this.events.push({ type: 'dive:surfaced', actorId: player.id, payload: { reason: 'oxygen' } });
          } else if (player.垂直输入 > 0 && player.position.y >= 水面高度) {
            this.浮出(player, 'surface');
          }
        }
      } else if (player.alive && player.本地模式 === 'person' && player.撞击 && (player.撞击.状态 === '硬直' || player.撞击.状态 === '倒地' || player.撞击.状态 === '恢复')) {
        const 位移 = 推进被撞位移(player.position.x, player.position.y, player.position.z, player.撞击, dt);
        player.position = this.边界({ x: 位移.x, y: 0, z: 位移.z });
        player.移动剩余 = 0;
        player.移动速度 = 0;
        player.移动方向 = { x: 0, y: 0, z: 0 };
        player.撞击 = 推进撞击状态(player.撞击, dt, this.时钟());
      } else if (player.alive && player.本地模式 === 'swim') {
        const 长度 = Math.hypot(player.移动方向.x, player.移动方向.z);
        if (长度 > 0 && player.移动速度 > 0) {
          const 目标 = {
            x: player.position.x + player.移动方向.x * player.移动速度 / 长度 * dt,
            y: 水面高度,
            z: player.position.z + player.移动方向.z * player.移动速度 / 长度 * dt
          };
          const 岸点 = 游泳上岸点(player.position, 目标);
          if (岸点) {
            player.本地模式 = 'person';
            player.position = 岸点;
            player.移动速度 = 0;
            player.移动剩余 = 0;
            this.events.push({ type: 'swim:exited', actorId: player.id, payload: { position: { ...岸点 } } });
          } else {
            player.position = 约束水域坐标(目标);
          }
        } else player.position = 约束水域坐标(player.position);
        this.定向(player, player.移动方向);
      } else if (player.alive && player.移动剩余 > 0 && (!player.撞击 || player.撞击.状态 === '站立') && !this.在受击硬直(player.id)) {
        const 步长 = Math.min(dt, player.移动剩余);
        const 探针前位 = player.id === this.移动探针玩家 ? { x: player.position.x, z: player.position.z } : null;
        const 长度 = Math.hypot(player.移动方向.x, player.移动方向.z);
        if (长度 > 0 && player.移动速度 > 0) {
          const 速度 = Math.min(地面速度上限, player.移动速度) / 长度;
          const 目标 = {
            x: player.position.x + player.移动方向.x * 速度 * 步长,
            y: 0,
            z: player.position.z + player.移动方向.z * 速度 * 步长
          };
          const 在场所内 = Boolean(取所在室内场所(目标.x, 目标.z)) || 最近入口(目标, 门口判定距离) !== null;
          const 水点 = 在场所内 ? null : 步行入水点(player.position, 目标);
          if (水点) {
            player.本地模式 = 'swim';
            player.position = 水点;
            player.移动速度 = 0;
            player.移动剩余 = 0;
            player.垂直输入 = 0;
            player.垂直速度 = 0;
            this.events.push({ type: 'swim:entered', actorId: player.id, payload: { position: { ...水点 } } });
          } else {
            player.position = this.边界(目标);
          }
          this.定向(player, player.移动方向);
        }
        player.移动剩余 = Math.max(0, player.移动剩余 - 步长);
        if (探针前位) this.记移动探针({ 阶段: '积分', 玩家: player.id, 积分前: 探针前位, 积分后: { x: player.position.x, z: player.position.z }, 位移: Number(Math.hypot(player.position.x - 探针前位.x, player.position.z - 探针前位.z).toFixed(4)), 移动速度: player.移动速度, 步长: Number(步长.toFixed(4)) });
      }
      this.同步室内(player);
      this.武器.完成装填(player, this.时钟(), this.events);
      this.推进体力(player, dt);
      this.推进卡路里(player, dt);
      this.通缉.get(player.id)?.推进(dt, player.position, this.附近目击(player) || this.警察目击(player), this.events);
      if (player.篮球进行中 && player.篮球剩余毫秒 > 0) {
        player.篮球剩余毫秒 = Math.max(0, player.篮球剩余毫秒 - dt * 1000);
        if (player.篮球剩余毫秒 === 0) {
          player.篮球进行中 = false;
          player.篮球冷却到 = Date.now() + 世界房间.篮球冷却毫秒;
        }
      }
      this.自动推进任务(player);
    }
    for (const [id, 玩家] of this.玩家) {
      const 前 = 玩家前位.get(id);
      if (前) this.街面位移速度.set(id, Math.hypot(玩家.position.x - 前.x, 玩家.position.z - 前.z) / dt);
    }
    this.推进载具撞人(dt, 车辆前位, 玩家前位);
    this.推进街面行人(dt);
    this.推进街面观察();
    this.推进抢车QTE();
    this.推进抢车反击();
    this.回收街面载具(this.时钟());
    this.推进擒拿();
    this.动物.推进(dt);
    this.推进抢劫(dt);
    if (this.tickCount % 生成节拍tick === 0) this.推进随机事件();
    this.推进玩法会话();
    for (const [key, invite] of this.邀请) if (invite.expiresAt <= this.time) this.邀请.delete(key);
    if (this.tickCount % 20 === 0) 清理过期队伍邀请(this.队伍状态, this.time);
    for (const [token, expiresAt] of this.会话时间) if (expiresAt <= Date.now()) {
      const owner = this.会话.get(token);
      if (owner && !this.玩家.has(owner)) { this.会话.delete(token); this.会话时间.delete(token); }
    }
    for (const owner of this.任务.keys()) if (![...this.玩家.keys()].some(id => this.任务索引.get(id) === owner)) this.任务.delete(owner);
    for (const id of this.原生任务.keys()) if (!this.玩家.has(id)) { this.原生任务.delete(id); this.任务临时.delete(id); }
    this.推进任务敌人(dt);
    this.更新警察(dt);
  }

  private 携行拥有表(player: 玩家状态): Record<string, boolean> {
    const 拥有表: Record<string, boolean> = {};
    for (const 编号 of 武器顺序) 拥有表[编号] = Boolean(player.weapons[编号]);
    return 拥有表;
  }

  private 刷新携行(player: 玩家状态, 新武器?: 武器编号): void {
    const 拥有表 = this.携行拥有表(player);
    if (新武器) {
      const 变更 = 装上携行(拥有表, player.携行, 新武器);
      if (变更.ok) player.携行 = 变更.携行;
      return;
    }
    player.携行 = 规范携行(拥有表, player.携行, player.weapon);
  }

  private 推进载具撞人(dt: number, 车辆前位: Map<string, 向量>, 玩家前位: Map<string, 向量>): void {
    const 现在 = this.时钟();
    for (const [vehicleId, 载具] of this.车辆) {
      if (载具.position.y >= 2.6) continue;
      const 前 = 车辆前位.get(vehicleId);
      if (!前) continue;
      const 车速X = (载具.position.x - 前.x) / dt, 车速Z = (载具.position.z - 前.z) / dt;
      const 车速 = Math.hypot(车速X, 车速Z);
      if (车速 < 载具撞人参数.最低相对速度 * 0.35) continue;
      const 车体 = { id: vehicleId, x: 载具.position.x, z: 载具.position.z, prevX: 前.x, prevZ: 前.z, heading: 载具.heading, halfW: 0.86, halfL: 2.18, vx: 车速X, vz: 车速Z };
      const 车手 = [...this.玩家.values()].find(其他 => 其他.vehicleId === vehicleId && 其他.vehicleSeat === 'driver');
      for (const 玩家 of this.玩家.values()) {
        if (!玩家.alive || 玩家.vehicleId || 玩家.本地模式 !== 'person') continue;
        const 人前 = 玩家前位.get(玩家.id);
        if (!人前) continue;
        const 人体 = { id: 玩家.id, x: 玩家.position.x, z: 玩家.position.z, prevX: 人前.x, prevZ: 人前.z, radius: 0.45, vx: (玩家.position.x - 人前.x) / dt, vz: (玩家.position.z - 人前.z) / dt };
        const 结果 = 扫掠撞人(车体, 人体, dt);
        if (!结果) continue;
        const 反应 = 计算撞人反应(结果);
        if (反应.速度 <= 0) continue;
        const 键 = `${vehicleId}|${玩家.id}`;
        if (反应.硬直毫秒 <= 0) {
          玩家.position = this.边界({ x: 玩家.position.x + 反应.推力X * dt, y: 0, z: 玩家.position.z + 反应.推力Z * dt });
          continue;
        }
        if (!可再次撞(现在, this.撞人冷却.get(键) ?? -Infinity)) continue;
        const 状态 = 玩家.撞击 ?? 初始化撞击状态(玩家.health);
        if (状态.状态 === '死亡') continue;
        this.撞人冷却.set(键, 下次冷却(现在));
        if (反应.伤害 > 0) {
          if (车手) this.造成伤害(车手, 玩家, 反应.伤害);
          else {
            玩家.health = Math.max(0, 玩家.health - 反应.伤害);
            this.events.push({ type: 'player:damaged', actorId: 玩家.id, payload: { attackerId: vehicleId, damage: 反应.伤害, absorbed: 0, health: 玩家.health, armor: 玩家.armor, 来源: '载具' } });
            if (玩家.health <= 0) this.死亡(玩家.id, 'player');
          }
        }
        玩家.撞击 = 撞人后状态({ ...状态, 血量: 玩家.health }, 反应, 现在);
        if (!玩家.alive) 玩家.撞击 = { ...玩家.撞击, 状态: '死亡' };
        玩家.移动剩余 = 0;
        玩家.移动速度 = 0;
        this.events.push({ type: 'vehicle:hit', actorId: 玩家.id, payload: { vehicleId, 车手: 车手?.id ?? '', 车速: 结果.车速, 速度: 结果.相对速度, 伤害: 反应.伤害, 硬直毫秒: 反应.硬直毫秒, 倒地毫秒: 反应.倒地毫秒, 方向X: 反应.方向X, 方向Z: 反应.方向Z, x: 结果.接触X, y: 0.9, z: 结果.接触Z, health: 玩家.health } });
        if (车手) {
          this.events.push({ type: 'vehicle:impact', actorId: 车手.id, targetId: 玩家.id, payload: { vehicleId, 被撞: 玩家.id, 速度: 结果.相对速度, 伤害: 反应.伤害, 方向X: 反应.方向X, 方向Z: 反应.方向Z, x: 结果.接触X, y: 0.9, z: 结果.接触Z } });
          车手.移动速度 = Math.max(0, 车手.移动速度 * (1 - Math.min(0.3, 反应.伤害 / 300)));
        }
        this.日志('info', '载具撞人', { 载具: vehicleId, 车手: 车手?.id ?? '', 被撞: 玩家.id, 车速: 结果.车速, 伤害: 反应.伤害, 状态: 玩家.撞击.状态 });
      }
      for (const 行人 of this.街面行人.values()) {
        if (行人.身体.阶段 === '死亡') continue;
        if (现在 - 行人.上次撞 < 街面行人参数.被撞冷却毫秒) continue;
        const 人体 = { id: 行人.id, x: 行人.x, z: 行人.z, prevX: 行人.上X, prevZ: 行人.上Z, radius: 0.45, vx: (行人.x - 行人.上X) / dt, vz: (行人.z - 行人.上Z) / dt };
        const 结果 = 扫掠撞人(车体, 人体, dt);
        if (!结果) continue;
        const 反应 = 计算撞人反应(结果);
        if (反应.速度 <= 0) continue;
        const 档位 = 街面撞人档位(结果.相对速度);
        if (档位 === '无') {
          const 推点 = this.边界({ x: 行人.x + 反应.推力X * dt, y: 0, z: 行人.z + 反应.推力Z * dt });
          行人.x = 推点.x;
          行人.z = 推点.z;
          continue;
        }
        行人.上次撞 = 现在;
        行人.身体 = 施加街面撞击(行人.身体, 反应, 档位, 现在);
        if (行人.报案) 行人.报案 = null;
        const 撞点 = this.边界({ x: 结果.接触X, y: 0, z: 结果.接触Z });
        行人.x = 撞点.x;
        行人.z = 撞点.z;
        this.events.push({ type: 'vehicle:ped-hit', actorId: 车手?.id ?? vehicleId, targetId: 行人.id, payload: { vehicleId, 车手: 车手?.id ?? '', 档位, 车速: 结果.车速, 速度: 结果.相对速度, 伤害: 反应.伤害, 方向X: 反应.方向X, 方向Z: 反应.方向Z, x: 撞点.x, y: 0.9, z: 撞点.z, 生命: 行人.身体.生命 } });
        if (车手) {
          this.events.push({ type: 'vehicle:impact', actorId: 车手.id, targetId: 行人.id, payload: { vehicleId, 被撞: 行人.id, 速度: 结果.相对速度, 伤害: 反应.伤害, 方向X: 反应.方向X, 方向Z: 反应.方向Z, x: 撞点.x, y: 0.9, z: 撞点.z } });
          车手.移动速度 = Math.max(0, 车手.移动速度 * (1 - Math.min(0.3, 反应.伤害 / 300)));
          this.登记犯罪事件('kill_ped', 撞点, 车手);
        }
        this.日志('info', '街面撞人', { 载具: vehicleId, 车手: 车手?.id ?? '', 行人: 行人.id, 档位, 速度: 结果.相对速度, 生命: 行人.身体.生命 });
      }
      for (const [ownerId, 警组] of this.警察) {
        for (const [index, 警] of 警组) {
          const 人体 = { id: `police-${ownerId}-${index}`, x: 警.position.x, z: 警.position.z, prevX: 警.position.x, prevZ: 警.position.z, radius: 0.45, vx: 0, vz: 0 };
          const 结果 = 扫掠撞人(车体, 人体, dt);
          if (!结果) continue;
          const 反应 = 计算撞人反应(结果);
          if (反应.硬直毫秒 <= 0 || 反应.伤害 <= 0) continue;
          const 键 = `${vehicleId}|police|${ownerId}|${index}`;
          if (!可再次撞(现在, this.撞人冷却.get(键) ?? -Infinity)) continue;
          this.撞人冷却.set(键, 下次冷却(现在));
          警.生命 = Math.max(0, 警.生命 - 反应.伤害);
          警.position = this.边界({ x: 警.position.x + 反应.推力X * 0.09, y: 0, z: 警.position.z + 反应.推力Z * 0.09 });
          this.events.push({ type: 'police:damaged', actorId: ownerId, payload: { 编号: index, damage: 反应.伤害, health: 警.生命, 载具: vehicleId, 车速: 结果.车速 } });
          if (警.生命 <= 0) {
            警组.delete(index);
            this.增援等级.set(ownerId, 警组.size);
            this.events.push({ type: 'police:down', actorId: ownerId, payload: { 编号: index, 剩余: 警组.size, 载具: vehicleId } });
            if (车手) this.通缉.get(车手.id)?.犯罪('kill_cop', 载具.position, true, this.events);
            this.日志('info', '警察被载具撞倒', { 载具: vehicleId, 车手: 车手?.id ?? '', 编号: index, 剩余: 警组.size });
          } else if (车手) this.通缉.get(车手.id)?.犯罪('hit_cop', 载具.position, true, this.events);
        }
      }
    }
  }

  private 事件收件人(event: 领域事件): string[] {
    const 缓存 = this.收件人缓存.get(event);
    if (缓存) return 缓存;
    const 集合 = new Set(事件收件人(event));
    if (event.type === 'vehicle:carjacked' || event.type === 'vehicle:entered' || event.type === 'vehicle:exited') {
      for (const 玩家 of this.玩家.values()) 集合.add(玩家.id);
    }
    if (event.type === 'vehicle:lights') {
      const 横 = Number(event.payload?.x);
      const 纵 = Number(event.payload?.z);
      if (Number.isFinite(横) && Number.isFinite(纵)) {
        for (const 玩家 of this.玩家.values()) {
          if (Math.hypot(玩家.position.x - 横, 玩家.position.z - 纵) <= 街面叙事参数.路权.广播半径米) 集合.add(玩家.id);
        }
      }
    }
    if (event.type === 'street:provoked') {
      const 横 = Number(event.payload?.x);
      const 纵 = Number(event.payload?.z);
      if (Number.isFinite(横) && Number.isFinite(纵)) {
        for (const 玩家 of this.玩家.values()) {
          if (Math.hypot(玩家.position.x - 横, 玩家.position.z - 纵) <= 街面叙事参数.路权.广播半径米) 集合.add(玩家.id);
        }
      }
    }
    if (event.type === 'street:right-of-way') {
      const 横 = Number(event.payload?.x);
      const 纵 = Number(event.payload?.z);
      if (Number.isFinite(横) && Number.isFinite(纵)) {
        for (const 玩家 of this.玩家.values()) {
          if (Math.hypot(玩家.position.x - 横, 玩家.position.z - 纵) <= 街面叙事参数.路权.广播半径米) 集合.add(玩家.id);
        }
      }
    }
    if (event.type === 'combat:hit' || event.type === 'combat:shot' || event.type === 'combat:melee' || event.type.startsWith('combat:')) {
      if (typeof event.targetId === 'string') 集合.add(event.targetId);
      const x = Number(event.payload?.x);
      const z = Number(event.payload?.z);
      if (Number.isFinite(x) && Number.isFinite(z)) {
        for (const 玩家 of this.玩家.values()) {
          if (Math.hypot(玩家.position.x - x, 玩家.position.z - z) <= 旁听广播半径米) 集合.add(玩家.id);
        }
      }
    }
    const 结果 = [...集合].filter(id => typeof id === 'string' && id.length > 0);
    this.收件人缓存.set(event, 结果);
    return 结果;
  }

  取出事件(forId?: string): 领域事件[] {
    if (forId === undefined) {
      const out = this.events;
      this.events = [];
      this.事件已送达.clear();
      return out;
    }
    const out = this.events.filter(event => this.事件收件人(event).includes(forId) && !this.事件已送达.get(event)?.has(forId));
    for (const event of out) {
      const 已送达 = this.事件已送达.get(event) ?? new Set<string>();
      已送达.add(forId);
      this.事件已送达.set(event, 已送达);
    }
    this.回收事件();
    return out;
  }

  private 回收事件(): void {
    this.events = this.events.filter(event => {
      const 待送达 = this.事件收件人(event).filter(id => this.玩家.has(id) && !this.事件已送达.get(event)?.has(id));
      if (待送达.length) return true;
      this.事件已送达.delete(event);
      return false;
    });
  }

  private 边界(position: 向量): 向量 {
    return 约束世界坐标(position);
  }

  射击(id: string, held = false, 上报瞄准 = false): boolean {
    const 玩家 = this.玩家.get(id);
    if (!玩家?.alive || 玩家.vehicleId) return false;
    const 武器 = 武器表[玩家.weapon];
    const 视角 = this.视角.get(id);
    const 朝向 = 视角 ? 视角.偏航 : 玩家.heading;
    const 俯仰 = 视角 ? 视角.俯仰 : 0;
    const 瞄准 = 上报瞄准 === true || this.战姿态.get(id)?.瞄准 === true;
    const 档位 = 武器射击档位(武器, { 正在瞄准: 瞄准, 正在按住: held === true }) ?? undefined;
    if (!this.武器.开火(玩家, this.时钟(), held === true, this.events, 档位)) return false;
    const 连发 = this.取连发序号(id, 玩家.weapon, 档位 === '连发');
    if (玩家.weapon !== 'fists' && 玩家.weapon !== 'grenade') this.通缉.get(玩家.id)?.犯罪('shot_fired', 玩家.position, true, this.events);
    const 蹲伏 = this.战姿态.get(id)?.蹲伏 === true;
    const 起点 = { x: 玩家.position.x, y: 玩家.position.y + (蹲伏 ? 枪口高度米.蹲 : 枪口高度米.站), z: 玩家.position.z };
    const 结果 = 散布弹道(武器, { 起点, 朝向, 俯仰, 射程: 武器.range, 柱体: this.射击柱体(玩家), 盒体: this.射击盒体() }, { 档位, 瞄准: 瞄准 ? '瞄准' : '腰射', 姿态: 蹲伏 ? '蹲' : '站', 连发序号: 连发, 移动速度米秒: 玩家.移动速度 }, this.抽样());
    const 命中 = 结果.命中;
    const 单发伤害 = 射击命中伤害({ 基础伤害: 武器.damage * 武器.pellets, 部位: '躯干', 武器: 玩家.weapon, 档位, 连发序号: 连发 });
    const 方向 = { x: Math.sin(朝向), z: Math.cos(朝向) };
    if (玩家.weapon === 'grenade') {
      this.范围伤害(玩家, 结果.落点, 武器.range, 武器.damage);
      this.广播射击(玩家, '爆炸', 结果.落点, 结果.距离);
      return true;
    }
    if (!命中) {
      this.广播射击(玩家, 结果.距离 < 武器.range ? '地面' : '空', 结果.落点, 结果.距离);
      return false;
    }
    if (命中.类别 === '掩体') {
      this.events.push({ type: 'combat:blocked', actorId: 玩家.id, payload: { coverId: 命中.id, x: 命中.点.x, y: 命中.点.y, z: 命中.点.z } });
      this.广播射击(玩家, '掩体', 命中.点, 命中.距离);
      this.日志('info', '掩体挡下子弹', { 玩家: 玩家.id, 掩体: 命中.id });
      return false;
    }
    if (命中.类别 === '载具') return this.射击载具(玩家, 命中, 单发伤害);
    if (命中.类别 === '警察') return this.射击警察(玩家, 命中, 单发伤害);
    if (命中.类别 === '敌人') {
      if (命中.id.startsWith('街面:')) return this.射击街面行人(玩家, 命中, 单发伤害);
      return 命中.id.startsWith('事件:') ? this.射击随机事件单位(玩家, 命中, 单发伤害) : this.射击任务实体(玩家, 命中, 单发伤害);
    }
    const 目标 = this.玩家.get(命中.id);
    if (!目标?.alive) return false;
    const 目标身高 = this.战姿态.get(目标.id)?.蹲伏 === true ? 命中身高米.蹲 : 命中身高米.站;
    const 部位 = this.柱体部位(目标.position, 命中.点, 目标身高, 方向);
    const 基础伤害 = 武器.damage * 武器.pellets * (this.战姿态.get(目标.id)?.蹲伏 === true ? 0.85 : 1);
    const 伤害 = 射击命中伤害({ 基础伤害, 部位, 武器: 玩家.weapon, 档位, 连发序号: 连发 });
    this.造成伤害(玩家, 目标, 伤害);
    if (目标.alive) this.施加受击(目标, 方向, 伤害);
    this.广播命中(玩家, 目标.id, '玩家', 伤害, 目标.health, 命中.点, 命中.距离, 部位);
    this.广播射击(玩家, '玩家', 命中.点, 命中.距离);
    this.日志('info', '枪械命中玩家', { 玩家: 玩家.id, 目标: 目标.id, 武器: 玩家.weapon, 部位, 伤害, 血量: 目标.health, 距离: Number(命中.距离.toFixed(2)) });
    return true;
  }

  private 取连发序号(id: string, 武器: 武器编号, 计入: boolean): number {
    const 推进 = 推进连发记录(this.连发记录.get(id), { 武器, 现在毫秒: this.时钟(), 间隔毫秒: 射击间隔(武器表[武器]) * 1000, 计入 });
    this.连发记录.set(id, 推进.记录);
    return 推进.序号;
  }

  private 射击柱体(攻击者: 玩家状态): 弹道柱体[] {
    const 列表: 弹道柱体[] = [];
    for (const 玩家 of this.玩家.values()) {
      if (玩家.id === 攻击者.id || !玩家.alive || 玩家.vehicleId || 玩家.本地模式 !== 'person') continue;
      列表.push({ id: 玩家.id, 类别: '玩家', x: 玩家.position.x, y: 玩家.position.y, z: 玩家.position.z, 半径: 命中柱半径米, 身高: this.战姿态.get(玩家.id)?.蹲伏 === true ? 命中身高米.蹲 : 命中身高米.站 });
    }
    for (const [编号, 警] of this.警察.get(攻击者.id) ?? []) {
      列表.push({ id: `police:${编号}`, 类别: '警察', x: 警.position.x, y: 警.position.y, z: 警.position.z, 半径: 命中柱半径米, 身高: 命中身高米.站 });
    }
    for (const [键, 项] of this.特种警力.get(攻击者.id) ?? []) {
      const 参数 = 警察单位参数_待校准[项.种类];
      列表.push({ id: `police:unit:${键}`, 类别: '警察', x: 项.position.x, y: 项.position.y, z: 项.position.z, 半径: 参数.命中半径米, 身高: 参数.命中身高米 });
    }
    for (const 项 of this.任务实体列表(攻击者.id)) {
      if (!项.存活 || (项.kind !== 'enemy' && 项.kind !== 'ped')) continue;
      列表.push({ id: 项.id, 类别: '敌人', x: 项.position.x, y: 项.position.y, z: 项.position.z, 半径: 0.5, 身高: 命中身高米.站 });
    }
    for (const [行人id, 行人] of this.街面行人) {
      if (行人.身体.阶段 === '死亡') continue;
      列表.push({ id: `街面:${行人id}`, 类别: '敌人', x: 行人.x, y: 0, z: 行人.z, 半径: 0.5, 身高: 命中身高米.站 });
    }
    for (const 事件 of this.随机事件.快照()) {
      for (const 单位 of 事件.单位) {
        if (单位.倒地) continue;
        列表.push({ id: `事件:${事件.id}:${单位.id}`, 类别: '敌人', x: 单位.x, y: 0, z: 单位.z, 半径: 敌对单位半径米, 身高: 敌对单位身高米 });
      }
    }
    return 列表;
  }

  private 任务实体列表(玩家id: string): 任务实体项[] {
    const 前缀 = `${玩家id}:`;
    const 结果: 任务实体项[] = [];
    for (const [键, 列表] of this.任务实体) if (键.startsWith(前缀)) 结果.push(...列表);
    return 结果;
  }

  private 射击盒体(): 弹道盒体[] {
    const 列表: 弹道盒体[] = 掩体表.map(掩体 => ({ id: 掩体.id, 类别: '掩体' as const, x: 掩体.x, y: 0, z: 掩体.z, 朝向: Math.atan2(Math.cos(掩体.朝向), Math.sin(掩体.朝向)), 半长: 掩体.长度 / 2, 半宽: 掩体.厚度 / 2, 高: 掩体高度值[掩体.高度] }));
    for (const 载具 of this.车辆.values()) {
      列表.push({ id: 载具.id, 类别: '载具', x: 载具.position.x, y: 载具.position.y, z: 载具.position.z, 朝向: 载具.heading, 半长: 世界房间.载具半长, 半宽: 世界房间.载具半宽, 高: 世界房间.载具命中高度 });
    }
    return 列表;
  }

  private 广播射击(玩家: 玩家状态, 命中: string, 点: 向量, 距离: number): void {
    if (玩家.weapon === 'fists') return;
    this.events.push({ type: 'combat:shot', actorId: 玩家.id, payload: { weaponId: 玩家.weapon, 命中, x: 点.x, y: 点.y, z: 点.z, 距离: Math.round(距离 * 100) / 100 } });
    this.打断街面报案(点, 街面叙事参数.枪声打断半径米, '枪声');
  }

  private 广播命中(攻击者: 玩家状态, targetId: string, 目标类型: string, 伤害: number, health: number, 点: 向量, 距离: number, 部位: 命中部位 = '躯干'): void {
    const 可断肢 = 允许断肢(攻击者.weapon, 部位, 距离);
    const 档位 = 目标类型 === '载具' ? '白' : 判定命中档位(部位, health);
    this.events.push({
      type: 'combat:hit',
      actorId: 攻击者.id,
      targetId,
      payload: { weaponId: 攻击者.weapon, 目标类型, 部位, 档位, 可断肢, 伤害, health, x: 点.x, y: 点.y, z: 点.z, 距离: Math.round(距离 * 100) / 100 }
    });
  }

  private 柱体部位(底: 向量, 点: 向量, 身高: number, 方向?: { x: number; z: number }): 命中部位 {
    const 高 = Number.isFinite(身高) && 身高 > 0 ? 身高 : 命中身高米.站;
    const 水平 = 方向 ? Math.hypot(方向.x, 方向.z) : 0;
    const 横向 = 水平 > 1e-6 ? Math.abs((点.x - 底.x) * 方向!.z - (点.z - 底.z) * 方向!.x) / 水平 : Math.hypot(点.x - 底.x, 点.z - 底.z);
    return 判定命中部位((点.y - 底.y) / 高, Math.min(1, 横向 / 命中柱半径米));
  }

  近战状态(id: string): 近战状态 {
    let 状态 = this.近战表.get(id);
    if (!状态) {
      状态 = 新建近战状态();
      this.近战表.set(id, 状态);
    }
    return 状态;
  }

  近战拒绝(id: string): 近战拒绝码 | null {
    return this.近战拒绝原因.get(id) ?? null;
  }

  private 拒绝近战(id: string, 码: 近战拒绝码): false {
    this.近战拒绝原因.set(id, 码);
    return false;
  }

  private 近战朝向(玩家: 玩家状态): number {
    const 视角 = this.视角.get(玩家.id);
    return 视角 ? 视角.偏航 : 玩家.heading;
  }

  private 可近战(玩家: 玩家状态): boolean {
    return 玩家.alive && !玩家.vehicleId && 玩家.本地模式 === 'person' && !玩家.室内;
  }

  近战(玩家: 玩家状态, 招式: 近战招式, 目标id?: string): boolean {
    this.近战拒绝原因.delete(玩家.id);
    if (!this.可近战(玩家)) return this.拒绝近战(玩家.id, '目标无效');
    if (this.编排锁住(玩家.id)) return this.拒绝近战(玩家.id, '窗口过期');
    const 现在 = this.时钟();
    const 原状态 = this.近战状态(玩家.id);
    const 裁决 = 起手近战(原状态, { 现在, 体力: 玩家.体力, 持械: 玩家.weapon !== 'fists', 招式 });
    if (!裁决.通过) return this.拒绝近战(玩家.id, 裁决.码);
    const 朝向 = this.近战朝向(玩家);
    const 目标 = 目标id !== undefined ? this.指定近战目标(玩家, 目标id, 裁决.距离米, 裁决.半角弧度) : this.近战目标(玩家, 朝向, 裁决.距离米, 裁决.半角弧度);
    if (目标id !== undefined && !目标) {
      this.近战表.set(玩家.id, 原状态);
      return this.拒绝近战(玩家.id, '目标无效');
    }
    const 前 = { x: Math.sin(朝向), z: Math.cos(朝向) };
    if (!目标) {
      this.近战表.set(玩家.id, 裁决.状态);
      if (裁决.位移米 > 0) 玩家.position = this.边界({ x: 玩家.position.x + 前.x * 裁决.位移米, y: 玩家.position.y, z: 玩家.position.z + 前.z * 裁决.位移米 });
      this.打断街面报案(玩家.position, 街面叙事参数.近战打断半径米, '近战');
      const 空点 = { x: 玩家.position.x + 前.x * 裁决.距离米, y: 玩家.position.y + 1.1, z: 玩家.position.z + 前.z * 裁决.距离米 };
      this.events.push({ type: 'combat:melee', actorId: 玩家.id, payload: { 招式, 段: 裁决.段, 反击: 裁决.反击, 噪音半径米: 裁决.噪音半径米, x: 空点.x, y: 空点.y, z: 空点.z, 命中: '空', 结果: '落空' } });
      this.日志('info', '近战挥空', { 玩家: 玩家.id, 招式, 段: 裁决.段 });
      return false;
    }
    const 编排结果 = 建动作编排({ 编排id: this.新编排id(玩家.id), 动作: 招式, 发起者: 玩家.id, 目标: 目标.id, 段: 裁决.段 });
    if (!('编排' in 编排结果)) {
      this.近战表.set(玩家.id, 原状态);
      return this.拒绝近战(玩家.id, '非有限输入');
    }
    const 占用 = this.起手编排({
      编排: 编排结果.编排,
      发起者id: 玩家.id,
      体力消耗: 裁决.消耗体力,
      判定结果: (占用项) => this.判定近战编排(占用项, 玩家, 裁决, 朝向, 目标),
      应用: (占用项, 结果) => this.应用近战编排(占用项, 玩家, 裁决, 前, 目标, 结果)
    });
    if (!占用) {
      this.近战表.set(玩家.id, 原状态);
      return this.拒绝近战(玩家.id, '体力不足');
    }
    this.近战表.set(玩家.id, 裁决.状态);
    if (裁决.位移米 > 0) 玩家.position = this.边界({ x: 玩家.position.x + 前.x * 裁决.位移米, y: 玩家.position.y, z: 玩家.position.z + 前.z * 裁决.位移米 });
    this.打断街面报案(玩家.position, 街面叙事参数.近战打断半径米, '近战');
    this.日志('info', '近战起手', { 玩家: 玩家.id, 招式, 段: 裁决.段, 编排id: 占用.编排id, 命中帧毫秒: 占用.编排.命中帧毫秒 });
    return true;
  }

  private 判定近战编排(
    占用: 编排占用,
    玩家: 玩家状态,
    裁决: 近战裁决,
    朝向: number,
    目标: { id: string; 类型: '玩家' | '警察' | '敌人'; 点: 向量 }
  ): 编排结果 {
    const 系数 = 体力输出系数(玩家.体力);
    const 基础伤害 = Math.max(0, Math.round(占用.编排.伤害基值 * (裁决.反击 ? 反击参数.伤害倍率 : 1) * 系数));
    if (目标.类型 !== '玩家') {
      占用.数据 = { 伤害: 命中部位伤害(基础伤害, '躯干'), 结算: null };
      return '命中';
    }
    const 对象 = this.玩家.get(目标.id);
    if (!对象?.alive) {
      占用.数据 = { 伤害: 0, 结算: null };
      return '落空';
    }
    const 结算 = 判定命中({
      现在: this.时钟(),
      攻击者位置: 玩家.position,
      攻击者朝向: 朝向,
      目标位置: 对象.position,
      距离上限米: 裁决.距离米,
      半角弧度: 裁决.半角弧度,
      伤害: 基础伤害,
      硬直毫秒: 裁决.硬直毫秒,
      击退米: 裁决.击退米,
      破防: 裁决.破防,
      击倒: 裁决.击倒,
      目标状态: this.近战状态(对象.id),
      目标持械格挡: 对象.weapon !== 'fists',
      目标体力: 对象.体力,
      强制命中: 裁决.反击
    });
    占用.数据 = { 伤害: 结算.伤害, 结算 };
    if (结算.结果 === '命中' || 结算.结果 === '击倒' || 结算.结果 === '格挡') return '命中';
    return '落空';
  }

  private 应用近战编排(
    占用: 编排占用,
    玩家: 玩家状态,
    裁决: 近战裁决,
    前: { x: number; z: number },
    目标: { id: string; 类型: '玩家' | '警察' | '敌人'; 点: 向量 },
    结果: 编排结果
  ): number {
    const 数据 = 占用.数据 as 近战编排数据 | null;
    if (!数据 || 结果 === '取消') return 0;
    const 点 = 目标.点;
    const 基础载荷 = {
      招式: 占用.编排.动作,
      段: 占用.编排.段,
      反击: 裁决.反击,
      噪音半径米: 裁决.噪音半径米,
      编排id: 占用.编排id,
      x: 点.x,
      y: 点.y,
      z: 点.z
    };
    if (目标.类型 !== '玩家') {
      const 伤害 = 数据.伤害;
      this.events.push({ type: 'combat:melee', actorId: 玩家.id, targetId: 目标.id, payload: { ...基础载荷, 命中: 目标.类型, 结果: '命中', 伤害 } });
      const 距离 = Math.hypot(点.x - 玩家.position.x, 点.z - 玩家.position.z);
      if (目标.类型 === '警察') {
        this.射击警察(玩家, { id: 目标.id, 点, 距离 }, 伤害);
      } else if (目标.id.startsWith('事件:')) {
        this.射击随机事件单位(玩家, { id: 目标.id, 点, 距离 }, 伤害);
      } else {
        this.射击任务实体(玩家, { id: 目标.id, 点, 距离 }, 伤害);
      }
      this.日志('info', '近战命中', { 玩家: 玩家.id, 招式: 占用.编排.动作, 段: 占用.编排.段, 目标: 目标.id, 伤害 });
      return 伤害;
    }
    const 结算 = 数据.结算;
    const 对象 = this.玩家.get(目标.id);
    if (!对象 || !结算) return 0;
    this.近战表.set(对象.id, 结算.目标状态);
    this.events.push({ type: 'combat:melee', actorId: 玩家.id, targetId: 对象.id, payload: { ...基础载荷, 命中: '玩家', 结果: 结算.结果, 伤害: 结算.伤害 } });
    if (结算.结果 === '落空') {
      this.日志('info', '近战贴身落空', { 玩家: 玩家.id, 招式: 占用.编排.动作 });
      return 0;
    }
    if (结算.结果 === '闪避') {
      this.events.push({ type: 'combat:dodge', actorId: 对象.id, targetId: 玩家.id, payload: { 招式: 占用.编排.动作, x: 点.x, y: 点.y, z: 点.z } });
      this.日志('info', '闪避近战', { 玩家: 对象.id, 攻击者: 玩家.id });
      return 0;
    }
    if (结算.结果 === '完美格挡') {
      const 攻方状态 = this.近战表.get(玩家.id);
      if (攻方状态) this.近战表.set(玩家.id, { ...攻方状态, 阶段: '硬直', 阶段到: this.时钟() + 结算.攻击者硬直毫秒 });
      this.events.push({ type: 'combat:perfectBlock', actorId: 对象.id, targetId: 玩家.id, payload: { x: 点.x, y: 点.y, z: 点.z, 反击窗口毫秒: 兵器参数.完美格挡反击窗口毫秒 } });
      this.日志('info', '完美格挡', { 玩家: 对象.id, 攻击者: 玩家.id });
      return 0;
    }
    this.取消编排(对象.id, '被打断');
    this.造成伤害(玩家, 对象, 结算.伤害);
    if (结算.消耗体力 > 0) 对象.体力 = Math.max(0, 对象.体力 - 结算.消耗体力);
    if (对象.alive) this.施加近战受击(对象, 前, 结算.击退米, 结算.结果 === '击倒' ? 倒地参数.时长毫秒 : 结算.硬直毫秒);
    const 距离 = Math.hypot(点.x - 玩家.position.x, 点.z - 玩家.position.z);
    this.广播命中(玩家, 对象.id, '玩家', 结算.伤害, 对象.health, 点, 距离, '躯干');
    if (结算.结果 === '击倒') this.events.push({ type: 'combat:downed', actorId: 玩家.id, targetId: 对象.id, payload: { x: 点.x, y: 点.y, z: 点.z } });
    this.日志('info', '近战命中', { 玩家: 玩家.id, 招式: 占用.编排.动作, 段: 占用.编排.段, 目标: 目标.id, 结果: 结算.结果, 伤害: 结算.伤害 });
    return 结算.伤害;
  }

  格挡(玩家: 玩家状态, 按住: boolean): boolean {
    this.近战拒绝原因.delete(玩家.id);
    if (!this.可近战(玩家)) return this.拒绝近战(玩家.id, '目标无效');
    if (this.编排锁住(玩家.id)) return this.拒绝近战(玩家.id, '窗口过期');
    const 现在 = this.时钟();
    const 状态 = this.近战状态(玩家.id);
    if (按住) {
      const 结果 = 开始格挡(状态, 现在);
      if (typeof 结果 === 'string') return this.拒绝近战(玩家.id, 结果);
      this.近战表.set(玩家.id, 结果);
      this.events.push({ type: 'combat:guard', actorId: 玩家.id, payload: { 格挡: true, 完美窗口毫秒: 兵器参数.完美格挡窗口毫秒 } });
      return true;
    }
    this.近战表.set(玩家.id, 结束格挡(状态, 现在));
    this.events.push({ type: 'combat:guard', actorId: 玩家.id, payload: { 格挡: false } });
    return true;
  }

  闪避(玩家: 玩家状态, 方向: 闪避方向): boolean {
    this.近战拒绝原因.delete(玩家.id);
    if (!this.可近战(玩家)) return this.拒绝近战(玩家.id, '目标无效');
    if (this.编排锁住(玩家.id)) return this.拒绝近战(玩家.id, '窗口过期');
    const 现在 = this.时钟();
    const 结果 = 起手闪避(this.近战状态(玩家.id), { 现在, 体力: 玩家.体力, 方向 });
    if (!结果.通过) return this.拒绝近战(玩家.id, 结果.码);
    const 单位 = 闪避单位向量(this.近战朝向(玩家), 方向);
    玩家.position = this.边界({ x: 玩家.position.x + 单位.x * 结果.距离米, y: 玩家.position.y, z: 玩家.position.z + 单位.z * 结果.距离米 });
    玩家.体力 = Math.max(0, 玩家.体力 - 结果.消耗体力);
    this.近战表.set(玩家.id, 结果.状态);
    this.events.push({ type: 'combat:dodge', actorId: 玩家.id, payload: { 方向, 无敌毫秒: 结果.状态.无敌到 - 现在, x: 玩家.position.x, y: 玩家.position.y, z: 玩家.position.z } });
    return true;
  }

  擒拿(玩家: 玩家状态, 目标id?: string): boolean {
    return this.发起抓取链(玩家.id, 目标id, '推摔');
  }

  发起抓取链(发起者id: string, 目标id: string | undefined, 终结: '推摔' | '投掷'): boolean {
    const 玩家 = this.玩家.get(发起者id);
    if (!玩家) return false;
    this.近战拒绝原因.delete(玩家.id);
    if (!this.可近战(玩家)) return this.拒绝近战(玩家.id, '目标无效');
    if (this.编排锁住(玩家.id)) return this.拒绝近战(玩家.id, '窗口过期');
    if (玩家.weapon !== 'fists') return this.拒绝近战(玩家.id, '无武器');
    const 现在 = this.时钟();
    const 自身状态 = this.近战状态(玩家.id);
    if (自身状态.阶段 === '擒拿' || 自身状态.阶段 === '锁喉') return this.拒绝近战(玩家.id, '窗口过期');
    const 目标 = this.擒拿目标(玩家, 目标id);
    if (!目标 || 目标.类型 !== '玩家') return this.拒绝近战(玩家.id, '目标无效');
    const 对象 = this.玩家.get(目标.id);
    if (!对象?.alive) return this.拒绝近战(玩家.id, '目标无效');
    const 相对 = 距离与朝向(玩家.position, this.近战朝向(玩家), 对象.position);
    const 结果 = 起手擒拿(自身状态, { 现在, 体力: 玩家.体力, 距离米: 相对.距离米, 朝向余弦: 相对.朝向余弦 });
    if (!结果.通过) return this.拒绝近战(玩家.id, 结果.码);
    return this.开始抓取链(玩家, 对象.id, 结果.状态, 结果.锁喉, 终结);
  }

  开始抓取链(
    玩家: 玩家状态,
    目标id: string,
    持有状态: 近战状态,
    锁喉: boolean,
    终结: '推摔' | '投掷'
  ): boolean {
    const 链id = this.新编排id(玩家.id);
    const 编排们 = 建抓取链({ 链id, 发起者: 玩家.id, 目标: 目标id, 终结 });
    if (编排们.length === 0) return this.拒绝近战(玩家.id, '非有限输入');
    const 朝向 = this.近战朝向(玩家);
    const 判定 = 编排们.map((_, 序) => (占用: 编排占用) => this.判定抓取链段(占用, 玩家.id, 目标id, 朝向, 序));
    const 效果 = 编排们.map((_, 序) => (占用: 编排占用, 结果: 编排结果) => this.应用抓取链段(占用, 玩家.id, 目标id, 朝向, 锁喉, 持有状态, 序, 结果));
    if (!this.起手编排链(链id, 玩家.id, 编排们, 判定, 效果)) return this.拒绝近战(玩家.id, '体力不足');
    return true;
  }

  private 起手编排链(
    链id: string,
    发起者id: string,
    编排们: readonly 动作编排[],
    判定: readonly ((占用: 编排占用) => 编排结果)[],
    效果: readonly ((占用: 编排占用, 结果: 编排结果) => number)[],
    数据: unknown = null
  ): boolean {
    const 会话: 编排链会话 = { 链id, 发起者id, 编排们, 判定, 效果, 序: 0, 下一段到: 0, 数据 };
    this.编排链表.set(链id, 会话);
    if (!this.起手编排链段(会话, 0)) {
      this.编排链表.delete(链id);
      return false;
    }
    return true;
  }

  private 起手编排链段(会话: 编排链会话, 序: number): boolean {
    const 编排 = 会话.编排们[序];
    const 判定函数 = 会话.判定[序];
    const 效果函数 = 会话.效果[序];
    if (!编排 || !判定函数 || !效果函数) return false;
    const 占用 = this.起手编排({
      编排,
      发起者id: 会话.发起者id,
      体力消耗: 编排.体力消耗,
      数据: 会话.数据,
      判定结果: (占用项) => 判定函数(占用项),
      应用: (占用项, 结果) => 结果 === '取消' ? 0 : 效果函数(占用项, 结果)
    });
    if (!占用) return false;
    会话.序 = 序 + 1;
    会话.下一段到 = 占用.收招到;
    return true;
  }

  private 推进编排链(现在: number): void {
    for (const [链id, 会话] of [...this.编排链表]) {
      if (会话.序 >= 会话.编排们.length) {
        this.编排链表.delete(链id);
        continue;
      }
      if (现在 < 会话.下一段到) continue;
      if (!this.玩家.get(会话.发起者id)?.alive || !this.编排未被打断(会话.发起者id) || (会话.序 > 0 && !this.抓取链仍成立(会话))) {
        this.编排链表.delete(链id);
        continue;
      }
      if (!this.起手编排链段(会话, 会话.序)) this.编排链表.delete(链id);
    }
  }

  private 抓取链仍成立(会话: 编排链会话): boolean {
    const 目标id = 会话.编排们[0]?.目标 ?? null;
    if (!目标id) return true;
    return this.近战表.get(会话.发起者id)?.擒拿目标 === 目标id;
  }

  private 判定抓取链段(占用: 编排占用, 发起者id: string, 目标id: string, 朝向: number, 序: number): 编排结果 {
    if (序 === 0) {
      占用.数据 = { 伤害: 0, 结算: null };
      return '命中';
    }
    const 发起者 = this.玩家.get(发起者id);
    const 目标 = this.玩家.get(目标id);
    if (!发起者 || !目标?.alive) {
      占用.数据 = { 伤害: 0, 结算: null };
      return '落空';
    }
    const 伤害 = Math.max(0, Math.round(占用.编排.伤害基值 * 体力输出系数(发起者.体力)));
    const 结算 = 判定命中({
      现在: this.时钟(),
      攻击者位置: 发起者.position,
      攻击者朝向: 朝向,
      目标位置: 目标.position,
      距离上限米: 擒拿参数.距离米,
      半角弧度: 擒拿参数.半角弧度,
      伤害,
      硬直毫秒: 占用.编排.动作 === '投掷' ? 投掷参数.硬直毫秒 : 推摔参数.硬直毫秒,
      击退米: 0,
      破防: 占用.编排.破防,
      击倒: 占用.编排.击倒,
      目标状态: this.近战状态(目标.id),
      目标持械格挡: 目标.weapon !== 'fists',
      目标体力: 目标.体力,
      强制命中: true
    });
    占用.数据 = { 伤害: 结算.伤害, 结算 };
    if (结算.结果 === '命中' || 结算.结果 === '击倒' || 结算.结果 === '格挡') return '命中';
    return '落空';
  }

  private 应用抓取链段(
    占用: 编排占用,
    发起者id: string,
    目标id: string,
    朝向: number,
    锁喉: boolean,
    持有状态: 近战状态,
    序: number,
    结果: 编排结果
  ): number {
    const 发起者 = this.玩家.get(发起者id);
    if (!发起者) return 0;
    if (序 === 0) {
      const 目标 = this.玩家.get(目标id);
      if (!目标 || 结果 === '取消') return 0;
      this.取消编排(目标.id, '被打断');
      this.近战表.set(发起者.id, { ...持有状态, 擒拿目标: 目标.id });
      this.近战表.set(目标.id, 被擒状态(this.近战状态(目标.id), this.时钟(), 锁喉));
      目标.移动速度 = 0;
      目标.移动方向 = { x: 0, y: 0, z: 0 };
      目标.移动剩余 = 0;
      this.events.push({ type: 'combat:grab', actorId: 发起者.id, targetId: 目标.id, payload: { 锁喉, 噪音半径米: 近战噪音半径米.擒拿, 编排id: 占用.编排id } });
      this.日志('info', '近战擒拿', { 玩家: 发起者.id, 目标: 目标.id, 锁喉, 编排id: 占用.编排id });
      return 0;
    }
    const 数据 = 占用.数据 as 近战编排数据 | null;
    const 结算 = 数据?.结算 ?? null;
    const 目标 = this.玩家.get(目标id);
    if (!目标 || !结算 || 结果 === '取消') return 0;
    this.近战表.set(目标.id, 结算.目标状态);
    const 前 = { x: Math.sin(朝向), z: Math.cos(朝向) };
    if (结算.结果 === '命中' || 结算.结果 === '击倒' || 结算.结果 === '格挡') {
      this.造成伤害(发起者, 目标, 结算.伤害);
      if (结算.消耗体力 > 0) 目标.体力 = Math.max(0, 目标.体力 - 结算.消耗体力);
      this.施加近战受击(目标, 前, 0, 结算.结果 === '击倒' ? 倒地参数.时长毫秒 : 结算.硬直毫秒);
      const 点 = { x: 目标.position.x, y: 目标.position.y + 1.25, z: 目标.position.z };
      this.广播命中(发起者, 目标.id, '玩家', 结算.伤害, 目标.health, 点, 0, '躯干');
    }
    if (占用.编排.动作 === '推摔') {
      const 位移 = 推摔位移(朝向, 推摔参数.距离米);
      目标.position = this.边界({ x: 目标.position.x + 位移.x, y: 目标.position.y, z: 目标.position.z + 位移.z });
    }
    if (占用.编排.动作 === '投掷') {
      const 位移 = 投掷位移(朝向, 投掷参数.距离米);
      目标.position = this.边界({ x: 目标.position.x + 位移.x, y: 目标.position.y, z: 目标.position.z + 位移.z });
    }
    this.events.push({
      type: 'combat:melee',
      actorId: 发起者.id,
      targetId: 目标.id,
      payload: {
        招式: 占用.编排.动作,
        段: 占用.编排.段,
        编排id: 占用.编排id,
        x: 目标.position.x,
        y: 目标.position.y,
        z: 目标.position.z,
        命中: '玩家',
        结果: 结算.结果,
        伤害: 结算.伤害
      }
    });
    this.日志('info', '抓取链结算', { 玩家: 发起者.id, 目标: 目标.id, 动作: 占用.编排.动作, 伤害: 结算.伤害, 编排id: 占用.编排id });
    return 结算.伤害;
  }

  释放(玩家: 玩家状态): boolean {
    this.近战拒绝原因.delete(玩家.id);
    const 状态 = this.近战状态(玩家.id);
    const 目标id = 状态.擒拿目标;
    if (状态.阶段 !== '擒拿' && 状态.阶段 !== '锁喉') return false;
    this.近战表.set(玩家.id, 释放擒拿(状态));
    if (目标id) {
      const 对象 = this.玩家.get(目标id);
      const 对象状态 = this.近战状态(目标id);
      this.近战表.set(目标id, { ...对象状态, 阶段: '待机', 阶段到: 0, 被擒住: false, 锁喉中: false });
      this.events.push({ type: 'combat:release', actorId: 玩家.id, targetId: 目标id, payload: { 锁喉: 状态.锁喉中 } });
      if (对象) 对象.移动速度 = 0;
    }
    return true;
  }

  挣脱(玩家: 玩家状态): boolean {
    this.近战拒绝原因.delete(玩家.id);
    const 结果 = 挣脱擒拿(this.近战状态(玩家.id), { 现在: this.时钟(), 体力: 玩家.体力 });
    if (!结果.成功) return this.拒绝近战(玩家.id, 结果.码 ?? '目标无效');
    this.近战表.set(玩家.id, 结果.状态);
    for (const [持有者id, 持有状态] of this.近战表) {
      if (持有状态.擒拿目标 !== 玩家.id) continue;
      this.近战表.set(持有者id, { ...释放擒拿(持有状态), 出招冷却到: this.时钟() + 400 });
      this.events.push({ type: 'combat:escape', actorId: 玩家.id, targetId: 持有者id, payload: { 体力: Math.round(玩家.体力) } });
    }
    return true;
  }

  处决(玩家: 玩家状态, 目标id?: string, 环境?: string): boolean {
    this.近战拒绝原因.delete(玩家.id);
    if (!this.可近战(玩家)) return this.拒绝近战(玩家.id, '目标无效');
    if (this.编排锁住(玩家.id)) return this.拒绝近战(玩家.id, '窗口过期');
    const 现在 = this.时钟();
    const 目标 = 目标id !== undefined ? this.指定近战目标(玩家, 目标id, 处决参数.距离米, Math.PI) : this.近战目标(玩家, this.近战朝向(玩家), 处决参数.距离米, Math.PI);
    if (!目标 || 目标.类型 !== '玩家') return this.拒绝近战(玩家.id, '目标无效');
    const 对象 = this.玩家.get(目标.id);
    if (!对象?.alive) return this.拒绝近战(玩家.id, '目标无效');
    const 相对 = 距离与朝向(玩家.position, this.近战朝向(玩家), 对象.position);
    const 自身状态 = this.近战状态(玩家.id);
    const 可 = 可处决(this.近战状态(对象.id), 现在, 自身状态.擒拿目标 === 对象.id && 自身状态.锁喉中);
    const 结果 = 起手处决(自身状态, { 现在, 体力: 玩家.体力, 距离米: 相对.距离米, 目标可处决: 可 });
    if (!结果.通过) return this.拒绝近战(玩家.id, 结果.码);
    const 处决类型 = 环境处决({ 类型: 环境, 距离米: 0 });
    玩家.体力 = Math.max(0, 玩家.体力 - 结果.消耗体力);
    this.近战表.set(玩家.id, { ...结果.状态, 擒拿目标: null, 锁喉中: false });
    this.events.push({ type: 'combat:execute', actorId: 玩家.id, targetId: 对象.id, payload: { 环境: 处决类型, 噪音半径米: 近战噪音半径米.处决, x: 对象.position.x, y: 对象.position.y, z: 对象.position.z } });
    this.造成伤害(玩家, 对象, Math.max(1, Math.ceil(对象.health + 对象.armor)));
    this.近战表.set(对象.id, { ...新建近战状态(), 阶段: '倒地', 倒地到: 现在 + 倒地参数.时长毫秒 });
    this.通缉.get(玩家.id)?.犯罪('kill_ped', 对象.position, true, this.events);
    this.日志('info', '近战处决', { 玩家: 玩家.id, 目标: 对象.id, 环境: 处决类型 ?? '无' });
    return true;
  }

  private 指定近战目标(攻击者: 玩家状态, 目标id: string, 距离米: number, 半角弧度: number): { id: string; 类型: '玩家' | '警察' | '敌人'; 点: 向量 } | null {
    const 项 = this.近战候选(攻击者).find(条目 => 条目.id === 目标id);
    if (!项) return null;
    const 相对 = 距离与朝向(攻击者.position, this.近战朝向(攻击者), 项.位置);
    if (!在扇形内(相对.距离米, 相对.朝向余弦, 距离米, 半角弧度)) return null;
    return { id: 项.id, 类型: 项.类型, 点: { x: 项.位置.x, y: 项.位置.y + 1.25, z: 项.位置.z } };
  }

  private 近战候选(攻击者: 玩家状态): Array<{ id: string; 类型: '玩家' | '警察' | '敌人'; 位置: 向量 }> {
    const 候选: Array<{ id: string; 类型: '玩家' | '警察' | '敌人'; 位置: 向量 }> = [];
    for (const 玩家 of this.玩家.values()) {
      if (玩家.id === 攻击者.id || !玩家.alive || 玩家.vehicleId || 玩家.本地模式 !== 'person') continue;
      候选.push({ id: 玩家.id, 类型: '玩家', 位置: 玩家.position });
    }
    const 警组 = this.警察.get(攻击者.id);
    if (警组) for (const [编号, 警] of 警组) if (警.生命 > 0) 候选.push({ id: `police:${编号}`, 类型: '警察', 位置: 警.position });
    for (const [键, 项] of this.特种警力.get(攻击者.id) ?? []) if (项.生命 > 0) 候选.push({ id: `police:unit:${键}`, 类型: '警察', 位置: 项.position });
    for (const 项 of this.任务实体列表(攻击者.id)) if (项.存活) 候选.push({ id: 项.id, 类型: '敌人', 位置: 项.position });
    for (const 事件 of this.随机事件.快照()) for (const 单位 of 事件.单位) if (!单位.倒地) 候选.push({ id: `事件:${事件.id}:${单位.id}`, 类型: '敌人', 位置: { x: 单位.x, y: 0, z: 单位.z } });
    return 候选;
  }

  private 擒拿目标(攻击者: 玩家状态, 目标id?: string): { id: string; 类型: '玩家' | '警察' | '敌人'; 点: 向量 } | null {
    const 朝向 = this.近战朝向(攻击者);
    const 正面门槛 = Math.cos(擒拿参数.半角弧度);
    const 背面门槛 = 擒拿参数.深角余弦;
    let 最近: { id: string; 类型: '玩家' | '警察' | '敌人'; 点: 向量 } | null = null;
    let 最近距离 = Infinity;
    for (const 项 of this.近战候选(攻击者)) {
      if (目标id !== undefined && 项.id !== 目标id) continue;
      const 相对 = 距离与朝向(攻击者.position, 朝向, 项.位置);
      const 正面 = 相对.朝向余弦 >= 正面门槛;
      const 背面 = 相对.朝向余弦 <= 背面门槛;
      if (!正面 && !背面) continue;
      if (相对.距离米 > 擒拿参数.距离米 + 命中柱半径米) continue;
      const 正面距离 = Math.max(0, 相对.距离米 - 命中柱半径米);
      if (正面距离 >= 最近距离) continue;
      最近距离 = 正面距离;
      最近 = { id: 项.id, 类型: 项.类型, 点: { x: 项.位置.x, y: 项.位置.y + 1.25, z: 项.位置.z } };
    }
    return 最近;
  }

  private 近战目标(攻击者: 玩家状态, 朝向: number, 距离米: number, 半角弧度: number): { id: string; 类型: '玩家' | '警察' | '敌人'; 点: 向量 } | null {
    const 前 = { x: Math.sin(朝向), z: Math.cos(朝向) };
    const 余弦门槛 = Math.cos(半角弧度);
    let 最近: { id: string; 类型: '玩家' | '警察' | '敌人'; 点: 向量 } | null = null;
    let 最近距离 = Infinity;
    for (const 项 of this.近战候选(攻击者)) {
      const dx = 项.位置.x - 攻击者.position.x;
      const dz = 项.位置.z - 攻击者.position.z;
      const 距离 = Math.hypot(dx, dz);
      if (距离 > 距离米 + 命中柱半径米) continue;
      const 余弦 = 距离 < 1e-6 ? 1 : (dx * 前.x + dz * 前.z) / 距离;
      if (余弦 < 余弦门槛) continue;
      const 正面距离 = Math.max(0, 距离 - 命中柱半径米);
      if (正面距离 >= 最近距离) continue;
      最近距离 = 正面距离;
      最近 = { id: 项.id, 类型: 项.类型, 点: { x: 项.位置.x, y: 项.位置.y + 1.25, z: 项.位置.z } };
    }
    return 最近;
  }

  private 推进擒拿(): void {
    const 现在 = this.时钟();
    for (const [id, 状态] of [...this.近战表]) {
      if (状态.阶段 !== '擒拿' && 状态.阶段 !== '锁喉') continue;
      const 持有者 = this.玩家.get(id);
      const 目标id = 状态.擒拿目标;
      const 目标 = 目标id ? this.玩家.get(目标id) : null;
      const 推进后 = 推进近战(状态, 现在);
      const 距离米 = 持有者 && 目标 ? Math.hypot(目标.position.x - 持有者.position.x, 目标.position.z - 持有者.position.z) : Number.POSITIVE_INFINITY;
      const 终止 = 应终止擒拿({ 持有: 推进后, 现在, 目标存活: 目标?.alive === true, 距离米 });
      if (!持有者 || !目标 || !目标.alive || 终止) {
        this.近战表.set(id, 释放擒拿(推进后));
        this.释放被擒目标(目标id);
        if (终止) this.events.push({ type: 'combat:grabEnded', actorId: id, targetId: 目标id ?? '', payload: { 原因: 终止 } });
        continue;
      }
      const 朝向 = this.近战朝向(持有者);
      const 偏移 = 推进后.锁喉中 ? 0.75 : 0.9;
      目标.position = this.边界({ x: 持有者.position.x + Math.sin(朝向) * 偏移, y: 持有者.position.y, z: 持有者.position.z + Math.cos(朝向) * 偏移 });
      目标.移动速度 = 0;
      目标.移动剩余 = 0;
      目标.移动方向 = { x: 0, y: 0, z: 0 };
    }
  }

  private 释放被擒目标(目标id: string | null): void {
    if (!目标id) return;
    const 状态 = this.近战表.get(目标id);
    if (!状态) return;
    this.近战表.set(目标id, { ...状态, 阶段: '待机', 阶段到: 0, 被擒住: false, 锁喉中: false });
  }

  private 施加近战受击(目标: 玩家状态, 方向: { x: number; z: number }, 击退米: number, 硬直毫秒: number): void {
    const 距离 = Number.isFinite(击退米) ? Math.max(0, 击退米) : 0;
    目标.position = this.边界({ x: 目标.position.x + 方向.x * 距离, y: 目标.position.y, z: 目标.position.z + 方向.z * 距离 });
    目标.移动剩余 = 0;
    目标.移动速度 = 0;
    目标.移动方向 = { x: 0, y: 0, z: 0 };
    this.受击硬直到.set(目标.id, this.时钟() + Math.max(0, 硬直毫秒));
    const 当前 = this.角色动作.get(目标.id) ?? 创建动作状态(目标.character);
    this.角色动作.set(目标.id, 求解角色动作({ moveX: 0, moveY: 0, speed: 0, vehicleMode: 'person', actions: ['hit'], character: 目标.character, health: 目标.health, reloadUntil: 目标.reloadUntil, lastFireAt: 目标.lastFireAt }, 当前, this.时钟()));
  }

  private 射击警察(攻击者: 玩家状态, 命中: { id: string; 点: 向量; 距离: number }, 伤害值: number): boolean {
    if (命中.id.startsWith('police:unit:')) return this.射击特种警力(攻击者, 命中, 伤害值);
    const 警组 = this.警察.get(攻击者.id);
    if (!警组) return false;
    const 编号 = Number(命中.id.slice('police:'.length));
    const 警 = 警组.get(编号);
    if (!警) return false;
    const 伤害 = Math.round(伤害值);
    警.生命 -= 伤害;
    this.events.push({ type: 'police:damaged', actorId: 攻击者.id, payload: { 编号, damage: 伤害, health: Math.max(0, 警.生命) } });
    this.广播命中(攻击者, 命中.id, '警察', 伤害, Math.max(0, 警.生命), 命中.点, 命中.距离, this.柱体部位(警.position, 命中.点, 命中身高米.站));
    this.广播射击(攻击者, '警察', 命中.点, 命中.距离);
    if (警.生命 > 0) return true;
    警组.delete(编号);
    this.增援等级.set(攻击者.id, 警组.size);
    this.events.push({ type: 'police:down', actorId: 攻击者.id, payload: { 编号, 剩余: 警组.size } });
    this.日志('info', '警察被击倒', { 玩家: 攻击者.id, 编号, 剩余: 警组.size });
    this.通缉.get(攻击者.id)?.犯罪('kill_cop', 警.position, true, this.events);
    return true;
  }

  private 射击特种警力(攻击者: 玩家状态, 命中: { id: string; 点: 向量; 距离: number }, 伤害值: number): boolean {
    const 表 = this.特种警力.get(攻击者.id);
    const 键 = 命中.id.slice('police:unit:'.length);
    const 项 = 表?.get(键);
    if (!表 || !项) return false;
    const 参数 = 警察单位参数_待校准[项.种类];
    const 伤害 = Math.round(伤害值);
    项.生命 -= 伤害;
    this.events.push({ type: 'police:damaged', actorId: 攻击者.id, payload: { 编号: 键, 种类: 项.种类, damage: 伤害, health: Math.max(0, 项.生命) } });
    this.广播命中(攻击者, 命中.id, '警察', 伤害, Math.max(0, 项.生命), 命中.点, 命中.距离, this.柱体部位(项.position, 命中.点, 参数.命中身高米));
    this.广播射击(攻击者, '警察', 命中.点, 命中.距离);
    if (项.生命 > 0) return true;
    表.delete(键);
    this.events.push({ type: 'police:down', actorId: 攻击者.id, payload: { 编号: 键, 种类: 项.种类, 剩余: 表.size } });
    this.日志('info', '特种警力被击倒', { 玩家: 攻击者.id, 种类: 项.种类, 键 });
    if (特种单位表现[项.种类].有生) {
      const 重装 = 项.种类 === 'SWAT' || 项.种类 === 'NOOSE' || 项.种类 === '坦克' || 项.种类 === '军队';
      this.通缉.get(攻击者.id)?.犯罪(重装 ? 'kill_swat' : 'kill_cop', 项.position, true, this.events);
    }
    return true;
  }

  private 射击任务实体(攻击者: 玩家状态, 命中: { id: string; 点: 向量; 距离: number }, 伤害值: number): boolean {
    const 项 = this.任务实体列表(攻击者.id).find(候选 => 候选.id === 命中.id);
    if (!项?.存活) return false;
    项.生命 = Math.max(0, 项.生命 - 伤害值);
    this.记录任务敌人压制(攻击者, 项, 命中.距离);
    if (项.生命 <= 0) {
      项.存活 = false;
      this.记录任务敌人阵亡(攻击者, 项);
    }
    this.判定清场(攻击者);
    this.推进原生任务(攻击者);
    this.广播命中(攻击者, 项.id, '敌人', Math.round(伤害值), 项.生命, 命中.点, 命中.距离, this.柱体部位(项.position, 命中.点, 命中身高米.站));
    this.广播射击(攻击者, '敌人', 命中.点, 命中.距离);
    this.日志('info', '枪械命中任务实体', { 玩家: 攻击者.id, 实体: 项.id, 伤害: Math.round(伤害值), 生命: 项.生命, 存活: 项.存活 });
    return true;
  }

  private 射击载具(攻击者: 玩家状态, 命中: { id: string; 点: 向量; 距离: number }, 伤害值: number): boolean {
    const 载具 = this.车辆.get(命中.id);
    if (!载具) return false;
    const 强度 = Math.max(0.04, Math.min(1, 伤害值 / 200));
    const 区域 = this.命中车损区域(载具, 命中.点);
    const 损伤 = 应用撞击(规范化损伤(载具.损伤), 区域, 强度);
    载具.损伤 = 损伤;
    this.标世界脏();
    this.events.push({ type: 'vehicle:damaged', actorId: 攻击者.id, payload: { vehicleId: 载具.id, 区域, 强度, 损伤, 等级: 损伤等级(损伤), 损坏度: 汇总损伤(损伤) } });
    this.广播命中(攻击者, 载具.id, '载具', Math.round(伤害值), 0, 命中.点, 命中.距离);
    this.广播射击(攻击者, '载具', 命中.点, 命中.距离);
    this.日志('info', '枪械击中载具', { 玩家: 攻击者.id, 载具: 载具.id, 区域, 强度, 损坏度: 汇总损伤(损伤) });
    if (损伤等级(损伤) === '报废' || this.车体击穿(损伤)) this.载具爆炸(载具, 攻击者);
    return true;
  }

  载具爆炸(载具: 网络实体, 责任玩家: 玩家状态): boolean {
    if (this.已爆载具.has(载具.id)) return false;
    this.已爆载具.add(载具.id);
    载具.损伤 = { 前: 1, 后: 1, 左: 1, 右: 1, 顶: 1 };
    this.标世界脏();
    const 中心 = { x: 载具.position.x, y: 载具.position.y, z: 载具.position.z };
    this.转移报废载具物品(载具, 责任玩家);
    this.范围伤害(责任玩家, 中心, 世界房间.载具爆炸半径, 世界房间.载具爆炸伤害);
    for (const 乘员 of this.玩家.values()) if (乘员.vehicleId === 载具.id) this.造成伤害(责任玩家, 乘员, 世界房间.载具爆炸伤害);
    this.划分乘员(载具);
    this.events.push({ type: 'vehicle:exploded', actorId: 责任玩家.id, payload: { vehicleId: 载具.id, x: 中心.x, y: 中心.y + 0.6, z: 中心.z } });
    this.日志('info', '载具爆炸', { 玩家: 责任玩家.id, 载具: 载具.id });
    if (this.街面载具.has(载具.id)) this.移除街面载具(载具.id);
    return true;
  }

  private 划分乘员(载具: 网络实体): void {
    for (const 玩家 of this.玩家.values()) {
      if (玩家.vehicleId !== 载具.id) continue;
      玩家.vehicleId = null;
      玩家.vehicleSeat = 'driver';
      玩家.本地模式 = 'person';
      玩家.移动速度 = 0;
    }
    this.标世界脏();
  }

  射击拒绝(id: string): 射击拒绝原因 | null {
    const 玩家 = this.玩家.get(id);
    if (!玩家) return null;
    return this.武器.开火原因(玩家, this.时钟(), false);
  }

  街面撞击(id: string, x: unknown, z: unknown, speed: unknown): boolean {
    const player = this.玩家.get(id);
    if (!player || !player.alive || player.vehicleId || player.本地模式 !== 'person' || player.室内) return false;
    const 横 = Number(x);
    const 纵 = Number(z);
    const 上报车速 = Number(speed);
    if (!Number.isFinite(横) || !Number.isFinite(纵) || !Number.isFinite(上报车速)) return false;
    if (上报车速 < 世界房间.街面撞人最低车速) return false;
    if (Math.hypot(横 - player.position.x, 纵 - player.position.z) > 世界房间.街面撞击上报半径) return false;
    if ((this.街面位移速度.get(id) ?? 0) > 世界房间.街面撞击人速上限) return false;
    if (!this.在道路区域(player.position.x, player.position.z)) return false;
    const 现在 = this.时钟();
    if (现在 - (this.街面撞击时刻.get(id) ?? -Infinity) < 世界房间.街面撞击冷却毫秒) return false;
    const 状态 = player.撞击 ?? 初始化撞击状态(player.health);
    if (!可再次撞(现在, 状态.硬直到)) return false;
    const 车速 = Math.min(世界房间.街面撞击车速上限, 上报车速);
    const 朝X = 横 - player.position.x;
    const 朝Z = 纵 - player.position.z;
    const 长度 = Math.hypot(朝X, 朝Z) || 1;
    const 反应 = 计算撞人反应({
      时间: 0,
      深度: 0.5,
      法线X: -朝X / 长度,
      法线Z: -朝Z / 长度,
      接触X: 横,
      接触Z: 纵,
      相对速度: 车速,
      车速,
      方向X: 朝X / 长度,
      方向Z: 朝Z / 长度
    });
    if (反应.速度 <= 0) return false;
    this.街面撞击时刻.set(id, 现在);
    const 路权状态 = this.街面路权.get(id) ?? this.新建街面路权(现在);
    路权状态.碰撞 = true;
    this.街面路权.set(id, 路权状态);
    if (反应.伤害 > 0) this.造成伤害(player, player, 反应.伤害);
    player.撞击 = 撞人后状态({ ...状态, 血量: player.health }, 反应, 现在);
    if (!player.alive) player.撞击 = { ...player.撞击, 状态: '死亡' };
    player.移动剩余 = 0;
    player.移动速度 = 0;
    this.events.push({ type: 'vehicle:hit', actorId: player.id, payload: { vehicleId: 'street', 车手: '', 车速, 速度: 车速, 伤害: 反应.伤害, 硬直毫秒: 反应.硬直毫秒, 倒地毫秒: 反应.倒地毫秒, 方向X: 反应.方向X, 方向Z: 反应.方向Z, x: 横, y: 0.9, z: 纵, health: player.health } });
    this.日志('info', '街面车流撞人', { 玩家: player.id, 车速: Number(车速.toFixed(2)), 伤害: 反应.伤害, 状态: player.撞击.状态, 血量: player.health });
    return true;
  }

  街面击杀(id: string, x: unknown, z: unknown): boolean {
    const player = this.玩家.get(id);
    if (!player || !player.alive || player.vehicleId || player.本地模式 !== 'person' || player.室内) return false;
    const 横 = Number(x);
    const 纵 = Number(z);
    if (!Number.isFinite(横) || !Number.isFinite(纵)) return false;
    if (Math.hypot(横 - player.position.x, 纵 - player.position.z) > 世界房间.街面击杀上报半径) return false;
    if (!this.在道路区域(横, 纵) && !this.在道路区域(player.position.x, player.position.z)) return false;
    const 现在 = this.时钟();
    if (现在 - (this.街面击杀时刻.get(id) ?? -Infinity) < 世界房间.街面击杀冷却毫秒) return false;
    this.街面击杀时刻.set(id, 现在);
    const 位置 = this.边界({ x: 横, y: 0, z: 纵 });
    this.通缉.get(id)?.犯罪('kill_ped', 位置, true, this.events);
    this.日志('info', '街面击杀上报', { 玩家: id, x: Number(位置.x.toFixed(2)), z: Number(位置.z.toFixed(2)), 通缉: player.wantedLevel });
    return true;
  }

  街面接管(id: string, 请求: { x: number; z: number; heading: number; 型号: string; 槽: number; 拽: boolean }): { ok: true; vehicleId: string; 槽: number; 空车?: true } | { ok: true; qte: true; 槽: number } | { ok: false; 码: 街面接管拒绝码; 键: string; 距离米?: number } {
    const player = this.玩家.get(id);
    if (!player) return { ok: false, 码: 'TRAFFIC_LOCKED', 键: 街面接管文本键('TRAFFIC_LOCKED') };
    if (this.抢车QTE.has(id)) return { ok: false, 码: 'TRAFFIC_LOCKED', 键: 街面接管文本键('TRAFFIC_LOCKED') };
    const 现在 = this.时钟();
    const 他人在场: Array<{ x: number; z: number }> = [...this.玩家.values()]
      .filter(其他 => 其他.id !== player.id && 其他.alive)
      .map(其他 => ({ x: 其他.position.x, z: 其他.position.z }));
    for (const [载具id, 记录] of this.街面载具) {
      if (记录.归属 === player.id) continue;
      const 载具 = this.车辆.get(载具id);
      if (载具) 他人在场.push({ x: 载具.position.x, z: 载具.position.z });
    }
    const 判定 = 判定街面接管({
      存活: player.alive,
      在车: Boolean(player.vehicleId) || this.编排锁住(player.id),
      室内: Boolean(player.室内),
      本地模式: player.本地模式,
      玩法锁定: this.竞速会话.has(player.id) || this.台球会话.has(player.id) || this.高尔夫会话.has(player.id),
      目标: Number.isFinite(请求.x) && Number.isFinite(请求.z) ? { x: 请求.x, z: 请求.z } : null,
      玩家位置: player.position,
      他人在场,
      目标在道路: this.在道路区域(请求.x, 请求.z),
      现在,
      上次接管: this.街面接管时刻.get(player.id) ?? Number.NEGATIVE_INFINITY
    });
    if (!判定.允许) {
      this.日志('warn', '街面接管拒绝', { 玩家: player.id, 码: 判定.码, 距离: 判定.距离米 === null ? null : Number(判定.距离米.toFixed(2)), 槽: 请求.槽 });
      return { ok: false, 码: 判定.码, 键: 街面接管文本键(判定.码), ...(判定.距离米 === null ? {} : { 距离米: 判定.距离米 }) };
    }
    if (!Number.isFinite(请求.x) || !Number.isFinite(请求.z)) return { ok: false, 码: 'TRAFFIC_NOT_FOUND', 键: 街面接管文本键('TRAFFIC_NOT_FOUND') };
    if (请求.拽) return this.开始抢车(player, 请求);
    if (this.抢车QTE.has(player.id)) return { ok: false, 码: 'TRAFFIC_LOCKED', 键: 街面接管文本键('TRAFFIC_LOCKED') };
    const 载具 = this.取或建街面载具(player, 请求);
    if (!载具) return { ok: false, 码: 'TRAFFIC_LOCKED', 键: 街面接管文本键('TRAFFIC_LOCKED') };
    this.街面接管时刻.set(player.id, 现在);
    this.events.push({ type: 'traffic:takeover', actorId: player.id, payload: { vehicleId: 载具.id, 槽: 请求.槽, 拽: false, 空车: true } });
    this.日志('info', '街面空车落地', { 玩家: player.id, 载具: 载具.id, 型号: 载具.variant, 槽: 请求.槽 });
    return { ok: true, vehicleId: 载具.id, 槽: 请求.槽, 空车: true };
  }

  private 取或建街面载具(player: 玩家状态, 请求: { x: number; z: number; heading: number; 型号: string }): 网络实体 | null {
    for (const [载具id, 记录] of this.街面载具) {
      if ([...this.玩家.values()].some(其他 => 其他.vehicleId === 载具id)) continue;
      const 已有 = this.车辆.get(载具id);
      if (已有 && Math.hypot(已有.position.x - 请求.x, 已有.position.z - 请求.z) <= 街面接管参数.占用半径米) {
        记录.归属 = player.id;
        记录.最后有人At = this.时钟();
        this.标世界脏();
        return 已有;
      }
    }
    return this.建街面载具(请求, player.id);
  }

  private 建街面载具(请求: { x: number; z: number; heading: number; 型号: string }, 归属: string): 网络实体 | null {
    const 现在 = this.时钟();
    this.回收街面载具(现在, true);
    if (this.街面载具.size >= 世界房间.街面载具上限) return null;
    let 编号 = this.街面载具空闲序号.pop();
    while (编号 !== undefined && this.车辆.has(`街面-${编号}`)) 编号 = this.街面载具空闲序号.pop();
    if (编号 === undefined) {
      this.街面载具序号 += 1;
      编号 = this.街面载具序号;
    }
    const 型号 = 规范化街面车型(请求.型号);
    const 载具: 网络实体 = {
      id: `街面-${编号}`,
      kind: 'vehicle',
      position: this.边界({ x: 请求.x, y: 0, z: 请求.z }),
      heading: Number.isFinite(请求.heading) ? 请求.heading : 0,
      variant: 型号,
      型号,
      seats: 取载具座位数(型号),
      损伤: 空损伤()
    };
    this.车辆.set(载具.id, 载具);
    this.街面载具.set(载具.id, { 创建At: 现在, 最后有人At: 现在, 归属 });
    this.标世界脏();
    return 载具;
  }

  private 回收街面载具(现在: number, 腾位 = false): void {
    if (this.街面载具.size === 0) return;
    const 占用 = new Set<string>();
    for (const 玩家 of this.玩家.values()) if (玩家.vehicleId && this.街面载具.has(玩家.vehicleId)) 占用.add(玩家.vehicleId);
    for (const 载具id of 占用) {
      const 记录 = this.街面载具.get(载具id);
      if (记录) 记录.最后有人At = 现在;
    }
    if (腾位 && this.街面载具.size >= 世界房间.街面载具上限) {
      const 最旧 = [...this.街面载具.entries()]
        .filter(([载具id]) => !占用.has(载具id))
        .sort((甲, 乙) => 甲[1].最后有人At - 乙[1].最后有人At)[0];
      if (最旧) this.移除街面载具(最旧[0]);
    }
  }

  private 移除街面载具(载具id: string): void {
    this.车辆.delete(载具id);
    this.已爆载具.delete(载具id);
    this.街面载具.delete(载具id);
    this.载具储物表.delete(载具id);
    this.载具改装表.delete(载具id);
    for (const [玩家id, 预留] of this.载具座位预留) if (预留.载具id === 载具id) this.载具座位预留.delete(玩家id);
    this.标世界脏();
    for (const 玩家 of this.玩家.values()) {
      if (玩家.vehicleId !== 载具id) continue;
      玩家.vehicleId = null;
      玩家.vehicleSeat = 'driver';
      玩家.本地模式 = 'person';
    }
    const 序号 = Number(载具id.slice('街面-'.length));
    if (Number.isSafeInteger(序号) && 序号 > 0 && !this.街面载具空闲序号.includes(序号)) this.街面载具空闲序号.push(序号);
  }

  街面载具统计(): { 数量: number; 上限: number; 序号: number; 空闲序号: number[]; 载具: string[] } {
    return { 数量: this.街面载具.size, 上限: 世界房间.街面载具上限, 序号: this.街面载具序号, 空闲序号: [...this.街面载具空闲序号], 载具: [...this.街面载具.keys()] };
  }

  private 开始抢车(player: 玩家状态, 请求: { x: number; z: number; heading: number; 型号: string; 槽: number; 拽: boolean }): { ok: true; qte: true; 槽: number } | { ok: false; 码: 街面接管拒绝码; 键: string } {
    if (this.抢车QTE.has(player.id)) return { ok: false, 码: 'TRAFFIC_LOCKED', 键: 街面接管文本键('TRAFFIC_LOCKED') };
    const 现在 = this.时钟();
    const 载具 = this.取或建街面载具(player, { x: 请求.x, z: 请求.z, heading: 请求.heading, 型号: 请求.型号 });
    if (!载具) return { ok: false, 码: 'TRAFFIC_LOCKED', 键: 街面接管文本键('TRAFFIC_LOCKED') };
    const 状态 = 开始抢车QTE(现在, 生成抢车序列(this.抽样), this.抢车耐力.get(player.id) ?? 抢车QTE参数.起步耐力);
    const 会话: 抢车QTE会话 = { 状态, 槽: 请求.槽, 请求: { ...请求 }, 上次视图: '', vehicleId: 载具.id };
    this.抢车QTE.set(player.id, 会话);
    this.推送抢车QTE(player.id, 会话, 现在, '开始');
    this.日志('info', '抢车QTE开始', { 玩家: player.id, 槽: 请求.槽, 载具: 载具.id, 序列长: 状态.序列.length, 截止毫秒: 抢车QTE参数.总时限毫秒 });
    return { ok: true, qte: true, 槽: 请求.槽 };
  }

  抢车QTE输入(id: string, 槽: number, 键: unknown): { ok: true } | { ok: false; 码: 街面接管拒绝码; 键: string } {
    const 会话 = this.抢车QTE.get(id);
    if (!会话) return { ok: false, 码: 'TRAFFIC_LOCKED', 键: 街面接管文本键('TRAFFIC_LOCKED') };
    if (会话.槽 !== 槽) return { ok: false, 码: 'TRAFFIC_NOT_FOUND', 键: 街面接管文本键('TRAFFIC_NOT_FOUND') };
    if (!是抢车按键(键)) return { ok: false, 码: 'TRAFFIC_LOCKED', 键: 街面接管文本键('TRAFFIC_LOCKED') };
    const 现在 = this.时钟();
    const 旧 = 会话.状态;
    会话.状态 = 提交抢车按键(旧, 键, 现在);
    if (会话.状态.阶段 === '进行') {
      if (会话.状态 !== 旧) this.推送抢车QTE(id, 会话, 现在, '进行');
      return { ok: true };
    }
    this.推送抢车QTE(id, 会话, 现在, 会话.状态.阶段 === '成功' ? '成功' : '失败');
    if (会话.状态.阶段 === '成功') this.完成抢车(id, 会话);
    else this.抢车失败(id, 会话, 会话.状态.失败原因 ?? '条清空');
    return { ok: true };
  }

  private 推送抢车QTE(id: string, 会话: 抢车QTE会话, 现在: number, 阶段: '开始' | '进行' | '成功' | '失败'): void {
    const 快照 = 抢车QTE快照(会话.状态, 现在);
    const 视图 = `${阶段}|${快照.进度}|${快照.步骤}|${快照.耐力}|${快照.条}|${Math.round(快照.剩余毫秒 / 100)}|${快照.失败原因 ?? ''}`;
    if (阶段 === '进行' && 视图 === 会话.上次视图) return;
    会话.上次视图 = 视图;
    this.events.push({ type: 'traffic:qte', actorId: id, payload: { 阶段, 槽: 会话.槽, 进度: 快照.进度, 条: 快照.条, 耐力: 快照.耐力, 期望键: 快照.期望键, 剩余毫秒: 快照.剩余毫秒, 步骤: 快照.步骤, 失败原因: 快照.失败原因 } });
  }

  private 完成抢车(id: string, 会话: 抢车QTE会话): void {
    const player = this.玩家.get(id);
    this.抢车QTE.delete(id);
    if (!player) return;
    const 现在 = this.时钟();
    this.抢车耐力.set(id, 会话.状态.耐力);
    this.街面接管时刻.set(id, 现在);
    const 载具 = this.车辆.get(会话.vehicleId);
    if (!载具) {
      this.推送抢车失败(id, 会话, 现在, '取消');
      return;
    }
    const 距离米 = Math.hypot(载具.position.x - player.position.x, 载具.position.z - player.position.z);
    if (距离米 > 街面接管参数.接管半径米) {
      const 朝向 = Number.isFinite(player.heading) ? player.heading : 载具.heading;
      载具.position = this.边界({ x: player.position.x + Math.sin(朝向) * 1.1, y: 0, z: player.position.z + Math.cos(朝向) * 1.1 });
      载具.heading = 朝向;
    }
    const 记录 = this.街面载具.get(载具.id);
    if (记录) 记录.最后有人At = 现在;
    this.通缉.get(id)?.犯罪('carjack', 载具.position, true, this.events);
    let 被拽司机id = '';
    const 拽司机 = (): void => {
      const 司机 = this.生成被拽司机(载具, 现在, player.position);
      被拽司机id = 司机?.id ?? '';
      const 座位点 = this.驾驶座世界点(载具);
      this.events.push({ type: 'vehicle:carjacked', actorId: id, targetId: 被拽司机id, payload: { vehicleId: 载具.id, x: Number((司机?.x ?? 载具.position.x).toFixed(2)), z: Number((司机?.z ?? 载具.position.z).toFixed(2)), 车辆x: Number(载具.position.x.toFixed(2)), 车辆z: Number(载具.position.z.toFixed(2)), 车辆朝向: 载具.heading, 座位点: { x: Number(座位点.x.toFixed(2)), z: Number(座位点.z.toFixed(2)) } } });
    };
    const 坐入 = (): void => {
      if (!this.上车(player, 载具.id, 'driver', null)) {
        this.推送抢车失败(id, 会话, 现在, '取消');
        this.日志('warn', '抢车QTE成功但上车失败', { 玩家: id, 载具: 载具.id, 距离: Number(距离米.toFixed(2)) });
        return;
      }
      this.events.push({ type: 'traffic:takeover', actorId: id, payload: { vehicleId: 载具.id, 槽: 会话.槽, 拽: true, 司机: 被拽司机id } });
    };
    if (!this.开始抢车链(player, 载具.id, 拽司机, 坐入)) {
      this.推送抢车失败(id, 会话, 现在, '取消');
      this.日志('warn', '抢车QTE成功但起手编排失败', { 玩家: id, 载具: 载具.id, 距离: Number(距离米.toFixed(2)) });
      return;
    }
    this.日志('info', '抢车QTE成功', { 玩家: id, 载具: 载具.id, 槽: 会话.槽, 剩余耐力: 会话.状态.耐力 });
  }

  private 推送抢车失败(id: string, 会话: 抢车QTE会话, 现在: number, 原因: string): void {
    const 快照 = 抢车QTE快照({ ...会话.状态, 阶段: '失败', 失败原因: 原因 as 抢车QTE状态['失败原因'] }, 现在);
    this.events.push({ type: 'traffic:qte', actorId: id, payload: { ...快照, 阶段: '失败', 槽: 会话.槽 } });
  }

  private 抢车失败(id: string, 会话: 抢车QTE会话, 原因: string): void {
    const player = this.玩家.get(id);
    this.抢车QTE.delete(id);
    if (!player) return;
    const 现在 = this.时钟();
    this.抢车耐力.set(id, 会话.状态.耐力);
    this.街面接管时刻.set(id, 现在);
    const 载具 = this.车辆.get(会话.vehicleId);
    if (!载具) { this.推送抢车失败(id, 会话, 现在, 原因); return; }
    const 已上车 = this.上车(player, 载具.id, undefined, null);
    if (!已上车) player.position = this.边界({ x: 载具.position.x + Math.sin(载具.heading + Math.PI / 2) * 1.6, y: 0, z: 载具.position.z + Math.cos(载具.heading + Math.PI / 2) * 1.6 });
    player.health = Math.max(1, player.health - 8);
    player.撞击 = {
      ...(player.撞击 ?? 初始化撞击状态(player.health)),
      状态: '倒地',
      血量: player.health,
      硬直到: 现在 + 600,
      倒地直到: 现在 + 1800,
      恢复直到: 0,
      冲击X: 0,
      冲击Y: 0,
      冲击Z: 0
    };
    player.移动剩余 = 0;
    player.移动速度 = 0;
    player.移动方向 = { x: 0, y: 0, z: 0 };
    this.events.push({ type: 'player:damaged', actorId: id, payload: { attackerId: 载具.id, damage: 8, absorbed: 0, health: player.health, armor: player.armor, 来源: '载具' } });
    if (已上车) this.抢车反击.set(id, { vehicleId: 载具.id, 到期: 现在 + 1600 });
    this.日志('warn', '抢车QTE失败', { 玩家: id, 载具: 载具.id, 原因, 耐力: 会话.状态.耐力 });
  }

  private 推进抢车QTE(): void {
    if (this.抢车QTE.size === 0 && this.抢车耐力.size === 0) return;
    const 现在 = this.时钟();
    for (const [id, 会话] of [...this.抢车QTE]) {
      if (!this.玩家.has(id)) { this.抢车QTE.delete(id); continue; }
      会话.状态 = 推进抢车QTE(会话.状态, 现在);
      if (会话.状态.阶段 === '进行') { this.推送抢车QTE(id, 会话, 现在, '进行'); continue; }
      this.推送抢车QTE(id, 会话, 现在, 会话.状态.阶段 === '成功' ? '成功' : '失败');
      if (会话.状态.阶段 === '成功') this.完成抢车(id, 会话);
      else this.抢车失败(id, 会话, 会话.状态.失败原因 ?? '条清空');
    }
    for (const id of this.抢车耐力.keys()) {
      if (this.抢车QTE.has(id) || !this.玩家.has(id)) continue;
      this.抢车耐力.set(id, 抢车耐力恢复(this.抢车耐力.get(id) ?? 抢车QTE参数.起步耐力, 模拟步长));
    }
  }

  private 推进抢车反击(): void {
    if (this.抢车反击.size === 0) return;
    const 现在 = this.时钟();
    for (const [id, 收尾] of [...this.抢车反击]) {
      if (现在 < 收尾.到期) continue;
      this.抢车反击.delete(id);
      const player = this.玩家.get(id);
      if (!player || player.vehicleId !== 收尾.vehicleId) continue;
      const 载具 = this.车辆.get(收尾.vehicleId);
      const 点 = 载具
        ? this.边界({ x: 载具.position.x + Math.sin(载具.heading + Math.PI / 2) * 1.7, y: 0, z: 载具.position.z + Math.cos(载具.heading + Math.PI / 2) * 1.7 })
        : { ...player.position };
      player.vehicleId = null;
      player.vehicleSeat = 'driver';
      player.本地模式 = 'person';
      player.position = 点;
      player.移动剩余 = 0;
      player.移动速度 = 0;
      player.移动方向 = { x: 0, y: 0, z: 0 };
      player.撞击 = { ...(player.撞击 ?? 初始化撞击状态(player.health)), 状态: '倒地', 硬直到: 现在 + 400, 倒地直到: 现在 + 1200, 恢复直到: 0 };
      this.events.push({ type: 'vehicle:exited', actorId: id, payload: { mode: 'person' } });
      this.日志('info', '抢车反击收尾', { 玩家: id, 载具: 收尾.vehicleId });
    }
  }

  private 驾驶座世界点(载具: 网络实体): 向量 {
    const 座 = 取街车驾驶座(载具.型号);
    const 前 = Math.sin(载具.heading), 右 = Math.cos(载具.heading);
    return { x: 载具.position.x + 前 * 座.z + 右 * 座.x, y: 0, z: 载具.position.z + 右 * 座.z - 前 * 座.x };
  }

  private 生成被拽司机(载具: 网络实体, 现在: number, 玩家位置?: 向量): 街面行人记录 | null {
    if (this.街面行人.size >= 世界房间.街面行人上限) return null;
    const 侧 = 载具.heading + Math.PI / 2;
    let 点 = this.边界({ x: 载具.position.x + Math.sin(侧) * 1.6, y: 0, z: 载具.position.z + Math.cos(侧) * 1.6 });
    if (玩家位置 && 距离(点, 玩家位置) < 0.75) {
      const 前x = Math.sin(载具.heading), 前z = Math.cos(载具.heading);
      const 偏 = (点.x - 玩家位置.x) * 前x + (点.z - 玩家位置.z) * 前z >= 0 ? 1 : -1;
      点 = this.边界({ x: 点.x + 前x * 0.9 * 偏, y: 0, z: 点.z + 前z * 0.9 * 偏 });
    }
    this.街面行人序号 += 1;
    const 记录: 街面行人记录 = {
      id: `街面行人-${this.街面行人序号}`,
      x: 点.x,
      z: 点.z,
      上X: 点.x,
      上Z: 点.z,
      朝向: Math.atan2(载具.position.x - 点.x, 载具.position.z - 点.z),
      方向X: Math.sin(侧),
      方向Z: Math.cos(侧),
      出生X: 点.x,
      出生Z: 点.z,
      路轴: 'x',
      路距: 载具.position.x,
      身体: 施加街面撞击(初始化街面行人身体(), 计算撞人反应({ 时间: 0, 深度: 0.4, 法线X: Math.sin(侧), 法线Z: Math.cos(侧), 接触X: 点.x, 接触Z: 点.z, 相对速度: 世界房间.抢车拖拽相对速度, 车速: 世界房间.抢车拖拽相对速度, 方向X: Math.sin(侧), 方向Z: Math.cos(侧) }), '倒地', 现在),
      报案: null,
      上次撞: 现在,
      出生: 现在,
      司机: true,
      动作阶段: '被拽',
      动作开始: 现在
    };
    this.街面行人.set(记录.id, 记录);
    this.街面行人创建数 += 1;
    return 记录;
  }

  private 推进街面行人(dt: number): void {
    const 现在 = this.时钟();
    const 玩家们 = [...this.玩家.values()].filter(玩家 => 玩家.alive);
    for (const [id, 行人] of [...this.街面行人]) {
      if (街面行人可回收(行人.身体, 现在)) {
        this.街面行人.delete(id);
        this.街面行人回收数 += 1;
        continue;
      }
      let 最近 = Infinity;
      for (const 玩家 of 玩家们) 最近 = Math.min(最近, Math.hypot(行人.x - 玩家.position.x, 行人.z - 玩家.position.z));
      if (!Number.isFinite(最近) || 最近 > 世界房间.街面行人回收半径) {
        if (!行人.报案) {
          this.街面行人.delete(id);
          this.街面行人回收数 += 1;
          continue;
        }
        if (最近 > 世界房间.街面行人回收半径 * 2) {
          行人.报案 = null;
        }
      }
      行人.上X = 行人.x;
      行人.上Z = 行人.z;
      if (行人.报案) {
        const 报案 = 行人.报案;
        const 报案玩家 = this.玩家.get(报案.玩家);
        if (!报案玩家?.alive) 行人.报案 = null;
        else if (现在 >= 报案.完成At) {
          if (报案.事件 === 'street_obstruction') this.街面报警完成(报案.玩家, 报案.位置, id);
          else this.通缉.get(报案.玩家)?.犯罪(报案.事件, 报案.位置, true, this.events);
          this.events.push({ type: 'witness:reported', actorId: 报案.玩家, payload: { 行人: id, 犯罪: 报案.事件, x: 报案.位置.x, z: 报案.位置.z } });
          this.日志('info', '目击者报案完成', { 行人: id, 玩家: 报案.玩家, 犯罪: 报案.事件 });
          行人.报案 = null;
        } else {
          行人.朝向 = Math.atan2(报案.位置.x - 行人.x, 报案.位置.z - 行人.z);
          if (报案.方式 === '走向警察') {
            const 警点 = this.最近警察点(行人);
            if (警点) {
              const 步 = 推进行走({ x: 行人.x, z: 行人.z }, 警点, dt);
              行人.x = 步.x;
              行人.z = 步.z;
              行人.朝向 = 步.朝向;
            }
          }
        }
      } else if (行人.身体.阶段 === '行走') {
        const 步速 = 街面叙事参数.步行速度米每秒 * dt;
        行人.x += 行人.方向X * 步速;
        行人.z += 行人.方向Z * 步速;
        if (Math.hypot(行人.x - 行人.出生X, 行人.z - 行人.出生Z) > 55) {
          行人.方向X = -行人.方向X;
          行人.方向Z = -行人.方向Z;
        }
        const 点 = this.边界({ x: 行人.x, y: 0, z: 行人.z });
        行人.x = 点.x;
        行人.z = 点.z;
        行人.朝向 = Math.atan2(行人.方向X, 行人.方向Z);
      }
      if (行人.身体.阶段 !== '行走') {
        const 位移 = 推进被撞位移(行人.x, 0, 行人.z, 行人.身体.撞击, dt);
        const 点 = this.边界({ x: 位移.x, y: 0, z: 位移.z });
        行人.x = 点.x;
        行人.z = 点.z;
      }
      行人.身体 = 推进街面行人身体(行人.身体, dt, 现在);
    }
    this.补充街面行人(玩家们);
  }

  private 补充街面行人(玩家们: readonly 玩家状态[]): void {
    if (this.街面行人.size >= 世界房间.街面行人上限) return;
    for (const 玩家 of 玩家们) {
      if (玩家.室内) continue;
      let 附近 = 0;
      for (const 行人 of this.街面行人.values()) {
        if (行人.身体.阶段 === '死亡') continue;
        if (Math.hypot(行人.x - 玩家.position.x, 行人.z - 玩家.position.z) <= 世界房间.街面行人回收半径) 附近 += 1;
      }
      for (let 补 = 附近; 补 < 世界房间.每玩家街面行人 && this.街面行人.size < 世界房间.街面行人上限; 补 += 1) {
        if (!this.生成街面行人(玩家)) break;
      }
    }
  }

  private 生成街面行人(玩家: 玩家状态): boolean {
    if (this.街面行人.size >= 世界房间.街面行人上限) return false;
    const 纵向 = 东西道路X.map(线 => ({ 轴: 'x' as const, 线, 距: Math.abs(玩家.position.x - 线) }));
    const 横向 = 东西道路Z.map(线 => ({ 轴: 'z' as const, 线, 距: Math.abs(玩家.position.z - 线) }));
    const 路 = [...纵向, ...横向].sort((甲, 乙) => 甲.距 - 乙.距)[0];
    if (!路 || !Number.isFinite(路.距)) return false;
    const 向 = this.抽样() < 0.5 ? -1 : 1;
    const 沿 = 世界房间.街面行人生成最小米 + this.抽样() * (世界房间.街面行人生成最大米 - 世界房间.街面行人生成最小米);
    const 侧 = (this.抽样() < 0.5 ? -1 : 1) * (世界房间.街面行人侧道米 + this.抽样() * 1.6);
    const x = 路.轴 === 'x' ? 路.线 + 侧 : 玩家.position.x + 向 * 沿;
    const z = 路.轴 === 'x' ? 玩家.position.z + 向 * 沿 : 路.线 + 侧;
    const 点 = this.边界({ x, y: 0, z });
    const 到玩家 = Math.hypot(点.x - 玩家.position.x, 点.z - 玩家.position.z);
    if (到玩家 < 6 || 到玩家 > 世界房间.街面行人回收半径 - 5) return false;
    this.街面行人序号 += 1;
    const 记录: 街面行人记录 = {
      id: `街面行人-${this.街面行人序号}`,
      x: 点.x,
      z: 点.z,
      上X: 点.x,
      上Z: 点.z,
      朝向: 路.轴 === 'x' ? Math.atan2(0, 向) : Math.atan2(向, 0),
      方向X: 路.轴 === 'x' ? 0 : 向,
      方向Z: 路.轴 === 'x' ? 向 : 0,
      出生X: 点.x,
      出生Z: 点.z,
      路轴: 路.轴,
      路距: 路.线,
      身体: 初始化街面行人身体(),
      报案: null,
      上次撞: Number.NEGATIVE_INFINITY,
      出生: this.时钟(),
      司机: false
    };
    this.街面行人.set(记录.id, 记录);
    this.街面行人创建数 += 1;
    return true;
  }

  private 街面行人实体(视角?: 玩家状态): 网络实体[] {
    if (!视角) return [];
    const 结果: 网络实体[] = [];
    for (const 行人 of this.街面行人.values()) {
      if (行人.身体.阶段 === '死亡') continue;
      if (Math.hypot(行人.x - 视角.position.x, 行人.z - 视角.position.z) > 世界房间.街面行人同步半径) continue;
      结果.push({ id: 行人.id, kind: 'ped', position: { x: 行人.x, y: 0, z: 行人.z }, heading: 行人.朝向, variant: 行人.司机 ? 'driver' : 'civilian' });
      if (结果.length >= 32) break;
    }
    return 结果;
  }

  街面行人统计(): { 总数: number; 存活: number; 倒地: number; 重伤: number; 死亡: number; 报案中: number; 创建: number; 回收: number; 上限: number; 每玩家: number } {
    let 倒地 = 0, 重伤 = 0, 死亡 = 0, 报案中 = 0;
    for (const 行人 of this.街面行人.values()) {
      if (行人.身体.阶段 === '倒地') 倒地 += 1;
      else if (行人.身体.阶段 === '重伤') 重伤 += 1;
      else if (行人.身体.阶段 === '死亡') 死亡 += 1;
      if (行人.报案) 报案中 += 1;
    }
    return { 总数: this.街面行人.size, 存活: this.街面行人.size - 死亡, 倒地, 重伤, 死亡, 报案中, 创建: this.街面行人创建数, 回收: this.街面行人回收数, 上限: 世界房间.街面行人上限, 每玩家: 世界房间.每玩家街面行人 };
  }

  private 登记犯罪事件(类型: 犯罪类型, 位置: 向量, 玩家: 玩家状态): void {
    const 现在 = this.时钟();
    if (this.附近目击(玩家) || this.警察目击(玩家)) {
      this.通缉.get(玩家.id)?.犯罪(类型, 位置, true, this.events);
      return;
    }
    let 已报案 = 0;
    for (const 行人 of this.街面行人.values()) if (行人.报案?.玩家 === 玩家.id) 已报案 += 1;
    const 名额 = Math.max(0, 街面叙事参数.同时报案上限 - 已报案);
    if (名额 <= 0) {
      this.日志('info', '目击名额已满', { 玩家: 玩家.id, 犯罪: 类型 });
      return;
    }
    const 候选: 街面行人记录[] = [];
    for (const 行人 of this.街面行人.values()) {
      if (行人.身体.阶段 !== '行走' || 行人.报案) continue;
      const 遮挡 = 视线受阻({ x: 行人.x, y: 0, z: 行人.z }, 位置, false);
      if (!可目击({ 目击者: { x: 行人.x, z: 行人.z, 朝向: 行人.朝向 }, 事件: 位置, 遮挡 })) continue;
      候选.push(行人);
    }
    const 选 = 选择报案者(位置, 候选, 名额);
    if (选.length === 0) {
      this.日志('info', '无目击者犯罪不立案', { 玩家: 玩家.id, 犯罪: 类型, x: Number(位置.x.toFixed(2)), z: Number(位置.z.toFixed(2)) });
      return;
    }
    for (const 行人 of 选) {
      const 完成At = 现在 + 报案时长毫秒(this.抽样);
      行人.报案 = { 玩家: 玩家.id, 事件: 类型, 位置: { ...位置 }, 完成At, 方式: 报案方式(this.最近警察米(行人)) };
      行人.朝向 = Math.atan2(位置.x - 行人.x, 位置.z - 行人.z);
      this.events.push({ type: 'witness:reporting', actorId: 玩家.id, payload: { 行人: 行人.id, 犯罪: 类型, 方式: 行人.报案.方式, 完成毫秒: 完成At - 现在, x: 位置.x, z: 位置.z } });
    }
    this.日志('info', '目击者报案中', { 玩家: 玩家.id, 犯罪: 类型, 人数: 选.length, 名额 });
  }

  private 打断街面报案(位置: 向量, 半径: number, 原因: string): void {
    if (this.街面行人.size === 0 || !(半径 > 0)) return;
    for (const 行人 of this.街面行人.values()) {
      if (!行人.报案) continue;
      if (Math.hypot(行人.x - 位置.x, 行人.z - 位置.z) > 半径) continue;
      const 报案玩家 = 行人.报案.玩家;
      行人.报案 = null;
      this.events.push({ type: 'witness:interrupted', actorId: 报案玩家, payload: { 行人: 行人.id, 原因 } });
      this.日志('info', '目击者报案被打断', { 行人: 行人.id, 玩家: 报案玩家, 原因 });
    }
  }

  private 最近警察米(点: { x: number; z: number }): number | null {
    let 最近 = Infinity;
    for (const 警组 of this.警察.values()) for (const 警 of 警组.values()) 最近 = Math.min(最近, Math.hypot(警.position.x - 点.x, 警.position.z - 点.z));
    for (const 组 of this.特种警力.values()) for (const 项 of 组.values()) 最近 = Math.min(最近, Math.hypot(项.position.x - 点.x, 项.position.z - 点.z));
    return Number.isFinite(最近) ? 最近 : null;
  }

  private 最近警察点(点: { x: number; z: number }): { x: number; z: number } | null {
    let 最近 = Infinity;
    let 结果: { x: number; z: number } | null = null;
    for (const 警组 of this.警察.values()) for (const 警 of 警组.values()) {
      const 距离 = Math.hypot(警.position.x - 点.x, 警.position.z - 点.z);
      if (距离 < 最近) { 最近 = 距离; 结果 = { x: 警.position.x, z: 警.position.z }; }
    }
    for (const 组 of this.特种警力.values()) for (const 项 of 组.values()) {
      const 距离 = Math.hypot(项.position.x - 点.x, 项.position.z - 点.z);
      if (距离 < 最近) { 最近 = 距离; 结果 = { x: 项.position.x, z: 项.position.z }; }
    }
    return 结果;
  }

  private 在道路区域(x: number, z: number): boolean {
    for (const 线 of 东西道路Z) if (Math.abs(z - 线) <= 世界房间.街面道路半宽) return true;
    for (const 线 of 东西道路X) if (Math.abs(x - 线) <= 世界房间.街面道路半宽) return true;
    return false;
  }

  街面爆炸(player: 玩家状态, x: unknown, z: unknown): boolean {
    if (!player.alive || player.vehicleId) return false;
    const 横 = Number(x);
    const 纵 = Number(z);
    if (!Number.isFinite(横) || !Number.isFinite(纵)) return false;
    const 现在 = this.时钟();
    if (现在 - (this.街面爆炸时刻.get(player.id) ?? -Infinity) < 世界房间.街面爆炸冷却毫秒) return false;
    if (Math.hypot(横 - player.position.x, 纵 - player.position.z) > 世界房间.街面爆炸上报半径) return false;
    this.街面爆炸时刻.set(player.id, 现在);
    const 中心 = this.边界({ x: 横, y: 0, z: 纵 });
    this.范围伤害(player, 中心, 世界房间.街面爆炸半径, 世界房间.街面爆炸伤害);
    this.events.push({ type: 'traffic:explosion', actorId: player.id, payload: { x: 中心.x, z: 中心.z } });
    this.日志('info', '街面载具爆炸上报', { 玩家: player.id, x: Number(中心.x.toFixed(2)), z: Number(中心.z.toFixed(2)) });
    return true;
  }

  private 车体击穿(损伤: Record<string, number>): boolean {
    return Math.max(损伤?.前 ?? 0, 损伤?.后 ?? 0, 损伤?.左 ?? 0, 损伤?.右 ?? 0, 损伤?.顶 ?? 0) >= 1;
  }

  private 命中车损区域(载具: 网络实体, 点: 向量): 车损区域类型 {
    if (点.y > 载具.position.y + 1.2) return '顶';
    const dx = 点.x - 载具.position.x;
    const dz = 点.z - 载具.position.z;
    const 纵向 = dx * Math.sin(载具.heading) + dz * Math.cos(载具.heading);
    const 横向 = dx * Math.cos(载具.heading) - dz * Math.sin(载具.heading);
    if (Math.abs(纵向) >= Math.abs(横向)) return 纵向 >= 0 ? '前' : '后';
    return 横向 >= 0 ? '右' : '左';
  }

  private 施加受击(目标: 玩家状态, 方向: { x: number; z: number }, 伤害: number): void {
    const 现在 = this.时钟();
    const 距离 = 受击击退距离(伤害);
    目标.position = this.边界({ x: 目标.position.x + 方向.x * 距离, y: 目标.position.y, z: 目标.position.z + 方向.z * 距离 });
    目标.移动剩余 = 0;
    目标.移动速度 = 0;
    目标.移动方向 = { x: 0, y: 0, z: 0 };
    this.受击硬直到.set(目标.id, 现在 + 受击硬直毫秒);
    const 当前 = this.角色动作.get(目标.id) ?? 创建动作状态(目标.character);
    this.角色动作.set(目标.id, 求解角色动作({ moveX: 0, moveY: 0, speed: 0, vehicleMode: 'person', actions: ['hit'], character: 目标.character, health: 目标.health, reloadUntil: 目标.reloadUntil, lastFireAt: 目标.lastFireAt }, 当前, 现在));
  }

  private 在受击硬直(id: string): boolean {
    const 到期 = this.受击硬直到.get(id);
    if (到期 === undefined) return false;
    if (到期 > this.时钟()) return true;
    this.受击硬直到.delete(id);
    return false;
  }

  private 定向(player: 玩家状态, 移动方向: { x: number; z: number }): void {
    const 视角 = this.视角.get(player.id);
    player.heading = 视角 ? 视角.偏航 : Math.atan2(移动方向.x, 移动方向.z);
  }

  private 造成伤害(来源: 玩家状态, 目标: 玩家状态, 伤害: number): void {
    const { 甲损, 血损 } = 护甲吸收(伤害, 目标.armor);
    目标.armor = Math.max(0, 目标.armor - 甲损);
    目标.health = Math.max(0, 目标.health - 血损);
    this.events.push({ type: 'player:damaged', actorId: 目标.id, payload: { attackerId: 来源.id, damage: 伤害, absorbed: 甲损, health: 目标.health, armor: 目标.armor } });
    if (目标.health <= 0) this.死亡(目标.id, 'player');
  }

  private 范围伤害(来源: 玩家状态, 中心: 向量, 半径: number, 伤害: number): void {
    for (const 目标 of this.玩家.values()) {
      if (目标.id === 来源.id || !目标.alive) continue;
      const 距离值 = Math.hypot(目标.position.x - 中心.x, 目标.position.z - 中心.z);
      if (距离值 > 半径) continue;
      this.造成伤害(来源, 目标, Math.round(伤害 * (1 - 距离值 / 半径)));
    }
    this.events.push({ type: 'explosion', actorId: 来源.id, payload: { x: 中心.x, z: 中心.z } });
    this.通缉.get(来源.id)?.犯罪('explosion', 中心, true, this.events);
  }

  private 警力摘要(梯队: 通缉梯队类型): ReturnType<typeof 警力配置> {
    return { 步行警员: 梯队.单位.步行, 巡逻车: 梯队.单位.巡逻车, 空中单位: 梯队.单位.直升机, 拦截点: 梯队.单位.路障 };
  }

  private 警力播报(玩家: 玩家状态, 梯队: 通缉梯队类型): void {
    const 配置 = this.警力摘要(梯队);
    const 上次 = this.警力记录.get(玩家.id);
    const 变化 = !上次 || 上次.巡逻车 !== 配置.巡逻车 || 上次.空中单位 !== 配置.空中单位 || 上次.拦截点 !== 配置.拦截点;
    if (!变化) return;
    this.警力记录.set(玩家.id, { ...配置 });
    this.events.push({ type: 'police:tier', actorId: 玩家.id, payload: { level: 玩家.wantedLevel, ...配置 } });
    if (配置.拦截点 > (上次?.拦截点 ?? 0)) {
      const 角度 = Math.atan2(玩家.position.x, 玩家.position.z);
      const 拦截点 = this.边界({ x: 玩家.position.x + Math.sin(角度) * 90, y: 0, z: 玩家.position.z + Math.cos(角度) * 90 });
      this.events.push({ type: 'police:roadblock', actorId: 玩家.id, payload: { x: 拦截点.x, z: 拦截点.z, 数量: 配置.拦截点 } });
      this.日志('info', '警察设置拦截点', { 玩家: 玩家.id, 星级: 玩家.wantedLevel, 拦截点: 配置.拦截点 });
    }
  }

  警力状态(id: string): ReturnType<typeof 警力配置> | null {
    const 玩家 = this.玩家.get(id);
    return 玩家 ? this.警力摘要(通缉梯队(玩家.wantedLevel)) : null;
  }

  private 取出物品变化(id: string): 物品变化[] {
    const 变化 = this.物品变化记录.get(id) ?? [];
    this.物品变化记录.delete(id);
    return 变化;
  }

  private 记录物品变化(id: string, 变化: 物品变化): void {
    const 列表 = this.物品变化记录.get(id) ?? [];
    列表.push(变化);
    this.物品变化记录.set(id, 列表.slice(-8));
  }

  private 物品栏加入(玩家: 玩家状态, 物品id: string, 数量: number): boolean {
    const 结果 = 加入物品(玩家.物品栏, 物品id, 数量);
    if (!结果.ok) {
      this.events.push({ type: 'inventory:rejected', actorId: 玩家.id, payload: { 物品id, 数量, 原因: 结果.原因 } });
      this.日志('warn', '物品栏装不下', { 玩家: 玩家.id, 物品: 物品id, 数量, 原因: 结果.原因 });
      return false;
    }
    玩家.物品栏 = 结果.栏;
    this.记录物品变化(玩家.id, 结果.变化);
    this.events.push({ type: 'inventory:changed', actorId: 玩家.id, payload: { 物品id, 数量, 总件数: 总件数(玩家.物品栏) } });
    return true;
  }

  private 物品栏取出(玩家: 玩家状态, 物品id: string, 数量: number): boolean {
    const 结果 = 取出物品(玩家.物品栏, 物品id, 数量);
    if (!结果.ok) return false;
    玩家.物品栏 = 结果.栏;
    this.记录物品变化(玩家.id, 结果.变化);
    this.events.push({ type: 'inventory:changed', actorId: 玩家.id, payload: { 物品id, 数量: -数量, 总件数: 总件数(玩家.物品栏) } });
    return true;
  }

  物品栏状态(id: string) {
    const 玩家 = this.玩家.get(id);
    if (!玩家) return null;
    return 物品栏快照(玩家.物品栏);
  }

  物品拒绝(id: string): string | null {
    return this.物品拒绝原因.get(id) ?? null;
  }

  掉落物快照(观察者?: 玩家状态): 掉落点[] {
    const 现在 = this.时钟();
    const 列表: 掉落点[] = [];
    for (const [id, 记录] of this.掉落物表) {
      if (记录.到期 <= 现在) { this.掉落物表.delete(id); continue; }
      if (观察者 && Math.hypot(记录.x - 观察者.position.x, 记录.z - 观察者.position.z) > 世界房间.掉落同步半径) continue;
      列表.push({ ...记录 });
      if (列表.length >= 世界房间.掉落上限) break;
    }
    return 列表;
  }

  private 物品失败(player: 玩家状态, 原因: string): false {
    this.物品拒绝原因.set(player.id, 原因);
    return false;
  }

  private 使用物品(player: 玩家状态, 物品id: string, 槽位: unknown): boolean {
    this.物品拒绝原因.delete(player.id);
    const 定义 = 取物品定义(物品id);
    if (!定义) return this.物品失败(player, '物品非法');
    const 槽 = 槽位物品(player.物品栏, 槽位);
    if (!槽 || 槽.物品id !== 物品id) return this.物品失败(player, '不在背包');
    if (!player.alive) return this.物品失败(player, '状态不允许');
    if (player.本地模式 === 'diving') return this.物品失败(player, '状态不允许');
    const 效果 = 取使用效果(物品id);
    if (!效果) return this.物品失败(player, '不可使用');
    if (效果.回血 !== undefined) player.health = Math.min(100, player.health + 效果.回血);
    if (定义.类别 === '食物') player.卡路里 = Math.min(卡路里参数.上限, player.卡路里 + 卡路里参数.食物补给);
    if (效果.护甲 !== undefined) player.armor = Math.min(100, player.armor + 效果.护甲);
    if (!this.物品栏取出(player, 物品id, 1)) return this.物品失败(player, '不在背包');
    this.events.push({ type: 'item:used', actorId: player.id, payload: { 物品id, 类别: 定义.类别, health: player.health, armor: player.armor, 卡路里: player.卡路里, 剩余: 取数量(player.物品栏, 物品id) } });
    return true;
  }

  private 丢弃物品(player: 玩家状态, 物品id: string, 槽位: unknown, 数量: unknown): boolean {
    this.物品拒绝原因.delete(player.id);
    if (!player.alive) return this.物品失败(player, '状态不允许');
    const 槽 = 槽位物品(player.物品栏, 槽位);
    if (!槽 || 槽.物品id !== 物品id) return this.物品失败(player, '不在背包');
    const 件数 = Math.floor(Number(数量));
    if (!Number.isSafeInteger(件数) || 件数 <= 0 || 件数 > 槽.数量) return this.物品失败(player, '数量非法');
    const 点 = this.落点(player);
    if (!this.物品栏取出(player, 物品id, 件数)) return this.物品失败(player, '不在背包');
    const 掉落 = this.生成掉落点(物品id, 件数, 点);
    this.events.push({ type: 'item:dropped', actorId: player.id, payload: { id: 掉落.id, 物品id, 数量: 件数, x: 掉落.x, z: 掉落.z, 到期: 掉落.到期, 剩余: 取数量(player.物品栏, 物品id) } });
    return true;
  }

  private 拆分槽(player: 玩家状态, 物品id: string, 槽位: unknown, 数量: unknown): boolean {
    this.物品拒绝原因.delete(player.id);
    const 结果 = 拆分物品(player.物品栏, 物品id, 槽位, Number(数量));
    if (!结果.ok) return this.物品失败(player, 结果.原因);
    player.物品栏 = 结果.栏;
    this.记录物品变化(player.id, 结果.变化);
    this.events.push({ type: 'item:split', actorId: player.id, payload: { 物品id, 数量: 结果.变化.数量, 总件数: 总件数(player.物品栏) } });
    return true;
  }

  private 合并槽(player: 玩家状态, 物品id: string, 槽位: unknown): boolean {
    this.物品拒绝原因.delete(player.id);
    const 结果 = 合并物品(player.物品栏, 物品id, 槽位);
    if (!结果.ok) return this.物品失败(player, 结果.原因);
    player.物品栏 = 结果.栏;
    this.记录物品变化(player.id, 结果.变化);
    this.events.push({ type: 'item:merged', actorId: player.id, payload: { 物品id, 总件数: 总件数(player.物品栏) } });
    return true;
  }

  private 拾取掉落(player: 玩家状态, 掉落id: string): boolean {
    this.物品拒绝原因.delete(player.id);
    const 记录 = this.掉落物表.get(掉落id);
    if (!记录 || 记录.到期 <= this.时钟()) {
      this.掉落物表.delete(掉落id);
      return this.物品失败(player, '掉落不存在');
    }
    if (!player.alive) return this.物品失败(player, '状态不允许');
    if (距离(player.position, { x: 记录.x, y: 记录.y, z: 记录.z }) > 世界房间.拾取半径) return this.物品失败(player, '距离过远');
    if (!this.物品栏加入(player, 记录.物品id, 记录.数量)) return this.物品失败(player, '背包已满');
    this.掉落物表.delete(掉落id);
    this.events.push({ type: 'item:picked', actorId: player.id, payload: { id: 掉落id, 物品id: 记录.物品id, 数量: 记录.数量 } });
    return true;
  }

  private 落点(player: 玩家状态): 向量 {
    return 约束世界坐标({
      x: player.position.x + Math.sin(player.heading) * 世界房间.掉落距离,
      y: player.position.y,
      z: player.position.z + Math.cos(player.heading) * 世界房间.掉落距离
    });
  }

  private 生成掉落点(物品id: string, 数量: number, 点: 向量): 掉落点 {
    this.掉落序号 = this.掉落序号 >= 1e9 ? 1 : this.掉落序号 + 1;
    const 记录: 掉落点 = { id: `drop-${this.掉落序号}`, 物品id, 数量, x: 点.x, y: 点.y, z: 点.z, 到期: this.时钟() + 世界房间.掉落持续毫秒 };
    this.掉落物表.set(记录.id, 记录);
    while (this.掉落物表.size > 世界房间.掉落上限) {
      const 最旧 = this.掉落物表.keys().next().value;
      if (最旧 === undefined) break;
      this.掉落物表.delete(最旧);
    }
    return 记录;
  }

  private 载具储物(载具: 网络实体): 储物栏 {
    const 已有 = this.载具储物表.get(载具.id);
    if (已有) return 已有;
    const 新建 = 空储物栏();
    this.载具储物表.set(载具.id, 新建);
    return 新建;
  }

  private 提高储物修订(vehicleId: string): void {
    this.载具储物修订.set(vehicleId, (this.载具储物修订.get(vehicleId) ?? 0) + 1);
  }

  private 储物快照(载具: 网络实体) {
    const 栏 = this.载具储物(载具);
    const 规格 = 取载具规格(载具.variant);
    return {
      总件数: 储物总件数(栏),
      已用格: 储物格数(栏),
      格子上限: 规格.格数上限,
      单格上限: 12,
      件数上限: 规格.件数上限,
      载重上限: 规格.载重上限,
      重量: Math.round(储物总重量(栏) * 10) / 10,
      修订: this.载具储物修订.get(载具.id) ?? 0,
      槽: 栏.槽.map(槽 => [槽.物品id, 槽.数量] as const),
      变化: []
    };
  }

  private 记录储物拒绝(player: 玩家状态, 动作: string, vehicleId: string, 码: string): void {
    this.储物拒绝记录.set(player.id, { 动作, 码 });
    this.events.push({ type: 'storage:rejected', actorId: player.id, payload: { vehicleId, 原因: 码 } });
  }

  private 储物可用(player: 玩家状态, vehicleId: string, 动作: string): 网络实体 | null {
    const 载具 = this.车辆.get(vehicleId);
    if (!载具) { this.记录储物拒绝(player, 动作, vehicleId, 'STORAGE_TOO_FAR'); return null; }
    if (this.已爆载具.has(载具.id) || this.停放载具.has(载具.id)) { this.记录储物拒绝(player, 动作, vehicleId, 'STORAGE_TOO_FAR'); return null; }
    if (距离(player.position, 载具.position) > 世界房间.储物互动半径) { this.记录储物拒绝(player, 动作, vehicleId, 'STORAGE_TOO_FAR'); return null; }
    const 他人占用 = [...this.玩家.values()].some(其他 => 其他.id !== player.id && 其他.vehicleId === 载具.id);
    if (他人占用) { this.记录储物拒绝(player, 动作, vehicleId, 'STORAGE_OCCUPIED'); return null; }
    return 载具;
  }

  private 打开储物(player: 玩家状态, vehicleId: string): boolean {
    const 载具 = this.储物可用(player, vehicleId, 'storage:open');
    if (!载具) return false;
    this.开放储物.set(player.id, vehicleId);
    this.events.push({ type: 'storage:opened', actorId: player.id, payload: { vehicleId, 总件数: 储物总件数(this.载具储物(载具)) } });
    return true;
  }

  private 关闭储物(player: 玩家状态): boolean {
    const vehicleId = this.开放储物.get(player.id);
    if (!vehicleId) return false;
    this.开放储物.delete(player.id);
    this.events.push({ type: 'storage:closed', actorId: player.id, payload: { vehicleId } });
    return true;
  }

  private 放入储物(player: 玩家状态, 物品id: string, 数量: unknown): boolean {
    const vehicleId = this.开放储物.get(player.id);
    if (!vehicleId) { this.记录储物拒绝(player, 'storage:put', '', 'STORAGE_NOT_OPEN'); return false; }
    const 载具 = this.储物可用(player, vehicleId, 'storage:put');
    if (!载具) { this.开放储物.delete(player.id); return false; }
    const 件数 = Math.floor(Number(数量));
    if (!Number.isFinite(件数) || 件数 <= 0) { this.记录储物拒绝(player, 'storage:put', vehicleId, 'STORAGE_INVALID_COUNT'); return false; }
    const 规格 = 取载具规格(载具.variant);
    const 武器id = 是武器编号(物品id) && 物品id !== 'fists' ? 物品id : null;
    let 卸下后携行 = player.携行;
    if (武器id) {
      const 变更 = 卸下携行(this.携行拥有表(player), player.携行, 武器id);
      if (变更.原因 === '空手不可存取' || 变更.原因 === '未知武器') { this.记录储物拒绝(player, 'storage:put', vehicleId, 'STORAGE_UNKNOWN_ITEM'); return false; }
      卸下后携行 = 变更.携行;
    }
    const 加入 = 放入载具储物(this.载具储物(载具), 物品id, 件数, 规格, 武器id ? (player.weapons[武器id] ? 1 : 0) : 取数量(player.物品栏, 物品id));
    if (!加入.ok) { this.记录储物拒绝(player, 'storage:put', vehicleId, 加入.码); return false; }
    if (!武器id && !this.物品栏取出(player, 物品id, 件数)) { this.记录储物拒绝(player, 'storage:put', vehicleId, 'STORAGE_NOT_OWNED'); return false; }
    player.携行 = 卸下后携行;
    this.载具储物表.set(载具.id, 加入.栏);
    this.标世界脏();
    this.提高储物修订(载具.id);
    this.events.push({ type: 'storage:stored', actorId: player.id, payload: { vehicleId, 物品id, 数量: 件数, 车斗件数: 加入.件数 } });
    this.日志('info', '物品放进车斗', { 玩家: player.id, 载具: vehicleId, 物品: 物品id, 数量: 件数 });
    return true;
  }

  private 取出储物(player: 玩家状态, 物品id: string, 数量: unknown): boolean {
    const vehicleId = this.开放储物.get(player.id);
    if (!vehicleId) { this.记录储物拒绝(player, 'storage:take', '', 'STORAGE_NOT_OPEN'); return false; }
    const 载具 = this.储物可用(player, vehicleId, 'storage:take');
    if (!载具) { this.开放储物.delete(player.id); return false; }
    const 件数 = Math.floor(Number(数量));
    if (!Number.isFinite(件数) || 件数 <= 0) { this.记录储物拒绝(player, 'storage:take', vehicleId, 'STORAGE_INVALID_COUNT'); return false; }
    let 新携行 = player.携行;
    if (是武器编号(物品id) && 物品id !== 'fists') {
      const 变更 = 装上携行(this.携行拥有表(player), player.携行, 物品id);
      if (变更.原因 === '携行已满') { this.记录储物拒绝(player, 'storage:take', vehicleId, 'STORAGE_CARRY_FULL'); return false; }
      if (变更.ok) 新携行 = 变更.携行;
    }
    const 取出 = 取出载具储物(this.载具储物(载具), 物品id, 件数);
    if (!取出.ok) { this.记录储物拒绝(player, 'storage:take', vehicleId, 取出.码); return false; }
    if (!是武器编号(物品id) && !this.物品栏加入(player, 物品id, 件数)) { this.记录储物拒绝(player, 'storage:take', vehicleId, 'STORAGE_BACKPACK_FULL'); return false; }
    player.携行 = 新携行;
    this.载具储物表.set(载具.id, 取出.栏);
    this.标世界脏();
    this.提高储物修订(载具.id);
    this.标世界脏();
    this.events.push({ type: 'storage:taken', actorId: player.id, payload: { vehicleId, 物品id, 数量: 件数, 车斗件数: 取出.件数 } });
    return true;
  }

  储物状态(id: string) {
    const vehicleId = this.开放储物.get(id);
    if (!vehicleId) return null;
    const 载具 = this.车辆.get(vehicleId);
    if (!载具) return null;
    return { vehicleId, ...this.储物快照(载具) };
  }

  储物拒绝(id: string): { 动作: string; 码: string } | null {
    const 值 = this.储物拒绝记录.get(id);
    return 值 ? { ...值 } : null;
  }

  警察实体(玩家: 玩家状态 | undefined): 网络实体[] {
    if (!玩家) return [];
    const 半径 = 警察可见参数.半径米;
    const 候选: Array<{ 距离: number; 实体: 网络实体 }> = [];
    for (const [编号, 警] of this.警察.get(玩家.id) ?? []) {
      const 距离 = Math.hypot(警.position.x - 玩家.position.x, 警.position.z - 玩家.position.z);
      if (距离 > 半径) continue;
      const 表现 = 特种单位表现['步行'];
      候选.push({ 距离, 实体: { id: `police-${表现.编号}-${玩家.id}-${编号}`, kind: 表现.实体类别, position: { ...警.position }, heading: 警.heading, variant: 表现.变体 } });
    }
    for (const [键, 项] of this.特种警力.get(玩家.id) ?? []) {
      const 距离 = Math.hypot(项.position.x - 玩家.position.x, 项.position.z - 玩家.position.z);
      if (距离 > 半径) continue;
      const 表现 = 特种单位表现[项.种类];
      候选.push({ 距离, 实体: { id: `police-${表现.编号}-${玩家.id}-${键}`, kind: 表现.实体类别, position: { ...项.position }, heading: 项.heading, variant: 表现.变体 } });
    }
    return 候选.sort((甲, 乙) => 甲.距离 - 乙.距离).map(项 => 项.实体);
  }

  附近警察(玩家: 玩家状态): Array<{ x: number; z: number; 类型: '步行' | '拦截点'; 种类?: 警察单位种类; 状态?: 警察行为状态 }> {
    const 半径 = 警察可见参数.半径米;
    type 点项 = { x: number; z: number; 类型: '步行' | '拦截点'; 种类: 警察单位种类; 状态: 警察行为状态; 距离: number };
    const 步行: 点项[] = [];
    const 其他: 点项[] = [];
    for (const 警 of this.警察.get(玩家.id)?.values() ?? []) {
      const 距离 = Math.hypot(警.position.x - 玩家.position.x, 警.position.z - 玩家.position.z);
      if (距离 > 半径) continue;
      步行.push({ x: Math.round(警.position.x * 10) / 10, z: Math.round(警.position.z * 10) / 10, 类型: '步行', 种类: '步行', 状态: 警.行为.状态, 距离 });
    }
    for (const 项 of this.特种警力.get(玩家.id)?.values() ?? []) {
      const 距离 = Math.hypot(项.position.x - 玩家.position.x, 项.position.z - 玩家.position.z);
      if (距离 > 半径) continue;
      const 类型 = 项.种类 === '直升机' || 项.种类 === '路障' || 项.种类 === '钉刺' || 项.种类 === '狙击手' ? '拦截点' : '步行';
      其他.push({ x: Math.round(项.position.x * 10) / 10, z: Math.round(项.position.z * 10) / 10, 类型, 种类: 项.种类, 状态: 项.行为.状态, 距离 });
    }
    步行.sort((甲, 乙) => 甲.距离 - 乙.距离);
    其他.sort((甲, 乙) => 甲.距离 - 乙.距离);
    const 上限 = 警察可见参数.上限;
    return 步行.concat(其他).slice(0, 上限).map(({ x, z, 类型, 种类, 状态 }) => ({ x, z, 类型, 种类, 状态 }));
  }

  private 取掩体快照(id: string): Record<string, unknown> | null {
    const 掩体 = this.掩体状态(id);
    return 掩体 ? { id: 掩体.掩体.id, 高度: 掩体.掩体.高度, 姿态: 掩体.姿态 } : null;
  }

  掩体状态(id: string): 掩体裁剪 | null {
    const 玩家 = this.玩家.get(id);
    return 玩家 ? 取掩体(玩家.position) : null;
  }

  private 附近目击(玩家: 玩家状态): boolean {
    if (this.抢劫.快照(玩家.id, this.时钟()) !== null) return true;
    for (const 目击者 of this.玩家.values()) {
      if (目击者.id === 玩家.id || !目击者.alive || 目击者.vehicleId) continue;
      const 距离值 = Math.hypot(目击者.position.x - 玩家.position.x, 目击者.position.z - 玩家.position.z);
      if (距离值 <= 120) return true;
      if (距离值 > 60) continue;
      const 视角 = Math.atan2(玩家.position.x - 目击者.position.x, 玩家.position.z - 目击者.position.z);
      if (Math.abs(Math.atan2(Math.sin(视角 - 目击者.heading), Math.cos(视角 - 目击者.heading))) <= Math.PI / 3) return true;
    }
    return false;
  }

  private 死亡(id: string, 原因: 'player' | 'police'): void {
    const 玩家 = this.玩家.get(id);
    if (!玩家?.alive) return;
    this.近战表.delete(id);
    this.近战拒绝原因.delete(id);
    for (const [持有者id, 状态] of this.近战表) if (状态.擒拿目标 === id) this.近战表.set(持有者id, 释放擒拿(状态));
    this.抢车QTE.delete(id);
    this.抢车反击.delete(id);
    this.连发记录.delete(id);
    this.清理潜水(玩家);
    玩家.alive = false;
    玩家.health = 0;
    玩家.撞击 = { ...(玩家.撞击 ?? 初始化撞击状态(0)), 状态: '死亡', 血量: 0, 硬直到: 0, 倒地直到: 0, 恢复直到: 0 };
    玩家.vehicleId = null;
    玩家.vehicleSeat = 'driver';
    玩家.移动速度 = 0;
    玩家.移动方向 = { x: 0, y: 0, z: 0 };
    玩家.氧气 = 潜水参数.最大氧气;
    玩家.垂直输入 = 0;
    玩家.垂直速度 = 0;
    this.抢劫.放弃(id, this.时钟());
    this.清理玩法会话(玩家, '死亡');
    this.玩法.移除(id);
    this.死亡放弃任务(玩家);
    const 悬赏星级 = 玩家.wantedLevel;
    if (原因 === 'police') {
      玩家.wantedHeat = 0;
      this.增援等级.delete(id);
      this.通缉.get(id)?.清除('police', this.events);
      this.清空警力(id);
    }
    if (悬赏星级 >= 6) {
      const 掉落 = 账户死亡掉落({ 现金: 玩家.cash, 银行: 玩家.bank });
      玩家.cash = 掉落.账户.现金;
      玩家.bank = 掉落.账户.银行;
      const 现金 = 掉落.掉落;
      玩家.wantedHeat = 0;
      this.增援等级.delete(id);
      this.通缉.get(id)?.清除('死亡', this.events);
      this.清空警力(id);
      this.events.push({ type: 'police:fine', actorId: id, payload: { reason: '死亡', level: 悬赏星级, 现金 } });
      this.日志('info', '六星死亡代价', { 玩家: id, 现金 });
    }
    this.events.push({ type: 'player:died', actorId: id, payload: { reason: 原因 } });
  }

  private 复活(id: string): boolean {
    const 玩家 = this.玩家.get(id);
    if (!玩家 || 玩家.alive) return false;
    玩家.alive = true;
    玩家.health = 100;
    this.近战表.delete(id);
    this.近战拒绝原因.delete(id);
    玩家.armor = 0;
    玩家.position = this.边界({ ...玩家.position, y: 0 });
    玩家.撞击 = 初始化撞击状态(玩家.health);
    玩家.本地模式 = 'person';
    玩家.氧气 = 潜水参数.最大氧气;
    玩家.垂直输入 = 0;
    玩家.移动剩余 = 0;
    玩家.垂直速度 = 0;
    this.角色动作.delete(id);
    this.通缉.get(id)?.清除('respawn', this.events);
    this.events.push({ type: 'player:respawned', actorId: id });
    return true;
  }

  private 记录任务敌人压制(攻击者: 玩家状态, 项: 任务实体项, 距离米: number): void {
    项.压制值 = 压制累积(项.压制值, 距离米);
    this.广播压制(攻击者, 项);
  }

  private 记录任务敌人阵亡(攻击者: 玩家状态, 项: 任务实体项): void {
    const 键 = this.任务实体键(攻击者.id, 项.任务id, 项.步骤);
    this.敌人连续死亡.set(键, (this.敌人连续死亡.get(键) ?? 0) + 1);
  }

  private 广播压制(攻击者: 玩家状态, 项: 任务实体项): void {
    if (项.压制值 < 任务敌人战术参数.压制汇报阈值) return;
    const 档位: 压制档位 = 压制等级(项.压制值);
    this.events.push({
      type: 'combat:suppress',
      actorId: 攻击者.id,
      payload: { targetId: 项.id, 压制值: Math.round(项.压制值), 档位, 档名: 压制档名表[档位] }
    });
  }

  private 任务敌人掩体评分(项: 任务实体项, 队友占位: Array<{ x: number; z: number; 掩体id?: string }>): { 评分: number; 点: 向量 | null } {
    const 候选: 掩体候选[] = 掩体候选表.filter(掩体 => Math.hypot(掩体.位置.x - 项.position.x, 掩体.位置.z - 项.position.z) <= 任务敌人战术参数.掩体搜索半径米);
    if (候选.length === 0) return { 评分: 0, 点: null };
    const 玩家 = this.玩家.get(项.归属玩家);
    const 目标点 = 玩家 ? { x: 玩家.position.x, y: 0, z: 玩家.position.z } : 项.position;
    const 评分表 = 评估掩体(候选, { x: 项.position.x, z: 项.position.z }, { x: 目标点.x, z: 目标点.z }, 队友占位);
    const 最佳 = 评分表[0];
    if (!最佳) return { 评分: 0, 点: null };
    const 掩体 = 掩体表.find(掩体 => 掩体.id === 最佳.id);
    return { 评分: 最佳.评分, 点: 掩体 ? { x: 掩体.x, y: 0, z: 掩体.z } : null };
  }

  private 推进任务敌人(dt: number): void {
    this.推进敌人投掷物(dt);
    this.跟踪玩家躲藏(dt);
    for (const [键, 列表] of this.任务实体) {
      const 玩家 = this.玩家.get(键.split(':')[0]);
      if (!玩家) continue;
      const 敌人 = 列表.filter(项 => 项.kind === 'enemy' && 项.存活);
      if (敌人.length === 0) continue;
      const 连续死亡 = this.敌人连续死亡.get(键) ?? 0;
      const 士气 = 士气值(连续死亡);
      const 队友位置 = 敌人.map(项 => ({ x: 项.position.x, z: 项.position.z }));
      const 躲藏秒 = this.敌人躲藏秒.get(玩家.id) ?? 0;
      const 玩家掩体 = 取掩体(玩家.position);
      const 包夹点 = 分配包夹点({ 玩家位置: { x: 玩家.position.x, z: 玩家.position.z }, 玩家朝向: 玩家.heading, 队友位置, 数量: 敌人.length });
      const 角色表 = new Map(分配推进角色(
        敌人.map(项 => ({
          id: 项.id,
          掩体评分: 项.战术 ? 掩体评估参数.高掩体分 : 0,
          弹药比例: 项.弹匣 / Math.max(1, 武器表[任务敌人战术参数.武器].magazine),
          距离米: Math.hypot(玩家.position.x - 项.position.x, 玩家.position.z - 项.position.z)
        })),
        任务敌人战术参数.压制人数
      ).map(项 => [项.id, 项.角色]));
      let 场序 = 0;
      for (const 项 of 敌人) {
        场序 += 1;
        项.压制值 = 压制消退(项.压制值, dt);
        项.开火冷却 = Math.max(0, 项.开火冷却 - dt);
        项.投雷冷却 = Math.max(0, 项.投雷冷却 - dt);
        if (!项.战术) 项.战术 = 新建敌兵战术(场序, 项.行为参数.敌人类别);
        if (敌兵当前状态(项.战术) === 任务敌人战术参数.投降标记) continue;
        const 距离 = Math.hypot(玩家.position.x - 项.position.x, 玩家.position.z - 项.position.z);
        const 可见 = 玩家.alive && !玩家.室内 && 距离 <= 任务敌人战术参数.射程米;
        const 掩体 = this.任务敌人掩体评分(项, 敌人.filter(其他 => 其他 !== 项).map(其他 => ({ x: 其他.position.x, z: 其他.position.z })));
        const 血量比例 = Math.max(0, Math.min(1, 项.生命 / 100));
        const 弹药比例 = 项.弹匣 / Math.max(1, 武器表[任务敌人战术参数.武器].magazine);
        项.战术 = 推进敌兵战术(项.战术, {
          单位id: 项.id,
          位置: { x: 项.position.x, z: 项.position.z },
          玩家位置: { x: 玩家.position.x, z: 玩家.position.z },
          玩家朝向: 玩家.heading,
          玩家可见: 可见,
          距离米: 距离,
          血量比例,
          士气,
          弹药比例,
          被压制值: 项.压制值,
          掩体评分: 掩体.评分,
          同掩体人数: 0,
          队友数: 敌人.length - 1,
          包围数: 敌人.length,
          同伴连续死亡数: 连续死亡,
          已求援: 项.战术.已求援,
          已交火: 项.战术.已交火,
          角色: 角色表.get(项.id) ?? '压制',
          射程米: 任务敌人战术参数.射程米,
          警戒半径米: 任务敌人战术参数.警戒半径米,
          玩家躲藏秒: 躲藏秒,
          同队已投雷: 敌人.filter(其他 => 其他.投雷冷却 > 0).length,
          投雷冷却剩余秒: 项.投雷冷却,
          玩家掩体等级: 玩家掩体 ? 玩家掩体.掩体.高度 : null,
          掩体点: 掩体.点 ? { x: 掩体.点.x, z: 掩体.点.z } : null,
          包夹点: 包夹点.length > 0 ? { x: 包夹点[(场序 - 1) % 包夹点.length].x, z: 包夹点[(场序 - 1) % 包夹点.length].z } : null,
          弹匣容量: 武器表[任务敌人战术参数.武器].magazine,
          距上次开火秒: Math.max(0, this.time - 项.上次开火At),
          随机种子: 场序 + Math.floor(this.time * 10)
        }, this.tickCount);
        const 决策: 战术决策 = 项.战术.决策;
        if (决策.目标点) this.移动任务敌人(项, 决策.目标点, dt, 决策);
        if (决策.换弹) 项.弹匣 = 武器表[任务敌人战术参数.武器].magazine;
        if (决策.开火 && 可见 && 项.开火冷却 <= 0) this.敌人开火(玩家, 项, 距离);
        if (决策.投雷 && 项.投雷冷却 <= 0) this.敌人投雷(玩家, 项, 距离);
        if (决策.呼叫增援) this.敌人增援(键, 项, 敌人);
        if (应投降({ 连续死亡数: 连续死亡, 血量比例, 掩体评分: 掩体.评分, 包围数: 敌人.length, 难度: 项.战术.难度, 随机值: Math.random() })) {
          项.战术 = { ...项.战术, 状态: 任务敌人战术参数.投降标记 };
          this.events.push({ type: 'combat:surrender', actorId: 项.id, payload: { 任务: 项.任务id, x: 项.position.x, y: 项.position.y, z: 项.position.z } });
        }
      }
    }
  }

  private 跟踪玩家躲藏(dt: number): void {
    for (const 玩家 of this.玩家.values()) {
      const 速 = this.街面位移速度.get(玩家.id) ?? 0;
      const 有掩体 = Boolean(取掩体(玩家.position));
      const 上一秒 = this.敌人躲藏秒.get(玩家.id) ?? 0;
      this.敌人躲藏秒.set(玩家.id, 有掩体 && 速 <= 任务敌人战术参数.躲藏判定速度 ? 上一秒 + dt : 0);
    }
  }

  private 移动任务敌人(项: 任务实体项, 目标点: { x: number; z: number }, dt: number, 决策: 战术决策): void {
    const dx = 目标点.x - 项.position.x;
    const dz = 目标点.z - 项.position.z;
    const 距离 = Math.hypot(dx, dz);
    if (距离 <= 任务敌人战术参数.到达阈值米) return;
    const 速 = 决策.状态 === '撤退' ? 任务敌人战术参数.撤退速度米秒 : 决策.状态 === '冲锋' ? 任务敌人战术参数.冲锋速度米秒 : 任务敌人战术参数.追击速度米秒;
    const 步 = Math.min(距离, 速 * dt) / 距离;
    项.position = this.边界({ x: 项.position.x + dx * 步, y: 项.position.y, z: 项.position.z + dz * 步 });
  }

  private 敌人开火(玩家: 玩家状态, 项: 任务实体项, 距离米: number): void {
    const 武器 = 武器表[任务敌人战术参数.武器];
    if (项.弹匣 <= 0) return;
    const 档位 = 武器射击档位(武器, { 正在按住: true });
    const 档位参 = 射击档位参数(武器, 档位);
    const 射速倍率 = 档位参 && 档位参.射速倍率 > 0 ? 档位参.射速倍率 : 1;
    项.弹匣 -= 1;
    项.连发序号 = this.time - 项.上次开火At <= 任务敌人战术参数.连发重置秒 ? 项.连发序号 + 1 : 0;
    项.上次开火At = this.time;
    项.开火冷却 = 射击间隔(武器) * 任务敌人战术参数.开火冷却倍率 / 射速倍率;
    const 命中 = 武器判定命中(武器, 距离米, { 姿态: '站', 被压制值: 项.压制值, 连发序号: 项.连发序号, 瞄准: '敌人', 档位: 档位 ?? undefined }, Math.random());
    this.events.push({ type: 'combat:enemy_shot', actorId: 玩家.id, payload: { 敌人: 项.id, x: 玩家.position.x, y: 玩家.position.y, z: 玩家.position.z, 距离米: Math.round(距离米), 命中 } });
    if (!命中) return;
    const 部位: 命中部位 = 抽取命中部位(Math.random(), 距离米);
    const 结算: 命中结算 = 结算命中({ 基础伤害: 武器.damage, 距离米, 射程米: 武器.range, 部位, 护甲: 玩家.armor });
    this.敌人伤害玩家(玩家, 项, 结算, 部位);
  }

  private 敌人伤害玩家(玩家: 玩家状态, 项: 任务实体项, 结算: 命中结算, 部位: 命中部位): void {
    if (!玩家.alive) return;
    玩家.armor = Math.max(0, 玩家.armor - 结算.甲损);
    this.events.push({ type: 'combat:hit', actorId: 项.id, targetId: 玩家.id, payload: { 目标类型: '玩家', 伤害: Math.round(结算.伤害), 部位, health: 玩家.health, 档位: 任务敌人战术参数.命中回执档位, x: 玩家.position.x, y: 玩家.position.y + 1.2, z: 玩家.position.z } });
    this.警察伤害玩家(玩家, Math.round(结算.血损), { 单位: '任务敌人', 部位, 实体: 项.id });
  }

  private 敌人投雷(玩家: 玩家状态, 项: 任务实体项, 距离米: number): void {
    const 种类 = 任务敌人战术参数.投掷物种类;
    const 投掷 = 解投掷(种类, 距离米, 玩家.position.y - 项.position.y);
    if (!投掷) return;
    const 表 = 投掷物表[种类];
    const 引信 = 剩余引信秒(种类, 投掷.飞行秒);
    项.投雷冷却 = 任务敌人战术参数.投雷冷却秒;
    this.敌人投掷物.push({ 敌人id: 项.id, 爆炸At: this.time + 引信, 中心: { x: 玩家.position.x, y: 0, z: 玩家.position.z }, 半径米: 表.爆炸半径米, 伤害: 表.伤害, 压制值: 表.压制值 });
    this.events.push({ type: 'combat:grenade', actorId: 玩家.id, payload: { 敌人: 项.id, 种类, x: 玩家.position.x, y: 玩家.position.y, z: 玩家.position.z, 飞行秒: Math.round(投掷.飞行秒 * 100) / 100, 引信秒: Math.round(引信 * 100) / 100 } });
  }

  private 推进敌人投掷物(_dt: number): void {
    for (let 序 = this.敌人投掷物.length - 1; 序 >= 0; 序 -= 1) {
      const 投掷物 = this.敌人投掷物[序];
      if (投掷物.爆炸At > this.time) continue;
      this.敌人投掷物.splice(序, 1);
      for (const 玩家 of this.玩家.values()) {
        if (!玩家.alive) continue;
        const 距离 = Math.hypot(玩家.position.x - 投掷物.中心.x, 玩家.position.z - 投掷物.中心.z);
        if (距离 > 投掷物.半径米) continue;
        const 伤害 = Math.round(投掷物.伤害 * (1 - 距离 / 投掷物.半径米));
        this.警察伤害玩家(玩家, 伤害, { 单位: '任务敌人手雷', 实体: 投掷物.敌人id });
        this.events.push({ type: 'combat:suppress', actorId: 玩家.id, payload: { targetId: 玩家.id, 压制值: 投掷物.压制值, 档位: 压制等级(投掷物.压制值) } });
      }
      this.events.push({ type: 'explosion', payload: { x: 投掷物.中心.x, z: 投掷物.中心.z, 半径: 投掷物.半径米 } });
    }
  }

  private 敌人增援(键: string, 项: 任务实体项, 敌人: 任务实体项[]): void {
    const 记录 = this.敌人增援表.get(键) ?? { 波次: 0, 人数: 0, 上次At: Number.NEGATIVE_INFINITY };
    if (this.time - 记录.上次At < 任务敌人战术参数.增援间隔秒) return;
    const 数量 = 增援批次(记录.波次, 记录.人数, 敌人.length);
    if (数量 <= 0) return;
    const 列表 = this.任务实体.get(键);
    if (!列表) return;
    const 玩家 = this.玩家.get(项.归属玩家);
    for (let 序 = 0; 序 < 数量; 序 += 1) {
      const 基点 = 玩家 ? 玩家.position : 项.position;
      const 角 = (序 / Math.max(1, 数量)) * Math.PI * 2;
      const 位置 = this.边界({ x: 基点.x + Math.cos(角) * 任务敌人战术参数.警戒半径米, y: 项.position.y, z: 基点.z + Math.sin(角) * 任务敌人战术参数.警戒半径米 });
      列表.push({
        id: `${项.id}:援兵:${记录.人数 + 序 + 1}`,
        kind: 'enemy',
        类型: 项.类型,
        规格: 项.规格,
        位置规则: 项.位置规则,
        行为参数: 项.行为参数,
        position: 位置,
        任务id: 项.任务id,
        步骤: 项.步骤,
        存活: true,
        生命: 100,
        归属玩家: 项.归属玩家,
        战术: 新建敌兵战术(记录.人数 + 序 + 1, 项.行为参数.敌人类别),
        压制值: 0,
        弹匣: 武器表[任务敌人战术参数.武器].magazine,
        开火冷却: 0,
        投雷冷却: 0,
        连发序号: 0,
        上次开火At: 0
      });
    }
    this.敌人增援表.set(键, { 波次: 记录.波次 + 1, 人数: 记录.人数 + 数量, 上次At: this.time });
    this.events.push({ type: 'mission:reinforcement', actorId: 项.归属玩家, payload: { 数量, 波次: 记录.波次 + 1, 任务: 项.任务id } });
  }

  private 更新警察(dt: number): void {
    const 现在 = this.时钟();
    for (const 玩家 of this.玩家.values()) {
      const 通缉 = this.通缉.get(玩家.id);
      if (!通缉) continue;
      const 星级 = 玩家.wantedLevel;
      if (星级 === 0) {
        if (通缉.退出冷却中()) this.推进冷却警力(玩家, dt);
        else this.清空警力(玩家.id);
        continue;
      }
      const 梯队 = 通缉梯队(星级);
      const 步行参数 = 警察单位参数_待校准.步行;
      const 蹲伏 = this.战姿态.get(玩家.id)?.蹲伏 === true;
      const 室内 = 玩家.室内 !== null;
      const 最后位置 = 玩家.alive ? { ...玩家.position } : 通缉.searchCenter ?? { ...玩家.position };
      const 搜索点 = 通缉.searchCenter ?? 最后位置;
      const 受控 = this.抢劫.控场生效(玩家.id, 现在);
      const 警组 = this.警察.get(玩家.id) ?? new Map<number, 警员>();
      this.警察.set(玩家.id, 警组);
      let 已收押 = false;
      for (const [编号, 警] of 警组) {
        警.cooldown -= dt;
        const 感知 = 观察判定({ 视距米: 梯队.视距米, 听力米: 梯队.听觉米, 蹲伏, 室内 }, 警.position, 最后位置);
        const 指令 = 推进警察行为(警.行为, 感知, 梯队, dt);
        if (指令.放弃) { 警组.delete(编号); continue; }
        const 目标 = 感知.视线 ? 最后位置 : 搜索点;
        this.移动警员(警, 目标, dt, 受控 ? 步行参数.移动速度 * 警察行为参数_待校准.受控速度比 : 步行参数.移动速度);
        if (!玩家.alive) continue;
        if (指令.逮捕 && 感知.距离 <= 警察行为参数_待校准.逮捕距离米) {
          if (this.逮捕玩家(玩家)) { 已收押 = true; break; }
          continue;
        }
        if (警.cooldown > 0 || !感知.视线) continue;
        if (指令.电击) {
          玩家.体力 = Math.max(0, 玩家.体力 - 警察行为参数_待校准.电击体力扣减);
          警.cooldown = 警察行为参数_待校准.电击冷却秒;
          this.events.push({ type: 'police:tased', actorId: 玩家.id, payload: { 编号, 体力: Math.round(玩家.体力) } });
          if (玩家.体力 <= 0 && this.逮捕玩家(玩家)) { 已收押 = true; break; }
          continue;
        }
        if (指令.开火) {
          if (!this.取得开火槽(玩家.id, `步行-${编号}`, 警察火力_待校准.步行同时开火上限, 步行参数.冷却秒)) continue;
          const 伤害 = 步行参数.伤害 + 星级 * 警察火力_待校准.步行伤害每星;
          警.cooldown = 步行参数.冷却秒;
          this.警察伤害玩家(玩家, 伤害, { 单位: '步行', 编号 });
        }
      }
      if (!受控 && !已收押) {
        this.警力播报(玩家, 梯队);
        this.补充步行警员(玩家, 警组, 梯队, 最后位置);
        this.更新特种警力(玩家, 梯队, dt, 最后位置, 搜索点, 蹲伏);
      }
    }
  }

  private 补充步行警员(玩家: 玩家状态, 警组: Map<number, 警员>, 梯队: 通缉梯队类型, 中心: 向量): void {
    const 应有 = Math.max(1, 梯队.单位.步行);
    if (警组.size >= 应有) {
      this.增援等级.set(玩家.id, 警组.size);
      return;
    }
    let 序号 = this.警力序号.get(玩家.id) ?? 0;
    let 新增 = 0;
    while (警组.size < 应有) {
      while (警组.has(序号)) 序号 += 1;
      const 角度 = 序号 / 应有 * Math.PI * 2;
      const 位置 = this.边界({ x: 中心.x + Math.sin(角度) * 60, y: 0, z: 中心.z + Math.cos(角度) * 60 });
      警组.set(序号, { position: 位置, heading: 角度, cooldown: 0, 生命: 警察单位参数_待校准.步行.生命, 行为: 初始化警察行为(0.5) });
      序号 += 1;
      新增 += 1;
    }
    this.警力序号.set(玩家.id, 序号);
    this.增援等级.set(玩家.id, 警组.size);
    if (新增 > 0) {
      this.events.push({ type: 'police:reinforced', actorId: 玩家.id, payload: { level: 玩家.wantedLevel, count: 警组.size, 新增, 巡逻车: 梯队.单位.巡逻车, 空中单位: 梯队.单位.直升机, 拦截点: 梯队.单位.路障 } });
    }
  }

  private 更新特种警力(玩家: 玩家状态, 梯队: 通缉梯队类型, dt: number, 最后位置: 向量, 搜索点: 向量, 蹲伏: boolean): void {
    const 表 = this.特种警力.get(玩家.id) ?? new Map<string, 特种警力项>();
    this.特种警力.set(玩家.id, 表);
    const 入水 = 玩家.本地模式 === 'swim' || 玩家.本地模式 === 'diving' || 玩家.本地模式 === 'boat';
    const 室内 = 玩家.室内 !== null;
    for (const 种类 of 特种警力种类表) {
      const 应有 = 种类 === '警船' && !入水 ? 0 : 梯队.单位[种类];
      const 现有 = [...表.entries()].filter(([, 项]) => 项.种类 === 种类);
      for (const [键] of 现有.slice(应有)) 表.delete(键);
      for (let index = 现有.length; index < 应有; index += 1) this.部署特种(玩家, 种类, index, 表, 最后位置);
    }
    for (const [键, 项] of 表) {
      项.cooldown -= dt;
      const 参数 = 警察单位参数_待校准[项.种类];
      const 距离 = Math.hypot(项.position.x - 最后位置.x, 项.position.z - 最后位置.z);
      const 感知 = 观察判定({
        视距米: 参数.视距米 || 梯队.视距米,
        听力米: Math.max(梯队.听觉米, 项.种类 === '警犬' ? 梯队.视距米 * 1.4 : 0),
        蹲伏,
        室内
      }, 项.position, 最后位置);
      const 指令 = 推进警察行为(项.行为, 感知, 梯队, dt);
      if (指令.放弃) { 表.delete(键); continue; }
      const 静态 = 项.种类 === '路障' || 项.种类 === '钉刺' || 项.种类 === '狙击手';
      if (!静态) {
        const 目标 = 感知.视线 || 项.种类 === '警犬' ? 最后位置 : 搜索点;
        this.移动警员(项, 目标, dt, Math.max(1, 参数.移动速度));
      }
      if (参数.高度 > 0) 项.position.y = 参数.高度;
      if (!玩家.alive || 项.cooldown > 0) continue;
      if (项.种类 === '钉刺') {
        if (距离 <= 参数.射程米) {
          项.cooldown = 参数.冷却秒;
          this.警察伤害玩家(玩家, 参数.伤害, { 单位: '钉刺' });
          this.events.push({ type: 'police:spike', actorId: 玩家.id, payload: { x: 项.position.x, z: 项.position.z, damage: 参数.伤害 } });
        }
        continue;
      }
      if (项.种类 === '路障' || !感知.视线 || 距离 > 参数.射程米) continue;
      if (!this.取得开火槽(玩家.id, 键, 警察火力_待校准.特种同时开火上限, 参数.冷却秒)) continue;
      项.cooldown = 参数.冷却秒;
      this.警察伤害玩家(玩家, 参数.伤害, { 单位: 项.种类 });
    }
  }

  private 部署特种(玩家: 玩家状态, 种类: 警察单位种类, 序号: number, 表: Map<string, 特种警力项>, 中心: 向量): void {
    const 参数 = 警察单位参数_待校准[种类];
    const 角度 = Math.atan2(中心.x, 中心.z) + 序号 * 0.9 + 特种警力种类表.indexOf(种类) * 0.4;
    const 位置 = this.边界({ x: 中心.x + Math.sin(角度) * 参数.部署半径米, y: 参数.高度, z: 中心.z + Math.cos(角度) * 参数.部署半径米 });
    表.set(`${种类}-${序号}`, { 种类, position: 位置, heading: 角度, cooldown: 0, 生命: 参数.生命, 行为: 初始化警察行为(0.6) });
    const 事件 = 种类 === '路障' ? 'police:roadblock' : 种类 === '钉刺' ? 'police:spike-placed' : 'police:unit';
    this.events.push({ type: 事件, actorId: 玩家.id, payload: { 种类, x: Math.round(位置.x), z: Math.round(位置.z), 序号, 星级: 玩家.wantedLevel } });
    this.日志('info', '警察部署单位', { 玩家: 玩家.id, 种类, 序号, 星级: 玩家.wantedLevel });
  }

  private 推进冷却警力(玩家: 玩家状态, dt: number): void {
    const 中心 = this.通缉.get(玩家.id)?.searchCenter ?? 玩家.position;
    for (const 警 of this.警察.get(玩家.id)?.values() ?? []) {
      强制转态(警.行为, '搜索');
      this.移动警员(警, 中心, dt, 2.5);
    }
    this.特种警力.delete(玩家.id);
  }

  private 清空警力(id: string): void {
    this.警察.delete(id);
    this.特种警力.delete(id);
    this.警力序号.delete(id);
    this.警力冷却.delete(id);
    this.增援等级.delete(id);
    this.警力记录.delete(id);
    this.开火槽.delete(id);
    this.警察火力窗口.delete(id);
    this.首次受伤At.delete(id);
  }

  private 移动警员(单位: { position: 向量; heading: number }, 目标: 向量, dt: number, 速度: number): void {
    const 距离 = Math.hypot(目标.x - 单位.position.x, 目标.z - 单位.position.z);
    if (!Number.isFinite(距离) || 距离 <= 2) return;
    const 步长 = Math.min(距离, Math.max(0, 速度) * Math.max(0, dt));
    if (步长 <= 0) return;
    单位.position.x += (目标.x - 单位.position.x) / 距离 * 步长;
    单位.position.z += (目标.z - 单位.position.z) / 距离 * 步长;
    单位.heading = Math.atan2(目标.x - 单位.position.x, 目标.z - 单位.position.z);
  }

  private 取得开火槽(玩家id: string, 单位键: string, 上限: number, 持续秒: number): boolean {
    const 现在 = this.time;
    let 槽 = this.开火槽.get(玩家id);
    if (!槽) { 槽 = new Map<string, number>(); this.开火槽.set(玩家id, 槽); }
    for (const [键, 到期] of 槽) if (到期 <= 现在) 槽.delete(键);
    if (槽.has(单位键)) return true;
    if (槽.size >= 上限) return false;
    槽.set(单位键, 现在 + Math.max(0, 持续秒));
    return true;
  }

  private 警察伤害玩家(玩家: 玩家状态, 伤害: number, 细节: Record<string, unknown>): void {
    if (!玩家.alive || !(伤害 > 0)) return;
    const 现在 = this.time;
    const 秒 = Math.floor(现在);
    const 窗口 = this.警察火力窗口.get(玩家.id);
    const 已用 = 窗口 && 窗口.秒 === 秒 ? 窗口.已用 : 0;
    const 额度 = 警察火力_待校准.每秒伤害上限 - 已用;
    if (额度 <= 0) return;
    const 首次 = this.首次受伤At.get(玩家.id);
    if (首次 === undefined || 现在 - 首次 > 警察火力_待校准.新手保护重置秒) this.首次受伤At.set(玩家.id, 现在);
    const 起 = this.首次受伤At.get(玩家.id) ?? 现在;
    const 保护中 = 现在 - 起 < 警察火力_待校准.新手保护秒;
    const 保底 = 保护中 ? Math.max(0, 玩家.health - 警察火力_待校准.保底血量) : Number.POSITIVE_INFINITY;
    const 实际 = Math.min(伤害, 额度, 保底);
    if (!(实际 > 0)) return;
    this.警察火力窗口.set(玩家.id, { 秒, 已用: 已用 + 实际 });
    玩家.health = Math.max(0, 玩家.health - 实际);
    this.events.push({ type: 'player:damaged', actorId: 玩家.id, payload: { attackerId: 'police', damage: Math.round(实际), health: 玩家.health, 保护: 保护中, ...细节 } });
    if (玩家.health <= 0) this.死亡(玩家.id, 'police');
  }

  private 逮捕玩家(玩家: 玩家状态): boolean {
    if (!玩家.alive) return false;
    const 星级 = 玩家.wantedLevel;
    if (星级 > 逮捕最高星级) return false;
    const 没收 = 账户被抢({ 现金: 玩家.cash, 银行: 玩家.bank }, 玩家.cash);
    玩家.cash = 没收.账户.现金;
    玩家.bank = 没收.账户.银行;
    this.events.push({ type: 'police:arrest', actorId: 玩家.id, payload: { level: 星级, 体力: Math.round(玩家.体力), 现金: 没收.被抢 } });
    this.日志('info', '玩家被逮捕', { 玩家: 玩家.id, 星级, 现金: 没收.被抢 });
    this.收押(玩家);
    this.通缉.get(玩家.id)?.清除('逮捕', this.events);
    return true;
  }

  private 收押(玩家: 玩家状态): void {
    const 锚点 = 按类型取锚点('监狱')[0] ?? null;
    this.清理潜水(玩家);
    玩家.vehicleId = null;
    玩家.vehicleSeat = 'driver';
    玩家.health = 100;
    玩家.armor = 0;
    玩家.体力 = 体力参数.上限;
    玩家.氧气 = 潜水参数.最大氧气;
    玩家.垂直输入 = 0;
    玩家.垂直速度 = 0;
    玩家.移动速度 = 0;
    玩家.移动方向 = { x: 0, y: 0, z: 0 };
    玩家.移动剩余 = 0;
    玩家.本地模式 = 'person';
    玩家.室内 = null;
    玩家.撞击 = 初始化撞击状态(玩家.health);
    玩家.position = this.边界(锚点 ? { x: 锚点.x, y: 0, z: 锚点.z } : { ...玩家.position, y: 0 });
    this.抢劫.放弃(玩家.id, this.时钟());
    this.清理玩法会话(玩家, '死亡');
    this.玩法.移除(玩家.id);
    this.死亡放弃任务(玩家);
    玩家.wantedHeat = 0;
    this.清空警力(玩家.id);
  }

  private 警察目击(玩家: 玩家状态): boolean {
    if (玩家.室内) return false;
    const 梯队 = 通缉梯队(玩家.wantedLevel);
    for (const 警 of this.警察.get(玩家.id)?.values() ?? []) {
      if (观察判定({ 视距米: 梯队.视距米, 听力米: 0, 蹲伏: this.战姿态.get(玩家.id)?.蹲伏 === true, 室内: false }, 警.position, 玩家.position).视线) return true;
    }
    for (const 项 of this.特种警力.get(玩家.id)?.values() ?? []) {
      const 参数 = 警察单位参数_待校准[项.种类];
      if (参数.视距米 <= 0) continue;
      if (观察判定({ 视距米: 参数.视距米, 听力米: 0, 蹲伏: this.战姿态.get(玩家.id)?.蹲伏 === true, 室内: false }, 项.position, 玩家.position).视线) return true;
    }
    return false;
  }

  private 地图传送(player: 玩家状态, targetId: string): boolean {
    if (player.vehicleId) return false;
    if (Date.now() < player.传送冷却到) return false;
    if (player.本地模式 === 'parachute') return false;
    if (player.wantedLevel > 0) return false;
    if (this.抢劫.快照(player.id, this.时钟())) return false;
    if (this.在玩法中(player.id)) return false;
    const 当前任务 = this.恢复任务(player.id).当前(player.id);
    if (当前任务?.status === 'active') return false;
    const 陆地目的地 = 解析目的地(targetId);
    const 水域目的地 = 陆地目的地 ? null : 解析水域目的地(targetId);
    const 场所入口 = 陆地目的地 || 水域目的地 ? null : 解析场所入口(targetId);
    if (!陆地目的地 && !水域目的地 && !场所入口) return false;
    player.传送冷却到 = Date.now() + 1000;
    this.清理潜水(player);
    player.氧气 = 潜水参数.最大氧气;
    player.垂直输入 = 0;
    player.垂直速度 = 0;
    player.移动剩余 = 0;
    player.移动方向 = { x: 0, y: 0, z: 0 };
    player.移动速度 = 0;
    if (水域目的地) {
      player.本地模式 = 'swim';
      player.position = { x: 水域目的地.x, y: 水面高度, z: 水域目的地.z };
      this.events.push({ type: 'swim:entered', actorId: player.id, payload: { position: { ...player.position }, reason: 'teleport' } });
    } else {
      const 落点 = 场所入口 ?? 陆地目的地!;
      player.本地模式 = 'person';
      player.position = { x: 落点.x, y: 0, z: 落点.z };
    }
    player.heading = (水域目的地 ?? 场所入口 ?? 陆地目的地)!.heading;
    this.同步室内(player);
    this.日志('info', '地图传送', { 玩家: player.id, 目的地: targetId, 位置: { ...player.position } });
    this.events.push({ type: 'world:teleported', actorId: player.id, payload: { position: { ...player.position } } });
    return true;
  }

  private 网络载具(视角?: 玩家状态): 网络实体[] {
    return [...this.车辆.values()]
      .filter(载具 => {
        if (this.停放载具.has(载具.id)) return false;
        const 有人 = [...this.玩家.values()].some(玩家 => 玩家.vehicleId === 载具.id);
        if (有人) return true;
        if (!视角) return true;
        const 半径 = 载具.variant === 'boat' ? 世界房间.船只同步半径 : 世界房间.载具同步半径;
        return 距离(视角.position, 载具.position) <= 半径;
      })
      .map(载具 => {
        const 显示储物 = Boolean(视角) && this.开放储物.get(视角!.id) === 载具.id;
        return {
          ...载具,
          position: { ...载具.position },
          型号: 车型抓地型号(载具.variant),
          损伤: 规范化损伤(载具.损伤),
          占用: [...this.玩家.values()].filter(玩家 => 玩家.vehicleId === 载具.id).map(玩家 => 玩家.id),
          储物: 显示储物 ? this.储物快照(载具) : undefined,
          储物规格: { 格数上限: 取载具规格(载具.variant).格数上限, 件数上限: 取载具规格(载具.variant).件数上限, 载重上限: 取载具规格(载具.variant).载重上限 }
        };
      });
  }

  载具损伤(vehicleId: string): { 损伤: Record<string, number>; 等级: string } | null {
    const 载具 = this.车辆.get(vehicleId);
    if (!载具) return null;
    const 损伤 = 规范化损伤(载具.损伤);
    return { 损伤, 等级: 损伤等级(损伤) };
  }

  private 载具撞击(player: 玩家状态, 区域: string, 强度: unknown): boolean {
    if (!是车损区域(区域) || !player.vehicleId) return false;
    const 载具 = this.车辆.get(player.vehicleId);
    if (!载具) return false;
    const 值 = Math.max(0, Math.min(1, Number(强度)));
    if (!Number.isFinite(值) || 值 <= 0) return false;
    const 现在 = this.时钟();
    if (现在 - (this.载具损伤时间.get(player.id) ?? -Infinity) < 世界房间.载具撞击冷却毫秒) return false;
    this.载具损伤时间.set(player.id, 现在);
    const 损伤 = 应用撞击(规范化损伤(载具.损伤), 区域, 值);
    载具.损伤 = 损伤;
    this.events.push({ type: 'vehicle:damaged', actorId: player.id, payload: { vehicleId: 载具.id, 区域, 强度: 值, 损伤, 等级: 损伤等级(损伤), 损坏度: 汇总损伤(损伤) } });
    this.日志('info', '载具受损', { 玩家: player.id, 载具: 载具.id, 区域, 强度: 值 });
    this.标世界脏();
    if (损伤等级(损伤) === '报废' || this.车体击穿(损伤)) this.载具爆炸(载具, player);
    return true;
  }

  private 转移报废载具物品(载具: 网络实体, 责任玩家: 玩家状态): void {
    const 储物 = this.载具储物(载具);
    if (储物总件数(储物) === 0) return;
    const 留下: 储物槽[] = [];
    let 转走 = 0;
    for (const 槽 of [...储物.槽]) {
      let 余额 = 槽.数量;
      while (余额 > 0) {
        const 还能放 = 12 - 取数量(责任玩家.物品栏, 槽.物品id);
        if (还能放 <= 0) break;
        const 尝试 = Math.min(余额, 还能放);
        if (!this.物品栏加入(责任玩家, 槽.物品id, 尝试)) break;
        余额 -= 尝试;
        转走 += 尝试;
      }
      if (余额 > 0) 留下.push({ 物品id: 槽.物品id, 数量: 余额 });
    }
    const 仍有人查看 = [...this.开放储物.values()].includes(载具.id);
    let 剩下 = 留下;
    if (!仍有人查看 && 留下.length > 0) {
      const 落点 = { x: 载具.position.x, y: Math.max(0, 载具.position.y), z: 载具.position.z };
      for (const 槽 of 留下) this.生成掉落点(槽.物品id, 槽.数量, 落点);
      剩下 = [];
    }
    this.载具储物表.set(载具.id, { 槽: 剩下 });
    this.提高储物修订(载具.id);
    const 留下件数 = 储物总件数(this.载具储物(载具));
    const 掉落件数 = 留下.length > 0 && !仍有人查看 ? 留下.reduce((和, 槽) => 和 + 槽.数量, 0) : 0;
    this.events.push({ type: 'storage:salvaged', actorId: 责任玩家.id, payload: { vehicleId: 载具.id, 转移件数: 转走, 留下件数, 掉落件数 } });
    this.日志('info', '载具报废处理车斗物品', { 玩家: 责任玩家.id, 载具: 载具.id, 转移件数: 转走, 留下件数, 掉落件数 });
  }

  车库(id: string): 车库状态 {
    const 已有 = this.车库表.get(id);
    if (已有) return 已有;
    const 新建 = 建车库(id);
    this.车库表.set(id, 新建);
    return 新建;
  }

  车库快照(id: string) {
    const 车库 = this.车库(id);
    return {
      上限: 车库参数.每玩家车位数,
      上次召唤At: 车库.上次召唤At,
      车位: 车库.车位.map(车 => ({
        载具id: 车.载具id,
        车型: 车.车型,
        车种: 车.车种,
        状态: 车.状态,
        改装: { ...车.改装 },
        改装摘要: 改装摘要(车.改装),
        已投保: this.载具保险.get(车.载具id) === true,
        已装追踪器: 车.追踪器 === true,
        售价: 取售价(取载具规格(车.车型)),
        登记费: 取登记费(取载具规格(车.车型)),
        世界位置: 车.位置 ? { ...车.位置 } : null
      }))
    };
  }

  载具改装(vehicleId: string): 改装等级 {
    return { ...规范化改装(this.载具改装表.get(vehicleId)) };
  }

  全部载具改装快照(): Record<string, { 改装: 改装等级; 改装摘要: string }> {
    const 表: Record<string, { 改装: 改装等级; 改装摘要: string }> = {};
    for (const [vehicleId, 原始] of this.载具改装表) {
      const 改装 = 规范化改装(原始);
      if (Object.keys(改装).length === 0) continue;
      表[vehicleId] = { 改装, 改装摘要: 改装摘要(改装) };
    }
    return 表;
  }

  载具所有(vehicleId: string): string | null {
    return this.载具所有者.get(vehicleId) ?? null;
  }

  private 改装状态(vehicleId: string): 改装等级 {
    const 已有 = this.载具改装表.get(vehicleId);
    if (已有) return 已有;
    const 新建: 改装等级 = {};
    this.载具改装表.set(vehicleId, 新建);
    return 新建;
  }

  private 认领载具(player: 玩家状态, vehicleId: string): boolean {
    const 所有 = this.载具所有者.get(vehicleId);
    if (所有 && 所有 !== player.id) return false;
    if (!所有) this.载具所有者.set(vehicleId, player.id);
    return true;
  }

  private 注册车库载具(player: 玩家状态, vehicleId: string): boolean {
    const 载具 = this.车辆.get(vehicleId);
    if (!载具) return false;
    if (!this.认领载具(player, vehicleId)) return false;
    const 登记 = 登记载具(this.车库(player.id), vehicleId, 载具.variant, { x: 载具.position.x, y: 载具.position.y, z: 载具.position.z, heading: 载具.heading });
    if (!登记.ok) return false;
    this.车库表.set(player.id, 登记.车库);
    return true;
  }

  存车库(player: 玩家状态, vehicleId: string): boolean {
    if ([...this.玩家.values()].some(其他 => 其他.id !== player.id && 其他.vehicleId === vehicleId)) { this.记录车库拒绝(player, 'garage:store', 'GARAGE_IN_USE'); return false; }
    if (!this.注册车库载具(player, vehicleId)) return false;
    const 结果 = 车库存车(this.车库(player.id), vehicleId, player.position);
    if (!结果.ok) { this.记录车库拒绝(player, 'garage:store', 结果.码); return false; }
    this.车库表.set(player.id, 结果.车库);
    const 载具 = this.车辆.get(vehicleId)!;
    载具.position = { x: 载具.position.x, y: -400, z: 载具.position.z };
    this.停放载具.add(vehicleId);
    if (player.vehicleId === vehicleId) { player.vehicleId = null; player.vehicleSeat = 'driver'; player.本地模式 = 'person'; }
    this.开放储物.delete(player.id);
    this.标世界脏();
    this.events.push({ type: 'garage:stored', actorId: player.id, payload: { vehicleId } });
    return true;
  }

  取车库(player: 玩家状态, vehicleId: string): boolean {
    const 结果 = 车库取车(this.车库(player.id), vehicleId, player.position);
    if (!结果.ok) { this.记录车库拒绝(player, 'garage:take', 结果.码); return false; }
    this.车库表.set(player.id, 结果.车库);
    const 载具 = this.车辆.get(vehicleId);
    if (!载具) { this.记录车库拒绝(player, 'garage:take', 'GARAGE_NO_VEHICLE'); return false; }
    const 落点 = 结果.数据.位置 ?? { x: player.position.x + 4, y: 0, z: player.position.z, heading: 0 };
    载具.position = { x: 落点.x, y: 0, z: 落点.z };
    载具.heading = 落点.heading;
    载具.损伤 = 空损伤();
    this.已爆载具.delete(vehicleId);
    this.停放载具.delete(vehicleId);
    this.events.push({ type: 'garage:taken', actorId: player.id, payload: { vehicleId, position: { ...载具.position } } });
    return true;
  }

  召唤车库(player: 玩家状态, vehicleId: string): boolean {
    const 结果 = 车库召唤(this.车库(player.id), vehicleId, player.position, player.cash, this.时钟());
    if (!结果.ok) { this.记录车库拒绝(player, 'garage:summon', 结果.码); return false; }
    const 载具 = this.车辆.get(vehicleId);
    if (!载具) { this.记录车库拒绝(player, 'garage:summon', 'GARAGE_NO_VEHICLE'); return false; }
    if (!this.物品栏扣除现金(player, 结果.数据.费用)) { this.记录车库拒绝(player, 'garage:summon', 'GARAGE_NOT_ENOUGH_CASH'); return false; }
    this.车库表.set(player.id, 结果.车库);
    载具.position = { x: 结果.数据.落点.x, y: 0, z: 结果.数据.落点.z };
    载具.heading = 结果.数据.落点.heading;
    载具.损伤 = 空损伤();
    this.已爆载具.delete(vehicleId);
    this.停放载具.delete(vehicleId);
    this.events.push({ type: 'garage:summoned', actorId: player.id, payload: { vehicleId, 费用: 结果.数据.费用, position: { ...载具.position } } });
    return true;
  }

  出售载具(player: 玩家状态, vehicleId: string): boolean {
    const 结果 = 车库卖车(this.车库(player.id), vehicleId);
    if (!结果.ok) { this.记录车库拒绝(player, 'garage:sell', 结果.码); return false; }
    this.车库表.set(player.id, 结果.车库);
    this.分层入账(player, 结果.数据.金额, 'garage:sell');
    const 载具 = this.车辆.get(vehicleId);
    if (载具) this.划分乘员(载具);
    this.车辆.delete(vehicleId);
    for (const [id, 查看id] of this.开放储物) if (查看id === vehicleId) this.开放储物.delete(id);
    this.停放载具.delete(vehicleId);
    this.载具储物表.delete(vehicleId);
    this.载具改装表.delete(vehicleId);
    this.载具所有者.delete(vehicleId);
    this.标世界脏();
    this.events.push({ type: 'garage:sold', actorId: player.id, payload: { vehicleId, 金额: 结果.数据.金额, cash: player.cash } });
    return true;
  }

  购买改装(player: 玩家状态, vehicleId: string, 类别: string): boolean {
    const 载具 = this.车辆.get(vehicleId);
    if (!载具 || !是部件类别(类别)) { this.记录车库拒绝(player, 'mod:install', 'MOD_UNKNOWN_PART'); return false; }
    if (!this.认领载具(player, vehicleId)) { this.记录车库拒绝(player, 'mod:install', 'MOD_NOT_OWNER'); return false; }
    this.注册车库载具(player, vehicleId);
    const 可用资金 = player.cash + player.bank;
    const 检查 = 检查安装(this.改装状态(vehicleId), 类别, 取车种(载具.variant), 可用资金);
    if (!检查.ok) { this.记录车库拒绝(player, 'mod:install', 检查.码); return false; }
    const 结果 = 安装改装件(this.改装状态(vehicleId), 类别, 取车种(载具.variant), 可用资金);
    if (!结果.ok) { this.记录车库拒绝(player, 'mod:install', 结果.码); return false; }
    if (!this.分层扣款(player, 结果.花费)) { this.记录车库拒绝(player, 'mod:install', 'MOD_NOT_ENOUGH'); return false; }
    this.载具改装表.set(vehicleId, 结果.改装);
    const 车库 = this.车库(player.id);
    const 记录 = 车库.车位.find(车 => 车.载具id === vehicleId);
    if (记录) 记录.改装 = { ...结果.改装 };
    this.标世界脏();
    this.events.push({ type: 'mod:installed', actorId: player.id, payload: { vehicleId, 类别, 等级: 当前等级(结果.改装, 类别), 花费: 结果.花费, cash: player.cash, 改装: { ...结果.改装 } } });
    return true;
  }

  拆除改装(player: 玩家状态, vehicleId: string, 类别: string): boolean {
    const 载具 = this.车辆.get(vehicleId);
    if (!载具 || !是部件类别(类别)) { this.记录车库拒绝(player, 'mod:remove', 'MOD_UNKNOWN_PART'); return false; }
    if (!this.认领载具(player, vehicleId)) { this.记录车库拒绝(player, 'mod:remove', 'MOD_NOT_OWNER'); return false; }
    const 结果 = 拆除改装件(this.改装状态(vehicleId), 类别, 取车种(载具.variant));
    if (!结果.ok) { this.记录车库拒绝(player, 'mod:remove', 结果.码); return false; }
    this.分层入账(player, 结果.退款, 'mod:refund');
    this.载具改装表.set(vehicleId, 结果.改装);
    const 车库 = this.车库(player.id);
    const 记录 = 车库.车位.find(车 => 车.载具id === vehicleId);
    if (记录) 记录.改装 = { ...结果.改装 };
    this.标世界脏();
    this.events.push({ type: 'mod:removed', actorId: player.id, payload: { vehicleId, 类别, 退款: 结果.退款, cash: player.cash, 改装: { ...结果.改装 } } });
    return true;
  }

  找回车库(player: 玩家状态, vehicleId: string): boolean {
    const 结果 = 车库找回(this.车库(player.id), vehicleId, player.position, player.cash);
    if (!结果.ok) { this.记录车库拒绝(player, 'garage:recover', 结果.码); return false; }
    const 载具 = this.车辆.get(vehicleId);
    if (!载具) { this.记录车库拒绝(player, 'garage:recover', 'GARAGE_NO_VEHICLE'); return false; }
    if (!this.物品栏扣除现金(player, 结果.数据.费用)) { this.记录车库拒绝(player, 'garage:recover', 'GARAGE_NOT_ENOUGH_CASH'); return false; }
    this.车库表.set(player.id, 结果.车库);
    const 点 = 最近车库点位(player.position.x, player.position.z, 车库参数.存取半径);
    载具.position = { x: (点?.x ?? player.position.x) + 4, y: 0, z: 点?.z ?? player.position.z };
    载具.heading = 0;
    this.已爆载具.delete(vehicleId);
    this.停放载具.delete(vehicleId);
    this.events.push({ type: 'garage:recovered', actorId: player.id, payload: { vehicleId, 费用: 结果.数据.费用 } });
    return true;
  }

  登记车库载具(player: 玩家状态, vehicleId: string): boolean {
    const 车库 = this.车库(player.id);
    const 车 = 车库.车位.find(项 => 项.载具id === vehicleId);
    if (!车) { this.记录车库拒绝(player, 'garage:register', 'GARAGE_NO_VEHICLE'); return false; }
    const 费用 = 取登记费(取载具规格(车.车型));
    if (!this.可支付(player, 费用)) { this.记录车库拒绝(player, 'garage:register', 'GARAGE_NOT_ENOUGH_CASH'); return false; }
    const 结果 = 注册载具(车库, vehicleId, player.cash);
    if (!结果.ok) { this.记录车库拒绝(player, 'garage:register', 结果.码); return false; }
    this.分层扣款(player, 结果.数据.费用);
    this.车库表.set(player.id, 结果.车库);
    this.events.push({ type: 'garage:registered', actorId: player.id, payload: { vehicleId, 费用: 结果.数据.费用, 追踪器: true, 售价: 结果.数据.售价 } });
    return true;
  }

  投保载具(player: 玩家状态, vehicleId: string): boolean {
    if (!this.认领载具(player, vehicleId)) return false;
    if (this.载具保险.get(vehicleId)) { this.记录车库拒绝(player, 'garage:insure', 'GARAGE_ALREADY_STORED'); return false; }
    const 载具 = this.车辆.get(vehicleId);
    if (!载具) { this.记录车库拒绝(player, 'garage:insure', 'GARAGE_NO_VEHICLE'); return false; }
    const 规格 = 取载具规格(载具.variant);
    const 保费 = 保险费(规格);
    if (!this.可支付(player, 保费)) { this.记录车库拒绝(player, 'garage:insure', 'GARAGE_NOT_ENOUGH_CASH'); return false; }
    this.分层扣款(player, 保费);
    this.载具保险.set(vehicleId, true);
    this.events.push({ type: 'garage:insured', actorId: player.id, payload: { vehicleId, 保费, cash: player.cash } });
    return true;
  }

  车险赔付(vehicleId: string): number {
    const 载具 = this.车辆.get(vehicleId);
    if (!载具) return 0;
    const 规格 = 取载具规格(载具.variant);
    const 损坏度 = 汇总损伤(规范化损伤(载具.损伤));
    return 保险赔付(规格, 损坏度, this.载具保险.get(vehicleId) === true);
  }

  private 记录车库拒绝(player: 玩家状态, 动作: string, 码: string): void {
    this.储物拒绝记录.set(player.id, { 动作, 码 });
  }

  动作拒绝信息(id: string): { 动作: string; 码: string } | null {
    const 值 = this.储物拒绝记录.get(id);
    return 值 ? { ...值 } : null;
  }

  private 物品栏扣除现金(player: 玩家状态, 金额: number): boolean {
    return this.分层扣款(player, 金额);
  }

  private 分层入账(player: 玩家状态, 金额: number, 原因 = 'auto:deposit'): boolean {
    if (!Number.isSafeInteger(金额) || 金额 <= 0) return false;
    const 前银行 = player.bank;
    const 账户 = 账户入账({ 现金: player.cash, 银行: player.bank }, 金额);
    player.cash = 账户.现金;
    player.bank = 账户.银行;
    if (player.bank !== 前银行) this.events.push({ type: 'economy:bankChanged', actorId: player.id, payload: { cash: player.cash, bank: player.bank, delta: player.bank - 前银行, reason: 原因 } });
    return true;
  }

  private 拒绝乘车(id: string, 码: 乘车拒绝码): false {
    this.乘车拒绝原因.set(id, 码);
    return false;
  }

  乘车拒绝(id: string): 乘车拒绝码 | null {
    return this.乘车拒绝原因.get(id) ?? null;
  }

  private 乘车付费(player: 玩家状态, 服务id: string, 客户端金额: number, 目的地id: string, 跳过: boolean): boolean {
    this.乘车拒绝原因.delete(player.id);
    if (player.vehicleId) return this.拒绝乘车(player.id, 'RIDE_IN_VEHICLE');
    if (player.wantedLevel > 0) return this.拒绝乘车(player.id, 'RIDE_WANTED');
    if (this.抢劫.快照(player.id, this.时钟()) || this.在玩法中(player.id)) return this.拒绝乘车(player.id, 'RIDE_BUSY');
    if (!Number.isSafeInteger(客户端金额) || 客户端金额 <= 0) return this.拒绝乘车(player.id, 'RIDE_INVALID_AMOUNT');
    const 服务 = 乘车服务表[服务id];
    const 目的地 = 解析目的地(目的地id);
    if (!服务 || !目的地) return this.拒绝乘车(player.id, 'RIDE_UNKNOWN_SERVICE');
    const 服务端车费 = 乘车车费(服务, player.position, 目的地) + (跳过 ? 服务.跳过费 : 0);
    if (客户端金额 < 服务端车费) return this.拒绝乘车(player.id, 'RIDE_UNDERPAID');
    if (服务.渠道 === 'BuckMe') {
      if (player.bank < 服务端车费) return this.拒绝乘车(player.id, 'RIDE_NOT_ENOUGH');
      player.bank -= 服务端车费;
      this.events.push({ type: 'economy:bankChanged', actorId: player.id, payload: { cash: player.cash, bank: player.bank, delta: -服务端车费, reason: `ride:pay:${服务id}` } });
    } else if (!this.分层扣款(player, 服务端车费)) {
      return this.拒绝乘车(player.id, 'RIDE_NOT_ENOUGH');
    }
    this.记录任务动作(player, '支付', { 门店id: `ride:${服务id}`, 花费: 服务端车费 });
    this.events.push({ type: 'ride:paid', actorId: player.id, payload: { 服务: 服务id, 金额: 服务端车费, 目的地id, 跳过, 渠道: 服务.渠道 } });
    this.日志('info', '乘车付费', { 玩家: player.id, 服务: 服务id, 车费: 服务端车费, 上报: 客户端金额 });
    return true;
  }

  private 分层扣款(player: 玩家状态, 金额: number): boolean {
    if (!Number.isSafeInteger(金额) || 金额 < 0) return false;
    if (金额 === 0) return true;
    const 前银行 = player.bank;
    const 账户 = 账户扣款({ 现金: player.cash, 银行: player.bank }, 金额);
    if (!账户) return false;
    player.cash = 账户.现金;
    player.bank = 账户.银行;
    if (player.bank !== 前银行) this.events.push({ type: 'economy:bankChanged', actorId: player.id, payload: { cash: player.cash, bank: player.bank, delta: player.bank - 前银行, reason: 'payment' } });
    return true;
  }

  private 可支付(player: 玩家状态, 金额: number): boolean {
    return Number.isSafeInteger(金额) && 金额 >= 0 && player.cash + player.bank >= 金额;
  }

  登车拒绝(id: string, vehicleId: string, 座位?: 座位标识): { 码: 登车拒绝码; 距离米: number | null } | null {
    const player = this.玩家.get(id);
    if (!player) return null;
    const 载具 = this.车辆.get(vehicleId);
    const 目标 = 座位 ?? (载具 ? this.选登车座位(载具, id) : null);
    if (!目标) return { 码: 'SEAT_FULL', 距离米: 载具 ? 距离(player.position, 载具.position) : null };
    const 结论 = this.登车结论(player, vehicleId, 目标);
    return 结论.允许 ? null : { 码: 结论.码, 距离米: 结论.距离米 };
  }

  private 登车结论(player: 玩家状态, vehicleId: string, 座位: 座位标识): 登车结论 {
    const vehicle = this.车辆.get(vehicleId);
    return 校验登车({
      载具: vehicle ? { id: vehicle.id, seats: vehicle.seats, 任务归属: vehicle.任务归属 } : null,
      玩家id: player.id,
      在座载具: player.vehicleId,
      平面距离米: vehicle ? 距离(player.position, vehicle.position) : Number.NaN,
      占用座位: [...this.玩家.values()].filter(other => other.id !== player.id && other.vehicleId === vehicleId).map(other => other.vehicleSeat).concat(this.编排中座位占用(vehicleId, player.id).map(项 => 项.座位)),
      座位,
      玩法锁定: (this.竞速会话.has(player.id) || this.台球会话.has(player.id) || this.高尔夫会话.has(player.id)) && vehicleId !== 'race-1'
    });
  }

  抢车拒绝(id: string, vehicleId: string): string | null {
    const player = this.玩家.get(id);
    if (!player) return null;
    if (!player.alive || player.vehicleId || player.本地模式 !== 'person') return 'CARJACK_REJECTED';
    const 载具 = this.车辆.get(vehicleId);
    if (!载具) return 'VEHICLE_NOT_FOUND';
    if (距离(player.position, 载具.position) > 抢车半径米) return 'TOO_FAR';
    const 司机 = this.取司机(vehicleId);
    if (!司机) return 'NO_DRIVER';
    const 现在 = this.时钟();
    if (现在 - (this.抢车时刻.get(vehicleId) ?? -Infinity) < 世界房间.抢车冷却毫秒) return 'CARJACK_COOLDOWN';
    if (this.在受击硬直(司机.id)) return 'DRIVER_BUSY';
    return null;
  }

  private 有司机参与(vehicleId: string, 玩家id: string): boolean {
    const 司机 = this.取司机(vehicleId);
    if (司机 && 司机.id !== 玩家id) return true;
    return this.编排中座位占用(vehicleId, 玩家id).some(项 => 项.座位 === 'driver');
  }

  private 取司机(vehicleId: string): 玩家状态 | null {
    for (const 其他 of this.玩家.values()) {
      if (其他.vehicleId === vehicleId && 其他.vehicleSeat === 'driver') return 其他;
    }
    return null;
  }

  换灯(player: 玩家状态, 转向: '左' | '右' | '关', 双闪: boolean): boolean {
    const 载具id = player.vehicleId;
    if (!载具id) return this.记灯光拒绝(player.id, 'NOT_IN_VEHICLE');
    if (!player.alive) return this.记灯光拒绝(player.id, 'NOT_ALIVE');
    const 载具 = this.车辆.get(载具id);
    if (!载具) return this.记灯光拒绝(player.id, 'VEHICLE_NOT_FOUND');
    if (this.停放载具.has(载具id) || this.已爆载具.has(载具id)) return this.记灯光拒绝(player.id, 'VEHICLE_UNAVAILABLE');
    this.载具灯光.set(载具id, { 转向, 双闪, 时刻: this.时钟() });
    this.events.push({
      type: 'vehicle:lights',
      actorId: player.id,
      payload: { vehicleId: 载具id, 转向, 双闪, x: Number(载具.position.x.toFixed(2)), z: Number(载具.position.z.toFixed(2)) }
    });
    return true;
  }

  灯光快照(载具id: string): { 转向: '左' | '右' | '关'; 双闪: boolean } | null {
    const 状态 = this.载具灯光.get(载具id);
    return 状态 ? { 转向: 状态.转向, 双闪: 状态.双闪 } : null;
  }

  灯光拒绝信息(id: string): { 次数: number; 码: 灯光拒绝码 } | null {
    const 记录 = this.灯光拒绝.get(id);
    return 记录 ? { ...记录 } : null;
  }

  private 记灯光拒绝(id: string, 码: 灯光拒绝码): false {
    const 旧 = this.灯光拒绝.get(id);
    this.灯光拒绝.set(id, { 次数: (旧?.次数 ?? 0) + 1, 码 });
    return false;
  }

  换座(player: 玩家状态, 目标?: 座位标识): boolean {
    const 载具 = player.vehicleId ? this.车辆.get(player.vehicleId) : null;
    if (!载具) return false;
    const 座位总数 = Math.max(1, Math.floor(Number(载具.seats ?? 2)));
    if (座位总数 < 2) return false;
    const 原座位 = 规范化座位(player.vehicleSeat);
    const 乘员 = [...this.玩家.values()].filter(其他 => 其他.id !== player.id && 其他.vehicleId === 载具.id);
    const 占用座位 = 乘员.map(其他 => 规范化座位(其他.vehicleSeat));
    const 座位 = 目标 === undefined ? 下个空座(原座位, 占用座位, 座位总数) : 规范化座位(目标);
    if (!座位 || 座位 === 原座位) return false;
    if (座位序号(座位) >= 座位总数) return false;
    let 接手者: 玩家状态 | null = null;
    if (原座位 === 'driver') {
      const 目标占用者 = 乘员.find(其他 => 规范化座位(其他.vehicleSeat) === 座位) ?? null;
      接手者 = 目标占用者 ? (目标占用者.alive ? 目标占用者 : null) : 乘员.filter(其他 => 其他.alive).sort((甲, 乙) => 座位序号(甲.vehicleSeat) - 座位序号(乙.vehicleSeat))[0] ?? null;
      if (!接手者) return false;
      接手者.vehicleSeat = 'driver';
      接手者.本地模式 = this.座位模式(载具, 'driver');
    } else if (!this.座位可用(载具, 座位, player.id)) return false;
    player.vehicleSeat = 座位;
    player.本地模式 = this.座位模式(载具, 座位);
    player.移动速度 = 0;
    player.垂直输入 = 0;
    player.垂直速度 = 0;
    this.角色动作.delete(player.id);
    this.标世界脏();
    this.events.push({ type: 'vehicle:seat-swapped', actorId: player.id, payload: { vehicleId: 载具.id, 座位, 原座位, 接手: 接手者?.id ?? '' } });
    this.日志('info', '载具换座', { 玩家: player.id, 载具: 载具.id, 原座位, 座位, 接手: 接手者?.id ?? null });
    return true;
  }

  拉司机下车(player: 玩家状态, vehicleId: string): boolean {
    if (this.抢车拒绝(player.id, vehicleId) !== null) return false;
    const 载具 = this.车辆.get(vehicleId);
    const 司机 = 载具 ? this.取司机(vehicleId) : null;
    if (!载具 || !司机) return false;
    const 现在 = this.时钟();
    const 横向 = 载具.heading + Math.PI / 2;
    const 落点 = this.边界({ x: 载具.position.x + Math.sin(横向) * 1.6, y: 0, z: 载具.position.z + Math.cos(横向) * 1.6 });
    const 拽司机 = (): void => {
      司机.vehicleId = null;
      司机.vehicleSeat = 'driver';
      司机.本地模式 = 'person';
      司机.position = { ...落点 };
      司机.移动剩余 = 0;
      司机.移动速度 = 0;
      司机.移动方向 = { x: 0, y: 0, z: 0 };
      const 侧向X = 落点.x - 载具.position.x;
      const 侧向Z = 落点.z - 载具.position.z;
      const 长度 = Math.hypot(侧向X, 侧向Z) || 1;
      司机.撞击 = 撞人后状态(初始化撞击状态(司机.health), 计算撞人反应({
        时间: 0,
        深度: 0.4,
        法线X: 侧向X / 长度,
        法线Z: 侧向Z / 长度,
        接触X: 落点.x,
        接触Z: 落点.z,
        相对速度: 世界房间.抢车拖拽相对速度,
        车速: 世界房间.抢车拖拽相对速度,
        方向X: 侧向X / 长度,
        方向Z: 侧向Z / 长度
      }), 现在);
      司机.heading = Math.atan2(侧向X, 侧向Z);
      this.抢车时刻.set(vehicleId, 现在);
      const 座位点 = this.驾驶座世界点(载具);
      this.events.push({ type: 'vehicle:carjacked', actorId: player.id, targetId: 司机.id, payload: { vehicleId, x: Number(落点.x.toFixed(2)), z: Number(落点.z.toFixed(2)), 车辆x: Number(载具.position.x.toFixed(2)), 车辆z: Number(载具.position.z.toFixed(2)), 车辆朝向: 载具.heading, 座位点: { x: Number(座位点.x.toFixed(2)), z: Number(座位点.z.toFixed(2)) } } });
      this.通缉.get(player.id)?.犯罪('carjack', 载具.position, true, this.events);
      this.日志('info', '抢车拽司机', { 玩家: player.id, 司机: 司机.id, 载具: vehicleId });
    };
    return this.开始抢车链(player, vehicleId, 拽司机, () => this.上车(player, vehicleId, 'driver', null));
  }

  private 上车(player: 玩家状态, vehicleId: string, 请求座位?: 座位标识, 编排动作: 编排动作名 | null = '上车'): boolean {
    const vehicle = this.车辆.get(vehicleId);
    if (!vehicle) return false;
    const 自动座 = 请求座位 === undefined;
    let 座位 = 自动座 ? this.选登车座位(vehicle, player.id) : 规范化座位(请求座位);
    if (!座位) return false;
    if (!自动座 && 座位 !== 'driver' && !this.有司机参与(vehicleId, player.id)) 座位 = 'driver';
    const 结论 = this.登车结论(player, vehicleId, 座位);
    if (!结论.允许) return false;
    const 提交 = (): void => {
      this.清理潜水(player);
      player.撞击 = 初始化撞击状态(player.health);
      player.vehicleId = vehicleId;
      player.vehicleSeat = 座位;
      player.本地模式 = this.座位模式(vehicle, 座位);
      player.position = { ...vehicle.position };
      player.移动速度 = 0;
      player.垂直输入 = 0;
      player.垂直速度 = 0;
      player.移动剩余 = 0;
      this.角色动作.delete(player.id);
      this.标世界脏();
      this.events.push({ type: 'vehicle:entered', actorId: player.id, payload: { vehicleId } });
    };
    if (!编排动作) {
      提交();
      return true;
    }
    return this.起手载具编排(player, 编排动作, 提交, { 载具id: vehicleId, 座位 }) !== null;
  }

  private 选登车座位(载具: 网络实体, 玩家id: string): 座位标识 | null {
    const 乘员 = [...this.玩家.values()].filter(其他 => 其他.id !== 玩家id && 其他.vehicleId === 载具.id).map(其他 => 规范化座位(其他.vehicleSeat));
    const 编排中 = this.编排中座位占用(载具.id, 玩家id).map(项 => 项.座位);
    return 取空座([...乘员, ...编排中], 载具.seats ?? 2);
  }

  private 座位模式(载具: 网络实体, 座位: 座位标识): 玩家状态['本地模式'] {
    if (规范化座位(座位) !== 'driver') return 'person';
    if (载具.variant === 'boat') return 'boat';
    if (载具.variant === 'helicopter' || 载具.variant === 'plane') return 'helicopter';
    if (载具.variant === 'bicycle') return 'cyclist';
    return 'car';
  }

  private 交接待位乘客(离开者: 玩家状态): void {
    if (!离开者.vehicleId || 规范化座位(离开者.vehicleSeat) !== 'driver') return;
    const 载具 = this.车辆.get(离开者.vehicleId);
    if (!载具) return;
    const 乘客 = [...this.玩家.values()].filter(其他 => 其他.id !== 离开者.id && 其他.vehicleId === 载具.id);
    const 接任 = 乘客.filter(项 => 项.alive).sort((甲, 乙) => 座位序号(甲.vehicleSeat) - 座位序号(乙.vehicleSeat))[0];
    if (!接任) return;
    接任.vehicleSeat = 'driver';
    接任.本地模式 = this.座位模式(载具, 'driver');
    this.标世界脏();
    this.events.push({ type: 'vehicle:driver-taken-over', actorId: 接任.id, payload: { vehicleId: 载具.id, previousDriver: 离开者.id } });
    this.日志('info', '驾驶位交接', { 载具: 载具.id, 离开: 离开者.id, 接任: 接任.id });
  }

  private 离船落点(player: 玩家状态): 向量 {
    const 船 = player.vehicleId ? this.车辆.get(player.vehicleId) : null;
    if (!船) return this.边界(player.position);
    if (船.variant !== 'boat') {
      const 车门 = 上车位({ x: 船.position.x, z: 船.position.z, yaw: 船.heading });
      return this.边界({ x: 车门.x, y: 0, z: 车门.z });
    }
    for (const 横向 of [-7, 7]) {
      const x = 船.position.x + Math.cos(船.heading) * 横向;
      const z = 船.position.z - Math.sin(船.heading) * 横向;
      const 陆地点 = this.边界({ x, y: 0, z });
      const 水域点 = 约束水域坐标({ x, y: -2.2, z });
      if (陆地点.x === x && 陆地点.z === z) return 陆地点;
      if (水域点.x !== 船.position.x || 水域点.z !== 船.position.z) return 水域点;
    }
    return 约束水域坐标({ x: 船.position.x, y: -2.2, z: 船.position.z });
  }

  private 玩家互动(player: 玩家状态, targetId: string, action: string): boolean {
    this.队伍拒绝原因.delete(player.id);
    const 互动时刻 = this.tickCount * 模拟步长;
    const 上次互动 = this.互动时间.get(player.id) ?? -Infinity;
    const target = this.玩家.get(targetId);
    if (!target || target.id === player.id || 距离(player.position, target.position) > 4) return false;
    if (action === 'team:accept' && (this.互动邀请.get(player.id) !== target.id || this.队伍.has(player.id) || this.队伍.has(target.id))) return false;
    if (action === 'team:invite' && this.互动邀请.get(target.id) === player.id) return false;
    if (互动时刻 - 上次互动 < 0.8) return false;
    if (action === 'wave') {
      this.互动时间.set(player.id, 互动时刻);
      this.events.push({ type: 'player:wave', actorId: player.id, targetId, payload: { name: player.displayName } });
      this.记录任务动作(player, '交互');
      return true;
    }
    if (action === 'team:invite') {
      if (this.队伍.has(player.id) || this.队伍.has(target.id)) return false;
      if (!this.确保队伍(player.id)) return false;
      const 邀请 = 邀请加入队伍(this.队伍状态, player.id, target.id, true, this.time);
      if (!邀请.ok) return this.拒绝队伍(player.id, 邀请.码, { 目标: target.id });
      this.互动时间.set(player.id, 互动时刻);
      this.互动邀请.set(target.id, player.id);
      this.events.push({ type: 'team:invited', actorId: player.id, targetId, payload: { name: player.displayName } });
      this.广播队伍(邀请.邀请.队伍id, 'team:invited', player.id, { name: player.displayName }, [target.id]);
      return true;
    }
    if (action === 'team:accept') {
      if (this.互动邀请.get(player.id) !== target.id || this.队伍.has(player.id) || this.队伍.has(target.id)) return false;
      const 队伍邀请 = 取玩家邀请列表(this.队伍状态, player.id, this.time).find(邀请 => 邀请.邀请人id === target.id);
      if (!队伍邀请) return false;
      const 加入 = 接受队伍邀请(this.队伍状态, player.id, 队伍邀请.编号, this.time);
      if (!加入.ok) return this.拒绝队伍(player.id, 加入.码);
      this.互动时间.set(player.id, 互动时刻);
      this.互动邀请.delete(player.id);
      this.同步队友缓存();
      this.广播队伍(加入.队伍.id, 'team:joined', player.id, { 队伍: 取队伍视图(this.队伍状态, player.id), 玩家: player.id });
      const 任务 = this.恢复任务(target.id);
      const 当前 = 任务.当前(target.id);
      if (当前?.status === 'active') {
        const 任务编号 = 当前.id.split(':')[0];
        const 已共享 = 任务.接取(player.id, 任务编号, 当前.partyId);
        if (已共享) this.任务索引.set(player.id, this.任务索引.get(target.id) ?? target.id);
        if (已共享) {
          if (player.missionProgress[任务编号] !== 2) player.missionProgress[任务编号] = 1;
          this.events.push({ type: 'mission:started', actorId: player.id, payload: { missionId: 任务编号, instanceId: 已共享.id, step: 当前.step } });
        }
      } else {
        this.任务索引.set(player.id, this.任务索引.get(target.id) ?? target.id);
      }
      this.events.push({ type: 'team:formed', actorId: player.id, targetId, payload: { name: player.displayName, partnerName: target.displayName, sharedMission: 当前?.id } });
      return true;
    }
    return false;
  }

  private 购买(player: 玩家状态, itemId: string): boolean {
    const 商店id = this.最近商店id(player);
    if (!商店id) return false;
    if (this.距离商店(player, 商店id) > (商店表[商店id]?.radius ?? 0) + 10) return false;
    return this.结算购买(player, itemId, 商店id);
  }

  private 线上购买(player: 玩家状态, itemId: string): boolean {
    return this.结算购买(player, itemId, null);
  }

  private 结算购买(player: 玩家状态, itemId: string, 商店id: string | null): boolean {
    const 弹药武器 = itemId.endsWith('Ammo') ? itemId.slice(0, -4) : null;
    if (弹药武器 && (!是武器编号(弹药武器) || !player.weapons[弹药武器])) return false;
    let 货架判定: { ok: boolean; reason?: string } | null = null;
    if (商店id) {
      货架判定 = this.商店库存.可购买(商店id, player.id, itemId);
      if (!货架判定.ok) {
        this.日志('warn', '商店购买被拒', { 玩家: player.id, 商店: 商店id, 物品: itemId, 原因: 货架判定.reason ?? '' });
        return false;
      }
    }
    const result = 经济领域.购买(player.cash + player.bank, itemId, Object.keys(player.weapons));
    if (!result.ok || !result.item || !Number.isSafeInteger(result.cash) || result.cash < 0) return false;
    const 入包 = result.item.kind === 'armor' || result.item.kind === 'food';
    if (入包 && !this.物品栏加入(player, itemId, 1)) {
      this.日志('warn', '购买因物品栏已满被拒', { 玩家: player.id, 物品: itemId });
      return false;
    }
    if (商店id) this.商店库存.结算(商店id, player.id, itemId);
    if (!this.分层扣款(player, result.item.price)) return false;
    const 使用效果 = 取使用效果(itemId);
    if (result.item.kind === 'armor') player.armor = Math.min(100, player.armor + (使用效果?.护甲 ?? 0));
    else if (result.item.kind === 'weapon' && 是武器编号(itemId)) {
      this.武器.给予(player, itemId, 武器表[itemId].magazine);
      this.刷新携行(player, itemId);
    }
    else if (result.item.kind === 'food') {
      player.health = Math.min(100, player.health + (使用效果?.回血 ?? 0));
      player.卡路里 = Math.min(卡路里参数.上限, player.卡路里 + 卡路里参数.食物补给);
    } else if (result.item.kind === 'ammo' && 弹药武器 && 是武器编号(弹药武器)) this.武器.给予(player, 弹药武器 as 武器编号, 12);
    const 渠道 = 商店id ?? 'store';
    this.events.push({ type: 'economy:cashChanged', actorId: player.id, payload: { cash: player.cash, delta: -result.item.price, reason: `${渠道}:${itemId}` } });
    this.记录任务动作(player, '支付', { 门店id: 商店id ?? 'store', 花费: result.item.price });
    return true;
  }

  private 距离商店(player: 玩家状态, 商店id: string): number {
    const 定义 = 商店表[商店id];
    return 定义 ? Math.hypot(player.position.x - 定义.x, player.position.z - 定义.z) : Number.POSITIVE_INFINITY;
  }

  private 在任一商店门口(player: 玩家状态): boolean {
    for (const 商店id of Object.keys(商店表)) {
      const 定义 = 商店表[商店id];
      if (Math.hypot(player.position.x - 定义.x, player.position.z - 定义.z) <= 定义.radius + 10) return true;
    }
    return false;
  }

  private 卖出(player: 玩家状态, itemId: string): boolean {
    const 当铺 = 商店('DangPu');
    if (!当铺) return false;
    if (Math.hypot(player.position.x - 当铺.x, player.position.z - 当铺.z) > 当铺.radius) return false;
    const 定义 = 取物品定义(itemId);
    if (!定义) return false;
    if (定义.类别 !== '武器' && 定义.类别 !== '弹药') return this.卖出赃物(player, itemId);
    return this.结算卖出(player, itemId);
  }

  private 卖出赃物(player: 玩家状态, itemId: string): boolean {
    const 收购 = Object.hasOwn(收购目录, itemId) ? 收购目录[itemId] : null;
    if (!收购 || !Number.isSafeInteger(收购.回收价) || 收购.回收价 < 0) return false;
    if (取数量(player.物品栏, itemId) <= 0) return false;
    if (player.cash + player.bank + 收购.回收价 > 1000000000) return false;
    const 取出 = 取出物品(player.物品栏, itemId, 1);
    if (!取出.ok) return false;
    player.物品栏 = 取出.栏;
    this.分层入账(player, 收购.回收价, `shop:sell:${itemId}`);
    this.events.push({ type: 'economy:cashChanged', actorId: player.id, payload: { cash: player.cash, delta: 收购.回收价, reason: `shop:sell:${itemId}` } });
    this.日志('info', '当铺销赃', { 玩家: player.id, 物品: itemId, 回收价: 收购.回收价, 余额: player.cash });
    return true;
  }

  private 线上卖出(player: 玩家状态, itemId: string): boolean {
    return this.结算卖出(player, itemId);
  }

  private 结算卖出(player: 玩家状态, itemId: string): boolean {
    const 定义 = 取物品定义(itemId);
    if (!定义 || !定义.可卖出) return false;
    const 弹药武器 = 定义.类别 === '弹药' ? itemId.slice(0, -4) : null;
    if (弹药武器 && (!是武器编号(弹药武器) || (player.weapons[弹药武器]?.reserve ?? 0) < 1)) return false;
    const 持有 = 定义.类别 === '武器'
      ? Object.keys(player.weapons)
      : 弹药武器 ? [itemId] : player.物品栏.槽.filter(槽 => 槽.数量 > 0).map(槽 => 槽.物品id);
    const result = 经济领域.卖出(player.cash + player.bank, itemId, 持有);
    if (!result.ok || !result.item) return false;
    if (定义.类别 === '武器' && 是武器编号(itemId)) {
      delete player.weapons[itemId];
      if (player.weapon === itemId) player.weapon = 'fists';
    } else if (弹药武器 && 是武器编号(弹药武器)) {
      const 槽 = player.weapons[弹药武器];
      if (槽) 槽.reserve -= 1;
    } else if (!this.物品栏取出(player, itemId, 1)) return false;
    this.分层入账(player, result.item.回收价, `shop:sell:${itemId}`);
    this.events.push({ type: 'economy:cashChanged', actorId: player.id, payload: { cash: player.cash, delta: result.item.回收价, reason: `shop:sell:${itemId}` } });
    return true;
  }

  private 在银行网点(player: 玩家状态): boolean {
    return 按类型取锚点('银行').some(点 => Math.hypot(player.position.x - 点.x, player.position.z - 点.z) <= 点.半径 + 6);
  }

  private 银行存入(player: 玩家状态, amount: number): boolean {
    if (!Number.isSafeInteger(amount) || amount <= 0 || amount > player.cash) return false;
    if (!this.在任一商店门口(player) && !this.在银行网点(player)) return false;
    if (player.bank + amount > 最大现金) return false;
    const 检查 = 经济领域.检查转换(this.存取记录.get(player.id) ?? [], amount, this.时钟());
    if (!检查.ok) return false;
    this.存取记录.set(player.id, 检查.记录);
    const 账户 = 账户存入({ 现金: player.cash, 银行: player.bank }, amount);
    if (!账户) return false;
    player.cash = 账户.现金;
    player.bank = 账户.银行;
    this.events.push({ type: 'economy:bankChanged', actorId: player.id, payload: { cash: player.cash, bank: player.bank, delta: amount, reason: 'bank:deposit' } });
    this.记录任务动作(player, '支付', { 门店id: 'bank', 花费: amount });
    return true;
  }

  private 银行取出(player: 玩家状态, amount: number): boolean {
    if (!Number.isSafeInteger(amount) || amount <= 0 || amount > player.bank) return false;
    if (!this.在任一商店门口(player) && !this.在银行网点(player)) return false;
    if (player.cash + amount > 最大现金) return false;
    if (amount > 口袋现金上限 - player.cash) return false;
    const 检查 = 经济领域.检查转换(this.存取记录.get(player.id) ?? [], amount, this.时钟());
    if (!检查.ok) return false;
    this.存取记录.set(player.id, 检查.记录);
    const 账户 = 账户取出({ 现金: player.cash, 银行: player.bank }, amount);
    if (!账户) return false;
    player.cash = 账户.现金;
    player.bank = 账户.银行;
    this.events.push({ type: 'economy:bankChanged', actorId: player.id, payload: { cash: player.cash, bank: player.bank, delta: -amount, reason: 'bank:withdraw' } });
    this.记录任务动作(player, '支付', { 门店id: 'bank', 花费: amount });
    return true;
  }

  转账拒绝(id: string): 转账拒绝码 | null {
    return this.转账拒绝原因.get(id) ?? null;
  }

  重开拒绝(id: string): string | null {
    return this.重开拒绝原因.get(id) ?? null;
  }

  取转账流水(id: string): 转账流水条目[] {
    return [...(this.转账流水表.get(id) ?? [])];
  }

  private 拒绝转账(玩家id: string, 码: 转账拒绝码, 细节: Record<string, unknown> = {}): false {
    this.转账拒绝原因.set(玩家id, 码);
    this.日志('warn', '转账被拒', { 玩家: 玩家id, 原因: 码, ...细节 });
    return false;
  }

  private 玩家转账(player: 玩家状态, 收款人id: string, 金额: number, 请求id: string): boolean {
    this.转账拒绝原因.delete(player.id);
    const 现在 = this.时钟();
    if (!转账请求编号合法(请求id)) return this.拒绝转账(player.id, 'TRANSFER_INVALID_REQUEST');
    const 键 = `${player.id}:${请求id}`;
    const 幂等 = this.转账请求.get(键);
    if (幂等 && 现在 - 幂等.时间 < 转账参数.幂等窗口毫秒) {
      if (幂等.结果.ok) {
        this.日志('info', '转账重复请求', { 玩家: player.id, 请求id, 收款人: 幂等.收款人id, 金额: 幂等.金额 });
        return true;
      }
      return this.拒绝转账(player.id, 幂等.结果.码, { 请求id, 幂等: true });
    }
    const 上次 = this.上次转账.get(player.id);
    if (上次 !== undefined && 现在 - 上次 < 转账参数.频率窗口毫秒) return this.拒绝转账(player.id, 'TRANSFER_TOO_FREQUENT', { 请求id });
    const 收款人 = this.玩家.get(收款人id);
    const 结果 = 结算转账({
      付款人id: player.id,
      收款人id,
      金额,
      付款余额: player.bank,
      收款余额: 收款人?.bank ?? 0,
      收款存在: Boolean(收款人),
      请求id,
      时间: 现在
    });
    this.转账请求.set(键, { 时间: 现在, 收款人id, 金额, 结果 });
    this.清理转账请求(现在);
    if (!结果.ok) return this.拒绝转账(player.id, 结果.码, { 请求id, 收款人: 收款人id, 金额 });
    if (!收款人) return this.拒绝转账(player.id, 'TRANSFER_TARGET_MISSING', { 请求id, 收款人: 收款人id });
    player.bank = 结果.付款余额;
    收款人.bank = 结果.收款余额;
    this.转账流水表.set(player.id, 追加转账流水(this.转账流水表.get(player.id), 结果.付款流水));
    this.转账流水表.set(收款人id, 追加转账流水(this.转账流水表.get(收款人id), 结果.收款流水));
    this.上次转账.set(player.id, 现在);
    this.events.push({ type: 'economy:transfer', actorId: player.id, targetId: 收款人id, payload: { 请求id, 金额, 手续费: 结果.手续费, 方向: '转出', 余额: 结果.付款余额 } });
    this.events.push({ type: 'economy:transfer', actorId: 收款人id, targetId: player.id, payload: { 请求id, 金额, 手续费: 0, 方向: '转入', 余额: 结果.收款余额 } });
    this.资金变动提交?.([player.id, 收款人id]);
    this.日志('info', '玩家转账', { 付款人: player.id, 收款人: 收款人id, 金额, 手续费: 结果.手续费, 付款余额: 结果.付款余额, 收款余额: 结果.收款余额 });
    return true;
  }

  private 清理转账请求(现在: number): void {
    for (const [键, 记录] of this.转账请求) if (现在 - 记录.时间 >= 转账参数.幂等窗口毫秒) this.转账请求.delete(键);
  }

  private 开始抢劫(player: 玩家状态, shopId: string): boolean {
    const 定义 = 商店(shopId);
    if (!定义) return false;
    if (player.vehicleId || player.本地模式 !== 'person') return false;
    if (player.weapon === 'fists') return false;
    const 结果 = this.抢劫.开始(player.id, shopId, player.position, true, this.时钟());
    if (!结果.ok) return false;
    this.通缉.get(player.id)?.犯罪(定义.犯罪, player.position, true, this.events);
    if (定义.警卫数 > 0) {
      const 警卫: Array<{ x: number; z: number; 冷却: number }> = [];
      for (let 序号 = 0; 序号 < 定义.警卫数; 序号++) {
        const 角度 = (序号 / 定义.警卫数) * Math.PI * 2;
        const 位置 = 约束世界坐标({ x: 定义.x + Math.cos(角度) * (定义.radius + 2), z: 定义.z + Math.sin(角度) * (定义.radius + 2) });
        警卫.push({ x: 位置.x, z: 位置.z, 冷却: 0 });
      }
      this.店铺警卫.set(shopId, 警卫);
    }
    this.events.push({ type: 'rob:started', actorId: player.id, payload: { shopId, 阶段: '收银', wanted: player.wantedLevel } });
    this.商店NPC.set(shopId, { 店员: '惊恐', 路人: '避让', 警卫: '警戒', 转态毫秒: this.时钟() + 1000 });
    this.events.push({ type: 'shop:alerted', actorId: player.id, payload: { shopId, 店员: '惊恐', 路人: '避让', 警卫: '警戒' } });
    this.events.push({ type: 'rob:cutscene', actorId: player.id, payload: { 节点: '开始', shopId } });
    this.日志('info', '抢劫开始', { 玩家: player.id, 商店: shopId, 通缉: player.wantedLevel, 警卫: 定义.警卫数 });
    return true;
  }

  private 抢劫阶段动作(player: 玩家状态, 请求: string): boolean {
    if (!player.alive || player.vehicleId) return false;
    const 现在 = this.时钟();
    const 原快照 = this.抢劫.快照(player.id, 现在);
    const 商店id = 原快照?.商店id ?? '';
    const 结果 = 请求 === 'cashier' ? this.抢劫.收银(player.id, player.position, 现在)
      : 请求 === 'hack' ? this.抢劫.监控(player.id, player.position, 现在)
      : 请求 === 'box' || 请求.startsWith('box:') ? this.抢劫.保险箱(player.id, player.position, 现在, 解析转盘值(请求))
      : 请求 === 'loot' ? this.抢劫.赃物(player.id, player.position, 现在)
      : 请求 === 'control' ? this.抢劫.控场(player.id, player.position, 现在)
      : null;
    if (!结果) return false;
    if (!结果.ok) {
      this.记录被拒动作(player, 商店id, 结果.原因, 现在);
      this.清理失败抢劫(player);
      return false;
    }
    if (结果.收入 > 0) {
      this.分层入账(player, 结果.收入, 'rob:loot');
      this.events.push({ type: 'economy:cashChanged', actorId: player.id, payload: { cash: player.cash, delta: 结果.收入, reason: 'rob:loot' } });
    }
    this.events.push({ type: 'rob:progress', actorId: player.id, payload: { 事件: 结果.事件, 阶段: 结果.阶段, 收入: 结果.收入 } });
    if (结果.事件 === '控场') {
      this.商店NPC.set(商店id, { 店员: '惊恐', 路人: '避让', 警卫: '警戒', 转态毫秒: 现在 + (结果.剩余毫秒 ?? 0) + 500 });
      this.events.push({ type: 'shop:calmed', actorId: player.id, payload: { shopId: 商店id, 人质: 结果.人质 ?? 0, 毫秒: 结果.剩余毫秒 ?? 0 } });
      this.日志('info', '控场生效', { 玩家: player.id, 商店: 商店id, 人质: 结果.人质 ?? 0, 毫秒: 结果.剩余毫秒 ?? 0 });
    }
    if (结果.阶段 === '保险箱' && 原快照?.阶段 !== '保险箱') this.推过场(player.id, '保险箱', 商店id);
    if (结果.事件 === '赃物到手') this.推过场(player.id, '逃亡', 商店id);
    if (结果.事件 === '收银完成' || 结果.事件 === '监控完成' || 结果.事件 === '保险箱完成' || 结果.事件 === '保险箱一阶') this.日志('info', '抢劫阶段推进', { 玩家: player.id, 商店: 商店id, 事件: 结果.事件, 阶段: 结果.阶段, 收入: 结果.收入 });
    this.自动推进任务(player);
    return true;
  }

  private 记录被拒动作(player: 玩家状态, 商店id: string, 原因: string, 现在: number): void {
    if (原因 !== '错过窗口' && 原因 !== '未击中' && 原因 !== '超速提交' && 原因 !== '节奏不符') return;
    const 后 = this.抢劫.快照(player.id, 现在);
    const 失误 = { 监控失误: 后?.监控失误 ?? 0, 保险箱失误: 后?.保险箱失误 ?? 0 };
    if (原因 === '错过窗口' || 原因 === '未击中') {
      this.events.push({ type: 'rob:miss', actorId: player.id, payload: { 原因, shopId: 商店id, ...失误 } });
      this.日志('warn', '抢劫失误', { 玩家: player.id, 商店: 商店id, 原因, ...失误 });
      return;
    }
    this.日志('warn', '抢劫输入被拒', { 玩家: player.id, 商店: 商店id, 原因 });
  }

  private 清理失败抢劫(player: 玩家状态): void {
    const 失败 = this.抢劫.取走失败(player.id);
    if (失败) this.失败收场(player, 失败.商店id, 失败.原因);
  }

  private 失败收场(player: 玩家状态, 商店id: string, 原因: string): void {
    this.日志('warn', '抢劫失败', { 玩家: player.id, 商店: 商店id, 原因 });
    this.events.push({ type: 'rob:failed', actorId: player.id, payload: { shopId: 商店id, reason: 原因 } });
    this.推过场(player.id, '失败', 商店id);
    if (商店id) {
      this.商店NPC.delete(商店id);
      this.店铺警卫.delete(商店id);
    }
  }

  private 推过场(玩家id: string, 节点: string, 商店id: string): void {
    this.events.push({ type: 'rob:cutscene', actorId: 玩家id, payload: { 节点, shopId: 商店id } });
  }

  private 在玩法中(id: string): boolean {
    return this.台球会话.has(id) || this.高尔夫会话.has(id) || this.竞速会话.has(id) || this.射击靶会话.has(id) || this.无人机会话.has(id) || this.钓鱼会话.has(id) || this.街机会话.has(id) || this.玩法.快照(id, this.时钟()) !== null;
  }

  private 玩法快照(id: string): Record<string, unknown> | null {
    const 现在 = this.时钟();
    const 台球 = this.台球会话.get(id);
    if (台球) return { 类型: '台球', 玩法id: '台球', 场地id: this.台球场地.get(id) ?? '', ...台球快照(台球, 现在) };
    const 高尔夫 = this.高尔夫会话.get(id);
    if (高尔夫) return { 类型: '高尔夫', 玩法id: 高尔夫.玩法id, 场地id: 高尔夫.场地id, ...高尔夫快照(高尔夫.局面, id) };
    const 竞速 = this.竞速会话.get(id);
    if (竞速) return { 类型: '竞速', 玩法id: '竞速', 场地id: 竞速.赛道.场地id, ...竞速快照(竞速.局面, 竞速.赛道, 现在, this.竞速排位(id, 竞速.赛道.id)) };
    const 射击靶 = this.射击靶会话.get(id);
    if (射击靶) return 射击靶快照(射击靶, 现在);
    const 无人机 = this.无人机会话.get(id);
    if (无人机) return 无人机快照(无人机, 现在);
    const 钓鱼 = this.钓鱼会话.get(id);
    if (钓鱼) return 钓鱼快照(钓鱼, 现在);
    const 街机 = this.街机会话.get(id);
    if (街机) return 街机快照(街机, 现在, this.玩家.get(id)?.玩法最高分['电子游戏'] ?? 0);
    return this.玩法.快照(id, 现在);
  }

  private 竞速排位(id: string, 赛道id: string) {
    const 表 = [...this.竞速会话.entries()]
      .filter(([, 项]) => 项.赛道.id === 赛道id)
      .map(([玩家id, 项]) => ({ 玩家id, 进度: 竞速进度米(项.局面, 项.赛道) }))
      .sort((甲, 乙) => 乙.进度 - 甲.进度);
    const 索引 = 表.findIndex(项 => 项.玩家id === id);
    if (索引 < 0 || 表.length < 2) return { ...单人排位, 参赛人数: Math.max(1, 表.length) };
    const 四舍五入 = (值: number) => Math.round(值 * 10) / 10;
    return {
      参赛人数: 表.length,
      名次: 索引 + 1,
      前车差距米: 索引 > 0 ? 四舍五入(表[索引 - 1].进度 - 表[索引].进度) : null,
      后车差距米: 索引 < 表.length - 1 ? 四舍五入(表[索引].进度 - 表[索引 + 1].进度) : null
    };
  }

  private 扣玩法费(player: 玩家状态, 场地: 玩法场地): void {
    if (场地.价格 <= 0) return;
    this.分层扣款(player, 场地.价格);
    this.events.push({ type: 'economy:cashChanged', actorId: player.id, payload: { cash: player.cash, delta: -场地.价格, reason: 'play:start' } });
  }

  private 开始玩法(player: 玩家状态, 参数: string): boolean {
    const 分段 = 参数.split('|');
    if (分段.length !== 2) return false;
    if (!Object.hasOwn(玩法定义表, 分段[0])) return false;
    const 定义 = 玩法定义表[分段[0] as 玩法编号];
    const [场地键, 路线] = 分段[1].split(':');
    const 场地 = 定义.场地.find(项 => 项.id === 场地键);
    if (!场地) return false;
    if (this.在玩法中(player.id)) return false;
    const 现在 = this.时钟();
    if (定义.id === '竞速') return this.开始竞速(player, 场地, 路线 ?? '', 现在);
    if (Math.hypot(player.position.x - 场地.x, player.position.z - 场地.z) > 8) return false;
    if (定义.id === '台球') {
      if (!this.可支付(player, 场地.价格)) return false;
      this.扣玩法费(player, 场地);
      const 模式: 台球模式 = 场地.id.startsWith('台球-对赌') ? '对赌' : '练习';
      const 对手 = [...this.玩家.values()].find(项 => 项.id !== player.id && Math.hypot(项.position.x - 场地.x, 项.position.z - 场地.z) <= 8)?.id ?? '电脑';
      this.台球会话.set(player.id, 建台球局面(模式, 对手, 现在));
      this.台球场地.set(player.id, 场地.id);
      this.台球最近.delete(player.id);
      this.events.push({ type: 'play:started', actorId: player.id, payload: { 玩法id: '台球', 场地id: 场地.id, 模式, 对手 } });
      return true;
    }
    if (定义.规则 === '高尔夫') {
      if (!this.可支付(player, 场地.价格)) return false;
      this.扣玩法费(player, 场地);
      const 玩法id = 定义.id as 高尔夫玩法;
      const 已有 = [...this.高尔夫会话.entries()].find(([其他id, 项]) => {
        if (其他id === player.id || 项.场地id !== 场地.id) return false;
        const 其他 = this.玩家.get(其他id);
        return Boolean(其他 && Math.hypot(其他.position.x - 场地.x, 其他.position.z - 场地.z) <= 8);
      });
      if (已有 && 加入高尔夫(已有[1].局面, player.id, 现在)) {
        this.高尔夫会话.set(player.id, 已有[1]);
        this.events.push({ type: 'play:started', actorId: player.id, payload: { 玩法id, 场地id: 场地.id, 加入: true } });
        return true;
      }
      const 球场id = 场地.id.replace(/^迷你高尔夫-/, '').replace(/^传统高尔夫-/, '');
      this.高尔夫会话.set(player.id, { 局面: 建高尔夫局面(球场id, player.id, 现在), 玩法id, 场地id: 场地.id });
      this.events.push({ type: 'play:started', actorId: player.id, payload: { 玩法id, 场地id: 场地.id, 加入: false } });
      return true;
    }
    if (定义.规则 === '钓鱼') {
      if (现在 < (this.钓鱼冷却.get(player.id) ?? 0)) return false;
      this.钓鱼会话.set(player.id, 建钓鱼会话(player.id, 场地.id, 现在, this.抽样));
      this.events.push({ type: 'play:started', actorId: player.id, payload: { 玩法id: '钓鱼', 场地id: 场地.id } });
      return true;
    }
    if (定义.规则 === '电子游戏街机') {
      if (现在 < (this.街机冷却.get(player.id) ?? 0)) return false;
      this.扣玩法费(player, 场地);
      this.街机会话.set(player.id, 建街机会话(player.id, 场地.id, 现在));
      this.街机输入表.set(player.id, { 移动: 0, 开火: false });
      this.events.push({ type: 'play:started', actorId: player.id, payload: { 玩法id: '电子游戏', 场地id: 场地.id, 波数: 街机总波数 } });
      return true;
    }
    if (定义.规则 === '无人机') {
      if (现在 < (this.无人机冷却.get(player.id) ?? 0)) return false;
      this.无人机会话.set(player.id, 建无人机会话(player.id, 场地.id, 场地, 现在, this.楼顶高度探测));
      this.无人机输入表.set(player.id, { 前: 0, 右: 0, 上: 0 });
      this.events.push({ type: 'play:started', actorId: player.id, payload: { 玩法id: '无人机', 场地id: 场地.id, 环数: 5 } });
      return true;
    }
    if (定义.规则 === '射击靶') {
      const 武器 = 武器表[player.weapon];
      if (武器.id === 'fists' || 武器.id === 'grenade') return false;
      if (现在 < (this.射击靶冷却.get(player.id) ?? 0)) return false;
      this.射击靶会话.set(player.id, 建射击靶会话(player.id, 场地.id, 场地, 现在));
      this.events.push({ type: 'play:started', actorId: player.id, payload: { 玩法id: '射击靶', 场地id: 场地.id, 靶位: 5 } });
      return true;
    }
    const 结果 = this.玩法.开始(player.id, 定义.id, 场地.id, player.position, 现在);
    if (!结果.ok) return false;
    if (结果.场地.价格 > 0) {
      if (!this.可支付(player, 结果.场地.价格)) {
        this.玩法.放弃(player.id, 现在);
        return false;
      }
      this.扣玩法费(player, 结果.场地);
    }
    this.events.push({ type: 'play:started', actorId: player.id, payload: { 玩法id: 结果.玩法.id, 场地id: 结果.场地.id } });
    return true;
  }

  private 取赛道(id: string): 赛道定义 | null {
    if (!this.赛道缓存) this.赛道缓存 = 建全部赛道({ 大道X: 东西道路X, 街道Z: 东西道路Z });
    return this.赛道缓存.find(项 => 项.id === id) ?? this.赛道缓存[0] ?? null;
  }

  private 开始竞速(player: 玩家状态, 场地: 玩法场地, 路线: string, 现在: number): boolean {
    const 赛道 = this.取赛道(路线 || '环城');
    if (!赛道) return false;
    if (赛道.场地id !== 场地.id) return false;
    const 开始状态: 竞速开始状态 = player.vehicleId ? (player.vehicleId === 'race-1' ? '驾驶竞速车' : '驾驶其他车') : '步行';
    const 开始检查 = 可开始竞速(赛道, player.position, 开始状态);
    if (!开始检查.ok) {
      if (开始检查.原因 !== '太远') return false;
      if (!this.在玩法场地旁(player, '竞速')) return false;
    }
    const 车 = this.车辆.get('race-1');
    if (车) {
      车.position = { x: 赛道.起点.x, y: 0, z: 赛道.起点.z };
      车.heading = 赛道.起点.朝向;
    } else {
      this.车辆.set('race-1', { id: 'race-1', kind: 'vehicle', position: { x: 赛道.起点.x, y: 0, z: 赛道.起点.z }, heading: 赛道.起点.朝向, variant: 'race', seats: 取载具座位数('race') });
    }
    if (player.vehicleId !== 'race-1') {
      player.position = { x: 赛道.起点.x, y: 0, z: 赛道.起点.z };
      if (!this.上车(player, 'race-1', 'driver', null)) return false;
    }
    this.竞速会话.set(player.id, { 局面: 建竞速局面(赛道, 现在), 赛道 });
    this.events.push({ type: 'play:started', actorId: player.id, payload: { 玩法id: '竞速', 场地id: 赛道.场地id, 赛道id: 赛道.id } });
    return true;
  }

  private 玩法动作(player: 玩家状态, 参数: number): boolean {
    if (this.台球会话.has(player.id) || this.高尔夫会话.has(player.id) || this.竞速会话.has(player.id) || this.射击靶会话.has(player.id) || this.无人机会话.has(player.id)) return false;
    if (this.钓鱼会话.has(player.id)) return this.钓鱼动作(player, 参数);
    if (this.街机会话.has(player.id)) return false;
    const 结果 = this.玩法.动作(player.id, 参数, this.时钟());
    if (!结果.ok) return false;
    this.events.push({ type: 'play:acted', actorId: player.id, payload: { 回合结果: 结果.回合结果, 得分: 结果.得分, 回合: 结果.回合, 方向: 结果.方向 } });
    return true;
  }

  private 街机操作(player: 玩家状态, 移动: number, 开火: boolean): boolean {
    const 会话 = this.街机会话.get(player.id);
    if (!会话 || !player.alive) return false;
    if (!Number.isFinite(移动) || 移动 < -1 || 移动 > 1) return false;
    const 输入 = this.街机输入表.get(player.id);
    if (!输入) return false;
    输入.移动 = 移动;
    输入.开火 = 开火;
    return true;
  }

  private 结算街机(player: 玩家状态, 放弃: boolean): boolean {
    const 会话 = this.街机会话.get(player.id);
    if (!会话) return false;
    this.街机会话.delete(player.id);
    this.街机输入表.delete(player.id);
    const 现在 = this.时钟();
    if (放弃) {
      this.街机冷却.set(player.id, 现在 + 60 * 1000);
      this.events.push({ type: 'play:aborted', actorId: player.id, payload: { 玩法id: '电子游戏', 场地id: 会话.场地id } });
      return true;
    }
    const 定义 = 玩法定义表.电子游戏;
    const 结算 = 街机结算(会话, 现在);
    this.街机冷却.set(player.id, 现在 + 定义.冷却毫秒);
    const 专注 = 结算.通关 ? 定义.专注上限 : Math.min(定义.专注上限, Math.floor(结算.击落数 / 3));
    player.专注值 = Math.min(专注值上限, player.专注值 + 专注);
    this.记场次(player, '电子游戏', 结算.得分);
    const 挑战 = this.结算挑战与金牌(player, { 玩法id: '电子游戏', 胜利: 结算.通关, 得分: 结算.得分 }, 结算.得分);
    this.events.push({
      type: 'play:finished',
      actorId: player.id,
      payload: {
        玩法id: '电子游戏', 得分: 结算.得分, 击落数: 结算.击落数, 波次: 结算.波次, 总波数: 街机总波数,
        完成: 结算.通关, 胜利: 结算.通关, 结果: 结算.结果, 用时毫秒: 结算.用时毫秒, 剩余命: 结算.剩余命, 专注,
        挑战现金: 挑战.现金, 挑战专注: 挑战.专注
      }
    });
    this.记录任务动作(player, '小游戏', { 玩法id: '电子游戏' });
    return true;
  }

  private 玩法放置(player: 玩家状态, x: number, z: number): boolean {
    const 台球 = this.台球会话.get(player.id);
    if (台球) {
      if (!放置白球(台球, x, z)) return false;
      this.events.push({ type: 'play:placed', actorId: player.id, payload: { 玩法id: '台球', x, z } });
      return true;
    }
    const 高尔夫 = this.高尔夫会话.get(player.id);
    if (高尔夫) {
      if (!放置高尔夫球(高尔夫.局面, player.id, x, z)) return false;
      this.events.push({ type: 'play:placed', actorId: player.id, payload: { 玩法id: 高尔夫.玩法id, x, z } });
      return true;
    }
    return false;
  }

  private 玩法击球(player: 玩家状态, 角度: number, 力度: number, 杆种文本: string): boolean {
    if (!Number.isFinite(角度) || !Number.isFinite(力度)) return false;
    const 现在 = this.时钟();
    const 台球 = this.台球会话.get(player.id);
    if (台球) {
      if (!可击球(台球, 现在)) return false;
      const 开球杆 = 台球.开球;
      const 结果 = 击球(台球, 角度, 力度, 现在);
      if (!结果) return false;
      this.台球最近.set(player.id, { 白球碰库次数: 结果.白球碰库次数, 本杆落袋数: 结果.落袋.length, 开球: 开球杆, 八号落袋: 结果.落袋.some(项 => 项.号 === 8) });
      this.events.push({ type: 'play:shot', actorId: player.id, payload: { 玩法id: '台球', ...结果 } });
      if (结果.结束) this.结算台球(player, false);
      return true;
    }
    const 高尔夫 = this.高尔夫会话.get(player.id);
    if (高尔夫) {
      if (!当前可击球(高尔夫.局面, player.id)) return false;
      const 合法杆 = ['木杆', '铁杆', '挖起杆', '推杆'];
      if (杆种文本 && !合法杆.includes(杆种文本)) return false;
      const 杆 = (杆种文本 || '铁杆') as 杆种;
      const 结果 = 高尔夫击球(高尔夫.局面, player.id, 角度, 力度, 杆, undefined, 洞内风(高尔夫.局面).向量);
      if (!结果) return false;
      this.events.push({ type: 'play:shot', actorId: player.id, payload: { 玩法id: 高尔夫.玩法id, ...结果 } });
      if (结果.整局结束) this.结算高尔夫(player, false);
      return true;
    }
    return false;
  }

  private 当日记录(playerId: string): { 日期: string; 台球场地: string[]; 台球中断: boolean; 高尔夫球场: string[] } {
    const 日期 = new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
    const 已有 = this.当日玩法.get(playerId);
    if (已有 && 已有.日期 === 日期) return 已有;
    const 新 = { 日期, 台球场地: [] as string[], 台球中断: false, 高尔夫球场: [] as string[] };
    this.当日玩法.set(playerId, 新);
    return 新;
  }

  private 结算挑战与金牌(player: 玩家状态, 输入: Partial<挑战判定输入>, 金牌数值: number | null): { 现金: number; 专注: number; 金牌: boolean } {
    const 玩法id = 输入.玩法id as 挑战玩法id | undefined;
    if (!玩法id) return { 现金: 0, 专注: 0, 金牌: false };
    const 完整: 挑战判定输入 = {
      玩法id, 场地id: '', 胜利: false, 得分: 0, 杆数: 0, 杆差: null, 用时毫秒: 0, 每洞杆数: [], 最佳圈毫秒: null, 圈数: 0,
      白球碰库次数: 0, 本杆落袋数: 0, 开球: false, 八号落袋: false, 台球当日场地: [], 台球当日中断: false, 高尔夫当日球场: [], 钓鱼图鉴: [...player.钓鱼图鉴],
      ...输入
    };
    const 结算 = 结算挑战(完整, player.挑战状态);
    let 金牌 = false;
    if (金牌数值 !== null && Number.isFinite(金牌数值)) {
      const 结果 = 结算金牌(player.挑战状态, 玩法id, 金牌数值);
      金牌 = 结果.新金牌;
      if (金牌) player.玩法金牌[玩法id] = (player.玩法金牌[玩法id] ?? 0) + 1;
    }
    if (结算.新完成.length) this.events.push({ type: 'challenge:completed', actorId: player.id, payload: { 完成: 结算.新完成.map(项 => 项.id) } });
    if (金牌) this.events.push({ type: 'gold:earned', actorId: player.id, payload: { 玩法id } });
    return { 现金: 结算.奖励.现金, 专注: 结算.奖励.专注, 金牌 };
  }

  private 记场次(player: 玩家状态, 玩法id: 玩法编号, 得分: number): void {
    player.玩法场次[玩法id] = (player.玩法场次[玩法id] ?? 0) + 1;
    player.玩法最高分[玩法id] = Math.max(player.玩法最高分[玩法id] ?? 0, 得分);
  }

  private 射击靶射击(player: 玩家状态, 俯仰: number): boolean {
    const 会话 = this.射击靶会话.get(player.id);
    if (!会话) return false;
    const 武器 = 武器表[player.weapon];
    if (武器.id === 'fists' || 武器.id === 'grenade' || !player.alive) return false;
    const 现在 = this.时钟();
    const 中心 = 靶场中心(会话);
    if (!Number.isFinite(俯仰) || Math.abs(俯仰) > 1.2) return false;
    if (Math.hypot(player.position.x - 中心.x, player.position.z - 中心.z) > 30) return false;
    if (!this.武器.开火(player, 现在, false, this.events)) return false;
    const 种子 = [...player.id].reduce((和, 字) => (和 * 31 + 字.codePointAt(0)!) >>> 0, 7);
    const 结果 = 射击靶开火(会话, { x: player.position.x, y: player.position.y + 1.6, z: player.position.z }, 中心, player.heading, 俯仰, 射击间隔(武器) * 1000, 种子, 武器.spreadDeg, 现在);
    if (!结果.ok) return false;
    this.events.push({
      type: 'play:shot',
      actorId: player.id,
      payload: { 玩法id: '射击靶', 靶纸id: 结果.靶纸id, 环数: 结果.环数, u: 结果.u, v: 结果.v, 得分: 结果.得分, 命中数: 结果.命中数, 回合: 结果.回合, 剩余发数: 结果.剩余发数 }
    });
    if (结果.剩余发数 <= 0) this.结算射击靶(player, false);
    return true;
  }

  private 结算无人机(player: 玩家状态, 放弃: boolean): boolean {
    const 会话 = this.无人机会话.get(player.id);
    if (!会话) return false;
    this.无人机会话.delete(player.id);
    this.无人机输入表.delete(player.id);
    const 现在 = this.时钟();
    if (放弃) {
      this.无人机冷却.set(player.id, 现在 + 60 * 1000);
      this.events.push({ type: 'play:aborted', actorId: player.id, payload: { 玩法id: '无人机', 场地id: 会话.场地id } });
      return true;
    }
    const 定义 = 玩法定义表.无人机;
    const 结算 = 无人机结算(会话, 现在);
    this.无人机冷却.set(player.id, 现在 + 定义.冷却毫秒);
    const 得分 = 结算.失控 ? 0 : 结算.环数;
    const 胜利 = !结算.失控 && 结算.环数 >= 无人机胜利环数;
    const 专注 = Math.min(定义.专注上限, 得分);
    player.专注值 = Math.min(专注值上限, player.专注值 + 专注);
    this.记场次(player, '无人机', 得分);
    const 挑战 = this.结算挑战与金牌(player, { 玩法id: '无人机', 胜利, 得分 }, 得分);
    this.events.push({
      type: 'play:finished',
      actorId: player.id,
      payload: {
        玩法id: '无人机', 得分, 环数: 结算.环数, 总环数: 结算.总环数, 完成: 结算.完成,
        胜利, 用时毫秒: 结算.用时毫秒, 失控: 结算.失控, 专注,
        挑战现金: 挑战.现金, 挑战专注: 挑战.专注
      }
    });
    this.记录任务动作(player, '小游戏', { 玩法id: '无人机' });
    return true;
  }

  private 结算射击靶(player: 玩家状态, 放弃: boolean): boolean {
    const 会话 = this.射击靶会话.get(player.id);
    if (!会话) return false;
    this.射击靶会话.delete(player.id);
    const 现在 = this.时钟();
    if (放弃) {
      this.射击靶冷却.set(player.id, 现在 + 60 * 1000);
      this.events.push({ type: 'play:aborted', actorId: player.id, payload: { 玩法id: '射击靶', 场地id: 会话.场地id } });
      return true;
    }
    const 定义 = 玩法定义表.射击靶;
    const 结算 = 射击靶结算(会话, 现在);
    this.射击靶冷却.set(player.id, 现在 + 定义.冷却毫秒);
    const 专注 = Math.min(定义.专注上限, 结算.命中数);
    player.专注值 = Math.min(专注值上限, player.专注值 + 专注);
    this.记场次(player, '射击靶', 结算.得分);
    const 挑战 = this.结算挑战与金牌(player, { 玩法id: '射击靶', 胜利: 结算.胜利, 得分: 结算.得分 }, 结算.得分);
    this.events.push({
      type: 'play:finished',
      actorId: player.id,
      payload: {
        玩法id: '射击靶', 得分: 结算.得分, 命中数: 结算.命中数, 发射数: 结算.发射数, 胜利: 结算.胜利,
        用时毫秒: 结算.用时毫秒, 专注, 挑战现金: 挑战.现金, 挑战专注: 挑战.专注
      }
    });
    this.记录任务动作(player, '小游戏', { 玩法id: '射击靶' });
    return true;
  }

  private 钓鱼动作(player: 玩家状态, 力度: number): boolean {
    const 会话 = this.钓鱼会话.get(player.id);
    if (!会话) return false;
    const 现在 = this.时钟();
    const 结果 = 钓鱼脉冲(会话, 力度, 现在, this.抽样);
    if (!结果.ok) return false;
    this.events.push({ type: 'play:acted', actorId: player.id, payload: { 玩法id: '钓鱼', 阶段: 结果.阶段, 张力: 结果.张力, 距离: 结果.距离, 结果: 结果.结果 } });
    if (结果.阶段 === '结束') this.结算钓鱼(player, false);
    return true;
  }

  private 结算钓鱼(player: 玩家状态, 放弃: boolean): boolean {
    const 会话 = this.钓鱼会话.get(player.id);
    if (!会话) return false;
    this.钓鱼会话.delete(player.id);
    const 现在 = this.时钟();
    if (放弃) {
      this.钓鱼冷却.set(player.id, 现在 + 60 * 1000);
      this.events.push({ type: 'play:aborted', actorId: player.id, payload: { 玩法id: '钓鱼', 场地id: 会话.场地id } });
      return true;
    }
    const 定义 = 玩法定义表.钓鱼;
    const 结算 = 钓鱼结算(会话, 现在);
    this.钓鱼冷却.set(player.id, 现在 + 定义.冷却毫秒);
    const 钓获 = 结算.结果 === '钓获' && 结算.鱼种 !== null;
    const 得分 = 钓获 ? 1 : 0;
    if (钓获) {
      if (!player.钓鱼图鉴.includes(结算.鱼种!.id)) player.钓鱼图鉴.push(结算.鱼种!.id);
      const 加入 = 加入物品(player.物品栏, 结算.鱼种!.id, 1);
      if (加入.ok) {
        player.物品栏 = 加入.栏;
        this.events.push({ type: 'item:changed', actorId: player.id, payload: { 变化: 加入.变化 } });
      }
    }
    const 专注 = 钓获 ? 定义.专注上限 : 0;
    player.专注值 = Math.min(专注值上限, player.专注值 + 专注);
    this.记场次(player, '钓鱼', 得分);
    const 挑战 = this.结算挑战与金牌(player, { 玩法id: '钓鱼', 胜利: 钓获, 得分, 钓鱼图鉴: [...player.钓鱼图鉴] }, 钓获 ? player.钓鱼图鉴.length : 0);
    this.events.push({
      type: 'play:finished',
      actorId: player.id,
      payload: {
        玩法id: '钓鱼', 得分, 结果: 结算.结果 ?? '脱钩',
        鱼种: 结算.鱼种 ? { id: 结算.鱼种.id, 名称key: 结算.鱼种.名称key, 体重克: 结算.体重克, 稀有: 结算.鱼种.稀有 } : null,
        图鉴数: player.钓鱼图鉴.length, 用时毫秒: 结算.用时毫秒, 专注,
        挑战现金: 挑战.现金, 挑战专注: 挑战.专注
      }
    });
    this.记录任务动作(player, '小游戏', { 玩法id: '钓鱼' });
    return true;
  }

  private 结算玩法(player: 玩家状态): boolean {
    if (this.街机会话.has(player.id)) return this.结算街机(player, false);
    if (this.钓鱼会话.has(player.id)) return this.结算钓鱼(player, false);
    if (this.无人机会话.has(player.id)) return this.结算无人机(player, false);
    if (this.射击靶会话.has(player.id)) return this.结算射击靶(player, false);
    if (this.台球会话.has(player.id)) return this.结算台球(player, false);
    if (this.高尔夫会话.has(player.id)) return this.结算高尔夫(player, false);
    if (this.竞速会话.has(player.id)) return this.结算竞速(player, false);
    const 结果 = this.玩法.结算(player.id, this.时钟());
    if (!结果.ok) return false;
    if (结果.现金 > 0) this.分层入账(player, 结果.现金, 'play:reward');
    player.专注值 = Math.min(专注值上限, player.专注值 + 结果.专注);
    this.记场次(player, 结果.玩法id, 结果.得分);
    const 挑战 = this.结算挑战与金牌(player, { 玩法id: 结果.玩法id as 挑战玩法id, 胜利: 结果.胜利, 得分: 结果.得分, 钓鱼图鉴: [...player.钓鱼图鉴] }, 结果.得分);
    this.events.push({ type: 'play:finished', actorId: player.id, payload: { ...结果, 挑战现金: 挑战.现金, 挑战专注: 挑战.专注 } });
    this.记录任务动作(player, '小游戏', { 玩法id: 结果.玩法id });
    return true;
  }

  private 结算台球(player: 玩家状态, 放弃: boolean): boolean {
    const 局面 = this.台球会话.get(player.id);
    if (!局面) return false;
    const 场地id = this.台球场地.get(player.id) ?? '';
    const 定义 = 玩法定义表.台球;
    const 最近 = this.台球最近.get(player.id) ?? null;
    this.台球会话.delete(player.id);
    this.台球场地.delete(player.id);
    this.台球最近.delete(player.id);
    const 结束 = 台球结束(局面);
    const 当日 = this.当日记录(player.id);
    if (!结束 || 放弃) {
      if (局面.模式 === '对赌' && !当日.台球场地.includes(场地id)) 当日.台球场地.push(场地id);
      if (局面.模式 === '对赌') 当日.台球中断 = true;
      this.events.push({ type: 'play:aborted', actorId: player.id, payload: { 玩法id: '台球', 场地id } });
      return true;
    }
    const 胜利 = 结束 === '我方胜';
    const 得分 = 局面.我方进球;
    const 现金 = 局面.模式 === '对赌' && 胜利 ? 定义.现金上限 : 0;
    const 专注 = Math.min(定义.专注上限, 得分);
    if (现金 > 0) this.分层入账(player, 现金, 'play:reward');
    player.专注值 = Math.min(专注值上限, player.专注值 + 专注);
    this.记场次(player, '台球', 得分);
    if (局面.模式 === '对赌') {
      if (胜利 && !当日.台球场地.includes(场地id)) 当日.台球场地.push(场地id);
      if (!胜利) 当日.台球中断 = true;
    }
    const 挑战 = this.结算挑战与金牌(player, {
      玩法id: '台球', 场地id, 胜利, 得分,
      白球碰库次数: 最近?.白球碰库次数 ?? 0, 本杆落袋数: 最近?.本杆落袋数 ?? 0,
      开球: 最近?.开球 ?? false, 八号落袋: 最近?.八号落袋 ?? false,
      台球当日场地: [...当日.台球场地], 台球当日中断: 当日.台球中断
    }, 当日.台球场地.length);
    this.events.push({ type: 'play:finished', actorId: player.id, payload: { 玩法id: '台球', 场地id, 得分, 胜利, 现金, 专注, 金牌: 挑战.金牌, 挑战现金: 挑战.现金 } });
    this.记录任务动作(player, '小游戏', { 玩法id: '台球' });
    return true;
  }

  private 结算高尔夫(player: 玩家状态, 放弃: boolean): boolean {
    const 会话 = this.高尔夫会话.get(player.id);
    if (!会话) return false;
    const { 局面, 玩法id, 场地id } = 会话;
    const 现在 = this.时钟();
    if (放弃 || 局面.状态 !== '进行中') 退出高尔夫(局面, player.id);
    if (高尔夫结束(局面) === null) {
      this.高尔夫会话.delete(player.id);
      this.events.push({ type: 'play:aborted', actorId: player.id, payload: { 玩法id, 场地id } });
      return true;
    }
    const 胜者 = 高尔夫胜者(局面);
    const 球场 = 建球场(局面.球场id);
    const 标准杆合计 = 球场.标准杆合计;
    const 用时毫秒 = Math.max(0, 现在 - 局面.开始毫秒);
    let 已结算 = false;
    for (const [玩家id, 项] of [...this.高尔夫会话]) {
      if (项.局面 !== 局面) continue;
      this.高尔夫会话.delete(玩家id);
      if (玩家id === player.id) 已结算 = true;
      const 目标玩家 = this.玩家.get(玩家id);
      if (!目标玩家) continue;
      const 参赛者 = 局面.参赛者.find(项2 => 项2.玩家id === 玩家id);
      if (!参赛者) continue;
      const 杆数 = 参赛者.总杆数;
      const 杆差 = 杆数 - 标准杆合计;
      const 胜利 = 胜者 === 玩家id;
      const 专注 = 玩法id === '迷你高尔夫' ? Math.min(6, Math.max(0, -杆差)) : Math.min(9, 局面.洞序 + 1);
      const 价格 = 玩法定义表[玩法id].场地.find(项2 => 项2.id === 场地id)?.价格 ?? 0;
      const 现金 = 胜利 ? 价格 : 0;
      if (现金 > 0) this.分层入账(目标玩家, 现金, 'play:reward');
      目标玩家.专注值 = Math.min(专注值上限, 目标玩家.专注值 + 专注);
      this.记场次(目标玩家, 玩法id, 玩法id === '迷你高尔夫' ? Math.max(0, -杆差) : 杆数);
      const 当日 = this.当日记录(玩家id);
      if (杆差 <= 0 && !当日.高尔夫球场.includes(球场.id)) 当日.高尔夫球场.push(球场.id);
      const 挑战 = this.结算挑战与金牌(目标玩家, {
        玩法id, 场地id: 球场.id, 胜利, 杆数, 杆差, 用时毫秒, 每洞杆数: [...参赛者.每洞杆数],
        高尔夫当日球场: [...当日.高尔夫球场]
      }, 杆差);
      this.events.push({ type: 'play:finished', actorId: 玩家id, payload: { 玩法id, 场地id: 球场.id, 杆数, 杆差, 胜利, 现金, 专注, 金牌: 挑战.金牌, 挑战现金: 挑战.现金, 用时毫秒 } });
      this.记录任务动作(目标玩家, '小游戏', { 玩法id });
    }
    return 已结算;
  }

  private 结算竞速(player: 玩家状态, 放弃: boolean): boolean {
    const 会话 = this.竞速会话.get(player.id);
    if (!会话) return false;
    const { 局面, 赛道 } = 会话;
    const 现在 = this.时钟();
    const 结算 = 放弃 || 局面.状态 !== '已结束' ? 中止竞速(局面, 赛道, 现在) : 竞速结算(局面, 赛道, 现在);
    this.竞速会话.delete(player.id);
    const 完成圈数 = 结算.完成圈数;
    const 最佳 = 结算.最佳圈毫秒;
    if (最佳 !== null) {
      const 已有 = player.竞速最佳圈速[赛道.id];
      if (已有 === undefined || 最佳 < 已有) player.竞速最佳圈速[赛道.id] = 最佳;
    }
    this.记场次(player, '竞速', 完成圈数);
    const 专注 = Math.min(2, 完成圈数);
    player.专注值 = Math.min(专注值上限, player.专注值 + 专注);
    const 挑战 = this.结算挑战与金牌(player, {
      玩法id: '竞速', 场地id: 赛道.场地id, 胜利: 结算.完赛, 得分: 完成圈数,
      最佳圈毫秒: 最佳, 圈数: 完成圈数
    }, 最佳);
    this.events.push({ type: 'play:finished', actorId: player.id, payload: { 玩法id: '竞速', 场地id: 赛道.场地id, ...结算, 专注, 金牌: 挑战.金牌, 挑战现金: 挑战.现金 } });
    this.记录任务动作(player, '小游戏', { 玩法id: '竞速', 完赛: 结算.完赛, 名次: 结算.完赛 ? 1 : null });
    return true;
  }

  private 放弃玩法(player: 玩家状态): boolean {
    if (this.街机会话.has(player.id)) return this.结算街机(player, true);
    if (this.钓鱼会话.has(player.id)) return this.结算钓鱼(player, true);
    if (this.无人机会话.has(player.id)) return this.结算无人机(player, true);
    if (this.射击靶会话.has(player.id)) return this.结算射击靶(player, true);
    if (this.台球会话.has(player.id)) return this.结算台球(player, true);
    if (this.高尔夫会话.has(player.id)) return this.结算高尔夫(player, true);
    if (this.竞速会话.has(player.id)) return this.结算竞速(player, true);
    const 结果 = this.玩法.放弃(player.id, this.时钟());
    if (结果) this.events.push({ type: 'play:aborted', actorId: player.id });
    return 结果;
  }

  private 清理玩法会话(player: 玩家状态, 原因: '离开' | '死亡' | '上车' | '传送'): void {
    if (this.台球会话.delete(player.id)) {
      this.台球场地.delete(player.id);
      this.台球最近.delete(player.id);
      this.events.push({ type: 'play:aborted', actorId: player.id, payload: { 玩法id: '台球', 原因 } });
    }
    const 高尔夫 = this.高尔夫会话.get(player.id);
    if (高尔夫) {
      退出高尔夫(高尔夫.局面, player.id);
      this.高尔夫会话.delete(player.id);
      this.events.push({ type: 'play:aborted', actorId: player.id, payload: { 玩法id: 高尔夫.玩法id, 原因 } });
    }
    const 竞速 = this.竞速会话.get(player.id);
    if (竞速) {
      中止竞速(竞速.局面, 竞速.赛道, this.时钟());
      this.竞速会话.delete(player.id);
      this.events.push({ type: 'play:aborted', actorId: player.id, payload: { 玩法id: '竞速', 原因 } });
    }
    const 射击靶 = this.射击靶会话.get(player.id);
    if (射击靶) {
      this.射击靶会话.delete(player.id);
      this.events.push({ type: 'play:aborted', actorId: player.id, payload: { 玩法id: '射击靶', 场地id: 射击靶.场地id, 原因 } });
    }
    const 无人机 = this.无人机会话.get(player.id);
    if (无人机) {
      this.无人机会话.delete(player.id);
      this.无人机输入表.delete(player.id);
      this.events.push({ type: 'play:aborted', actorId: player.id, payload: { 玩法id: '无人机', 场地id: 无人机.场地id, 原因 } });
    }
    const 钓鱼 = this.钓鱼会话.get(player.id);
    if (钓鱼) {
      this.钓鱼会话.delete(player.id);
      this.events.push({ type: 'play:aborted', actorId: player.id, payload: { 玩法id: '钓鱼', 场地id: 钓鱼.场地id, 原因 } });
    }
    const 街机 = this.街机会话.get(player.id);
    if (街机) {
      this.街机会话.delete(player.id);
      this.街机输入表.delete(player.id);
      this.events.push({ type: 'play:aborted', actorId: player.id, payload: { 玩法id: '电子游戏', 场地id: 街机.场地id, 原因 } });
    }
  }

  private 推进玩法会话(): void {
    const 现在 = this.时钟();
    for (const [id, 会话] of [...this.街机会话]) {
      const player = this.玩家.get(id);
      if (!player) { this.街机会话.delete(id); this.街机输入表.delete(id); continue; }
      街机推进(会话, this.街机输入表.get(id) ?? { 移动: 0, 开火: false }, 模拟步长, 现在, this.抽样);
      if (会话.阶段 !== '结束' && 现在 - 会话.开始毫秒 < 街机时限毫秒) continue;
      this.结算街机(player, false);
    }
    for (const [id, 会话] of [...this.钓鱼会话]) {
      const player = this.玩家.get(id);
      钓鱼推进(会话, 现在);
      const 超时 = 现在 - 会话.开始毫秒 >= 钓鱼时限毫秒;
      if (会话.阶段 !== '结束' && !超时) continue;
      if (!player) { this.钓鱼会话.delete(id); continue; }
      this.结算钓鱼(player, false);
    }
    for (const [id, 会话] of [...this.无人机会话]) {
      const player = this.玩家.get(id);
      const 输入 = this.无人机输入表.get(id) ?? { 前: 0, 右: 0, 上: 0 };
      推进无人机(会话, 输入, 模拟步长, 现在);
      判定撞楼(会话, this.楼顶高度探测);
      const 超出时限 = 现在 - 会话.开始毫秒 >= 无人机时限毫秒;
      if (!会话.失控 && !超出时限 && 会话.已穿.length < 会话.环表.length) continue;
      if (!player) { this.无人机会话.delete(id); this.无人机输入表.delete(id); continue; }
      this.结算无人机(player, false);
    }
    for (const [id, 会话] of [...this.射击靶会话]) {
      if (现在 - 会话.开始毫秒 < 射击靶时限毫秒) continue;
      const player = this.玩家.get(id);
      this.射击靶会话.delete(id);
      if (!player) continue;
      const 结算 = 射击靶结算(会话, 现在);
      this.射击靶冷却.set(id, 现在 + 玩法定义表.射击靶.冷却毫秒);
      this.记场次(player, '射击靶', 结算.得分);
      const 挑战 = this.结算挑战与金牌(player, { 玩法id: '射击靶', 胜利: 结算.胜利, 得分: 结算.得分 }, 结算.得分);
      this.events.push({ type: 'play:finished', actorId: id, payload: { 玩法id: '射击靶', 得分: 结算.得分, 命中数: 结算.命中数, 发射数: 结算.发射数, 胜利: 结算.胜利, 用时毫秒: 结算.用时毫秒, 超时: true, 挑战现金: 挑战.现金, 挑战专注: 挑战.专注 } });
    }
    for (const [id, 局面] of [...this.台球会话]) {
      const player = this.玩家.get(id);
      if (!player?.alive) {
        this.清理玩法会话(player ?? ({ id } as 玩家状态), '死亡');
        continue;
      }
      const 事件 = 推进台球(局面, 现在, Math.random);
      if (!事件) continue;
      if (事件.类型 === '电脑击球') {
        this.events.push({ type: 'play:shot', actorId: id, payload: { 玩法id: '台球', ...事件.结果 } });
        if (事件.结果.结束) this.结算台球(player, false);
      } else {
        this.events.push({ type: 'play:timeout', actorId: id, payload: { 玩法id: '台球', 违例: 事件.违例, 下一位: 事件.下一位, 结束: Boolean(事件.结束) } });
        if (事件.结束) this.结算台球(player, false);
      }
    }
    const 已推 = new Set<高尔夫局面>();
    for (const [, 会话] of [...this.高尔夫会话]) {
      if (已推.has(会话.局面)) continue;
      已推.add(会话.局面);
      const 事件 = 推进高尔夫(会话.局面, 现在);
      if (!事件) continue;
      for (const [玩家id, 项] of [...this.高尔夫会话]) {
        if (项.局面 !== 会话.局面) continue;
        this.events.push({ type: 'play:timeout', actorId: 玩家id, payload: { 玩法id: 项.玩法id, 结束原因: 事件.结束原因 } });
        const 目标玩家 = this.玩家.get(玩家id);
        if (目标玩家) this.结算高尔夫(目标玩家, true);
      }
    }
    for (const [id, 会话] of [...this.竞速会话]) {
      const player = this.玩家.get(id);
      const 车 = player?.vehicleId ? this.车辆.get(player.vehicleId) : null;
      if (!player?.alive || !车) {
        if (player) this.结算竞速(player, true);
        else this.竞速会话.delete(id);
        continue;
      }
      const 竞速事件 = 推进竞速(会话.局面, 会话.赛道, 现在, 车.position);
      if (!竞速事件) continue;
      if (竞速事件.类型 === '完赛' || 竞速事件.类型 === '超时') {
        this.结算竞速(player, false);
        continue;
      }
      if (竞速事件.类型 === '拒绝' || 竞速事件.类型 === '违规') {
        this.events.push({ type: 竞速事件.类型 === '拒绝' ? 'play:rejected' : 'play:violation', actorId: id, payload: { 玩法id: '竞速', 原因: 竞速事件.原因 } });
        continue;
      }
      this.events.push({ type: 'play:progress', actorId: id, payload: { 玩法id: '竞速', ...竞速事件 } });
    }
  }

  private 收集(player: 玩家状态, 条目id: string): boolean {
    const 条目 = 收藏注册表.find(项 => 项.id === 条目id);
    if (!条目 || player.收藏条目.includes(条目id)) return false;
    if (Math.hypot(player.position.x - 条目.x, player.position.z - 条目.z) > 5) return false;
    const 收集结果 = this.收藏.收集(player.id, 条目id, player.position, this.时钟());
    if (收集结果 !== '已收集') return false;
    const 结算 = this.收藏.结算(player.id, 条目id);
    if (!结算.ok) return false;
    this.分层入账(player, 结算.cash, 'collection:reward');
    player.专注值 = Math.min(专注值上限, player.专注值 + 结算.focus);
    if (!player.收藏条目.includes(条目id)) player.收藏条目.push(条目id);
    this.events.push({ type: 'collection:found', actorId: player.id, payload: { 条目id, focus: 结算.focus, cash: 结算.cash, count: player.收藏条目.length } });
    this.记录任务动作(player, '拾取');
    return true;
  }

  private 新建街面路权(现在: number): 街面路权状态 {
    return { 持续秒: 0, 等级: 0, 已报警: false, 碰撞: false, 上次观察: 现在, 上次报警: Number.NEGATIVE_INFINITY, 上报等级: 0, 上报时刻: Number.NEGATIVE_INFINITY, 广播等级: 0, 上次广播: 现在 };
  }

  private 取玩家车道矩形(位置: 向量, 半宽米: number = 街面叙事参数.路权.服务端车道半宽米): 车道矩形 | null {
    const 半宽 = 半宽米;
    const 半长 = 街面叙事参数.路权.服务端车道半长米;
    let 最佳 = Infinity;
    let 车道: 车道矩形 | null = null;
    for (const 线 of 东西道路Z) {
      const 距离 = Math.abs(位置.z - 线);
      if (距离 >= 半宽 || 距离 >= 最佳) continue;
      最佳 = 距离;
      车道 = { 中心x: 位置.x, 中心z: 线, 方向x: 1, 方向z: 0, 半宽米: 半宽, 半长米: 半长 };
    }
    for (const 线 of 东西道路X) {
      const 距离 = Math.abs(位置.x - 线);
      if (距离 >= 半宽 || 距离 >= 最佳) continue;
      最佳 = 距离;
      车道 = { 中心x: 线, 中心z: 位置.z, 方向x: 0, 方向z: 1, 半宽米: 半宽, 半长米: 半长 };
    }
    return 车道;
  }

  private 推进街面观察(): void {
    const 现在 = this.时钟();
    for (const 玩家 of [...this.玩家.values()]) {
      const 旧 = this.街面路权.get(玩家.id);
      if (!玩家.alive || 玩家.室内 || 玩家.vehicleId) {
        if (旧) this.街面路权.delete(玩家.id);
        continue;
      }
      const 车道 = this.取玩家车道矩形(玩家.position);
      const 投影 = 车道投影(车道, 玩家.position.x, 玩家.position.z);
      const 状态 = 旧 ?? this.新建街面路权(现在);
      const 经过秒 = Math.min(1, Math.max(0, (现在 - 状态.上次观察) / 1000));
      const 速度 = this.街面位移速度.get(玩家.id) ?? 玩家.移动速度;
      let 剩余 = 经过秒;
      let 持续秒 = 状态.持续秒;
      while (剩余 > 1e-6) {
        const 步 = Math.min(0.1, 剩余);
        持续秒 = 推进占道秒(持续秒, 投影.在内, 速度, 步);
        剩余 -= 步;
      }
      const 结论 = 路权评估({
        目标: { x: 玩家.position.x, z: 玩家.position.z, 速度米每秒: 玩家.移动速度 },
        车道,
        持续秒,
        碰撞: 状态.碰撞
      });
      const 上报有效 = 现在 - 状态.上报时刻 <= 街面叙事参数.路权.观察上报有效期秒 * 1000;
      const 上报等级 = 上报有效 ? 状态.上报等级 : 0;
      const 有效等级 = Math.max(结论.等级, 上报等级);
      if (有效等级 !== 状态.等级) {
        this.日志('info', '街面路权等级变化', { 玩家: 玩家.id, 等级: 有效等级, 原等级: 状态.等级, 持续秒: Math.round(持续秒), 来源: 上报等级 > 结论.等级 ? '客户端上报' : '服务端判定' });
      }
      状态.持续秒 = Math.max(持续秒, 上报等级 > 结论.等级 ? 状态.持续秒 : 持续秒);
      状态.等级 = 有效等级;
      状态.上次观察 = 现在;
      this.街面路权.set(玩家.id, 状态);
      const 变化 = 有效等级 !== 状态.广播等级;
      const 心跳 = !变化 && 有效等级 >= 1 && 现在 - 状态.上次广播 >= 街面叙事参数.路权.广播心跳秒 * 1000;
      if (变化 || 心跳) {
        this.events.push({
          type: 'street:right-of-way',
          actorId: 玩家.id,
          payload: { 等级: 有效等级, 阶段: 路权阶段名(有效等级), 持续秒: Math.round(状态.持续秒), x: 玩家.position.x, z: 玩家.position.z, 原因: 上报等级 > 结论.等级 ? '客户端观察' : '服务端判定' }
        });
        状态.广播等级 = 有效等级;
        状态.上次广播 = 现在;
      }
      if (有效等级 < 2) 状态.已报警 = false;
      if (有效等级 < 4 || 状态.已报警) continue;
      if (现在 - 状态.上次报警 < 街面叙事参数.路权.报警冷却秒 * 1000) continue;
      状态.已报警 = true;
      状态.上次报警 = 现在;
      this.街面报警(玩家, 有效等级, 状态.持续秒, 上报等级 > 结论.等级 ? '客户端观察' : '服务端判定');
    }
  }

  private 街面报警(玩家: 玩家状态, 等级: number, 持续秒: number, 原因: string): void {
    const 现在 = this.时钟();
    const 位置: 向量 = { x: 玩家.position.x, y: 0, z: 玩家.position.z };
    const 行为 = this.随机事件.行为触发({ 类别: '街面挡路', 现在, x: 位置.x, z: 位置.z, 等级, 玩家id: 玩家.id });
    this.events.push({
      type: 'street:right-of-way',
      actorId: 玩家.id,
      payload: { 等级, 阶段: '报警', x: 位置.x, z: 位置.z, 持续秒: Math.round(持续秒), 事件id: 行为?.id ?? '', 原因 }
    });
    this.日志('info', '街面路权报警', { 玩家: 玩家.id, 等级, 持续秒: Math.round(持续秒), 原因, x: Math.round(位置.x), z: Math.round(位置.z) });
    let 已报案 = 0;
    for (const 行人 of this.街面行人.values()) if (行人.报案?.玩家 === 玩家.id) 已报案 += 1;
    const 名额 = Math.max(0, 街面叙事参数.同时报案上限 - 已报案);
    if (名额 <= 0) return;
    const 候选: 街面行人记录[] = [];
    for (const 行人 of this.街面行人.values()) {
      if (行人.身体.阶段 !== '行走' || 行人.报案) continue;
      const 遮挡 = 视线受阻({ x: 行人.x, y: 0, z: 行人.z }, 位置, false);
      if (!可目击({ 目击者: { x: 行人.x, z: 行人.z, 朝向: 行人.朝向 }, 事件: 位置, 遮挡 })) continue;
      候选.push(行人);
    }
    const 选 = 选择报案者(位置, 候选, 名额);
    for (const 行人 of 选) {
      const 完成At = 现在 + 报案时长毫秒(this.抽样);
      行人.报案 = { 玩家: 玩家.id, 事件: 'street_obstruction', 位置: { ...位置 }, 完成At, 方式: 报案方式(this.最近警察米(行人)) };
      行人.朝向 = Math.atan2(位置.x - 行人.x, 位置.z - 行人.z);
      this.events.push({ type: 'witness:reporting', actorId: 玩家.id, payload: { 行人: 行人.id, 犯罪: 'street_obstruction', 方式: 行人.报案.方式, 完成毫秒: 完成At - 现在, x: 位置.x, z: 位置.z } });
    }
    this.日志('info', '街面路权目击者报案中', { 玩家: 玩家.id, 人数: 选.length, 名额 });
  }

  街面观察上报(id: string, 载荷: unknown): boolean {
    const 玩家 = this.玩家.get(id);
    if (!玩家 || !玩家.alive) return false;
    const 数据 = 载荷 && typeof 载荷 === 'object' ? 载荷 as Record<string, unknown> : {};
    const 申报等级 = Math.floor(Number(数据.等级));
    const 持续秒 = Number(数据.持续秒);
    if (!Number.isFinite(申报等级) || 申报等级 < 0 || 申报等级 > 4) return false;
    if (!Number.isFinite(持续秒) || 持续秒 < 0) return false;
    const 在街面 = this.取玩家车道矩形(玩家.position, 街面叙事参数.路权.服务端验证半宽米) !== null;
    const 等级 = 申报等级 === 4 && !在街面 ? 3 : 申报等级;
    if (等级 !== 申报等级) this.日志('info', '街面路权上报降级', { 玩家: id, 申报等级, 等级, 原因: '服务端自证未在街面' });
    const 现在 = this.时钟();
    const 状态 = this.街面路权.get(id) ?? this.新建街面路权(现在);
    状态.上报等级 = Math.max(状态.上报等级, 等级);
    状态.上报时刻 = 现在;
    状态.持续秒 = Math.max(状态.持续秒, 持续秒);
    状态.广播等级 = Math.max(状态.广播等级, 等级);
    this.街面路权.set(id, 状态);
    this.日志('info', '街面路权客户端观察', { 玩家: id, 等级, 持续秒: Math.round(持续秒) });
    if (等级 < 4 || 状态.已报警) return true;
    if (现在 - 状态.上次报警 < 街面叙事参数.路权.报警冷却秒 * 1000) return true;
    状态.已报警 = true;
    状态.上次报警 = 现在;
    this.街面报警(玩家, 等级, 状态.持续秒, '客户端观察');
    return true;
  }

  街面挑衅(id: string, 载荷: unknown): boolean {
    const 玩家 = this.玩家.get(id);
    if (!玩家 || !玩家.alive) return false;
    const 数据 = 载荷 && typeof 载荷 === 'object' ? 载荷 as Record<string, unknown> : {};
    if (!是挑衅动作(数据.动作)) return false;
    const 动作: 挑衅动作 = 数据.动作;
    const 现在 = this.时钟();
    const 发生于 = Number(数据.发生于);
    if (!Number.isFinite(发生于)) return false;
    const 偏差 = Math.abs(现在 - 发生于);
    if (偏差 > 挑衅参数.行人.服务端时钟容差毫秒 * 4) return false;
    const 键 = `${id}:${动作}`;
    const 上次 = this.街面挑衅时刻.get(键) ?? Number.NEGATIVE_INFINITY;
    const 冷却余秒 = Math.max(0, (挑衅冷却秒(动作) * 1000 - (现在 - 上次)) / 1000);
    const 受理 = 挑衅受理({ 动作, 冷却余秒, 在载具: Boolean(玩家.vehicleId), 存活: 玩家.alive });
    if (!受理.ok) {
      this.日志('info', '街面挑衅拒绝', { 玩家: id, 动作, 原因: 受理.原因, 冷却余秒: Number(冷却余秒.toFixed(2)) });
      return false;
    }
    this.街面挑衅时刻.set(键, 现在);
    const 等级 = 挑衅分值(动作);
    const 位置: 向量 = { x: 玩家.position.x, y: 0, z: 玩家.position.z };
    this.events.push({
      type: 'street:provoked',
      actorId: id,
      payload: { 动作, 分数: 等级, 分档: 受理.分档, 半径米: 挑衅半径米(动作), x: 位置.x, z: 位置.z, 发生于 }
    });
    if (等级 >= 3) {
      const 状态 = this.街面路权.get(id) ?? this.新建街面路权(现在);
      状态.上报等级 = Math.max(状态.上报等级, 3);
      状态.上报时刻 = 现在;
      状态.持续秒 = Math.max(状态.持续秒, 街面叙事参数.路权.挑衅持续秒);
      this.街面路权.set(id, 状态);
    }
    this.日志('info', '街面挑衅受理', { 玩家: id, 动作, 分档: 受理.分档, 分数: 等级, x: Math.round(位置.x), z: Math.round(位置.z) });
    return true;
  }

  private 街面报警完成(玩家id: string, 位置: 向量, 行人id: string): void {
    const 玩家 = this.玩家.get(玩家id);
    if (!玩家) return;
    const 通缉 = this.通缉.get(玩家id);
    if (!通缉) return;
    const 原星级 = 玩家.wantedLevel;
    const 星级 = Math.min(6, Math.max(原星级, 街面叙事参数.路权.报警星级));
    玩家.wantedLevel = 星级;
    玩家.wantedHeat = Math.min(100, 玩家.wantedHeat + 热区参数_待校准.每星升温 * (星级 - 原星级));
    通缉.state = 原星级 === 0 ? 'responding' : 'active';
    通缉.searchCenter = { ...位置 };
    通缉.searchRadius = 0;
    this.events.push({ type: 'wanted:changed', actorId: 玩家id, payload: { level: 星级, previous: 原星级, crime: 'street_obstruction', 警告: 通缉.state === 'responding' } });
    this.events.push({ type: 'street:right-of-way', actorId: 玩家id, payload: { 等级: 4, 阶段: '报警完成', 行人: 行人id, x: 位置.x, z: 位置.z } });
    this.日志('info', '街面路权报警完成', { 玩家: 玩家id, 星级, 行人: 行人id });
  }

  private 推进随机事件(): void {
    const 现在 = this.时钟();
    const 玩家们 = [...this.玩家.values()]
      .filter(player => player.alive && !player.室内)
      .map(player => ({ id: player.id, x: player.position.x, z: player.position.z }));
    const 结果 = this.随机事件.推进({ 现在, 小时: new Date(现在).getHours(), 玩家们 });
    for (const 过期行为 of this.随机事件.行为过期(现在)) this.日志('info', '随机事件行为过期', { 事件: 过期行为.id, 类别: 过期行为.类别, 玩家: 过期行为.玩家id });
    if (结果.拒绝 && 结果.拒绝.原因 !== '未到生成间隔' && 结果.拒绝.原因 !== '事件已满' && 结果.拒绝.原因 !== '概率未中' && 结果.拒绝.原因 !== '无人可生成') {
      const 上次 = this.随机事件拒绝时刻.get(结果.拒绝.原因) ?? Number.NEGATIVE_INFINITY;
      if (现在 - 上次 >= this.随机事件.参数.拒绝告警冷却毫秒) {
        this.随机事件拒绝时刻.set(结果.拒绝.原因, 现在);
        this.日志('warn', '随机事件生成拒绝', { ...结果.拒绝 });
      }
    }
    for (const 事件 of 结果.新事件) {
      this.events.push({
        type: 'random:scene',
        actorId: this.最近玩家编号(事件.x, 事件.z),
        payload: { 事件id: 事件.id, 类别: 事件.类别, x: 事件.x, z: 事件.z, 到期时刻: 事件.到期时刻, 介入: [...(取随机事件定义(事件.类别)?.介入 ?? [])] }
      });
      this.日志('info', '随机事件生成', { 事件: 事件.id, 类别: 事件.类别, 城区: 事件.城区, x: Math.round(事件.x), z: Math.round(事件.z) });
    }
    for (const 事件 of 结果.过期) this.日志('info', '随机事件过期', { 事件: 事件.id, 类别: 事件.类别 });
  }

  private 介入随机事件(player: 玩家状态, 事件id: string, 方式: string): boolean {
    if (方式 !== '参与' && 方式 !== '报警') return false;
    const 结果 = this.随机事件.介入(player.id, 事件id, 方式 as 主动介入方式, player.position, this.时钟());
    if (!结果.ok) {
      this.日志('warn', '随机事件介入被拒', { 玩家: player.id, 事件: 事件id, 方式, 原因: 结果.原因 });
      return false;
    }
    let 物品: string | null = null;
    if (结果.赃物) {
      const 加入 = 加入物品(player.物品栏, 结果.赃物.物品id, 1);
      if (!加入.ok) {
        this.日志('warn', '随机事件赃物入包失败', { 玩家: player.id, 事件: 事件id, 物品: 结果.赃物.物品id, 原因: 加入.原因 });
        return false;
      }
      player.物品栏 = 加入.栏;
      物品 = 结果.赃物.物品id;
    }
    player.专注值 = Math.min(专注值上限, player.专注值 + 结果.专注);
    if (结果.通缉犯罪) this.通缉.get(player.id)?.犯罪(结果.通缉犯罪, player.position, true, this.events);
    this.events.push({
      type: 'random:scene:resolved',
      actorId: player.id,
      payload: { 事件id: 结果.事件.id, 类别: 结果.事件.类别, 方式, 物品, 专注: 结果.专注, 通缉犯罪: 结果.通缉犯罪, 星级: player.wantedLevel, focus值: player.专注值 }
    });
    this.日志('info', '随机事件介入', { 玩家: player.id, 事件: 结果.事件.id, 类别: 结果.事件.类别, 方式, 物品, 专注: 结果.专注, 星级: player.wantedLevel });
    return true;
  }

  private 射击随机事件单位(玩家: 玩家状态, 命中: { id: string; 点: 向量; 距离: number }, 伤害: number): boolean {
    const 段 = 命中.id.split(':');
    if (段.length !== 3 || 段[0] !== '事件') return false;
    const 结果 = this.随机事件.受击(段[1]!, 段[2]!, 伤害, 玩家.id, this.时钟());
    if (!结果.命中) return false;
    const 单位 = 结果.事件?.单位.find(项 => 项.id === 段[2]);
    this.广播命中(玩家, 命中.id, '敌人', 伤害, 单位?.生命 ?? 0, 命中.点, 命中.距离, '躯干');
    this.广播射击(玩家, '敌人', 命中.点, 命中.距离);
    if (结果.倒地) this.events.push({ type: 'random:unit:down', actorId: 玩家.id, payload: { 事件id: 段[1], 单位id: 段[2], 全部倒地: 结果.全部倒地 } });
    if (结果.首次全部倒地) this.随机事件制止(玩家, 结果.事件);
    return true;
  }

  private 射击街面行人(玩家: 玩家状态, 命中: { id: string; 点: 向量; 距离: number }, 伤害: number): boolean {
    const 行人id = 命中.id.slice('街面:'.length);
    const 行人 = this.街面行人.get(行人id);
    if (!行人 || 行人.身体.阶段 === '死亡') return false;
    if (行人.报案) {
      const 报案玩家 = 行人.报案.玩家;
      行人.报案 = null;
      this.events.push({ type: 'witness:interrupted', actorId: 报案玩家, payload: { 行人: 行人id, 原因: '枪击' } });
    }
    const 现在 = this.时钟();
    const 生命 = Math.max(0, 行人.身体.生命 - Math.max(0, 伤害));
    if (生命 <= 0) {
      行人.身体 = { 阶段: '死亡', 生命: 0, 阶段到: 现在 + 街面行人参数.尸体秒 * 1000, 撞击: { ...行人.身体.撞击, 状态: '死亡', 血量: 0, 硬直到: 0, 倒地直到: 0, 恢复直到: 0 } };
      this.日志('info', '街面行人在枪击中死亡', { 玩家: 玩家.id, 行人: 行人id });
    } else {
      行人.身体 = { 阶段: '倒地', 生命, 阶段到: 现在 + 街面行人参数.倒地秒 * 1000, 撞击: { ...行人.身体.撞击, 状态: '倒地', 血量: 生命, 倒地直到: 现在 + 街面行人参数.倒地秒 * 1000 } };
    }
    this.广播命中(玩家, 行人id, '敌人', 伤害, 生命, 命中.点, 命中.距离, '躯干');
    this.广播射击(玩家, '敌人', 命中.点, 命中.距离);
    this.日志('info', '街面行人中枪', { 玩家: 玩家.id, 行人: 行人id, 伤害, 生命 });
    return true;
  }

  private 随机事件制止(player: 玩家状态, 事件: { id: string; 类别: string; 赃物: { 物品id: string } | null } | null): void {
    if (!事件) return;
    const 定义 = 取随机事件定义(事件.类别);
    const 专注 = 定义?.制止专注 ?? 0;
    if (专注 > 0) player.专注值 = Math.min(专注值上限, player.专注值 + 专注);
    this.events.push({
      type: 'random:scene:resolved',
      actorId: player.id,
      payload: { 事件id: 事件.id, 类别: 事件.类别, 方式: '制止', 物品: null, 专注, 通缉犯罪: null, 赃物: 事件.赃物?.物品id ?? null, 星级: player.wantedLevel, focus值: player.专注值 }
    });
    this.日志('info', '随机事件制止', { 玩家: player.id, 事件: 事件.id, 类别: 事件.类别, 专注 });
  }

  private 最近玩家编号(x: number, z: number): string | undefined {
    let 编号: string | undefined;
    let 最近 = Number.POSITIVE_INFINITY;
    for (const player of this.玩家.values()) {
      if (!player.alive) continue;
      const 距离 = Math.hypot(player.position.x - x, player.position.z - z);
      if (距离 < 最近) { 最近 = 距离; 编号 = player.id; }
    }
    return 编号;
  }

  private 商店快照(): Record<string, { 状态: string; 恢复毫秒: number; 店员?: string; 路人?: string; 警卫?: string }> {
    const 结果: Record<string, { 状态: string; 恢复毫秒: number; 店员?: string; 路人?: string; 警卫?: string }> = {};
    for (const [id, 值] of Object.entries(this.抢劫.商店快照())) {
      const npc = this.商店NPC.get(id);
      结果[id] = { 状态: 值.状态, 恢复毫秒: 值.恢复毫秒, ...(npc ? { 店员: npc.店员, 路人: npc.路人, 警卫: npc.警卫 } : {}) };
    }
    return 结果;
  }

  private 完成度(player: 玩家状态): Record<string, number> {
    const 可选 = Object.values(自拟任务定义表).filter(定义 => 定义.类型 !== '主线');
    const 明细 = 计算完成度({
      主线完成: 原生任务表.filter(任务 => player.missionProgress[任务.id] === 2).length, 主线总数: 原生任务表.length,
      可选完成: 可选.filter(定义 => player.missionProgress[定义.id] === 2).length, 可选总数: 可选.length,
      收藏完成: player.收藏条目.length, 收藏总数: 收藏注册表.length,
      发现完成: player.水下发现.length, 发现总数: 发现注册表.length,
      挑战完成: 挑战完成数(player.挑战状态), 挑战总数: 挑战总数(),
      金牌完成: 金牌完成数(player.挑战状态), 金牌总数: 金牌总数()
    });
    return { ...明细 };
  }

  private 推进抢劫(dt: number): void {
    const 现在 = this.时钟();
    for (const shopId of this.抢劫.推进(现在)) {
      this.商店NPC.delete(shopId);
      this.events.push({ type: 'shop:restocked', payload: { shopId } });
    }
    for (const [shopId, 状态] of this.商店NPC) {
      if (现在 < 状态.转态毫秒) continue;
      状态.店员 = '逃跑';
      状态.路人 = '逃跑';
      状态.警卫 = '追击';
      状态.转态毫秒 = Number.POSITIVE_INFINITY;
      this.events.push({ type: 'shop:fled', payload: { shopId, 店员: 状态.店员, 路人: 状态.路人, 警卫: 状态.警卫 } });
    }
    for (const player of this.玩家.values()) {
      this.清理失败抢劫(player);
      const 快照 = this.抢劫.快照(player.id, 现在);
      if (!快照) continue;
      this.检查控场(player, 快照, 现在);
      if (!player.alive) { this.抢劫.放弃(player.id, 现在); continue; }
      if (player.vehicleId) {
        if (this.抢劫.放弃(player.id, 现在)) this.失败收场(player, 快照.商店id, 'vehicle');
        continue;
      }
      if (快照.阶段 === '逃亡') {
        const 结果 = this.抢劫.逃亡(player.id, player.position, 现在);
        if (结果.ok) {
          this.events.push({ type: 'rob:escaped', actorId: player.id, payload: { shopId: 快照.商店id } });
          this.推过场(player.id, '完成', 快照.商店id);
          this.日志('info', '抢劫脱身', { 玩家: player.id, 商店: 快照.商店id });
          this.自动推进任务(player);
        }
      }
    }
    this.推进警卫(dt);
  }

  private 检查控场(player: 玩家状态, 快照: NonNullable<抢劫快照>, 现在: number): void {
    const 状态 = this.抢劫.控场检查(player.id, player.position, 现在);
    if (状态.状态 !== '超时' && 状态.状态 !== '离开') return;
    const npc = this.商店NPC.get(快照.商店id);
    if (npc) npc.转态毫秒 = 现在 + 500;
    this.events.push({ type: 'rob:control_lost', actorId: player.id, payload: { shopId: 快照.商店id, reason: 状态.状态, 人质: 状态.人质数 } });
    this.日志('warn', '控场失效', { 玩家: player.id, 商店: 快照.商店id, 原因: 状态.状态, 人质: 状态.人质数 });
  }

  private 推进警卫(dt: number): void {
    const 现在 = this.时钟();
    for (const [shopId, 警卫列表] of this.店铺警卫) {
      const 定义 = 商店(shopId);
      const 目标玩家 = [...this.玩家.values()].find(候选 => 候选.alive && this.抢劫.快照(候选.id, 现在)?.商店id === shopId);
      if (!定义 || !目标玩家) { this.店铺警卫.delete(shopId); continue; }
      const 受控 = this.抢劫.控场生效(目标玩家.id, 现在);
      for (const 警卫 of 警卫列表) {
        if (受控) continue;
        警卫.冷却 = Math.max(0, 警卫.冷却 - dt);
        const dx = 目标玩家.position.x - 警卫.x;
        const dz = 目标玩家.position.z - 警卫.z;
        const 距离值 = Math.hypot(dx, dz);
        if (距离值 > 2.2 && 距离值 > 0) {
          const 速度 = Math.min(4 * dt, 距离值 - 2);
          警卫.x += (dx / 距离值) * 速度;
          警卫.z += (dz / 距离值) * 速度;
        } else if (警卫.冷却 <= 0) {
          警卫.冷却 = 1.5;
          目标玩家.armor = Math.max(0, 目标玩家.armor - 8);
          目标玩家.health = Math.max(0, 目标玩家.health - (目标玩家.armor > 0 ? 4 : 8));
          this.events.push({ type: 'rob:guard_hit', actorId: 目标玩家.id, payload: { health: 目标玩家.health } });
          if (目标玩家.health <= 0) this.死亡(目标玩家.id, 'police');
        }
      }
    }
  }

  private 重开任务(player: 玩家状态, missionId: string): boolean {
    this.重开拒绝原因.delete(player.id);
    if (missionId && !原生任务编号.has(missionId)) {
      if (Object.hasOwn(自拟任务定义表, missionId)) return this.重开自拟任务(player, missionId);
      return this.拒绝重开(player.id, 'MISSION_RESTART_NOT_FOUND', missionId);
    }
    const 领域 = this.恢复原生任务(player.id);
    if (领域.当前任务()) return this.拒绝重开(player.id, 'MISSION_RESTART_BUSY', missionId);
    const 目标 = missionId || 领域.列表().find(视图 => 视图.状态 === '失败')?.id || '';
    if (!目标) return this.拒绝重开(player.id, 'MISSION_RESTART_NOT_FOUND', missionId);
    const 视图 = 领域.列表().find(项 => 项.id === 目标);
    if (!视图) return this.拒绝重开(player.id, 'MISSION_RESTART_NOT_FOUND', 目标);
    if (视图.状态 === '已完成') return this.重玩原生任务(player, 领域, 视图);
    if (视图.状态 !== '失败') return this.拒绝重开(player.id, 'MISSION_RESTART_NOT_COMPLETED', 目标);
    this.清理任务实体(player.id);
    this.待发任务物品.delete(player.id);
    if (!领域.重开(目标)) return this.拒绝重开(player.id, 'MISSION_RESTART_NOT_COMPLETED', 目标);
    player.missionProgress[目标] = 1;
    player.任务步骤[目标] = 视图.检查点;
    this.任务临时.delete(player.id);
    this.重玩表.delete(player.id);
    this.同步原生任务(player, 领域);
    this.events.push({ type: 'mission:started', actorId: player.id, payload: { missionId: 目标, step: 视图.检查点 + 1, 原生: true, 重开: true, 失败次数: 视图.失败次数 } });
    this.日志('info', '原生任务重开', { 玩家: player.id, 任务: 目标, 检查点步骤: 视图.检查点 + 1, 失败次数: 视图.失败次数 });
    return true;
  }

  private 重开自拟任务(player: 玩家状态, missionId: string): boolean {
    const 领域 = this.恢复任务(player.id);
    const 当前 = 领域.当前(player.id);
    if (当前?.status === 'active') return this.拒绝重开(player.id, 'MISSION_RESTART_BUSY', missionId);
    const 状态 = 领域.状态查询(player.id, missionId);
    if (状态 === 'active') return this.拒绝重开(player.id, 'MISSION_RESTART_BUSY', missionId);
    if (状态 !== 'completed') return this.拒绝重开(player.id, 'MISSION_RESTART_NOT_COMPLETED', missionId);
    if (!领域.复玩(player.id, missionId)) return this.拒绝重开(player.id, 'MISSION_RESTART_UNSUPPORTED', missionId);
    const 等级 = 1 + Object.values(player.missionProgress).filter(进度 => 进度 === 2).length;
    const 实例 = 领域.接取(player.id, missionId, `solo:${player.id}`, 等级);
    if (!实例) return this.拒绝重开(player.id, 'MISSION_RESTART_NOT_COMPLETED', missionId);
    player.missionProgress[missionId] = 1;
    player.任务步骤[missionId] = 0;
    this.任务临时.delete(player.id);
    this.清理任务实体(player.id);
    this.待发任务物品.delete(player.id);
    this.events.push({ type: 'mission:started', actorId: player.id, payload: { missionId, instanceId: 实例.id, step: 1, 自拟: true, 重开: true } });
    this.日志('info', '自拟任务重开', { 玩家: player.id, 任务: missionId });
    return true;
  }

  private 重玩原生任务(player: 玩家状态, 领域: 原生任务领域, 视图: 任务视图): boolean {
    const 存档 = 领域.序列化();
    const 项 = 存档.任务[视图.id];
    if (!项) return this.拒绝重开(player.id, 'MISSION_RESTART_NOT_FOUND', 视图.id);
    const 重置: 任务存档 = {
      版本: 1,
      活动任务: null,
      任务: { ...存档.任务, [视图.id]: { ...项, 状态: '失败', 步骤: 0, 检查点: 0, 跳过次数: 0, 失败原因: null } },
      已错过: [...存档.已错过]
    };
    if (!领域.反序列化(重置) || !领域.接取(视图.id)) return this.拒绝重开(player.id, 'MISSION_RESTART_NOT_COMPLETED', 视图.id);
    player.missionProgress[视图.id] = 1;
    player.任务步骤[视图.id] = 0;
    this.任务临时.delete(player.id);
    this.清理任务实体(player.id);
    this.待发任务物品.delete(player.id);
    this.重玩表.set(player.id, { 任务id: 视图.id, 开始毫秒: this.时钟() });
    this.同步原生任务(player, 领域);
    this.events.push({ type: 'mission:started', actorId: player.id, payload: { missionId: 视图.id, step: 1, 原生: true, 重开: true, 重玩: true, 奖励系数: 任务重玩参数.奖励系数 } });
    this.日志('info', '原生任务重玩', { 玩家: player.id, 任务: 视图.id, 奖励系数: 任务重玩参数.奖励系数 });
    return true;
  }

  private 拒绝重开(playerId: string, 码: string, 任务id: string): false {
    this.重开拒绝原因.set(playerId, 码);
    this.日志('warn', '任务重开被拒', { 玩家: playerId, 任务: 任务id, 原因: 码 });
    return false;
  }

  private 跳过任务检查点(player: 玩家状态, missionId: string): boolean {
    const 领域 = this.恢复原生任务(player.id);
    if (领域.当前任务()) return false;
    const 目标 = missionId || 领域.列表().find(视图 => 视图.状态 === '失败')?.id || '';
    if (!目标) return false;
    this.清理任务实体(player.id);
    this.待发任务物品.delete(player.id);
    const 结果 = 领域.跳过检查点(目标);
    if (!结果.ok || 结果.步骤 === undefined) {
      this.日志('warn', '原生任务跳过被拒', { 玩家: player.id, 任务: 目标, 原因: 结果.原因 ?? '' });
      return false;
    }
    player.missionProgress[目标] = 1;
    player.任务步骤[目标] = 结果.步骤 - 1;
    this.任务临时.delete(player.id);
    this.同步原生任务(player, 领域);
    this.events.push({ type: 'mission:started', actorId: player.id, payload: { missionId: 目标, step: 结果.步骤, 原生: true, 跳过: true, 折扣: 结果.折扣 ?? 1 } });
    this.events.push({ type: 'mission:skipped', actorId: player.id, payload: { missionId: 目标, step: 结果.步骤, 折扣: 结果.折扣 ?? 1 } });
    this.日志('info', '原生任务跳过检查点', { 玩家: player.id, 任务: 目标, 跳至步骤: 结果.步骤, 折扣: 结果.折扣 ?? 1 });
    return true;
  }

  private 有原生任务进度(player: 玩家状态): boolean {
    if (this.原生任务.get(player.id)?.当前任务()) return true;
    for (const id of Object.keys(player.missionProgress)) if (原生任务编号.has(id) && !Object.hasOwn(自拟任务定义表, id)) return true;
    return false;
  }

  private 接原生任务(player: 玩家状态, missionId: string): boolean {
    const 领域 = this.恢复原生任务(player.id);
    this.清理任务实体(player.id);
    this.待发任务物品.delete(player.id);
    if (!领域.接取(missionId)) return false;
    player.missionProgress[missionId] = 1;
    player.任务步骤[missionId] = 0;
    this.任务临时.delete(player.id);
    this.同步原生任务(player, 领域);
    this.events.push({ type: 'mission:started', actorId: player.id, payload: { missionId, step: 1, 原生: true } });
    this.日志('info', '原生任务接取', { 玩家: player.id, 任务: missionId });
    return true;
  }

  private 建原生任务领域(): 原生任务领域 {
    const 领域: 原生任务领域 = new 原生任务领域({
      时钟: this.时钟,
      坐标表: () => {
        const 快照 = 领域.快照();
        return 快照 ? this.按步骤锚点(快照.任务, 快照.当前步骤) : null;
      }
    });
    return 领域;
  }

  private 恢复原生任务(id: string): 原生任务领域 {
    const 已有 = this.原生任务.get(id);
    if (已有) return 已有;
    const 领域 = this.建原生任务领域();
    const player = this.玩家.get(id);
    if (player) {
      const 存档 = player.原生任务存档;
      if (存档 && 领域.反序列化(存档 as unknown as 任务存档)) {
        this.原生任务.set(id, 领域);
        this.同步任务进度表(player, 领域);
        return 领域;
      }
      const 现在 = this.时钟();
      const 记录: Record<string, 任务存档项> = {};
      let 活动: string | null = null;
      for (const [任务id, 进度] of Object.entries(player.missionProgress)) {
        if (!原生任务编号.has(任务id) || Object.hasOwn(自拟任务定义表, 任务id)) continue;
        const 定义 = 领域.任务定义(任务id);
        if (!定义) continue;
        if (进度 === 2) 记录[任务id] = { 状态: '已完成', 步骤: 定义.步骤.length, 检查点: 定义.步骤.length, 步骤开始: 现在, 任务开始: 现在, 失败次数: 0, 死亡次数: 0, 失败原因: null, 已领奖: true, 跳过次数: 0 };
        else if (进度 === 1) {
          const 迁移步骤 = Math.min(定义.步骤.length, Math.max(0, player.任务步骤[任务id] ?? 0));
          记录[任务id] = { 状态: '进行中', 步骤: 迁移步骤, 检查点: 迁移步骤, 步骤开始: 现在, 任务开始: 现在, 失败次数: 0, 死亡次数: 0, 失败原因: null, 已领奖: false, 跳过次数: 0 };
          if (活动 === null) 活动 = 任务id;
        }
      }
      if (Object.keys(记录).length > 0) 领域.反序列化({ 版本: 1, 活动任务: 活动, 任务: 记录, 已错过: [] });
    }
    this.原生任务.set(id, 领域);
    if (player) {
      this.同步任务进度表(player, 领域);
      this.同步原生任务(player, 领域);
    }
    return 领域;
  }

  private 同步任务进度表(player: 玩家状态, 领域: 原生任务领域): void {
    for (const 视图 of 领域.列表()) {
      if (视图.状态 === '已完成') player.missionProgress[视图.id] = 2;
      else if (视图.状态 === '进行中') player.missionProgress[视图.id] = 1;
      else if (player.missionProgress[视图.id] === 1 || player.missionProgress[视图.id] === 2) { delete player.missionProgress[视图.id]; delete player.任务步骤[视图.id]; }
    }
  }

  private 同步原生任务(player: 玩家状态, 领域: 原生任务领域): void {
    player.原生任务存档 = 领域.序列化() as unknown as Record<string, unknown>;
    this.原生任务修订.set(player.id, (this.原生任务修订.get(player.id) ?? 0) + 1);
  }

  private 按步骤锚点编号(任务id: string, 步骤: number): string | null {
    const 绑定 = 按任务取绑定(任务id);
    return 绑定?.get(步骤) ?? null;
  }

  private 按步骤锚点(任务id: string, 步骤: number): 触发区 | null {
    const 键 = `${任务id}:${步骤}`;
    const 缓存 = this.锚点缓存.get(键);
    if (缓存 !== undefined) return 缓存;
    const 编号 = this.按步骤锚点编号(任务id, 步骤);
    const 锚点 = 编号 ? 按编号取锚点(编号) : null;
    const 兜底 = 锚点 ?? 按类型取锚点(原生任务表.find(任务 => 任务.id === 任务id)?.接取地点.设施 ?? '街道')[0] ?? null;
    const 区 = 兜底 ? { x: 兜底.x, z: 兜底.z, 半径: 兜底.半径 } : null;
    this.锚点缓存.set(键, 区);
    return 区;
  }

  private 取任务临时(playerId: string, 键: string): 任务临时状态 {
    const 已有 = this.任务临时.get(playerId);
    if (已有?.键 === 键) return 已有;
    const 新: 任务临时状态 = {
      键, 步骤开始: this.时钟(), 已拾取: new Set(), 交互: [], 对话: [], 目标状态: {}, 拍照: 0, 放置: 0, 侦察: 0,
      支付: new Set(), 支付累计: 0, 改装: new Set(), 清场: false, 小游戏: false, 竞速完成: false, 竞速名次: null, 竞速退赛: false, 护送: false, 守住秒: 0,
      已选项: null, 场景确认: false
    };
    const 同任务 = 已有 ? 已有.键.slice(0, 已有.键.lastIndexOf(':')) === 键.slice(0, 键.lastIndexOf(':')) : false;
    if (已有 && 同任务) {
      新.支付 = new Set(已有.支付);
      新.支付累计 = 已有.支付累计;
      新.改装 = new Set(已有.改装);
      新.已拾取 = new Set(已有.已拾取);
    }
    this.任务临时.set(playerId, 新);
    return 新;
  }

  private 推进原生任务(player: 玩家状态): void {
    const 领域 = this.原生任务.get(player.id);
    const 任务id = 领域?.当前任务();
    const 快照 = 领域?.快照();
    if (!领域 || !任务id || !快照) return;
    const 定义 = 领域.任务定义(任务id);
    const 步骤 = 定义?.步骤[快照.当前步骤 - 1];
    if (!步骤) return;
    this.同步任务实体(player, 任务id, 快照.当前步骤, 步骤);
    const 结果 = 领域.推进(this.构造世界观测(player, 任务id, 快照.当前步骤, 步骤.原型, 步骤.参数));
    if (结果.结果 === '进行中') {
      player.missionProgress[任务id] = 1;
      if (结果.当前步骤 !== undefined) player.任务步骤[任务id] = 结果.当前步骤 - 1;
      const 待发 = this.待发任务物品.get(player.id);
      if (待发 && 待发.任务id === 任务id && 结果.当前步骤 !== undefined && 结果.当前步骤 !== 快照.当前步骤) {
        this.清理任务实体(player.id, 任务id);
        this.取任务临时(player.id, `${任务id}:${结果.当前步骤}`).已拾取.add(待发.物品);
        this.待发任务物品.delete(player.id);
      } else if (结果.当前步骤 !== undefined && 结果.当前步骤 !== 快照.当前步骤) {
        this.清理任务实体(player.id, 任务id);
        this.交接下一步物品(player.id, 定义, 快照.当前步骤, 结果.当前步骤);
      }
      this.同步原生任务(player, 领域);
      if (结果.判定 === '达成') {
        this.events.push({ type: 'mission:objective', actorId: player.id, payload: { missionId: 任务id, step: 快照.当前步骤, 原型: 步骤.原型, 判定: 结果.判定 } });
        this.日志('info', '原生任务目标达成', { 玩家: player.id, 任务: 任务id, 步骤: 快照.当前步骤, 原型: 步骤.原型 });
      }
      return;
    }
    if (结果.结果 === '完成') {
      player.missionProgress[任务id] = 2;
      player.任务步骤[任务id] = 定义!.步骤.length;
      const 重玩 = this.重玩表.get(player.id);
      const 是重玩 = 重玩?.任务id === 任务id;
      if (是重玩) this.重玩表.delete(player.id);
      const 现金 = 是重玩 ? 计算重玩奖励(定义!.奖励.现金) : 结果.奖励?.现金 ?? 0;
      if (现金 > 0) this.分层入账(player, 现金, 'mission:reward');
      this.任务临时.delete(player.id);
      this.清理任务实体(player.id, 任务id);
      this.待发任务物品.delete(player.id);
      this.同步原生任务(player, 领域);
      this.events.push({ type: 'mission:completed', actorId: player.id, payload: { missionId: 任务id, reward: 现金, 其他: [...(结果.奖励?.其他 ?? [])], 原生: true, ...(是重玩 ? { 重玩: true, 奖励系数: 任务重玩参数.奖励系数 } : {}) } });
      this.日志('info', '原生任务完成', { 玩家: player.id, 任务: 任务id, 奖励: 现金, 重玩: 是重玩 });
      return;
    }
    if (结果.结果 === '失败') {
      player.missionProgress[任务id] = 0;
      player.任务步骤[任务id] = 0;
      this.任务临时.delete(player.id);
      this.清理任务实体(player.id, 任务id);
      this.待发任务物品.delete(player.id);
      this.同步原生任务(player, 领域);
      const 失败视图 = 领域.列表().find(视图 => 视图.id === 任务id);
      this.events.push({ type: 'mission:failed', actorId: player.id, payload: { missionId: 任务id, reason: 结果.失败原因 ?? '条件', 检查点: 失败视图?.检查点 ?? 0, 失败次数: 失败视图?.失败次数 ?? 0, 可跳过: 失败视图?.可跳过 ?? false, 奖励折扣: 失败视图?.奖励折扣 ?? 1 } });
      this.日志('warn', '原生任务失败', { 玩家: player.id, 任务: 任务id, 原因: 结果.失败原因 ?? '条件' });
    }
  }

  private 交接下一步物品(playerId: string, 定义: 原生任务定义, 上一步: number, 下一步序号: number): void {
    const 下一步 = 定义.步骤[下一步序号 - 1];
    if (下一步?.原型 !== '送达' || !下一步.参数.物品) return;
    const 物品 = 下一步.参数.物品;
    const 有来源 = 定义.步骤.slice(0, 下一步序号 - 1).some(步 =>
      (步.原型 === '拾取' && 步.参数.物品 === 物品) ||
      (步.原型 === '改装' && ((步.参数.对象 ?? '') === 物品 || 物品.includes(步.参数.对象 ?? ''))))
    ;
    if (!有来源) {
      this.取任务临时(playerId, `${定义.id}:${下一步序号}`).已拾取.add(物品);
      this.日志('info', '原生任务送达物品在手', { 玩家: playerId, 任务: 定义.id, 步骤: 下一步序号, 物品 });
      return;
    }
    const 上一步定义 = 定义.步骤[上一步 - 1];
    const 上一步交出 = 上一步定义?.原型 === '拾取'
      ? 上一步定义.参数.物品 === 物品
      : 上一步定义?.原型 === '改装'
        ? (上一步定义.参数.对象 ?? '') === 物品 || 物品.includes(上一步定义.参数.对象 ?? '')
        : false;
    if (!上一步交出) return;
    this.取任务临时(playerId, `${定义.id}:${下一步序号}`).已拾取.add(物品);
    this.日志('info', '原生任务物品交接', { 玩家: playerId, 任务: 定义.id, 步骤: 下一步序号, 物品 });
  }

  private 构造世界观测(player: 玩家状态, 任务id: string, 步骤序号: number, 原型: 原型标识, 参数: 原型参数): 世界观测 {
    const 状态 = this.取任务临时(player.id, `${任务id}:${步骤序号}`);
    const 锚点 = this.按步骤锚点(任务id, 步骤序号);
    const 距离值 = 锚点 ? Math.hypot(player.position.x - 锚点.x, player.position.z - 锚点.z) : null;
    const 已过秒 = (this.时钟() - 状态.步骤开始) / 1000;
    if (原型 === '守住' && 距离值 !== null && 距离值 <= (锚点?.半径 ?? 6) + 4) 状态.守住秒 += 模拟步长;
    return {
      位置: player.position,
      玩家存活: player.alive,
      余额: player.cash,
      银行存款: player.bank,
      载具: this.匹配载具(参数.载具, this.当前载具名(player)),
      载具已解锁: true,
      持有物品: [...状态.已拾取],
      交互事件: 状态.交互,
      对话事件: 状态.对话,
      目标状态: 状态.目标状态,
      敌人剩余: 原型 === '清场' ? this.存活敌人数(player.id, 任务id, 步骤序号, 状态) : undefined,
      敌人波次: 原型 === '清场' ? (状态.清场 ? this.敌人波次数(player.id, 任务id, 步骤序号) : 0) : undefined,
      守住: 原型 === '守住' ? { 已完成: 状态.守住秒 >= 3, 保护对象存活: player.alive } : null,
      跟随距离: 原型 === '跟随' ? 距离值 : undefined,
      跟随目标状态: 原型 === '跟随' ? '存活' : null,
      追击: 原型 === '追击' ? this.取追击观测(player, 任务id, 步骤序号, 距离值, 锚点) : null,
      追兵最近距离: this.最近警察距离(player),
      被逮捕: false,
      护送对象: 原型 === '护送' ? { 存活: true, 距离: 状态.护送 ? 0 : 999, 已解救: 状态.护送 } : null,
      被发现: false,
      观察点已标记: 状态.侦察,
      照片已拍: 状态.拍照,
      放置点已放置: 状态.放置,
      竞速: 原型 === '竞速' ? { 完成: 状态.竞速完成, 名次: 状态.竞速名次, 退赛: 状态.竞速退赛 } : null,
      小游戏: 原型 === '小游戏' ? { 完成: 状态.小游戏, 失败: false } : null,
      支付完成: [...状态.支付],
      改装完成: [...状态.改装],
      抉择选项: 原型 === '抉择' ? 状态.已选项 : null,
      等待条件满足: 原型 === '等待' ? 已过秒 >= 2 : undefined,
      场景确认: 原型 === '过场' ? 状态.场景确认 : undefined,
      抢劫: 原型 === '抢劫' ? this.取抢劫任务观测(player, 任务id, 步骤序号, 参数, 状态) : null
    };
  }

  private 取追击观测(player: 玩家状态, 任务id: string, 步骤序号: number, 距离: number | null, 锚点: 触发区 | null): 追击观测 | null {
    const 列表 = this.任务实体.get(this.任务实体键(player.id, 任务id, 步骤序号)) ?? [];
    const 载具 = 列表.find(项 => 项.kind === 'vehicle');
    if (载具 && !载具.存活) return { 距离: 距离 ?? 0, 目标状态: '被摧毁' };
    const 联系人 = 列表.find(项 => 项.规格 === 'lianXiRen');
    if (联系人 && !联系人.存活) return { 距离: 距离 ?? 0, 目标状态: '被击倒' };
    if (距离 === null) return null;
    return { 距离, 目标状态: 距离 <= (锚点?.半径 ?? 6) ? '被追上' : '逃跑' };
  }

  private 敌人波次数(playerId: string, 任务id: string, 步骤序号: number): number {
    const 总数 = (this.任务实体.get(this.任务实体键(playerId, 任务id, 步骤序号)) ?? []).filter(项 => 项.kind === 'enemy').length;
    return Math.max(1, 总数);
  }

  private 存活敌人数(playerId: string, 任务id: string, 步骤序号: number, 状态: 任务临时状态): number {
    const 敌人 = (this.任务实体.get(this.任务实体键(playerId, 任务id, 步骤序号)) ?? []).filter(项 => 项.kind === 'enemy');
    if (敌人.length === 0) return 状态.清场 ? 0 : 1;
    return 敌人.filter(项 => 项.存活).length;
  }

  private 最近商店id(player: 玩家状态): string | null {
    let 最近: string | null = null;
    let 最近距离 = Infinity;
    for (const [编号, 定义] of Object.entries(商店表)) {
      const 距离 = Math.hypot(player.position.x - 定义.x, player.position.z - 定义.z);
      if (距离 <= 定义.radius + 10 && 距离 < 最近距离) {
        最近 = 编号;
        最近距离 = 距离;
      }
    }
    return 最近;
  }

  private 取抢劫任务观测(player: 玩家状态, 任务id: string, 步骤序号: number, 参数: 原型参数, 状态: 任务临时状态): { 目标: string; 阶段: string; 失败: boolean } | null {
    const 门店 = this.任务门店(任务id, 步骤序号);
    if (!门店) return null;
    const 阶段 = 参数.阶段 ?? '收银';
    const 完成于 = this.抢劫.里程碑查询(player.id, 门店, 阶段 as never);
    return { 目标: 参数.目标 ?? '', 阶段: typeof 完成于 === 'number' && 完成于 >= 状态.步骤开始 ? 阶段 : '未完成', 失败: false };
  }

  任务门店(任务id: string, 步骤序号: number): string | null {
    const 编号 = this.按步骤锚点编号(任务id, 步骤序号);
    if (编号 && Object.hasOwn(商店表, 编号)) return 编号;
    const 步骤 = 原生任务表.find(任务 => 任务.id === 任务id)?.步骤[步骤序号 - 1];
    const 文本 = String(步骤?.参数.目标 ?? '');
    for (const [词, 门店] of 抢劫门店关键词) {
      if (文本.includes(词) && Object.hasOwn(商店表, 门店)) return 门店;
    }
    const 锚点 = this.按步骤锚点(任务id, 步骤序号);
    if (!锚点) return null;
    let 最近: string | null = null;
    let 最近距离 = Infinity;
    for (const [门店, 定义] of Object.entries(商店表)) {
      const 距离 = Math.hypot(定义.x - 锚点.x, 定义.z - 锚点.z);
      if (距离 < 最近距离) { 最近 = 门店; 最近距离 = 距离; }
    }
    return 最近 && 最近距离 <= 60 ? 最近 : null;
  }

  任务实体统计(): readonly string[] {
    return [...this.任务实体.keys()];
  }

  private 任务实体键(playerId: string, 任务id: string, 步骤序号: number): string {
    return `${playerId}:${任务id}:${步骤序号}`;
  }

  private 实体表现类别(类型: 实体类型编号): 任务实体项['kind'] {
    if (类型 === 'lianXiRen' || 类型 === 'luRen') return 'ped';
    if (类型 === 'diRen') return 'enemy';
    if (类型 === 'shiQuWu' || 类型 === 'huoWu' || 类型 === 'lieWu') return 'pickup';
    if (类型 === 'muBiaoZaiJu') return 'vehicle';
    return 'terminal';
  }

  private 实体坐标(锚点: 触发区, 规则: 实体规格['位置规则']): 向量 {
    const 弧度 = (规则.角度度 * Math.PI) / 180;
    return { x: 锚点.x + Math.cos(弧度) * 规则.半径米, y: 规则.高度米, z: 锚点.z + Math.sin(弧度) * 规则.半径米 };
  }

  private 同步任务实体(player: 玩家状态, 任务id: string, 步骤序号: number, 步骤: { 原型: 原型标识; 参数: 原型参数 }): void {
    const 键 = this.任务实体键(player.id, 任务id, 步骤序号);
    if (this.任务实体.has(键)) return;
    const 锚点 = this.按步骤锚点(任务id, 步骤序号);
    const 锚点id = this.按步骤锚点编号(任务id, 步骤序号);
    if (!锚点 || !锚点id) return;
    const 规格结果 = 生成步骤实体({ 任务id, 原型: 步骤.原型, 参数: 步骤.参数, 锚点id });
    const 实体: 任务实体项[] = 规格结果.实体.map((规格) => {
      const 定义 = 按编号取实体类型(规格.类型);
      return {
        id: `任务实体:${player.id}:${任务id}:${步骤序号}:${规格.类型}:${规格.序号}`,
        kind: this.实体表现类别(规格.类型),
        类型: 定义?.中文名 ?? 规格.类型,
        规格: 规格.类型,
        位置规则: 规格.位置规则,
        行为参数: 规格.行为参数,
        position: this.实体坐标(锚点, 规格.位置规则),
        任务id,
        步骤: 步骤序号,
        存活: true,
        生命: 规格.类型 === 'diRen' ? 100 : 1,
        归属玩家: player.id,
        战术: 规格.类型 === 'diRen' ? 新建敌兵战术(规格.序号, 规格.行为参数.敌人类别) : undefined,
        压制值: 0,
        弹匣: 武器表[任务敌人战术参数.武器].magazine,
        开火冷却: 0,
        投雷冷却: 0,
        连发序号: 0,
        上次开火At: 0
      };
    });
    const 载具规格 = 实体.find(项 => 项.规格 === 'muBiaoZaiJu');
    if (载具规格 && /飞机/.test(String(步骤.参数.载具 ?? ''))) {
      const 载具id = `任务飞机:${player.id}:${任务id}:${步骤序号}`;
      if (!this.车辆.has(载具id)) this.车辆.set(载具id, { id: 载具id, kind: 'vehicle', position: { ...载具规格.position }, heading: 0, variant: 'plane', seats: 取载具座位数('plane'), 任务归属: player.id });
      载具规格.行为参数 = { ...载具规格.行为参数, 载具id };
    }
    this.任务实体.set(键, 实体);
  }

  private 任务实体快照(playerId: string): NonNullable<房间快照['missionEntities']> {
    const 领域 = this.原生任务.get(playerId);
    const 快照 = 领域?.快照();
    const 玩家 = this.玩家.get(playerId);
    if (!领域 || !快照 || !玩家) return [];
    const 定义 = 领域.任务定义(快照.任务);
    const 步骤 = 定义?.步骤[快照.当前步骤 - 1];
    if (!步骤) return [];
    this.同步任务实体(玩家, 快照.任务, 快照.当前步骤, 步骤);
    return (this.任务实体.get(this.任务实体键(playerId, 快照.任务, 快照.当前步骤)) ?? []).map(项 => {
      const 状态 = 项.战术 ? 敌兵当前状态(项.战术) : null;
      return {
        id: 项.id, kind: 项.kind, 类型: 项.类型, 规格: 项.规格,
        x: 项.position.x, y: 项.position.y, z: 项.position.z, 存活: 项.存活,
        战术状态: 状态 ?? undefined,
        压制值: Math.round(项.压制值),
        投降: 状态 === 任务敌人战术参数.投降标记
      };
    });
  }

  private 清理任务实体(playerId: string, 任务id?: string): void {
    const 前缀 = 任务id ? `${playerId}:${任务id}:` : `${playerId}:`;
    for (const 键 of [...this.任务实体.keys()]) if (键.startsWith(前缀)) this.任务实体.delete(键);
    for (const 键 of [...this.敌人连续死亡.keys()]) if (键.startsWith(前缀)) this.敌人连续死亡.delete(键);
    for (const 键 of [...this.敌人增援表.keys()]) if (键.startsWith(前缀)) this.敌人增援表.delete(键);
    const 飞机前缀 = 任务id ? `任务飞机:${playerId}:${任务id}:` : `任务飞机:${playerId}:`;
    for (const 编号 of [...this.车辆.keys()]) if (编号.startsWith(飞机前缀)) {
      for (const 玩家 of this.玩家.values()) if (玩家.vehicleId === 编号) { 玩家.vehicleId = null; 玩家.vehicleSeat = 'driver'; 玩家.本地模式 = 'person'; 玩家.移动速度 = 0; }
      this.车辆.delete(编号);
    }
  }

  private 任务交互(player: 玩家状态): boolean {
    const 领域 = this.原生任务.get(player.id);
    const 快照 = 领域?.快照();
    if (!领域 || !快照) return false;
    const 定义 = 领域.任务定义(快照.任务);
    const 步骤 = 定义?.步骤[快照.当前步骤 - 1];
    if (!步骤) return false;
    const 锚点 = this.按步骤锚点(快照.任务, 快照.当前步骤);
    if (!锚点 || Math.hypot(player.position.x - 锚点.x, player.position.z - 锚点.z) > 锚点.半径 + 6) return false;
    const 现在 = this.时钟();
    if (现在 - (this.任务交互时间.get(player.id) ?? -Infinity) < 800) return false;
    if (步骤.原型 === '支付') return this.任务支付(player, 快照.任务, 快照.当前步骤, 步骤);
    if (步骤.原型 === '改装') {
      const 状态 = this.取任务临时(player.id, `${快照.任务}:${快照.当前步骤}`);
      const 载具 = player.vehicleId ? this.车辆.get(player.vehicleId) : null;
      const 已支付 = 状态.支付.size > 0;
      if (!载具 && !已支付) return false;
      this.任务交互时间.set(player.id, 现在);
      状态.改装.add(步骤.参数.对象 ?? '载具');
      this.推进原生任务(player);
      this.日志('info', '原生任务改装', { 玩家: player.id, 任务: 快照.任务, 步骤: 快照.当前步骤, 载具: 载具?.id ?? null, 依据: 载具 ? '载具' : '已支付' });
      return true;
    }
    if (!['交互', '对话', '拾取', '侦察', '拍照', '放置', '护送', '跟随', '制伏'].includes(步骤.原型)) return false;
    this.任务交互时间.set(player.id, 现在);
    this.记录任务动作(player, '交互');
    this.推进原生任务(player);
    this.日志('info', '原生任务交互', { 玩家: player.id, 任务: 快照.任务, 步骤: 快照.当前步骤, 原型: 步骤.原型 });
    return true;
  }

  private 任务支付金额(步骤: { 参数: 原型参数; 描述: string }): number | null {
    const 显式 = 步骤.参数.金额;
    if (Number.isSafeInteger(显式) && (显式 ?? 0) > 0) return 显式!;
    const 匹配 = `${步骤.参数.换取 ?? ''} ${步骤.描述}`.match(/\$(\d[\d,]*)/);
    if (!匹配) return null;
    const 值 = Number(匹配[1].replace(/,/g, ''));
    return Number.isSafeInteger(值) && 值 > 0 ? 值 : null;
  }

  private 任务支付(player: 玩家状态, 任务id: string, 步骤序号: number, 步骤: { 参数: 原型参数; 描述: string }): boolean {
    const 金额 = this.任务支付金额(步骤);
    const 状态 = this.取任务临时(player.id, `${任务id}:${步骤序号}`);
    const 收款方 = 步骤.参数.收款方 ?? '';
    const 储蓄类 = /储蓄|savings/i.test(收款方);
    const 银行类 = 储蓄类 || /银行|BuckMe|支票账户|bank/i.test(收款方);
    if (银行类 && !储蓄类) {
      const 规范 = 规范账户(player.cash, player.bank);
      player.cash = 规范.现金;
      player.bank = 规范.银行;
      const 目标 = 金额 ?? player.cash;
      const 存入 = Math.min(目标, player.cash);
      if (目标 > 0 && 存入 <= 0) return false;
      const 账户 = 存入 > 0 ? 账户存入({ 现金: player.cash, 银行: player.bank }, 存入) : { 现金: player.cash, 银行: player.bank };
      if (!账户) return false;
      player.cash = 账户.现金;
      player.bank = 账户.银行;
      状态.支付.add(收款方);
      this.任务交互时间.set(player.id, this.时钟());
      this.events.push({ type: 'economy:bankChanged', actorId: player.id, payload: { cash: player.cash, bank: player.bank, delta: 存入, reason: `mission:${任务id}:deposit` } });
      this.推进原生任务(player);
      this.日志('info', '原生任务银行存款', { 玩家: player.id, 任务: 任务id, 步骤: 步骤序号, 金额: 存入 });
      return true;
    }
    if (金额 === null) {
      this.任务交互时间.set(player.id, this.时钟());
      状态.支付.add(收款方);
      this.日志('warn', '任务支付降级', { 玩家: player.id, 任务: 任务id, 步骤: 步骤序号, 原因: '任务数据无可核价金额' });
      this.推进原生任务(player);
      return true;
    }
    if (储蓄类) {
      if (player.bank < 金额) return false;
      状态.支付.add(收款方);
      this.任务交互时间.set(player.id, this.时钟());
      this.events.push({ type: 'economy:bankChanged', actorId: player.id, payload: { cash: player.cash, bank: player.bank, delta: 0, reason: `mission:${任务id}:savings` } });
      this.推进原生任务(player);
      this.日志('info', '原生任务储蓄转账', { 玩家: player.id, 任务: 任务id, 步骤: 步骤序号, 金额 });
      return true;
    }
    if (!this.分层扣款(player, 金额)) return false;
    状态.支付累计 += 金额;
    状态.支付.add(收款方);
    this.任务交互时间.set(player.id, this.时钟());
    this.events.push({ type: 'economy:cashChanged', actorId: player.id, payload: { cash: player.cash, delta: -金额, reason: `mission:${任务id}` } });
    this.推进原生任务(player);
    this.日志('info', '原生任务支付', { 玩家: player.id, 任务: 任务id, 步骤: 步骤序号, 金额 });
    return true;
  }

  private 任务攻击(player: 玩家状态): boolean {
    const 领域 = this.原生任务.get(player.id);
    const 快照 = 领域?.快照();
    if (!领域 || !快照) return false;
    const 定义 = 领域.任务定义(快照.任务);
    const 步骤 = 定义?.步骤[快照.当前步骤 - 1];
    const 原型 = 步骤?.原型;
    if ((原型 !== '清场' && 原型 !== '追击') || !player.alive || player.vehicleId) return false;
    const 武器 = 武器表[player.weapon];
    if (!player.weapons[player.weapon]) return false;
    const 列表 = this.任务实体.get(this.任务实体键(player.id, 快照.任务, 快照.当前步骤)) ?? [];
    const 可打: 任务实体项['kind'] = 原型 === '追击' ? (步骤?.参数.结果 === '击倒' ? 'ped' : 'vehicle') : 'enemy';
    const 目标 = 列表
      .filter(项 => 项.kind === 可打 && 项.存活)
      .filter(项 => {
        const 距离 = Math.hypot(项.position.x - player.position.x, 项.position.z - player.position.z);
        if (距离 > 武器.range) return false;
        const 方向角 = Math.atan2(项.position.x - player.position.x, 项.position.z - player.position.z);
        return Math.abs(Math.atan2(Math.sin(方向角 - player.heading), Math.cos(方向角 - player.heading))) <= Math.PI / 3;
      })
      .sort((甲, 乙) => Math.hypot(甲.position.x - player.position.x, 甲.position.z - player.position.z) - Math.hypot(乙.position.x - player.position.x, 乙.position.z - player.position.z))[0];
    if (!目标) return false;
    if (!this.武器.开火(player, this.时钟(), false, this.events)) return false;
    if (是武器编号(player.weapon) && player.weapon !== 'fists' && player.weapon !== 'grenade') this.通缉.get(player.id)?.犯罪('shot_fired', player.position, true, this.events);
    if (player.weapon === 'grenade') {
      for (const 项 of 列表) {
        if (项.kind !== 可打 || !项.存活) continue;
        if (Math.hypot(项.position.x - 目标.position.x, 项.position.z - 目标.position.z) > 武器.range) continue;
        项.生命 = Math.max(0, 项.生命 - 武器.damage);
        if (项.生命 <= 0) 项.存活 = false;
      }
    } else {
      目标.生命 = Math.max(0, 目标.生命 - 武器.damage * 武器.pellets);
      this.记录任务敌人压制(player, 目标, Math.hypot(目标.position.x - player.position.x, 目标.position.z - player.position.z));
      if (目标.生命 <= 0) {
        目标.存活 = false;
        this.记录任务敌人阵亡(player, 目标);
      }
    }
    if (原型 === '清场') this.判定清场(player);
    this.推进原生任务(player);
    return true;
  }

  private 判定清场(player: 玩家状态): void {
    const 领域 = this.原生任务.get(player.id);
    const 快照 = 领域?.快照();
    if (!领域 || !快照) return;
    const 定义 = 领域.任务定义(快照.任务);
    const 步骤 = 定义?.步骤[快照.当前步骤 - 1];
    if (步骤?.原型 !== '清场') return;
    const 状态 = this.取任务临时(player.id, `${快照.任务}:${快照.当前步骤}`);
    if (状态.清场) return;
    const 列表 = this.任务实体.get(this.任务实体键(player.id, 快照.任务, 快照.当前步骤)) ?? [];
    if (列表.some(项 => 项.kind === 'enemy' && 项.存活)) return;
    状态.清场 = true;
    const 下一步 = 定义?.步骤[快照.当前步骤];
    if (下一步?.原型 === '送达' && 下一步.参数.物品) this.待发任务物品.set(player.id, { 任务id: 快照.任务, 物品: 下一步.参数.物品 });
  }

  private 任务确认(player: 玩家状态): boolean {
    const 领域 = this.原生任务.get(player.id);
    const 快照 = 领域?.快照();
    if (!领域 || !快照) return false;
    const 定义 = 领域.任务定义(快照.任务);
    const 步骤 = 定义?.步骤[快照.当前步骤 - 1];
    if (!步骤 || 步骤.原型 !== '过场') return false;
    const 状态 = this.取任务临时(player.id, `${快照.任务}:${快照.当前步骤}`);
    状态.场景确认 = true;
    this.推进原生任务(player);
    return true;
  }

  private 任务抉择(player: 玩家状态, 任务id: string, 选项: string): boolean {
    const 领域 = this.原生任务.get(player.id);
    const 快照 = 领域?.快照();
    if (!领域 || !快照 || !选项 || 快照.任务 !== 任务id) return false;
    const 定义 = 领域.任务定义(快照.任务);
    const 步骤 = 定义?.步骤[快照.当前步骤 - 1];
    if (!步骤 || 步骤.原型 !== '抉择') return false;
    if (!(步骤.参数.选项 ?? []).includes(选项)) return false;
    const 状态 = this.取任务临时(player.id, `${快照.任务}:${快照.当前步骤}`);
    状态.已选项 = 选项;
    this.推进原生任务(player);
    return true;
  }

  private 记录任务动作(player: 玩家状态, 类别: '交互' | '支付' | '拾取' | '小游戏', 来源?: { 门店id?: string; 花费?: number; 玩法id?: string; 完赛?: boolean; 名次?: number | null }): void {
    const 领域 = this.原生任务.get(player.id);
    const 快照 = 领域?.快照();
    if (!领域 || !快照) return;
    const 定义 = 领域.任务定义(快照.任务);
    const 步骤 = 定义?.步骤[快照.当前步骤 - 1];
    if (!步骤) return;
    const 锚点 = this.按步骤锚点(快照.任务, 快照.当前步骤);
    const 在锚点附近 = Boolean(锚点) && Math.hypot(player.position.x - 锚点!.x, player.position.z - 锚点!.z) <= 锚点!.半径 + 6;
    const 在玩法场地附近 = 类别 === '小游戏' && typeof 来源?.玩法id === 'string' && this.在玩法场地旁(player, 来源.玩法id);
    if (!在锚点附近 && !在玩法场地附近) return;
    const 状态 = this.取任务临时(player.id, `${快照.任务}:${快照.当前步骤}`);
    const 参数 = 步骤.参数;
    if (类别 === '交互') {
      if (步骤.原型 === '交互') 状态.交互.push({ 对象: 参数.对象 ?? '', 成功: true });
      else if (步骤.原型 === '对话') 状态.对话.push({ 对象: 参数.对象 ?? '', 完成: true });
      else if (步骤.原型 === '拾取') 状态.已拾取.add(参数.物品 ?? '');
      else if (步骤.原型 === '制伏') 状态.目标状态[参数.目标 ?? ''] = 参数.方式 === '击杀' ? '死亡' : 参数.方式 === '击倒' ? '倒地' : 参数.方式 === '摧毁' ? '摧毁' : '被控制';
      else if (步骤.原型 === '拍照') 状态.拍照 += 1;
      else if (步骤.原型 === '放置') 状态.放置 += 1;
      else if (步骤.原型 === '侦察') 状态.侦察 += 1;
      else if (步骤.原型 === '护送') 状态.护送 = true;
      return;
    }
    if (类别 === '支付') {
      if (步骤.原型 === '支付' && (来源?.花费 ?? 0) > 0) 状态.支付.add(参数.收款方 ?? '');
      return;
    }
    if (类别 === '拾取') {
      if (步骤.原型 === '拾取') 状态.已拾取.add(参数.物品 ?? '');
      return;
    }
    if (步骤.原型 === '小游戏' && 来源?.玩法id && (参数.玩法 === 来源.玩法id || 参数.赛事 === 来源.玩法id)) 状态.小游戏 = true;
    if (步骤.原型 === '竞速' && 来源?.玩法id === '竞速') {
      状态.竞速完成 = 来源.完赛 !== false;
      状态.竞速名次 = Number.isFinite(来源.名次) ? Number(来源.名次) : null;
    }
  }

  private 在玩法场地旁(player: 玩家状态, 玩法id: string): boolean {
    const 定义 = Object.hasOwn(玩法定义表, 玩法id) ? 玩法定义表[玩法id as 玩法编号] : null;
    if (!定义) return false;
    return 定义.场地.some(场地 => Math.hypot(player.position.x - 场地.x, player.position.z - 场地.z) <= 8);
  }

  private 当前载具名(player: 玩家状态): string | null {
    if (!player.vehicleId) return null;
    const 载具 = this.车辆.get(player.vehicleId);
    if (!载具) return '载具';
    if (载具.variant === 'boat') return '船';
    if (载具.variant === 'helicopter') return '直升机';
    if (载具.variant === 'plane') return '飞机';
    if (载具.variant === 'bicycle') return '自行车';
    if (载具.variant === 'race') return '摩托';
    return '载具';
  }

  private 匹配载具(期望: string | undefined, 实际: string | null): string | null {
    if (!期望) return 实际;
    if (实际 === null) return null;
    if (实际 === 期望) return 期望;
    const 类别 = (值: string) => /船|艇/.test(值) ? '船' : /直升机/.test(值) ? '直升机' : /飞机/.test(值) ? '飞机' : /自行车/.test(值) ? '自行车' : /摩托/.test(值) ? '摩托' : '载具';
    return 类别(实际) === 类别(期望) ? 期望 : 实际;
  }

  private 最近警察距离(player: 玩家状态): number | null {
    let 最近: number | null = null;
    for (const 警组 of this.警察.values()) {
      for (const 警察 of 警组.values()) {
        const 值 = Math.hypot(警察.position.x - player.position.x, 警察.position.z - player.position.z);
        if (最近 === null || 值 < 最近) 最近 = 值;
      }
    }
    return 最近;
  }

  任务目录快照(): Array<Record<string, unknown>> {
    return [...原生任务表]
      .sort((甲, 乙) => 甲.章节 - 乙.章节 || 甲.章内顺序 - 乙.章内顺序)
      .map(任务 => ({
        id: 任务.id,
        英文原名: 任务.英文原名,
        章节: 任务.章节,
        章内顺序: 任务.章内顺序,
        前置: [...任务.前置],
        步骤: 任务.步骤.map(步 => 步.原型),
        奖励现金: 任务.奖励.现金 ?? 0
      }));
  }

  private 任务进度快照(playerId: string): NonNullable<房间快照['missions']> {
    const 领域 = this.恢复原生任务(playerId);
    const 快照 = 领域.快照();
    const 状态码: Record<string, number> = { 未解锁: 0, 可接: 1, 进行中: 2, 已完成: 3, 失败: 4, 已错过: 5 };
    return 领域.列表()
      .filter(视图 => 视图.状态 !== '未解锁')
      .sort((甲, 乙) => 甲.章节 - 乙.章节 || 甲.章内顺序 - 乙.章内顺序)
      .map(视图 => [视图.id, 状态码[视图.状态] ?? 0, 视图.已完成步骤, 视图.id === 快照?.任务 ? 快照.剩余秒 : null]);
  }

  private 旧任务快照(playerId: string): NonNullable<房间快照['legacyMissions']> {
    return this.恢复任务(playerId).列表(playerId).map(item => ({
      id: String(item.id), titleKey: String(item.titleKey), descriptionKey: String(item.descriptionKey), reward: Number(item.reward), minimumLevel: Number(item.minimumLevel),
      status: String(item.status), steps: Array.isArray(item.steps) ? item.steps.map(String) : [], step: Number(item.step) || 0, 类型: String(item.类型),
      章节: Number(item.章节), 前置: Array.isArray(item.前置) ? item.前置.map(String) : [], 前置满足: Boolean(item.前置满足)
    }));
  }

  private 接任务(player: 玩家状态, missionId: string): boolean {
    if (原生任务编号.has(missionId) && !Object.hasOwn(自拟任务定义表, missionId)) return this.接原生任务(player, missionId);
    const 队友 = this.队伍.get(player.id);
    const 域所有者 = 队友 && this.任务索引.has(队友) ? 队友 : player.id;
    const 任务 = this.恢复任务(域所有者);
    const 等级 = 1 + Object.values(player.missionProgress).filter(进度 => 进度 === 2).length;
    const 队伍编号 = 队友 ? (任务.当前(队友)?.status === 'active' ? 任务.当前(队友)!.partyId : `队伍:${域所有者}`) : `solo:${player.id}`;
    const instance = 任务.接取(player.id, missionId, 队伍编号, 等级);
    if (!instance) return false;
    const 域索引 = this.任务索引.get(域所有者) ?? 域所有者;
    this.任务索引.set(player.id, 域索引);
    if (队友) {
      this.任务索引.set(队友, 域索引);
      任务.接取(队友, missionId, instance.partyId, 等级);
    }
    const 定义 = Object.values(自拟任务定义表).find(item => item.id === missionId);
    const 进度 = player.missionProgress[missionId];
    player.missionProgress[missionId] = 进度 === 2 ? 2 : Math.max(1, 进度 ?? 0);
    if (进度 !== 2) player.任务步骤[missionId] = 0;
    this.events.push({ type: 'mission:started', actorId: player.id, payload: { missionId, instanceId: instance.id, step: 定义?.steps.length ?? 1 } });
    return true;
  }

  private 完成任务(player: 玩家状态): boolean {
    return this.推进任务链(player, true);
  }

  private 自动推进任务(player: 玩家状态): void {
    if (!player.alive) return;
    if (this.有原生任务进度(player)) this.推进原生任务(player);
    if (!this.任务索引.has(player.id)) return;
    this.记录到达观测(player);
    this.推进任务链(player, false);
  }

  private 记录到达观测(player: 玩家状态): void {
    const 任务 = this.恢复任务(player.id);
    const instance = 任务.当前(player.id);
    if (!instance || instance.status !== 'active') return;
    const definition = 自拟任务定义表[instance.id.split(':')[0]];
    const 目标 = definition?.objectives[instance.step];
    if (!目标 || 目标.type !== 'reach') return;
    const 键 = `${instance.id}:${instance.step}`;
    const 记录 = this.到达观测.get(player.id) ?? new Map<string, number>();
    const 在圈内 = Math.hypot(player.position.x - (目标.x ?? 0), player.position.z - (目标.z ?? 0)) <= (目标.radius ?? 30);
    if (!在圈内) {
      记录.delete(键);
      this.到达观测.set(player.id, 记录);
      return;
    }
    if (!记录.has(键)) 记录.set(键, this.时钟());
    this.到达观测.set(player.id, 记录);
  }

  private 推进任务链(player: 玩家状态, 点击触发: boolean): boolean {
    const 任务 = this.恢复任务(player.id);
    const instance = 任务.当前(player.id);
    const definition = instance ? 自拟任务定义表[instance.id.split(':')[0]] : null;
    if (!instance || !definition || instance.status !== 'active' || player.missionProgress[definition.id] === 2) return false;
    const 目标 = definition.objectives[instance.step];
    if (!目标 || !this.任务目标达成(player, 目标, instance, 点击触发)) return false;
    const result = 任务.推进(player.id);
    player.missionProgress[definition.id] = result.completed ? 2 : 1;
    player.任务步骤[definition.id] = instance.step;
    for (const 参与者 of instance.participants) {
      if (参与者 === player.id || !this.玩家.has(参与者)) continue;
      const 队员 = this.玩家.get(参与者)!;
      if (队员.missionProgress[definition.id] !== 2) 队员.missionProgress[definition.id] = 1;
      if (队员.missionProgress[definition.id] !== 2) 队员.任务步骤[definition.id] = instance.step;
    }
    if (!result.completed) {
      this.events.push({ type: 'mission:objective', actorId: player.id, payload: { missionId: definition.id, step: instance.step } });
      return true;
    }
      if (!任务.标记领奖(player.id, definition.id)) {
        任务.回退完成(player.id);
        player.missionProgress[definition.id] = 1;
        player.任务步骤[definition.id] = instance.step;
        return false;
      }
      this.分层入账(player, result.reward, 'mission:reward');
      this.events.push({ type: 'mission:completed', actorId: player.id, payload: { missionId: definition.id, instanceId: result.instanceId, reward: result.reward } });
      for (const 参与者 of instance.participants) {
        if (参与者 === player.id) continue;
        const 队员 = this.玩家.get(参与者);
        if (!任务.标记领奖(参与者, definition.id)) continue;
        if (队员) {
          this.分层入账(队员, result.reward, 'mission:reward');
          队员.missionProgress[definition.id] = 2;
          队员.任务步骤[definition.id] = definition.steps.length;
        }
        if (!队员) {
          this.离线奖励.set(参与者, { missionId: definition.id, reward: result.reward, participants: [...instance.participants] });
          const 离线账户 = 账户入账({ 现金: 0, 银行: 0 }, result.reward);
          const 增量 = { ...初始玩家存档(), cash: 离线账户.现金, bank: 离线账户.银行, missionProgress: { [definition.id]: 2 }, 任务步骤: { [definition.id]: definition.steps.length } } as 玩家存档;
          this.离线存档保存?.(参与者, 增量);
        }
        this.events.push({ type: 'mission:completed', actorId: 参与者, payload: { missionId: definition.id, instanceId: result.instanceId, reward: result.reward } });
      }
      return true;
  }

  private 任务目标达成(player: 玩家状态, 目标: 任务目标 | 赌场目标 | 抢劫目标 | 通缉清零目标, instance: { id: string; step: number; startedAt: number }, 点击触发: boolean): boolean {
    if (目标.type === 'reach') {
      this.记录到达观测(player);
      const 到达 = this.到达观测.get(player.id)?.get(`${instance.id}:${instance.step}`);
      if (!到达) return false;
      const 在圈内 = Math.hypot(player.position.x - (目标.x ?? 0), player.position.z - (目标.z ?? 0)) <= (目标.radius ?? 30);
      void 点击触发;
      return 在圈内;
    }
    if (目标.type === 'enterVehicle') return player.vehicleId !== null;
    if (目标.type === '抢劫') {
      const 完成于 = this.抢劫.里程碑查询(player.id, 目标.shopId, 目标.阶段);
      return typeof 完成于 === 'number' && 完成于 >= instance.startedAt;
    }
    if (目标.type === '通缉清零') return player.wantedLevel === 0;
    if (目标.type === 'interact' && 目标.targetId === 'casino-table') return (this.赌场任务记录.get(player.id)?.size ?? 0) > 0;
    if (目标.type === 'interact') return Math.hypot(player.position.x - (目标.x ?? 0), player.position.z - (目标.z ?? 0)) <= (目标.radius ?? 4);
    return false;
  }

  private 死亡放弃任务(player: 玩家状态): void {
    const 领域 = this.原生任务.get(player.id);
    if (领域?.当前任务()) {
      const 任务id = 领域.当前任务()!;
      领域.放弃('死亡');
      player.missionProgress[任务id] = 0;
      player.任务步骤[任务id] = 0;
      this.同步原生任务(player, 领域);
      this.任务临时.delete(player.id);
      this.清理任务实体(player.id, 任务id);
      this.待发任务物品.delete(player.id);
      const 失败视图 = 领域.列表().find(视图 => 视图.id === 任务id);
      this.events.push({ type: 'mission:failed', actorId: player.id, payload: { missionId: 任务id, reason: '死亡', 检查点: 失败视图?.检查点 ?? 0, 失败次数: 失败视图?.失败次数 ?? 0, 可跳过: 失败视图?.可跳过 ?? false, 奖励折扣: 失败视图?.奖励折扣 ?? 1 } });
      return;
    }
    const 任务 = this.恢复任务(player.id);
    const instance = 任务.当前(player.id);
    const definition = instance ? 自拟任务定义表[instance.id.split(':')[0]] : null;
    if (!instance || !definition || instance.status !== 'active' || !definition.失败条件?.死亡失败) return;
    const 死亡检查点 = Math.max(0, Math.floor(Number(instance.step) || 0));
    this.放弃任务(player);
    this.events.push({ type: 'mission:failed', actorId: player.id, payload: { missionId: definition.id, reason: 'death', 检查点: 死亡检查点, 失败次数: 0, 可跳过: false } });
  }

  private 任务目标快照(playerId: string): Array<Record<string, unknown>> {
    const 领域 = this.原生任务.get(playerId);
    const 快照 = 领域?.快照();
    if (领域 && 快照) {
      const 定义 = 领域.任务定义(快照.任务);
      const 步骤 = 定义?.步骤[快照.当前步骤 - 1];
      const 锚点 = this.按步骤锚点(快照.任务, 快照.当前步骤);
      return 步骤 ? [{
        任务id: 快照.任务,
        原型: 快照.原型,
        步骤key: `任务.原生.${快照.任务}.步骤.${快照.当前步骤}`,
        ...(锚点 ? { x: 锚点.x, z: 锚点.z, 半径: 锚点.半径 } : {}),
        ...(步骤.原型 === '抉择' ? { 选项: (步骤.参数.选项 ?? []).map((_, 序号) => `任务.原生.${快照.任务}.选项.${快照.当前步骤}.${序号 + 1}`) } : {})
      }] : [];
    }
    const 任务 = this.恢复任务(playerId);
    const instance = 任务.当前(playerId);
    if (!instance) return [];
    const 定义 = 自拟任务定义表[instance.id.split(':')[0]];
    return 定义 ? 定义.objectives.map((目标: 任务目标 | 赌场目标 | 抢劫目标 | 通缉清零目标) => ({ x: 目标.x, z: 目标.z, radius: 目标.radius })) : [];
  }

  private 放弃任务(player: 玩家状态): boolean {
    const 领域 = this.原生任务.get(player.id);
    if (领域?.当前任务()) {
      const 任务id = 领域.当前任务()!;
      if (!领域.放弃('主动')) return false;
      player.missionProgress[任务id] = 0;
      player.任务步骤[任务id] = 0;
      this.任务临时.delete(player.id);
      this.清理任务实体(player.id, 任务id);
      this.待发任务物品.delete(player.id);
      this.同步原生任务(player, 领域);
      this.events.push({ type: 'mission:aborted', actorId: player.id, payload: { missionId: 任务id } });
      this.日志('info', '原生任务放弃', { 玩家: player.id, 任务: 任务id });
      return true;
    }
    const 任务 = this.恢复任务(player.id);
    const instance = 任务.当前(player.id);
    const result = 任务.放弃(player.id);
    if (!result || !instance) return false;
    const missionId = instance.id.split(':')[0];
    for (const 参与者 of instance.participants) {
      const 成员 = this.玩家.get(参与者);
      if (成员 && 成员.missionProgress[missionId] !== 2) { 成员.missionProgress[missionId] = 0; 成员.任务步骤[missionId] = 0; }
    }
    this.events.push({ type: 'mission:aborted', actorId: player.id, payload: { missionId, instanceId: instance.id } });
    return true;
  }

  private 恢复任务(id: string): 任务领域 {
    const 已有 = this.任务索引.get(id);
    if (已有 && this.任务.has(已有)) return this.任务.get(已有)!;
    const 直接 = this.任务.get(id);
    if (直接) { this.任务索引.set(id, id); return 直接; }
    const 任务 = new 任务领域(自拟任务定义表, this.时钟);
    this.任务.set(id, 任务);
    this.任务索引.set(id, id);
    const player = this.玩家.get(id);
    for (const [missionId, 进度] of Object.entries(player?.missionProgress ?? {})) {
      if (进度 === 2) {
        const 定义 = 自拟任务定义表[missionId];
        if (定义 && 任务.恢复进度(id, `${missionId}:restored:${id}`, 定义.steps.length, 'completed')) 任务.标记领奖(id, missionId);
      }
      if (进度 !== 1) continue;
      const 定义 = 自拟任务定义表[missionId];
      if (定义) 任务.恢复进度(id, `${missionId}:restored:${id}`, player?.任务步骤[missionId] ?? 0, 'active');
    }
    return 任务;
  }

  private 购买筹码(player: 玩家状态, amount: number): boolean {
    if (!Number.isSafeInteger(amount) || amount < 0 || amount > player.cash || amount > 最大筹码 - (this.筹码.get(player.id) ?? 0)) return false;
    if (!this.在赌场附近(player)) return false;
    const 检查 = 经济领域.检查转换(this.筹码转换记录.get(player.id) ?? [], amount, this.时钟());
    if (!检查.ok) return false;
    if (amount > 0) this.筹码转换记录.set(player.id, 检查.记录);
    if (!this.分层扣款(player, amount)) return false;
    this.筹码.set(player.id, (this.筹码.get(player.id) ?? 0) + amount);
    this.events.push({ type: 'economy:cashChanged', actorId: player.id, payload: { cash: player.cash, delta: -amount, reason: 'casino:buy' } });
    return true;
  }

  private 兑换筹码(player: 玩家状态, amount: number): boolean {
    const chips = this.筹码.get(player.id) ?? 0;
    if (!Number.isSafeInteger(amount) || amount < 0 || amount > chips || player.cash + player.bank + amount > 最大现金) return false;
    if (!this.在赌场附近(player)) return false;
    const 检查 = 经济领域.检查转换(this.筹码转换记录.get(player.id) ?? [], amount, this.时钟());
    if (!检查.ok) return false;
    if (amount > 0) this.筹码转换记录.set(player.id, 检查.记录);
    this.筹码.set(player.id, chips - amount);
    this.分层入账(player, amount, 'casino:cashout');
    this.events.push({ type: 'economy:cashChanged', actorId: player.id, payload: { cash: player.cash, delta: amount, reason: 'casino:cashout' } });
    return true;
  }

  private 在赌场附近(player: 玩家状态): boolean {
    return Math.hypot(player.position.x - 4, player.position.z - 480) <= 60;
  }

  private 赌博(player: 玩家状态, gameId: string, bet: number, 局标识?: string): boolean {
    if (!this.在赌场附近(player)) return false;
    if (局标识 !== undefined) {
      if (typeof 局标识 !== 'string' || 局标识.length < 1 || 局标识.length > 128) return false;
      const 已用 = this.赌局序号.get(player.id) ?? new Set<string>();
      if (已用.has(局标识)) {
        const 已有事件 = this.赌局结果.get(`${player.id}:${局标识}`);
        if (已有事件) this.events.push({ ...已有事件, payload: { ...已有事件.payload } });
        return false;
      }
      已用.add(局标识);
      this.赌局序号.set(player.id, 已用);
      if (已用.size > 512) {
        已用.clear();
        for (const 键 of [...this.赌局结果.keys()]) {
          if (键.startsWith(`${player.id}:`)) this.赌局结果.delete(键);
        }
      }
    }
    if (gameId === 'wheel') {
      const 随机序号 = ++this.赌局计数;
      const 轮次 = 局标识 ?? `${player.id}:${this.tickCount}:${随机序号}`;
      const 事件: 领域事件 = { type: 'casino:result', actorId: player.id, payload: { gameId, won: false, delta: 0, balance: this.筹码.get(player.id) ?? 0, outcome: 'unsupported', roundId: 轮次 } };
      this.events.push(事件);
      const 结果键 = `${player.id}:${局标识}`;
      this.赌局结果.delete(结果键);
      return true;
    }
    const result = this.赌场.游玩(gameId as 赌场游戏, this.筹码.get(player.id) ?? 0, bet);
    if (!result || result.balance > 最大筹码) {
       this.赌局序号.get(player.id)?.delete(局标识!);
      return false;
    }
    if (result.won && gameId === 'blackjack') {
      const 完成局 = this.赌场任务记录.get(player.id) ?? new Set<string>();
      完成局.add(result.roundId);
      this.赌场任务记录.set(player.id, 完成局);
    }
    this.筹码.set(player.id, result.balance);
    const 事件: 领域事件 = { type: 'casino:result', actorId: player.id, payload: { ...result, roundId: 局标识 ?? result.roundId } };
    this.events.push(事件);
    this.赌局结果.set(`${player.id}:${局标识}`, 事件);
    return true;
  }

  队伍拒绝(id: string): 队伍拒绝码 | null {
    return this.队伍拒绝原因.get(id) ?? null;
  }

  取队伍快照(id: string): 队伍视图类型 | null {
    return 取队伍视图(this.队伍状态, id);
  }

  取队伍邀请(id: string): 队伍邀请视图[] {
    return 取玩家邀请列表(this.队伍状态, id, this.time);
  }

  private 拒绝队伍(玩家id: string, 码: 队伍拒绝码, 细节: Record<string, unknown> = {}): false {
    this.队伍拒绝原因.set(玩家id, 码);
    this.日志('warn', '队伍操作被拒', { 玩家: 玩家id, 原因: 码, ...细节 });
    return false;
  }

  private 确保队伍(playerId: string): string | null {
    const 现有 = 取队伍视图(this.队伍状态, playerId);
    if (现有) return 现有.队伍id;
    const 结果 = 建队伍领域(this.队伍状态, playerId, this.time);
    if (!结果.ok) {
      this.队伍拒绝原因.set(playerId, 结果.码);
      return null;
    }
    return 结果.队伍.id;
  }

  private 同步队友缓存(): void {
    for (const 玩家id of [...this.队伍.keys()]) if (!取队伍视图(this.队伍状态, 玩家id)) this.队伍.delete(玩家id);
    for (const 队伍 of Object.values(this.队伍状态.队伍表)) {
      for (const 成员 of 队伍.成员) {
        const 队友 = 队伍.成员.find(项 => 项.id !== 成员.id)?.id;
        if (队友) this.队伍.set(成员.id, 队友);
        else this.队伍.delete(成员.id);
      }
    }
  }

  private 广播队伍(队伍id: string, 类型: string, 触发者: string, 载荷: Record<string, unknown>, 额外: readonly string[] = []): void {
    const 成员 = [...new Set([...队伍成员id列表(this.队伍状态, 队伍id), ...额外])].filter(id => this.玩家.has(id));
    if (!成员.length) return;
    const 事件: 领域事件 = { type: 类型, actorId: 触发者, payload: { ...载荷, 队伍id, 成员 } };
    this.events.push(事件);
    this.收件人缓存.set(事件, 成员);
  }

  private 邀请玩家(fromId: string, toId: string): boolean {
    this.队伍拒绝原因.delete(fromId);
    if (fromId === toId) return this.拒绝队伍(fromId, 'TEAM_SELF');
    if (!this.玩家.has(toId) || this.玩家.size >= 世界房间.容量) return this.拒绝队伍(fromId, 'TEAM_TARGET_MISSING', { 目标: toId });
    if (this.tickCount - (this.上次邀请.get(fromId) ?? -Infinity) < 世界房间.邀请间隔 * 20) return this.拒绝队伍(fromId, 'TEAM_COOLDOWN', { 目标: toId });
    if ([...this.邀请.values()].filter(invite => invite.fromId === fromId || invite.toId === fromId).length >= 世界房间.邀请上限) return this.拒绝队伍(fromId, 'TEAM_INVITE_LIMIT');
    const 队伍id = this.确保队伍(fromId);
    if (!队伍id) return false;
    const 结果 = 邀请加入队伍(this.队伍状态, fromId, toId, true, this.time);
    if (!结果.ok) return this.拒绝队伍(fromId, 结果.码, { 目标: toId });
    const id = `${fromId}:${toId}:${this.tickCount}`;
    this.邀请.set(id, { id, fromId, toId, expiresAt: this.time + 30, 队伍邀请id: 结果.邀请.id });
    this.上次邀请.set(fromId, this.tickCount);
    this.events.push({ type: 'room:invite', actorId: fromId, targetId: toId, payload: { inviteId: id, 队伍邀请id: 结果.邀请.id, 队伍id } });
    this.广播队伍(队伍id, 'team:invited', fromId, { 队伍: 取队伍视图(this.队伍状态, fromId) }, [toId]);
    return true;
  }

  private 接受邀请(playerId: string, inviteId: string): boolean {
    this.队伍拒绝原因.delete(playerId);
    const invite = this.邀请.get(inviteId);
    if (!invite || invite.toId !== playerId) return this.拒绝队伍(playerId, 'TEAM_INVITE_MISSING', { 邀请: inviteId });
    if (invite.expiresAt <= this.time) {
      this.邀请.delete(inviteId);
      return this.拒绝队伍(playerId, 'TEAM_INVITE_EXPIRED', { 邀请: inviteId });
    }
    if (!invite.队伍邀请id) return this.拒绝队伍(playerId, 'TEAM_INVITE_MISSING', { 邀请: inviteId });
    const 结果 = 接受队伍邀请(this.队伍状态, playerId, invite.队伍邀请id, this.time);
    if (!结果.ok) {
      if (结果.码 === 'TEAM_INVITE_EXPIRED') this.邀请.delete(inviteId);
      return this.拒绝队伍(playerId, 结果.码, { 邀请: inviteId });
    }
    this.邀请.delete(inviteId);
    this.同步队友缓存();
    const 视图 = 取队伍视图(this.队伍状态, playerId);
    this.广播队伍(结果.队伍.id, 'team:joined', playerId, { 队伍: 视图, 玩家: playerId });
    this.events.push({ type: 'room:invite:accepted', actorId: playerId, payload: { inviteId, fromId: invite.fromId, roomId: this.id } });
    this.日志('info', '队伍邀请已接受', { 玩家: playerId, 队伍: 结果.队伍.id, 邀请人: invite.fromId });
    return true;
  }

  private 拒绝队伍邀请(playerId: string, inviteId: string): boolean {
    this.队伍拒绝原因.delete(playerId);
    const invite = this.邀请.get(inviteId);
    if (!invite || invite.toId !== playerId) return this.拒绝队伍(playerId, 'TEAM_INVITE_MISSING', { 邀请: inviteId });
    this.邀请.delete(inviteId);
    if (invite.队伍邀请id) 拒绝队伍邀请(this.队伍状态, playerId, invite.队伍邀请id, this.time);
    this.events.push({ type: 'team:declined', actorId: playerId, targetId: invite.fromId, payload: { 邀请: inviteId } });
    this.日志('info', '队伍邀请已拒绝', { 玩家: playerId, 邀请人: invite.fromId });
    return true;
  }

  private 退出队伍(playerId: string): boolean {
    this.队伍拒绝原因.delete(playerId);
    const 当前 = 取队伍视图(this.队伍状态, playerId);
    if (!当前) return this.拒绝队伍(playerId, 'TEAM_NOT_IN');
    const 结果 = 离开队伍领域(this.队伍状态, playerId, this.time);
    if (!结果.ok) return this.拒绝队伍(playerId, 结果.码);
    this.同步队友缓存();
    for (const [键, 邀请] of this.邀请) if (邀请.fromId === playerId) this.邀请.delete(键);
    this.广播队伍(当前.队伍id, 'team:left', playerId, { 玩家: playerId, 新队长: 结果.新队长 ?? null, 解散: 结果.解散 }, [playerId]);
    if (结果.解散) {
      const 事件: 领域事件 = { type: 'team:disbanded', actorId: playerId, payload: { 队伍id: 当前.队伍id } };
      this.events.push(事件);
      this.收件人缓存.set(事件, [playerId]);
    }
    this.日志('info', '退出队伍', { 玩家: playerId, 队伍: 当前.队伍id, 解散: 结果.解散 });
    return true;
  }

  private 离线退队(playerId: string): void {
    const 当前 = 取队伍视图(this.队伍状态, playerId);
    if (!当前) return;
    const 结果 = 离开队伍领域(this.队伍状态, playerId, this.time);
    if (!结果.ok) return;
    this.同步队友缓存();
    for (const [键, 邀请] of this.邀请) if (邀请.fromId === playerId || 邀请.toId === playerId) this.邀请.delete(键);
    this.广播队伍(当前.队伍id, 'team:left', playerId, { 玩家: playerId, 新队长: 结果.新队长 ?? null, 解散: 结果.解散 });
    this.日志('info', '离线退队', { 玩家: playerId, 队伍: 当前.队伍id, 解散: 结果.解散 });
  }

  private 踢出队员(playerId: string, 目标id: string): boolean {
    this.队伍拒绝原因.delete(playerId);
    const 当前 = 取队伍视图(this.队伍状态, playerId);
    if (!当前) return this.拒绝队伍(playerId, 'TEAM_NOT_IN');
    const 结果 = 踢出队员领域(this.队伍状态, playerId, 目标id, this.time);
    if (!结果.ok) return this.拒绝队伍(playerId, 结果.码, { 目标: 目标id });
    this.同步队友缓存();
    this.广播队伍(当前.队伍id, 'team:kicked', playerId, { 玩家: 目标id }, [目标id]);
    this.日志('info', '踢出队员', { 队长: playerId, 成员: 目标id, 队伍: 当前.队伍id });
    return true;
  }

  private 转让队长(playerId: string, 目标id: string): boolean {
    this.队伍拒绝原因.delete(playerId);
    const 当前 = 取队伍视图(this.队伍状态, playerId);
    if (!当前) return this.拒绝队伍(playerId, 'TEAM_NOT_IN');
    const 结果 = 转移队长领域(this.队伍状态, playerId, 目标id);
    if (!结果.ok) return this.拒绝队伍(playerId, 结果.码, { 目标: 目标id });
    this.广播队伍(当前.队伍id, 'team:leader', playerId, { 队长: 目标id });
    this.日志('info', '转移队长', { 原队长: playerId, 新队长: 目标id, 队伍: 当前.队伍id });
    return true;
  }
}

function 事件收件人(event: 领域事件): string[] {
  if (event.type === 'room:invite' || event.type === 'team:invited' || event.type === 'team:declined' || event.type === 'player:wave' || event.type === 'team:formed') return [event.actorId, event.targetId].filter((id): id is string => typeof id === 'string');
  return event.actorId ? [event.actorId] : [];
}

function 距离(a: 向量, b: 向量): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

function 解析转盘值(请求: string): number | undefined {
  if (!请求.startsWith('box:')) return undefined;
  const 数值 = Number(请求.slice(4));
  return Number.isSafeInteger(数值) && 数值 >= 0 && 数值 <= 1000 ? 数值 / 1000 : undefined;
}
