import {
  布局陈设表,
  布局房间表,
  取缩放布局,
  房间墙厚,
  房间门宽,
  房间门高,
  门厅深度,
  type 缩放布局
} from './室内陈设表.js';
import { 室内场所坐标表 } from './世界锚点派生.js';

export { 房间墙厚, 房间门宽, 房间门高, 门厅深度 };

export type 室内类别 = '商店' | '住宅' | '公共' | '工业' | '娱乐';
export type 室内用途 = '商业' | '住宅' | '办公' | '金融' | '医疗' | '治安' | '交通' | '娱乐' | '文化' | '宗教' | '工业' | '住宿';
export type 室内布局 =
  | '便利店' | '当铺' | '珠宝店' | '小银行' | '大金库' | '公寓' | '独栋' | '汽车旅馆' | '仓库' | '办公室' | '酒店';
export type 扩充布局 =
  | '警局大厅' | '拘留区' | '急诊室' | '病房' | '商场中庭' | '商场二层' | '营业厅' | '金库前厅'
  | '夜店舞池' | '夜店后台' | '理发店' | '服装店' | '枪店' | '靶道' | '改车行' | '汽车展厅'
  | '餐厅' | '咖啡馆' | '健身房' | '台球厅' | '赌场大厅' | '赌场VIP' | '酒店大堂' | '酒店走廊'
  | '公寓开间' | '公寓两居' | '公寓顶层' | '地下停车场' | '地铁站厅' | '地铁站台' | '码头棚' | '船坞'
  | '候机厅' | '开放办公层' | '美术馆' | '音乐厅' | '图书馆' | '教堂' | '消防站' | '拖车场'
  | '洗衣店' | '录音棚' | '拳馆' | '码头酒吧' | '小食摊' | '温室';
export type 场所布局 = 室内布局 | 扩充布局;
export type 陈设材质 =
  | '地板' | '瓷砖' | '墙' | '天花' | '木' | '深木' | '金属' | '玻璃' | '布' | '黑'
  | '发光' | '暖光' | '商品甲' | '商品乙' | '商品丙' | '金' | '地毯' | '纸箱' | '植物' | '水'
  | '陶瓷' | '漆面' | '不锈钢' | '织物' | '屏幕' | '皮革';

export type 陈设种类 =
  | '柜台' | '吧台' | '服务台' | '服务窗' | '岛台' | '长桌' | '桌子' | '餐桌' | '课桌' | '阅报桌'
  | '椅子' | '吧椅' | '沙发' | '长椅' | '候诊椅' | '货架' | '书架' | '储物柜' | '衣架' | '挂衣架' | '展示柜'
  | '床' | '病床' | '诊疗台' | '机器' | '冰箱' | '器械' | '洗衣桶' | '洗衣机' | '烘干机' | '提款机' | '售票机' | '衣柜'
  | '闸机' | '安检机' | '行李盘' | '保险箱' | '保险柜' | '金库门' | '立柱' | '管道' | '消防栓' | '灭火器'
  | '标识牌' | '灯具' | '台灯' | '挂钟' | '地毯' | '地垫' | '展台' | '讲台' | '赌桌' | '老虎机' | '球桌'
  | '画框' | '雕像' | '祭坛' | '告解室' | '试衣间' | '隔断' | '花架' | '绿植' | '货箱'
  | '油桶' | '工具车' | '车辆' | '沙袋' | '擂台' | '调音台' | '音箱' | '舞台' | '转盘'
  | '镜子' | '药柜' | '轮椅' | '担架' | '琴键' | '琴凳' | '帽架' | '球架'
  | '电视' | '厨房台' | '水槽' | '炉灶' | '马桶' | '洗手台' | '浴缸' | '淋浴' | '化妆台'
  | '靶架' | '收银机' | '菜单牌' | '油烟机' | '饮水机' | '隔板' | '墙板' | '金条';

export const 混响环境表: readonly 混响环境[] = Object.freeze(['街面', '窄巷', '室内', '隧道', '水下'] as const);
export type 混响环境 = '街面' | '窄巷' | '室内' | '隧道' | '水下';

export type 分区用途 = '主厅' | '走廊' | '后场' | '卫生间' | '楼梯' | '电梯';

export interface 分区块 {
  用途: 分区用途;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

export interface 灯位 {
  x: number;
  z: number;
  色温: number;
}

export type 出入口种类 = '正门' | '后门' | '消防梯';

export interface 出入口规则 {
  种类: 出入口种类;
  可通行: boolean;
  门外距离: number;
  需要楼层: boolean;
}

export const 出入口规则表: Readonly<Record<出入口种类, 出入口规则>> = Object.freeze({
  正门: Object.freeze({ 种类: '正门' as const, 可通行: true, 门外距离: 1.6, 需要楼层: false }),
  后门: Object.freeze({ 种类: '后门' as const, 可通行: true, 门外距离: 1.2, 需要楼层: false }),
  消防梯: Object.freeze({ 种类: '消防梯' as const, 可通行: false, 门外距离: 0, 需要楼层: true })
});

export interface 室内出口 {
  种类: 出入口种类;
  x: number;
  z: number;
  世界: { x: number; z: number };
  可通行: boolean;
  门外距离: number;
}

export type 交互种类 = '店员' | '柜台' | '货架' | 'ATM' | '电梯' | '厕所' | '后门' | '座位';

export interface 交互点 {
  种类: 交互种类;
  x: number;
  z: number;
  标签键: string;
  台词键: string;
}

export type NPC行为 = '站柜台' | '巡逻' | '闲逛' | '清洁' | '保安' | '调酒' | '演奏' | '值班';

export interface NPC编制 {
  行为: NPC行为;
  数量: number;
}

export interface 室内台词集 {
  介绍: string;
  店员: string;
  闲逛: string;
  告示: string;
}

export interface 房间尺寸 {
  宽: number;
  深: number;
  层高: number;
}

export interface 门定义 {
  x: number;
  z: number;
  朝向: number;
  宽?: number;
}

export interface 陈设块 {
  种类?: 陈设种类;
  朝向?: number;
  材质: 陈设材质;
  x: number;
  z: number;
  宽: number;
  深: number;
  高: number;
  底: number;
  旋转: number;
  阻挡: boolean;
}

export interface 室内场所定义 {
  id: string;
  类别: 室内类别;
  用途: 室内用途;
  布局: 场所布局;
  名称键: string;
  门: 门定义;
  房间: 房间尺寸;
  房间偏移: number;
  锚点: { x: number; z: number };
  楼序: number | null;
  楼高: number | null;
  来源: string;
  分区: readonly 分区块[];
  出入口: readonly 室内出口[];
  灯位: readonly 灯位[];
  混响环境: 混响环境;
  交互点: readonly 交互点[];
  营业时段: readonly [number, number];
  允许武器: boolean;
  NPC: readonly NPC编制[];
  台词: 室内台词集;
  陈设: readonly 陈设块[];
  内墙: readonly 阻挡矩形[];
  布局缩放: number;
  归属: 归属方式;
}

export const 出口容差 = 1.5;
export const 人物半径 = 0.48;
export const 门口判定距离 = 3.4;
export const 室内相机贴墙余量 = 0.8;
export const 室内相机最近距离 = 1.0;
export const 门洞深度 = 房间墙厚 + 门厅深度;
export const 门洞高度 = 房间门高;
export const 归属方式集 = Object.freeze(['公共', '剧情解锁'] as const);
export type 归属方式 = '公共' | '剧情解锁';
export const 可拥有布局表: readonly 场所布局[] = Object.freeze(['公寓', '公寓开间', '公寓两居', '公寓顶层']);

export function 布局归属(布局: 场所布局): 归属方式 {
  return 可拥有布局表.includes(布局) ? '剧情解锁' : '公共';
}

export function 场所归属(场所: 室内场所定义): 归属方式 {
  return 场所.归属;
}

export function 场所可拥有(场所: 室内场所定义): boolean {
  return 场所归属(场所) !== '公共';
}

export function 场所可进入(场所: 室内场所定义, 已解锁: ReadonlySet<string> = new Set()): boolean {
  return !场所可拥有(场所) || 已解锁.has(场所.id);
}

export function 场所门宽(场所: 室内场所定义): number {
  const 宽 = 场所.门.宽;
  return typeof 宽 === 'number' && Number.isFinite(宽) && 宽 > 0 ? 宽 : 房间门宽;
}

export function 场所门半宽(场所: 室内场所定义, 半径 = 人物半径): number {
  return Math.max(0.1, 场所门宽(场所) / 2 - Math.min(半径, 0.2));
}

export function 门内判定(场所: 室内场所定义, 局部x: number, 半径 = 人物半径): boolean {
  return Math.abs(局部x + (场所.房间偏移 ?? 0)) <= 场所门半宽(场所, 半径);
}

export function 门平面深(场所: 室内场所定义): number {
  return -(房间内净半深(场所.房间) + 房间墙厚 / 2);
}

export function 门在门外(场所: 室内场所定义, 局部z: number): boolean {
  return 局部z <= 门平面深(场所);
}

export const 室内输入参数 = Object.freeze({
  最大半宽: 20,
  最大半深: 20,
  最小半宽: 0.5,
  移动速度上限: 6,
  位移容差: 0.6,
  中心容差: 30,
  出门距离: 0.35,
  出门横向余量: 0.95
});

export interface 室内输入 {
  场所: string;
  x: number;
  z: number;
  heading: number;
  旋转: number;
  半宽: number;
  半深: number;
  中心: { x: number; z: number };
}

export interface 室内状态 extends 室内输入 {
  上次更新: number;
}

export function 规范室内输入(值: unknown): 室内输入 | null {
  if (!值 || typeof 值 !== 'object' || Array.isArray(值)) return null;
  const 源 = 值 as Record<string, unknown>;
  if (typeof 源.场所 !== 'string' || 源.场所.length === 0 || 源.场所.length > 48) return null;
  const 数 = (候选: unknown): number => (typeof 候选 === 'number' && Number.isFinite(候选) ? 候选 : NaN);
  const x = 数(源.x);
  const z = 数(源.z);
  const heading = 数(源.heading);
  const 旋转 = 数(源.旋转);
  const 半宽 = 数(源.半宽);
  const 半深 = 数(源.半深);
  const 中心源 = 源.中心;
  if (![x, z, heading, 旋转, 半宽, 半深].every(Number.isFinite)) return null;
  if (!中心源 || typeof 中心源 !== 'object' || Array.isArray(中心源)) return null;
  const 中心x = 数((中心源 as Record<string, unknown>).x);
  const 中心z = 数((中心源 as Record<string, unknown>).z);
  if (!Number.isFinite(中心x) || !Number.isFinite(中心z)) return null;
  if (半宽 < 室内输入参数.最小半宽 || 半宽 > 室内输入参数.最大半宽) return null;
  if (半深 < 室内输入参数.最小半宽 || 半深 > 室内输入参数.最大半深) return null;
  return {
    场所: 源.场所,
    x: Math.max(-半宽, Math.min(半宽, x)),
    z: Math.max(-半深, Math.min(半深, z)),
    heading,
    旋转,
    半宽,
    半深,
    中心: { x: 中心x, z: 中心z }
  };
}

export function 室内出门世界点(中心: { x: number; z: number }, 旋转: number, 半深: number, 局部x: number, 距离 = 室内输入参数.出门距离): { x: number; z: number } {
  const 横 = Math.max(-室内输入参数.出门横向余量, Math.min(室内输入参数.出门横向余量, Number.isFinite(局部x) ? 局部x : 0));
  const 纵 = -(Math.max(0, Number.isFinite(半深) ? 半深 : 0) + Math.max(0, 距离));
  const 余 = Math.cos(旋转);
  const 正 = Math.sin(旋转);
  return { x: 中心.x + 横 * 余 + 纵 * 正, z: 中心.z - 横 * 正 + 纵 * 余 };
}

export interface 阻挡矩形 {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

interface 场所输入 {
  id: string;
  类别: 室内类别;
  用途: 室内用途;
  布局: 场所布局;
  名称键: string;
  门: 门定义;
  锚点: { x: number; z: number };
  楼序: number | null;
  楼高: number | null;
  来源: string;
  布局缩放?: number;
  营业时段: readonly [number, number];
  允许武器: boolean;
  NPC: readonly NPC编制[];
  台词: readonly [string, string, string, string];
}

export interface 可行走网格 {
  步: number;
  列: number;
  行: number;
  半宽: number;
  半深: number;
  可达: Uint8Array;
}

export function 建可行走网格(场所: 室内场所定义, 步 = 0.3): 可行走网格 {
  const 半宽 = 房间内净半宽(场所.房间);
  const 半深 = 房间内净半深(场所.房间);
  const 列 = Math.max(1, Math.floor((半宽 * 2) / 步));
  const 行 = Math.max(1, Math.floor((半深 * 2) / 步));
  const 通行 = new Uint8Array(列 * 行);
  for (let j = 0; j < 行; j++) {
    for (let i = 0; i < 列; i++) {
      const 世界 = 局部位置转世界(场所, -半宽 + 步 * (i + 0.5), -半深 + 步 * (j + 0.5));
      通行[j * 列 + i] = 房间内可站立(场所, 世界.x, 世界.z, 0.52) ? 1 : 0;
    }
  }
  const 到格 = (x: number, z: number): number => {
    const i = Math.min(列 - 1, Math.max(0, Math.floor((x + 半宽) / 步)));
    const j = Math.min(行 - 1, Math.max(0, Math.floor((z + 半深) / 步)));
    return j * 列 + i;
  };
  const 出生 = 出生位置(场所);
  const 出生局部 = 世界位置转局部(场所, 出生.x, 出生.z);
  const 可达 = new Uint8Array(列 * 行);
  const 起 = 到格(出生局部.x, 出生局部.z);
  if (通行[起] === 1) {
    const 队: number[] = [起];
    可达[起] = 1;
    for (let 头 = 0; 头 < 队.length; 头++) {
      const 当前 = 队[头];
      const i = 当前 % 列;
      const j = (当前 - i) / 列;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ni = i + di;
        const nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= 列 || nj >= 行) continue;
        const 号 = nj * 列 + ni;
        if (可达[号] || !通行[号]) continue;
        可达[号] = 1;
        队.push(号);
      }
    }
  }
  return { 步, 列, 行, 半宽, 半深, 可达 };
}

