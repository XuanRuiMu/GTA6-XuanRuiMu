import { 区域表, 区域索引, 取区域, 取子区, 世界边界, type 区域id } from './区域表.js';
import { 是骨架陆地, 是骨架水域, 全部地标, 取地标, 区块尺寸, type 骨架地标 } from './世界骨架.js';
import { 最近道路, 解析命名节点, 道路表 } from './世界路网.js';
import { 是可行走陆地, 是水域坐标, 是开阔水域, 水面高度, 目的地注册表, 区域目的地注册表, 约束水域坐标 } from './罪恶都市世界.js';
import { 任务区域词表 } from './任务区域词表.js';
import { 设施落点规则表 } from './设施落点规则.js';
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
  古董店: { 前缀: 'guDongDian', 新增数: 0, 半径: 10, 室内: true, 需要几何: false, 规则: ['R2', 'R3'], 依据: '复用当铺 DangPu（Capri 古董店），不新增锚点' },
  咖啡店: { 前缀: 'kaFeiDian', 新增数: 0, 半径: 10, 室内: true, 需要几何: false, 规则: ['R2', 'R3'], 依据: '复用便利店 BianLiDian（Alpha 便利店）' },
  市区道路: { 前缀: 'shiQuDaoLu', 新增数: 0, 半径: 0, 室内: false, 需要几何: false, 规则: ['R7'], 依据: '复用 city-config 的 全部大道表 / 全部街道表' },
  折扣店: { 前缀: 'zheKouDian', 新增数: 0, 半径: 10, 室内: true, 需要几何: false, 规则: ['R2', 'R3'], 依据: '复用便利店 BianLiDian' },
  水域: { 前缀: 'shuiYu', 新增数: 0, 半径: 0, 室内: false, 需要几何: false, 规则: ['R4'], 依据: '复用 潜水领域 的 33 个发现点' },
  活动场地: { 前缀: 'huoDongChangDi', 新增数: 0, 半径: 0, 室内: false, 需要几何: false, 规则: ['R2'], 依据: '复用 玩法领域 的 42 个场地' },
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

export type 点位 = { x: number; z: number };

type 语义目标 = { 地标?: string; 点?: 点位; 说明: string };

type 已放点 = { x: number; z: number; 类型: 设施类型 | null; 需场所: boolean; 固定: boolean };

const 方向8: readonly (readonly [number, number])[] = Object.freeze([
  [1, 0], [0.7071, 0.7071], [0, 1], [-0.7071, 0.7071], [-1, 0], [-0.7071, -0.7071], [0, -1], [0.7071, -0.7071]
]);

const 需场所派生编号 = new Set([
  'cangKu02', 'cangKu03', 'zhuZhai01', 'zhuZhai02', 'zhuZhai03', 'jianShenFang01', 'gongYu01', 'gongYu02', 'gongYu03',
  'banGongShi01', 'banGongShi03', 'yiYuan01', 'yiYuan02', 'diXiaQuanChang01', 'yeDian01', 'yeDian02', 'yeDian03',
  'lvSuo01', 'tuoChe01', 'fuZhuangDian01', 'xiCheDian01', 'zhuBaoDian02', 'liFaDian01', 'yiShuBoWuGuan01',
  'haoZhai01', 'haoZhai03', 'cheHang01', 'jiuBa01', 'jiuBa02', 'jiuDian01', 'jiuDian02', 'canTing01', 'canTing02',
  'canTing03', 'yinHang01', 'gaiZhuangDian01', 'qiangDian01', 'qiangDian02', 'gaoDangHuiSuo02'
]);

const 场所锚点映射: Readonly<Record<string, string>> = Object.freeze({
  'shang-dian-bianli': 'BianLiDian',
  'shang-dian-DangPu': 'DangPu',
  'shang-dian-zhubao': 'ZhuBaoDian',
  'shang-dian-yinhang': 'XiaoYinHang',
  'shang-dian-jinku': 'DaJinKu',
  'ren-wu-cangku': 'cangKu02',
  'ren-wu-lvsuo': 'lvSuo01',
  'ren-wu-jiudian': 'jiuDian01',
  'gong-gong-yi-yuan-ji-zhen': 'yiYuan01',
  'gong-gong-yi-yuan-bing-fang': 'yiYuan02',
  'shang-ye-shang-chang-zhong-ting': 'gaoDangHuiSuo02',
  'shang-ye-shang-chang-er-ceng': 'banGongShi03',
  'jin-rong-yin-hang-ying-ye-ting': 'yinHang01',
  'jin-rong-jin-ku-qian-ting': 'zhuBaoDian02',
  'yu-le-ye-dian-wu-chi': 'yeDian01',
  'yu-le-ye-dian-hou-tai': 'yeDian02',
  'shang-ye-li-fa-dian': 'liFaDian01',
  'shang-ye-fu-zhuang-dian': 'fuZhuangDian01',
  'shang-ye-qiang-dian': 'qiangDian01',
  'yu-le-ba-dao': 'qiangDian02',
  'gong-ye-gai-che-hang': 'gaiZhuangDian01',
  'shang-ye-qi-che-zhan-ting': 'cheHang01',
  'shang-ye-can-ting': 'canTing01',
  'shang-ye-ka-fei-guan': 'canTing02',
  'yu-le-jian-shen-fang': 'jianShenFang01',
  'yu-le-du-chang-vip': 'yeDian03',
  'zhu-su-jiu-dian-zou-lang': 'jiuDian02',
  'zhu-zhai-gong-yu-kai-jian': 'gongYu01',
  'zhu-zhai-gong-yu-liang-ju': 'gongYu02',
  'zhu-zhai-gong-yu-ding-ceng': 'gongYu03',
  'jiao-tong-di-tie-zhan-ting': 'zhuZhai01',
  'jiao-tong-di-tie-zhan-tai': 'zhuZhai02',
  'ban-gong-kai-fang-ceng': 'banGongShi01',
  'wen-hua-mei-shu-guan': 'yiShuBoWuGuan01',
  'wen-hua-yin-yue-ting': 'haoZhai01',
  'wen-hua-tu-shu-guan': 'haoZhai03',
  'zong-jiao-jiao-tang': 'zhuZhai03',
  'gong-gong-xiao-fang-zhan': 'cangKu03',
  'gong-ye-tuo-che-chang': 'tuoChe01',
  'shang-ye-xi-yi-dian': 'xiCheDian01',
  'yu-le-lu-yin-peng': 'jiuBa02',
  'yu-le-quan-guan': 'diXiaQuanChang01',
  'shang-ye-ma-tou-jiu-ba': 'jiuBa01',
  'shang-ye-jie-bian-xiao-shi-tan': 'canTing03'
});

const 缺锚点场所目标: Readonly<Record<string, { 地标?: string; 点?: 点位; 子区?: string; 半径: number }>> = Object.freeze({
  'zhu-zhai-gongyu': { 子区: 'Downtown', 半径: 700 },
  'zhu-zhai-dudong': { 子区: 'Vice Port 港区', 半径: 600 },
  'zhu-zhai-motel': { 地标: 'starlet-motel', 半径: 500 },
  'gong-gong-jing-cha-ju-da-ting': { 子区: 'Downtown', 半径: 700 },
  'gong-gong-jing-cha-ju-ju-liu-qu': { 子区: '哈姆雷特', 半径: 500 },
  'yu-le-tai-qiu-ting': { 子区: 'Downtown', 半径: 700 },
  'yu-le-du-chang-da-ting': { 子区: 'Downtown', 半径: 700 },
  'zhu-su-jiu-dian-da-tang': { 子区: 'Downtown', 半径: 700 },
  'jiao-tong-di-xia-ting-che-chang': { 子区: 'Downtown', 半径: 700 },
  'gong-ye-ma-tou-peng': { 子区: 'Vice Port 港区', 半径: 600 },
  'gong-ye-chuan-wu': { 地标: 'gellhorn-yard', 半径: 500 },
  'jiao-tong-hou-ji-ting': { 地标: 'vcia', 半径: 600 },
  'gong-ye-wen-shi': { 地标: 'grassrivers-town', 半径: 500 }
});

