import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  状态表, 状态名清单, 是动作状态, 动作名转状态, 是步态状态, 是全身状态, 是上半身覆盖状态,
  取过渡, 可转移, 转移目标, 终结状态清单, 过渡时长范围, 缓动插值, 步态表, 步态自洽, 步幅米, 片段时长毫秒表,
  步态播放速率, 步态周期秒, 播放速率, 速度取步态, 步速阈值, 对齐相位, 步态切换相位, 步态相位偏移,
  分层权重, 取受击反应, 受击反应表, 命中部位清单, 受击力度清单, 布娃娃切出上限毫秒,
  布娃娃静止参数, 判定布娃娃静止, 倒地时序, 翻越分档表, 取翻越档, 上下车分段表, 上下车进度,
  上下车位置,
  上下车越槛抬升米,
  游泳参数, 游泳漂浮高度, 游泳浮沉, 划水相位, 取动画更新频率, 累加动画步长,
  动画预算, 动画CPU预算, 取事件帧, 事件跨越, 脚部贴地IK, 脚部IK参数, 驾驶姿态, 驾驶姿态参数,
  掩体姿态, 躯干朝向偏移, 转向对齐参数, 击退速度, 受击冲量参数
} from '../../shared/domain/动画过渡.js';
import { 概念车锚点 } from '../../shared/domain/载具锚点.js';
import { 动作时长毫秒, 步行速度阈值 } from '../../shared/domain/角色动作.js';

test('状态表_覆盖三十四个状态且片段名与速率规则合法', () => {
  assert.equal(状态名清单.length, 34);
  for (const 名 of 状态名清单) {
    const 定义 = 状态表[名];
    assert.ok(定义, `${名} 缺定义`);
    assert.ok(typeof 定义.片段 === 'string' && 定义.片段.length > 0, `${名} 缺片段`);
    assert.ok(Array.isArray(定义.备选), `${名} 备选不是数组`);
    assert.ok(['全身', '下半身', '上半身覆盖'].includes(定义.层), `${名} 层非法`);
    assert.ok(定义.速率.下限 > 0 && 定义.速率.上限 >= 定义.速率.下限, `${名} 速率区间非法`);
    if (定义.速率.随速度) assert.ok(定义.速率.基准速度 > 0, `${名} 随速度但基准速度非正`);
    assert.ok(['脚步', '命中', '破门'].every(键 => 键 in 定义.事件帧), `${名} 事件帧缺键`);
  }
});

test('状态表_新增抓取追打推摔投掷四态且片段分层与转移合法', () => {
  for (const 名 of ['抓取', '追打', '推摔', '投掷'] as const) {
    assert.ok(状态名清单.includes(名), 名);
    assert.ok(是动作状态(动作名转状态(名)), 名);
    const 定义 = 状态表[名];
    assert.ok(定义.片段.length > 0, 名);
    assert.ok(['全身', '上半身覆盖'].includes(定义.层), 名);
    assert.equal(定义.循环, false, 名);
    assert.equal(是全身状态(名), 定义.层 === '全身', 名);
    assert.ok(定义.事件帧.命中 !== null, 名 + ' 必须有命中事件帧');
  }
  assert.equal(状态表.抓取.片段, 'meleeLeft');
  assert.equal(状态表.追打.片段, 'meleeKick');
  assert.equal(状态表.推摔.片段, 'meleeRight');
  assert.equal(状态表.投掷.片段, 'meleeLeft');
  assert.equal(状态表.抓取.层, '上半身覆盖');
  for (const 名 of ['追打', '推摔', '投掷'] as const) assert.equal(状态表[名].层, '全身', 名);
  assert.ok(可转移('待机', '抓取'));
  assert.ok(可转移('抓取', '待机'));
  assert.ok(可转移('瞄准', '推摔'));
  assert.ok(可转移('投掷', '受击重'));
});

test('状态表_分层分类与循环自洽', () => {
  for (const 名 of 状态名清单) {
    if (是步态状态(名)) assert.equal(状态表[名].循环, true, `${名} 步态应循环`);
    if (是上半身覆盖状态(名)) assert.equal(状态表[名].层, '上半身覆盖', 名);
    if (是全身状态(名)) assert.equal(状态表[名].层, '全身', 名);
  }
  assert.equal(状态表.死亡布娃娃.循环, false);
  assert.equal(状态表.射击.循环, false);
  assert.equal(状态表.游泳.循环, true);
});

