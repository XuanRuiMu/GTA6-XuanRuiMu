export type 输入设备 = '键鼠' | '手柄' | '触屏';

export type 动作类别 = '按住' | '边沿';

export type 动作元数据 = Readonly<{
  动作: string;
  名称键: string;
  分组: string;
  上下文: readonly string[];
  优先级: number;
  类别: 动作类别;
  接入: boolean;
  软键?: boolean;
  缩放方向?: number;
}>;

export type 键位方案 = Record<string, string[]>;

export type 方案冲突 = { 键: string; 动作: string; 冲突动作: string };

export type 绑定失败原因 = '未知动作' | '无效按键' | '保留键' | '冲突' | '重复' | '未绑定' | '解析失败';

export type 改绑结果 = { 成功: boolean; 方案: 键位方案; 冲突动作: string | null; 原因: 绑定失败原因 | null };

export const 输入方案版本 = 3;
export const 键鼠方案存储键 = 'leonida.input.scheme';
export const 触屏方案存储键 = 'leonida.input.touch-scheme';

export const 瞄准模式列表 = Object.freeze(['按住', '切换'] as const);
export type 瞄准模式 = (typeof 瞄准模式列表)[number];

export const 瞄准按钮语义列表 = Object.freeze(['点击切换', '长按按住', '混合'] as const);
export type 瞄准按钮语义 = (typeof 瞄准按钮语义列表)[number];

function 冻结动作(项: 动作元数据): 动作元数据 {
  return Object.freeze({ ...项, 上下文: Object.freeze([...项.上下文]) });
}