function 散列(文本: string): number {
  let 值 = 2166136261;
  for (let 位置 = 0; 位置 < 文本.length; 位置++) {
    值 ^= 文本.charCodeAt(位置);
    值 = Math.imul(值, 16777619);
  }
  return 值 >>> 0;
}

function 随机(种子: string): () => number {
  let 状态 = 散列(种子);
  return () => {
    状态 = (状态 + 0x6d2b79f5) >>> 0;
    let 值 = 状态;
    值 = Math.imul(值 ^ (值 >>> 15), 值 | 1);
    值 ^= 值 + Math.imul(值 ^ (值 >>> 7), 值 | 61);
    return ((值 ^ (值 >>> 14)) >>> 0) / 4294967296;
  };
}

function 是可用陆地点(x: number, z: number): boolean {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
  if (!是可行走陆地({ x, z })) return false;
  if (!是骨架陆地(x, z)) return false;
  if (是水域坐标({ x, y: 水面高度, z })) return false;
  return true;
}

const 已放: 已放点[] = [];

function 间距合法(类型: 设施类型, x: number, z: number, 需场所: boolean): boolean {
  for (const 点 of 已放) {
    const 距 = Math.hypot(点.x - x, 点.z - z);
    if (点.固定) {
      if (距 < 20) return false;
      continue;
    }
    if (需场所 || 点.需场所) {
      if (距 < 28) return false;
      continue;
    }
    if (点.类型 === 类型) {
      if (距 < 24) return false;
      continue;
    }
    if (距 < 10) return false;
  }
  return true;
}

function 地标(id: string): 语义目标 {
  const 命中 = 取地标(id);
  if (!命中) throw new Error(`语义地标不存在：${id}`);
  return { 地标: id, 说明: `${命中.名称}（${命中.语义}）` };
}

function 点目标(x: number, z: number, 说明: string): 语义目标 {
  return { 点: { x, z }, 说明 };
}

const 语义目标表: Partial<Record<设施类型, readonly (语义目标 | null)[]>> = {
  仓库: [地标('la-perle'), 地标('corsair'), 地标('port-vice'), 地标('skeeters'), 地标('port-vice')],
  住宅: [地标('key-lento'), 地标('key-lento'), 地标('key-lento'), 地标('little-cuba'), null, null, null, null, null, null],
  便利店: [地标('alpha-store'), 地标('key-lento')],
  信号塔: [地标('vice-tower'), 地标('kalaga-tower'), 地标('key-lento-tower')],
  停机坪: [地标('vcia')],
  停车场: [地标('ocean-parking'), 地标('vcia'), 地标('starlet-motel')],
  停车楼: [点目标(3700, 7600, 'Ocean Beach 停车楼北侧（Ocean Beach 停车楼）')],
  健身房: [地标('ajax-gym')],
  公寓: [地标('megamundo'), 地标('rockridge-209'), 地标('la-perle'), 地标('rockridge-209'), null, null, null, null],
  办公室: [地标('megamundo'), 地标('y-hotel'), 地标('jack-of-hearts')],
  医院: [地标('gellhorn-hospital'), 地标('y-hotel'), 地标('key-lento')],
  卡车: [地标('skeeters')],
  地下拳场: [地标('ajax-gym')],
  塔楼: [地标('gellhorn-cement')],
  夜店: [地标('jack-of-hearts'), 地标('megamundo'), 地标('vice-museum'), 地标('delights'), 地标('rusty-anchor'), null, null, null],
  小巷: [地标('megamundo')],
  屋顶: [地标('ocean-parking'), 地标('effluvia')],
  律所: [地标('megamundo')],
  房车营地: [地标('cottonmouth')],
  扣押场: [地标('hamlet')],
  拆车厂: [地标('salton')],
  拖车: [地标('gellhorn-trailer')],
  据点: [地标('stockyard'), null, 地标('stockyard')],
  服装店: [地标('bargain-world')],
  机场: [地标('mile-zero')],
  武器店: [地标('chucks')],
  水务公司: [地标('vice-dale')],
  水泥厂: [地标('gellhorn-cement')],
  洗车店: [地标('moses-garage')],
  海岸警卫队基地: [地标('watson-bay')],
  海鲜店: [地标('port-vice')],
  游客中心: [地标('visitor-center')],
  珠宝店: [地标('little-cuba'), 地标('snb')],
  理发店: [地标('pearl-house')],
  监狱: [地标('hamlet-prison')],
  码头: [地标('brians-marina'), 地标('port-vice'), 地标('gellhorn-port'), 地标('cottonmouth'), 点目标(3892, 900, 'La Perle 码头（Peacock Bay 湾岸）')],
  空地: [地标('marbelle')],
  策划室: [地标('stockyard')],
  船厂: [地标('gellhorn-yard')],
  艺术博物馆: [地标('vice-museum')],
  营地: [点目标(-1770, -2230, "旧 Trader's Union 楼旁院子（盖尔霍恩小镇）")],
  豪宅: [地标('snb'), 地标('velvet-palm'), 地标('starfish')],
  货运航站: [地标('vcia')],
  车库: [地标('ocean-parking'), 地标('hathaway'), 地标('brians-marina')],
  车行: [地标('moses-garage'), 地标('salton'), 地标('coastal-auto'), 地标('megamundo')],
  酒吧: [地标('effluvia'), 地标('southwind')],
  酒店: [地标('starlet-motel'), 地标('y-hotel'), 地标('ocean-view'), 地标('crastenburg')],
  餐厅: [地标('hanks-waffles'), 地标('ajax-gym'), 地标('megamundo')],
  银行: [地标('snb'), 地标('vice-museum'), 地标('key-lento')],
  改装店: [地标('hamlet'), 地标('megamundo'), null],
  枪店: [地标('hamlet'), 地标('megamundo')],
  泥地赛道: [地标('gellhorn-raceway')],
  高档会所: [地标('megamundo'), 地标('jack-of-hearts')]
};

type 临街点 = { x: number; z: number; 朝向: number; 区域: 区域id; 子区: string; 岸边: boolean };

type 场所盒 = { 门: 点位; 朝向: number; 角们: 点位[] };

function 矩形角(中心: 点位, 朝向: number, 半宽: number, 前: number, 后: number): 点位[] {
  const 余 = Math.cos(朝向);
  const 正 = Math.sin(朝向);
  const 局部: Array<[number, number]> = [[-半宽, 前], [半宽, 前], [半宽, 后], [-半宽, 后]];
  return 局部.map(([x, z]) => ({ x: 中心.x + x * 余 + z * 正, z: 中心.z - x * 正 + z * 余 }));
}

function 矩形相交(甲: 点位[], 乙: 点位[]): boolean {
  for (const 矩形 of [甲, 乙]) {
    for (let i = 0; i < 矩形.length; i++) {
      const 甲点 = 矩形[i];
      const 乙点 = 矩形[(i + 1) % 矩形.length];
      const 边x = 乙点.x - 甲点.x;
      const 边z = 乙点.z - 甲点.z;
      const 法x = -边z;
      const 法z = 边x;
      const 长 = Math.hypot(法x, 法z) || 1;
      const ax = 法x / 长;
      const az = 法z / 长;
      const 投 = (点们: 点位[]): [number, number] => {
        const 值 = 点们.map((点) => 点.x * ax + 点.z * az);
        return [Math.min(...值), Math.max(...值)];
      };
      const [甲小, 甲大] = 投(甲);
      const [乙小, 乙大] = 投(乙);
      if (甲大 < 乙小 || 乙大 < 甲小) return false;
    }
  }
  return true;
}

const 场所半宽 = 12;
const 场所进深 = 20;

function 建场所盒(点: 点位, 朝向: number): 场所盒 {
  const 门 = { x: Math.round((点.x - Math.sin(朝向) * 0.5) * 1000) / 1000, z: Math.round((点.z - Math.cos(朝向) * 0.5) * 1000) / 1000 };
  return { 门, 朝向, 角们: 矩形角(门, 朝向, 场所半宽, 0, -场所进深) };
}