test('动作名映射_英文动作与中文状态都能解析', () => {
  const 对照: Array<[string, string]> = [
    ['idle', '待机'], ['walk', '走'], ['run', '跑'], ['sprint', '冲刺'], ['aim', '瞄准'],
    ['fire', '射击'], ['reload', '换弹'], ['swim', '游泳'], ['climb', '攀爬'],
    ['enterVehicle', '上车'], ['exitVehicle', '下车'], ['vehicleDrive', '驾驶'], ['vehiclePassenger', '乘车']
  ];
  for (const [英文, 中文] of 对照) assert.equal(动作名转状态(英文), 中文, 英文);
  assert.equal(动作名转状态('未知动作'), '待机');
  assert.equal(动作名转状态(undefined), '待机');
  for (const 名 of 状态名清单) assert.ok(是动作状态(动作名转状态(名)), 名);
});

test('转移表_禁止死亡布娃娃回到动作图', () => {
  for (const 名 of 状态名清单) {
    if (名 === '死亡布娃娃') continue;
    assert.equal(可转移('死亡布娃娃', 名), false, `死亡布娃娃不应能转到 ${名}`);
  }
  assert.deepEqual([...转移目标('死亡布娃娃')], []);
  assert.deepEqual([...终结状态清单], ['死亡布娃娃']);
});

test('转移表_禁止未登记转移', () => {
  assert.equal(可转移('待机', '下车'), false);
  assert.equal(可转移('游泳', '驾驶'), false);
  assert.equal(可转移('上车', '游泳'), false);
  assert.equal(可转移('剪影' as never, '待机'), false);
  assert.equal(可转移('待机', '待机'), true);
  assert.equal(可转移('待机', '走'), true);
  assert.equal(可转移('受击重', '倒地'), true);
  assert.equal(可转移('倒地', '起身'), true);
  assert.equal(可转移('起身', '冲刺'), true);
  assert.equal(可转移('驾驶', '下车'), true);
});

test('状态表_被拽出状态与英文动作名映射', () => {
  assert.ok(状态名清单.includes('被拽出'));
  const 定义 = 状态表.被拽出;
  assert.equal(定义.片段, 'draggedOut');
  assert.equal(定义.层, '全身');
  assert.equal(定义.循环, false);
  assert.equal(动作名转状态('draggedOut'), '被拽出');
  assert.equal(动作名转状态('被拽出'), '被拽出');
  assert.equal(动作名转状态('hitHeavy'), '受击重');
  assert.equal(动作名转状态('knockdown'), '倒地');
  assert.equal(片段时长毫秒表.draggedOut, 1000);
  assert.equal(分层权重('被拽出').上半身覆盖, 0);
});

test('转移表_上下车与驾驶乘车兜底边消除死锁', () => {
  for (const 到 of ['待机', '走', '跑', '冲刺', '下车'] as const) assert.equal(可转移('上车', 到), true, `上车→${到}`);
  for (const 从 of ['驾驶', '乘车'] as const) {
    for (const 到 of ['待机', '走', '跑', '冲刺'] as const) assert.equal(可转移(从, 到), true, `${从}→${到}`);
  }
  for (const 到 of ['待机', '走', '跑', '冲刺', '上车', '倒地'] as const) assert.equal(可转移('被拽出', 到), true, `被拽出→${到}`);
  for (const 从 of ['待机', '走', '跑', '冲刺', '瞄准'] as const) assert.equal(可转移(从, '被拽出'), true, `${从}→被拽出`);
  assert.equal(可转移('上车', '游泳'), false);
  assert.equal(可转移('待机', '下车'), false);
});

test('转移表_所有转移时长与缓动都在允许范围内', () => {
  const 缓动集 = new Set(['线性', '缓入', '缓出', '缓入缓出']);
  let 计数 = 0;
  for (const 从 of 状态名清单) {
    for (const 到 of 转移目标(从)) {
      const 过渡 = 取过渡(从, 到);
      assert.ok(过渡, `${从}->${到} 无过渡定义`);
      assert.ok(过渡.秒 >= 过渡时长范围.最小秒 && 过渡.秒 <= 过渡时长范围.最大秒, `${从}->${到} 时长 ${过渡.秒}`);
      assert.ok(缓动集.has(过渡.缓动), `${从}->${到} 缓动 ${过渡.缓动}`);
      计数++;
    }
  }
  assert.ok(计数 >= 90, `转移数量偏少：${计数}`);
});

test('缓动_端点正确且单调不减', () => {
  for (const 名 of ['线性', '缓入', '缓出', '缓入缓出'] as const) {
    assert.equal(缓动插值(名, 0), 0, 名);
    assert.equal(缓动插值(名, 1), 1, 名);
    let 上次 = 0;
    for (let i = 0; i <= 20; i++) {
      const 值 = 缓动插值(名, i / 20);
      assert.ok(值 >= 上次 - 1e-9, `${名} 不单调`);
      assert.ok(值 >= 0 && 值 <= 1, `${名} 越界`);
      上次 = 值;
    }
  }
  assert.equal(缓动插值('线性', -2), 0);
  assert.equal(缓动插值('线性', 5), 1);
});