function 调整锚点(场所: 室内场所定义, 网格: 可行走网格, 锚: { x: number; z: number }): { x: number; z: number } {
  const 柜 = (x: number, z: number): number => {
    const i = Math.min(网格.列 - 1, Math.max(0, Math.floor((x + 网格.半宽) / 网格.步)));
    const j = Math.min(网格.行 - 1, Math.max(0, Math.floor((z + 网格.半深) / 网格.步)));
    return j * 网格.列 + i;
  };
  const 原位 = 局部位置转世界(场所, 锚.x, 锚.z);
  if (房间内可站立(场所, 原位.x, 原位.z) && 网格.可达[柜(锚.x, 锚.z)] === 1) return { x: 锚.x, z: 锚.z };
  let 最佳 = { x: 锚.x, z: 锚.z };
  let 最佳距 = Infinity;
  for (let j = 0; j < 网格.行; j++) {
    for (let i = 0; i < 网格.列; i++) {
      if (网格.可达[j * 网格.列 + i] !== 1) continue;
      const x = -网格.半宽 + 网格.步 * (i + 0.5);
      const z = -网格.半深 + 网格.步 * (j + 0.5);
      const 距 = (x - 锚.x) ** 2 + (z - 锚.z) ** 2;
      if (距 < 最佳距) {
        最佳距 = 距;
        最佳 = { x, z };
      }
    }
  }
  return 最佳;
}

const 房间适配表: Readonly<Record<string, { 宽: number; 深: number; 偏移X: number }>> = Object.freeze({
  'shang-dian-bianli': { 宽: 8.6, 深: 12, 偏移X: -3 },
  'shang-dian-yinhang': { 宽: 13, 深: 14, 偏移X: -5.4 },
  'shang-dian-jinku': { 宽: 12.2, 深: 14.3, 偏移X: 0 },
  'zhu-zhai-dudong': { 宽: 12, 深: 5.9, 偏移X: -4.7 },
  'zhu-zhai-motel': { 宽: 10, 深: 11, 偏移X: -3.7 },
  'ren-wu-cangku': { 宽: 12, 深: 13, 偏移X: 4.7 },
  'gong-gong-jing-cha-ju-da-ting': { 宽: 11.2, 深: 16, 偏移X: 2.3 },
  'gong-gong-yi-yuan-ji-zhen': { 宽: 8.4, 深: 16, 偏移X: 1.7 },
  'gong-gong-yi-yuan-bing-fang': { 宽: 12, 深: 14, 偏移X: 1.5 },
  'shang-ye-shang-chang-er-ceng': { 宽: 10.4, 深: 15, 偏移X: -2.1 },
  'jin-rong-yin-hang-ying-ye-ting': { 宽: 7.4, 深: 15, 偏移X: 0 },
  'jin-rong-jin-ku-qian-ting': { 宽: 5, 深: 14, 偏移X: 1 },
  'yu-le-ye-dian-wu-chi': { 宽: 15, 深: 16, 偏移X: 0.8 },
  'shang-ye-fu-zhuang-dian': { 宽: 9.4, 深: 11.7, 偏移X: 0.4 },
  'shang-ye-qiang-dian': { 宽: 4.4, 深: 12, 偏移X: -0.9 },
  'shang-ye-qi-che-zhan-ting': { 宽: 16, 深: 16, 偏移X: -0.9 },
  'shang-ye-ka-fei-guan': { 宽: 8, 深: 12, 偏移X: -0.1 },
  'yu-le-tai-qiu-ting': { 宽: 6.4, 深: 16, 偏移X: -1.3 },
  'yu-le-du-chang-da-ting': { 宽: 7.8, 深: 16, 偏移X: 1.6 },
  'zhu-su-jiu-dian-da-tang': { 宽: 5.8, 深: 15.3, 偏移X: 1.2 },
  'zhu-su-jiu-dian-zou-lang': { 宽: 7.8, 深: 16, 偏移X: 1.6 },
  'zhu-zhai-gong-yu-kai-jian': { 宽: 8.8, 深: 10, 偏移X: -0.1 },
  'jiao-tong-di-xia-ting-che-chang': { 宽: 5.6, 深: 12.3, 偏移X: 1.7 },
  'jiao-tong-di-tie-zhan-ting': { 宽: 6.4, 深: 14, 偏移X: 1.3 },
  'gong-ye-ma-tou-peng': { 宽: 13, 深: 16, 偏移X: -2.2 },
  'gong-ye-chuan-wu': { 宽: 8.6, 深: 16, 偏移X: -0.2 },
  'jiao-tong-hou-ji-ting': { 宽: 15.8, 深: 9.7, 偏移X: 1 },
  'ban-gong-kai-fang-ceng': { 宽: 7.8, 深: 16, 偏移X: -1.6 },
  'wen-hua-yin-yue-ting': { 宽: 12, 深: 8.9, 偏移X: -2.5 },
  'wen-hua-tu-shu-guan': { 宽: 8, 深: 16, 偏移X: 1.5 },
  'zong-jiao-jiao-tang': { 宽: 6.2, 深: 16, 偏移X: 1.2 }
});

function 收敛分区(分区: readonly 分区块[], 净半宽: number, 净半深: number): readonly 分区块[] {
  const 可住下限 = 1.2;
  const 贴边 = (a: 分区块, b: 分区块): number => {
    const 横贴 = Math.abs(a.x1 - b.x0) < 1e-6 || Math.abs(b.x1 - a.x0) < 1e-6;
    const 纵贴 = Math.abs(a.z1 - b.z0) < 1e-6 || Math.abs(b.z1 - a.z0) < 1e-6;
    const 纵共 = Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0);
    const 横共 = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
    if (横贴 && 纵共 > 1e-6) return 纵共;
    if (纵贴 && 横共 > 1e-6) return 横共;
    return 0;
  };
  let 结果 = 分区.map((区) => ({ ...区 }));
  for (let 轮 = 0; 轮 < 4; 轮++) {
    const 窄 = 结果.findIndex((区) => 区.用途 !== '主厅' && 区.用途 !== '走廊' && Math.min(区.x1 - 区.x0, 区.z1 - 区.z0) < 可住下限);
    if (窄 < 0) break;
    const 区 = 结果[窄];
    let 并入 = -1;
    let 共边 = 0;
    for (let i = 0; i < 结果.length; i++) {
      if (i === 窄) continue;
      const 值 = 贴边(区, 结果[i]);
      if (值 > 共边) {
        共边 = 值;
        并入 = i;
      }
    }
    if (并入 < 0) break;
    结果[并入] = {
      ...结果[并入],
      x0: Math.min(结果[并入].x0, 区.x0),
      x1: Math.max(结果[并入].x1, 区.x1),
      z0: Math.min(结果[并入].z0, 区.z0),
      z1: Math.max(结果[并入].z1, 区.z1)
    };
    结果 = 结果.filter((_, i) => i !== 窄);
  }
  return 结果.map((区) => ({
    ...区,
    x0: Math.max(-净半宽, 区.x0),
    x1: Math.min(净半宽, 区.x1),
    z0: Math.max(-净半深, 区.z0),
    z1: Math.min(净半深, 区.z1)
  }));
}

function 陈设足迹(项: 陈设块): { 横: number; 纵: number } {
  const 转 = Math.abs(Math.cos(项.朝向 ?? 项.旋转)) > 0.5;
  return { 横: 转 ? 项.宽 : 项.深, 纵: 转 ? 项.深 : 项.宽 };
}

function 可行比例(陈设: readonly 陈设块[], 房间: 房间尺寸, 门心: number): number {
  const 半径 = 人物半径 + 0.04;
  const 半宽 = 房间.宽 / 2 - 房间墙厚 / 2;
  const 半深 = 房间.深 / 2 - 房间墙厚 / 2;
  const 步 = 0.3;
  const 列 = Math.max(1, Math.floor((半宽 * 2) / 步));
  const 行 = Math.max(1, Math.floor((半深 * 2) / 步));
  const 阻挡 = 陈设.filter((项) => 项.阻挡 && 项.底 <= 0.35).map((项) => {
    const { 横, 纵 } = 陈设足迹(项);
    return { x0: 项.x - 横 / 2 - 半径, x1: 项.x + 横 / 2 + 半径, z0: 项.z - 纵 / 2 - 半径, z1: 项.z + 纵 / 2 + 半径 };
  });
  const 可站 = new Uint8Array(列 * 行);
  for (let j = 0; j < 行; j++) {
    for (let i = 0; i < 列; i++) {
      const x = -半宽 + 步 * (i + 0.5);
      const z = -半深 + 步 * (j + 0.5);
      if (Math.abs(x) > 半宽 - 半径 || Math.abs(z) > 半深 - 半径) continue;
      if (阻挡.some((矩) => x > 矩.x0 && x < 矩.x1 && z > 矩.z0 && z < 矩.z1)) continue;
      可站[j * 列 + i] = 1;
    }
  }
  const 总数 = 可站.reduce((和, 值) => 和 + 值, 0);
  if (!总数) return 0;
  const 起 = { i: Math.round((门心 + 半宽) / 步 - 0.5), j: Math.round(((-半深 + 门厅深度) + 半深) / 步 - 0.5) };
  let 始 = -1;
  let 最近 = Infinity;
  for (let j = 0; j < 行; j++) {
    for (let i = 0; i < 列; i++) {
      if (可站[j * 列 + i] !== 1) continue;
      const 距 = (i - 起.i) ** 2 + (j - 起.j) ** 2;
      if (距 < 最近) {
        最近 = 距;
        始 = j * 列 + i;
      }
    }
  }
  if (始 < 0) return 0;
  const 达 = new Uint8Array(列 * 行);
  达[始] = 1;
  const 队 = [始];
  for (let 头 = 0; 头 < 队.length; 头++) {
    const 当前 = 队[头];
    const i = 当前 % 列;
    const j = (当前 - i) / 列;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + di;
      const nj = j + dj;
      if (ni < 0 || nj < 0 || ni >= 列 || nj >= 行) continue;
      const 号 = nj * 列 + ni;
      if (达[号] || !可站[号]) continue;
      达[号] = 1;
      队.push(号);
    }
  }
  return 队.length / 总数;
}

