import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { 世界锚点派生, 类型规格表 } from '../shared/domain/世界锚点派生.js';
import type { 地点锚点 } from '../shared/domain/世界锚点派生.js';

const 根 = resolve(import.meta.dirname, '..');
const 检查模式 = process.argv.includes('--check');

function 字面量(值: unknown): string {
  if (值 === null) return 'null';
  if (typeof 值 === 'string') return JSON.stringify(值);
  if (typeof 值 === 'number' || typeof 值 === 'boolean') return String(值);
  if (Array.isArray(值)) return `[${值.map(字面量).join(', ')}]`;
  return JSON.stringify(值);
}

function 生成世界锚点表(): string {
  const 锚点 = 世界锚点派生();
  const 行 = 锚点.map((项: 地点锚点) => `  { id: ${字面量(项.id)}, 设施类型: ${字面量(项.设施类型)}, x: ${项.x}, z: ${项.z}, 半径: ${项.半径}, 派生规则: ${字面量(项.派生规则)}, 派生依据: ${字面量(项.派生依据)}, 来源: ${字面量(项.来源)}, 兼用类型: ${字面量(项.兼用类型)}, 室内: ${项.室内}, 需要几何: ${项.需要几何}, 来源注册表: ${字面量(项.来源注册表)} }`);
  return `import type { 地点锚点 } from './世界锚点派生.js';
import type { 设施类型 } from './任务数据.js';

export type 世界锚点 = 地点锚点;

export const 世界锚点表: readonly 世界锚点[] = Object.freeze([
${行.join(',\n')}
]);

export const 世界锚点总数 = 世界锚点表.length;

const 锚点索引 = new Map(世界锚点表.map((锚点) => [锚点.id, 锚点]));
const 类型索引 = new Map<设施类型, 世界锚点[]>();
for (const 锚点 of 世界锚点表) {
  const 列表 = 类型索引.get(锚点.设施类型);
  if (列表) 列表.push(锚点);
  else 类型索引.set(锚点.设施类型, [锚点]);
}

export function 按编号取世界锚点(id: unknown): 世界锚点 | null {
  return typeof id === 'string' ? 锚点索引.get(id) ?? null : null;
}

export function 按类型取世界锚点(类型: 设施类型): readonly 世界锚点[] {
  return 类型索引.get(类型) ?? [];
}
`;
}

async function 生成绑定表文本(): Promise<string> {
  const { 生成全部绑定 } = await import('../shared/domain/任务地点绑定.js');
  const 绑定 = 生成全部绑定();
  const 行 = 绑定.map((项) => `  [${字面量(项.任务id)}, ${项.步骤序号}, ${字面量(项.设施类型)}, ${字面量(项.锚点id)}]`);
  return `import type { 设施类型 } from './任务数据.js';

export const 绑定表版本 = 2;

export type 固化绑定项 = readonly [任务id: string, 步骤序号: number, 设施类型: 设施类型, 锚点id: string];

export const 固化绑定表: readonly 固化绑定项[] = Object.freeze([
${行.join(',\n')}
]);
`;
}

function 写入或比对(相对路径: string, 内容: string): boolean {
  const 路径 = resolve(根, 相对路径);
  const 旧 = existsSync(路径) ? readFileSync(路径, 'utf8') : '';
  if (检查模式) {
    if (旧 !== 内容) {
      console.error(`产物不一致：${相对路径}`);
      return false;
    }
    console.log(`一致：${相对路径}`);
    return true;
  }
  writeFileSync(路径, 内容, 'utf8');
  console.log(`已写入：${相对路径}`);
  return true;
}

const 结果: boolean[] = [];
结果.push(写入或比对('shared/domain/世界锚点表.ts', 生成世界锚点表()));
const 绑定文本 = await 生成绑定表文本();
结果.push(写入或比对('shared/domain/任务绑定表.ts', 绑定文本));
const 类型数 = Object.keys(类型规格表).length;
console.log(`类型规格 ${类型数} 类，锚点 ${世界锚点派生().length} 条`);
if (结果.some((项) => !项)) process.exit(1);