test('步态_步频乘步幅等于速度且在容差内', () => {
  const 样本: Array<[keyof typeof 步态表, number[]]> = [
    ['走', [1, 1.5, 2.2]],
    ['跑', [2.6, 4, 6.5]],
    ['冲刺', [4, 6, 9]],
    ['后退', [0.8, 1.2, 1.9]],
    ['侧移', [0.7, 1.1, 1.7]],
    ['蹲行', [0.6, 0.9, 1.4]]
  ];
  for (const [步态, 速度们] of 样本) {
    for (const 速度 of 速度们) {
      const 自洽 = 步态自洽(步态, 速度);
      assert.ok(自洽.误差米 <= 1e-9, `${步态} ${速度} 误差 ${自洽.误差米}`);
      assert.ok(Math.abs(自洽.步频赫兹 * 自洽.步幅米 - 速度) <= 1e-9, `${步态} ${速度} 步频乘步幅不自洽`);
      assert.ok(Math.abs(自洽.周期秒 * 自洽.步频赫兹 - 1) <= 1e-9, `${步态} ${速度} 周期与步频不互为倒数`);
    }
  }
  assert.ok(步幅米('跑') > 步幅米('走'), '跑步幅应大于走');
  assert.ok(步幅米('冲刺') > 步幅米('跑'), '冲刺步幅应大于跑');
});

test('步态_播放速率随速度单调并在上下限内', () => {
  for (const 步态 of ['走', '跑', '冲刺'] as const) {
    let 上次 = 0;
    for (let 速度 = 0.4; 速度 <= 12; 速度 += 0.4) {
      const 速率 = 步态播放速率(步态, 速度);
      assert.ok(速率 >= 0.55 && 速率 <= 1.8, `${步态} ${速度} 速率 ${速率}`);
      assert.ok(速率 >= 上次 - 1e-9, `${步态} 速率不单调`);
      上次 = 速率;
    }
  }
  assert.ok(步态周期秒('跑', 4) < 步态周期秒('走', 1.5), '跑周期应短于走');
  assert.ok(播放速率(状态表.射击.速率, 9) === 1);
  assert.equal(播放速率(状态表.后退.速率, 1.2), -1);
});

test('速度取步态_阈值分档与特殊移动', () => {
  assert.equal(速度取步态(0), '待机');
  assert.equal(速度取步态(步速阈值.走 - 0.001), '待机');
  assert.equal(速度取步态(1.5), '走');
  assert.equal(速度取步态(步速阈值.跑 - 0.01), '走');
  assert.equal(速度取步态(步速阈值.跑), '跑');
  assert.equal(速度取步态(步速阈值.冲刺), '冲刺');
  assert.equal(速度取步态(步速阈值.冲刺 + 10), '冲刺');
  assert.equal(速度取步态(2, { 后退: true }), '后退');
  assert.equal(速度取步态(2, { 侧移: true }), '侧移');
  assert.equal(速度取步态(2, { 蹲伏: true }), '蹲行');
});

test('相位对齐_归一化并保持脚相位一致', () => {
  assert.ok(Math.abs(对齐相位(0.25, 0, 0) - 0.25) < 1e-12);
  assert.ok(Math.abs(对齐相位(0.1, 0, 0.5) - 0.6) < 1e-12);
  assert.ok(Math.abs(对齐相位(0.9, 0, 0) - 0.9) < 1e-12);
  for (const 步态 of ['走', '跑', '冲刺'] as const) {
    for (const 相位 of [0, 0.25, 0.5, 0.75]) {
      const 对齐 = 步态切换相位('走', 步态, 相位);
      assert.ok(对齐 >= 0 && 对齐 < 1, '相位越界');
      assert.ok(Math.abs(对齐 - 相位) < 1e-9, '同偏移步态相位应保持');
    }
  }
  assert.ok(Math.abs(步态切换相位('走', '后退', 0) - 步态相位偏移.后退) < 1e-12);
  assert.ok(Math.abs(步态切换相位(null, '后退', 0.25) - ((0.25 + 0.5) % 1)) < 1e-12);
});

