import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { 文本 as 中文表 } from '../../client/locales/zh-CN.js';
import { 文本 as 英文表 } from '../../client/locales/en-US.js';

class 假存储 {
  private readonly 数据 = new Map<string, string>();
  getItem(键: string): string | null { return this.数据.get(键) ?? null; }
  setItem(键: string, 值: string): void { this.数据.set(键, String(值)); }
  removeItem(键: string): void { this.数据.delete(键); }
}

Object.defineProperty(globalThis, 'localStorage', { value: new 假存储(), configurable: true, writable: true });
Object.defineProperty(globalThis, 'sessionStorage', { value: new 假存储(), configurable: true, writable: true });

const 账号 = await import('../../client/ui/账号数据.js');
const 卡片 = await import('../../client/ui/认证卡片.js');
const 项目根 = fileURLToPath(new URL('../../', import.meta.url));
const 读 = (路径: string): string => readFileSync(`${项目根}${路径}`, 'utf8');

const 合法 = (区号: string, 本地号: string): boolean => 账号.判定本地号(区号, 本地号).合法;

test('大陆号_十一位一三到一九开头_长度与前缀各拦一类', () => {
  assert.equal(合法('86', '13800138000'), true);
  assert.equal(合法('86', '19912345678'), true);
  assert.equal(合法('86', '12800138000'), false);
  assert.equal(合法('86', '1380013800'), false);
  assert.equal(合法('86', '138001380001'), false);
  assert.equal(合法('86', ''), false);
  assert.equal(账号.国际手机号('86', '13800138000'), '+8613800138000');
  assert.equal(账号.是否大陆号('+8613800138000'), true);
  assert.equal(账号.是否大陆号('+85291234567'), false);
});

test('美国号_十位不能带长途零', () => {
  assert.equal(合法('1', '2125550123'), true);
  assert.equal(账号.国际手机号('1', '2125550123'), '+12125550123');
  assert.equal(合法('1', '02125550123'), false);
  assert.equal(合法('1', '212555012'), false);
  assert.equal(合法('1', '21255501234'), false);
});

test('英国号_零前缀被剥掉仍合法_短号拒绝', () => {
  assert.equal(合法('44', '7911123456'), true);
  assert.equal(合法('44', '07911123456'), true);
  assert.equal(账号.国际手机号('44', '07911123456'), '+447911123456');
  assert.equal(合法('44', '79111234'), false);
  assert.equal(合法('44', '0911111111'), false);
});

test('香港号_八位且首位非一二三_前导零不认', () => {
  assert.equal(合法('852', '91234567'), true);
  assert.equal(账号.国际手机号('852', '91234567'), '+85291234567');
  assert.equal(合法('852', '12345678'), false);
  assert.equal(合法('852', '912345678'), false);
});

test('台湾号_九位带零前缀可归一', () => {
  assert.equal(合法('886', '912345678'), true);
  assert.equal(合法('886', '0912345678'), true);
  assert.equal(账号.国际手机号('886', '0912345678'), '+886912345678');
  assert.equal(合法('886', '123456789'), false);
  assert.equal(合法('886', '91234567'), false);
});

test('全角数字_五地一律拒绝', () => {
  assert.equal(合法('86', '１３８００１３８０００'), false);
  assert.equal(合法('1', '２１２５５５０１２３'), false);
  assert.equal(合法('44', '７９１１１２３４５６'), false);
  assert.equal(合法('852', '９１２３４５６７'), false);
  assert.equal(合法('886', '０９１２３４５６７８'), false);
  assert.equal(账号.本地数字('１３８'), '');
});

test('空格_本地输入按数字重排_国际串不容空格', () => {
  assert.equal(合法('86', '138 0013 8000'), true);
  assert.equal(账号.国际手机号('86', '138 0013 8000'), '+8613800138000');
  assert.equal(账号.判定国际号('+86 13800138000').合法, false);
  assert.equal(账号.判定国际号('+ 85291234567').合法, false);
  assert.equal(合法('852', '   '), false);
});

test('加号_本地字段自带加号视为错填_组国际号补加号', () => {
  assert.equal(账号.组国际号('86', '13800138000'), '+8613800138000');
  assert.equal(账号.组国际号('86', ''), '');
  assert.equal(合法('86', '+8613800138000'), false);
  assert.equal(合法('852', '+85291234567'), false);
  assert.equal(账号.判定国际号('8613800138000').合法, false);
  assert.equal(账号.判定国际号('+8613800138000').合法, true);
  assert.equal(账号.归一本号码('852', '+85291234567'), '91234567');
  assert.equal(账号.归一本号码('86', '8613800138000'), '13800138000');
  assert.equal(账号.归一本号码('86', '13800138000'), '13800138000');
});