function 在场所盒内(点: 点位, 盒: 场所盒): boolean {
  const dx = 点.x - 盒.门.x;
  const dz = 点.z - 盒.门.z;
  const 余 = Math.cos(盒.朝向);
  const 正 = Math.sin(盒.朝向);
  const 局x = dx * 余 - dz * 正;
  const 局z = dx * 正 + dz * 余;
  return Math.abs(局x) <= 场所半宽 && 局z >= -场所进深 && 局z <= 0;
}

function 距水域米(点: 点位, 最大米 = 40): number {
  let 最近 = Infinity;
  for (let 方向 = 0; 方向 < 8; 方向++) {
    const 角 = (Math.PI / 4) * 方向;
    for (let 距离 = 5; 距离 <= 最大米; 距离 += 5) {
      const 采样 = { x: 点.x + Math.sin(角) * 距离, z: 点.z + Math.cos(角) * 距离 };
      if (是水域坐标({ x: 采样.x, y: 水面高度, z: 采样.z })) {
        最近 = Math.min(最近, 距离);
        break;
      }
    }
  }
  return 最近;
}

function 建临街点池(): 临街点[] {
  const 池: 临街点[] = [];
  for (const 道路 of 道路表) {
    const 纵向 = 道路.dir === 0;
    const 坐标 = 纵向 ? 道路.pts[0].x : 道路.pts[0].z;
    const 在边界 = 纵向 ? (坐标 - 世界边界.最小X) % 区块尺寸 === 0 : (坐标 - 世界边界.最小Z) % 区块尺寸 === 0;
    const 侧们 = 在边界 ? [1] : [-1, 1];
    const 起 = 纵向 ? 世界边界.最小Z : 世界边界.最小X;
    const 止 = 纵向 ? 世界边界.最大Z : 世界边界.最大X;
    for (let 沿 = 起; 沿 <= 止; 沿 += 50) {
      for (const 侧 of 侧们) {
        for (const 距 of [14.5, 15.5]) {
          const x = 纵向 ? 坐标 + 侧 * 距 : 沿;
          const z = 纵向 ? 沿 : 坐标 + 侧 * 距;
          if (x < 世界边界.最小X || x > 世界边界.最大X || z < 世界边界.最小Z || z > 世界边界.最大Z) continue;
          if (!是可用陆地点(x, z)) continue;
          if (最近道路(x, z, 40).length === 0) continue;
          const 区 = 取区域(x, z);
          if (!区) continue;
          const 子 = 取子区(x, z);
          const 朝向 = 纵向 ? Math.atan2(-侧, 0) : Math.atan2(0, -侧);
          const 岸边 = 距水域米({ x, z }, 40) <= 40;
          池.push({ x, z, 朝向, 区域: 区.id, 子区: 子?.id ?? '', 岸边 });
        }
      }
    }
  }
  return 池;
}

const 临街点池: readonly 临街点[] = Object.freeze(建临街点池());
const 场所盒表: 场所盒[] = [];
const 被场所盒覆盖 = new Set<临街点>();
const 锚点朝向 = new Map<string, number>();

function 登记场所盒(盒: 场所盒): void {
  场所盒表.push(盒);
  for (const 点 of 临街点池) if (在场所盒内(点, 盒)) 被场所盒覆盖.add(点);
}

function 场所盒可用(盒: 场所盒): boolean {
  const 检查点 = [...盒.角们, 盒.门, { x: 盒.门.x + Math.sin(盒.朝向) * 1.5, z: 盒.门.z + Math.cos(盒.朝向) * 1.5 }];
  if (!检查点.every((点) => 是可用陆地点(点.x, 点.z))) return false;
  if (场所盒表.some((已有) => 矩形相交(盒.角们, 已有.角们))) return false;
  for (const 点 of 已放) if (在场所盒内(点, 盒)) return false;
  return true;
}

function 临街候选(中心: 点位, 最大距离: number, 需岸边: boolean): 临街点[] {
  const 候选: Array<{ 点: 临街点; 距: number }> = [];
  for (const 点 of 临街点池) {
    if (需岸边 && !点.岸边) continue;
    if (被场所盒覆盖.has(点)) continue;
    const 距 = Math.hypot(点.x - 中心.x, 点.z - 中心.z);
    if (距 > 最大距离) continue;
    候选.push({ 点, 距 });
  }
  候选.sort((甲, 乙) => 甲.距 - 乙.距 || 甲.点.x - 乙.点.x || 甲.点.z - 乙.点.z);
  return 候选.map((项) => 项.点);
}

function 临街邻接(中心: 点位, 类型: 设施类型, 需场所: boolean, 最大距离 = 600): 临街点 | null {
  for (const 点 of 临街候选(中心, 最大距离, false)) {
    if (!间距合法(类型, 点.x, 点.z, 需场所)) continue;
    if (需场所 && !场所盒可用(建场所盒(点, 点.朝向))) continue;
    return 点;
  }
  return null;
}

function 找水点(x: number, z: number, 最大距离 = 30): { x: number; z: number; 距: number } | null {
  for (let 距 = 4; 距 <= 最大距离; 距 += 3) {
    for (let i = 0; i < 12; i++) {
      const 方向 = 方向8[i % 8];
      const wx = Math.round(x + 方向[0] * 距);
      const wz = Math.round(z + 方向[1] * 距);
      if (是水域坐标({ x: wx, y: 水面高度, z: wz }) && 是骨架水域(wx, wz) && 是开阔水域({ x: wx, z: wz })) {
        return { x: wx, z: wz, 距 };
      }
    }
  }
  return null;
}

type 岸边结果 = { 点: 临街点; 水点: { x: number; z: number }; 水距: number; 距目标: number; 兜底?: boolean };

function 岸边目标点(目标: 语义目标, 类型: 设施类型, 需场所: boolean): 岸边结果 | null {
  const 中心 = 目标.点 ?? (目标.地标 ? (() => { const 地 = 取地标(目标.地标!); return 地 ? { x: 地.x, z: 地.z } : null; })() : null);
  if (!中心) return null;
  const 近处 = 岸边候选就近(临街候选(中心, 600, true), 中心, 类型, 需场所);
  if (近处) return 近处;
  const 兜底 = 岸边兜底点(中心, 类型, 需场所);
  if (兜底) return 兜底;
  return 岸边候选就近(临街候选(中心, 3000, true), 中心, 类型, 需场所);
}

function 岸边候选就近(候选: 临街点[], 中心: 点位, 类型: 设施类型, 需场所: boolean): 岸边结果 | null {
  for (const 点 of 候选) {
    if (!间距合法(类型, 点.x, 点.z, 需场所)) continue;
    if (需场所 && !场所盒可用(建场所盒(点, 点.朝向))) continue;
    const 水 = 找水点(点.x, 点.z, 30);
    if (!水) continue;
    return { 点, 水点: { x: 水.x, z: 水.z }, 水距: 水.距, 距目标: Math.hypot(点.x - 中心.x, 点.z - 中心.z) };
  }
  return null;
}

function 岸边兜底点(中心: 点位, 类型: 设施类型, 需场所: boolean, 最大距离 = 600): 岸边结果 | null {
  for (let 距 = 10; 距 <= 最大距离; 距 += 10) {
    for (let i = 0; i < 24; i++) {
      const 角 = (Math.PI * 2 * i) / 24;
      const x = Math.round((中心.x + Math.cos(角) * 距) * 2) / 2;
      const z = Math.round((中心.z + Math.sin(角) * 距) * 2) / 2;
      if (!是可用陆地点(x, z)) continue;
      if (最近道路(x, z, 40).length === 0) continue;
      if (!间距合法(类型, x, z, 需场所)) continue;
      const 水 = 找水点(x, z, 30);
      if (!水) continue;
      const 区 = 取区域(x, z);
      if (!区) continue;
      const 点: 临街点 = { x, z, 朝向: Math.atan2(水.x - x, 水.z - z), 区域: 区.id, 子区: 取子区(x, z)?.id ?? '', 岸边: true };
      if (需场所 && !场所盒可用(建场所盒(点, 点.朝向))) continue;
      return { 点, 水点: { x: 水.x, z: 水.z }, 水距: 水.距, 距目标: Math.hypot(x - 中心.x, z - 中心.z), 兜底: true };
    }
  }
  return null;
}