test('分层权重_上下半身权重和为一片', () => {
  for (const 名 of 状态名清单) {
    const 权重 = 分层权重(名);
    assert.ok(Math.abs(权重.上半身覆盖 + 权重.上半身基础 - 1) < 1e-9, `${名} 上半身和不为 1`);
    assert.equal(权重.下半身, 1, `${名} 下半身权重必须为 1`);
    assert.ok(权重.上半身覆盖 >= 0 && 权重.上半身覆盖 <= 1, `${名} 覆盖权重越界`);
    if (是上半身覆盖状态(名)) assert.ok(权重.上半身覆盖 >= 0.4, `${名} 覆盖权重过低`);
    else assert.equal(权重.上半身覆盖, 0, `${名} 非覆盖态却有覆盖权重`);
  }
});

test('受击反应_五部位三力度映射完整', () => {
  assert.deepEqual([...命中部位清单], ['头', '胸', '腹', '腿', '臂']);
  assert.deepEqual([...受击力度清单], ['轻', '中', '重']);
  for (const 部位 of 命中部位清单) {
    for (const 力度 of 受击力度清单) {
      const 反应 = 取受击反应(部位, 力度);
      assert.ok(是动作状态(反应.状态), `${部位}${力度} 状态非法`);
      assert.ok(反应.失衡毫秒 > 0 && 反应.失衡毫秒 <= 700, `${部位}${力度} 失衡时长`);
      assert.ok(反应.击退米 >= 0 && 反应.击退米 <= 1, `${部位}${力度} 击退距离`);
      assert.equal(typeof 反应.布娃娃, 'boolean');
      if (反应.布娃娃) assert.ok(反应.切布娃娃毫秒 <= 布娃娃切出上限毫秒, `${部位}${力度} 切出过慢`);
      else assert.equal(反应.切布娃娃毫秒, 0);
    }
  }
  assert.ok(Object.keys(受击反应表).length === 5);
});

test('受击反应_力度越重失衡越久且重击可致命', () => {
  for (const 部位 of 命中部位清单) {
    const 轻 = 取受击反应(部位, '轻');
    const 中 = 取受击反应(部位, '中');
    const 重 = 取受击反应(部位, '重');
    assert.ok(中.失衡毫秒 >= 轻.失衡毫秒, `${部位} 中击应不短于轻击`);
    assert.ok(重.失衡毫秒 >= 中.失衡毫秒, `${部位} 重击应不短于中击`);
    if (部位 !== '臂') assert.ok(重.布娃娃, `${部位} 重击应切布娃娃`);
  }
  const 冲量 = 击退速度(取受击反应('胸', '重'));
  assert.ok(冲量 >= 受击冲量参数.最小速度 && 冲量 <= 受击冲量参数.最大速度);
});

test('布娃娃静止_阈值判定边界', () => {
  const 参数 = 布娃娃静止参数;
  assert.equal(判定布娃娃静止(0, 0), true);
  assert.equal(判定布娃娃静止(参数.线速度阈值, 参数.位移阈值米), true);
  assert.equal(判定布娃娃静止(参数.线速度阈值 + 1e-6, 0), false);
  assert.equal(判定布娃娃静止(0, 参数.位移阈值米 + 1e-6), false);
  assert.equal(判定布娃娃静止(Number.NaN, 0), false);
  assert.equal(判定布娃娃静止(0, Number.NaN), false);
});

test('倒地时序_命中后按反应毫秒切出布娃娃并完成起身', () => {
  const 反应 = 取受击反应('胸', '重');
  assert.ok(反应.布娃娃 && 反应.切布娃娃毫秒 > 0);
  const 时序 = new 倒地时序(反应);
  const 切出前 = 时序.推进((反应.切布娃娃毫秒 - 1) / 1000, false);
  assert.equal(切出前.切出布娃娃, false);
  assert.equal(切出前.阶段, '受击');
  const 切出 = 时序.推进(0.001, false);
  assert.equal(切出.切出布娃娃, true);
  assert.equal(切出.阶段, '下落');
  let 完成 = 切出.完成;
  let 保护 = 0;
  while (!完成 && 保护 < 4000) {
    完成 = 时序.推进(1 / 60, true).完成;
    保护++;
  }
  assert.ok(保护 < 4000, '倒地时序未收敛');
  assert.equal(时序.阶段, '完成');
  assert.ok(布娃娃静止参数.起身毫秒 >= 550);
});

test('翻越_分档高度边界与状态映射', () => {
  assert.deepEqual(翻越分档表.map(项 => 项.档), ['跨越', '翻越', '攀爬']);
  assert.equal(取翻越档(0)?.档, '跨越');
  assert.equal(取翻越档(0.9)?.档, '跨越');
  assert.equal(取翻越档(0.9001)?.档, '翻越');
  assert.equal(取翻越档(1.6)?.档, '翻越');
  assert.equal(取翻越档(1.6001)?.档, '攀爬');
  assert.equal(取翻越档(2.4)?.档, '攀爬');
  assert.equal(取翻越档(2.4001), null);
  assert.equal(取翻越档(-1), null);
  assert.equal(取翻越档(Number.NaN), null);
  for (const 项 of 翻越分档表) {
    assert.ok(项.最低米 < 项.最高米);
    assert.ok(项.时长毫秒 > 0 && 项.支撑毫秒 > 0 && 项.支撑毫秒 < 项.时长毫秒);
  }
  assert.equal(翻越分档表[2].状态, '攀爬');
});

