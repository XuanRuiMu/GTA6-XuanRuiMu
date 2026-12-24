import { 区域索引, type 区域id, type 生态参数 } from './区域表.js';
import { 矩形多边形, type 世界多边形, type 世界点 } from './世界几何.js';

export const 世界种子 = 20261223;
export const 区块尺寸 = 400;

export type 地标类型 = '机场' | '港口' | '市政' | '酒店' | '夜店' | '银行' | '医院' | '学校' | '公园' | '山' | '湖' | '桥' | '塔' | '小镇' | '农场' | '工厂' | '码头' | '灯塔' | '监狱' | '赛道' | '军事' | '住宅' | '商业' | '艺术' | '体育' | '宗教' | '交通' | '自然';

export type 骨架地标 = {
  id: string;
  名称: string;
  类型: 地标类型;
  x: number;
  z: number;
  子区: string;
  高度米: number;
  语义: string;
};

export type 路网骨架 = {
  主干道: ReadonlyArray<readonly 世界点[]>;
  次干道: ReadonlyArray<readonly 世界点[]>;
  土路: ReadonlyArray<readonly 世界点[]>;
  赛道: ReadonlyArray<readonly 世界点[]>;
  桥: Array<{ id: string; 起: 世界点; 止: 世界点; 宽: number; 类型: '公路' | '铁路' | '人行' }>;
  隧道: ReadonlyArray<readonly 世界点[]>;
};

export type 区域骨架数据 = {
  陆地轮廓: readonly 世界多边形[];
  水域孔洞: readonly 世界多边形[];
  沙滩带: readonly 世界多边形[];
  高程控制点: ReadonlyArray<{ x: number; z: number; 高度米: number }>;
  运河: ReadonlyArray<readonly 世界点[]>;
  地标序列: readonly 骨架地标[];
  生态: 生态参数;
  密度倍率: number;
};

const 矩形 = 矩形多边形;
const 点 = (x: number, z: number): 世界点 => Object.freeze({ x, z });
const 折线 = (...坐标: Array<[number, number]>): readonly 世界点[] => Object.freeze(坐标.map(([x, z]) => 点(x, z)));

const 地标 = (id: string, 名称: string, 类型: 地标类型, x: number, z: number, 子区: string, 高度米: number, 语义: string): 骨架地标 => Object.freeze({ id, 名称, 类型, x, z, 子区, 高度米, 语义 });

const 罪恶都市陆地: readonly 世界多边形[] = Object.freeze([
  矩形(1900, 3900, -1500, 400),
  矩形(1375, 3900, 400, 1600),
  矩形(1900, 3900, 1600, 4400),
  矩形(1235, 3500, 4400, 6200),
  矩形(1900, 4000, 6200, 8500),
  矩形(3650, 3950, 4700, 5000),
  矩形(3650, 3950, 5100, 5400),
  矩形(4050, 4300, 4800, 5100),
  矩形(4050, 4250, 5300, 5500),
  矩形(4400, 4650, 5000, 5300)
]);

const 罪恶都市孔洞: readonly 世界多边形[] = Object.freeze([
  矩形(1375, 1500, 1300, 1500),
  矩形(2290, 2310, 4500, 5500),
  矩形(2590, 2610, 4500, 5500),
  矩形(2890, 2910, 4500, 5500),
  矩形(3190, 3210, 4500, 5500),
  矩形(2620, 2880, 5000, 5200)
]);

const 罪恶都市沙滩: readonly 世界多边形[] = Object.freeze([
  矩形(3900, 4000, 6200, 8500),
  矩形(3500, 3650, 4700, 5400),
  矩形(3900, 4050, 4400, 6200)
]);