function 摆放陈设(陈设: readonly 陈设块[], 房间: 房间尺寸, 门心: number, 内墙: readonly 阻挡矩形[]): readonly 陈设块[] {
  const 净半宽 = 房间.宽 / 2 - 房间墙厚 / 2;
  const 净半深 = 房间.深 / 2 - 房间墙厚 / 2;
  const 出口末 = -净半深 + 门厅深度 + 0.4;
  const 落地阻挡 = (项: 陈设块): boolean => 项.阻挡 && 项.底 <= 0.35;
  const 墙占: 阻挡矩形[] = 内墙.map((墙) => ({ ...墙 }));
  const 占位: 阻挡矩形[] = [];
  const 相交 = (a: 阻挡矩形, b: 阻挡矩形): number => {
    const 宽 = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
    const 深 = Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0);
    return 宽 > 0.06 && 深 > 0.06 ? 宽 * 深 : 0;
  };
  const 矩 = (项: 陈设块, x: number, z: number): 阻挡矩形 => {
    const { 横, 纵 } = 陈设足迹(项);
    return { x0: x - 横 / 2, x1: x + 横 / 2, z0: z - 纵 / 2, z1: z + 纵 / 2 };
  };
  const 可放 = (项: 陈设块, x: number, z: number): boolean => {
    const { 横, 纵 } = 陈设足迹(项);
    if (Math.abs(x) + 横 / 2 > 净半宽 + 0.02 || Math.abs(z) + 纵 / 2 > 净半深 + 0.02) return false;
    if (!落地阻挡(项)) return true;
    const 前缘 = 门心 - 出口容差 - 人物半径;
    const 后缘 = 门心 + 出口容差 + 人物半径;
    if (x + 横 / 2 > 前缘 && x - 横 / 2 < 后缘 && z - 纵 / 2 <= 出口末 + 人物半径) return false;
    const 面 = 横 * 纵;
    const 自身 = 矩(项, x, z);
    if (墙占.some((墙) => 相交(自身, 墙) > 0.02)) return false;
    return !占位.some((另) => 相交(自身, 另) > Math.min(面, (另.x1 - 另.x0) * (另.z1 - 另.z0)) * 0.25);
  };
  const 结果: 陈设块[] = [];
  const 待放: 陈设块[] = [];
  for (const 项 of 陈设) {
    const 横 = Math.min(项.宽, 净半宽 * 2);
    const 深 = Math.min(项.深, 净半深 * 2);
    const 整 = 横 === 项.宽 && 深 === 项.深 ? 项 : Object.freeze({ ...项, 宽: 横, 深 });
    if (可放(整, 整.x, 整.z)) {
      结果.push(整);
      if (落地阻挡(整)) 占位.push(矩(整, 整.x, 整.z));
    } else if (落地阻挡(整)) {
      待放.push(整);
    } else {
      const 夹 = (值: number, 下限: number, 上限: number) => Math.max(下限, Math.min(上限, 值));
      const { 横: 横足, 纵: 纵足 } = 陈设足迹(整);
      结果.push(Object.freeze({ ...整, x: 夹(整.x, -净半宽 + 横足 / 2, 净半宽 - 横足 / 2), z: 夹(整.z, -净半深 + 纵足 / 2, 净半深 - 纵足 / 2) }));
    }
  }
  for (const 项 of 待放) {
    const { 横, 纵 } = 陈设足迹(项);
    const 候选: { x: number; z: number; 距: number }[] = [];
    for (let x = -净半宽 + 横 / 2; x <= 净半宽 - 横 / 2 + 1e-9; x += 0.35) {
      for (let z = -净半深 + 纵 / 2; z <= 净半深 - 纵 / 2 + 1e-9; z += 0.35) {
        候选.push({ x: +x.toFixed(3), z: +z.toFixed(3), 距: (x - 项.x) ** 2 + (z - 项.z) ** 2 });
      }
    }
    候选.sort((a, b) => a.距 - b.距);
    const 落点 = 候选.find((点) => 点.距 <= 6.25 && 可放(项, 点.x, 点.z));
    if (!落点) continue;
    结果.push(Object.freeze({ ...项, x: 落点.x, z: 落点.z }));
    占位.push(矩(项, 落点.x, 落点.z));
  }
  let 收口 = 结果;
  for (let 轮 = 0; 轮 < 12 && 可行比例(收口, 房间, 门心) < 0.75; 轮++) {
    let 最大号 = -1;
    let 最大面 = 0;
    for (let i = 0; i < 收口.length; i++) {
      const 项 = 收口[i];
      if (!落地阻挡(项)) continue;
      const 面 = 陈设足迹(项).横 * 陈设足迹(项).纵;
      if (面 > 最大面) {
        最大面 = 面;
        最大号 = i;
      }
    }
    if (最大号 < 0) break;
    收口 = 收口.filter((_, i) => i !== 最大号);
  }
  return 收口;
}

function 适配布局(布局: 缩放布局, 适配: { 宽: number; 深: number; 偏移X: number }): 缩放布局 {
  const 房间: 房间尺寸 = { 宽: 适配.宽, 深: 适配.深, 层高: 布局.房间.层高 };
  const 旧净半宽 = 布局.房间.宽 / 2 - 房间墙厚 / 2;
  const 旧净半深 = 布局.房间.深 / 2 - 房间墙厚 / 2;
  const 净半宽 = 房间.宽 / 2 - 房间墙厚 / 2;
  const 净半深 = 房间.深 / 2 - 房间墙厚 / 2;
  const 门心 = -适配.偏移X;
  const 左因 = 旧净半宽 > 0 ? (门心 + 净半宽) / 旧净半宽 : 1;
  const 右因 = 旧净半宽 > 0 ? (净半宽 - 门心) / 旧净半宽 : 1;
  const 深因 = 旧净半深 > 0 ? 净半深 / 旧净半深 : 1;
  const 横 = (x: number): number => 门心 + x * (x < 0 ? 左因 : 右因);
  const 横宽 = (x: number, 宽: number): number => Math.min(宽, Math.max(宽 * Math.min(1, x < 0 ? 左因 : 右因), 0.5));
  const 纵 = (z: number): number => z * 深因;
  const 内墙 = 布局.内墙.map((墙) => ({ ...墙, x0: 横(墙.x0), x1: 横(墙.x1), z0: 纵(墙.z0), z1: 纵(墙.z1) }));
  return {
    房间,
    陈设: 摆放陈设(
      布局.陈设.map((项) => ({ ...项, x: 横(项.x), z: 纵(项.z), 宽: 横宽(项.x, 项.宽), 深: 项.深 * 深因 })),
      房间,
      门心,
      内墙
    ),
    分区: 收敛分区(
      布局.分区.map((区) => ({ ...区, x0: 横(区.x0), x1: 横(区.x1), z0: 纵(区.z0), z1: 纵(区.z1) })),
      净半宽,
      净半深
    ),
    灯位: 布局.灯位.map((灯) => ({ ...灯, x: 横(灯.x), z: 纵(灯.z) })),
    锚点: 布局.锚点.map((锚) => ({ ...锚, x: 横(锚.x), z: 纵(锚.z) })),
    混响: 布局.混响,
    内墙
  };
}

function 建场所(输入: 场所输入): 室内场所定义 {
  const 原布局 = 取缩放布局(输入.布局, 输入.布局缩放 ?? 1);
  const 适配 = 房间适配表[输入.id];
  const 已适配 = 适配 ? 适配布局(原布局, 适配) : 原布局;
  const 房间偏移 = 适配?.偏移X ?? 0;
  const 布局: 缩放布局 = 适配 ? 已适配 : { ...已适配, 陈设: 摆放陈设(已适配.陈设, 已适配.房间, -房间偏移, 已适配.内墙) };
  const 房间 = 布局.房间;
  const 净宽 = 房间.宽 / 2 - 房间墙厚 / 2;
  const 净深 = 房间.深 / 2 - 房间墙厚 / 2;
  const 台词: 室内台词集 = Object.freeze({ 介绍: 输入.台词[0], 店员: 输入.台词[1], 闲逛: 输入.台词[2], 告示: 输入.台词[3] });
  const 基础 = {
    ...输入,
    房间,
    房间偏移,
    陈设: 布局.陈设,
    分区: 布局.分区,
    灯位: 布局.灯位,
    混响环境: 布局.混响,
    台词,
    内墙: 布局.内墙,
    归属: 布局归属(输入.布局)
  } as unknown as 室内场所定义;
  const 正门规则 = 出入口规则表.正门;
  const 出入口: 室内出口[] = [{ 种类: '正门', x: -房间偏移, z: -净深, 世界: 局部位置转世界(基础, -房间偏移, -净深), 可通行: 正门规则.可通行, 门外距离: 正门规则.门外距离 }];
  const 后门锚 = 布局.锚点.find((锚) => 锚.种类 === '后门');
  if (后门锚) {
    const 后门规则 = 出入口规则表.后门;
    const 后门 = Math.abs(后门锚.z) >= Math.abs(后门锚.x) ? { x: 后门锚.x, z: 净深 } : { x: 净宽, z: 后门锚.z };
    出入口.push({ 种类: '后门', x: 后门.x, z: 后门.z, 世界: 局部位置转世界(基础, 后门.x, 后门.z), 可通行: 后门规则.可通行, 门外距离: 后门规则.门外距离 });
  }
  if (布局.分区.some((区) => 区.用途 === '楼梯')) {
    const 梯规则 = 出入口规则表.消防梯;
    出入口.push({ 种类: '消防梯', x: 净宽, z: 净深 - 1.6, 世界: 局部位置转世界(基础, 净宽, 净深 - 1.6), 可通行: 梯规则.可通行, 门外距离: 梯规则.门外距离 });
  }
  const 网格 = 建可行走网格(基础);
  const 交互点 = 布局.锚点.map((锚) => {
    const 落点 = 调整锚点(基础, 网格, 锚);
    return Object.freeze({
      种类: 锚.种类,
      x: 落点.x,
      z: 落点.z,
      标签键: `交互点.${锚.种类}`,
      台词键: 锚.种类 === '柜台' || 锚.种类 === '货架' || 锚.种类 === 'ATM' ? 台词.店员 : 锚.种类 === '座位' ? 台词.闲逛 : 台词.告示
    });
  });
  return Object.freeze({
    ...基础,
    出入口: Object.freeze(出入口),
    交互点: Object.freeze(交互点)
  }) as 室内场所定义;
}