test('上下车_三段时长和等于动作时长', () => {
  const 上车和 = 上下车分段表.上车.reduce((和, 项) => 和 + 项.毫秒, 0);
  const 下车和 = 上下车分段表.下车.reduce((和, 项) => 和 + 项.毫秒, 0);
  assert.equal(上下车分段表.上车.length, 3);
  assert.equal(上下车分段表.下车.length, 3);
  assert.equal(上车和, 动作时长毫秒.enterVehicle);
  assert.equal(下车和, 动作时长毫秒.exitVehicle);
  assert.deepEqual(上下车分段表.上车.map(项 => 项.阶段), ['开门', '入座', '关门']);
  assert.deepEqual(上下车分段表.下车.map(项 => 项.阶段), ['起身', '离座', '踏地']);
});

test('上下车_位置插值端点与阶段推进', () => {
  const 起 = 上下车进度('上车', 0);
  assert.equal(起.阶段, '开门');
  assert.equal(起.侧移米, 概念车锚点.门外.侧移米);
  assert.equal(起.前后米, 概念车锚点.门外.前后米);
  assert.equal(起.高度米, 0);
  const 中 = 上下车进度('上车', 300 + 300);
  assert.equal(中.阶段, '入座');
  assert.ok(Math.abs(中.阶段进度 - 0.5) < 1e-9);
  assert.ok(中.侧移米 > 概念车锚点.座位.侧移米 && 中.侧移米 < 概念车锚点.门外.侧移米);
  assert.ok(Math.abs(中.前后米 - (概念车锚点.座位.前后米 - 0.14)) < 1e-9, '入座前 30% 沿车外走到滑入位');
  assert.ok(中.高度米 > 上下车位置.座位.高度米 && 中.高度米 <= 上下车越槛抬升米, '入座中段必须仍在下降且抬升不超过越槛抬升');
  const 末 = 上下车进度('上车', 1200);
  assert.equal(末.完成, true);
  assert.ok(Math.abs(末.侧移米 - 概念车锚点.座位.侧移米) < 1e-9);
  assert.ok(Math.abs(末.前后米 - 概念车锚点.座位.前后米) < 1e-9);
  assert.ok(Math.abs(末.高度米 - 上下车位置.座位.高度米) < 1e-9);
  const 下车末 = 上下车进度('下车', 1200);
  assert.equal(下车末.阶段, '踏地');
  assert.ok(Math.abs(下车末.侧移米 - 概念车锚点.门外.侧移米) < 1e-9);
  assert.ok(Math.abs(下车末.前后米 - 概念车锚点.门外.前后米) < 1e-9);
  assert.ok(Math.abs(下车末.高度米) < 1e-9);
  const 越界 = 上下车进度('上车', 5000);
  assert.equal(越界.完成, true);
  assert.equal(越界.总进度, 1);
});

