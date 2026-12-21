import { 约束世界坐标, 是可行走陆地, 是水域坐标, 玩家出生坐标, 解析目的地, 水面高度, 目的地注册表 } from './罪恶都市世界.js';
import { 发现注册表 } from './潜水领域.js';
import { 商店表 } from './商店实体.js';
import { 玩法定义表 } from './玩法领域.js';
import { 室内场所表, 室内场所序列 } from './室内场所.js';
import type { 设施类型 } from './任务数据.js';

export type 派生规则编号 = 'R1' | 'R2' | 'R3' | 'R4' | 'R5' | 'R6' | 'R7' | 'R8';

export type 地点锚点 = {
  id: string;
  设施类型: 设施类型;
  x: number;
  z: number;
  半径: number;
  派生规则: readonly 派生规则编号[];
  派生依据: string;
  来源: '当前街区派生的可玩数据' | '既有注册表';
  兼用类型: readonly 设施类型[];
  室内: boolean;
  需要几何: boolean;
  来源注册表: string | null;
};

export type 类型规格 = {
  前缀: string;
  新增数: number;
  半径: number;
  室内: boolean;
  需要几何: boolean;
  规则: readonly 派生规则编号[];
  依据: string;
};

export const 现有来源声明: Readonly<Partial<Record<设施类型, string>>> = Object.freeze({
  便利店: '商店表:BianLiDian',
  停机坪: '目的地注册表:helipad',
  古董店: '商店表:DangPu',
  咖啡店: '商店表:BianLiDian',
  折扣店: '商店表:BianLiDian',
  机场: '目的地注册表:jichang',
  珠宝店: '商店表:ZhuBaoDian',
  码头: '目的地注册表:matou',
  银行: '商店表:XiaoYinHang+商店表:DaJinKu',
  市区道路: 'city-config:全部大道表+全部街道表',
  水域: '潜水领域:发现注册表',
  活动场地: '玩法领域:玩法定义表',
  街区: '罪恶都市世界:目的地注册表',
  街道: 'city-config:全部街道表',
  西桥: 'city-config:外围桥梁.gwb',
  钓点: '玩法领域:玩法定义表.钓鱼'
});

