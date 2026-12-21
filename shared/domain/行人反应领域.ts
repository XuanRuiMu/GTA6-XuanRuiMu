import { 街面叙事参数 } from './街面叙事参数.js';

export const 行人反应表 = Object.freeze(['逃', '反抗', '报警', '拍摄', '围观', '无视'] as const);
export type 行人反应 = (typeof 行人反应表)[number];

export const 行人性格表 = Object.freeze(['怯懦', '强硬', '好奇', '公民'] as const);
export type 行人性格 = (typeof 行人性格表)[number];

export const 反应事件表 = Object.freeze(['枪响', '斗殴', '抢劫', '撞人', '报案'] as const);
export type 反应事件 = (typeof 反应事件表)[number];

export const 恐惧事件表 = Object.freeze(['枪响', '斗殴', '抢劫'] as const);
export type 恐惧事件 = (typeof 恐惧事件表)[number];

export type 行为优先级 = '恐惧' | '挑衅' | '让行' | '日常';

export const 让行参数 = 街面叙事参数.路权.让行;

export interface 让行输入 {
  路权等级: number;
  距玩家米: number;
  玩家在前方米: number;
  冷却中: boolean;
  让行中?: boolean;
}

export interface 让行结论 {
  让行: boolean;
  绕行: boolean;
  侧目: boolean;
  注视: boolean;
  原因: string[];
}

function 无让行结论(原因: string[]): 让行结论 {
  return { 让行: false, 绕行: false, 侧目: false, 注视: false, 原因 };
}

const 走廊外结论: 让行结论 = Object.freeze({ 让行: false, 绕行: false, 侧目: false, 注视: false, 原因: Object.freeze(['不在走廊']) } as 让行结论);
const 走廊外侧目结论: 让行结论 = Object.freeze({ 让行: false, 绕行: false, 侧目: true, 注视: true, 原因: Object.freeze(['不在走廊', '侧目']) } as 让行结论);

export function 是恐惧事件(值: unknown): 值 is 恐惧事件 {
  return typeof 值 === 'string' && (恐惧事件表 as readonly string[]).includes(值);
}

export function 行为优先级判定(事件: unknown, 让行中: boolean, 挑衅中 = false): 行为优先级 {
  if (是恐惧事件(事件)) return '恐惧';
  if (挑衅中 === true) return '挑衅';
  return 让行中 === true ? '让行' : '日常';
}

export function 让行判定(输入: 让行输入): 让行结论 {
  const 等级 = Math.max(0, Math.min(4, Math.floor(有限(输入?.路权等级, 0))));
  const 距 = 有限(输入?.距玩家米, Number.POSITIVE_INFINITY);
  const 前方米 = 有限(输入?.玩家在前方米, 0);
  if (输入?.冷却中 === true) return 无让行结论(['冷却中']);
  const 侧目 = 距 <= 让行参数.侧目米;
  const 远处侧目 = 侧目 && 等级 >= 3;
  const 让行中 = 输入?.让行中 === true;
  const 界 = 让行中 ? 让行参数.保持米 : 让行参数.走廊米;
  if (!(距 >= 0) || 距 > 界) return 远处侧目 ? 走廊外侧目结论 : 走廊外结论;
  if (!(前方米 > 0)) return 远处侧目 ? 走廊外侧目结论 : 走廊外结论;
  if (等级 < 让行参数.压力门槛) return 无让行结论(['压力不足']);
  const 绕行 = 等级 >= 2;
  const 原因 = [让行中 ? '保持让行' : '走廊内'];
  if (绕行) 原因.push('绕行');
  if (侧目) 原因.push('侧目');
  return { 让行: true, 绕行, 侧目, 注视: 侧目, 原因 };
}

export type 反应图标 = '电话' | '相机';

export interface 反应表现 {
  停留: boolean;
  逼近: boolean;
  图标: 反应图标 | null;
  冷却秒: number;
  名额: number;
}