export const 室内场所表: Readonly<Record<string, 室内场所定义>> = Object.freeze({
  'shang-dian-bianli': 建场所({
    id: 'shang-dian-bianli', 类别: '商店', 用途: '商业', 布局: '便利店', 名称键: '商店.便利店',
    门: 室内场所坐标表['shang-dian-bianli'].门, 锚点: 室内场所坐标表['shang-dian-bianli'].锚点, 楼序: null, 楼高: 室内场所坐标表['shang-dian-bianli'].楼高,
    来源: '锚点楼栋 锚点-shang-dian-bianli 派生门点',
    营业时段: [6, 24], 允许武器: false, NPC: [{ 行为: '站柜台', 数量: 1 }, { 行为: '闲逛', 数量: 2 }],
    台词: ['室内.shang-dian-bianli.介绍', '室内.shang-dian-bianli.店员', '室内.shang-dian-bianli.闲逛', '室内.shang-dian-bianli.告示']
  }),
  'shang-dian-DangPu': 建场所({
    id: 'shang-dian-DangPu', 类别: '商店', 用途: '商业', 布局: '当铺', 名称键: '商店.当铺',
    门: 室内场所坐标表['shang-dian-DangPu'].门, 锚点: 室内场所坐标表['shang-dian-DangPu'].锚点, 楼序: null, 楼高: 室内场所坐标表['shang-dian-DangPu'].楼高,
    来源: '锚点楼栋 锚点-shang-dian-DangPu 派生门点',
    营业时段: [9, 19], 允许武器: true, NPC: [{ 行为: '站柜台', 数量: 1 }, { 行为: '保安', 数量: 1 }],
    台词: ['室内.shang-dian-DangPu.介绍', '室内.shang-dian-DangPu.店员', '室内.shang-dian-DangPu.闲逛', '室内.shang-dian-DangPu.告示']
  }),
  'shang-dian-zhubao': 建场所({
    id: 'shang-dian-zhubao', 类别: '商店', 用途: '商业', 布局: '珠宝店', 名称键: '商店.珠宝店',
    门: 室内场所坐标表['shang-dian-zhubao'].门, 锚点: 室内场所坐标表['shang-dian-zhubao'].锚点, 楼序: null, 楼高: 室内场所坐标表['shang-dian-zhubao'].楼高,
    来源: '锚点楼栋 锚点-shang-dian-zhubao 派生门点',
    营业时段: [10, 19], 允许武器: true, NPC: [{ 行为: '站柜台', 数量: 2 }, { 行为: '保安', 数量: 1 }],
    台词: ['室内.shang-dian-zhubao.介绍', '室内.shang-dian-zhubao.店员', '室内.shang-dian-zhubao.闲逛', '室内.shang-dian-zhubao.告示']
  }),
  'shang-dian-yinhang': 建场所({
    id: 'shang-dian-yinhang', 类别: '商店', 用途: '金融', 布局: '小银行', 名称键: '商店.小银行',
    门: 室内场所坐标表['shang-dian-yinhang'].门, 锚点: 室内场所坐标表['shang-dian-yinhang'].锚点, 楼序: null, 楼高: 室内场所坐标表['shang-dian-yinhang'].楼高,
    来源: '锚点楼栋 锚点-shang-dian-yinhang 派生门点',
    营业时段: [9, 17], 允许武器: true, NPC: [{ 行为: '站柜台', 数量: 2 }, { 行为: '保安', 数量: 1 }],
    台词: ['室内.shang-dian-yinhang.介绍', '室内.shang-dian-yinhang.店员', '室内.shang-dian-yinhang.闲逛', '室内.shang-dian-yinhang.告示']
  }),
  'shang-dian-jinku': 建场所({
    id: 'shang-dian-jinku', 类别: '商店', 用途: '金融', 布局: '大金库', 名称键: '商店.大金库',
    门: 室内场所坐标表['shang-dian-jinku'].门, 锚点: 室内场所坐标表['shang-dian-jinku'].锚点, 楼序: null, 楼高: 室内场所坐标表['shang-dian-jinku'].楼高, 布局缩放: 0.95,
    来源: '锚点楼栋 锚点-shang-dian-jinku 派生门点',
    营业时段: [0, 24], 允许武器: true, NPC: [{ 行为: '保安', 数量: 3 }, { 行为: '巡逻', 数量: 1 }],
    台词: ['室内.shang-dian-jinku.介绍', '室内.shang-dian-jinku.店员', '室内.shang-dian-jinku.闲逛', '室内.shang-dian-jinku.告示']
  }),
  'zhu-zhai-gongyu': 建场所({
    id: 'zhu-zhai-gongyu', 类别: '住宅', 用途: '住宅', 布局: '公寓', 名称键: '室内.公寓',
    门: 室内场所坐标表['zhu-zhai-gongyu'].门, 锚点: 室内场所坐标表['zhu-zhai-gongyu'].锚点, 楼序: null, 楼高: 室内场所坐标表['zhu-zhai-gongyu'].楼高,
    来源: '锚点楼栋 锚点-zhu-zhai-gongyu 派生门点',
    营业时段: [0, 24], 允许武器: false, NPC: [{ 行为: '闲逛', 数量: 1 }],
    台词: ['室内.zhu-zhai-gongyu.介绍', '室内.zhu-zhai-gongyu.店员', '室内.zhu-zhai-gongyu.闲逛', '室内.zhu-zhai-gongyu.告示']
  }),
  'zhu-zhai-dudong': 建场所({
    id: 'zhu-zhai-dudong', 类别: '住宅', 用途: '住宅', 布局: '独栋', 名称键: '室内.独栋',
    门: 室内场所坐标表['zhu-zhai-dudong'].门, 锚点: 室内场所坐标表['zhu-zhai-dudong'].锚点, 楼序: null, 楼高: 室内场所坐标表['zhu-zhai-dudong'].楼高,
    来源: '锚点楼栋 锚点-zhu-zhai-dudong 派生门点',
    营业时段: [0, 24], 允许武器: false, NPC: [{ 行为: '闲逛', 数量: 1 }],
    台词: ['室内.zhu-zhai-dudong.介绍', '室内.zhu-zhai-dudong.店员', '室内.zhu-zhai-dudong.闲逛', '室内.zhu-zhai-dudong.告示']
  }),
  'zhu-zhai-motel': 建场所({
    id: 'zhu-zhai-motel', 类别: '住宅', 用途: '住宿', 布局: '汽车旅馆', 名称键: '室内.汽车旅馆',
    门: 室内场所坐标表['zhu-zhai-motel'].门, 锚点: 室内场所坐标表['zhu-zhai-motel'].锚点, 楼序: null, 楼高: 室内场所坐标表['zhu-zhai-motel'].楼高,
    来源: '锚点楼栋 锚点-zhu-zhai-motel 派生门点',
    营业时段: [0, 24], 允许武器: false, NPC: [{ 行为: '清洁', 数量: 1 }, { 行为: '闲逛', 数量: 1 }],
    台词: ['室内.zhu-zhai-motel.介绍', '室内.zhu-zhai-motel.店员', '室内.zhu-zhai-motel.闲逛', '室内.zhu-zhai-motel.告示']
  }),
  'ren-wu-cangku': 建场所({
    id: 'ren-wu-cangku', 类别: '商店', 用途: '工业', 布局: '仓库', 名称键: '室内.仓库',
    门: 室内场所坐标表['ren-wu-cangku'].门, 锚点: 室内场所坐标表['ren-wu-cangku'].锚点, 楼序: null, 楼高: 室内场所坐标表['ren-wu-cangku'].楼高,
    来源: '锚点楼栋 锚点-ren-wu-cangku 派生门点',
    营业时段: [5, 23], 允许武器: false, NPC: [{ 行为: '值班', 数量: 1 }, { 行为: '清洁', 数量: 1 }],
    台词: ['室内.ren-wu-cangku.介绍', '室内.ren-wu-cangku.店员', '室内.ren-wu-cangku.闲逛', '室内.ren-wu-cangku.告示']
  }),
  'ren-wu-lvsuo': 建场所({
    id: 'ren-wu-lvsuo', 类别: '商店', 用途: '办公', 布局: '办公室', 名称键: '室内.律所',
    门: 室内场所坐标表['ren-wu-lvsuo'].门, 锚点: 室内场所坐标表['ren-wu-lvsuo'].锚点, 楼序: null, 楼高: 室内场所坐标表['ren-wu-lvsuo'].楼高, 布局缩放: 0.86,
    来源: '锚点楼栋 锚点-ren-wu-lvsuo 派生门点',
    营业时段: [8, 20], 允许武器: false, NPC: [{ 行为: '站柜台', 数量: 1 }, { 行为: '闲逛', 数量: 2 }],
    台词: ['室内.ren-wu-lvsuo.介绍', '室内.ren-wu-lvsuo.店员', '室内.ren-wu-lvsuo.闲逛', '室内.ren-wu-lvsuo.告示']
  }),
  'ren-wu-jiudian': 建场所({
    id: 'ren-wu-jiudian', 类别: '住宅', 用途: '住宿', 布局: '酒店', 名称键: '室内.酒店',
    门: 室内场所坐标表['ren-wu-jiudian'].门, 锚点: 室内场所坐标表['ren-wu-jiudian'].锚点, 楼序: null, 楼高: 室内场所坐标表['ren-wu-jiudian'].楼高,
    来源: '锚点楼栋 锚点-ren-wu-jiudian 派生门点',
    营业时段: [0, 24], 允许武器: false, NPC: [{ 行为: '清洁', 数量: 1 }, { 行为: '闲逛', 数量: 1 }],
    台词: ['室内.ren-wu-jiudian.介绍', '室内.ren-wu-jiudian.店员', '室内.ren-wu-jiudian.闲逛', '室内.ren-wu-jiudian.告示']
  }),
  'gong-gong-jing-cha-ju-da-ting': 建场所({
    id: 'gong-gong-jing-cha-ju-da-ting', 类别: '公共', 用途: '治安', 布局: '警局大厅', 名称键: '室内.gong-gong-jing-cha-ju-da-ting',
    门: 室内场所坐标表['gong-gong-jing-cha-ju-da-ting'].门, 锚点: 室内场所坐标表['gong-gong-jing-cha-ju-da-ting'].锚点, 楼序: null, 楼高: 室内场所坐标表['gong-gong-jing-cha-ju-da-ting'].楼高,
    来源: '锚点楼栋 锚点-gong-gong-jing-cha-ju-da-ting 派生门点',
    营业时段: [0, 24], 允许武器: true, NPC: [{ 行为: '站柜台', 数量: 1 }, { 行为: '巡逻', 数量: 3 }, { 行为: '保安', 数量: 2 }],
    台词: ['室内.gong-gong-jing-cha-ju-da-ting.介绍', '室内.gong-gong-jing-cha-ju-da-ting.店员', '室内.gong-gong-jing-cha-ju-da-ting.闲逛', '室内.gong-gong-jing-cha-ju-da-ting.告示']
  }),
  'gong-gong-jing-cha-ju-ju-liu-qu': 建场所({
    id: 'gong-gong-jing-cha-ju-ju-liu-qu', 类别: '公共', 用途: '治安', 布局: '拘留区', 名称键: '室内.gong-gong-jing-cha-ju-ju-liu-qu',
    门: 室内场所坐标表['gong-gong-jing-cha-ju-ju-liu-qu'].门, 锚点: 室内场所坐标表['gong-gong-jing-cha-ju-ju-liu-qu'].锚点, 楼序: null, 楼高: 室内场所坐标表['gong-gong-jing-cha-ju-ju-liu-qu'].楼高,
    来源: '锚点楼栋 锚点-gong-gong-jing-cha-ju-ju-liu-qu 派生门点',
    营业时段: [0, 24], 允许武器: true, NPC: [{ 行为: '值班', 数量: 1 }, { 行为: '巡逻', 数量: 2 }, { 行为: '保安', 数量: 2 }],
    台词: ['室内.gong-gong-jing-cha-ju-ju-liu-qu.介绍', '室内.gong-gong-jing-cha-ju-ju-liu-qu.店员', '室内.gong-gong-jing-cha-ju-ju-liu-qu.闲逛', '室内.gong-gong-jing-cha-ju-ju-liu-qu.告示']
  }),
  'gong-gong-yi-yuan-ji-zhen': 建场所({
    id: 'gong-gong-yi-yuan-ji-zhen', 类别: '公共', 用途: '医疗', 布局: '急诊室', 名称键: '室内.gong-gong-yi-yuan-ji-zhen',
    门: 室内场所坐标表['gong-gong-yi-yuan-ji-zhen'].门, 锚点: 室内场所坐标表['gong-gong-yi-yuan-ji-zhen'].锚点, 楼序: null, 楼高: 室内场所坐标表['gong-gong-yi-yuan-ji-zhen'].楼高,
    来源: '锚点楼栋 锚点-gong-gong-yi-yuan-ji-zhen 派生门点',
    营业时段: [0, 24], 允许武器: false, NPC: [{ 行为: '站柜台', 数量: 1 }, { 行为: '闲逛', 数量: 3 }],
    台词: ['室内.gong-gong-yi-yuan-ji-zhen.介绍', '室内.gong-gong-yi-yuan-ji-zhen.店员', '室内.gong-gong-yi-yuan-ji-zhen.闲逛', '室内.gong-gong-yi-yuan-ji-zhen.告示']
  }),
  'gong-gong-yi-yuan-bing-fang': 建场所({
    id: 'gong-gong-yi-yuan-bing-fang', 类别: '公共', 用途: '医疗', 布局: '病房', 名称键: '室内.gong-gong-yi-yuan-bing-fang',
    门: 室内场所坐标表['gong-gong-yi-yuan-bing-fang'].门, 锚点: 室内场所坐标表['gong-gong-yi-yuan-bing-fang'].锚点, 楼序: null, 楼高: 室内场所坐标表['gong-gong-yi-yuan-bing-fang'].楼高,
    来源: '锚点楼栋 锚点-gong-gong-yi-yuan-bing-fang 派生门点',
    营业时段: [0, 24], 允许武器: false, NPC: [{ 行为: '巡逻', 数量: 1 }, { 行为: '闲逛', 数量: 4 }],
    台词: ['室内.gong-gong-yi-yuan-bing-fang.介绍', '室内.gong-gong-yi-yuan-bing-fang.店员', '室内.gong-gong-yi-yuan-bing-fang.闲逛', '室内.gong-gong-yi-yuan-bing-fang.告示']
  }),
  'shang-ye-shang-chang-zhong-ting': 建场所({
    id: 'shang-ye-shang-chang-zhong-ting', 类别: '商店', 用途: '商业', 布局: '商场中庭', 名称键: '室内.shang-ye-shang-chang-zhong-ting',
    门: 室内场所坐标表['shang-ye-shang-chang-zhong-ting'].门, 锚点: 室内场所坐标表['shang-ye-shang-chang-zhong-ting'].锚点, 楼序: null, 楼高: 室内场所坐标表['shang-ye-shang-chang-zhong-ting'].楼高, 布局缩放: 0.9,
    来源: '锚点楼栋 锚点-shang-ye-shang-chang-zhong-ting 派生门点',
    营业时段: [10, 22], 允许武器: false, NPC: [{ 行为: '闲逛', 数量: 6 }, { 行为: '保安', 数量: 2 }],
    台词: ['室内.shang-ye-shang-chang-zhong-ting.介绍', '室内.shang-ye-shang-chang-zhong-ting.店员', '室内.shang-ye-shang-chang-zhong-ting.闲逛', '室内.shang-ye-shang-chang-zhong-ting.告示']
  }),
  'shang-ye-shang-chang-er-ceng': 建场所({
    id: 'shang-ye-shang-chang-er-ceng', 类别: '商店', 用途: '商业', 布局: '商场二层', 名称键: '室内.shang-ye-shang-chang-er-ceng',
    门: 室内场所坐标表['shang-ye-shang-chang-er-ceng'].门, 锚点: 室内场所坐标表['shang-ye-shang-chang-er-ceng'].锚点, 楼序: null, 楼高: 室内场所坐标表['shang-ye-shang-chang-er-ceng'].楼高,
    来源: '锚点楼栋 锚点-shang-ye-shang-chang-er-ceng 派生门点',
    营业时段: [10, 22], 允许武器: false, NPC: [{ 行为: '站柜台', 数量: 2 }, { 行为: '闲逛', 数量: 4 }],
    台词: ['室内.shang-ye-shang-chang-er-ceng.介绍', '室内.shang-ye-shang-chang-er-ceng.店员', '室内.shang-ye-shang-chang-er-ceng.闲逛', '室内.shang-ye-shang-chang-er-ceng.告示']
  }),
  'jin-rong-yin-hang-ying-ye-ting': 建场所({
    id: 'jin-rong-yin-hang-ying-ye-ting', 类别: '公共', 用途: '金融', 布局: '营业厅', 名称键: '室内.jin-rong-yin-hang-ying-ye-ting',
    门: 室内场所坐标表['jin-rong-yin-hang-ying-ye-ting'].门, 锚点: 室内场所坐标表['jin-rong-yin-hang-ying-ye-ting'].锚点, 楼序: null, 楼高: 室内场所坐标表['jin-rong-yin-hang-ying-ye-ting'].楼高,
    来源: '锚点楼栋 锚点-jin-rong-yin-hang-ying-ye-ting 派生门点',
    营业时段: [9, 17], 允许武器: true, NPC: [{ 行为: '站柜台', 数量: 2 }, { 行为: '巡逻', 数量: 1 }, { 行为: '闲逛', 数量: 1 }],
    台词: ['室内.jin-rong-yin-hang-ying-ye-ting.介绍', '室内.jin-rong-yin-hang-ying-ye-ting.店员', '室内.jin-rong-yin-hang-ying-ye-ting.闲逛', '室内.jin-rong-yin-hang-ying-ye-ting.告示']
  }),
  'jin-rong-jin-ku-qian-ting': 建场所({
    id: 'jin-rong-jin-ku-qian-ting', 类别: '公共', 用途: '金融', 布局: '金库前厅', 名称键: '室内.jin-rong-jin-ku-qian-ting',
    门: 室内场所坐标表['jin-rong-jin-ku-qian-ting'].门, 锚点: 室内场所坐标表['jin-rong-jin-ku-qian-ting'].锚点, 楼序: null, 楼高: 室内场所坐标表['jin-rong-jin-ku-qian-ting'].楼高,
    来源: '锚点楼栋 锚点-jin-rong-jin-ku-qian-ting 派生门点',
    营业时段: [8, 18], 允许武器: true, NPC: [{ 行为: '保安', 数量: 3 }, { 行为: '巡逻', 数量: 2 }],
    台词: ['室内.jin-rong-jin-ku-qian-ting.介绍', '室内.jin-rong-jin-ku-qian-ting.店员', '室内.jin-rong-jin-ku-qian-ting.闲逛', '室内.jin-rong-jin-ku-qian-ting.告示']
  }),
  'yu-le-ye-dian-wu-chi': 建场所({
    id: 'yu-le-ye-dian-wu-chi', 类别: '娱乐', 用途: '娱乐', 布局: '夜店舞池', 名称键: '室内.yu-le-ye-dian-wu-chi',
    门: 室内场所坐标表['yu-le-ye-dian-wu-chi'].门, 锚点: 室内场所坐标表['yu-le-ye-dian-wu-chi'].锚点, 楼序: null, 楼高: 室内场所坐标表['yu-le-ye-dian-wu-chi'].楼高,
    来源: '锚点楼栋 锚点-yu-le-ye-dian-wu-chi 派生门点',
    营业时段: [20, 24], 允许武器: false, NPC: [{ 行为: '调酒', 数量: 1 }, { 行为: '闲逛', 数量: 8 }, { 行为: '保安', 数量: 2 }],
    台词: ['室内.yu-le-ye-dian-wu-chi.介绍', '室内.yu-le-ye-dian-wu-chi.店员', '室内.yu-le-ye-dian-wu-chi.闲逛', '室内.yu-le-ye-dian-wu-chi.告示']
  }),
  'yu-le-ye-dian-hou-tai': 建场所({
    id: 'yu-le-ye-dian-hou-tai', 类别: '娱乐', 用途: '娱乐', 布局: '夜店后台', 名称键: '室内.yu-le-ye-dian-hou-tai',
    门: 室内场所坐标表['yu-le-ye-dian-hou-tai'].门, 锚点: 室内场所坐标表['yu-le-ye-dian-hou-tai'].锚点, 楼序: null, 楼高: 室内场所坐标表['yu-le-ye-dian-hou-tai'].楼高,
    来源: '锚点楼栋 锚点-yu-le-ye-dian-hou-tai 派生门点',
    营业时段: [18, 24], 允许武器: false, NPC: [{ 行为: '闲逛', 数量: 2 }, { 行为: '清洁', 数量: 1 }],
    台词: ['室内.yu-le-ye-dian-hou-tai.介绍', '室内.yu-le-ye-dian-hou-tai.店员', '室内.yu-le-ye-dian-hou-tai.闲逛', '室内.yu-le-ye-dian-hou-tai.告示']
  }),
  'shang-ye-li-fa-dian': 建场所({
    id: 'shang-ye-li-fa-dian', 类别: '商店', 用途: '商业', 布局: '理发店', 名称键: '室内.shang-ye-li-fa-dian',
    门: 室内场所坐标表['shang-ye-li-fa-dian'].门, 锚点: 室内场所坐标表['shang-ye-li-fa-dian'].锚点, 楼序: null, 楼高: 室内场所坐标表['shang-ye-li-fa-dian'].楼高,
    来源: '锚点楼栋 锚点-shang-ye-li-fa-dian 派生门点',
    营业时段: [9, 19], 允许武器: false, NPC: [{ 行为: '站柜台', 数量: 1 }, { 行为: '闲逛', 数量: 2 }],
    台词: ['室内.shang-ye-li-fa-dian.介绍', '室内.shang-ye-li-fa-dian.店员', '室内.shang-ye-li-fa-dian.闲逛', '室内.shang-ye-li-fa-dian.告示']
  }),
  'shang-ye-fu-zhuang-dian': 建场所({
    id: 'shang-ye-fu-zhuang-dian', 类别: '商店', 用途: '商业', 布局: '服装店', 名称键: '室内.shang-ye-fu-zhuang-dian',
    门: 室内场所坐标表['shang-ye-fu-zhuang-dian'].门, 锚点: 室内场所坐标表['shang-ye-fu-zhuang-dian'].锚点, 楼序: null, 楼高: 室内场所坐标表['shang-ye-fu-zhuang-dian'].楼高, 布局缩放: 0.9,
    来源: '锚点楼栋 锚点-shang-ye-fu-zhuang-dian 派生门点',
    营业时段: [10, 21], 允许武器: false, NPC: [{ 行为: '站柜台', 数量: 1 }, { 行为: '闲逛', 数量: 3 }],
    台词: ['室内.shang-ye-fu-zhuang-dian.介绍', '室内.shang-ye-fu-zhuang-dian.店员', '室内.shang-ye-fu-zhuang-dian.闲逛', '室内.shang-ye-fu-zhuang-dian.告示']
  }),
  'shang-ye-qiang-dian': 建场所({
    id: 'shang-ye-qiang-dian', 类别: '商店', 用途: '商业', 布局: '枪店', 名称键: '室内.shang-ye-qiang-dian',
    门: 室内场所坐标表['shang-ye-qiang-dian'].门, 锚点: 室内场所坐标表['shang-ye-qiang-dian'].锚点, 楼序: null, 楼高: 室内场所坐标表['shang-ye-qiang-dian'].楼高,
    来源: '锚点楼栋 锚点-shang-ye-qiang-dian 派生门点',
    营业时段: [9, 20], 允许武器: true, NPC: [{ 行为: '站柜台', 数量: 1 }, { 行为: '保安', 数量: 1 }],
    台词: ['室内.shang-ye-qiang-dian.介绍', '室内.shang-ye-qiang-dian.店员', '室内.shang-ye-qiang-dian.闲逛', '室内.shang-ye-qiang-dian.告示']
  }),
  'yu-le-ba-dao': 建场所({
    id: 'yu-le-ba-dao', 类别: '娱乐', 用途: '娱乐', 布局: '靶道', 名称键: '室内.yu-le-ba-dao',
    门: 室内场所坐标表['yu-le-ba-dao'].门, 锚点: 室内场所坐标表['yu-le-ba-dao'].锚点, 楼序: null, 楼高: 室内场所坐标表['yu-le-ba-dao'].楼高,
    来源: '锚点楼栋 锚点-yu-le-ba-dao 派生门点',
    营业时段: [10, 22], 允许武器: true, NPC: [{ 行为: '站柜台', 数量: 1 }, { 行为: '闲逛', 数量: 2 }],
    台词: ['室内.yu-le-ba-dao.介绍', '室内.yu-le-ba-dao.店员', '室内.yu-le-ba-dao.闲逛', '室内.yu-le-ba-dao.告示']
  }),
  'gong-ye-gai-che-hang': 建场所({
    id: 'gong-ye-gai-che-hang', 类别: '工业', 用途: '工业', 布局: '改车行', 名称键: '室内.gong-ye-gai-che-hang',
    门: 室内场所坐标表['gong-ye-gai-che-hang'].门, 锚点: 室内场所坐标表['gong-ye-gai-che-hang'].锚点, 楼序: null, 楼高: 室内场所坐标表['gong-ye-gai-che-hang'].楼高,
    来源: '锚点楼栋 锚点-gong-ye-gai-che-hang 派生门点',
    营业时段: [8, 20], 允许武器: false, NPC: [{ 行为: '站柜台', 数量: 1 }, { 行为: '清洁', 数量: 2 }],
    台词: ['室内.gong-ye-gai-che-hang.介绍', '室内.gong-ye-gai-che-hang.店员', '室内.gong-ye-gai-che-hang.闲逛', '室内.gong-ye-gai-che-hang.告示']
  }),
  'shang-ye-qi-che-zhan-ting': 建场所({
    id: 'shang-ye-qi-che-zhan-ting', 类别: '商店', 用途: '商业', 布局: '汽车展厅', 名称键: '室内.shang-ye-qi-che-zhan-ting',
    门: 室内场所坐标表['shang-ye-qi-che-zhan-ting'].门, 锚点: 室内场所坐标表['shang-ye-qi-che-zhan-ting'].锚点, 楼序: null, 楼高: 室内场所坐标表['shang-ye-qi-che-zhan-ting'].楼高,
    来源: '锚点楼栋 锚点-shang-ye-qi-che-zhan-ting 派生门点',
    营业时段: [9, 20], 允许武器: false, NPC: [{ 行为: '站柜台', 数量: 2 }, { 行为: '闲逛', 数量: 3 }],
    台词: ['室内.shang-ye-qi-che-zhan-ting.介绍', '室内.shang-ye-qi-che-zhan-ting.店员', '室内.shang-ye-qi-che-zhan-ting.闲逛', '室内.shang-ye-qi-che-zhan-ting.告示']
  }),
  'shang-ye-can-ting': 建场所({
    id: 'shang-ye-can-ting', 类别: '商店', 用途: '商业', 布局: '餐厅', 名称键: '室内.shang-ye-can-ting',
    门: 室内场所坐标表['shang-ye-can-ting'].门, 锚点: 室内场所坐标表['shang-ye-can-ting'].锚点, 楼序: null, 楼高: 室内场所坐标表['shang-ye-can-ting'].楼高,
    来源: '锚点楼栋 锚点-shang-ye-can-ting 派生门点',
    营业时段: [11, 23], 允许武器: false, NPC: [{ 行为: '站柜台', 数量: 1 }, { 行为: '闲逛', 数量: 5 }, { 行为: '清洁', 数量: 1 }],
    台词: ['室内.shang-ye-can-ting.介绍', '室内.shang-ye-can-ting.店员', '室内.shang-ye-can-ting.闲逛', '室内.shang-ye-can-ting.告示']
  }),
  'shang-ye-ka-fei-guan': 建场所({
    id: 'shang-ye-ka-fei-guan', 类别: '商店', 用途: '商业', 布局: '咖啡馆', 名称键: '室内.shang-ye-ka-fei-guan',
    门: 室内场所坐标表['shang-ye-ka-fei-guan'].门, 锚点: 室内场所坐标表['shang-ye-ka-fei-guan'].锚点, 楼序: null, 楼高: 室内场所坐标表['shang-ye-ka-fei-guan'].楼高,
    来源: '锚点楼栋 锚点-shang-ye-ka-fei-guan 派生门点',
    营业时段: [7, 21], 允许武器: false, NPC: [{ 行为: '站柜台', 数量: 1 }, { 行为: '闲逛', 数量: 3 }],
    台词: ['室内.shang-ye-ka-fei-guan.介绍', '室内.shang-ye-ka-fei-guan.店员', '室内.shang-ye-ka-fei-guan.闲逛', '室内.shang-ye-ka-fei-guan.告示']
  }),
  'yu-le-jian-shen-fang': 建场所({
    id: 'yu-le-jian-shen-fang', 类别: '娱乐', 用途: '娱乐', 布局: '健身房', 名称键: '室内.yu-le-jian-shen-fang',
    门: 室内场所坐标表['yu-le-jian-shen-fang'].门, 锚点: 室内场所坐标表['yu-le-jian-shen-fang'].锚点, 楼序: null, 楼高: 室内场所坐标表['yu-le-jian-shen-fang'].楼高,
    来源: '锚点楼栋 锚点-yu-le-jian-shen-fang 派生门点',
    营业时段: [6, 23], 允许武器: false, NPC: [{ 行为: '站柜台', 数量: 1 }, { 行为: '闲逛', 数量: 4 }, { 行为: '清洁', 数量: 1 }],
    台词: ['室内.yu-le-jian-shen-fang.介绍', '室内.yu-le-jian-shen-fang.店员', '室内.yu-le-jian-shen-fang.闲逛', '室内.yu-le-jian-shen-fang.告示']
  }),
  'yu-le-tai-qiu-ting': 建场所({
    id: 'yu-le-tai-qiu-ting', 类别: '娱乐', 用途: '娱乐', 布局: '台球厅', 名称键: '室内.yu-le-tai-qiu-ting',
    门: 室内场所坐标表['yu-le-tai-qiu-ting'].门, 锚点: 室内场所坐标表['yu-le-tai-qiu-ting'].锚点, 楼序: null, 楼高: 室内场所坐标表['yu-le-tai-qiu-ting'].楼高,
    来源: '锚点楼栋 锚点-yu-le-tai-qiu-ting 派生门点',
    营业时段: [14, 24], 允许武器: false, NPC: [{ 行为: '站柜台', 数量: 1 }, { 行为: '闲逛', 数量: 4 }],
    台词: ['室内.yu-le-tai-qiu-ting.介绍', '室内.yu-le-tai-qiu-ting.店员', '室内.yu-le-tai-qiu-ting.闲逛', '室内.yu-le-tai-qiu-ting.告示']
  }),
  'yu-le-du-chang-da-ting': 建场所({
    id: 'yu-le-du-chang-da-ting', 类别: '娱乐', 用途: '娱乐', 布局: '赌场大厅', 名称键: '室内.yu-le-du-chang-da-ting',
    门: 室内场所坐标表['yu-le-du-chang-da-ting'].门, 锚点: 室内场所坐标表['yu-le-du-chang-da-ting'].锚点, 楼序: null, 楼高: 室内场所坐标表['yu-le-du-chang-da-ting'].楼高,
    来源: '锚点楼栋 锚点-yu-le-du-chang-da-ting 派生门点',
    营业时段: [0, 24], 允许武器: true, NPC: [{ 行为: '站柜台', 数量: 2 }, { 行为: '保安', 数量: 4 }, { 行为: '闲逛', 数量: 6 }],
    台词: ['室内.yu-le-du-chang-da-ting.介绍', '室内.yu-le-du-chang-da-ting.店员', '室内.yu-le-du-chang-da-ting.闲逛', '室内.yu-le-du-chang-da-ting.告示']
  }),
  'yu-le-du-chang-vip': 建场所({
    id: 'yu-le-du-chang-vip', 类别: '娱乐', 用途: '娱乐', 布局: '赌场VIP', 名称键: '室内.yu-le-du-chang-vip',
    门: 室内场所坐标表['yu-le-du-chang-vip'].门, 锚点: 室内场所坐标表['yu-le-du-chang-vip'].锚点, 楼序: null, 楼高: 室内场所坐标表['yu-le-du-chang-vip'].楼高,
    来源: '锚点楼栋 锚点-yu-le-du-chang-vip 派生门点',
    营业时段: [18, 24], 允许武器: true, NPC: [{ 行为: '保安', 数量: 2 }, { 行为: '闲逛', 数量: 2 }],
    台词: ['室内.yu-le-du-chang-vip.介绍', '室内.yu-le-du-chang-vip.店员', '室内.yu-le-du-chang-vip.闲逛', '室内.yu-le-du-chang-vip.告示']
  }),
  'zhu-su-jiu-dian-da-tang': 建场所({
    id: 'zhu-su-jiu-dian-da-tang', 类别: '住宅', 用途: '住宿', 布局: '酒店大堂', 名称键: '室内.zhu-su-jiu-dian-da-tang',
    门: 室内场所坐标表['zhu-su-jiu-dian-da-tang'].门, 锚点: 室内场所坐标表['zhu-su-jiu-dian-da-tang'].锚点, 楼序: null, 楼高: 室内场所坐标表['zhu-su-jiu-dian-da-tang'].楼高,
    来源: '锚点楼栋 锚点-zhu-su-jiu-dian-da-tang 派生门点',
    营业时段: [0, 24], 允许武器: false, NPC: [{ 行为: '站柜台', 数量: 2 }, { 行为: '闲逛', 数量: 3 }, { 行为: '保安', 数量: 1 }],
    台词: ['室内.zhu-su-jiu-dian-da-tang.介绍', '室内.zhu-su-jiu-dian-da-tang.店员', '室内.zhu-su-jiu-dian-da-tang.闲逛', '室内.zhu-su-jiu-dian-da-tang.告示']
  }),
  'zhu-su-jiu-dian-zou-lang': 建场所({
    id: 'zhu-su-jiu-dian-zou-lang', 类别: '住宅', 用途: '住宿', 布局: '酒店走廊', 名称键: '室内.zhu-su-jiu-dian-zou-lang',
    门: 室内场所坐标表['zhu-su-jiu-dian-zou-lang'].门, 锚点: 室内场所坐标表['zhu-su-jiu-dian-zou-lang'].锚点, 楼序: null, 楼高: 室内场所坐标表['zhu-su-jiu-dian-zou-lang'].楼高,
    来源: '锚点楼栋 锚点-zhu-su-jiu-dian-zou-lang 派生门点',
    营业时段: [0, 24], 允许武器: false, NPC: [{ 行为: '清洁', 数量: 2 }, { 行为: '闲逛', 数量: 1 }],
    台词: ['室内.zhu-su-jiu-dian-zou-lang.介绍', '室内.zhu-su-jiu-dian-zou-lang.店员', '室内.zhu-su-jiu-dian-zou-lang.闲逛', '室内.zhu-su-jiu-dian-zou-lang.告示']
  }),
  'zhu-zhai-gong-yu-kai-jian': 建场所({
    id: 'zhu-zhai-gong-yu-kai-jian', 类别: '住宅', 用途: '住宅', 布局: '公寓开间', 名称键: '室内.zhu-zhai-gong-yu-kai-jian',
    门: 室内场所坐标表['zhu-zhai-gong-yu-kai-jian'].门, 锚点: 室内场所坐标表['zhu-zhai-gong-yu-kai-jian'].锚点, 楼序: null, 楼高: 室内场所坐标表['zhu-zhai-gong-yu-kai-jian'].楼高,
    来源: '锚点楼栋 锚点-zhu-zhai-gong-yu-kai-jian 派生门点',
    营业时段: [0, 24], 允许武器: false, NPC: [{ 行为: '闲逛', 数量: 1 }],
    台词: ['室内.zhu-zhai-gong-yu-kai-jian.介绍', '室内.zhu-zhai-gong-yu-kai-jian.店员', '室内.zhu-zhai-gong-yu-kai-jian.闲逛', '室内.zhu-zhai-gong-yu-kai-jian.告示']
  }),
  'zhu-zhai-gong-yu-liang-ju': 建场所({
    id: 'zhu-zhai-gong-yu-liang-ju', 类别: '住宅', 用途: '住宅', 布局: '公寓两居', 名称键: '室内.zhu-zhai-gong-yu-liang-ju',
    门: 室内场所坐标表['zhu-zhai-gong-yu-liang-ju'].门, 锚点: 室内场所坐标表['zhu-zhai-gong-yu-liang-ju'].锚点, 楼序: null, 楼高: 室内场所坐标表['zhu-zhai-gong-yu-liang-ju'].楼高,
    来源: '锚点楼栋 锚点-zhu-zhai-gong-yu-liang-ju 派生门点',
    营业时段: [0, 24], 允许武器: false, NPC: [{ 行为: '闲逛', 数量: 1 }],
    台词: ['室内.zhu-zhai-gong-yu-liang-ju.介绍', '室内.zhu-zhai-gong-yu-liang-ju.店员', '室内.zhu-zhai-gong-yu-liang-ju.闲逛', '室内.zhu-zhai-gong-yu-liang-ju.告示']
  }),
  'zhu-zhai-gong-yu-ding-ceng': 建场所({
    id: 'zhu-zhai-gong-yu-ding-ceng', 类别: '住宅', 用途: '住宅', 布局: '公寓顶层', 名称键: '室内.zhu-zhai-gong-yu-ding-ceng',
    门: 室内场所坐标表['zhu-zhai-gong-yu-ding-ceng'].门, 锚点: 室内场所坐标表['zhu-zhai-gong-yu-ding-ceng'].锚点, 楼序: null, 楼高: 室内场所坐标表['zhu-zhai-gong-yu-ding-ceng'].楼高,
    来源: '锚点楼栋 锚点-zhu-zhai-gong-yu-ding-ceng 派生门点',
    营业时段: [0, 24], 允许武器: false, NPC: [{ 行为: '闲逛', 数量: 1 }],
    台词: ['室内.zhu-zhai-gong-yu-ding-ceng.介绍', '室内.zhu-zhai-gong-yu-ding-ceng.店员', '室内.zhu-zhai-gong-yu-ding-ceng.闲逛', '室内.zhu-zhai-gong-yu-ding-ceng.告示']
  }),
  'jiao-tong-di-xia-ting-che-chang': 建场所({
    id: 'jiao-tong-di-xia-ting-che-chang', 类别: '公共', 用途: '交通', 布局: '地下停车场', 名称键: '室内.jiao-tong-di-xia-ting-che-chang',
    门: 室内场所坐标表['jiao-tong-di-xia-ting-che-chang'].门, 锚点: 室内场所坐标表['jiao-tong-di-xia-ting-che-chang'].锚点, 楼序: null, 楼高: 室内场所坐标表['jiao-tong-di-xia-ting-che-chang'].楼高,
    来源: '锚点楼栋 锚点-jiao-tong-di-xia-ting-che-chang 派生门点',
    营业时段: [0, 24], 允许武器: false, NPC: [{ 行为: '巡逻', 数量: 1 }, { 行为: '清洁', 数量: 2 }],
    台词: ['室内.jiao-tong-di-xia-ting-che-chang.介绍', '室内.jiao-tong-di-xia-ting-che-chang.店员', '室内.jiao-tong-di-xia-ting-che-chang.闲逛', '室内.jiao-tong-di-xia-ting-che-chang.告示']
  }),
  'jiao-tong-di-tie-zhan-ting': 建场所({
    id: 'jiao-tong-di-tie-zhan-ting', 类别: '公共', 用途: '交通', 布局: '地铁站厅', 名称键: '室内.jiao-tong-di-tie-zhan-ting',
    门: 室内场所坐标表['jiao-tong-di-tie-zhan-ting'].门, 锚点: 室内场所坐标表['jiao-tong-di-tie-zhan-ting'].锚点, 楼序: null, 楼高: 室内场所坐标表['jiao-tong-di-tie-zhan-ting'].楼高,
    来源: '锚点楼栋 锚点-jiao-tong-di-tie-zhan-ting 派生门点',
    营业时段: [5, 24], 允许武器: false, NPC: [{ 行为: '巡逻', 数量: 2 }, { 行为: '闲逛', 数量: 5 }],
    台词: ['室内.jiao-tong-di-tie-zhan-ting.介绍', '室内.jiao-tong-di-tie-zhan-ting.店员', '室内.jiao-tong-di-tie-zhan-ting.闲逛', '室内.jiao-tong-di-tie-zhan-ting.告示']
  }),
  'jiao-tong-di-tie-zhan-tai': 建场所({
    id: 'jiao-tong-di-tie-zhan-tai', 类别: '公共', 用途: '交通', 布局: '地铁站台', 名称键: '室内.jiao-tong-di-tie-zhan-tai',
    门: 室内场所坐标表['jiao-tong-di-tie-zhan-tai'].门, 锚点: 室内场所坐标表['jiao-tong-di-tie-zhan-tai'].锚点, 楼序: null, 楼高: 室内场所坐标表['jiao-tong-di-tie-zhan-tai'].楼高, 布局缩放: 0.9,
    来源: '锚点楼栋 锚点-jiao-tong-di-tie-zhan-tai 派生门点',
    营业时段: [5, 24], 允许武器: false, NPC: [{ 行为: '闲逛', 数量: 4 }, { 行为: '巡逻', 数量: 1 }],
    台词: ['室内.jiao-tong-di-tie-zhan-tai.介绍', '室内.jiao-tong-di-tie-zhan-tai.店员', '室内.jiao-tong-di-tie-zhan-tai.闲逛', '室内.jiao-tong-di-tie-zhan-tai.告示']
  }),
  'gong-ye-ma-tou-peng': 建场所({
    id: 'gong-ye-ma-tou-peng', 类别: '工业', 用途: '工业', 布局: '码头棚', 名称键: '室内.gong-ye-ma-tou-peng',
    门: 室内场所坐标表['gong-ye-ma-tou-peng'].门, 锚点: 室内场所坐标表['gong-ye-ma-tou-peng'].锚点, 楼序: null, 楼高: 室内场所坐标表['gong-ye-ma-tou-peng'].楼高,
    来源: '锚点楼栋 锚点-gong-ye-ma-tou-peng 派生门点',
    营业时段: [6, 20], 允许武器: false, NPC: [{ 行为: '值班', 数量: 1 }, { 行为: '清洁', 数量: 2 }],
    台词: ['室内.gong-ye-ma-tou-peng.介绍', '室内.gong-ye-ma-tou-peng.店员', '室内.gong-ye-ma-tou-peng.闲逛', '室内.gong-ye-ma-tou-peng.告示']
  }),
  'gong-ye-chuan-wu': 建场所({
    id: 'gong-ye-chuan-wu', 类别: '工业', 用途: '工业', 布局: '船坞', 名称键: '室内.gong-ye-chuan-wu',
    门: 室内场所坐标表['gong-ye-chuan-wu'].门, 锚点: 室内场所坐标表['gong-ye-chuan-wu'].锚点, 楼序: null, 楼高: 室内场所坐标表['gong-ye-chuan-wu'].楼高,
    来源: '锚点楼栋 锚点-gong-ye-chuan-wu 派生门点',
    营业时段: [6, 20], 允许武器: false, NPC: [{ 行为: '值班', 数量: 1 }, { 行为: '巡逻', 数量: 1 }],
    台词: ['室内.gong-ye-chuan-wu.介绍', '室内.gong-ye-chuan-wu.店员', '室内.gong-ye-chuan-wu.闲逛', '室内.gong-ye-chuan-wu.告示']
  }),
  'jiao-tong-hou-ji-ting': 建场所({
    id: 'jiao-tong-hou-ji-ting', 类别: '公共', 用途: '交通', 布局: '候机厅', 名称键: '室内.jiao-tong-hou-ji-ting',
    门: 室内场所坐标表['jiao-tong-hou-ji-ting'].门, 锚点: 室内场所坐标表['jiao-tong-hou-ji-ting'].锚点, 楼序: null, 楼高: 室内场所坐标表['jiao-tong-hou-ji-ting'].楼高,
    来源: '锚点楼栋 锚点-jiao-tong-hou-ji-ting 派生门点',
    营业时段: [0, 24], 允许武器: true, NPC: [{ 行为: '站柜台', 数量: 2 }, { 行为: '保安', 数量: 3 }, { 行为: '闲逛', 数量: 5 }],
    台词: ['室内.jiao-tong-hou-ji-ting.介绍', '室内.jiao-tong-hou-ji-ting.店员', '室内.jiao-tong-hou-ji-ting.闲逛', '室内.jiao-tong-hou-ji-ting.告示']
  }),
  'ban-gong-kai-fang-ceng': 建场所({
    id: 'ban-gong-kai-fang-ceng', 类别: '公共', 用途: '办公', 布局: '开放办公层', 名称键: '室内.ban-gong-kai-fang-ceng',
    门: 室内场所坐标表['ban-gong-kai-fang-ceng'].门, 锚点: 室内场所坐标表['ban-gong-kai-fang-ceng'].锚点, 楼序: null, 楼高: 室内场所坐标表['ban-gong-kai-fang-ceng'].楼高,
    来源: '锚点楼栋 锚点-ban-gong-kai-fang-ceng 派生门点',
    营业时段: [8, 20], 允许武器: false, NPC: [{ 行为: '闲逛', 数量: 4 }, { 行为: '清洁', 数量: 1 }],
    台词: ['室内.ban-gong-kai-fang-ceng.介绍', '室内.ban-gong-kai-fang-ceng.店员', '室内.ban-gong-kai-fang-ceng.闲逛', '室内.ban-gong-kai-fang-ceng.告示']
  }),
  'wen-hua-mei-shu-guan': 建场所({
    id: 'wen-hua-mei-shu-guan', 类别: '公共', 用途: '文化', 布局: '美术馆', 名称键: '室内.wen-hua-mei-shu-guan',
    门: 室内场所坐标表['wen-hua-mei-shu-guan'].门, 锚点: 室内场所坐标表['wen-hua-mei-shu-guan'].锚点, 楼序: null, 楼高: 室内场所坐标表['wen-hua-mei-shu-guan'].楼高,
    来源: '锚点楼栋 锚点-wen-hua-mei-shu-guan 派生门点',
    营业时段: [10, 18], 允许武器: false, NPC: [{ 行为: '保安', 数量: 2 }, { 行为: '闲逛', 数量: 3 }],
    台词: ['室内.wen-hua-mei-shu-guan.介绍', '室内.wen-hua-mei-shu-guan.店员', '室内.wen-hua-mei-shu-guan.闲逛', '室内.wen-hua-mei-shu-guan.告示']
  }),
  'wen-hua-yin-yue-ting': 建场所({
    id: 'wen-hua-yin-yue-ting', 类别: '公共', 用途: '文化', 布局: '音乐厅', 名称键: '室内.wen-hua-yin-yue-ting',
    门: 室内场所坐标表['wen-hua-yin-yue-ting'].门, 锚点: 室内场所坐标表['wen-hua-yin-yue-ting'].锚点, 楼序: null, 楼高: 室内场所坐标表['wen-hua-yin-yue-ting'].楼高,
    来源: '锚点楼栋 锚点-wen-hua-yin-yue-ting 派生门点',
    营业时段: [16, 23], 允许武器: false, NPC: [{ 行为: '闲逛', 数量: 4 }, { 行为: '保安', 数量: 1 }],
    台词: ['室内.wen-hua-yin-yue-ting.介绍', '室内.wen-hua-yin-yue-ting.店员', '室内.wen-hua-yin-yue-ting.闲逛', '室内.wen-hua-yin-yue-ting.告示']
  }),
  'wen-hua-tu-shu-guan': 建场所({
    id: 'wen-hua-tu-shu-guan', 类别: '公共', 用途: '文化', 布局: '图书馆', 名称键: '室内.wen-hua-tu-shu-guan',
    门: 室内场所坐标表['wen-hua-tu-shu-guan'].门, 锚点: 室内场所坐标表['wen-hua-tu-shu-guan'].锚点, 楼序: null, 楼高: 室内场所坐标表['wen-hua-tu-shu-guan'].楼高,
    来源: '锚点楼栋 锚点-wen-hua-tu-shu-guan 派生门点',
    营业时段: [9, 20], 允许武器: false, NPC: [{ 行为: '闲逛', 数量: 4 }, { 行为: '清洁', 数量: 1 }],
    台词: ['室内.wen-hua-tu-shu-guan.介绍', '室内.wen-hua-tu-shu-guan.店员', '室内.wen-hua-tu-shu-guan.闲逛', '室内.wen-hua-tu-shu-guan.告示']
  }),
  'zong-jiao-jiao-tang': 建场所({
    id: 'zong-jiao-jiao-tang', 类别: '公共', 用途: '宗教', 布局: '教堂', 名称键: '室内.zong-jiao-jiao-tang',
    门: 室内场所坐标表['zong-jiao-jiao-tang'].门, 锚点: 室内场所坐标表['zong-jiao-jiao-tang'].锚点, 楼序: null, 楼高: 室内场所坐标表['zong-jiao-jiao-tang'].楼高,
    来源: '锚点楼栋 锚点-zong-jiao-jiao-tang 派生门点',
    营业时段: [6, 20], 允许武器: false, NPC: [{ 行为: '闲逛', 数量: 3 }],
    台词: ['室内.zong-jiao-jiao-tang.介绍', '室内.zong-jiao-jiao-tang.店员', '室内.zong-jiao-jiao-tang.闲逛', '室内.zong-jiao-jiao-tang.告示']
  }),
  'gong-gong-xiao-fang-zhan': 建场所({
    id: 'gong-gong-xiao-fang-zhan', 类别: '公共', 用途: '治安', 布局: '消防站', 名称键: '室内.gong-gong-xiao-fang-zhan',
    门: 室内场所坐标表['gong-gong-xiao-fang-zhan'].门, 锚点: 室内场所坐标表['gong-gong-xiao-fang-zhan'].锚点, 楼序: null, 楼高: 室内场所坐标表['gong-gong-xiao-fang-zhan'].楼高,
    来源: '锚点楼栋 锚点-gong-gong-xiao-fang-zhan 派生门点',
    营业时段: [0, 24], 允许武器: true, NPC: [{ 行为: '值班', 数量: 2 }, { 行为: '巡逻', 数量: 2 }, { 行为: '清洁', 数量: 1 }],
    台词: ['室内.gong-gong-xiao-fang-zhan.介绍', '室内.gong-gong-xiao-fang-zhan.店员', '室内.gong-gong-xiao-fang-zhan.闲逛', '室内.gong-gong-xiao-fang-zhan.告示']
  }),
  'gong-ye-tuo-che-chang': 建场所({
    id: 'gong-ye-tuo-che-chang', 类别: '工业', 用途: '工业', 布局: '拖车场', 名称键: '室内.gong-ye-tuo-che-chang',
    门: 室内场所坐标表['gong-ye-tuo-che-chang'].门, 锚点: 室内场所坐标表['gong-ye-tuo-che-chang'].锚点, 楼序: null, 楼高: 室内场所坐标表['gong-ye-tuo-che-chang'].楼高,
    来源: '锚点楼栋 锚点-gong-ye-tuo-che-chang 派生门点',
    营业时段: [7, 19], 允许武器: false, NPC: [{ 行为: '站柜台', 数量: 1 }, { 行为: '清洁', 数量: 1 }],
    台词: ['室内.gong-ye-tuo-che-chang.介绍', '室内.gong-ye-tuo-che-chang.店员', '室内.gong-ye-tuo-che-chang.闲逛', '室内.gong-ye-tuo-che-chang.告示']
  }),
  'shang-ye-xi-yi-dian': 建场所({
    id: 'shang-ye-xi-yi-dian', 类别: '商店', 用途: '商业', 布局: '洗衣店', 名称键: '室内.shang-ye-xi-yi-dian',
    门: 室内场所坐标表['shang-ye-xi-yi-dian'].门, 锚点: 室内场所坐标表['shang-ye-xi-yi-dian'].锚点, 楼序: null, 楼高: 室内场所坐标表['shang-ye-xi-yi-dian'].楼高,
    来源: '锚点楼栋 锚点-shang-ye-xi-yi-dian 派生门点',
    营业时段: [7, 22], 允许武器: false, NPC: [{ 行为: '站柜台', 数量: 1 }, { 行为: '闲逛', 数量: 3 }],
    台词: ['室内.shang-ye-xi-yi-dian.介绍', '室内.shang-ye-xi-yi-dian.店员', '室内.shang-ye-xi-yi-dian.闲逛', '室内.shang-ye-xi-yi-dian.告示']
  }),
  'yu-le-lu-yin-peng': 建场所({
    id: 'yu-le-lu-yin-peng', 类别: '娱乐', 用途: '娱乐', 布局: '录音棚', 名称键: '室内.yu-le-lu-yin-peng',
    门: 室内场所坐标表['yu-le-lu-yin-peng'].门, 锚点: 室内场所坐标表['yu-le-lu-yin-peng'].锚点, 楼序: null, 楼高: 室内场所坐标表['yu-le-lu-yin-peng'].楼高,
    来源: '锚点楼栋 锚点-yu-le-lu-yin-peng 派生门点',
    营业时段: [12, 24], 允许武器: false, NPC: [{ 行为: '闲逛', 数量: 2 }],
    台词: ['室内.yu-le-lu-yin-peng.介绍', '室内.yu-le-lu-yin-peng.店员', '室内.yu-le-lu-yin-peng.闲逛', '室内.yu-le-lu-yin-peng.告示']
  }),
  'yu-le-quan-guan': 建场所({
    id: 'yu-le-quan-guan', 类别: '娱乐', 用途: '娱乐', 布局: '拳馆', 名称键: '室内.yu-le-quan-guan',
    门: 室内场所坐标表['yu-le-quan-guan'].门, 锚点: 室内场所坐标表['yu-le-quan-guan'].锚点, 楼序: null, 楼高: 室内场所坐标表['yu-le-quan-guan'].楼高,
    来源: '锚点楼栋 锚点-yu-le-quan-guan 派生门点',
    营业时段: [13, 23], 允许武器: false, NPC: [{ 行为: '站柜台', 数量: 1 }, { 行为: '闲逛', 数量: 3 }],
    台词: ['室内.yu-le-quan-guan.介绍', '室内.yu-le-quan-guan.店员', '室内.yu-le-quan-guan.闲逛', '室内.yu-le-quan-guan.告示']
  }),
  'shang-ye-ma-tou-jiu-ba': 建场所({
    id: 'shang-ye-ma-tou-jiu-ba', 类别: '商店', 用途: '商业', 布局: '码头酒吧', 名称键: '室内.shang-ye-ma-tou-jiu-ba',
    门: 室内场所坐标表['shang-ye-ma-tou-jiu-ba'].门, 锚点: 室内场所坐标表['shang-ye-ma-tou-jiu-ba'].锚点, 楼序: null, 楼高: 室内场所坐标表['shang-ye-ma-tou-jiu-ba'].楼高,
    来源: '锚点楼栋 锚点-shang-ye-ma-tou-jiu-ba 派生门点',
    营业时段: [16, 24], 允许武器: true, NPC: [{ 行为: '调酒', 数量: 1 }, { 行为: '闲逛', 数量: 4 }],
    台词: ['室内.shang-ye-ma-tou-jiu-ba.介绍', '室内.shang-ye-ma-tou-jiu-ba.店员', '室内.shang-ye-ma-tou-jiu-ba.闲逛', '室内.shang-ye-ma-tou-jiu-ba.告示']
  }),
  'shang-ye-jie-bian-xiao-shi-tan': 建场所({
    id: 'shang-ye-jie-bian-xiao-shi-tan', 类别: '商店', 用途: '商业', 布局: '小食摊', 名称键: '室内.shang-ye-jie-bian-xiao-shi-tan',
    门: 室内场所坐标表['shang-ye-jie-bian-xiao-shi-tan'].门, 锚点: 室内场所坐标表['shang-ye-jie-bian-xiao-shi-tan'].锚点, 楼序: null, 楼高: 室内场所坐标表['shang-ye-jie-bian-xiao-shi-tan'].楼高,
    来源: '锚点楼栋 锚点-shang-ye-jie-bian-xiao-shi-tan 派生门点',
    营业时段: [10, 22], 允许武器: false, NPC: [{ 行为: '站柜台', 数量: 1 }, { 行为: '闲逛', 数量: 2 }],
    台词: ['室内.shang-ye-jie-bian-xiao-shi-tan.介绍', '室内.shang-ye-jie-bian-xiao-shi-tan.店员', '室内.shang-ye-jie-bian-xiao-shi-tan.闲逛', '室内.shang-ye-jie-bian-xiao-shi-tan.告示']
  }),
  'gong-ye-wen-shi': 建场所({
    id: 'gong-ye-wen-shi', 类别: '工业', 用途: '工业', 布局: '温室', 名称键: '室内.gong-ye-wen-shi',
    门: 室内场所坐标表['gong-ye-wen-shi'].门, 锚点: 室内场所坐标表['gong-ye-wen-shi'].锚点, 楼序: null, 楼高: 室内场所坐标表['gong-ye-wen-shi'].楼高,
    来源: '锚点楼栋 锚点-gong-ye-wen-shi 派生门点',
    营业时段: [8, 18], 允许武器: false, NPC: [{ 行为: '清洁', 数量: 1 }, { 行为: '闲逛', 数量: 2 }],
    台词: ['室内.gong-ye-wen-shi.介绍', '室内.gong-ye-wen-shi.店员', '室内.gong-ye-wen-shi.闲逛', '室内.gong-ye-wen-shi.告示']
  })
});