export const 类型规格表: Readonly<Record<设施类型, 类型规格>> = Object.freeze({
  仓库: { 前缀: 'cangKu', 新增数: 5, 半径: 16, 室内: true, 需要几何: true, 规则: ['R2', 'R3'], 依据: 'R2 路网交叉口取点；R3 复用商店室内模板做货架与装卸口' },
  住宅: { 前缀: 'zhuZhai', 新增数: 10, 半径: 12, 室内: true, 需要几何: true, 规则: ['R2', 'R3', 'R8'], 依据: 'R2 路网交叉口取点；R3 室内模板；R8 给带二层的住宅预留楼层' },
  便利店: { 前缀: 'bianLiDian', 新增数: 1, 半径: 8, 室内: true, 需要几何: false, 规则: ['R2', 'R3'], 依据: 'R2 取点补齐第二家；R3 直接复用 BianLiDian 的室内布局' },
  信号塔: { 前缀: 'xinHaoTa', 新增数: 3, 半径: 10, 室内: false, 需要几何: true, 规则: ['R2'], 依据: 'R2 取点，塔体与攀爬面按 R8 之外的独立垂直结构处理' },
  停机坪: { 前缀: 'tingJiPing', 新增数: 1, 半径: 24, 室内: false, 需要几何: false, 规则: ['R2'], 依据: 'R2 以机场目的地为基点沿跑道侧偏移，复用现有机场地面' },
  停车场: { 前缀: 'tingCheChang', 新增数: 3, 半径: 20, 室内: false, 需要几何: false, 规则: ['R2'], 依据: 'R2 取点，复用路面与停车线，不新建建筑' },
  停车楼: { 前缀: 'tingCheLou', 新增数: 1, 半径: 22, 室内: true, 需要几何: true, 规则: ['R2', 'R8'], 依据: 'R2 取点；R8 多层，顶层需要可站立面' },
  健身房: { 前缀: 'jianShenFang', 新增数: 1, 半径: 18, 室内: true, 需要几何: true, 规则: ['R2', 'R3', 'R8'], 依据: 'R2 取点；R3 室内模板；R8 分出 Trauma Floor' },
  公寓: { 前缀: 'gongYu', 新增数: 8, 半径: 12, 室内: true, 需要几何: true, 规则: ['R2', 'R3', 'R8'], 依据: 'R2 取点；R3 复用住宅室内模板；R8 顶层公寓按楼层字段' },
  办公室: { 前缀: 'banGongShi', 新增数: 3, 半径: 14, 室内: true, 需要几何: true, 规则: ['R2', 'R3'], 依据: 'R2 取点；R3 复用当铺室内模板做前台与后室' },
  医院: { 前缀: 'yiYuan', 新增数: 3, 半径: 22, 室内: true, 需要几何: true, 规则: ['R2', 'R3', 'R8'], 依据: 'R2 取点；R3 室内模板；R8 二楼病房与急诊区' },
  卡车: { 前缀: 'kaChe', 新增数: 1, 半径: 6, 室内: true, 需要几何: true, 规则: ['R5', 'R2'], 依据: 'R5 载具锚点，客户端 车身规格表 新增 truck 车身；R2 在路网交叉口登记' },
  地下拳场: { 前缀: 'diXiaQuanChang', 新增数: 1, 半径: 18, 室内: true, 需要几何: true, 规则: ['R2', 'R8'], 依据: 'R2 取点；R8 地下层，与折扣店同址' },
  塔楼: { 前缀: 'taLou', 新增数: 1, 半径: 10, 室内: false, 需要几何: true, 规则: ['R2', 'R8'], 依据: 'R2 取点；R8 高台，挂在水泥厂范围' },
  夜店: { 前缀: 'yeDian', 新增数: 8, 半径: 20, 室内: true, 需要几何: true, 规则: ['R2', 'R3', 'R8'], 依据: 'R2 取点；R3 复用赌场室内模板做吧台与舞池；R8 屋顶酒吧层' },
  小巷: { 前缀: 'xiaoXiang', 新增数: 1, 半径: 8, 室内: false, 需要几何: false, 规则: ['R7', 'R2'], 依据: 'R7 取相邻两条支路之间的连接段；R2 落点' },
  屋顶: { 前缀: 'wuDing', 新增数: 2, 半径: 14, 室内: false, 需要几何: false, 规则: ['R2', 'R8'], 依据: 'R2 取点；R8 屋顶层，复用已有建筑顶面' },
  律所: { 前缀: 'lvSuo', 新增数: 1, 半径: 12, 室内: true, 需要几何: true, 规则: ['R2', 'R3', 'R8'], 依据: 'R2 取点；R3 办公室模板；R8 二楼 201 室' },
  房车营地: { 前缀: 'fangCheYingDi', 新增数: 1, 半径: 18, 室内: false, 需要几何: true, 规则: ['R2'], 依据: 'R2 取郊区路网交叉口，房车模型围成营地' },
  扣押场: { 前缀: 'kouYaChang', 新增数: 1, 半径: 22, 室内: false, 需要几何: true, 规则: ['R2'], 依据: 'R2 取点，围栏与集装箱，集装箱要可攀爬' },
  拆车厂: { 前缀: 'chaiCheChang', 新增数: 1, 半径: 22, 室内: false, 需要几何: true, 规则: ['R2'], 依据: 'R2 取郊区点，废车堆与车棚' },
  拖车: { 前缀: 'tuoChe', 新增数: 1, 半径: 10, 室内: true, 需要几何: true, 规则: ['R2'], 依据: 'R2 取点，复用房车模型做可进入拖车' },
  据点: { 前缀: 'juDian', 新增数: 3, 半径: 14, 室内: true, 需要几何: true, 规则: ['R2', 'R3'], 依据: 'R2 取点；R3 室内模板，销赃人据点可复用' },
  服装店: { 前缀: 'fuZhuangDian', 新增数: 1, 半径: 8, 室内: true, 需要几何: true, 规则: ['R2', 'R3'], 依据: 'R2 取点；R3 便利店模板改货架' },
  机场: { 前缀: 'jiChang', 新增数: 1, 半径: 40, 室内: false, 需要几何: false, 规则: ['R2'], 依据: 'R2 以 jichang 为基点偏移出第二处机场锚点（Mile Zero）' },
  武器店: { 前缀: 'wuQiDian', 新增数: 1, 半径: 9, 室内: true, 需要几何: true, 规则: ['R2', 'R3'], 依据: 'R2 取点；R3 便利店模板加武器柜' },
  水务公司: { 前缀: 'shuiWuGongSi', 新增数: 1, 半径: 18, 室内: true, 需要几何: true, 规则: ['R2', 'R3', 'R8'], 依据: 'R2 取点；R3 办公室模板；R8 高层与楼后入口' },
  水泥厂: { 前缀: 'shuiNiChang', 新增数: 1, 半径: 30, 室内: false, 需要几何: true, 规则: ['R2'], 依据: 'R2 取郊区点，开阔场与塔楼配套' },
  洗车店: { 前缀: 'xiCheDian', 新增数: 1, 半径: 12, 室内: true, 需要几何: true, 规则: ['R2'], 依据: 'R2 取点，车行模板改造' },
  海岸警卫队基地: { 前缀: 'haiAnJingWeiDuiJiDi', 新增数: 1, 半径: 30, 室内: false, 需要几何: true, 规则: ['R4'], 依据: 'R4 取潜水发现点夹到岸上，码头模型加围栏' },
  海鲜店: { 前缀: 'haiXianDian', 新增数: 1, 半径: 12, 室内: true, 需要几何: true, 规则: ['R2', 'R3'], 依据: 'R2 取点；R3 商店模板加后廊' },
  游客中心: { 前缀: 'youKeZhongXin', 新增数: 1, 半径: 14, 室内: true, 需要几何: true, 规则: ['R2', 'R3', 'R8'], 依据: 'R2 取点；R3 室内模板；R8 二楼储物柜' },
  珠宝店: { 前缀: 'zhuBaoDian', 新增数: 2, 半径: 10, 室内: true, 需要几何: false, 规则: ['R2', 'R3'], 依据: 'R2 取点补齐到三家；R3 复用 ZhuBaoDian 布局' },
  理发店: { 前缀: 'liFaDian', 新增数: 1, 半径: 8, 室内: true, 需要几何: true, 规则: ['R2', 'R3'], 依据: 'R2 取点；R3 商店模板加镜台' },
  监狱: { 前缀: 'jianYu', 新增数: 1, 半径: 26, 室内: true, 需要几何: true, 规则: ['R2', 'R3'], 依据: 'R2 取郊区点；R3 室内模板分牢房与会见室' },
  码头: { 前缀: 'maTou', 新增数: 5, 半径: 18, 室内: false, 需要几何: false, 规则: ['R4'], 依据: 'R4 取潜水发现点后夹到最近陆地，得到岸边锚点' },
  空地: { 前缀: 'kongDi', 新增数: 1, 半径: 24, 室内: false, 需要几何: false, 规则: ['R2'], 依据: 'R2 取路网交叉口，临时场地不需要建筑' },
  策划室: { 前缀: 'ceHuaShi', 新增数: 1, 半径: 14, 室内: true, 需要几何: true, 规则: ['R2', 'R3'], 依据: 'R2 取点；R3 据点模板加长桌与地图墙' },
  船厂: { 前缀: 'chuanChang', 新增数: 1, 半径: 24, 室内: false, 需要几何: true, 规则: ['R4'], 依据: 'R4 取潜水点夹到岸上，船台与库房' },
  艺术博物馆: { 前缀: 'yiShuBoWuGuan', 新增数: 1, 半径: 20, 室内: true, 需要几何: true, 规则: ['R2', 'R3'], 依据: 'R2 取市区点；R3 室内模板加展厅' },
  营地: { 前缀: 'yingDi', 新增数: 1, 半径: 20, 室内: false, 需要几何: true, 规则: ['R2'], 依据: 'R2 取点，围栏与守卫位，复用房车营地模型' },
  豪宅: { 前缀: 'haoZhai', 新增数: 3, 半径: 22, 室内: true, 需要几何: true, 规则: ['R2', 'R3', 'R8'], 依据: 'R2 取点；R3 住宅模板放大；R8 庭院与二层' },
  货运航站: { 前缀: 'huoYunHangZhan', 新增数: 1, 半径: 26, 室内: true, 需要几何: true, 规则: ['R2'], 依据: 'R2 以 jichang 为基点偏移出货运区，仓库模板' },
  车库: { 前缀: 'cheKu', 新增数: 3, 半径: 14, 室内: true, 需要几何: true, 规则: ['R2', 'R3'], 依据: 'R2 取点；R3 商店模板加卷帘门' },
  车行: { 前缀: 'cheHang', 新增数: 4, 半径: 16, 室内: true, 需要几何: true, 规则: ['R2', 'R3'], 依据: 'R2 取点；R3 商店模板加改装台与展位' },
  酒吧: { 前缀: 'jiuBa', 新增数: 2, 半径: 14, 室内: true, 需要几何: true, 规则: ['R2', 'R3', 'R8'], 依据: 'R2 取点；R3 赌场模板改吧台；R8 屋顶酒吧' },
  酒店: { 前缀: 'jiuDian', 新增数: 4, 半径: 18, 室内: true, 需要几何: true, 规则: ['R2', 'R3', 'R8'], 依据: 'R2 取点；R3 室内模板分前台与客房；R8 泳池层' },
  餐厅: { 前缀: 'canTing', 新增数: 3, 半径: 12, 室内: true, 需要几何: true, 规则: ['R2', 'R3'], 依据: 'R2 取点；R3 便利店模板加座位与厨房' },
  古董店: { 前缀: 'guDongDian', 新增数: 0, 半径: 10, 室内: true, 需要几何: false, 规则: ['R2', 'R3'], 依据: '复用当铺 DangPu（-6,486），不新增锚点' },
  咖啡店: { 前缀: 'kaFeiDian', 新增数: 0, 半径: 10, 室内: true, 需要几何: false, 规则: ['R2', 'R3'], 依据: '复用便利店 BianLiDian（-1851,-2980）' },
  市区道路: { 前缀: 'shiQuDaoLu', 新增数: 0, 半径: 0, 室内: false, 需要几何: false, 规则: ['R7'], 依据: '复用 city-config 的 全部大道表 / 全部街道表' },
  折扣店: { 前缀: 'zheKouDian', 新增数: 0, 半径: 10, 室内: true, 需要几何: false, 规则: ['R2', 'R3'], 依据: '复用便利店 BianLiDian' },
  水域: { 前缀: 'shuiYu', 新增数: 0, 半径: 0, 室内: false, 需要几何: false, 规则: ['R4'], 依据: '复用 潜水领域 的 33 个发现点' },
  活动场地: { 前缀: 'huoDongChangDi', 新增数: 0, 半径: 0, 室内: false, 需要几何: false, 规则: ['R2'], 依据: '复用 玩法领域 的 29 个场地' },
  街区: { 前缀: 'jieQu', 新增数: 0, 半径: 0, 室内: false, 需要几何: false, 规则: ['R1'], 依据: '复用 7 个目的地 + 取分区' },
  街道: { 前缀: 'jieDao', 新增数: 0, 半径: 0, 室内: false, 需要几何: false, 规则: ['R7'], 依据: '复用 全部街道表 + 最近道路' },
  西桥: { 前缀: 'xiQiao', 新增数: 0, 半径: 0, 室内: false, 需要几何: false, 规则: ['R6'], 依据: '复用 外围桥梁 的 gwb' },
  钓点: { 前缀: 'diaoDian', 新增数: 0, 半径: 10, 室内: false, 需要几何: false, 规则: ['R4'], 依据: '复用 玩法领域 的 2 个钓鱼场地' },
  银行: { 前缀: 'yinHang', 新增数: 1, 半径: 14, 室内: true, 需要几何: false, 规则: ['R2', 'R3'], 依据: 'R2 取点补齐第三家；R3 复用 XiaoYinHang 布局' },
  改装店: { 前缀: 'gaiZhuangDian', 新增数: 3, 半径: 14, 室内: true, 需要几何: true, 规则: ['R2', 'R3'], 依据: 'R2 附近街区取点；R3 复用洗车店模板做喷漆工位与举升机' },
  枪店: { 前缀: 'qiangDian', 新增数: 2, 半径: 10, 室内: true, 需要几何: true, 规则: ['R2', 'R3'], 依据: 'R2 附近街区取点；R3 便利店模板加枪柜与柜台' },
  泥地赛道: { 前缀: 'niDiSaiDao', 新增数: 1, 半径: 30, 室内: false, 需要几何: true, 规则: ['R2'], 依据: 'R2 郊区路网交叉口取点，围出泥地环道与看台' },
  高档会所: { 前缀: 'gaoDangHuiSuo', 新增数: 2, 半径: 20, 室内: true, 需要几何: true, 规则: ['R2', 'R3', 'R8'], 依据: 'R2 市区取点；R3 夜店模板做前台与宴会厅；R8 二层贵宾区' }
});