export const 行人反应参数 = Object.freeze({
  反应半径米: 16,
  拍摄半径米: 14,
  围观半径米: 16,
  反抗半径米: 10,
  报案观望半径米: 12,
  反抗逼近米: 3.2,
  反抗贴脸米: 1.9,
  反抗出手间隔秒: 1.1,
  反抗速度: 4.8,
  反应延迟最短秒: 0.15,
  反应延迟最长秒: 0.9,
  停留最短秒: 4,
  停留最长秒: 8,
  通缉偏置星: 2,
  近距离米: 5,
  远距离米: 12,
  基础权重: Object.freeze({
    怯懦: Object.freeze({ 逃: 50, 反抗: 2, 报警: 8, 拍摄: 6, 围观: 8, 无视: 26 }),
    强硬: Object.freeze({ 逃: 14, 反抗: 34, 报警: 4, 拍摄: 6, 围观: 8, 无视: 34 }),
    好奇: Object.freeze({ 逃: 16, 反抗: 4, 报警: 5, 拍摄: 30, 围观: 30, 无视: 15 }),
    公民: Object.freeze({ 逃: 16, 反抗: 6, 报警: 45, 拍摄: 10, 围观: 8, 无视: 15 })
  }),
  表现: Object.freeze({
    逃: Object.freeze({ 停留: false, 逼近: false, 图标: null, 冷却秒: 5, 名额: 72 }),
    反抗: Object.freeze({ 停留: false, 逼近: true, 图标: null, 冷却秒: 8, 名额: 4 }),
    报警: Object.freeze({ 停留: true, 逼近: false, 图标: '电话', 冷却秒: 10, 名额: 4 }),
    拍摄: Object.freeze({ 停留: true, 逼近: false, 图标: '相机', 冷却秒: 9, 名额: 5 }),
    围观: Object.freeze({ 停留: true, 逼近: false, 图标: null, 冷却秒: 6, 名额: 14 }),
    无视: Object.freeze({ 停留: false, 逼近: false, 图标: null, 冷却秒: 2, 名额: 480 })
  } as Readonly<Record<行人反应, 反应表现>>)
});

export interface 反应输入 {
  性格: 行人性格;
  事件: 反应事件;
  距事件米: number;
  看见: boolean;
  玩家持枪: boolean;
  玩家在车: boolean;
  通缉星: number;
  有同伴: boolean;
  受威胁: boolean;
  冷却中: boolean;
}

export interface 反应结论 {
  反应: 行人反应;
  延迟秒: number;
  持续秒: number;
  原因: string[];
}

function 有限(值: unknown, 兜底: number): number {
  const 数 = Number(值);
  return Number.isFinite(数) ? 数 : 兜底;
}

export function 是行人反应(值: unknown): 值 is 行人反应 {
  return typeof 值 === 'string' && (行人反应表 as readonly string[]).includes(值);
}

export function 是行人性格(值: unknown): 值 is 行人性格 {
  return typeof 值 === 'string' && (行人性格表 as readonly string[]).includes(值);
}

export function 是反应事件(值: unknown): 值 is 反应事件 {
  return typeof 值 === 'string' && (反应事件表 as readonly string[]).includes(值);
}

export function 取行人性格(编号: unknown): 行人性格 {
  const 号 = Math.floor(Math.abs(有限(编号, 0)));
  const 混 = (号 * 2654435761 + 2246822519) >>> 0;
  const 位 = ((混 ^ (混 >>> 15)) % 1000) / 1000;
  if (位 < 0.45) return '怯懦';
  if (位 < 0.6) return '强硬';
  if (位 < 0.85) return '好奇';
  return '公民';
}

export function 反应表现(反应: unknown): 反应表现 {
  return 是行人反应(反应) ? 行人反应参数.表现[反应] : 行人反应参数.表现.无视;
}

export function 反应冷却秒(反应: unknown): number {
  return 反应表现(反应).冷却秒;
}

export function 反应名额(反应: unknown): number {
  return 反应表现(反应).名额;
}

export function 反应图标(反应: unknown): 反应图标 | null {
  return 反应表现(反应).图标;
}

export function 需要停留(反应: unknown): boolean {
  return 反应表现(反应).停留;
}

