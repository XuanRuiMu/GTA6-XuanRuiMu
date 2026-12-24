import { 世界锚点表, 世界锚点总数, 按编号取世界锚点, 按类型取世界锚点 } from './世界锚点表.js';
import { 室内场所表, 室内场所序列 } from './室内场所.js';
import { 全部设施类型, 现有来源声明, type 地点锚点 } from './世界锚点派生.js';
import type { 设施类型 } from './任务数据.js';

export { 类型规格表, 现有来源声明, 全部设施类型 } from './世界锚点派生.js';
export type { 派生规则编号, 地点锚点, 类型规格 } from './世界锚点派生.js';
export { 世界锚点表, 世界锚点总数, 按编号取世界锚点, 按类型取世界锚点 };

export const 地点锚点表: readonly 地点锚点[] = 世界锚点表;
export const 地点锚点总数 = 世界锚点总数;

export function 按编号取锚点(id: unknown): 地点锚点 | null {
  return 按编号取世界锚点(id);
}

export function 按类型取锚点(设施: 设施类型): readonly 地点锚点[] {
  return 按类型取世界锚点(设施);
}

export function 最近锚点(设施: 设施类型, x: number, z: number, 最大距离: number = Number.POSITIVE_INFINITY): 地点锚点 | null {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  let 最近: 地点锚点 | null = null;
  let 最近距离 = 最大距离;
  for (const 锚点 of 按类型取锚点(设施)) {
    const 距离 = Math.hypot(锚点.x - x, 锚点.z - z);
    if (距离 <= 最近距离) {
      最近距离 = 距离;
      最近 = 锚点;
    }
  }
  return 最近;
}

export type 类型覆盖 = { 设施类型: 设施类型; 锚点数: number; 来源注册表: string | null };

export function 类型覆盖表(): readonly 类型覆盖[] {
  return 全部设施类型.map((设施) => ({
    设施类型: 设施,
    锚点数: 按类型取锚点(设施).length,
    来源注册表: 现有来源声明[设施] ?? null
  }));
}

export const 场所设施类型表: Readonly<Record<string, 设施类型>> = Object.freeze({
  'shang-dian-bianli': '便利店',
  'shang-dian-DangPu': '古董店',
  'shang-dian-zhubao': '珠宝店',
  'shang-dian-yinhang': '银行',
  'shang-dian-jinku': '银行',
  'zhu-zhai-gongyu': '公寓',
  'zhu-zhai-dudong': '住宅',
  'zhu-zhai-motel': '酒店',
  'ren-wu-cangku': '仓库',
  'ren-wu-lvsuo': '律所',
  'ren-wu-jiudian': '酒店',
  'gong-gong-jing-cha-ju-da-ting': '办公室',
  'gong-gong-jing-cha-ju-ju-liu-qu': '监狱',
  'gong-gong-yi-yuan-ji-zhen': '医院',
  'gong-gong-yi-yuan-bing-fang': '医院',
  'shang-ye-shang-chang-zhong-ting': '高档会所',
  'shang-ye-shang-chang-er-ceng': '办公室',
  'jin-rong-yin-hang-ying-ye-ting': '银行',
  'jin-rong-jin-ku-qian-ting': '珠宝店',
  'yu-le-ye-dian-wu-chi': '夜店',
  'yu-le-ye-dian-hou-tai': '夜店',
  'shang-ye-li-fa-dian': '理发店',
  'shang-ye-fu-zhuang-dian': '服装店',
  'shang-ye-qiang-dian': '枪店',
  'yu-le-ba-dao': '枪店',
  'gong-ye-gai-che-hang': '改装店',
  'shang-ye-qi-che-zhan-ting': '车行',
  'shang-ye-can-ting': '餐厅',
  'shang-ye-ka-fei-guan': '餐厅',
  'yu-le-jian-shen-fang': '健身房',
  'yu-le-tai-qiu-ting': '夜店',
  'yu-le-du-chang-da-ting': '夜店',
  'yu-le-du-chang-vip': '夜店',
  'zhu-su-jiu-dian-da-tang': '酒店',
  'zhu-su-jiu-dian-zou-lang': '酒店',
  'zhu-zhai-gong-yu-kai-jian': '公寓',
  'zhu-zhai-gong-yu-liang-ju': '公寓',
  'zhu-zhai-gong-yu-ding-ceng': '公寓',
  'jiao-tong-di-xia-ting-che-chang': '停车楼',
  'jiao-tong-di-tie-zhan-ting': '住宅',
  'jiao-tong-di-tie-zhan-tai': '住宅',
  'gong-ye-ma-tou-peng': '码头',
  'gong-ye-chuan-wu': '船厂',
  'jiao-tong-hou-ji-ting': '机场',
  'ban-gong-kai-fang-ceng': '办公室',
  'wen-hua-mei-shu-guan': '艺术博物馆',
  'wen-hua-yin-yue-ting': '豪宅',
  'wen-hua-tu-shu-guan': '豪宅',
  'zong-jiao-jiao-tang': '住宅',
  'gong-gong-xiao-fang-zhan': '仓库',
  'gong-ye-tuo-che-chang': '拖车',
  'shang-ye-xi-yi-dian': '洗车店',
  'yu-le-lu-yin-peng': '酒吧',
  'yu-le-quan-guan': '地下拳场',
  'shang-ye-ma-tou-jiu-ba': '酒吧',
  'shang-ye-jie-bian-xiao-shi-tan': '餐厅',
  'gong-ye-wen-shi': '仓库'
});