export const 室内场所序列: readonly string[] = Object.freeze(Object.keys(室内场所表));

export const 可拥有场所表: readonly 室内场所定义[] = Object.freeze(
  室内场所序列.filter((编号) => 场所可拥有(室内场所表[编号])).map((编号) => 室内场所表[编号])
);

export function 取室内场所(id: unknown): 室内场所定义 | null {
  return typeof id === 'string' && Object.hasOwn(室内场所表, id) ? 室内场所表[id] : null;
}

export function 陈设列表(布局: 场所布局): readonly 陈设块[] {
  return 布局陈设表[布局] ?? Object.freeze([]);
}

export function 房间适配(id: string): { 宽: number; 深: number; 偏移X: number } | null {
  return 房间适配表[id] ?? null;
}

export function 房间尺寸表(布局: 场所布局): 房间尺寸 {
  return 布局房间表[布局];
}

export function 房间内净半宽(房间: 房间尺寸): number {
  return 房间.宽 / 2 - 房间墙厚 / 2;
}

export function 房间内净半深(房间: 房间尺寸): number {
  return 房间.深 / 2 - 房间墙厚 / 2;
}

export function 房间旋转(场所: 室内场所定义): number {
  return 场所.门.朝向 + Math.PI;
}

export function 房间中心(场所: 室内场所定义): { x: number; z: number } {
  const 角 = 房间旋转(场所);
  const 半深 = 场所.房间.深 / 2;
  const 偏移 = 场所.房间偏移 ?? 0;
  return {
    x: 场所.门.x + Math.sin(角) * 半深 + Math.cos(角) * 偏移,
    z: 场所.门.z + Math.cos(角) * 半深 - Math.sin(角) * 偏移
  };
}