const 罪恶都市地标: readonly 骨架地标[] = Object.freeze([
  地标('vcia', '罪恶城国际机场 VCIA', '机场', 2900, -500, '机场北郊', 18, 'VCIA 航站楼'),
  地标('vice-dale', 'Vice-Dale 水务与污水公司', '市政', 2200, -900, '机场北郊', 22, 'Vice-Dale 水务与污水公司'),
  地标('port-vice', 'Port Vice City 港区', '港口', 1800, 900, 'Vice Port 港区', 12, 'Port Vice City 港区'),
  地标('west-bridge', '西桥', '桥', 1400, 1200, 'Vice Port 港区', 42, '西桥'),
  地标('la-perle', 'La Perle 街区', '住宅', 3100, 900, 'La Perle 与 Salton', 28, 'La Perle'),
  地标('salton', 'Salton 拆车厂', '工厂', 3300, 1300, 'La Perle 与 Salton', 10, 'Salton'),
  地标('peacock-bay', 'Peacock Bay', '商业', 3800, 1700, 'Peacock Bay 与 Bayside', 36, 'Peacock Bay'),
  地标('ajax-gym', 'Ajax Gym', '体育', 2000, 2100, 'Little Haiti', 16, 'Ajax Gym'),
  地标('stockyard', 'Stockyard 艺术区', '艺术', 3000, 2100, 'Stockyard', 24, 'Stockyard'),
  地标('marbelle', 'Marbelle Hotel', '酒店', 2000, 3400, 'Crosstown', 38, 'Marbelle Hotel'),
  地标('y-hotel', 'Y Hotel', '酒店', 2900, 3400, 'Downtown', 96, 'Y Hotel'),
  地标('jack-of-hearts', 'Jack of Hearts', '夜店', 3100, 3600, 'Downtown', 24, 'Jack of Hearts'),
  地标('megamundo', 'Megamundo HQ', '商业', 2700, 3800, 'Downtown', 88, 'Megamundo HQ'),
  地标('vice-museum', '罪恶城艺术博物馆', '艺术', 2500, 4100, 'Downtown', 26, '罪恶城艺术博物馆'),
  地标('vice-tower', '罪恶城最高广播塔', '塔', 3300, 4100, 'Downtown', 160, '罪恶城最高广播塔'),
  地标('snb', 'Sinfrontera National Bank', '银行', 3850, 3300, 'Tequesta', 64, 'Sinfrontera National Bank'),
  地标('velvet-palm', 'Velvet Palm Motel', '酒店', 3850, 3900, 'Tequesta', 14, 'Velvet Palm Motel'),
  地标('little-cuba', 'Little Cuba', '住宅', 1600, 5200, 'Little Cuba', 12, 'Little Cuba'),
  地标('rockridge-209', 'Rockridge 公寓楼 209 室', '住宅', 2800, 5200, 'Rockridge', 18, 'Rockridge 209 室'),
  地标('rockridge-park', 'Rockridge 公园', '公园', 2500, 5800, 'Rockridge', 6, 'Rockridge 公园'),
  地标('starfish', 'Starfish Island', '住宅', 3800, 4850, '运河区与离岸岛链', 12, 'Starfish Island'),
  地标('vespucci', 'Vespucci Island', '住宅', 3800, 5250, '运河区与离岸岛链', 14, 'Vespucci Island'),
  地标('washington', 'Washington Island', '住宅', 4175, 4950, '运河区与离岸岛链', 12, 'Washington Island'),
  地标('rialto', 'Rialto Islands', '住宅', 4150, 5400, '运河区与离岸岛链', 10, 'Rialto Islands'),
  地标('flamingo', 'Flamingo Island', '住宅', 4525, 5150, '运河区与离岸岛链', 10, 'Flamingo Island'),
  地标('vice-beach', 'Vice Beach 海滨', '公园', 2400, 7200, 'Vice Beach 海滨', 4, 'Vice Beach'),
  地标('ocean-beach', 'Ocean Beach', '公园', 3500, 7600, 'Ocean Beach', 4, 'Ocean Beach'),
  地标('ocean-view', 'Ocean View Hotel', '酒店', 3300, 7300, 'Ocean Beach', 44, 'Ocean View Hotel'),
  地标('effluvia', 'Effluvia 屋顶酒吧', '夜店', 3400, 7900, 'Ocean Beach', 36, 'Effluvia 屋顶酒吧'),
  地标('sunlite', 'Sunlite Motel', '酒店', 3100, 8000, 'Ocean Beach', 12, 'Sunlite Motel'),
  地标('hathaway', 'Hathaway Apartments', '住宅', 3600, 8100, 'Ocean Beach', 26, 'Hathaway Apartments'),
  地标('ocean-parking', 'Ocean Beach 停车楼', '交通', 3700, 7500, 'Ocean Beach', 22, 'Ocean Beach 停车楼'),
  地标('vice-marina', 'Vice Beach Marina', '码头', 3850, 7200, 'Ocean Beach', 8, 'Vice Beach Marina')
]);