export const 动作元数据表: readonly 动作元数据[] = Object.freeze([
  冻结动作({ 动作: '前进', 名称键: '设置.动作.前进', 分组: '移动', 上下文: ['世界', '载具', '潜水', '游泳', '跳伞'], 优先级: 0, 类别: '按住', 接入: true }),
  冻结动作({ 动作: '后退', 名称键: '设置.动作.后退', 分组: '移动', 上下文: ['世界', '载具', '潜水', '游泳', '跳伞'], 优先级: 0, 类别: '按住', 接入: true }),
  冻结动作({ 动作: '左移', 名称键: '设置.动作.左移', 分组: '移动', 上下文: ['世界', '载具', '潜水', '游泳', '跳伞'], 优先级: 0, 类别: '按住', 接入: true }),
  冻结动作({ 动作: '右移', 名称键: '设置.动作.右移', 分组: '移动', 上下文: ['世界', '载具', '潜水', '游泳', '跳伞'], 优先级: 0, 类别: '按住', 接入: true }),
  冻结动作({ 动作: '左转', 名称键: '设置.动作.左转', 分组: '移动', 上下文: ['世界', '载具'], 优先级: 0, 类别: '按住', 接入: true }),
  冻结动作({ 动作: '右转', 名称键: '设置.动作.右转', 分组: '移动', 上下文: ['世界', '载具'], 优先级: 0, 类别: '按住', 接入: true }),
  冻结动作({ 动作: '跳跃', 名称键: '设置.动作.跳跃', 分组: '移动', 上下文: ['世界', '载具', '游泳'], 优先级: 0, 类别: '按住', 接入: true }),
  冻结动作({ 动作: '潜行', 名称键: '设置.动作.潜行', 分组: '移动', 上下文: ['世界'], 优先级: 0, 类别: '按住', 接入: true }),
  冻结动作({ 动作: '冲刺', 名称键: '设置.动作.冲刺', 分组: '移动', 上下文: ['世界'], 优先级: 0, 类别: '按住', 接入: true }),
  冻结动作({ 动作: '下降', 名称键: '设置.动作.下降', 分组: '移动', 上下文: ['载具', '游泳'], 优先级: 0, 类别: '按住', 接入: true }),
  冻结动作({ 动作: '下潜', 名称键: '设置.动作.下潜', 分组: '移动', 上下文: ['潜水'], 优先级: 20, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '上浮', 名称键: '设置.动作.上浮', 分组: '移动', 上下文: ['潜水'], 优先级: 20, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '攻击', 名称键: '设置.动作.攻击', 分组: '战斗', 上下文: ['世界', '载具'], 优先级: 0, 类别: '按住', 接入: true }),
  冻结动作({ 动作: '瞄准', 名称键: '设置.动作.瞄准', 分组: '战斗', 上下文: ['战斗'], 优先级: 10, 类别: '按住', 接入: true }),
  冻结动作({ 动作: '装填', 名称键: '设置.动作.装填', 分组: '战斗', 上下文: ['世界', '载具'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '扶正', 名称键: '设置.动作.扶正', 分组: '战斗', 上下文: ['载具'], 优先级: 20, 类别: '按住', 接入: true }),
  冻结动作({ 动作: '转向灯左', 名称键: '设置.动作.转向灯左', 分组: '载具', 上下文: ['载具'], 优先级: 12, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '转向灯右', 名称键: '设置.动作.转向灯右', 分组: '载具', 上下文: ['载具'], 优先级: 12, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '双闪', 名称键: '设置.动作.双闪', 分组: '载具', 上下文: ['载具'], 优先级: 12, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '格挡', 名称键: '设置.动作.格挡', 分组: '战斗', 上下文: ['战斗', '世界'], 优先级: 5, 类别: '按住', 接入: true }),
  冻结动作({ 动作: '闪避', 名称键: '设置.动作.闪避', 分组: '战斗', 上下文: ['战斗', '世界'], 优先级: 5, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '擒拿', 名称键: '设置.动作.擒拿', 分组: '战斗', 上下文: ['战斗'], 优先级: 6, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '挣脱', 名称键: '设置.动作.挣脱', 分组: '战斗', 上下文: ['战斗'], 优先级: 7, 类别: '按住', 接入: true }),
  冻结动作({ 动作: '处决', 名称键: '设置.动作.处决', 分组: '战斗', 上下文: ['战斗'], 优先级: 8, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '交互', 名称键: '设置.动作.交互', 分组: '世界', 上下文: ['世界', '载具'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '战斗交互', 名称键: '设置.动作.战斗交互', 分组: '世界', 上下文: ['战斗'], 优先级: 1, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '上车', 名称键: '设置.动作.上车', 分组: '世界', 上下文: ['世界', '载具'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '事件介入', 名称键: '设置.动作.事件介入', 分组: '世界', 上下文: ['世界'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '背包', 名称键: '设置.动作.背包', 分组: '世界', 上下文: ['世界', '界面'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '事件报警', 名称键: '设置.动作.事件报警', 分组: '世界', 上下文: ['世界'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '手机', 名称键: '设置.动作.手机', 分组: '世界', 上下文: ['世界'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '衣柜', 名称键: '设置.动作.衣柜', 分组: '世界', 上下文: ['世界'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '武器轮盘', 名称键: '设置.动作.武器轮盘', 分组: '世界', 上下文: ['世界', '载具'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '双持', 名称键: '设置.动作.双持', 分组: '世界', 上下文: ['世界'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '换手', 名称键: '设置.动作.换手', 分组: '世界', 上下文: ['双持'], 优先级: 30, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '组队', 名称键: '设置.动作.组队', 分组: '世界', 上下文: ['世界'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '切换主角', 名称键: '设置.动作.切换主角', 分组: '世界', 上下文: ['世界', '载具'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '情境锁定', 名称键: '设置.动作.情境锁定', 分组: '情境', 上下文: ['世界'], 优先级: 0, 类别: '按住', 接入: true }),
  冻结动作({ 动作: '情境平静', 名称键: '设置.动作.情境平静', 分组: '情境', 上下文: ['情境'], 优先级: 10, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '情境敌对', 名称键: '设置.动作.情境敌对', 分组: '情境', 上下文: ['情境'], 优先级: 10, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '情境额外', 名称键: '设置.动作.情境额外', 分组: '情境', 上下文: ['情境'], 优先级: 10, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '开伞', 名称键: '设置.动作.开伞', 分组: '世界', 上下文: ['跳伞', '载具'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '地图', 名称键: '设置.动作.地图', 分组: '世界', 上下文: ['世界', '界面'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '暂停', 名称键: '设置.动作.暂停', 分组: '世界', 上下文: ['世界', '界面'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '后备箱', 名称键: '设置.动作.后备箱', 分组: '世界', 上下文: ['世界', '载具'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '切肩位', 名称键: '设置.动作.切肩位', 分组: '世界', 上下文: ['世界', '载具'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '召回目标', 名称键: '设置.动作.召回目标', 分组: '世界', 上下文: ['世界'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '挑战面板', 名称键: '设置.动作.挑战面板', 分组: '世界', 上下文: ['世界'], 优先级: 20, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '成就面板', 名称键: '设置.动作.成就面板', 分组: '世界', 上下文: ['世界'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '电台', 名称键: '设置.动作.电台', 分组: '世界', 上下文: ['载具'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '电台上一台', 名称键: '设置.动作.电台上一台', 分组: '世界', 上下文: ['载具'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '电台下一台', 名称键: '设置.动作.电台下一台', 分组: '世界', 上下文: ['载具'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '玩法提交', 名称键: '设置.动作.玩法提交', 分组: '玩法', 上下文: ['玩法'], 优先级: 20, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '玩法结算', 名称键: '设置.动作.玩法结算', 分组: '玩法', 上下文: ['玩法'], 优先级: 20, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '玩法放弃', 名称键: '设置.动作.玩法放弃', 分组: '玩法', 上下文: ['玩法'], 优先级: 20, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '控场', 名称键: '设置.动作.控场', 分组: '玩法', 上下文: ['抢劫'], 优先级: 30, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '出入水', 名称键: '设置.动作.出入水', 分组: '玩法', 上下文: ['潜水'], 优先级: 20, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '蓄力', 名称键: '设置.动作.蓄力', 分组: '玩法', 上下文: ['篮球'], 优先级: 30, 类别: '按住', 接入: true }),
  冻结动作({ 动作: '确认', 名称键: '设置.动作.确认', 分组: '界面', 上下文: ['界面', '手机'], 优先级: 30, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '返回', 名称键: '设置.动作.返回', 分组: '界面', 上下文: ['界面', '手机'], 优先级: 20, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '快捷栏1', 名称键: '设置.动作.快捷栏1', 分组: '快捷栏', 上下文: ['世界', '载具'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '快捷栏2', 名称键: '设置.动作.快捷栏2', 分组: '快捷栏', 上下文: ['世界', '载具'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '快捷栏3', 名称键: '设置.动作.快捷栏3', 分组: '快捷栏', 上下文: ['世界', '载具'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '快捷栏4', 名称键: '设置.动作.快捷栏4', 分组: '快捷栏', 上下文: ['世界', '载具'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '快捷栏5', 名称键: '设置.动作.快捷栏5', 分组: '快捷栏', 上下文: ['世界', '载具'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '快捷栏6', 名称键: '设置.动作.快捷栏6', 分组: '快捷栏', 上下文: ['世界', '载具'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '快捷栏7', 名称键: '设置.动作.快捷栏7', 分组: '快捷栏', 上下文: ['世界', '载具'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '快捷栏8', 名称键: '设置.动作.快捷栏8', 分组: '快捷栏', 上下文: ['世界', '载具'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '快捷栏9', 名称键: '设置.动作.快捷栏9', 分组: '快捷栏', 上下文: ['世界', '载具'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '镜头拉近', 名称键: '设置.动作.镜头拉近', 分组: '视角', 上下文: ['世界', '载具'], 优先级: 0, 类别: '边沿', 接入: true, 缩放方向: -1 }),
  冻结动作({ 动作: '镜头拉远', 名称键: '设置.动作.镜头拉远', 分组: '视角', 上下文: ['世界', '载具'], 优先级: 0, 类别: '边沿', 接入: true, 缩放方向: 1 }),
  冻结动作({ 动作: '切相机', 名称键: '设置.动作.切相机', 分组: '视角', 上下文: ['世界'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '相机跟随', 名称键: '设置.动作.相机跟随', 分组: '视角', 上下文: ['世界'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '相机动作', 名称键: '设置.动作.相机动作', 分组: '视角', 上下文: ['世界'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '相机第一人称', 名称键: '设置.动作.相机第一人称', 分组: '视角', 上下文: ['世界'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '相机塔楼大道', 名称键: '设置.动作.相机塔楼大道', 分组: '视角', 上下文: ['世界'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '相机光明广场', 名称键: '设置.动作.相机光明广场', 分组: '视角', 上下文: ['世界'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '相机中央车站', 名称键: '设置.动作.相机中央车站', 分组: '视角', 上下文: ['世界'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '纯净视图', 名称键: '设置.动作.纯净视图', 分组: '视角', 上下文: ['世界'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '声音开关', 名称键: '设置.动作.声音开关', 分组: '世界', 上下文: ['世界'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '喇叭', 名称键: '设置.动作.喇叭', 分组: '世界', 上下文: ['世界'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '切模式人', 名称键: '设置.动作.切模式人', 分组: '模式', 上下文: ['世界'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '切模式车', 名称键: '设置.动作.切模式车', 分组: '模式', 上下文: ['世界'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '切模式自行车', 名称键: '设置.动作.切模式自行车', 分组: '模式', 上下文: ['世界'], 优先级: 0, 类别: '边沿', 接入: true }),
  冻结动作({ 动作: '切模式直升机', 名称键: '设置.动作.切模式直升机', 分组: '模式', 上下文: ['世界'], 优先级: 0, 类别: '边沿', 接入: true })
]);

export const 动作列表: readonly string[] = Object.freeze(动作元数据表.map((项) => 项.动作));

const 动作索引 = new Map(动作元数据表.map((项) => [项.动作, 项]));

export function 取动作元数据(动作: string): 动作元数据 | null {
  return 动作索引.get(动作) ?? null;
}

export function 存在动作(动作: string): boolean {
  return 动作索引.has(动作);
}

export const 交互动作列表: readonly string[] = Object.freeze(['交互', '战斗交互']);

export function 是交互动作(动作: unknown): boolean {
  return typeof 动作 === 'string' && 交互动作列表.includes(动作);
}

export const 世界动词动作列表: readonly string[] = Object.freeze(['交互', '战斗交互', '上车']);

export function 是世界动词(动作: unknown): boolean {
  return typeof 动作 === 'string' && 世界动词动作列表.includes(动作);
}

export function 交互动作(上下文: ReadonlySet<string> | readonly string[]): string {
  const 集 = 上下文 instanceof Set ? 上下文 : new Set(上下文);
  return 集.has('战斗') ? '战斗交互' : '交互';
}

export const 可改键动作列表: readonly string[] = Object.freeze(动作元数据表.filter((项) => 项.接入).map((项) => 项.动作));

export const 快捷栏动作列表: readonly string[] = Object.freeze(动作元数据表.filter((项) => 项.分组 === '快捷栏').map((项) => 项.动作));

export function 快捷栏序号(动作: string): number {
  const 索引 = 快捷栏动作列表.indexOf(动作);
  return 索引 < 0 ? 0 : 索引 + 1;
}

export const 默认键鼠绑定: Readonly<Record<string, readonly string[]>> = Object.freeze({
  前进: ['KeyW', 'ArrowUp'],
  后退: ['KeyS', 'ArrowDown'],
  左移: ['KeyQ'],
  右移: ['KeyE'],
  左转: ['KeyA', 'ArrowLeft'],
  右转: ['KeyD', 'ArrowRight'],
  跳跃: ['Space'],
  潜行: ['ShiftLeft', 'ShiftRight'],
  冲刺: ['ControlLeft', 'ControlRight'],
  下降: ['KeyC'],
  下潜: ['KeyR'],
  上浮: ['KeyX'],
  攻击: ['Mouse0'],
  瞄准: ['Mouse2'],
  装填: ['KeyR'],
  扶正: ['KeyR'],
  转向灯左: ['Comma'],
  转向灯右: ['Period'],
  双闪: ['Slash'],
  格挡: ['Mouse5'],
  闪避: ['Mouse1'],
  擒拿: ['KeyL'],
  挣脱: ['KeyR'],
  处决: ['KeyE'],
  交互: ['Mouse2'],
  战斗交互: ['KeyF'],
  上车: ['KeyF'],
  事件介入: ['KeyY'],
  背包: ['KeyI'],
  事件报警: ['Home'],
  手机: ['KeyP'],
  衣柜: ['Digit0'],
  武器轮盘: ['Tab'],
  双持: ['KeyG'],
  换手: ['KeyJ'],
  组队: ['KeyT'],
  切换主角: ['Minus'],
  情境锁定: ['Semicolon'],
  情境平静: ['Comma'],
  情境敌对: ['Period'],
  情境额外: ['Slash'],
  开伞: ['KeyX'],
  地图: ['KeyM'],
  暂停: ['Escape'],
  后备箱: ['KeyK'],
  切肩位: ['KeyZ'],
  召回目标: ['KeyO'],
  挑战面板: ['KeyJ'],
  成就面板: ['Backquote'],
  电台: ['KeyU'],
  电台上一台: ['BracketLeft'],
  电台下一台: ['BracketRight'],
  玩法提交: ['Space'],
  玩法结算: ['KeyF'],
  玩法放弃: ['KeyQ'],
  控场: ['KeyF'],
  出入水: ['KeyF'],
  蓄力: ['Space', 'KeyE'],
  确认: ['Enter', 'NumpadEnter', 'Space'],
  返回: ['KeyK', 'Backspace'],
  快捷栏1: ['Digit1'],
  快捷栏2: ['Digit2'],
  快捷栏3: ['Digit3'],
  快捷栏4: ['Digit4'],
  快捷栏5: ['Digit5'],
  快捷栏6: ['Digit6'],
  快捷栏7: ['Digit7'],
  快捷栏8: ['Digit8'],
  快捷栏9: ['Digit9'],
  镜头拉近: ['WheelUp'],
  镜头拉远: ['WheelDown'],
  切相机: ['KeyV'],
  相机跟随: ['F6'],
  相机动作: ['F7'],
  相机第一人称: ['F8'],
  相机塔楼大道: ['F9'],
  相机光明广场: ['F10'],
  相机中央车站: ['F11'],
  纯净视图: ['KeyH'],
  声音开关: ['KeyN'],
  喇叭: ['KeyB'],
  切模式人: ['F1'],
  切模式车: ['F2'],
  切模式自行车: ['F3'],
  切模式直升机: ['F4']
});

export const 载具转向别名表: Readonly<Record<string, string>> = Object.freeze({
  左移: '左转',
  右移: '右转'
});

export const 保留键表: readonly string[] = Object.freeze([
  'F5',
  'F12',
  'PrintScreen',
  'BrowserBack',
  'BrowserForward',
  'BrowserRefresh',
  'BrowserStop',
  'BrowserSearch',
  'BrowserFavorites',
  'BrowserHome'
]);

const 保留键集 = new Set(保留键表);

export function 是保留键(码: unknown): boolean {
  return typeof 码 === 'string' && 保留键集.has(码);
}

export function 是可用键码(码: unknown): boolean {
  if (typeof 码 !== 'string' || 码.length === 0 || 码.length > 24) return false;
  if (码.startsWith('Mouse')) return /^Mouse\d$/.test(码);
  return /^[A-Za-z][A-Za-z0-9]*$/.test(码);
}

function 取键列表(值: unknown): string[] {
  if (Array.isArray(值)) return 值.filter((项): 项 is string => typeof 项 === 'string');
  if (typeof 值 === 'string' && 值.length > 0) return [值];
  return [];
}

export const 世界基线上下文 = '世界';

export type 运行时状态 = ReadonlySet<string>;

let 标签序缓存: readonly string[] | null = null;
let 标签位缓存: ReadonlyMap<string, number> | null = null;
let 运行时状态缓存: readonly 运行时状态[] | null = null;

export function 运行时标签(): readonly string[] {
  if (标签序缓存) return 标签序缓存;
  const 标签 = new Set<string>([世界基线上下文]);
  for (const 项 of 动作元数据表) for (const 名 of 项.上下文) 标签.add(名);
  标签序缓存 = Object.freeze([...标签]);
  标签位缓存 = new Map(标签序缓存.map((名, 位) => [名, 位]));
  return 标签序缓存;
}

export function 上下文掩码(上下文: readonly string[]): number {
  运行时标签();
  let 码 = 0;
  for (const 名 of 上下文) {
    const 位 = 标签位缓存?.get(名) ?? -1;
    if (位 >= 0) 码 |= 1 << 位;
  }
  return 码;
}

function 置位数(码: number): number {
  let 数 = 0;
  let 余 = 码;
  while (余 !== 0) {
    余 &= 余 - 1;
    数 += 1;
  }
  return 数;
}

export function 运行时状态总数(): number {
  return 1 << (运行时标签().length - 1);
}

export function 运行时状态集(): readonly 运行时状态[] {
  if (运行时状态缓存) return 运行时状态缓存;
  const 标签 = 运行时标签();
  const 状态: 运行时状态[] = [];
  for (let 掩码 = 0; 掩码 < 运行时状态总数(); 掩码 += 1) {
    const 集 = new Set<string>([世界基线上下文]);
    for (let 位 = 1; 位 < 标签.length; 位 += 1) if ((掩码 & (1 << (位 - 1))) !== 0) 集.add(标签[位]);
    状态.push(集 as 运行时状态);
  }
  运行时状态缓存 = Object.freeze(状态);
  return 运行时状态缓存;
}

export function 元在状态可用(元: 动作元数据, 状态: 运行时状态): boolean {
  return 元.上下文.some((名) => 状态.has(名));
}

function 不可用状态数(码: number): number {
  if ((码 & 1) !== 0) return 0;
  return 1 << (运行时标签().length - 1 - 置位数(码));
}

export function 上下文可共存(甲: readonly string[], 乙: readonly string[]): boolean {
  return 上下文掩码(甲) !== 0 && 上下文掩码(乙) !== 0;
}

export type 遮蔽统计 = { 低可用状态数: number; 被遮蔽状态数: number; 下层可赢状态数: number; 总遮蔽: boolean };

export function 遮蔽统计(高: 动作元数据, 低: 动作元数据): 遮蔽统计 {
  const 高码 = 上下文掩码(高.上下文);
  const 低码 = 上下文掩码(低.上下文);
  const 总数 = 运行时状态总数();
  const 低可用 = 总数 - 不可用状态数(低码);
  const 同时可用 = 总数 - 不可用状态数(高码) - 不可用状态数(低码) + 不可用状态数(高码 | 低码);
  const 被遮蔽 = Math.max(0, Math.min(低可用, 同时可用));
  return {
    低可用状态数: 低可用,
    被遮蔽状态数: 被遮蔽,
    下层可赢状态数: 低可用 - 被遮蔽,
    总遮蔽: 低可用 > 0 && 被遮蔽 === 低可用
  };
}

function 上下文相同(甲: readonly string[], 乙: readonly string[]): boolean {
  if (甲.length !== 乙.length) return false;
  return 甲.every((名) => 乙.includes(名));
}

export function 是否绑定冲突(甲动作: string, 甲键: string, 乙动作: string, 乙键: string): boolean {
  if (甲动作 === 乙动作) return false;
  if (甲键 !== 乙键) return false;
  const 甲 = 取动作元数据(甲动作);
  const 乙 = 取动作元数据(乙动作);
  if (!甲 || !乙) return false;
  if (!上下文可共存(甲.上下文, 乙.上下文)) return false;
  if ((甲.软键 === true) !== (乙.软键 === true)) {
    const 软 = 甲.软键 === true ? 甲 : 乙;
    const 硬 = 甲.软键 === true ? 乙 : 甲;
    return !(硬.类别 === '边沿' || 硬.优先级 > 软.优先级);
  }
  if (甲.优先级 === 乙.优先级) {
    if (上下文相同(甲.上下文, 乙.上下文)) return true;
    const 甲序 = 动作列表.indexOf(甲.动作);
    const 乙序 = 动作列表.indexOf(乙.动作);
    const 先 = 甲序 <= 乙序 ? 甲 : 乙;
    const 后 = 甲序 <= 乙序 ? 乙 : 甲;
    return 遮蔽统计(先, 后).总遮蔽;
  }
  const 高 = 甲.优先级 > 乙.优先级 ? 甲 : 乙;
  const 低 = 甲.优先级 > 乙.优先级 ? 乙 : 甲;
  return 遮蔽统计(高, 低).总遮蔽;
}

export function 解析优先(甲: 动作元数据, 乙: 动作元数据): number {
  if (甲.优先级 !== 乙.优先级) return 乙.优先级 - 甲.优先级;
  return 动作列表.indexOf(甲.动作) - 动作列表.indexOf(乙.动作);
}

export function 最佳动作<T extends 动作元数据>(候选: readonly T[]): T | null {
  let 最佳: T | null = null;
  for (const 项 of 候选) if (!最佳 || 解析优先(项, 最佳) < 0) 最佳 = 项;
  return 最佳;
}

export type 同键分层项 = {
  键: string;
  上层动作: string;
  下层动作: string;
  低可用状态数: number;
  被遮蔽状态数: number;
  下层可赢状态数: number;
};

export function 取同键分层(方案: Record<string, unknown>): 同键分层项[] {
  const 列表: 同键分层项[] = [];
  const 键表 = new Map<string, string[]>();
  for (const 动作 of 动作列表) {
    for (const 码 of 取键列表(方案[动作])) {
      const 已有 = 键表.get(码) ?? [];
      已有.push(动作);
      键表.set(码, 已有);
    }
  }
  for (const [码, 动作们] of 键表) {
    if (动作们.length < 2) continue;
    for (let 甲 = 0; 甲 < 动作们.length; 甲 += 1) {
      for (let 乙 = 甲 + 1; 乙 < 动作们.length; 乙 += 1) {
        const 左 = 取动作元数据(动作们[甲]);
        const 右 = 取动作元数据(动作们[乙]);
        if (!左 || !右 || 左.优先级 === 右.优先级) continue;
        const 高 = 左.优先级 > 右.优先级 ? 左 : 右;
        const 低 = 左.优先级 > 右.优先级 ? 右 : 左;
        const 统计 = 遮蔽统计(高, 低);
        if (统计.总遮蔽 || 统计.下层可赢状态数 === 0) continue;
        列表.push({
          键: 码,
          上层动作: 高.动作,
          下层动作: 低.动作,
          低可用状态数: 统计.低可用状态数,
          被遮蔽状态数: 统计.被遮蔽状态数,
          下层可赢状态数: 统计.下层可赢状态数
        });
      }
    }
  }
  return 列表;
}

export function 检测方案冲突(方案: Record<string, unknown>): 方案冲突[] {
  const 列表: 方案冲突[] = [];
  const 键表 = new Map<string, string[]>();
  for (const 动作 of 动作列表) {
    for (const 码 of 取键列表(方案[动作])) {
      const 已有 = 键表.get(码) ?? [];
      已有.push(动作);
      键表.set(码, 已有);
    }
  }
  for (const [码, 动作们] of 键表) {
    if (动作们.length < 2) continue;
    for (let 甲 = 0; 甲 < 动作们.length; 甲 += 1) {
      for (let 乙 = 甲 + 1; 乙 < 动作们.length; 乙 += 1) {
        if (是否绑定冲突(动作们[甲], 码, 动作们[乙], 码)) 列表.push({ 键: 码, 动作: 动作们[甲], 冲突动作: 动作们[乙] });
      }
    }
  }
  return 列表;
}

export const 核心按键表: readonly Readonly<{ 动作: string; 键: string }>[] = Object.freeze([
  Object.freeze({ 动作: '切换主角', 键: 'Minus' })
]);

export function 保障核心绑定(方案: 键位方案): 键位方案 {
  const 结果: 键位方案 = {};
  for (const 动作 of 动作列表) 结果[动作] = [...(方案[动作] ?? [])];
  for (const 核心 of 核心按键表) {
    const 核心元 = 取动作元数据(核心.动作);
    if (!核心元) continue;
    const 现有 = 结果[核心.动作] ?? [];
    if (现有.includes(核心.键)) continue;
    for (const 其他动作 of 动作列表) {
      if (其他动作 === 核心.动作) continue;
      const 其他键 = 结果[其他动作] ?? [];
      const 位置 = 其他键.indexOf(核心.键);
      if (位置 < 0) continue;
      const 其他元 = 取动作元数据(其他动作);
      if (!其他元 || 其他元.优先级 > 核心元.优先级) continue;
      其他键.splice(位置, 1);
      if (其他键.length > 0) continue;
      const 回退 = (默认键鼠绑定[其他动作] ?? []).find((码) => 码 !== 核心.键 && 是可用键码(码) && !是保留键(码));
      if (回退) 其他键.push(回退);
    }
    结果[核心.动作] = [核心.键, ...现有.filter((码) => 码 !== 核心.键)];
  }
  return 结果;
}

export function 归一化方案(原始: unknown): 键位方案 {
  const 来源 = 原始 && typeof 原始 === 'object' && !Array.isArray(原始) ? 原始 as Record<string, unknown> : {};
  const 表 = 来源.方案 && typeof 来源.方案 === 'object' && !Array.isArray(来源.方案) ? 来源.方案 as Record<string, unknown> : 来源;
  const 结果: 键位方案 = {};
  const 占用 = new Map<string, string>();
  for (const 动作 of 动作列表) {
    const 候选 = 取键列表(表[动作]);
    const 允许 = (码: string): boolean => !占用.has(码) || !是否绑定冲突(动作, 码, 占用.get(码) as string, 码);
    const 采用: string[] = [];
    for (const 码 of 候选) {
      if (!是可用键码(码) || 是保留键(码) || 采用.includes(码) || !允许(码)) continue;
      采用.push(码);
    }
    if (采用.length === 0) {
      for (const 码 of 默认键鼠绑定[动作] ?? []) {
        if (!是可用键码(码) || 是保留键(码) || 采用.includes(码) || !允许(码)) continue;
        采用.push(码);
      }
    }
    for (const 码 of 采用) 占用.set(码, 动作);
    结果[动作] = 采用;
  }
  return 保障核心绑定(结果);
}

export function 默认方案(): 键位方案 {
  return 归一化方案(默认键鼠绑定);
}

export function 重置默认方案(): 键位方案 {
  return 默认方案();
}

export function 尝试改绑(方案: Record<string, unknown>, 动作: string, 键组: unknown): 改绑结果 {
  const 当前 = 归一化方案(方案);
  if (!取动作元数据(动作)) return { 成功: false, 方案: 当前, 冲突动作: null, 原因: '未知动作' };
  const 候选 = [...new Set(取键列表(键组))];
  if (候选.length === 0 || 候选.some((码) => !是可用键码(码))) return { 成功: false, 方案: 当前, 冲突动作: null, 原因: '无效按键' };
  if (候选.some(是保留键)) return { 成功: false, 方案: 当前, 冲突动作: null, 原因: '保留键' };
  for (const 码 of 候选) {
    for (const 其他 of 动作列表) {
      if (其他 === 动作) continue;
      if (!(当前[其他] ?? []).includes(码)) continue;
      if (是否绑定冲突(动作, 码, 其他, 码)) return { 成功: false, 方案: 当前, 冲突动作: 其他, 原因: '冲突' };
    }
  }
  const 归一 = 归一化方案({ ...当前, [动作]: 候选 });
  if (归一[动作].length !== 候选.length || 归一[动作].some((码, 索引) => 码 !== 候选[索引])) {
    const 占用者 = 动作列表.find((其他) => 其他 !== 动作 && (归一[其他] ?? []).some((码) => 候选.includes(码)));
    return { 成功: false, 方案: 当前, 冲突动作: 占用者 ?? null, 原因: '冲突' };
  }
  return { 成功: true, 方案: 归一, 冲突动作: null, 原因: null };
}

export function 追加绑定(方案: Record<string, unknown>, 动作: string, 键码: unknown): 改绑结果 {
  const 当前 = 归一化方案(方案);
  if (!取动作元数据(动作)) return { 成功: false, 方案: 当前, 冲突动作: null, 原因: '未知动作' };
  if (!是可用键码(键码)) return { 成功: false, 方案: 当前, 冲突动作: null, 原因: '无效按键' };
  const 码 = 键码 as string;
  if (是保留键(码)) return { 成功: false, 方案: 当前, 冲突动作: null, 原因: '保留键' };
  if ((当前[动作] ?? []).includes(码)) return { 成功: false, 方案: 当前, 冲突动作: 动作, 原因: '重复' };
  for (const 其他 of 动作列表) {
    if (其他 === 动作) continue;
    if (!(当前[其他] ?? []).includes(码)) continue;
    if (是否绑定冲突(动作, 码, 其他, 码)) return { 成功: false, 方案: 当前, 冲突动作: 其他, 原因: '冲突' };
  }
  const 归一 = 归一化方案({ ...当前, [动作]: [...(当前[动作] ?? []), 码] });
  if (!归一[动作].includes(码)) return { 成功: false, 方案: 当前, 冲突动作: null, 原因: '冲突' };
  return { 成功: true, 方案: 归一, 冲突动作: null, 原因: null };
}

export function 解除绑定(方案: Record<string, unknown>, 动作: string, 键码: unknown): 改绑结果 {
  const 当前 = 归一化方案(方案);
  if (!取动作元数据(动作)) return { 成功: false, 方案: 当前, 冲突动作: null, 原因: '未知动作' };
  if (typeof 键码 !== 'string' || !(当前[动作] ?? []).includes(键码)) return { 成功: false, 方案: 当前, 冲突动作: null, 原因: '未绑定' };
  const 下一个: 键位方案 = { ...当前, [动作]: (当前[动作] ?? []).filter((码) => 码 !== 键码) };
  return { 成功: true, 方案: 下一个, 冲突动作: null, 原因: null };
}

export function 导出方案(方案: Record<string, unknown>): string {
  return JSON.stringify({ 版本: 输入方案版本, 方案: 归一化方案(方案) });
}

export function 导入方案(文本: unknown): 改绑结果 {
  if (typeof 文本 !== 'string' || 文本.trim().length === 0) return { 成功: false, 方案: 默认方案(), 冲突动作: null, 原因: '解析失败' };
  try {
    const 解析 = JSON.parse(文本) as unknown;
    if (!解析 || typeof 解析 !== 'object' || Array.isArray(解析)) return { 成功: false, 方案: 默认方案(), 冲突动作: null, 原因: '解析失败' };
    return { 成功: true, 方案: 归一化方案(解析), 冲突动作: null, 原因: null };
  } catch {
    return { 成功: false, 方案: 默认方案(), 冲突动作: null, 原因: '解析失败' };
  }
}

export const 迁移重置动作列表: readonly string[] = Object.freeze(['左移', '右移', '左转', '右转', '交互']);

const 迁移重置动作集 = new Set(迁移重置动作列表);

export const 迁移新增动作列表: readonly string[] = Object.freeze(['战斗交互']);

const 迁移新增动作集 = new Set(迁移新增动作列表);

export type 方案迁移结果 = { 版本: number; 方案: 键位方案; 已迁移: boolean };

export function 迁移方案存档(存档: unknown): 方案迁移结果 {
  const 来源 = 存档 && typeof 存档 === 'object' && !Array.isArray(存档) ? 存档 as Record<string, unknown> : {};
  const 版本 = Number(来源.版本);
  const 数值 = Number.isFinite(版本) ? 版本 : 1;
  const 容器 = 来源.方案 ?? 来源.绑定;
  const 表 = 容器 && typeof 容器 === 'object' && !Array.isArray(容器) ? 容器 as Record<string, unknown> : 来源;
  if (数值 >= 输入方案版本) return { 版本: 输入方案版本, 方案: 归一化方案(表), 已迁移: false };
  const 新表: 键位方案 = {};
  for (const 动作 of 动作列表) {
    let 键 = 取键列表(表[动作]);
    if (数值 < 2 && 迁移重置动作集.has(动作)) 键 = [...(默认键鼠绑定[动作] ?? [])];
    if (数值 < 3 && 迁移新增动作集.has(动作) && 键.length === 0) 键 = [...(默认键鼠绑定[动作] ?? [])];
    新表[动作] = 键;
  }
  return { 版本: 输入方案版本, 方案: 归一化方案(新表), 已迁移: true };
}

export function 方案转键位存档(方案: Record<string, unknown>): Record<string, string[]> {
  const 归一 = 归一化方案(方案);
  const 结果: Record<string, string[]> = {};
  for (const 动作 of 动作列表) 结果[动作] = [...归一[动作]];
  return 结果;
}

export function 从键位存档导入(键位: unknown): 键位方案 {
  return 归一化方案(键位);
}

export const 手柄动作列表 = Object.freeze([
  '射击',
  '瞄准',
  '上车',
  '跳跃',
  '换弹',
  '切武器',
  '手机',
  '地图',
  '奔跑',
  '格挡',
  '闪避',
  '擒拿',
  '处决',
  '挣脱'
] as const);

export type 手柄动作 = (typeof 手柄动作列表)[number];

export const 手柄默认键码: Readonly<Record<手柄动作, number>> = Object.freeze({
  射击: 7,
  瞄准: 6,
  上车: 2,
  跳跃: 0,
  换弹: 3,
  切武器: 5,
  手机: 10,
  地图: 8,
  奔跑: 11,
  格挡: 4,
  闪避: 12,
  擒拿: 13,
  处决: 14,
  挣脱: 15
});

export const 手柄按键名表: Readonly<Record<number, string>> = Object.freeze({
  0: 'A',
  1: 'B',
  2: 'X',
  3: 'Y',
  4: 'LB',
  5: 'RB',
  6: 'LT',
  7: 'RT',
  8: 'View',
  9: 'Menu',
  10: 'LS',
  11: 'RS',
  12: '↑',
  13: '↓',
  14: '←',
  15: '→'
});

export type 手柄提示项 = { 动作键: string; 键位: readonly string[] };

export const 手柄提示表: readonly 手柄提示项[] = Object.freeze([
  Object.freeze({ 动作键: '设置.移动', 键位: Object.freeze(['L']) }),
  Object.freeze({ 动作键: '设置.视角', 键位: Object.freeze(['R']) }),
  Object.freeze({ 动作键: '设置.跳跃', 键位: Object.freeze(['A']) }),
  Object.freeze({ 动作键: '设置.交互', 键位: Object.freeze(['X']) }),
  Object.freeze({ 动作键: '设置.暂停', 键位: Object.freeze(['START']) }),
  Object.freeze({ 动作键: '设置.地图', 键位: Object.freeze(['BACK']) })
]);

export const 触屏动作列表 = Object.freeze(['移动', '视角', '跳跃', '潜行', '交互', '攻击', '瞄准', '冲刺', '武器轮盘', '暂停', '快捷栏', '格挡', '闪避', '擒拿', '后备箱', '成就面板'] as const);

export type 触屏动作 = (typeof 触屏动作列表)[number];

export const 触屏默认绑定: Readonly<Record<触屏动作, readonly string[]>> = Object.freeze({
  移动: Object.freeze(['左摇杆']),
  视角: Object.freeze(['右半屏']),
  跳跃: Object.freeze(['跳跃键']),
  潜行: Object.freeze(['潜行键']),
  交互: Object.freeze(['攻击键长按']),
  攻击: Object.freeze(['攻击键']),
  瞄准: Object.freeze(['瞄准键']),
  冲刺: Object.freeze(['冲刺键']),
  武器轮盘: Object.freeze(['轮盘键']),
  暂停: Object.freeze(['暂停键']),
  快捷栏: Object.freeze(['快捷栏条']),
  格挡: Object.freeze(['格挡键']),
  闪避: Object.freeze(['闪避键']),
  擒拿: Object.freeze(['擒拿键']),
  后备箱: Object.freeze(['储物键']),
  成就面板: Object.freeze(['成就键'])
});

export const 触屏显示名: Readonly<Record<触屏动作, string>> = Object.freeze({
  移动: '◎',
  视角: '↔',
  跳跃: '↑',
  潜行: '⇩',
  交互: '✋',
  攻击: '⤓',
  瞄准: '◉',
  冲刺: '»',
  武器轮盘: '◈',
  暂停: '⏸',
  快捷栏: '1–9',
  格挡: '⛨',
  闪避: '↯',
  擒拿: '✊',
  后备箱: '▤',
  成就面板: '★'
});

export type 触屏补充动作 = '上车' | '处决' | '挣脱' | '地图';

export const 触屏补充动作列表 = Object.freeze(['上车', '处决', '挣脱', '地图'] as const);

export const 触屏表述表: Readonly<Record<触屏动作 | 触屏补充动作, string>> = Object.freeze({
  移动: '左下摇杆',
  视角: '右半屏拖动',
  跳跃: '跳跃键',
  潜行: '潜行键',
  交互: '长按攻击键',
  攻击: '短按攻击键',
  瞄准: '瞄准键',
  冲刺: '冲刺键',
  武器轮盘: '轮盘键',
  暂停: '暂停键',
  快捷栏: '快捷栏',
  格挡: '格挡键',
  闪避: '闪避键',
  擒拿: '擒拿键',
  后备箱: '储物键',
  成就面板: '成就键',
  上车: '长按攻击键',
  处决: '长按攻击键',
  挣脱: '连点攻击键',
  地图: '地图键'
});

export type 触屏提示项 = { 动作键: string; 键位: readonly string[] };

export const 触屏提示表: readonly 触屏提示项[] = Object.freeze([
  Object.freeze({ 动作键: '设置.移动', 键位: Object.freeze([触屏表述表.移动]) }),
  Object.freeze({ 动作键: '设置.视角', 键位: Object.freeze([触屏表述表.视角]) }),
  Object.freeze({ 动作键: '设置.动作.攻击', 键位: Object.freeze([触屏表述表.攻击]) }),
  Object.freeze({ 动作键: '设置.动作.交互', 键位: Object.freeze([触屏表述表.交互]) }),
  Object.freeze({ 动作键: '设置.动作.瞄准', 键位: Object.freeze([触屏表述表.瞄准]) }),
  Object.freeze({ 动作键: '设置.跳跃', 键位: Object.freeze([触屏表述表.跳跃]) }),
  Object.freeze({ 动作键: '设置.潜行', 键位: Object.freeze([触屏表述表.潜行]) }),
  Object.freeze({ 动作键: '设置.快捷栏', 键位: Object.freeze([触屏表述表.快捷栏]) })
]);

export function 设备提示表(设备: 输入设备): readonly 手柄提示项[] {
  if (设备 === '手柄') return 手柄提示表;
  if (设备 === '触屏') return 触屏提示表;
  return Object.freeze([]);
}
