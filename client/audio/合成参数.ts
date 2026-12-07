export const 音频采样率 = 22050;
export const 音频声道数 = 1;
export const 默认主音量 = 0.85;
export const 最小可听增益 = 0.0001;
export const 停止淡出秒 = 0.02;
export const 参数平滑秒 = 0.03;
export const 远处空气截止 = 14000;
export const 近处空气截止 = 1800;
export const 失焦挂起延迟毫秒 = 120;
export const 统计窗口秒 = 0.5;
export const 世界米每单位 = 1;

export type 总线名 = '主输出' | '音乐' | '音效' | '环境' | '人声' | '载具';

export const 总线默认增益: Readonly<Record<总线名, number>> = Object.freeze({
  主输出: 默认主音量,
  音乐: 0.7,
  音效: 0.85,
  环境: 0.6,
  人声: 0.55,
  载具: 0.7
});

export const 总线表: readonly 总线名[] = Object.freeze(['音乐', '音效', '环境', '人声', '载具'] as const);

export const 设置字段映射: Readonly<Record<string, 总线名>> = Object.freeze({
  music: '音乐',
  events: '音效',
  ambient: '环境',
  people: '人声',
  vehicles: '载具'
});

export const 压缩器参数 = Object.freeze({
  阈值: -12,
  拐点: 8,
  比率: 8,
  起音: 0.004,
  释放: 0.18
});

export const 限幅器参数 = Object.freeze({
  阈值: 0.92,
  曲线段数: 4096
});

export const 空间参数 = Object.freeze({
  参考距离: 2.4,
  最大距离: 420,
  滚动衰减: 1.35,
  方向内角: 110,
  方向外角: 250,
  方向外增益: 0.45,
  距离衰减指数: 1.8
});

export type 混响环境 = '街面' | '窄巷' | '室内' | '隧道' | '水下';

export type 混响参数 = Readonly<{
  衰减秒: number;
  预延迟秒: number;
  早期反射数: number;
  早期反射衰减秒: number;
  阻尼赫兹: number;
  湿声增益: number;
  低频增益: number;
  立体扩散: number;
}>;

export const 混响参数表: Readonly<Record<混响环境, 混响参数>> = Object.freeze({
  街面: Object.freeze({ 衰减秒: 1.15, 预延迟秒: 0.012, 早期反射数: 6, 早期反射衰减秒: 0.09, 阻尼赫兹: 6200, 湿声增益: 0.24, 低频增益: 0.7, 立体扩散: 0.55 }),
  窄巷: Object.freeze({ 衰减秒: 2.25, 预延迟秒: 0.022, 早期反射数: 9, 早期反射衰减秒: 0.17, 阻尼赫兹: 3800, 湿声增益: 0.46, 低频增益: 0.85, 立体扩散: 0.42 }),
  室内: Object.freeze({ 衰减秒: 0.68, 预延迟秒: 0.006, 早期反射数: 4, 早期反射衰减秒: 0.05, 阻尼赫兹: 5200, 湿声增益: 0.2, 低频增益: 0.6, 立体扩散: 0.3 }),
  隧道: Object.freeze({ 衰减秒: 3.6, 预延迟秒: 0.035, 早期反射数: 12, 早期反射衰减秒: 0.24, 阻尼赫兹: 2400, 湿声增益: 0.58, 低频增益: 1, 立体扩散: 0.78 }),
  水下: Object.freeze({ 衰减秒: 1.7, 预延迟秒: 0.01, 早期反射数: 3, 早期反射衰减秒: 0.06, 阻尼赫兹: 780, 湿声增益: 0.72, 低频增益: 1.15, 立体扩散: 0.9 })
});

export const 混响表: readonly 混响环境[] = Object.freeze(['街面', '窄巷', '室内', '隧道', '水下'] as const);

export const 混响生成 = Object.freeze({
  立体声种子偏移: 7919,
  早期反射随机下限: 0.15,
  早期反射随机上限: 0.85,
  归一化峰值: 0.86,
  尾部噪声低切赫兹: 40
});

export type 脚步材质 = '沥青' | '混凝土' | '人行道板' | '木材' | '金属栅格' | '草地' | '沙' | '水' | '雪' | '碎石' | '室内木地板' | '瓷砖';