export function 世界位置转局部(场所: 室内场所定义, x: number, z: number): { x: number; z: number } {
  const 角 = 房间旋转(场所);
  const 中心 = 房间中心(场所);
  const 余 = Math.cos(角);
  const 正 = Math.sin(角);
  const dx = x - 中心.x;
  const dz = z - 中心.z;
  return { x: dx * 余 - dz * 正, z: dx * 正 + dz * 余 };
}

export function 局部位置转世界(场所: 室内场所定义, x: number, z: number): { x: number; z: number } {
  const 角 = 房间旋转(场所);
  const 中心 = 房间中心(场所);
  const 余 = Math.cos(角);
  const 正 = Math.sin(角);
  return { x: 中心.x + x * 余 + z * 正, z: 中心.z - x * 正 + z * 余 };
}

export function 室内后撤距离(场所: 室内场所定义, x: number, z: number, 角度: number, 期望距离: number, 余量 = 室内相机贴墙余量): number {
  if (!(期望距离 > 0)) return 0;
  const 局部 = 世界位置转局部(场所, x, z);
  const 旋 = 房间旋转(场所);
  const 反x = -Math.sin(角度);
  const 反z = -Math.cos(角度);
  const 余弦 = Math.cos(旋);
  const 正弦 = Math.sin(旋);
  const 局反x = 反x * 余弦 - 反z * 正弦;
  const 局反z = 反x * 正弦 + 反z * 余弦;
  const 半宽 = 房间内净半宽(场所.房间) - 余量;
  const 半深 = 房间内净半深(场所.房间) - 余量;
  let 限制 = Number.POSITIVE_INFINITY;
  if (局反x > 1e-6) 限制 = Math.min(限制, (半宽 - 局部.x) / 局反x);
  else if (局反x < -1e-6) 限制 = Math.min(限制, (-半宽 - 局部.x) / 局反x);
  if (局反z > 1e-6) 限制 = Math.min(限制, (半深 - 局部.z) / 局反z);
  else if (局反z < -1e-6) 限制 = Math.min(限制, (-半深 - 局部.z) / 局反z);
  const 墙限制 = Number.isFinite(限制) ? Math.max(0, 限制) : 期望距离;
  const 相机可行 = (距离: number): boolean => {
    const 点x = 局部.x + 局反x * 距离;
    const 点z = 局部.z + 局反z * 距离;
    for (const 项 of 陈设列表(场所.布局)) {
      if (!项.阻挡 || 项.底 > 1.1 || 项.高 < 1.2) continue;
      const 横 = Math.abs(Math.cos(项.朝向 ?? 项.旋转)) > 0.5 ? 项.宽 : 项.深;
      const 纵 = Math.abs(Math.cos(项.朝向 ?? 项.旋转)) > 0.5 ? 项.深 : 项.宽;
      if (点x > 项.x - 横 / 2 - 0.2 && 点x < 项.x + 横 / 2 + 0.2 && 点z > 项.z - 纵 / 2 - 0.2 && 点z < 项.z + 纵 / 2 + 0.2) return false;
    }
    return true;
  };
  let 距离 = Math.max(室内相机最近距离, Math.min(期望距离, 墙限制));
  while (距离 > 室内相机最近距离 && !相机可行(距离)) 距离 = Math.max(室内相机最近距离, 距离 - 0.2);
  return 距离;
}