export function 会逼近(反应: unknown): boolean {
  return 反应表现(反应).逼近;
}

interface 权重规则 {
  名: string;
  成立: boolean;
  系数: Partial<Record<行人反应, number>>;
}

function 规则集(输入: 反应输入, 通缉星: number, 距: number): 权重规则[] {
  const 近 = 距 <= 行人反应参数.近距离米;
  const 远 = 距 >= 行人反应参数.远距离米;
  return [
    { 名: '枪响', 成立: 输入.事件 === '枪响', 系数: { 逃: 1.5, 反抗: 0.5, 报警: 1.15, 拍摄: 0.85, 围观: 0.6 } },
    { 名: '斗殴', 成立: 输入.事件 === '斗殴', 系数: { 逃: 0.8, 反抗: 1.5, 报警: 1.2, 拍摄: 1.1, 围观: 1.6 } },
    { 名: '抢劫', 成立: 输入.事件 === '抢劫', 系数: { 逃: 1.05, 反抗: 0.9, 报警: 1.4, 拍摄: 1.15, 围观: 0.9 } },
    { 名: '撞人', 成立: 输入.事件 === '撞人', 系数: { 逃: 0.9, 反抗: 0.4, 报警: 1.6, 拍摄: 1.25, 围观: 1.35 } },
    { 名: '报案联动', 成立: 输入.事件 === '报案', 系数: { 逃: 0, 反抗: 0, 拍摄: 0, 围观: 0 } },
    { 名: '玩家持枪', 成立: 输入.玩家持枪 === true, 系数: { 逃: 1.35, 反抗: 0.3, 报警: 1.2, 拍摄: 0.75, 围观: 0.65 } },
    { 名: '玩家在车', 成立: 输入.玩家在车 === true, 系数: { 反抗: 0.15 } },
    { 名: '高星通缉', 成立: 通缉星 >= 行人反应参数.通缉偏置星, 系数: { 逃: 1.05, 反抗: 0.5, 报警: 0.55, 拍摄: 1.2, 围观: 1.15 } },
    { 名: '贴身', 成立: 近, 系数: { 逃: 1.1, 反抗: 1.35, 拍摄: 0.6, 围观: 0.5 } },
    { 名: '远处', 成立: 远, 系数: { 反抗: 0.25, 拍摄: 0.85, 围观: 1.1 } },
    { 名: '有同伴', 成立: 输入.有同伴 === true, 系数: { 逃: 0.95, 反抗: 1.9, 报警: 1.1 } },
    { 名: '直接受威胁', 成立: 输入.受威胁 === true, 系数: { 逃: 1.2, 反抗: 2.2, 报警: 0.6, 拍摄: 0.3, 围观: 0.2 } }
  ];
}

export function 反应权重(输入: 反应输入): Record<行人反应, number> {
  const 结果: Record<行人反应, number> = { 逃: 0, 反抗: 0, 报警: 0, 拍摄: 0, 围观: 0, 无视: 0 };
  const 性格 = 是行人性格(输入?.性格) ? 输入.性格 : '怯懦';
  const 距 = 有限(输入?.距事件米, Number.POSITIVE_INFINITY);
  if (输入?.看见 !== true || !(距 >= 0) || 距 > 行人反应参数.反应半径米) {
    结果.无视 = 1;
    return 结果;
  }
  if (输入.冷却中 === true) {
    结果.无视 = 1;
    return 结果;
  }
  const 基础 = 行人反应参数.基础权重[性格];
  for (const 反应 of 行人反应表) 结果[反应] = 基础[反应];
  const 通缉星 = Math.max(0, Math.min(5, 有限(输入.通缉星, 0)));
  for (const 规则 of 规则集(输入, 通缉星, 距)) {
    if (!规则.成立) continue;
    for (const 反应 of 行人反应表) {
      const 倍 = 规则.系数[反应];
      if (倍 !== undefined) 结果[反应] *= 倍;
    }
  }
  if (距 > 行人反应参数.拍摄半径米) 结果.拍摄 = 0;
  if (距 > 行人反应参数.围观半径米) 结果.围观 = 0;
  if (距 > 行人反应参数.反抗半径米) 结果.反抗 = 0;
  for (const 反应 of 行人反应表) if (!(结果[反应] > 0)) 结果[反应] = 0;
  if (!(结果.无视 > 0)) 结果.无视 = 0;
  return 结果;
}