export type 脚步材质参数 = Readonly<{
  低频: number;
  中频: number;
  高频: number;
  衰减秒: number;
  噪声占比: number;
  颗粒: number;
  音量: number;
  混响湿: number;
  共振赫兹: number;
  共振衰减秒: number;
}>;

export const 脚步材质表: Readonly<Record<脚步材质, 脚步材质参数>> = Object.freeze({
  沥青: Object.freeze({ 低频: 78, 中频: 640, 高频: 3200, 衰减秒: 0.075, 噪声占比: 0.72, 颗粒: 0.3, 音量: 0.62, 混响湿: 0.22, 共振赫兹: 150, 共振衰减秒: 0.045 }),
  混凝土: Object.freeze({ 低频: 92, 中频: 980, 高频: 5100, 衰减秒: 0.06, 噪声占比: 0.62, 颗粒: 0.35, 音量: 0.66, 混响湿: 0.42, 共振赫兹: 210, 共振衰减秒: 0.07 }),
  人行道板: Object.freeze({ 低频: 110, 中频: 1250, 高频: 6000, 衰减秒: 0.055, 噪声占比: 0.58, 颗粒: 0.45, 音量: 0.6, 混响湿: 0.3, 共振赫兹: 260, 共振衰减秒: 0.08 }),
  木材: Object.freeze({ 低频: 96, 中频: 720, 高频: 2800, 衰减秒: 0.13, 噪声占比: 0.4, 颗粒: 0.2, 音量: 0.72, 混响湿: 0.28, 共振赫兹: 190, 共振衰减秒: 0.16 }),
  金属栅格: Object.freeze({ 低频: 130, 中频: 1900, 高频: 7800, 衰减秒: 0.26, 噪声占比: 0.32, 颗粒: 0.18, 音量: 0.78, 混响湿: 0.36, 共振赫兹: 880, 共振衰减秒: 0.3 }),
  草地: Object.freeze({ 低频: 64, 中频: 2400, 高频: 8200, 衰减秒: 0.05, 噪声占比: 0.94, 颗粒: 0.6, 音量: 0.42, 混响湿: 0.04, 共振赫兹: 120, 共振衰减秒: 0.03 }),
  沙: Object.freeze({ 低频: 70, 中频: 3200, 高频: 10500, 衰减秒: 0.04, 噪声占比: 0.97, 颗粒: 0.75, 音量: 0.36, 混响湿: 0.03, 共振赫兹: 95, 共振衰减秒: 0.02 }),
  水: Object.freeze({ 低频: 150, 中频: 1600, 高频: 7200, 衰减秒: 0.16, 噪声占比: 0.86, 颗粒: 0.5, 音量: 0.55, 混响湿: 0.5, 共振赫兹: 320, 共振衰减秒: 0.12 }),
  雪: Object.freeze({ 低频: 55, 中频: 2900, 高频: 9600, 衰减秒: 0.06, 噪声占比: 0.96, 颗粒: 0.85, 音量: 0.4, 混响湿: 0.05, 共振赫兹: 110, 共振衰减秒: 0.025 }),
  碎石: Object.freeze({ 低频: 88, 中频: 2100, 高频: 9000, 衰减秒: 0.11, 噪声占比: 0.88, 颗粒: 1, 音量: 0.54, 混响湿: 0.12, 共振赫兹: 240, 共振衰减秒: 0.05 }),
  室内木地板: Object.freeze({ 低频: 104, 中频: 780, 高频: 3100, 衰减秒: 0.15, 噪声占比: 0.36, 颗粒: 0.22, 音量: 0.7, 混响湿: 0.52, 共振赫兹: 175, 共振衰减秒: 0.2 }),
  瓷砖: Object.freeze({ 低频: 120, 中频: 1900, 高频: 6800, 衰减秒: 0.09, 噪声占比: 0.48, 颗粒: 0.3, 音量: 0.72, 混响湿: 0.62, 共振赫兹: 430, 共振衰减秒: 0.13 })
});

export const 脚步材质清单: readonly 脚步材质[] = Object.freeze(['沥青', '混凝土', '人行道板', '木材', '金属栅格', '草地', '沙', '水', '雪', '碎石', '室内木地板', '瓷砖'] as const);