test('上下车_入座先沿车外走到滑入位再横移落座_离座先退座再横出再车外后退', () => {
  const 门外 = 概念车锚点.门外.侧移米;
  const 座位 = 概念车锚点.座位.侧移米;
  const 座高 = 上下车位置.座位.高度米;
  const 滑入前后 = 概念车锚点.座位.前后米 - 0.14;
  let 上刻侧移 = 门外;
  let 上刻前后 = 概念车锚点.门外.前后米;
  for (let 毫秒 = 300; 毫秒 <= 900; 毫秒 += 10) {
    const 进度 = 上下车进度('上车', 毫秒);
    const 阶段比 = (毫秒 - 300) / 600;
    if (阶段比 <= 0.3) {
      assert.ok(Math.abs(进度.侧移米 - 门外) < 1e-9, `入座前 30% 不得横移：${毫秒}ms 侧移 ${进度.侧移米}`);
      assert.ok(进度.前后米 >= 上刻前后 - 1e-9, `入座前 30% 沿车外前移不得回退：${毫秒}ms`);
      assert.ok(Math.abs(进度.高度米) < 1e-9, `入座前 30% 仍在车外站立不得下沉：${毫秒}ms 高度 ${进度.高度米}`);
    }
    if (阶段比 >= 0.3 && 阶段比 <= 0.8) {
      assert.ok(Math.abs(进度.前后米 - 滑入前后) < 1e-9, `入座横移段必须保持在滑入位：${毫秒}ms 前后 ${进度.前后米}`);
    }
    if (阶段比 >= 0.58) {
      assert.ok(进度.高度米 >= 座高 - 1e-9 && 进度.高度米 <= 座高 + 上下车越槛抬升米 + 1e-9, `入座后段高度必须落在座位高度与越槛抬升之间：${毫秒}ms 高度 ${进度.高度米}`);
    }
    assert.ok(进度.侧移米 <= 上刻侧移 + 1e-9, `入座横移必须单调向内：${毫秒}ms`);
    上刻侧移 = 进度.侧移米;
    上刻前后 = 进度.前后米;
  }
  const 入座末 = 上下车进度('上车', 900);
  assert.ok(Math.abs(入座末.侧移米 - 座位) < 1e-9);
  assert.ok(Math.abs(入座末.前后米 - 概念车锚点.座位.前后米) < 1e-9);
  assert.ok(Math.abs(入座末.高度米 - 座高) < 1e-9);
  let 下刻侧移 = 座位;
  for (let 毫秒 = 280; 毫秒 <= 840; 毫秒 += 10) {
    const 进度 = 上下车进度('下车', 毫秒);
    const 阶段比 = (毫秒 - 280) / 560;
    assert.ok(进度.高度米 >= 座高 - 1e-9 && 进度.高度米 <= 座高 + 上下车越槛抬升米 + 1e-9, `离座阶段高度必须保持座位高度并叠加越槛抬升：${毫秒}ms 高度 ${进度.高度米}`);
    if (阶段比 <= 0.2) assert.ok(Math.abs(进度.侧移米 - 座位) < 1e-9, `离座前 20% 不得横移：${毫秒}ms 侧移 ${进度.侧移米}`);
    if (阶段比 >= 0.8) assert.ok(Math.abs(进度.侧移米 - 门外) < 1e-9, `离座后 20% 必须已横出到门外：${毫秒}ms 侧移 ${进度.侧移米}`);
    if (阶段比 >= 0.25 && 阶段比 <= 0.6) assert.ok(Math.abs(进度.前后米 - 滑入前后) < 1e-9, `离座横出段必须保持在滑出位：${毫秒}ms 前后 ${进度.前后米}`);
    assert.ok(进度.侧移米 >= 下刻侧移 - 1e-9, `离座横移必须单调向外：${毫秒}ms`);
    下刻侧移 = 进度.侧移米;
  }
  const 离座末 = 上下车进度('下车', 840);
  assert.ok(Math.abs(离座末.侧移米 - 门外) < 1e-9);
  assert.ok(Math.abs(离座末.前后米 - 概念车锚点.门外.前后米) < 1e-9);
  assert.ok(Math.abs(离座末.高度米 - 座高) < 1e-9);
  let 上刻高度 = 座高;
  for (let 毫秒 = 840; 毫秒 <= 1200; 毫秒 += 10) {
    const 进度 = 上下车进度('下车', 毫秒);
    assert.ok(Math.abs(进度.侧移米 - 门外) < 1e-9, `踏地阶段必须已在门外：${毫秒}ms 侧移 ${进度.侧移米}`);
    assert.ok(Math.abs(进度.前后米 - 概念车锚点.门外.前后米) < 1e-9, `踏地阶段必须已在门外：${毫秒}ms 前后 ${进度.前后米}`);
    assert.ok(进度.高度米 >= 上刻高度 - 1e-9, `踏地阶段高度必须单调回升：${毫秒}ms`);
    上刻高度 = 进度.高度米;
  }
  const 下车中 = 上下车进度('下车', 280 + 280);
  assert.ok(下车中.侧移米 > 座位 && 下车中.侧移米 < 门外);
});

test('上下车_按角色站立髋高换算座位高度', () => {
  const 杰森 = 上下车进度('上车', 1200, { 站立髋高米: 0.9273 });
  const 露西娅 = 上下车进度('上车', 1200, { 站立髋高米: 0.9348 });
  assert.ok(Math.abs(杰森.高度米 - (概念车锚点.座位.骨盆高米 - 0.9273)) < 1e-9);
  assert.ok(Math.abs(露西娅.高度米 - (概念车锚点.座位.骨盆高米 - 0.9348)) < 1e-9);
  assert.ok(杰森.高度米 > 露西娅.高度米);
});