const 罪恶都市运河: ReadonlyArray<readonly 世界点[]> = Object.freeze([
  折线([2300, 4500], [2300, 5500]),
  折线([2600, 4500], [2600, 5500]),
  折线([2900, 4500], [2900, 5500]),
  折线([3200, 4500], [3200, 5500])
]);

const 罪恶都市骨架: 区域骨架数据 = {
  陆地轮廓: 罪恶都市陆地,
  水域孔洞: 罪恶都市孔洞,
  沙滩带: 罪恶都市沙滩,
  高程控制点: Object.freeze([{ x: 2900, z: 3400, 高度米: 6 }, { x: 3500, z: 7600, 高度米: 2 }, { x: 2900, z: -500, 高度米: 3 }]),
  运河: 罪恶都市运河,
  地标序列: 罪恶都市地标,
  生态: 区域索引.get('罪恶都市')!.生态参数,
  密度倍率: 区域索引.get('罪恶都市')!.密度倍率
};

const 群岛陆地: readonly 世界多边形[] = Object.freeze([
  矩形(-3100, -1700, 5900, 6900),
  矩形(-2900, -1700, 7200, 7700),
  矩形(-4000, -3500, 4500, 5000),
  矩形(-2900, -2300, 4300, 4800),
  矩形(-1800, -1200, 4500, 4900),
  矩形(-800, -400, 4700, 5100),
  矩形(-4600, -4000, 5900, 6300),
  矩形(-4800, -3800, 7600, 8000),
  矩形(-1800, -1250, 2700, 3250),
  矩形(-1000, -400, 3300, 3900),
  矩形(-700, -300, 4200, 4700),
  矩形(-700, -600, 5200, 5700),
  矩形(-450, -300, 5950, 6150),
  矩形(150, 300, 6350, 6650),
  矩形(-150, -100, 6200, 6400)
]);

const 群岛沙滩: readonly 世界多边形[] = Object.freeze([
  矩形(-3100, -2900, 5900, 6900),
  矩形(-4000, -3800, 4500, 5000),
  矩形(-1800, -1600, 4500, 4900)
]);

const 群岛地标: readonly 骨架地标[] = Object.freeze([
  地标('capri', 'Capri 古董店', '商业', -3750, 4750, '群岛中链', 10, 'Capri'),
  地标('watson-bay', 'Watson Bay 海岸警卫队基地', '军事', -2600, 4550, '群岛中链', 12, 'Watson Bay'),
  地标('southwind', 'Southwind tiki 酒吧', '夜店', -1500, 4700, '群岛中链', 8, 'Southwind'),
  地标('bobcat', 'Bobcat Key', '码头', -600, 4900, '群岛中链', 6, 'Bobcat Key'),
  地标('key-lento', 'Key Lento 老城', '小镇', -2400, 6400, 'Key Lento 老城', 14, 'Key Lento'),
  地标('brians-marina', "Brian's Marina", '码头', -1800, 6100, 'Key Lento 老城', 8, "Brian's Marina"),
  地标('rusty-anchor', 'The Rusty Anchor', '夜店', -2200, 6600, 'Key Lento 老城', 10, 'The Rusty Anchor'),
  地标('chucks', "Chuck's Tackle & Shot", '商业', -2000, 6700, 'Key Lento 老城', 8, "Chuck's Tackle & Shot"),
  地标('visitor-center', 'Key Lento 游客中心', '市政', -2500, 6200, 'Key Lento 老城', 12, '游客中心'),
  地标('crastenburg', 'Crastenburg Hotel', '酒店', -1900, 6800, 'Key Lento 老城', 24, 'Crastenburg Hotel'),
  地标('key-lento-tower', 'Key Lento 无线电塔', '塔', -2800, 6700, 'Key Lento 老城', 48, 'Key Lento 无线电塔'),
  地标('coastal-auto', 'Coastal Auto Care', '商业', -2300, 7450, 'Key Lento 南部', 8, 'Coastal Auto Care'),
  地标('corsair', 'Corsair Key', '码头', -4300, 6100, '群岛西礁盘', 6, 'Corsair Key'),
  地标('mile-zero', 'Mile Zero Air Station', '军事', -4300, 7800, 'Goose Key / Mile Zero', 16, 'Mile Zero Air Station'),
  地标('goose-lighthouse', 'Goose Key 灯塔', '灯塔', -3900, 7900, 'Goose Key / Mile Zero', 34, '灯塔')
]);