export const 脚步力度表 = Object.freeze({
  行走: Object.freeze({ 音量: 0.62, 高频倍率: 1, 步频: 1.85, 抖动秒: 0.05 }),
  奔跑: Object.freeze({ 音量: 0.95, 高频倍率: 1.18, 步频: 2.75, 抖动秒: 0.035 }),
  潜行: Object.freeze({ 音量: 0.28, 高频倍率: 0.72, 步频: 1.5, 抖动秒: 0.07 })
});

export type 脚步力度 = keyof typeof 脚步力度表;

export const 脚步随机 = Object.freeze({
  变异样本数: 4,
  音量浮动: 0.16,
  音调浮动: 0.06,
  时序浮动: 0.03
});

export type 落地种类 = '落地' | '跳跃' | '翻越' | '上车' | '下车';

export const 落地参数表: Readonly<Record<落地种类, Readonly<{ 音量: number; 低频: number; 噪声: number; 衰减秒: number }>>> = Object.freeze({
  落地: Object.freeze({ 音量: 0.9, 低频: 68, 噪声: 0.4, 衰减秒: 0.12 }),
  跳跃: Object.freeze({ 音量: 0.62, 低频: 92, 噪声: 0.5, 衰减秒: 0.08 }),
  翻越: Object.freeze({ 音量: 0.7, 低频: 110, 噪声: 0.62, 衰减秒: 0.1 }),
  上车: Object.freeze({ 音量: 0.66, 低频: 120, 噪声: 0.32, 衰减秒: 0.14 }),
  下车: Object.freeze({ 音量: 0.6, 低频: 105, 噪声: 0.36, 衰减秒: 0.12 })
});

export type 武器口径 = '轻' | '中' | '重' | '霰弹' | '狙击' | '爆炸';

export type 武器声音参数 = Readonly<{
  口径: 武器口径;
  爆音赫兹: number;
  爆音秒: number;
  尾音秒: number;
  尾音赫兹: number;
  低频: number;
  回声数: number;
  回声间隔秒: number;
  音量: number;
}>;

export const 武器声音表: Readonly<Record<string, 武器声音参数>> = Object.freeze({
  fists: Object.freeze({ 口径: '轻', 爆音赫兹: 900, 爆音秒: 0.04, 尾音秒: 0, 尾音赫兹: 400, 低频: 90, 回声数: 0, 回声间隔秒: 0, 音量: 0.3 }),
  pistol: Object.freeze({ 口径: '轻', 爆音赫兹: 3800, 爆音秒: 0.055, 尾音秒: 0.42, 尾音赫兹: 1600, 低频: 120, 回声数: 2, 回声间隔秒: 0.085, 音量: 0.58 }),
  smg: Object.freeze({ 口径: '轻', 爆音赫兹: 4200, 爆音秒: 0.045, 尾音秒: 0.34, 尾音赫兹: 1900, 低频: 130, 回声数: 2, 回声间隔秒: 0.07, 音量: 0.52 }),
  rifle: Object.freeze({ 口径: '中', 爆音赫兹: 3200, 爆音秒: 0.07, 尾音秒: 0.7, 尾音赫兹: 1200, 低频: 95, 回声数: 3, 回声间隔秒: 0.12, 音量: 0.72 }),
  shotgun: Object.freeze({ 口径: '霰弹', 爆音赫兹: 2600, 爆音秒: 0.1, 尾音秒: 0.85, 尾音赫兹: 900, 低频: 72, 回声数: 3, 回声间隔秒: 0.14, 音量: 0.85 }),
  sniper: Object.freeze({ 口径: '狙击', 爆音赫兹: 2400, 爆音秒: 0.12, 尾音秒: 1.5, 尾音赫兹: 760, 低频: 62, 回声数: 4, 回声间隔秒: 0.2, 音量: 0.92 }),
  grenade: Object.freeze({ 口径: '爆炸', 爆音赫兹: 1500, 爆音秒: 0.35, 尾音秒: 2.2, 尾音赫兹: 520, 低频: 48, 回声数: 4, 回声间隔秒: 0.24, 音量: 1 })
});

