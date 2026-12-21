import { 本地账号桥, type 账号桥 } from './账号桥接.js';
import { 共享账号桥 } from './共享账号桥.js';
import { 建存档库, 本地权威库路径, type 存档库, type 存档库日志 } from './存档库.js';

export function 装配持久化(选项: { 桥?: 账号桥; 存档库?: 存档库; 账号模式: 'shared' | 'local'; 日志: 存档库日志 }): { 桥: 账号桥; 存档库: 存档库 } {
  const 连接串 = 选项.账号模式 === 'shared' ? process.env.GTA6_DATABASE_URL ?? process.env.DATABASE_URL : undefined;
  const 桥库 = 选项.桥?.存档库;
  if (桥库 && 选项.存档库 && 桥库 !== 选项.存档库) 选项.日志('warn', '存档库与账号桥的Store不一致_以账号桥的Store为准', {});
  const 存档库 = 桥库 ?? 选项.存档库 ?? 建存档库({ 连接串, 路径: 选项.账号模式 === 'shared' ? undefined : 本地权威库路径(), 日志: 选项.日志 });
  const 桥 = 选项.桥 ?? (选项.账号模式 === 'shared' ? 共享账号桥({ 存档库, 日志: 选项.日志 }) : 本地账号桥({ 存档库 }));
  return { 桥, 存档库 };
}