function 加权采样点(设施: 设施类型, 序号: number, 需场所: boolean): { 点: 临街点; 区域: 区域id; 子区: string; 水点?: { x: number; z: number }; 水距?: number } | null {
  const 规则 = 设施落点规则表[设施];
  const 需岸边 = 类型规格表[设施].规则.includes('R4');
  const 抽 = 散列(`${设施}#${序号}#世界种子`) % 10000;
  let 累计 = 0;
  let 选中区域: 区域id = 规则.主区域权重[0].区域;
  for (const 项 of 规则.主区域权重) {
    累计 += Math.round(项.权重 * 10000);
    if (抽 < 累计) {
      选中区域 = 项.区域;
      break;
    }
  }
  const 区域 = 区域索引.get(选中区域)!;
  const 匹配子区 = 区域.子区序列.filter((子) => 规则.子区标签.some((标签) => 标签 === '全部子区' || 子.标签.includes(标签) || 子.名称.includes(标签) || 子.id.includes(标签)));
  const 池 = 匹配子区.length ? 匹配子区 : [...区域.子区序列];
  const 子id集 = new Set(池.map((子) => 子.id));
  const 候选 = 临街点池.filter((点) => 点.区域 === 选中区域 && 子id集.has(点.子区) && (!需岸边 || 点.岸边) && !被场所盒覆盖.has(点) && 间距合法(设施, 点.x, 点.z, 需场所) && (!需场所 || 场所盒可用(建场所盒(点, 点.朝向))));
  if (!候选.length) return null;
  const 随 = 随机(`锚点-${设施}-${序号}`);
  const 起 = Math.floor(随() * 候选.length);
  for (let i = 0; i < 候选.length; i++) {
    const 点 = 候选[(起 + i) % 候选.length];
    if (需岸边) {
      const 水 = 找水点(点.x, 点.z, 30);
      if (!水) continue;
      return { 点, 区域: 选中区域, 子区: 点.子区, 水点: { x: 水.x, z: 水.z }, 水距: 水.距 };
    }
    return { 点, 区域: 选中区域, 子区: 点.子区 };
  }
  return null;
}

const 固定点: 已放点[] = [];
for (const 目的地 of [...目的地注册表, ...区域目的地注册表]) {
  固定点.push({ x: 目的地.x, z: 目的地.z, 类型: null, 需场所: false, 固定: true });
}
const 西桥 = { x: 1400, z: 1200 };
固定点.push({ x: 西桥.x, z: 西桥.z, 类型: null, 需场所: false, 固定: true });
已放.push(...固定点);

const 商店锚点坐标: Record<string, { x: number; z: number }> = {};
for (const [商店id, 地标id] of [['BianLiDian', 'alpha-store'], ['DangPu', 'capri'], ['ZhuBaoDian', 'megamundo'], ['XiaoYinHang', 'key-lento'], ['DaJinKu', 'snb']] as const) {
  const 地 = 取地标(地标id)!;
  const 点 = 临街邻接({ x: 地.x, z: 地.z }, '便利店', true, 600);
  if (!点) throw new Error(`商店锚点无法落点：${商店id}`);
  商店锚点坐标[商店id] = { x: 点.x, z: 点.z };
  已放.push({ x: 点.x, z: 点.z, 类型: '便利店', 需场所: true, 固定: false });
  登记场所盒(建场所盒(点, 点.朝向));
  锚点朝向.set(商店id, 点.朝向);
}

const 强制发现点: Array<{ x: number; z: number }> = [];
const 派生锚点: 地点锚点[] = [];

for (const 设施 of 全部设施类型) {
  const 规格 = 类型规格表[设施];
  if (规格.新增数 === 0) continue;
  const 岸边 = 规格.规则.includes('R4');
  const 目标们 = 语义目标表[设施] ?? [];
  for (let 序号 = 1; 序号 <= 规格.新增数; 序号++) {
    const id = `${规格.前缀}${String(序号).padStart(2, '0')}`;
    const 需场所 = 需场所派生编号.has(id);
    let 点: 临街点 | null = null;
    let 依据 = 规格.依据;
    const 目标 = 目标们[序号 - 1] ?? null;
    if (目标) {
      if (岸边) {
        const 结果 = 岸边目标点(目标, 设施, 需场所);
        if (结果) {
          点 = 结果.点;
          强制发现点.push(结果.水点);
          依据 = `R4 岸边锚点：${目标.说明}；${结果.兜底 ? '临街岸边点缺位，按 600m 岸边兜底取最近可走陆地点' : '贴岸可行走陆地'}，距水点 ${结果.水距}m${结果.距目标 > 60 ? `（距目标 ${Math.round(结果.距目标)}m）` : ''}`;
        }
      } else {
        const 中心 = 目标.点 ?? (目标.地标 ? (() => { const 地 = 取地标(目标.地标!); return 地 ? { x: 地.x, z: 地.z } : null; })() : null);
        if (中心) {
          const 结果 = 临街邻接(中心, 设施, 需场所, 600);
          if (结果) {
            点 = 结果;
            依据 = `${规格.依据}；语义地标优先：${目标.说明}`;
          }
        }
      }
    }
    if (!点) {
      const 结果 = 加权采样点(设施, 序号, 需场所);
      if (!结果) throw new Error(`无法为 ${设施} 生成第 ${序号} 个地点锚点`);
      点 = 结果.点;
      if (结果.水点) 强制发现点.push(结果.水点);
      依据 = `${规格.依据}；按主区域权重落 ${结果.区域} / ${结果.子区}`;
    }
    已放.push({ x: 点.x, z: 点.z, 类型: 设施, 需场所, 固定: false });
    if (需场所) 登记场所盒(建场所盒(点, 点.朝向));
    锚点朝向.set(id, 点.朝向);
    派生锚点.push(Object.freeze({
      id,
      设施类型: 设施,
      x: 点.x,
      z: 点.z,
      半径: 规格.半径,
      派生规则: 规格.规则,
      派生依据: 依据,
      来源: '当前街区派生的可玩数据' as const,
      室内: 规格.室内,
      需要几何: 规格.需要几何,
      来源注册表: 现有来源声明[设施] ?? null,
      兼用类型: []
    }));
  }
}