export const 枪声距离 = Object.freeze({
  近场米: 12,
  中距米: 45,
  远场米: 160,
  最大米: 420,
  远场低切赫兹: 380,
  近场低切赫兹: 45,
  距离衰减指数: 1.25,
  室内尾音倍率: 1.6,
  室外尾音倍率: 1
});

export type 命中表面 = '肉体' | '金属' | '玻璃' | '木头' | '混凝土';

export type 命中声音参数 = Readonly<{
  基频: number;
  噪声赫兹: number;
  衰减秒: number;
  音量: number;
  颤音赫兹: number;
}>;

export const 命中声音表: Readonly<Record<命中表面, 命中声音参数>> = Object.freeze({
  肉体: Object.freeze({ 基频: 85, 噪声赫兹: 700, 衰减秒: 0.09, 音量: 0.55, 颤音赫兹: 0 }),
  金属: Object.freeze({ 基频: 1180, 噪声赫兹: 5200, 衰减秒: 0.35, 音量: 0.5, 颤音赫兹: 2230 }),
  玻璃: Object.freeze({ 基频: 2400, 噪声赫兹: 8200, 衰减秒: 0.28, 音量: 0.48, 颤音赫兹: 3600 }),
  木头: Object.freeze({ 基频: 240, 噪声赫兹: 1800, 衰减秒: 0.14, 音量: 0.52, 颤音赫兹: 0 }),
  混凝土: Object.freeze({ 基频: 160, 噪声赫兹: 3200, 衰减秒: 0.1, 音量: 0.46, 颤音赫兹: 0 })
});

export type 时段 = 'midday' | 'golden' | 'twilight' | 'midnight';

export type 环境参数 = Readonly<{
  车流: number;
  远处鸣笛: number;
  鸟: number;
  风: number;
  雨: number;
  空调: number;
  荧光灯: number;
}>;

export const 环境时段表: Readonly<Record<时段, 环境参数>> = Object.freeze({
  midday: Object.freeze({ 车流: 0.85, 远处鸣笛: 0.5, 鸟: 0.7, 风: 0.3, 雨: 0, 空调: 0.6, 荧光灯: 0.25 }),
  golden: Object.freeze({ 车流: 1, 远处鸣笛: 0.65, 鸟: 0.45, 风: 0.42, 雨: 0, 空调: 0.5, 荧光灯: 0.3 }),
  twilight: Object.freeze({ 车流: 0.72, 远处鸣笛: 0.4, 鸟: 0.12, 风: 0.55, 雨: 0.2, 空调: 0.4, 荧光灯: 0.45 }),
  midnight: Object.freeze({ 车流: 0.32, 远处鸣笛: 0.14, 鸟: 0, 风: 0.62, 雨: 0.28, 空调: 0.3, 荧光灯: 0.55 })
});

export const 环境合成 = Object.freeze({
  循环秒: 12,
  城市低频: 85,
  城市高频: 1400,
  车流起伏赫兹: 0.11,
  鸣笛间隔最小秒: 1.4,
  鸣笛间隔最大秒: 4.2,
  鸟啭间隔最小秒: 0.9,
  鸟啭间隔最大秒: 3.4,
  雨高频: 4800,
  空调赫兹: 60,
  荧光灯赫兹: 120,
  房间底噪增益: 0.12
});

export const 人群合成 = Object.freeze({
  循环秒: 10,
  同时声部: 5,
  句长最小秒: 0.6,
  句长最大秒: 1.8,
  基频最小: 95,
  基频最大: 190,
  音量: 0.3
});

export type 警笛声部 = '双音' | '三音';

export type 警笛参数 = Readonly<{
  声部: 警笛声部;
  低音赫兹: number;
  高音赫兹: number;
  第三音赫兹: number;
  扫频周期秒: number;
  循环秒: number;
  距离米: number;
}>;

export const 警笛参数表: Readonly<Record<警笛声部, 警笛参数>> = Object.freeze({
  双音: Object.freeze({ 声部: '双音', 低音赫兹: 720, 高音赫兹: 960, 第三音赫兹: 0, 扫频周期秒: 0.62, 循环秒: 2.48, 距离米: 320 }),
  三音: Object.freeze({ 声部: '三音', 低音赫兹: 640, 高音赫兹: 880, 第三音赫兹: 1120, 扫频周期秒: 0.48, 循环秒: 2.4, 距离米: 360 })
});