const 群岛孔洞: readonly 世界多边形[] = Object.freeze([
  矩形(-830, -805, 3860, 3900),
  矩形(-680, -540, 4400, 4610)
]);

const 群岛骨架: 区域骨架数据 = {
  陆地轮廓: 群岛陆地,
  水域孔洞: 群岛孔洞,
  沙滩带: 群岛沙滩,
  高程控制点: Object.freeze([{ x: -2400, z: 6400, 高度米: 4 }, { x: -4300, z: 7800, 高度米: 3 }]),
  运河: Object.freeze([]),
  地标序列: 群岛地标,
  生态: 区域索引.get('雷奥尼达群岛')!.生态参数,
  密度倍率: 区域索引.get('雷奥尼达群岛')!.密度倍率
};

const 草河陆地: readonly 世界多边形[] = Object.freeze([
  矩形(-4800, 800, -1300, 2300)
]);

const 草河孔洞: readonly 世界多边形[] = Object.freeze([
  矩形(-1500, -300, -1000, -200),
  矩形(-4200, -3200, -800, 200),
  矩形(-4800, -1800, 600, 900),
  矩形(-4800, -1700, 1500, 1850),
  矩形(-1000, 800, 1000, 1300),
  矩形(400, 800, -1300, -600),
  矩形(-3000, -2000, -400, 0),
  矩形(-4800, -3600, 2000, 2300),
  矩形(-1700, -1590, 1900, 2300),
  矩形(-1590, -1500, 2200, 2300),
  矩形(-4800, -2030, -900, -700),
  矩形(-2000, -1850, -400, -200),
  矩形(-2100, -1950, 150, 350)
]);

const 草河地标: readonly 骨架地标[] = Object.freeze([
  地标('grassrivers', 'Grassrivers 大草泽', '自然', -3200, 1200, '大草泽湿地', 2, 'Grassrivers'),
  地标('pelican-valley', 'Pelican Valley', '自然', -4000, 400, '大草泽湿地', 2, 'Pelican Valley'),
  地标('lake-tallaloko', 'Lake Tallaloko', '湖', -3700, -300, '大草泽湿地', 0, 'Lake Tallaloko'),
  地标('cottonmouth', 'Cottonmouth Lake', '湖', -900, -600, 'Cottonmouth Lake', 0, 'Cottonmouth Lake'),
  地标('grassrivers-town', '草河小镇', '小镇', -800, 900, '草河小镇', 8, '草河小镇'),
  地标('grassrivers-visitor', 'Grassrivers Visitor Center', '市政', -600, 700, '草河小镇', 10, 'Grassrivers Visitor Center'),
  地标('hamlet', '哈姆雷特', '小镇', -700, 2000, '哈姆雷特', 10, '哈姆雷特'),
  地标('hamlet-prison', 'Hamlet Correctional Institution', '监狱', -500, 2100, '哈姆雷特', 16, '哈姆雷特惩教所'),
  地标('hamlet-water-tower', 'Hamlet Water Tower', '塔', -900, 2150, '哈姆雷特', 32, 'Hamlet Water Tower'),
  地标('skeeters', "Skeeter's 酒吧", '夜店', -1100, 2050, '哈姆雷特', 8, "Skeeter's"),
  地标('th-power', 'T.H. 发电站反应堆 02', '工厂', 600, 1800, '草河东缘与 T.H. 发电站', 30, 'T.H. 发电站反应堆 02')
]);

