const fs = require('node:fs');
const path = require('node:path');
const { 记录静默异常 } = require('./静默异常.cjs');

const 令牌键 = Object.freeze(['令牌', '刷新令牌', '刷新令牌ID']);
const 开关键 = Object.freeze(['自动登录', '记住账号', '记住密码']);
const 账号键 = '记住的账号';
const 令牌长度上限 = 4096;
const 区号式 = /^\d{1,4}$/;
const 本地号式 = /^\d{1,20}$/;
const 清除补丁 = Object.freeze({ ...Object.fromEntries(令牌键.map((键) => [键, ''])), [开关键[0]]: false, [开关键[2]]: false });

const 是普通对象 = (值) => Boolean(值) && typeof 值 === 'object' && !Array.isArray(值);

function 归一令牌(值) {
  if (typeof 值 !== 'string' || 值.length > 令牌长度上限) return null;
  return /[\u0000-\u0020\u007f]/.test(值) ? null : 值;
}

function 归一账号(值) {
  if (!是普通对象(值)) return null;
  const 区号 = 值.区号;
  const 本地号 = 值.本地号;
  if (typeof 区号 !== 'string' || !区号式.test(区号)) return null;
  if (typeof 本地号 !== 'string' || !本地号式.test(本地号)) return null;
  return { 区号, 本地号 };
}

function 归一登录信息(原始) {
  if (!是普通对象(原始)) return { 信息: null, 问题: ['整体'], 未知: false };
  const 信息 = {};
  const 问题 = [];
  let 识别 = 0;
  for (const 键 of 令牌键) {
    if (!Object.hasOwn(原始, 键)) continue;
    识别 += 1;
    const 值 = 归一令牌(原始[键]);
    if (值 === null) 问题.push(键);
    else 信息[键] = 值;
  }
  for (const 键 of 开关键) {
    if (!Object.hasOwn(原始, 键)) continue;
    识别 += 1;
    if (typeof 原始[键] === 'boolean') 信息[键] = 原始[键];
    else 问题.push(键);
  }
  if (Object.hasOwn(原始, 账号键)) {
    识别 += 1;
    if (原始[账号键] === null) 信息[账号键] = null;
    else {
      const 账号 = 归一账号(原始[账号键]);
      if (账号) 信息[账号键] = 账号;
      else 问题.push(账号键);
    }
  }
  const 未知 = 识别 === 0 && Object.keys(原始).length > 0;
  return { 信息: Object.keys(信息).length === 0 ? null : 信息, 问题, 未知 };
}

function 读快照(路径) {
  let 原文;
  try {
    原文 = fs.readFileSync(路径, 'utf8');
  } catch (错误) {
    return { 信息: null, 问题: [], 损坏: false, 未知: false, 原因: '', 原文: null, 读取失败码: (错误 && 错误.code) || 'EUNKNOWN' };
  }
  const 文本 = 原文.replace(/^\uFEFF/, '');
  if (文本.includes('\uFFFD')) return { 信息: null, 问题: [], 损坏: true, 未知: false, 原因: '编码', 原文, 读取失败码: '' };
  let 解析;
  try {
    解析 = JSON.parse(文本);
  } catch {
    return { 信息: null, 问题: [], 损坏: true, 未知: false, 原因: '解析', 原文, 读取失败码: '' };
  }
  const 归一 = 归一登录信息(解析);
  return { 信息: 归一.信息, 问题: 归一.问题, 损坏: false, 未知: 归一.未知, 原因: '', 原文, 读取失败码: '' };
}