export const 全部设施类型: readonly 设施类型[] = Object.freeze(Object.keys(类型规格表) as 设施类型[]);

const 方向表: readonly (readonly [number, number])[] = Object.freeze([
  [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]
]);

const 同类最小间距 = 24;
const 通用最小间距 = 10;

function 坐标键(x: number, z: number): string {
  return `${x.toFixed(2)},${z.toFixed(2)}`;
}

let 岸边游标 = 0;

const 已用路口 = new Set<string>();
const 已落坐标 = new Set<string>();
const 锚点表: 地点锚点[] = [];

function 间距合法(设施: 设施类型, x: number, z: number): boolean {
  for (const 锚点 of 锚点表) {
    const 距离 = Math.hypot(锚点.x - x, 锚点.z - z);
    const 阈值 = 锚点.设施类型 === 设施 ? 同类最小间距 : 通用最小间距;
    if (距离 < 阈值) return false;
  }
  return true;
}

function 路网点(设施: 设施类型, 序号: number): { x: number; z: number } | null {
  for (let 尝试 = 0; 尝试 < 1200; 尝试++) {
    const 基点 = 玩家出生坐标(`地点锚点-${设施}-${序号}-${尝试}`);
    const 路口 = 坐标键(基点.x, 基点.z);
    if (已用路口.has(路口)) continue;
    const 方向 = 方向表[(序号 * 3 + 尝试) % 8];
    const 偏移 = 4 + ((序号 + 尝试) % 4) * 3;
    const 点 = 约束世界坐标({ x: 基点.x + 方向[0] * 偏移, z: 基点.z + 方向[1] * 偏移 });
    if (!是可行走陆地(点)) continue;
    if (是水域坐标({ x: 点.x, y: 水面高度, z: 点.z })) continue;
    if (已落坐标.has(坐标键(点.x, 点.z))) continue;
    if (!间距合法(设施, 点.x, 点.z)) continue;
    已用路口.add(路口);
    return { x: 点.x, z: 点.z };
  }
  return null;
}