test('游泳_漂浮高度与划水相位在容差内', () => {
  const 面 = 2.4;
  const 静 = 游泳漂浮高度(面);
  assert.ok(Math.abs(静 - (面 + 游泳参数.水面漂浮高度米)) < 1e-12);
  for (const 波 of [-5, -0.03, 0, 0.03, 5]) {
    const 高 = 游泳漂浮高度(面, 波);
    assert.ok(Math.abs(高 - 静) <= 游泳参数.漂浮容差米 + 1e-12, `波高 ${波} 越界`);
  }
  assert.ok(Math.abs(游泳浮沉(0)) < 1e-12);
  assert.ok(游泳浮沉(游泳参数.划水周期秒 / 4) > 0);
  assert.ok(游泳浮沉(游泳参数.划水周期秒 * 3 / 4) < 0);
  assert.ok(划水相位(0) === 0 && Math.abs(划水相位(游泳参数.划水周期秒 * 1.5) - 0.5) < 1e-9);
});

test('降频更新_位移积分误差在容差内', () => {
  for (const 频率 of [60, 10, 5]) {
    let 待 = 0;
    let 合计 = 0;
    const 帧 = 1 / 60;
    for (let i = 0; i < 180; i++) {
      const 结果 = 累加动画步长(待, 帧, 频率);
      待 = 结果.剩余;
      合计 += 结果.应用步长;
    }
    assert.ok(Math.abs(合计 - 3) <= 帧 + 1e-9, `${频率}Hz 积分误差 ${Math.abs(合计 - 3)}`);
    assert.ok(待 >= 0 && 待 < 1 / 频率 + 1e-9, `${频率}Hz 余量越界`);
  }
  assert.equal(取动画更新频率(0), 60);
  assert.equal(取动画更新频率(22), 60);
  assert.equal(取动画更新频率(22.01), 10);
  assert.equal(取动画更新频率(60), 10);
  assert.equal(取动画更新频率(120), 5);
  assert.ok(累加动画步长(0, 0.01, 10).应用步长 === 0);
  assert.ok(Math.abs(累加动画步长(0.2, 0, 10).应用步长 - 0.2) < 1e-9);
});

test('动画预算_百个角色每帧不超过零点四毫秒', () => {
  const 结果 = 动画CPU预算(动画预算.采样角色数);
  assert.equal(结果.通过, true);
  assert.ok(Math.abs(动画预算.采样角色数 * 动画预算.单角色毫秒 - 动画预算.每帧毫秒) < 1e-12);
  assert.equal(动画CPU预算(100, 0.005).通过, false);
  assert.equal(动画CPU预算(0).通过, true);
});

test('事件帧_脚步与命中破门帧判定', () => {
  const 脚步 = 取事件帧('走', 0.02);
  assert.equal(脚步.脚步, true);
  const 无脚步 = 取事件帧('走', 0.3);
  assert.equal(无脚步.脚步, false);
  const 命中 = 取事件帧('射击', 0.35);
  assert.equal(命中.命中, true);
  const 破门 = 取事件帧('近战踢', 0.62);
  assert.equal(破门.破门, true);
  assert.equal(取事件帧('近战踢', 0.5).命中, true);
  const 跨越 = 事件跨越('走', 0.49, 0.53);
  assert.equal(跨越.脚步, true);
  const 绕回 = 事件跨越('走', 0.98, 0.03);
  assert.equal(绕回.脚步, true);
  const 未跨 = 事件跨越('射击', 0.1, 0.2);
  assert.equal(未跨.命中, false);
  assert.equal(事件跨越('射击', 0.3, 0.4).命中, true);
});

test('脚部IK_抬脚与膝弯不超过上限', () => {
  const 结果 = 脚部贴地IK(0.3, 0, 0);
  assert.ok(结果.抬脚 <= 脚部IK参数.抬脚上限米);
  assert.ok(结果.膝弯 <= 脚部IK参数.膝弯上限弧度);
  assert.ok(结果.膝弯 >= 脚部IK参数.膝弯下限弧度);
  assert.ok(结果.髋高 >= 脚部IK参数.髋高下限米 && 结果.髋高 <= 脚部IK参数.髋高上限米);
  const 下陷 = 脚部贴地IK(0, 0.5, 0);
  assert.ok(下陷.陷入 <= 脚部IK参数.下落吸附米);
  assert.ok(下陷.目标高度 >= 0);
  assert.ok(下陷.目标高度 <= 0.5);
  const 坡 = 脚部贴地IK(0.2, 0, 0);
  assert.ok(坡.抬脚 > 0 && 坡.抬脚 <= 脚部IK参数.抬脚上限米);
  assert.equal(脚部贴地IK(0, 0, 0).抬脚, 0);
});