const 草河骨架: 区域骨架数据 = {
  陆地轮廓: 草河陆地,
  水域孔洞: 草河孔洞,
  沙滩带: Object.freeze([]),
  高程控制点: Object.freeze([{ x: -3000, z: 1000, 高度米: 1 }, { x: -800, z: 2000, 高度米: 2 }]),
  运河: Object.freeze([
    折线([-4800, 750], [-1800, 750]),
    折线([-4800, 1675], [-1700, 1675]),
    折线([-1000, 1150], [800, 1150])
  ]),
  地标序列: 草河地标,
  生态: 区域索引.get('草河')!.生态参数,
  密度倍率: 区域索引.get('草河')!.密度倍率
};

const 盖尔霍恩陆地: readonly 世界多边形[] = Object.freeze([
  矩形(-3900, -1000, -4400, -1600)
]);

const 盖尔霍恩孔洞: readonly 世界多边形[] = Object.freeze([
  矩形(-3900, -3400, -3800, -3000),
  矩形(-3600, -3200, -4400, -3900),
  矩形(-3900, -3600, -4400, -4000),
  矩形(-3000, -2400, -2600, -2400),
  矩形(-3900, -3600, -2200, -1600),
  矩形(-1400, -1000, -2000, -1600),
  矩形(-2200, -1900, -4400, -4100),
  矩形(-2200, -1900, -3100, -2900),
  矩形(-2200, -1900, -1800, -1600)
]);

const 盖尔霍恩地标: readonly 骨架地标[] = Object.freeze([
  地标('gellhorn-port', 'Port Gellhorn 港区', '港口', -3600, -3400, '盖尔霍恩港区', 10, 'Port Gellhorn 港区'),
  地标('gellhorn-yard', '盖尔霍恩船厂', '工厂', -3500, -2800, '盖尔霍恩港区', 18, '船厂'),
  地标('gellhorn-cement', 'Port Gellhorn 水泥厂', '工厂', -2000, -3600, '盖尔霍恩工业园', 45, 'Port Gellhorn 水泥厂'),
  地标('gellhorn-raceway', 'Gellhorn Raceway', '赛道', -1600, -3200, '盖尔霍恩工业园', 6, 'Gellhorn Raceway'),
  地标('starlet-motel', 'Starlet Motel', '酒店', -2600, -2200, '盖尔霍恩小镇', 10, 'Starlet Motel'),
  地标('delights', 'Delights Cabaret', '夜店', -2400, -2000, '盖尔霍恩小镇', 12, 'Delights Cabaret'),
  地标('pearl-house', 'Pearl House 理发店', '商业', -2800, -2400, '盖尔霍恩小镇', 8, 'Pearl House'),
  地标('hanks-waffles', "Hank's Waffles", '商业', -2200, -2300, '盖尔霍恩小镇', 8, "Hank's Waffles"),
  地标('moses-garage', 'Moses 修车厂', '商业', -2000, -2100, '盖尔霍恩小镇', 8, 'Moses 修车厂'),
  地标('bargain-world', 'Bargain World', '商业', -1800, -2400, '盖尔霍恩小镇', 10, 'Bargain World'),
  地标('alpha-store', 'Alpha 便利店', '商业', -2500, -2300, '盖尔霍恩小镇', 6, 'Alpha 便利店'),
  地标('gellhorn-hospital', '盖尔霍恩港医院', '医院', -1500, -2200, '盖尔霍恩小镇', 24, '盖尔霍恩港医院'),
  地标('gellhorn-ufo', 'UFO 空地', '自然', -3800, -2800, '盖尔霍恩郊外', 2, 'UFO 空地'),
  地标('gellhorn-trailer', '邓克的拖车', '住宅', -3700, -2400, '盖尔霍恩郊外', 4, '邓克的拖车')
]);