function 岸边点(设施: 设施类型, _序号: number): { x: number; z: number } | null {
  const 岸边序号 = [0, 4, 8, 12, 16, 20, 24, 28, 32];
  const 潜点 = 发现注册表[岸边序号[岸边游标 % 岸边序号.length] % 发现注册表.length];
  岸边游标 += 1;
  const 点 = 约束世界坐标({ x: 潜点.x, z: 潜点.z });
  if (!是可行走陆地(点)) return null;
  if (是水域坐标({ x: 点.x, y: 水面高度, z: 点.z })) return null;
  if (已落坐标.has(坐标键(点.x, 点.z))) return null;
  if (!间距合法(设施, 点.x, 点.z)) return null;
  return { x: 点.x, z: 点.z };
}

function 机场场点(设施: 设施类型, 序号: number): { x: number; z: number } | null {
  const 机场 = 解析目的地('jichang');
  if (!机场) return null;
  const 偏移表: Readonly<Record<string, readonly (readonly [number, number])[]>> = Object.freeze({
    机场: [[320, -60]],
    停机坪: [[160, 40]],
    货运航站: [[-200, 160]]
  });
  const 偏移 = 偏移表[设施]?.[序号 - 1];
  if (!偏移) return null;
  const 点 = 约束世界坐标({ x: 机场.x + 偏移[0], z: 机场.z + 偏移[1] });
  if (!是可行走陆地(点)) return null;
  if (是水域坐标({ x: 点.x, y: 水面高度, z: 点.z })) return null;
  if (已落坐标.has(坐标键(点.x, 点.z))) return null;
  if (!间距合法(设施, 点.x, 点.z)) return null;
  return { x: 点.x, z: 点.z };
}

