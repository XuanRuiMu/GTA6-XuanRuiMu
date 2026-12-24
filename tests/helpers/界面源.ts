import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const 项目根 = fileURLToPath(new URL('../../', import.meta.url));

function 收集Vue(目录: string, 结果: string[] = []): string[] {
  if (!existsSync(目录)) return 结果;
  for (const 项 of readdirSync(目录)) {
    const 全 = join(目录, 项);
    if (statSync(全).isDirectory()) 收集Vue(全, 结果);
    else if (项.endsWith('.vue')) 结果.push(全);
  }
  return 结果;
}

function 归一(文本: string): string {
  return 文本.replace(/\r\n/g, '\n');
}

export function 读界面源(...相对路径: string[]): string {
  const 片段 = [归一(readFileSync(join(项目根, 'index.html'), 'utf8'))];
  if (相对路径.length > 0) {
    for (const 路径 of 相对路径) 片段.push(归一(readFileSync(join(项目根, 路径), 'utf8')));
    return 片段.join('\n');
  }
  for (const 文件 of 收集Vue(join(项目根, 'client/ui/界面')).sort()) 片段.push(归一(readFileSync(文件, 'utf8')));
  return 片段.join('\n');
}