function 离岸距离(点: 点位, 最大米 = 260, 步长米 = 10): number {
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

type 发现点 = { x: number; y: number; z: number };

const 发现点们: 发现点[] = [];

const 发现采样规格: ReadonlyArray<{ 区域: 区域id; 子区: string; 数量: number; 最小离岸: number }> = [
  { 区域: '雷奥尼达群岛', 子区: '群岛中链', 数量: 6, 最小离岸: 40 },
  { 区域: '雷奥尼达群岛', 子区: '群岛东礁盘', 数量: 6, 最小离岸: 40 },
  { 区域: '雷奥尼达群岛', 子区: '群岛西礁盘', 数量: 5, 最小离岸: 40 },
  { 区域: '雷奥尼达群岛', 子区: '群岛远海礁盘', 数量: 5, 最小离岸: 40 },
  { 区域: '罪恶都市', 子区: 'Ocean Beach', 数量: 2, 最小离岸: 40 },
  { 区域: '罪恶都市', 子区: 'Vice Port 港区', 数量: 2, 最小离岸: 40 },
  { 区域: '罪恶都市', 子区: '运河区与离岸岛链', 数量: 2, 最小离岸: 40 },
  { 区域: '罪恶都市', 子区: 'Peacock Bay 与 Bayside', 数量: 1, 最小离岸: 40 },
  { 区域: '罪恶都市', 子区: '机场北郊', 数量: 1, 最小离岸: 40 },
  { 区域: '草河', 子区: 'Cottonmouth Lake', 数量: 1, 最小离岸: 40 },
  { 区域: '草河', 子区: '大草泽湿地', 数量: 1, 最小离岸: 40 },
  { 区域: '卡拉加山', 子区: '山湖与溪流', 数量: 1, 最小离岸: 40 }
];

for (const 规格 of 发现采样规格) {
  const 区域 = 区域索引.get(规格.区域)!;
  const 子 = 区域.子区序列.find((项) => 项.id === 规格.子区)!;
  const 随 = 随机(`发现-${规格.区域}-${规格.子区}`);
  let 已采 = 0;
  for (let 尝试 = 0; 尝试 < 20000 && 已采 < 规格.数量; 尝试++) {
    const x = Math.round(子.矩形.minX + 随() * (子.矩形.maxX - 子.矩形.minX));
    const z = Math.round(子.矩形.minZ + 随() * (子.矩形.maxZ - 子.矩形.minZ));
    if (!是水域坐标({ x, y: 水面高度, z })) continue;
    if (!是骨架水域(x, z)) continue;
    if (!是开阔水域({ x, z })) continue;
    const 离 = 离岸距离({ x, z });
    if (离 < 规格.最小离岸) continue;
    if (发现点们.some((点) => Math.hypot(点.x - x, 点.z - z) < 80)) continue;
    const y = Math.round((-6 - Math.min(1, 离 / 260) * 34) * 10) / 10;
    发现点们.push({ x, y, z });
    已采 += 1;
  }
  if (已采 < 规格.数量) throw new Error(`发现点采样不足：${规格.区域}/${规格.子区} ${已采}/${规格.数量}`);
}

export const 发现点坐标表: readonly 发现点[] = Object.freeze(发现点们.map((点) => Object.freeze({ ...点 })));

const 锚点索引 = new Map<string, 地点锚点>();
for (const 锚点 of 派生锚点) 锚点索引.set(锚点.id, 锚点);
for (const [商店id, 点] of Object.entries(商店锚点坐标)) {
  const 规格 = 类型规格表['便利店'];
  锚点索引.set(商店id, Object.freeze({
    id: 商店id,
    设施类型: '便利店',
    x: 点.x,
    z: 点.z,
    半径: 规格.半径,
    派生规则: [],
    派生依据: '商店表登记坐标（语义地标临街点）',
    来源: '既有注册表' as const,
    室内: true,
    需要几何: false,
    来源注册表: '商店表',
    兼用类型: ['便利店', '咖啡店', '折扣店'] as 设施类型[]
  }));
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

const 玩法场地坐标表: Record<string, 点位> = {};
const 已放场地: 点位[] = [];

function 场地可用(点: 点位): boolean {
  if (被场所盒覆盖.has(点 as 临街点)) return false;
  return 已放场地.every((已有) => Math.hypot(已有.x - 点.x, 已有.z - 点.z) >= 25);
}

function 场地邻接(锚点id: string): 点位 {
  const 锚点 = 锚点索引.get(锚点id);
  if (!锚点) throw new Error(`玩法场地缺少锚点：${锚点id}`);
  for (const 点 of 临街候选({ x: 锚点.x, z: 锚点.z }, 600, false)) {
    if (!场地可用(点)) continue;
    已放场地.push({ x: 点.x, z: 点.z });
    return { x: 点.x, z: 点.z };
  }
  throw new Error(`玩法场地无法落点：${锚点id}`);
}

function 地标邻接(地标id: string, 最大距离 = 600): 点位 {
  const 地 = 取地标(地标id);
  if (!地) throw new Error(`玩法场地缺少地标：${地标id}`);
  for (const 点 of 临街候选({ x: 地.x, z: 地.z }, 最大距离, false)) {
    if (!场地可用(点)) continue;
    已放场地.push({ x: 点.x, z: 点.z });
    return { x: 点.x, z: 点.z };
  }
  throw new Error(`玩法场地无法落点：${地标id}`);
}

function 岸边场地(目标: 语义目标): 点位 {
  const 中心 = 目标.点 ?? (目标.地标 ? (() => { const 地 = 取地标(目标.地标!); return 地 ? { x: 地.x, z: 地.z } : null; })() : null);
  if (!中心) throw new Error(`岸边场地缺少目标：${目标.说明}`);
  for (const 点 of 临街候选(中心, 3000, true)) {
    if (!场地可用(点)) continue;
    const 水 = 找水点(点.x, 点.z, 30);
    if (!水) continue;
    强制发现点.push({ x: 水.x, z: 水.z });
    已放场地.push({ x: 点.x, z: 点.z });
    return { x: 点.x, z: 点.z };
  }
  throw new Error(`岸边场地无法落点：${目标.说明}`);
}

function 固定场地(id: string, 点: 点位): void {
  if (!场地可用(点)) throw new Error(`固定场地与已有场地过近：${id}`);
  已放场地.push({ x: 点.x, z: 点.z });
  玩法场地坐标表[id] = { x: 点.x, z: 点.z };
}

固定场地('无人机-停机坪', { x: 3800, z: 3800 });
固定场地('竞速-环城', 解析命名节点({ 大道: '珊瑚大道', 街道: '群岛北街' }));
固定场地('竞速-泥地', 解析命名节点({ 大道: '盖尔霍恩港道', 街道: '甘蔗田街' }));

const 台球锚点序列 = ['BianLiDian', 'DangPu', 'ZhuBaoDian', 'XiaoYinHang', 'DaJinKu', 'yeDian01', 'yeDian02', 'yeDian03', 'yeDian04', 'yeDian05', 'yeDian06', 'yeDian07', 'yeDian08', 'jiuBa01', 'jiuBa02', 'gaoDangHuiSuo01', 'gaoDangHuiSuo02'];
台球锚点序列.forEach((锚点id, 序) => {
  if (序 < 10) 玩法场地坐标表[`台球-单人-${序 + 1}`] = 场地邻接(锚点id);
  else 玩法场地坐标表[`台球-对赌-${序 - 9}`] = 场地邻接(锚点id);
});

玩法场地坐标表['迷你高尔夫-国王鳄'] = 地标邻接('grassrivers-town');
玩法场地坐标表['迷你高尔夫-边疆'] = 地标邻接('gellhorn-trailer');
玩法场地坐标表['迷你高尔夫-恐龙'] = 地标邻接('starfish');
玩法场地坐标表['传统高尔夫-叶链'] = 地标邻接('ocean-beach');
玩法场地坐标表['传统高尔夫-海尔山'] = 地标邻接('grayson');
玩法场地坐标表['钓鱼-海滨栈桥'] = 岸边场地(点目标(-4300, 5924, 'Corsair Key 北侧（群岛西礁盘）'));
玩法场地坐标表['钓鱼-北岸'] = 岸边场地(点目标(-1785, 1850, '哈姆雷特西南水边（草河）'));
玩法场地坐标表['射击靶-码头靶场'] = 地标邻接('gellhorn-raceway');
玩法场地坐标表['电子游戏-家用机'] = 场地邻接('BianLiDian');
玩法场地坐标表['电子游戏-街机'] = 场地邻接('yeDian01');
玩法场地坐标表['拳赛-地下拳台'] = 场地邻接('diXiaQuanChang01');
玩法场地坐标表['健身-中央器械区'] = 地标邻接('ajax-gym');
玩法场地坐标表['健身-海滨健身房'] = 地标邻接('ocean-parking');
for (const id of ['cangKu03', 'maTou01', 'shuiNiChang01', 'xiCheDian01', 'tuoChe01', 'gongYu01', 'banGongShi03', 'jiuDian02']) {
  玩法场地坐标表[id] = 场地邻接(id);
}
let 机场场地: 点位 | null = null;
for (const 点 of 临街候选({ x: 取地标('vcia')!.x, z: 取地标('vcia')!.z }, 600, false)) {
  if (!场地可用(点)) continue;
  机场场地 = { x: 点.x, z: 点.z };
  已放场地.push(机场场地);
  break;
}
if (!机场场地) throw new Error('送货机场无法落点');
玩法场地坐标表['jiChang01'] = 机场场地;

const 既有坐标表 = new Map<string, { x: number; z: number; 设施类型: 设施类型; 来源注册表: string; 依据: string }>();
for (const [商店id, 点] of Object.entries(商店锚点坐标)) {
  既有坐标表.set(商店id, { x: 点.x, z: 点.z, 设施类型: 既有类型表[商店id], 来源注册表: 既有来源表[商店id] ?? '商店表', 依据: '商店表登记坐标（语义地标临街点）' });
}
for (const 点 of 目的地注册表) {
  既有坐标表.set(点.id, { x: 点.x, z: 点.z, 设施类型: 既有类型表[点.id], 来源注册表: 既有来源表[点.id] ?? '目的地注册表', 依据: '目的地注册表登记坐标' });
}
发现点坐标表.forEach((点, 序) => {
  const id = `水下发现-${String(序 + 1).padStart(2, '0')}`;
  既有坐标表.set(id, { x: 点.x, z: 点.z, 设施类型: '水域', 来源注册表: '发现注册表', 依据: '潜水发现点坐标' });
});
for (const [id, 点] of Object.entries(玩法场地坐标表)) {
  const 类型: 设施类型 = id === '钓鱼-海滨栈桥' || id === '钓鱼-北岸' ? '钓点' : '活动场地';
  既有坐标表.set(id, { x: 点.x, z: 点.z, 设施类型: 类型, 来源注册表: '玩法定义表', 依据: `${类型}场地坐标` });
}
既有坐标表.set('gwb', { x: 西桥.x, z: 西桥.z, 设施类型: '西桥', 来源注册表: 'city-config:外围桥梁.gwb', 依据: '西桥（Vice Port 跨海湾桥）东端桥头' });

const 已登记编号 = new Set(派生锚点.map((锚点) => 锚点.id));
const 既有锚点: 地点锚点[] = [];
for (const [编号, 坐标] of 既有坐标表) {
  if (已登记编号.has(编号)) continue;
  const 规格 = 类型规格表[坐标.设施类型];
  既有锚点.push(Object.freeze({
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
}

const 全部锚点: readonly 地点锚点[] = Object.freeze([...派生锚点, ...既有锚点]);

export function 世界锚点派生(): readonly 地点锚点[] {
  return 全部锚点;
}

export function 语义地标点位(名称: string): 骨架地标 | null {
  const 命中 = 全部地标().find((地标) => 地标.语义 === 名称 || 地标.名称 === 名称);
  return 命中 ?? null;
}

export function 词表覆盖检查(): { 总数: number; 区域分布: Record<string, number>; 缺子区: string[] } {
  const 区域分布: Record<string, number> = {};
  const 缺子区: string[] = [];
  for (const [描述, 词条] of Object.entries(任务区域词表)) {
    区域分布[词条.区域] = (区域分布[词条.区域] ?? 0) + 1;
    if (!词条.子区) 缺子区.push(描述);
  }
  return { 总数: Object.keys(任务区域词表).length, 区域分布, 缺子区 };
}

export function 规则覆盖检查(): { 类型数: number; 新增数和: number; 权重异常: string[] } {
  const 类型们 = Object.keys(设施落点规则表);
  const 权重异常 = 类型们.filter((类型) => {
    const 和 = 设施落点规则表[类型 as keyof typeof 设施落点规则表].主区域权重.reduce((累加, 项) => 累加 + 项.权重, 0);
    return Math.abs(和 - 1) > 1e-3;
  });
  const 新增数和 = 类型们.reduce((和, 类型) => 和 + 设施落点规则表[类型 as keyof typeof 设施落点规则表].新增数, 0);
  return { 类型数: 类型们.length, 新增数和, 权重异常 };
}

export const 商店店址表: Readonly<Record<string, 点位>> = Object.freeze({
  CanTing01: Object.freeze({ x: -2200, z: -2212 }),
  JiuLeiDian01: Object.freeze({ x: -2400, z: -2212 }),
  ErShouDian01: Object.freeze({ x: -2600, z: -2212 }),
  JiaYouZhan01: Object.freeze({ x: -1851, z: -2980 })
});

export const 初始载具点位: Readonly<Record<string, 点位>> = Object.freeze({
  'car-1': Object.freeze({ x: 3000, z: 2900 }),
  'car-2': Object.freeze({ x: 3000, z: 3800 }),
  'car-slice-1': Object.freeze({ x: 3900, z: 7200 }),
  'boat-1': Object.freeze({ x: 4010, z: 7800 }),
  'boat-2': Object.freeze({ x: 4200, z: -1400 }),
  'heli-1': Object.freeze({ x: 3800, z: 3800 }),
  'bike-1': Object.freeze({ x: 3800, z: 6800 }),
  'moto-1': Object.freeze({ x: 3800, z: 7800 }),
  'cat-1': Object.freeze({ x: 3000, z: 3300 }),
  'dog-1': Object.freeze({ x: 3800, z: 7200 }),
  'cat-ghost': Object.freeze({ x: 3000, z: 4300 })
});

export function 载具点位合法(): boolean {
  for (const [id, 点] of Object.entries(初始载具点位)) {
    if (id === 'boat-1' || id === 'boat-2') {
      if (!是水域坐标({ x: 点.x, y: 水面高度, z: 点.z })) return false;
      continue;
    }
    if (!是可行走陆地(点)) return false;
  }
  return true;
}

const 室内锚点坐标 = new Map<string, 点位>();
for (const 锚点 of 全部锚点) if (锚点.室内) 室内锚点坐标.set(锚点.id, { x: 锚点.x, z: 锚点.z });

const 室内场所序列 = [
  'shang-dian-bianli', 'shang-dian-DangPu', 'shang-dian-zhubao', 'shang-dian-yinhang', 'shang-dian-jinku',
  'zhu-zhai-gongyu', 'zhu-zhai-dudong', 'zhu-zhai-motel', 'ren-wu-cangku', 'ren-wu-lvsuo', 'ren-wu-jiudian',
  'gong-gong-jing-cha-ju-da-ting', 'gong-gong-jing-cha-ju-ju-liu-qu', 'gong-gong-yi-yuan-ji-zhen', 'gong-gong-yi-yuan-bing-fang',
  'shang-ye-shang-chang-zhong-ting', 'shang-ye-shang-chang-er-ceng', 'jin-rong-yin-hang-ying-ye-ting', 'jin-rong-jin-ku-qian-ting',
  'yu-le-ye-dian-wu-chi', 'yu-le-ye-dian-hou-tai', 'shang-ye-li-fa-dian', 'shang-ye-fu-zhuang-dian', 'shang-ye-qiang-dian',
  'yu-le-ba-dao', 'gong-ye-gai-che-hang', 'shang-ye-qi-che-zhan-ting', 'shang-ye-can-ting', 'shang-ye-ka-fei-guan',
  'yu-le-jian-shen-fang', 'yu-le-tai-qiu-ting', 'yu-le-du-chang-da-ting', 'yu-le-du-chang-vip', 'zhu-su-jiu-dian-da-tang',
  'zhu-su-jiu-dian-zou-lang', 'zhu-zhai-gong-yu-kai-jian', 'zhu-zhai-gong-yu-liang-ju', 'zhu-zhai-gong-yu-ding-ceng',
  'jiao-tong-di-xia-ting-che-chang', 'jiao-tong-di-tie-zhan-ting', 'jiao-tong-di-tie-zhan-tai', 'gong-ye-ma-tou-peng',
  'gong-ye-chuan-wu', 'jiao-tong-hou-ji-ting', 'ban-gong-kai-fang-ceng', 'wen-hua-mei-shu-guan', 'wen-hua-yin-yue-ting',
  'wen-hua-tu-shu-guan', 'zong-jiao-jiao-tang', 'gong-gong-xiao-fang-zhan', 'gong-ye-tuo-che-chang', 'shang-ye-xi-yi-dian',
  'yu-le-lu-yin-peng', 'yu-le-quan-guan', 'shang-ye-ma-tou-jiu-ba', 'shang-ye-jie-bian-xiao-shi-tan', 'gong-ye-wen-shi'
];

const 场所锚点位置 = new Map<string, 点位>();
for (const 编号 of 室内场所序列) {
  const 锚点id = 场所锚点映射[编号];
  if (锚点id) {
    const 锚点 = 全部锚点.find((项) => 项.id === 锚点id);
    if (!锚点) throw new Error(`场所锚点不存在：${编号} → ${锚点id}`);
    场所锚点位置.set(编号, { x: 锚点.x, z: 锚点.z });
  }
}

const 已放场所点: 点位[] = [...场所锚点位置.values()];
for (const 编号 of 室内场所序列) {
  if (场所锚点位置.has(编号)) continue;
  const 目标 = 缺锚点场所目标[编号];
  if (!目标) throw new Error(`缺锚点场所缺少目标：${编号}`);
  const 中心 = 目标.点 ?? (目标.地标 ? (() => { const 地 = 取地标(目标.地标!); return 地 ? { x: 地.x, z: 地.z } : null; })() : null);
  const 子区 = 目标.子区 ? 区域表.flatMap((区) => 区.子区序列).find((子) => 子.id === 目标.子区) : null;
  const 基准 = 中心 ?? (子区 ? { x: (子区.矩形.minX + 子区.矩形.maxX) / 2, z: (子区.矩形.minZ + 子区.矩形.maxZ) / 2 } : null);
  if (!基准) throw new Error(`缺锚点场所缺少基准：${编号}`);
  const 候选 = 临街点池
    .filter((点) => {
      if (被场所盒覆盖.has(点)) return false;
      if (目标.子区 && 点.子区 !== 目标.子区) return false;
      if (Math.hypot(点.x - 基准.x, 点.z - 基准.z) > 目标.半径) return false;
      if (!间距合法('便利店', 点.x, 点.z, true)) return false;
      for (const 室内 of 室内锚点坐标.values()) if (Math.hypot(室内.x - 点.x, 室内.z - 点.z) <= 70) return false;
      for (const 已放点 of 已放场所点) if (Math.hypot(已放点.x - 点.x, 已放点.z - 点.z) < 60) return false;
      return true;
    })
    .map((点) => ({ 点, 距: Math.hypot(点.x - 基准.x, 点.z - 基准.z) }))
    .sort((甲, 乙) => 甲.距 - 乙.距 || 甲.点.x - 乙.点.x || 甲.点.z - 乙.点.z);
  let 找到: 临街点 | null = null;
  for (const { 点 } of 候选) {
    const 盒 = 建场所盒(点, 点.朝向);
    if (!场所盒可用(盒)) continue;
    找到 = 点;
    登记场所盒(盒);
    break;
  }
  if (!找到) throw new Error(`缺锚点场所无法落点：${编号}`);
  场所锚点位置.set(编号, { x: 找到.x, z: 找到.z });
  已放场所点.push({ x: 找到.x, z: 找到.z });
  锚点朝向.set(`场所-${编号}`, 找到.朝向);
}

type 场所坐标 = { 锚点: 点位; 门: { x: number; z: number; 朝向: number }; 楼高: number };

const 场所坐标表: Record<string, 场所坐标> = {};
室内场所序列.forEach((编号, 序) => {
  const 锚点 = 场所锚点位置.get(编号)!;
  const 楼高 = 12 + 序;
  const 朝向 = 锚点朝向.get(编号) ?? 锚点朝向.get(`场所-${编号}`) ?? 锚点朝向.get(场所锚点映射[编号] ?? '');
  if (朝向 === undefined) throw new Error(`场所缺少朝向：${编号}`);
  const 盒 = 建场所盒(锚点, 朝向);
  场所坐标表[编号] = { 锚点, 门: { x: 盒.门.x, z: 盒.门.z, 朝向 }, 楼高 };
});

export const 室内场所坐标表: Readonly<Record<string, 场所坐标>> = Object.freeze(场所坐标表);

export const 商店坐标表: Readonly<Record<string, { x: number; z: number; 朝向: number }>> = Object.freeze({
  BianLiDian: Object.freeze({ x: 场所坐标表['shang-dian-bianli'].锚点.x, z: 场所坐标表['shang-dian-bianli'].锚点.z, 朝向: 场所坐标表['shang-dian-bianli'].门.朝向 }),
  DangPu: Object.freeze({ x: 场所坐标表['shang-dian-DangPu'].锚点.x, z: 场所坐标表['shang-dian-DangPu'].锚点.z, 朝向: 场所坐标表['shang-dian-DangPu'].门.朝向 }),
  ZhuBaoDian: Object.freeze({ x: 场所坐标表['shang-dian-zhubao'].锚点.x, z: 场所坐标表['shang-dian-zhubao'].锚点.z, 朝向: 场所坐标表['shang-dian-zhubao'].门.朝向 }),
  XiaoYinHang: Object.freeze({ x: 场所坐标表['shang-dian-yinhang'].锚点.x, z: 场所坐标表['shang-dian-yinhang'].锚点.z, 朝向: 场所坐标表['shang-dian-yinhang'].门.朝向 }),
  DaJinKu: Object.freeze({ x: 场所坐标表['shang-dian-jinku'].锚点.x, z: 场所坐标表['shang-dian-jinku'].锚点.z, 朝向: 场所坐标表['shang-dian-jinku'].门.朝向 }),
  CanTing01: Object.freeze({ x: 商店店址表.CanTing01.x, z: 商店店址表.CanTing01.z, 朝向: 0 }),
  JiuLeiDian01: Object.freeze({ x: 商店店址表.JiuLeiDian01.x, z: 商店店址表.JiuLeiDian01.z, 朝向: 0 }),
  ErShouDian01: Object.freeze({ x: 商店店址表.ErShouDian01.x, z: 商店店址表.ErShouDian01.z, 朝向: 0 }),
  JiaYouZhan01: Object.freeze({ x: 商店店址表.JiaYouZhan01.x, z: 商店店址表.JiaYouZhan01.z, 朝向: 0 })
});

export const 玩法场地坐标表导出: Readonly<Record<string, 点位>> = Object.freeze(玩法场地坐标表);

function 邻接可行走(中心: 点位, 距离: number, 序号: number): 点位 {
  const 起 = 序号 % 8;
  for (const 试距 of [距离, 距离 * 2, 距离 * 4, 距离 * 8, 距离 * 14, 距离 * 22, 距离 * 32, 距离 * 44, 距离 * 60, 距离 * 80, 距离 * 100, 距离 * 130]) {
    for (let i = 0; i < 8; i++) {
      const 方向 = 方向8[(起 + i) % 8];
      const x = Math.round(中心.x + 方向[0] * 试距);
      const z = Math.round(中心.z + 方向[1] * 试距);
      if (是可用陆地点(x, z)) return { x, z };
    }
  }
  return { x: 中心.x, z: 中心.z };
}

function 取锚点(id: string): 地点锚点 {
  const 锚点 = 全部锚点.find((项) => 项.id === id);
  if (!锚点) throw new Error(`彩蛋锚点不存在：${id}`);
  return 锚点;
}

const 塔锚点 = 取锚点('xinHaoTa01');
const 豪宅锚点 = 全部锚点.filter((项) => 项.设施类型 === '豪宅').reduce((最近, 项) => {
  const 目标 = 取地标('vespucci')!;
  const 距 = Math.hypot(项.x - 目标.x, 项.z - 目标.z);
  return 距 < 最近.距 ? { 项, 距 } : 最近;
}, { 项: 取锚点('haoZhai01'), 距: Infinity }).项;
const 营地锚点 = 取锚点('yingDi01');
const 发电站 = 取地标('th-power')!;
const 湖 = 取地标('lake-tallaloko')!;
const 酒店地标 = 取地标('marbelle')!;

const 鸟巢点 = 邻接可行走({ x: 塔锚点.x, z: 塔锚点.z }, 3.2, 1);
const 反应堆点 = 邻接可行走({ x: 发电站.x, z: 发电站.z }, 6, 2);
const 车库点 = 邻接可行走({ x: 豪宅锚点.x, z: 豪宅锚点.z }, 8.5, 3);
const 下水道点 = 邻接可行走({ x: 湖.x, z: 湖.z }, 6, 4);
const 酒店后门点 = 邻接可行走({ x: 酒店地标.x, z: 酒店地标.z }, 9.5, 5);
const 旧货摊点 = 邻接可行走({ x: 营地锚点.x, z: 营地锚点.z }, 6.5, 6);

const 老城地标 = 取地标('key-lento')!;
let 狗船起点 = { x: 发现点坐标表[0].x, z: 发现点坐标表[0].z };
let 最远离岸 = -1;
for (const 点 of 发现点坐标表) {
  if (取区域(点.x, 点.z)?.id !== '雷奥尼达群岛') continue;
  if (点.x <= 老城地标.x) continue;
  const 离 = 离岸距离({ x: 点.x, z: 点.z });
  if (离 > 最远离岸) {
    最远离岸 = 离;
    狗船起点 = { x: 点.x, z: 点.z };
  }
}
if (最远离岸 < 0) {
  for (const 点 of 发现点坐标表) {
    const 离 = 离岸距离({ x: 点.x, z: 点.z });
    if (离 > 最远离岸) {
      最远离岸 = 离;
      狗船起点 = { x: 点.x, z: 点.z };
    }
  }
}

export type 彩蛋落点坐标 = { 编号: string; 锚点: string; x: number; z: number; 离地米: number; 说明: string };

export const 彩蛋落点坐标表: readonly 彩蛋落点坐标[] = Object.freeze([
  Object.freeze({ 编号: '字面蛋', 锚点: 塔锚点.id, x: 鸟巢点.x, z: 鸟巢点.z, 离地米: 1.2, 说明: '信号塔塔基检修台' }),
  Object.freeze({ 编号: '传送门2002', 锚点: 'taLou01', x: 反应堆点.x, z: 反应堆点.z, 离地米: 0, 说明: 'T.H. 发电站反应堆 02' }),
  Object.freeze({ 编号: 'HADYOU', 锚点: 豪宅锚点.id, x: 车库点.x, z: 车库点.z, 离地米: 0, 说明: 'Vespucci 别墅车库' }),
  Object.freeze({ 编号: '忍者神龟', 锚点: 'maTou04', x: 下水道点.x, z: 下水道点.z, 离地米: 0, 说明: 'Lake Tallaloko 下水道排水口' }),
  Object.freeze({ 编号: '寂静岭酒店', 锚点: 'jiuDian02', x: 酒店后门点.x, z: 酒店后门点.z, 离地米: 0, 说明: 'Marbelle 酒店后门' }),
  Object.freeze({ 编号: '亚瑟帽', 锚点: 营地锚点.id, x: 旧货摊点.x, z: 旧货摊点.z, 离地米: 0, 说明: '庭院旧货摊' }),
  Object.freeze({ 编号: '摩托艇狗', 锚点: 'qianshui', x: 狗船起点.x, z: 狗船起点.z, 离地米: 0, 说明: '离岸水域' })
]);

export type 变电站坐标 = { 站号: number; 锚点: string; x: number; z: number; 字母: string };

const 变电站字母分组 = ['LI', 'F', 'E', 'IS', 'P', 'A', 'SS', 'IN', 'G', 'ME', 'B', 'Y'];
const 变电站候选设施: readonly 设施类型[] = ['信号塔', '水泥厂', '塔楼', '仓库', '码头'];
const 变电站补充地标: Readonly<Record<string, readonly string[]>> = Object.freeze({
  安布罗西亚: ['ambrosia-mill', 'ambrosia-chimney', 'ambrosia-water-tower'],
  卡拉加山: ['kalaga-tower', 'grayson']
});

function 派生变电站坐标(): readonly 变电站坐标[] {
  const 选定: Array<{ 锚点: string; x: number; z: number }> = [];
  const 可加入 = (x: number, z: number): boolean => 是可行走陆地({ x, z }) && !是水域坐标({ x, y: 水面高度, z }) && 选定.every((已选) => Math.hypot(已选.x - x, 已选.z - z) >= 18);
  for (const 区 of 区域表) {
    let 本区 = 0;
    for (const 设施 of 变电站候选设施) {
      if (本区 >= 2) break;
      for (const 锚点 of 全部锚点.filter((项) => 项.设施类型 === 设施 && 取区域(项.x, 项.z)?.id === 区.id)) {
        if (本区 >= 2) break;
        if (!可加入(锚点.x, 锚点.z)) continue;
        选定.push({ 锚点: 锚点.id, x: 锚点.x, z: 锚点.z });
        本区 += 1;
      }
    }
    for (const 地标id of 变电站补充地标[区.id] ?? []) {
      if (本区 >= 2) break;
      const 地 = 取地标(地标id);
      if (!地) continue;
      for (const 点 of 临街候选({ x: 地.x, z: 地.z }, 600, false)) {
        if (!可加入(点.x, 点.z)) continue;
        选定.push({ 锚点: 地标id, x: 点.x, z: 点.z });
        本区 += 1;
        break;
      }
    }
    if (本区 < 2) throw new Error(`变电站候选不足：${区.id} ${本区}`);
  }
  if (选定.length !== 变电站字母分组.length) throw new Error(`变电站数量异常：${选定.length}`);
  return Object.freeze(选定.map((点, 序) => Object.freeze({ 站号: 序 + 1, 锚点: 点.锚点, x: 点.x, z: 点.z, 字母: 变电站字母分组[序] })));
}

export const 变电站坐标表: readonly 变电站坐标[] = 派生变电站坐标();

const 收藏点坐标: Readonly<Record<string, 点位>> = Object.freeze({
  '收藏卡-01': 邻接可行走({ x: 商店锚点坐标.BianLiDian.x, z: 商店锚点坐标.BianLiDian.z }, 12, 1),
  '收藏卡-02': 邻接可行走({ x: 商店锚点坐标.DangPu.x, z: 商店锚点坐标.DangPu.z }, 12, 2),
  '杂志-01': 邻接可行走({ x: 商店锚点坐标.ZhuBaoDian.x, z: 商店锚点坐标.ZhuBaoDian.z }, 12, 3),
  '书籍-01': 邻接可行走({ x: 商店锚点坐标.XiaoYinHang.x, z: 商店锚点坐标.XiaoYinHang.z }, 12, 4),
  '漫画-01': 邻接可行走({ x: 商店锚点坐标.DaJinKu.x, z: 商店锚点坐标.DaJinKu.z }, 12, 5),
  '冥想-01': 邻接可行走({ x: 2300, z: 5800 }, 14, 6),
  '冥想-02': 邻接可行走({ x: 湖.x, z: 湖.z }, 14, 7),
  '观察-01': 邻接可行走({ x: 3500, z: 7600 }, 14, 8),
  '观察-02': 邻接可行走({ x: 2000, z: 2100 }, 14, 9),
  '火烈鸟-01': 邻接可行走({ x: 3800, z: 7800 }, 16, 10),
  '火烈鸟-02': 邻接可行走({ x: 3850, z: 7200 }, 16, 11),
  '火烈鸟-03': 邻接可行走({ x: 2500, z: 4100 }, 16, 12)
});

export const 收藏点坐标表: Readonly<Record<string, 点位>> = 收藏点坐标;

export const 商店锚点坐标表: Readonly<Record<string, 点位>> = Object.freeze(商店锚点坐标);

export const 强制发现点坐标表: readonly 点位[] = Object.freeze(强制发现点.map((点) => Object.freeze({ ...点 })));

export const 世界锚点派生辅助 = Object.freeze({
  离岸距离,
  是可用陆地点,
  约束水域坐标
});
