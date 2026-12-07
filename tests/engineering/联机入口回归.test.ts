import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { 文本 as 中文 } from '../../client/locales/zh-CN.js';
import { 文本 as 英文 } from '../../client/locales/en-US.js';
import { 设置标签定义 } from '../../client/ui/设置与引导.js';

const 中文表: Record<string, string> = 中文;
const 英文表: Record<string, string> = 英文;
const 项目根 = fileURLToPath(new URL('../../', import.meta.url));
const 读文件 = (路径: string): string => readFileSync(`${项目根}${路径}`, 'utf8');

const 页面 = 读文件('index.html');
const 暂停源码 = 读文件('client/ui/暂停菜单.ts');
const 设置源码 = 读文件('client/ui/设置与引导.ts');
const 账号源码 = 读文件('client/ui/账号界面.ts');
const HUD样式 = 读文件('client/ui/实机HUD.css');

test('暂停菜单_联机页签整页存在且按钮接线齐全', () => {
  assert.ok(页面.includes('id="pause-menu-online"'), '主菜单缺少联机入口');
  assert.ok(页面.includes('pause-menu-extra'), '联机入口需要扩展项样式类');
  const 联机起点 = 页面.indexOf('id="pause-page-联机"');
  const 联机页 = 页面.slice(联机起点, 页面.indexOf('</aside>', 联机起点));
  assert.ok(联机页.length > 0, '缺少联机页签整页');
  for (const id of ['pause-players', 'pause-crew', 'pause-friend-list', 'pause-refresh-friends', 'pause-invite', 'pause-friends']) {
    assert.ok(联机页.includes(`id="${id}"`), `联机页缺少元素：${id}`);
  }
  for (const 类名 of ['.pause-online-row', '.pause-list', '.pause-friend', '.pause-actions']) assert.ok(HUD样式.includes(类名), `样式缺失：${类名}`);
  assert.ok(HUD样式.includes('.pause-menu-extra'), '样式缺失：.pause-menu-extra');
  assert.ok(暂停源码.includes("if (编号 === '联机') { this.打开工具页('联机'); return; }"), '联机入口没有打开工具页');
  assert.ok(暂停源码.includes('渲染联机()'), '缺少联机页渲染');
  assert.ok(暂停源码.includes('镜像好友()'), '缺少好友镜像');
  assert.ok(暂停源码.includes('加载好友'), '刷新好友没走真实好友接口');
  assert.ok(暂停源码.includes("'team:invite'") && 暂停源码.includes("'team:accept'"), '邀请按钮没有接真实组队动作');
  assert.ok(暂停源码.includes("'pause-invite'"), '邀请按钮没有绑定');
  assert.ok(暂停源码.includes("'pause-refresh-friends'"), '刷新好友按钮没有绑定');
  assert.ok(暂停源码.includes('组队状态'), '队伍状态没有读取真实联机状态');
  assert.ok(账号源码.includes("'pause-friends'") && 账号源码.includes("'social-panel'"), '打开好友面板按钮没有接线');
});

test('暂停菜单_联机页文案中英齐全且不夹带自拟说明', () => {
  for (const 键 of ['暂停.联机', '暂停.在线玩家', '暂停.队伍状态', '暂停.队伍.无', '暂停.队伍.邀请', '暂停.队伍.已组队', '暂停.邀请组队', '暂停.打开好友面板', '暂停.刷新好友', '暂停.好友空']) {
    assert.notEqual(中文表[键], undefined, `缺少中文：${键}`);
    assert.notEqual(英文表[键], undefined, `缺少英文：${键}`);
  }
});

test('设置_反馈页签存在且提交走真实联机通道', () => {
  const 编号们 = 设置标签定义.map(定义 => 定义.编号);
  assert.equal(编号们.includes('反馈'), true, '设置缺少反馈页签');
  assert.deepEqual(编号们, ['显示', '画面', '音量', '控制', '游戏', '无障碍', '账号', '反馈', '关于']);
  assert.ok(设置源码.includes("this.页面填充(pages, '反馈'"), '反馈页签没有页面');
  assert.ok(设置源码.includes('创建反馈内容()'), '反馈页签没有内容构建');
  assert.ok(设置源码.includes("from './意见反馈.js'"), '反馈页签没有挂载意见反馈模块');
  assert.ok(读文件('client/ui/意见反馈.ts').includes("发送('反馈:提交'"), '反馈没有提交到服务端');
});

test('玩家可见文案_不得出现防御性说明字样', () => {
  const 禁用字样 = ['自拟', '可玩性', '非真实', '派生', '未接入', '尚未提供', '服务器确认', '仅供测试', '内测', '复刻', '联机版', '不代表实际', '待补充', '可核验', '当前项目'];
  const 英文禁用字样 = [/self-authored/, /for playability/i, /not a real (video|item)/i, /is derived/i, /not wired/i, /not yet provided/i, /server-confirmed/i, /for testing only/i, /internal playtest/i, /replica of/i, /placeholder text/i];
  const 命中: string[] = [];
  for (const [键, 值] of Object.entries(中文 as Record<string, string>)) for (const 字样 of 禁用字样) if (值.includes(字样)) 命中.push(`zh-CN ${键}：${值}`);
  for (const [键, 值] of Object.entries(英文 as Record<string, string>)) for (const 规则 of 英文禁用字样) if (规则.test(值)) 命中.push(`en-US ${键}：${值}`);
  assert.deepEqual(命中, [], `玩家可见文案夹带防御性说明：\n${命中.join('\n')}`);
});

test('反多余内容_原版没有的说明与彩蛋仍然保持删除', () => {
  for (const 键 of ['设置.关于说明', '设置.关于作者', '设置.关于公司', '设置.关于语言', '手机.短视频.说明', '统计.标题', '手机.应用.统计', '收藏.彩蛋01', '收藏.彩蛋02']) {
    assert.equal(中文表[键], undefined, `多余的键又回来了：${键}`);
    assert.equal(英文表[键], undefined, `多余的键又回来了：${键}`);
  }
  assert.equal(页面.includes('内测版，所有数值为可玩性自拟数据'), false);
  assert.equal(页面.includes('侠盗猎车手开放世界联机作品'), false, 'meta 不得回退到自拟说明');
  assert.equal(暂停源码.includes('手机.应用.统计'), false, '暂停菜单不得重新渲染手机统计 App');
});