export const 警笛混音 = Object.freeze({
  星级上限: 5,
  每星音量: 0.18,
  基础音量: 0.12,
  参考米: 30,
  滚动衰减: 0.55,
  距离指数: 0.8,
  多普勒上限: 1.35,
  多普勒下限: 0.72,
  距离滤波下限赫兹: 420,
  距离滤波上限赫兹: 4200
});

export type 载具声型 = '轿车' | '跑车' | '卡车' | '摩托' | '船' | '直升机';

export type 载具声音参数 = Readonly<{
  怠速赫兹: number;
  上限赫兹: number;
  排气量: number;
  轮胎: number;
  质量: number;
}>;

export const 载具声音表: Readonly<Record<载具声型, 载具声音参数>> = Object.freeze({
  轿车: Object.freeze({ 怠速赫兹: 42, 上限赫兹: 168, 排气量: 0.5, 轮胎: 1, 质量: 1 }),
  跑车: Object.freeze({ 怠速赫兹: 55, 上限赫兹: 260, 排气量: 0.62, 轮胎: 1.1, 质量: 0.9 }),
  卡车: Object.freeze({ 怠速赫兹: 31, 上限赫兹: 118, 排气量: 0.78, 轮胎: 1.2, 质量: 1.4 }),
  摩托: Object.freeze({ 怠速赫兹: 68, 上限赫兹: 320, 排气量: 0.7, 轮胎: 0.8, 质量: 0.7 }),
  船: Object.freeze({ 怠速赫兹: 36, 上限赫兹: 140, 排气量: 0.55, 轮胎: 0, 质量: 1.2 }),
  直升机: Object.freeze({ 怠速赫兹: 22, 上限赫兹: 95, 排气量: 0.3, 轮胎: 0, 质量: 1.5 })
});

export const 载具混音 = Object.freeze({
  引擎环路秒: 2,
  最大并发: 8,
  近处距离米: 65,
  引擎优先级: 40,
  轮胎阈值: 0.18,
  喇叭秒: 0.42,
  刹车秒: 0.55,
  碰撞阈值: 3.2,
  水花阈值: 2.4
});

export type 电台流派 = '合成波' | '嘻哈' | '雷鬼' | '摇滚' | '爵士';

export type 电台定义 = Readonly<{
  id: string;
  台标键: string;
  流派: 电台流派;
  曲目键: readonly string[];
  速度: number;
  根音: number;
  种子: number;
  时长秒: number;
}>;

export const 电台表: readonly 电台定义[] = Object.freeze([
  Object.freeze({ id: 'langchao', 台标键: '电台.浪潮.台标', 流派: '合成波' as const, 曲目键: Object.freeze(['电台.浪潮.曲目.1', '电台.浪潮.曲目.2']), 速度: 102, 根音: 55, 种子: 4211, 时长秒: 16 }),
  Object.freeze({ id: 'muse', 台标键: '电台.暮色.台标', 流派: '嘻哈' as const, 曲目键: Object.freeze(['电台.暮色.曲目.1', '电台.暮色.曲目.2']), 速度: 88, 根音: 49, 种子: 9277, 时长秒: 16 }),
  Object.freeze({ id: 'huohua', 台标键: '电台.火花.台标', 流派: '雷鬼' as const, 曲目键: Object.freeze(['电台.火花.曲目.1', '电台.火花.曲目.2']), 速度: 96, 根音: 62, 种子: 1531, 时长秒: 16 }),
  Object.freeze({ id: 'gonglu', 台标键: '电台.公路.台标', 流派: '摇滚' as const, 曲目键: Object.freeze(['电台.公路.曲目.1', '电台.公路.曲目.2']), 速度: 126, 根音: 58, 种子: 6607, 时长秒: 16 }),
  Object.freeze({ id: 'wuye', 台标键: '电台.午夜.台标', 流派: '爵士' as const, 曲目键: Object.freeze(['电台.午夜.曲目.1', '电台.午夜.曲目.2']), 速度: 76, 根音: 52, 种子: 3331, 时长秒: 16 })
]);