test('区号表_中国置顶_其余按中文名拼音排_同号组主国在前', () => {
  assert.equal(账号.区号列表[0].区号, '86');
  assert.equal(账号.区号列表[0].国家, 'CN');
  assert.ok(账号.区号列表.length >= 200);
  const 序号 = (名: string): number => 账号.区号列表.findIndex(项 => 项.名称.startsWith(名));
  assert.ok(序号('美国') < 序号('加拿大'), '＋1 组内美国在前');
  assert.ok(序号('阿尔巴尼亚') < 序号('阿尔及利亚'), '按拼音而非区号排');
  assert.equal(账号.区号最长字符(), 3);
  assert.deepEqual(账号.拆分手机号('+852 9123 4567'), { 区号: '852', 本地号: '91234567' });
  assert.equal(账号.拆分手机号('123'), null);
  assert.equal(账号.区号可用('852'), true);
  assert.equal(账号.区号可用('999'), false);
});

test('注册门禁_境外面板免验证码_其余同大陆口径', () => {
  const 今天 = new Date(2026, 11, 3);
  assert.equal(卡片.可境外注册提交('+85291234567', '露西亚', 'a12345678', '2000-01-01', true, 今天), true);
  assert.equal(卡片.可境外注册提交('+85291234567', '露西亚', 'a12345678', '2000-01-01', false, 今天), false);
  assert.equal(卡片.可境外注册提交('', '露西亚', 'a12345678', '2000-01-01', true, 今天), false);
  assert.equal(卡片.可境外注册提交('+85291234567', '', 'a12345678', '2000-01-01', true, 今天), false);
  assert.equal(卡片.可境外注册提交('+85291234567', '露西亚', '', '2000-01-01', true, 今天), false);
  assert.equal(卡片.可境外注册提交('+85291234567', '露西亚', 'a12345678', '2012-01-01', true, 今天), false);
  assert.equal(卡片.可境外注册提交('+85291234567', '露西亚', 'a12345678', '', true, 今天), false);
  assert.equal(卡片.可注册提交('13800138000', '', '露西亚', 'a12345678', '2000-01-01', true, 今天), false);
  assert.equal(卡片.可注册提交('13800138000', '123456', '露西亚', 'a12345678', '2000-01-01', true, 今天), true);
  assert.equal(卡片.切换方向('注册', '非大陆'), '左');
  assert.equal(卡片.切换方向('非大陆', '注册'), '右');
  assert.equal(卡片.切换方向('非大陆', '找回'), '左');
});

test('非大陆面板_字段齐备_入口在注册页_默认香港且排除大陆', () => {
  const 页面 = 读('index.html');
  for (const 编号 of ['rz-feidalu', 'rz-feidalu-quhao', 'rz-feidalu-tel', 'rz-feidalu-name', 'rz-feidalu-pwd', 'rz-feidalu-birth', 'rz-feidalu-consent', 'rz-feidalu-submit', 'rz-feidalu-back']) {
    assert.ok(页面.includes(`id="${编号}"`), `缺少 ${编号}`);
  }
  assert.ok(/id="rz-feidalu"[^>]*hidden/.test(页面));
  assert.ok(/id="rz-feidalu-quhao"[^>]*data-区号="852"/.test(页面));
  assert.ok(/id="rz-reg-tel"[^>]*maxlength="11"/.test(页面));
  assert.ok(页面.includes('id="rz-reg-quhao"') && !/id="rz-reg-quhao"[^>]*aria-haspopup/.test(页面), '注册页的区号钮改成进入非大陆面板');
  assert.ok(页面.includes('data-i18n="认证.非大陆注册标题"'));
  assert.ok(页面.includes('data-i18n="认证.返回大陆注册"'));
  const 源码 = 读('client/ui/认证卡片.ts');
  assert.ok(源码.includes("钥匙 === '非大陆' ? 区号列表.filter(项 => 项.区号 !== 大陆区号) : 区号列表"));
  assert.ok(源码.includes('境外: true'));
  assert.ok(源码.includes("验证码: ''"));
});

test('文案_与和我恋爱吧同文同键', () => {
  const 中文: Record<string, string> = 中文表;
  const 英文: Record<string, string> = 英文表;
  assert.equal(中文['认证.手机号格式不正确'], '手机号格式不正确，请检查。这号码我认不出来。');
  assert.equal(中文['认证.非大陆注册标题'], '非大陆手机号注册');
  assert.equal(中文['认证.返回大陆注册'], '返回大陆手机号注册');
  assert.equal(中文['认证.非86手机号'], '非+86手机号');
  for (const 键 of ['认证.手机号格式不正确', '认证.非大陆注册标题', '认证.返回大陆注册']) {
    assert.notEqual(英文[键], undefined, `英文缺文案 ${键}`);
  }
  const 源码 = 读('client/ui/认证卡片.ts');
  assert.ok(!源码.includes("取文本('手机号格式错误')"), '登录注册统一用新文案键');
});