function 生成点(设施: 设施类型, 序号: number, 规则: readonly 派生规则编号[]): { x: number; z: number } {
  const 候选 = 规则.includes('R4') ? 岸边点(设施, 序号) : 规则.includes('R5') ? 路网点(设施, 序号) : ['机场', '停机坪', '货运航站'].includes(设施) ? 机场场点(设施, 序号) : 路网点(设施, 序号);
  if (!候选) throw new Error(`无法为 ${设施} 生成第 ${序号} 个地点锚点`);
  return 候选;
}

for (const 设施 of 全部设施类型) {
  const 规格 = 类型规格表[设施];
  for (let 序号 = 1; 序号 <= 规格.新增数; 序号++) {
    const 点 = 生成点(设施, 序号, 规格.规则);
    已落坐标.add(坐标键(点.x, 点.z));
    锚点表.push(Object.freeze({
      id: `${规格.前缀}${String(序号).padStart(2, '0')}`,
      设施类型: 设施,
      x: 点.x,
      z: 点.z,
      半径: 规格.半径,
      派生规则: 规格.规则,
      派生依据: 规格.依据,
      来源: '当前街区派生的可玩数据' as const,
      室内: 规格.室内,
      需要几何: 规格.需要几何,
      来源注册表: 现有来源声明[设施] ?? null,
      兼用类型: []
    }));
  }
}