export const 场所锚点容差 = 60;

export type 场所锚点方式 = '同址' | '就近' | '缺锚点';

export type 场所锚点对齐 = {
  场所: string;
  设施类型: 设施类型 | null;
  锚点: string | null;
  方式: 场所锚点方式;
  距离: number;
  类型一致: boolean;
};

export type 锚点场所对齐 = {
  锚点: string;
  设施类型: 设施类型;
  场所: string | null;
  距离: number;
};

export const 室内锚点表: readonly 地点锚点[] = Object.freeze(地点锚点表.filter((锚点) => 锚点.室内));

const 锚点配对表: readonly { 场所: string; 锚点: 地点锚点; 距离: number; 同类: boolean }[] = Object.freeze(
  室内场所序列.flatMap((编号) => {
    const 场所 = 室内场所表[编号];
    const 类型 = 场所设施类型表[编号] ?? null;
    return 室内锚点表.map((锚点) => ({
      场所: 编号,
      锚点,
      距离: Math.hypot(锚点.x - 场所.锚点.x, 锚点.z - 场所.锚点.z),
      同类: 类型 !== null && 锚点.设施类型 === 类型
    }));
  }).sort((甲, 乙) => Number(乙.同类) - Number(甲.同类) || 甲.距离 - 乙.距离)
);

const 场所配对 = new Map<string, { 锚点: 地点锚点; 距离: number; 类型一致: boolean }>();
const 已占锚点 = new Set<string>();
for (const 配对 of 锚点配对表) {
  if (配对.距离 > 场所锚点容差) continue;
  if (场所配对.has(配对.场所) || 已占锚点.has(配对.锚点.id)) continue;
  场所配对.set(配对.场所, { 锚点: 配对.锚点, 距离: 配对.距离, 类型一致: 配对.同类 });
  已占锚点.add(配对.锚点.id);
}

export const 场所锚点对应表: readonly 场所锚点对齐[] = Object.freeze(
  室内场所序列.map((编号) => {
    const 配对 = 场所配对.get(编号);
    if (!配对) return Object.freeze({ 场所: 编号, 设施类型: 场所设施类型表[编号] ?? null, 锚点: null, 方式: '缺锚点' as const, 距离: Infinity, 类型一致: false });
    return Object.freeze({
      场所: 编号,
      设施类型: 场所设施类型表[编号] ?? null,
      锚点: 配对.锚点.id,
      方式: (配对.距离 <= 1 ? '同址' : '就近') as 场所锚点方式,
      距离: 配对.距离,
      类型一致: 配对.类型一致
    });
  })
);

export const 场所锚点缺口: readonly 场所锚点对齐[] = Object.freeze(场所锚点对应表.filter((项) => 项.方式 === '缺锚点'));

export const 锚点场所对应表: readonly 锚点场所对齐[] = Object.freeze(
  室内锚点表.map((锚点) => {
    const 编号 = 场所锚点对应表.find((项) => 项.锚点 === 锚点.id)?.场所 ?? null;
    const 距离 = 编号 ? (场所配对.get(编号)?.距离 ?? Infinity) : Infinity;
    return Object.freeze({ 锚点: 锚点.id, 设施类型: 锚点.设施类型, 场所: 编号, 距离 });
  })
);

export const 锚点场所缺口: readonly 锚点场所对齐[] = Object.freeze(锚点场所对应表.filter((项) => 项.场所 === null));