const 盖尔霍恩骨架: 区域骨架数据 = {
  陆地轮廓: 盖尔霍恩陆地,
  水域孔洞: 盖尔霍恩孔洞,
  沙滩带: Object.freeze([]),
  高程控制点: Object.freeze([{ x: -2000, z: -3600, 高度米: 8 }, { x: -3000, z: -2200, 高度米: 4 }]),
  运河: Object.freeze([折线([-3000, -2500], [-2400, -2500])]),
  地标序列: 盖尔霍恩地标,
  生态: 区域索引.get('盖尔霍恩港')!.生态参数,
  密度倍率: 区域索引.get('盖尔霍恩港')!.密度倍率
};

const 安布罗西亚陆地: readonly 世界多边形[] = Object.freeze([
  矩形(-900, 4900, -4400, -1600)
]);

const 安布罗西亚孔洞: readonly 世界多边形[] = Object.freeze([
  矩形(1535, 4700, -4000, -2900),
  矩形(-900, 1535, -2600, -2500),
  矩形(-900, 1535, -2200, -2100),
  矩形(3200, 4900, -2400, -2300),
  矩形(4700, 4900, -3900, -3100),
  矩形(3200, 4900, -1900, -1800)
]);

const 安布罗西亚地标: readonly 骨架地标[] = Object.freeze([
  地标('ambrosia-town', 'Ambrosia 小镇', '小镇', 400, -3600, '安布罗西亚小镇', 10, 'Ambrosia 小镇'),
  地标('ambrosia-pizza', '披萨屋', '商业', 200, -3400, '安布罗西亚小镇', 8, '披萨屋'),
  地标('ambrosia-ufo', 'UFO 小屋', '自然', -400, -3900, '安布罗西亚小镇', 4, 'UFO 小屋'),
  地标('ambrosia-gun', '武装国度', '商业', 600, -3300, '安布罗西亚小镇', 8, '武装国度'),
  地标('red-hulk-farm', '红浩克农场', '农场', -200, -3200, '安布罗西亚小镇', 8, '红浩克农场'),
  地标('ambrosia-water-tower', 'Ambrosia 水塔', '塔', 800, -3700, '安布罗西亚小镇', 30, '水塔'),
  地标('lake-leonida', 'Lake Leonida', '湖', 3000, -3500, 'Lake Leonida 北岸', 0, 'Lake Leonida'),
  地标('lake-dock', 'Lake Leonida 北岸码头', '码头', 2500, -2950, 'Lake Leonida 北岸', 6, 'Lake Leonida 北岸码头'),
  地标('cane-fields', '甘蔗田', '农场', 1000, -2300, '甘蔗田', 4, '甘蔗田'),
  地标('ambrosia-mill', 'Ambrosia 糖厂', '工厂', 4000, -2600, '安布罗西亚糖厂', 35, 'Ambrosia 糖厂'),
  地标('ambrosia-chimney', '糖厂烟囱', '塔', 4200, -2700, '安布罗西亚糖厂', 35, '烟囱')
]);

const 安布罗西亚骨架: 区域骨架数据 = {
  陆地轮廓: 安布罗西亚陆地,
  水域孔洞: 安布罗西亚孔洞,
  沙滩带: Object.freeze([]),
  高程控制点: Object.freeze([{ x: 3000, z: -3500, 高度米: 0 }, { x: 1000, z: -2300, 高度米: 12 }, { x: 4000, z: -2600, 高度米: 8 }]),
  运河: Object.freeze([
    折线([-900, -2550], [1535, -2550]),
    折线([-900, -2150], [1535, -2150]),
    折线([3200, -2350], [4900, -2350]),
    折线([3200, -1850], [4900, -1850])
  ]),
  地标序列: 安布罗西亚地标,
  生态: 区域索引.get('安布罗西亚')!.生态参数,
  密度倍率: 区域索引.get('安布罗西亚')!.密度倍率
};

