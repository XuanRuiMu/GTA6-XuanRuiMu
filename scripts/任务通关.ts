import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { 执行任务通关, 渲染通报表, 归类卡住原因, 自动原型集合, 步骤锚点 } from './任务通关驱动器.js';

function 时戳(): string {
  const 现在 = new Date();
  const 补 = (值: number) => String(值).padStart(2, '0');
  return `${现在.getFullYear()}${补(现在.getMonth() + 1)}${补(现在.getDate())}-${补(现在.getHours())}${补(现在.getMinutes())}${补(现在.getSeconds())}`;
}

const 报告 = 执行任务通关({ 静默: true });
const 表 = 渲染通报表(报告);
const 目录 = resolve('临时文件/任务通关');
mkdirSync(目录, { recursive: true });
const 文件 = 时戳();
writeFileSync(resolve(目录, `${文件}.json`), JSON.stringify(报告, null, 2), 'utf8');

const 原因统计 = new Map<string, number>();
for (const 项 of 报告.卡住) 原因统计.set(String(项.原因 ?? '未知'), (原因统计.get(String(项.原因 ?? '未知')) ?? 0) + 1);
const 原型统计 = new Map<string, number>();
for (const 项 of 报告.卡住) if (项.卡在原型) 原型统计.set(项.卡在原型, (原型统计.get(项.卡在原型) ?? 0) + 1);

const 摘要 = [
  `可自动通关：${报告.通关数} / ${报告.总数}`,
  `接取失败：${报告.接取失败}，前置未满足：${报告.前置未满足}，卡住：${报告.卡住.length}`,
  '',
  '卡住原因：' + [...原因统计.entries()].map(([名, 数]) => `${名} ${数}`).join('，'),
  '卡住原型：' + [...原型统计.entries()].map(([名, 数]) => `${名} ${数}`).join('，'),
  '',
  '自动原型：' + [...自动原型集合].join('、')
].join('\n');

writeFileSync(resolve(目录, `${文件}.md`), `# 任务通关报告\n\n${摘要}\n\n${表}\n`, 'utf8');
console.log(摘要);
console.log('');
console.log(表.split('\n').slice(0, 3).join('\n'));
console.log('');
for (const 项 of 报告.卡住.slice(0, 40)) console.log(`${项.id} ${项.名称} 步骤${项.卡在步骤}/${项.步骤数} ${项.卡在原型 ?? ''} ${项.原因 ?? ''} ${项.明细}`);
console.log('');
console.log(`报告：临时文件/任务通关/${文件}.json 与 .md`);
void 归类卡住原因;
void 步骤锚点;