function 建登录存储({ 路径, 告警 = () => {} }) {
  let 内存;
  let 读失败码 = '';
  let 磁盘原文 = null;
  let 队列 = Promise.resolve();
  let 已清扫 = false;

  const 通知 = (码, 细节, 级别) => 告警(码, 细节, 级别 || 'warn');

  function 清扫残留() {
    if (已清扫) return;
    已清扫 = true;
    const 目录 = path.dirname(路径);
    const 前缀 = `${path.basename(路径)}.`;
    let 名单;
    try { 名单 = fs.readdirSync(目录); } catch (错误) { 记录静默异常('登录存储', '临时目录读取失败', 错误, { 频控: 20 }); return; }
    for (const 名 of 名单) {
      if (!名.startsWith(前缀) || !名.endsWith('.tmp')) continue;
      try { fs.rmSync(path.join(目录, 名), { force: true }); } catch (错误) { 记录静默异常('登录存储', '残留临时文件删除失败', 错误, { 频控: 20 }); }
    }
  }

  function 建临时(文本) {
    const 临时 = `${路径}.${process.pid}.tmp`;
    let 句柄 = null;
    try {
      fs.mkdirSync(path.dirname(路径), { recursive: true });
      句柄 = fs.openSync(临时, 'w', 0o600);
      fs.writeFileSync(句柄, 文本);
      fs.fsyncSync(句柄);
      fs.closeSync(句柄);
      句柄 = null;
      return { 临时, 码: '' };
    } catch (错误) {
      if (句柄 !== null) { try { fs.closeSync(句柄); } catch (错误) { 记录静默异常('登录存储', '临时句柄关闭失败', 错误, { 频控: 20 }); } }
      try { fs.rmSync(临时, { force: true }); } catch (错误) { 记录静默异常('登录存储', '临时文件删除失败', 错误, { 频控: 20 }); }
      return { 临时: '', 码: (错误 && 错误.code) || 'EUNKNOWN' };
    }
  }

  function 落定(临时) {
    try {
      fs.renameSync(临时, 路径);
      return { 成功: true, 码: '' };
    } catch (错误) {
      try { fs.rmSync(临时, { force: true }); } catch (错误) { 记录静默异常('登录存储', '临时文件删除失败', 错误, { 频控: 20 }); }
      return { 成功: false, 码: (错误 && 错误.code) || 'EUNKNOWN' };
    }
  }

  function 落盘投影(记录) {
    const 投影 = { ...记录 };
    if (记录[开关键[0]] === false) for (const 键 of 令牌键) 投影[键] = '';
    return 投影;
  }

  function 写盘(记录) {
    const 文本 = JSON.stringify(落盘投影(记录));
    if (文本 === 磁盘原文) return { 已写入: false, 原因: '无变化' };
    const 临时 = 建临时(文本);
    if (!临时.临时) {
      通知('登录文件写入失败', { 码: 临时.码 }, 'error');
      return { 已写入: false, 原因: '写入失败' };
    }
    const 定 = 落定(临时.临时);
    if (!定.成功) {
      通知('登录文件写入失败', { 码: 定.码 }, 'error');
      return { 已写入: false, 原因: '写入失败' };
    }
    磁盘原文 = 文本;
    return { 已写入: true, 原因: '' };
  }

  function 备份旧(原因, 字节) {
    if (字节 === 0) return '';
    const 备份 = `${路径}.bak`;
    try {
      fs.copyFileSync(路径, 备份);
      return path.basename(备份);
    } catch (错误) {
      通知('登录文件备份失败', { 原因, 码: (错误 && 错误.code) || '' }, 'warn');
      return '';
    }
  }

  function 修复(信息, 原因, 字节) {
    const 文本 = JSON.stringify(落盘投影(信息));
    const 临时 = 建临时(文本);
    if (!临时.临时) {
      通知('登录文件修复失败', { 阶段: '临时写入', 码: 临时.码 }, 'error');
      return;
    }
    const 备份 = 备份旧(原因, 字节);
    通知('登录文件损坏', { 原因, 备份 }, 'warn');
    try { fs.chmodSync(路径, 0o666); } catch (错误) { 记录静默异常('登录存储', '权限放宽失败', 错误, { 频控: 20 }); }
    const 定 = 落定(临时.临时);
    if (!定.成功) {
      通知('登录文件修复失败', { 阶段: '替换', 码: 定.码 }, 'error');
      return;
    }
    磁盘原文 = 文本;
  }

  function 读盘() {
    清扫残留();
    const 快照 = 读快照(路径);
    if (快照.读取失败码) {
      磁盘原文 = null;
      if (快照.读取失败码 === 'ENOENT') {
        读失败码 = '';
        return null;
      }
      读失败码 = 快照.读取失败码;
      通知('登录文件读取失败', { 码: 读失败码 }, 'error');
      return null;
    }
    读失败码 = '';
    if (快照.损坏 || 快照.未知 || 快照.问题.length > 0) {
      const 原因 = 快照.损坏 ? 快照.原因 : 快照.未知 ? '无法识别' : `字段无效:${快照.问题.join('|')}`;
      const 字节 = Buffer.byteLength(快照.原文 || '');
      if (快照.信息) {
        修复(快照.信息, 原因, 字节);
      } else {
        const 备份 = 备份旧(原因, 字节);
        通知('登录文件损坏', { 原因, 备份 }, 'warn');
        磁盘原文 = null;
        if (字节 === 0) {
          try { fs.rmSync(路径, { force: true }); } catch (错误) { 记录静默异常('登录存储', '损坏空文件删除失败', 错误, { 频控: 20 }); }
        }
      }
      return 快照.信息;
    }
    磁盘原文 = 快照.原文;
    return 快照.信息;
  }

  function 快照() {
    if (内存 === undefined) 内存 = 读盘();
    if (!内存) return null;
    const 账号 = 内存[账号键];
    return 账号 ? { ...内存, [账号键]: { ...账号 } } : { ...内存 };
  }

  function 重试读盘() {
    内存 = 读盘();
  }

  function 排队(任务) {
    const 结果 = 队列.then(任务, 任务);
    队列 = 结果.then(() => undefined, () => undefined);
    return 结果;
  }

  async function 写入(补丁) {
    return 排队(() => {
      if (!是普通对象(补丁)) {
        通知('登录补丁无效', { 原因: '整体' }, 'warn');
        return { 已写入: false, 信息: 快照(), 原因: '补丁无效' };
      }
      if (读失败码) {
        重试读盘();
        if (读失败码) {
          通知('登录文件读取失败拒绝写入', { 码: 读失败码 }, 'error');
          return { 已写入: false, 信息: null, 原因: '读取失败' };
        }
      }
      const 归一 = 归一登录信息(补丁);
      if (归一.问题.length > 0) 通知('登录补丁字段无效', { 字段: 归一.问题.join('|') }, 'warn');
      const 合并 = { ...(快照() ?? {}), ...(归一.信息 ?? {}) };
      if (Object.keys(合并).length === 0) return { 已写入: false, 信息: null, 原因: '空补丁' };
      内存 = 合并;
      const 写结果 = 写盘(合并);
      return { 已写入: 写结果.已写入, 信息: 快照(), 原因: 写结果.原因 };
    });
  }

  function 删除文件() {
    try { fs.chmodSync(路径, 0o666); } catch (错误) { 记录静默异常('登录存储', '权限放宽失败', 错误, { 频控: 20 }); }
    try {
      fs.rmSync(路径, { force: true });
      磁盘原文 = null;
      return { 成功: true, 码: '' };
    } catch (错误) {
      return { 成功: false, 码: (错误 && 错误.code) || '' };
    }
  }

  function 隔离文件() {
    const 隔离 = `${路径}.未清除-${Date.now()}`;
    try { fs.chmodSync(路径, 0o666); } catch (错误) { 记录静默异常('登录存储', '权限放宽失败', 错误, { 频控: 20 }); }
    try {
      fs.renameSync(路径, 隔离);
    } catch (错误) {
      return { 成功: false, 码: (错误 && 错误.code) || '' };
    }
    磁盘原文 = null;
    try { fs.rmSync(隔离, { force: true }); } catch {
      通知('登录文件隔离残留', { 名: path.basename(隔离) }, 'warn');
    }
    return { 成功: true, 码: '' };
  }

  function 清备份() {
    const 备份 = `${路径}.bak`;
    try { fs.chmodSync(备份, 0o666); } catch (错误) { 记录静默异常('登录存储', '备份权限放宽失败', 错误, { 频控: 20 }); }
    try {
      fs.rmSync(备份, { force: true });
    } catch (错误) {
      通知('登录备份清除失败', { 码: (错误 && 错误.code) || '' }, 'warn');
    }
  }

  async function 清除() {
    return 排队(() => {
      const 原记录 = 快照();
      const 合并 = { ...(原记录 ?? {}), ...清除补丁 };
      内存 = 合并;
      const 写结果 = 读失败码 ? { 已写入: false, 原因: '读取失败' } : 写盘(合并);
      if (写结果.已写入 || 写结果.原因 === '无变化') {
        清备份();
        return { 已写入: true, 信息: 快照(), 原因: 写结果.原因 };
      }
      const 删 = 删除文件();
      if (删.成功) {
        清备份();
        return { 已写入: true, 信息: 快照(), 原因: '已删除' };
      }
      const 移 = 隔离文件();
      if (移.成功) {
        清备份();
        return { 已写入: true, 信息: 快照(), 原因: '已隔离' };
      }
      内存 = 原记录;
      通知('登录清除失败', { 写: 写结果.原因, 删: 删.码, 移: 移.码 }, 'error');
      return { 已写入: false, 信息: 快照(), 原因: '清除失败' };
    });
  }

  return { 读取: 快照, 写入, 清除 };
}

module.exports = { 建登录存储, 读快照, 归一登录信息, 清除补丁 };