const 卡拉加山陆地: readonly 世界多边形[] = Object.freeze([
  矩形(-4400, 4400, -8400, -4500)
]);

const 卡拉加山孔洞: readonly 世界多边形[] = Object.freeze([
  矩形(-2600, -1600, -6600, -5400),
  矩形(-3200, -2000, -8200, -7600),
  矩形(1500, 1900, -8400, -4500),
  矩形(-400, 400, -6000, -5200),
  矩形(2800, 3200, -7500, -6500),
  矩形(-4400, -3800, -6900, -6500),
  矩形(-4400, -2085, -7150, -6950),
  矩形(1150, 1500, -5800, -5350)
]);

const 卡拉加山地标: readonly 骨架地标[] = Object.freeze([
  地标('kalaga-tower', 'Mount Kalaga 防火塔', '塔', -3600, -7200, '卡拉加山国家公园', 30, 'Mount Kalaga 防火塔'),
  地标('kalaga-gate', '国家公园入口牌', '市政', -3000, -6200, '卡拉加山国家公园', 6, '国家公园入口牌'),
  地标('kalaga-view', '观景台', '自然', -4000, -7800, '卡拉加山国家公园', 12, '观景台'),
  地标('kalaga-crater', '陨石坑', '自然', -2800, -7900, '卡拉加山国家公园', 4, '陨石坑'),
  地标('kalaga-stones', '立石圈', '自然', -3400, -6600, '卡拉加山国家公园', 4, '立石圈'),
  地标('mountain-lake', '山湖', '湖', -2100, -6000, '山湖与溪流', 0, '山湖'),
  地标('mountain-dam', '山湖大坝', '市政', -1600, -5700, '山湖与溪流', 24, '山湖大坝'),
  地标('cabin', '林间木屋', '住宅', -1200, -6800, '山湖与溪流', 6, '林间木屋'),
  地标('providence-canyon', 'Providence Canyon', '自然', 3000, -7000, '林道与峡谷', 40, 'Providence Canyon'),
  地标('mountain-road', '盘山公路', '交通', 2200, -6200, '林道与峡谷', 4, '盘山公路'),
  地标('grayson', 'Grayson 小镇', '小镇', -3000, -5200, '北部小镇带', 10, 'Grayson'),
  地标('millport', 'Millport 小镇', '小镇', -1800, -5000, '北部小镇带', 10, 'Millport'),
  地标('bonanza', 'Bonanza 小镇', '小镇', -600, -5200, '北部小镇带', 10, 'Bonanza'),
  地标('hill-golf', '海尔山高尔夫', '体育', 800, -5000, '北部小镇带', 6, '海尔山高尔夫'),
  地标('offroad-camp', '越野营地', '自然', 2600, -5200, '山口与越野区', 4, '越野营地')
]);

const 卡拉加山骨架: 区域骨架数据 = {
  陆地轮廓: 卡拉加山陆地,
  水域孔洞: 卡拉加山孔洞,
  沙滩带: Object.freeze([]),
  高程控制点: Object.freeze([{ x: -3600, z: -7200, 高度米: 420 }, { x: 3000, z: -7000, 高度米: 260 }, { x: -2100, z: -6000, 高度米: 0 }, { x: -3000, z: -5200, 高度米: 120 }]),
  运河: Object.freeze([]),
  地标序列: 卡拉加山地标,
  生态: 区域索引.get('卡拉加山')!.生态参数,
  密度倍率: 区域索引.get('卡拉加山')!.密度倍率
};

export const 区域骨架数据表: Readonly<Record<区域id, 区域骨架数据>> = Object.freeze({
  罪恶都市: 罪恶都市骨架,
  雷奥尼达群岛: 群岛骨架,
  草河: 草河骨架,
  盖尔霍恩港: 盖尔霍恩骨架,
  安布罗西亚: 安布罗西亚骨架,
  卡拉加山: 卡拉加山骨架
});