test('驾驶姿态_转角夹取且身体前倾随刹车增加', () => {
  const 中 = 驾驶姿态(0);
  assert.ok(Math.abs(中.手部角) < 1e-12);
  assert.ok(中.身体前倾 > 0);
  const 右 = 驾驶姿态(1.2);
  assert.ok(右.手部角 > 0 && 右.身体扭转 > 0);
  const 左 = 驾驶姿态(-1.2);
  assert.ok(左.手部角 < 0 && 左.身体扭转 < 0);
  const 极限 = 驾驶姿态(99);
  assert.ok(Math.abs(极限.手部角) <= 驾驶姿态参数.最大方向盘角弧度 * 驾驶姿态参数.手部跟随比例 + 1e-9);
  assert.ok(驾驶姿态(0, 1).身体前倾 > 驾驶姿态(0, 0).身体前倾);
  assert.ok(Math.abs(驾驶姿态(0, 5).身体前倾 - 驾驶姿态(0, 1).身体前倾) < 1e-12);
});

test('掩体姿态_高低掩体探身幅度不同且无掩体归零', () => {
  const 高 = 掩体姿态('高', true);
  const 高藏 = 掩体姿态('高', false);
  const 低 = 掩体姿态('低', true);
  const 无 = 掩体姿态('无', true);
  assert.ok(高.躯干扭转 > 高藏.躯干扭转, '探头应加大扭转');
  assert.ok(高.躯干扭转 > 低.躯干扭转, '高掩体探身更大');
  assert.ok(低.躯干前倾 > 高.躯干前倾, '低掩体更压低身体');
  assert.equal(无.躯干扭转, 0);
  assert.equal(无.侧移米, 0);
  assert.ok(高.侧移米 > 0);
});

test('躯干朝向_偏移不超过上限且随速度收敛', () => {
  const 站立 = 躯干朝向偏移(Math.PI, 0);
  const 奔跑 = 躯干朝向偏移(Math.PI, 10);
  assert.ok(Math.abs(站立) <= 转向对齐参数.躯干最大偏移 + 1e-9);
  assert.ok(Math.abs(奔跑) < Math.abs(站立), '高速时躯干不应大幅扭转');
  assert.ok(Math.abs(躯干朝向偏移(0.2, 0) - 0.2 * 转向对齐参数.躯干跟随比例) < 1e-9);
  assert.equal(躯干朝向偏移(Number.NaN, 0), 0);
});

test('转移表_跳跃缺口已补齐且仍不登记钉死禁边', () => {
  for (const 到 of ['蹲行', '后退', '侧移', '瞄准', '射击', '换弹', '近战左勾', '近战右勾', '近战踢', '掩体', '抓取', '追打', '推摔', '投掷', '翻越', '攀爬', '游泳', '上车', '驾驶', '乘车', '倒地', '死亡布娃娃'] as const) {
    assert.ok(可转移('跳跃', 到), `跳跃 -> ${到} 缺失`);
  }
  for (const [从, 到] of [['翻越', '游泳'], ['攀爬', '游泳'], ['游泳', '攀爬'], ['漂浮', '游泳'], ['掩体', '射击'], ['抓取', '追打'], ['追打', '推摔'], ['推摔', '投掷'], ['投掷', '待机'], ['瞄准', '跳跃'], ['射击', '换弹'], ['换弹', '射击'], ['近战左勾', '换弹'], ['受击轻', '抓取'], ['起身', '蹲行'], ['下车', '冲刺'], ['驾驶', '死亡布娃娃'], ['乘车', '受击重']] as const) {
    assert.ok(可转移(从, 到), `${从} -> ${到} 缺失`);
  }
  assert.equal(可转移('待机', '下车'), false);
  assert.equal(可转移('游泳', '驾驶'), false);
  assert.equal(可转移('上车', '游泳'), false);
});

test('步态表_片段时长与程序化片段对齐且步速阈值同源', () => {
  assert.equal(步态表.走.片段时长, 1.1);
  assert.equal(步态表.跑.片段时长, 0.7);
  assert.equal(步态表.冲刺.片段时长, 0.62);
  assert.equal(片段时长毫秒表.walk, 1100);
  assert.equal(片段时长毫秒表.run, 700);
  assert.equal(片段时长毫秒表.jump, 800);
  assert.equal(步速阈值.跑, 步行速度阈值.running);
  assert.equal(步速阈值.冲刺, 步行速度阈值.sprinting);
  assert.equal(速度取步态(2.2), '走');
  assert.equal(速度取步态(4.5), '跑');
  assert.equal(速度取步态(6), '冲刺');
  assert.equal(速度取步态(0, { 蹲伏: true }), '蹲行');
  assert.equal(速度取步态(5, { 蹲伏: true }), '蹲行');
});