export function 出生位置(场所: 室内场所定义): { x: number; z: number; 朝向: number } {
  const 局部 = 局部位置转世界(场所, -(场所.房间偏移 ?? 0), -房间内净半深(场所.房间) + 门厅深度);
  return { x: 局部.x, z: 局部.z, 朝向: 房间旋转(场所) };
}

export function 出口位置(场所: 室内场所定义): { x: number; z: number } {
  return 局部位置转世界(场所, -(场所.房间偏移 ?? 0), -房间内净半深(场所.房间) + 1.1);
}

export function 室外离开位置(场所: 室内场所定义, 距离 = 1.6): { x: number; z: number; 朝向: number } {
  const nx = Math.sin(场所.门.朝向);
  const nz = Math.cos(场所.门.朝向);
  return { x: 场所.门.x + nx * 距离, z: 场所.门.z + nz * 距离, 朝向: 场所.门.朝向 + Math.PI };
}

export function 在出口区域(场所: 室内场所定义, x: number, z: number): boolean {
  const 局部 = 世界位置转局部(场所, x, z);
  const 半深 = 房间内净半深(场所.房间);
  return Math.abs(局部.x + (场所.房间偏移 ?? 0)) <= 出口容差 && 局部.z <= -半深 + 门厅深度 + 0.4;
}