const 既有兼用表: Readonly<Record<string, readonly 设施类型[]>> = Object.freeze({
  'BianLiDian': ['便利店', '咖啡店', '折扣店'],
  DangPu: ['古董店'],
  'ZhuBaoDian': ['珠宝店'],
  XiaoYinHang: ['银行'],
  DaJinKu: ['银行'],
  helipad: ['停机坪', '市区道路', '街区', '街道'],
  jichang: ['机场', '市区道路', '街区', '街道'],
  matou: ['码头', '市区道路', '街区', '街道'],
  haibin: ['街区', '街道', '市区道路'],
  shizhongxin: ['街区', '街道', '市区道路'],
  gongyuan: ['街区', '街道', '市区道路'],
  jiaowai: ['街区', '街道', '市区道路'],
  gwb: ['西桥', '街道']
});

const 既有类型表: Readonly<Record<string, 设施类型>> = Object.freeze({
  'BianLiDian': '便利店',
  DangPu: '古董店',
  'ZhuBaoDian': '珠宝店',
  XiaoYinHang: '银行',
  DaJinKu: '银行',
  helipad: '停机坪',
  jichang: '机场',
  matou: '码头',
  haibin: '街区',
  shizhongxin: '街区',
  gongyuan: '街区',
  jiaowai: '街区',
  gwb: '西桥'
});

const 既有来源表: Readonly<Record<string, string>> = Object.freeze({
  'BianLiDian': '商店表',
  DangPu: '商店表',
  'ZhuBaoDian': '商店表',
  XiaoYinHang: '商店表',
  DaJinKu: '商店表',
  helipad: '目的地注册表',
  jichang: '目的地注册表',
  matou: '目的地注册表',
  haibin: '目的地注册表',
  shizhongxin: '目的地注册表',
  gongyuan: '目的地注册表',
  jiaowai: '目的地注册表',
  gwb: 'city-config:外围桥梁.gwb'
});

const 既有坐标表 = new Map<string, { x: number; z: number; 设施类型: 设施类型; 来源注册表: string; 依据: string }>();
for (const 商店 of Object.values(商店表)) {
  const 类型 = 既有类型表[商店.id];
  if (类型) 既有坐标表.set(商店.id, { x: 商店.x, z: 商店.z, 设施类型: 类型, 来源注册表: 既有来源表[商店.id] ?? '商店表', 依据: '商店表登记坐标' });
}
for (const 点 of 目的地注册表) {
  const 类型 = 既有类型表[点.id];
  if (类型) 既有坐标表.set(点.id, { x: 点.x, z: 点.z, 设施类型: 类型, 来源注册表: 既有来源表[点.id] ?? '目的地注册表', 依据: '目的地注册表登记坐标' });
}
for (const 点 of 发现注册表) {
  if (!既有坐标表.has(点.id)) 既有坐标表.set(点.id, { x: 点.x, z: 点.z, 设施类型: '水域', 来源注册表: '发现注册表', 依据: '潜水发现点坐标' });
}
for (const 定义 of Object.values(玩法定义表)) {
  for (const 场 of 定义.场地) {
    if (既有坐标表.has(场.id)) continue;
    既有坐标表.set(场.id, { x: 场.x, z: 场.z, 设施类型: 定义.id === '钓鱼' ? '钓点' : '活动场地', 来源注册表: '玩法定义表', 依据: `${定义.id}场地坐标` });
  }
}
既有坐标表.set('gwb', { x: -3202.25, z: -10716.55, 设施类型: '西桥', 来源注册表: 'city-config:外围桥梁.gwb', 依据: '纽约地标双塔中点桥面' });