export const 电台混音 = Object.freeze({
  切换噪声秒: 0.28,
  切换静音秒: 0.08,
  淡入秒: 0.35,
  曲间间隔秒: 1.2,
  dj句秒: 1.6,
  音乐优先级: 10,
  音量: 0.5
});

export const 音乐合成 = Object.freeze({
  小节数: 8,
  拍号: 4,
  鼓音量: 0.55,
  贝斯音量: 0.42,
  和弦音量: 0.22,
  主旋律音量: 0.26,
  软削波: 1.6
});

export const 共振峰元音表 = Object.freeze({
  a: Object.freeze({ 第一: 800, 第二: 1200, 第三: 2600, 第一带宽: 90, 第二带宽: 110, 第三带宽: 160 }),
  e: Object.freeze({ 第一: 480, 第二: 1900, 第三: 2700, 第一带宽: 80, 第二带宽: 100, 第三带宽: 150 }),
  i: Object.freeze({ 第一: 300, 第二: 2300, 第三: 3000, 第一带宽: 70, 第二带宽: 110, 第三带宽: 160 }),
  o: Object.freeze({ 第一: 520, 第二: 860, 第三: 2500, 第一带宽: 90, 第二带宽: 105, 第三带宽: 150 }),
  u: Object.freeze({ 第一: 340, 第二: 760, 第三: 2400, 第一带宽: 80, 第二带宽: 100, 第三带宽: 150 }),
  m: Object.freeze({ 第一: 260, 第二: 1050, 第三: 2300, 第一带宽: 120, 第二带宽: 150, 第三带宽: 200 })
});

export type 元音键 = keyof typeof 共振峰元音表;

export const 共振峰合成 = Object.freeze({
  基频下限: 85,
  基频上限: 240,
  颤动赫兹: 5.2,
  颤动深度: 0.018,
  气声: 0.06,
  音素最短秒: 0.055,
  音素最长秒: 0.16,
  共振增益: 1.4
});

export const 声部上限表: Readonly<Record<string, number>> = Object.freeze({
  脚步: 6,
  枪声: 6,
  命中: 8,
  事件: 8,
  人声: 5,
  警笛: 3,
  载具: 8,
  环境: 2,
  音乐: 2
});

export const 声部优先级表: Readonly<Record<string, number>> = Object.freeze({
  脚步: 20,
  枪声: 60,
  命中: 50,
  事件: 35,
  人声: 30,
  警笛: 55,
  载具: 40,
  环境: 5,
  音乐: 10
});

export const 性能预算 = Object.freeze({
  单次脚步毫秒: 0.35,
  单次枪声毫秒: 0.6,
  环境循环毫秒: 45,
  音乐循环毫秒: 180,
  每帧上限毫秒: 1.2,
  无源休眠秒: 0.5
});

export const 脚步步幅米 = 0.74;
export const 脚步最小速度 = 0.35;
export const 落地判定高度 = 0.32;
export const 混响交叉秒 = 0.5;
export const 环境交叉秒 = 1.8;
export const 环境底噪增益 = 0.5;
export const 人群底噪增益 = 0.4;
export const 环境优先级 = 5;
export const 脚步混响发送 = 0.55;
export const 枪声混响发送 = 0.85;
export const 人声混响发送 = 0.7;
export const 载具混响发送 = 0.35;
export const 警笛混响发送 = 0.6;
export const 音符监听上限 = 84;

export const 载具声型映射: Readonly<Record<string, 载具声型>> = Object.freeze({
  sedan: '轿车',
  suv: '轿车',
  taxi: '轿车',
  sports: '跑车',
  muscle: '跑车',
  truck: '卡车',
  bus: '卡车',
  van: '卡车',
  motorcycle: '摩托',
  bike: '摩托',
  boat: '船',
  helicopter: '直升机'
});

export const 载具默认声型: 载具声型 = '轿车';

export const 道路查询半径米 = 30;
export const 默认人行道宽米 = 5;
export const 水下滤波赫兹 = 820;
export const 空气滤波赫兹 = 20000;