export function 在门口(场所: 室内场所定义, x: number, z: number, 容差 = 门口判定距离): boolean {
  const dx = x - 场所.门.x;
  const dz = z - 场所.门.z;
  if (Math.hypot(dx, dz) > 容差) return false;
  const 外向 = dx * Math.sin(场所.门.朝向) + dz * Math.cos(场所.门.朝向);
  return 外向 > -0.8;
}

export function 最近入口(位置: { x: number; z: number } | null, 容差 = 门口判定距离): 室内场所定义 | null {
  if (!位置 || !Number.isFinite(位置.x) || !Number.isFinite(位置.z)) return null;
  let 最近: 室内场所定义 | null = null;
  let 最近距离 = Infinity;
  for (const 编号 of 室内场所序列) {
    const 场所 = 室内场所表[编号];
    const 距离 = Math.hypot(位置.x - 场所.门.x, 位置.z - 场所.门.z);
    if (距离 > 容差 || 距离 >= 最近距离) continue;
    if (!在门口(场所, 位置.x, 位置.z, 容差)) continue;
    最近 = 场所;
    最近距离 = 距离;
  }
  return 最近;
}

export function 场所陈设(场所: 室内场所定义): readonly 陈设块[] {
  return 场所.陈设 ?? 陈设列表(场所.布局);
}

export function 场所阻挡(场所: 室内场所定义): readonly 阻挡矩形[] {
  return 陈设转阻挡(场所陈设(场所));
}

export function 场所内墙(场所: 室内场所定义): readonly 阻挡矩形[] {
  return 场所.内墙 ?? [];
}

export function 场所碰撞(场所: 室内场所定义): readonly 阻挡矩形[] {
  return Object.freeze([...场所阻挡(场所), ...场所内墙(场所)]);
}

export interface 房间盒 {
  场所: string;
  中心: { x: number; z: number };
  旋转: number;
  半宽: number;
  半深: number;
  层高: number;
  内墙: readonly 阻挡矩形[];
}

export function 建房间盒(场所: 室内场所定义): 房间盒 {
  return Object.freeze({
    场所: 场所.id,
    中心: 房间中心(场所),
    旋转: 房间旋转(场所),
    半宽: 房间内净半宽(场所.房间),
    半深: 房间内净半深(场所.房间),
    层高: 场所.房间.层高,
    内墙: 场所内墙(场所)
  });
}

export function 阻挡矩形(布局: 场所布局): readonly 阻挡矩形[] {
  const 结果: 阻挡矩形[] = [];
  for (const 项 of 陈设列表(布局)) {
    if (!项.阻挡 || 项.底 > 0.35) continue;
    if (项.旋转 !== 0) continue;
    结果.push({ x0: 项.x - 项.宽 / 2, x1: 项.x + 项.宽 / 2, z0: 项.z - 项.深 / 2, z1: 项.z + 项.深 / 2 });
  }
  return 结果;
}

export function 解算房间移动(场所: 室内场所定义, x: number, z: number, 半径 = 人物半径, 障碍?: readonly 阻挡矩形[]): { x: number; z: number } {
  const 局部 = 世界位置转局部(场所, x, z);
  const 半宽 = 房间内净半宽(场所.房间) - 半径;
  const 半深 = 房间内净半深(场所.房间) - 半径;
  let lx = Math.max(-半宽, Math.min(半宽, 局部.x));
  let lz = Math.max(-半深, Math.min(半深, 局部.z));
  const 矩形表 = (障碍 ?? 场所碰撞(场所)).map((矩形) => ({
    x0: 矩形.x0 - 半径,
    x1: 矩形.x1 + 半径,
    z0: 矩形.z0 - 半径,
    z1: 矩形.z1 + 半径
  }));
  const 占位 = (px: number, pz: number) => 矩形表.some((矩形) => px > 矩形.x0 && px < 矩形.x1 && pz > 矩形.z0 && pz < 矩形.z1);
  for (let 轮 = 0; 轮 < 8; 轮++) {
    const 命中 = 矩形表.find((矩形) => lx > 矩形.x0 && lx < 矩形.x1 && lz > 矩形.z0 && lz < 矩形.z1);
    if (!命中) break;
    const 余量 = 1e-3;
    const 候选 = [
      { x: 命中.x0 - 余量, z: lz, 距离: lx - 命中.x0 + 余量 },
      { x: 命中.x1 + 余量, z: lz, 距离: 命中.x1 - lx + 余量 },
      { x: lx, z: 命中.z0 - 余量, 距离: lz - 命中.z0 + 余量 },
      { x: lx, z: 命中.z1 + 余量, 距离: 命中.z1 - lz + 余量 }
    ].filter((项) => Math.abs(项.x) <= 半宽 && Math.abs(项.z) <= 半深);
    候选.sort((a, b) => a.距离 - b.距离);
    const 可用 = 候选.find((项) => !占位(项.x, 项.z));
    const 选中 = 可用 ?? 候选[0];
    if (!选中) break;
    lx = 选中.x;
    lz = 选中.z;
  }
  return 局部位置转世界(场所, lx, lz);
}

export function 房间内可站立(场所: 室内场所定义, x: number, z: number, 半径 = 人物半径, 障碍?: readonly 阻挡矩形[]): boolean {
  const 局部 = 世界位置转局部(场所, x, z);
  if (Math.abs(局部.x) > 房间内净半宽(场所.房间) - 半径) return false;
  if (Math.abs(局部.z) > 房间内净半深(场所.房间) - 半径) return false;
  for (const 矩形 of 障碍 ?? 场所阻挡(场所)) {
    if (局部.x > 矩形.x0 - 半径 && 局部.x < 矩形.x1 + 半径 && 局部.z > 矩形.z0 - 半径 && 局部.z < 矩形.z1 + 半径) return false;
  }
  return true;
}

export function 陈设转阻挡(陈设: readonly 陈设块[]): readonly 阻挡矩形[] {
  const 结果: 阻挡矩形[] = [];
  for (const 项 of 陈设) {
    if (!项.阻挡 || 项.底 > 0.35 || 项.旋转 !== 0) continue;
    结果.push({ x0: 项.x - 项.宽 / 2, x1: 项.x + 项.宽 / 2, z0: 项.z - 项.深 / 2, z1: 项.z + 项.深 / 2 });
  }
  return 结果;
}
