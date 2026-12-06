const fs = require('node:fs');
const path = require('node:path');

const 模式表 = Object.freeze(['全屏', '无边框', '窗口化']);
const 默认模式 = '全屏';

const 别名 = new Map([
  ['全屏', '全屏'],
  ['fullscreen', '全屏'],
  ['无边框', '无边框'],
  ['frameless', '无边框'],
  ['borderless', '无边框'],
  ['窗口化', '窗口化'],
  ['windowed', '窗口化'],
  ['window', '窗口化']
]);

function 归一模式(值) {
  const 键 = String(值 ?? '').trim();
  return 别名.get(键) ?? 别名.get(键.toLowerCase()) ?? null;
}

function 下一模式(参见) {
  const 当前 = 归一模式(参见) ?? 默认模式;
  return 模式表[(模式表.indexOf(当前) + 1) % 模式表.length];
}

function 读取模式(文件路径) {
  try {
    const 内容 = JSON.parse(fs.readFileSync(文件路径, 'utf8'));
    return 归一模式(内容 && typeof 内容 === 'object' ? 内容.模式 : null) ?? 默认模式;
  } catch {
    return 默认模式;
  }
}

function 写入模式(文件路径, 模式) {
  const 规范 = 归一模式(模式) ?? 默认模式;
  try {
    fs.mkdirSync(path.dirname(文件路径), { recursive: true });
    fs.writeFileSync(文件路径, `${JSON.stringify({ 模式: 规范 }, null, 2)}\n`, 'utf8');
    return 规范;
  } catch {
    return 规范;
  }
}

module.exports = { 模式表, 默认模式, 归一模式, 下一模式, 读取模式, 写入模式 };
