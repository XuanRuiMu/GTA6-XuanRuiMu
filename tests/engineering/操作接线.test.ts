import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const 读 = (相对: string) => readFileSync(new URL(`../../${相对}`, import.meta.url), 'utf8');

const 触屏文件 = 读('client/world/js/触屏控制.js');
const 主入口文件 = 读('client/world/js/主入口.js');
const 世界客户端文件 = 读('client/gameplay/世界客户端.ts');
const 车辆手感文件 = 读('client/world/js/车辆手感.js');
const 控制器文件 = 读('client/world/js/控制器.js');
const 活CSS = 读('client/ui/基础样式.css');
const 页面 = 读('index.html');

test('触屏_攻击键接进战斗输入总线而不是一律发 held=true', () => {
  assert.ok(!触屏文件.includes('held: true'), '触屏不许再无条件发 held=true');
  assert.ok(触屏文件.includes('总线.设置键鼠({ 射击: true })') && 触屏文件.includes('总线.设置键鼠({ 射击: false })'), '触屏攻击必须走战斗输入总线的按下/松开');
  assert.ok(触屏文件.includes('held: 武器可连发(武器)'), '总线缺席时的兜底也要按武器是否连发决定 held');
  assert.ok(主入口文件.includes('touchControls.设置战斗输入(战斗输入)'), '主入口必须把战斗输入总线交给触屏控制');
});

test('触屏_摇杆右手样式进的是被 index 引用的那份 CSS', () => {
  assert.ok(页面.includes('client/ui/基础样式.css'), '生产页面引用的是基础样式');
  assert.ok(活CSS.includes('#touch-controls.摇杆右手'), '活文件必须带摇杆右手规则');
  assert.ok(活CSS.includes('#touch-controls.摇杆右手 .touch-hotbar'), '摇杆右手时快捷栏必须让开摇杆拇指区');
  assert.ok(活CSS.includes(".touch-action[data-touch-action='attack']"), '活文件必须带短屏攻击键尺寸');
});

test('加载遮罩_基础规则留在基础样式且入口只做覆盖', () => {
  const 基础 = 活CSS.slice(活CSS.indexOf('#loading-overlay {'), 活CSS.indexOf('@keyframes loader-data'));
  assert.ok(基础.includes('z-index: 100;'), '加载遮罩基础层级必须留在基础样式');
  for (const 选择器 of ['.loader {', '.loader-title {', '.loader-track {', '.loader-fill {', '#loading-status {']) {
    assert.ok(基础.includes(选择器), `基础样式 基础规则缺少 ${选择器}`);
  }
  const 入口 = 读('client/ui/入口.css');
  assert.ok(入口.includes('#loading-overlay {'), '入口.css 必须有加载遮罩覆盖');
  assert.ok(入口.includes('var(--外观-'), '入口.css 加载遮罩覆盖必须走外观令牌');
  assert.equal(/#loading-overlay\s*\{[^}]*z-index\s*:/.test(入口), false, '入口.css 不得重写加载遮罩 z-index');
});

test('空手_世界客户端监听 leonida:punch 并发出独立近战意图', () => {
  assert.ok(世界客户端文件.includes("addEventListener('leonida:punch', this.处理近战)"));
  assert.ok(世界客户端文件.includes("removeEventListener('leonida:punch', this.处理近战)"));
  const 起点 = 世界客户端文件.indexOf('处理近战 = (event: Event) =>');
  assert.ok(起点 > 0);
  const 块 = 世界客户端文件.slice(起点, 起点 + 400);
  assert.ok(块.includes("this.发送('combat:melee', { 招式 })"), '拳头必须走独立近战事件');
  assert.ok(!块.includes("combat:shoot"), '拳头不得复用枪械射击事件');
  assert.ok(块.includes("detail?.招式 === '重击' ? '重击' : '轻击'"), '招式只认轻击与重击两档');
});

test('车辆_型号从服务端快照接进本地车实体并驱动抓地', () => {
  assert.ok(控制器文件.includes('取抓地参数(c.车辆型号).横向加速度上限'), '控制器按车型取横向抓地上限');
  assert.ok(控制器文件.includes('ent.车辆型号 = 车型抓地型号(型号)'), '收到服务端型号必须写到本地车实体');
  assert.ok(控制器文件.includes('车辆过弯需求()'), '控制器必须暴露按输入转向角算的过弯需求');
  assert.ok(车辆手感文件.includes('控制.车辆过弯需求()'), '车辆手感按输入转向量算需求，不看实际 heading 差分');
  assert.ok(!车辆手感文件.includes('结算过弯(位移 * 转向率'), '不许退回按实际转向率算需求');
});

test('本地车_积分开关只走仅预测位而不吃动画时间', () => {
  assert.ok(控制器文件.includes('updateCar(dt, 仅预测 = false)'), 'updateCar 第二参是仅预测开关');
  assert.ok(!控制器文件.includes('this.updateCar(dt, elapsed)'), '本地车不许把 elapsed 传进仅预测位');
  const 起点 = 控制器文件.indexOf('this.updateServerCar(dt);');
  assert.ok(起点 > 0);
  const 分支 = 控制器文件.slice(起点, 起点 + 120);
  assert.ok(分支.includes('this.updateServerCar(dt);'), '在线车继续走服务端位置预测');
  assert.ok(分支.includes('else this.updateCar(dt);'), '离线本地车必须写回位置');
  assert.ok(控制器文件.includes('this.updateCar(0.05, true)'), '仅预测的调用点保留显式开关');
});