function 权重和(权重: Record<行人反应, number>): number {
  let 和 = 0;
  for (const 反应 of 行人反应表) 和 += 权重[反应];
  return 和;
}

export function 反应概率(权重: Record<行人反应, number>): Record<行人反应, number> {
  const 和 = 权重和(权重);
  const 结果: Record<行人反应, number> = { 逃: 0, 反抗: 0, 报警: 0, 拍摄: 0, 围观: 0, 无视: 0 };
  if (!(和 > 0)) {
    结果.无视 = 1;
    return 结果;
  }
  for (const 反应 of 行人反应表) 结果[反应] = 权重[反应] / 和;
  return 结果;
}

export function 反应持续秒(反应: unknown, 抽样: unknown): number {
  const 值 = Math.max(0, Math.min(0.999999, 有限(抽样, 0)));
  if (反应 === '反抗') {
    const 短 = 行人反应参数.停留最短秒 * 0.75;
    return 短 + (行人反应参数.停留最长秒 * 0.8 - 短) * 值;
  }
  if (反应 === '报警') return 2 + 3 * 值;
  return 行人反应参数.停留最短秒 + (行人反应参数.停留最长秒 - 行人反应参数.停留最短秒) * 值;
}

export function 反应延迟秒(反应: unknown, 抽样: unknown): number {
  const 值 = Math.max(0, Math.min(0.999999, 有限(抽样, 0)));
  const 短 = 行人反应参数.反应延迟最短秒;
  const 长 = 行人反应参数.反应延迟最长秒;
  const 系数 = 反应 === '逃' ? 0.45 : 反应 === '反抗' ? 0.35 : 1;
  return (短 + (长 - 短) * 值) * 系数;
}

export function 选择行人反应(输入: 反应输入, 抽样: unknown): 反应结论 {
  const 权重 = 反应权重(输入);
  const 和 = 权重和(权重);
  const 原因: string[] = [];
  if (!(和 > 0)) return { 反应: '无视', 延迟秒: 0, 持续秒: 0, 原因: ['无权重'] };
  if (输入?.看见 !== true) 原因.push('未目击');
  else if (输入.冷却中 === true) 原因.push('冷却中');
  else {
    const 通缉星 = Math.max(0, Math.min(5, 有限(输入.通缉星, 0)));
    for (const 规则 of 规则集(输入, 通缉星, 有限(输入.距事件米, Number.POSITIVE_INFINITY))) if (规则.成立) 原因.push(规则.名);
  }
  原因.push(`性格:${是行人性格(输入?.性格) ? 输入.性格 : '怯懦'}`);
  const 值 = Math.max(0, Math.min(0.999999, 有限(抽样, 0)));
  const 目标 = 值 * 和;
  let 累计 = 0;
  let 选中: 行人反应 = '无视';
  for (const 反应 of 行人反应表) {
    if (!(权重[反应] > 0)) continue;
    累计 += 权重[反应];
    选中 = 反应;
    if (目标 < 累计) break;
  }
  return {
    反应: 选中,
    延迟秒: 反应延迟秒(选中, 值),
    持续秒: 反应持续秒(选中, 值),
    原因
  };
}

export const 行人反应说明: Readonly<Record<行人反应, string>> = Object.freeze({
  逃: '枪响或暴力事件后沿街奔逃，复用街面恐慌传播',
  反抗: '空手、贴身、有同伴或直接被威胁时转头逼近并挥拳',
  报警: '目击犯罪后停留拨号，报案由服务端 witness:reporting 链路负责',
  拍摄: '停留举手机对准事件点，事件越近越少',
  围观: '停留驻足朝事件点看，远处更常见',
  无视: '未看见、冷却中或名额已满时照常走路'
});
