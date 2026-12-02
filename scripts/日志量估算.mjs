import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const require = createRequire(import.meta.url);
const tsx = require.resolve('tsx/esm/api');
const { tsImport } = await import(pathToFileURL(tsx).href);
const 导入 = 路径 => tsImport(pathToFileURL(resolve(路径)).href, import.meta.url);

const { 分级日志, 解析日志开关, 设置全局日志 } = await 导入('shared/domain/日志.ts');
const { 收藏领域, 收藏注册表 } = await 导入('shared/domain/收藏领域.ts');
const { 任务领域, 任务定义表 } = await 导入('shared/domain/任务领域.ts');
const { 经济领域 } = await 导入('shared/domain/经济领域.ts');
const { 通缉领域 } = await 导入('shared/domain/通缉领域.ts');
const { 护甲吸收 } = await 导入('shared/domain/武器领域.ts');
const { 玩家出生点 } = await 导入('shared/domain/玩家状态.ts');
const { 从存档创建玩家 } = await 导入('shared/domain/玩家状态.ts');

const 日志 = new 分级日志({ 开关: 解析日志开关('追踪'), 输出: () => {}, 容量: 20, 时钟: () => Date.now() });
设置全局日志(日志);
const 总时长 = 5 * 60 * 1000;
const 玩家 = 从存档创建玩家('11111111-1111-4111-8111-111111111111', '计价玩家', null);
const 出生 = 玩家出生点(玩家.id);
玩家.position = { x: 出生.x, y: 0, z: 出生.z };
const 收藏 = new 收藏领域(() => 0.5);
const 任务 = new 任务领域();
const 通缉 = new 通缉领域(玩家);
const 事件表 = [];

let 帧 = 0;
let 收集次数 = 0;
let 射击次数 = 0;
let 购买次数 = 0;
for (let 时刻 = 0; 时刻 < 总时长; 时刻 += 50) {
  帧++;
  收藏.随机事件(玩家.id, 时刻);
  if (帧 % 20 === 0) 通缉.推进(1, 玩家.position, true, 事件表);
  if (帧 % 100 === 0) {
    通缉.犯罪('shot_fired', 玩家.position, true, 事件表);
  }
  if (帧 % 40 === 0) {
    射击次数++;
    护甲吸收(18, 64);
  }
  if (帧 % 600 === 0) {
    购买次数++;
    经济领域.购买(5000, 'weapon_pistol', []);
    经济领域.购买(0, 'weapon_pistol', []);
  }
  if (帧 % 300 === 0 && 收集次数 < 收藏注册表.length) {
    const 条目 = 收藏注册表[收集次数];
    const 结果 = 收藏.收集(玩家.id, 条目.id, { x: 条目.x, y: 0, z: 条目.z }, 时刻);
    if (结果 === '已收集') 收集次数++;
  }
}

const 任务编号 = Object.keys(任务定义表)[0] ?? 'd03-01';
任务.接取(玩家.id, 任务编号);
const 当前任务 = 任务.当前(玩家.id);
if (当前任务) {
  const 定义 = 任务.定义查询(当前任务.id.split(':')[0]);
  const 步骤数 = 定义?.steps?.length ?? 0;
  for (let 序 = 0; 序 < 步骤数; 序++) 任务.推进(玩家.id);
  任务.标记领奖(玩家.id, 当前任务.id.split(':')[0]);
  任务.标记领奖(玩家.id, 当前任务.id.split(':')[0]);
}

const 计数 = 日志.计数();
const 按模块 = Object.entries(计数.按模块).sort((a, b) => b[1] - a[1]);
console.log('模拟时长', 总时长 / 1000, '秒；帧数', 帧);
console.log('追踪全开总条数', 计数.总计);
console.log('分级', JSON.stringify(计数.分级));
console.log('按模块', JSON.stringify(按模块));
console.log('每分钟平均', Math.round(计数.总计 / 5), '条');
console.log('动作量', JSON.stringify({ 射击: 射击次数, 购买: 购买次数, 收集: 收集次数, 任务接取: 1, 任务完成: 当前任务 ? 1 : 0 }));