const 已登记编号 = new Set(锚点表.map((锚点) => 锚点.id));
for (const [编号, 坐标] of 既有坐标表) {
  if (已登记编号.has(编号)) continue;
  const 规格 = 类型规格表[坐标.设施类型];
  锚点表.push(Object.freeze({
    id: 编号,
    设施类型: 坐标.设施类型,
    x: 坐标.x,
    z: 坐标.z,
    半径: 规格.半径 > 0 ? 规格.半径 : 12,
    派生规则: [],
    派生依据: 坐标.依据,
    来源: '既有注册表' as const,
    室内: 规格.室内,
    需要几何: false,
    来源注册表: 坐标.来源注册表,
    兼用类型: 既有兼用表[编号] ?? (坐标.设施类型 === '钓点' ? ['活动场地'] : [])
  }));
  已登记编号.add(编号);
}

export const 地点锚点表: readonly 地点锚点[] = Object.freeze(锚点表);
export const 地点锚点总数 = 地点锚点表.length;

const 锚点索引 = new Map(地点锚点表.map((锚点) => [锚点.id, 锚点]));
const 类型索引 = new Map<设施类型, 地点锚点[]>();
for (const 锚点 of 地点锚点表) {
  const 列表 = 类型索引.get(锚点.设施类型);
  if (列表) 列表.push(锚点);
  else 类型索引.set(锚点.设施类型, [锚点]);
}

export function 按类型取锚点(设施: 设施类型): readonly 地点锚点[] {
  return 类型索引.get(设施) ?? [];
}

export function 按编号取锚点(id: unknown): 地点锚点 | null {
  return typeof id === 'string' ? 锚点索引.get(id) ?? null : null;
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
  'gong-gong-jing-cha-ju-ju-liu-qu': '监狱',
  'gong-gong-yi-yuan-ji-zhen': '医院',
  'gong-gong-yi-yuan-bing-fang': '医院',
  'jin-rong-yin-hang-ying-ye-ting': '银行',
  'jin-rong-jin-ku-qian-ting': '银行',
  'yu-le-ye-dian-wu-chi': '夜店',
  'yu-le-ye-dian-hou-tai': '夜店',
  'shang-ye-li-fa-dian': '理发店',
  'shang-ye-fu-zhuang-dian': '服装店',
  'shang-ye-qiang-dian': '枪店',
  'gong-ye-gai-che-hang': '改装店',
  'shang-ye-qi-che-zhan-ting': '车行',
  'shang-ye-can-ting': '餐厅',
  'shang-ye-ka-fei-guan': '咖啡店',
  'yu-le-jian-shen-fang': '健身房',
  'zhu-su-jiu-dian-da-tang': '酒店',
  'zhu-su-jiu-dian-zou-lang': '酒店',
  'zhu-zhai-gong-yu-kai-jian': '公寓',
  'zhu-zhai-gong-yu-liang-ju': '公寓',
  'zhu-zhai-gong-yu-ding-ceng': '公寓',
  'jiao-tong-di-xia-ting-che-chang': '停车楼',
  'gong-ye-ma-tou-peng': '码头',
  'gong-ye-chuan-wu': '船厂',
  'jiao-tong-hou-ji-ting': '机场',
  'ban-gong-kai-fang-ceng': '办公室',
  'wen-hua-mei-shu-guan': '艺术博物馆',
  'gong-ye-tuo-che-chang': '拖车',
  'shang-ye-xi-yi-dian': '洗车店',
  'yu-le-quan-guan': '地下拳场',
  'shang-ye-ma-tou-jiu-ba': '酒吧'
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
