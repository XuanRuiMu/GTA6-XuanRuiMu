import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { 判定通缉星态, 通缉星态顺序, 空识别, 写入识别 } from '../../shared/domain/通缉领域.js';
import { 识别退场毫秒, 雷达呼出毫秒 } from '../../client/ui/游戏HUD.js';
import { 取载具铭牌 } from '../../shared/domain/载具铭牌.js';
import { 车型车种映射 } from '../../shared/domain/车库领域.js';
import { 载具铭牌可知车型 } from '../../shared/domain/载具铭牌.js';

const 项目根 = fileURLToPath(new URL('../../', import.meta.url));
const HUD源码 = readFileSync(`${项目根}client/ui/游戏HUD.ts`, 'utf8');
const HUD样式 = readFileSync(`${项目根}client/ui/实机HUD.css`, 'utf8');

test('通缉五态_领域函数给出亮灰空心警告全灭', () => {
  assert.deepEqual([...通缉星态顺序], ['亮', '灰', '空心', '警告', '全灭']);
  assert.equal(判定通缉星态('none', 0), '全灭');
  assert.equal(判定通缉星态('active', 4), '亮');
  assert.equal(判定通缉星态('responding', 1), '警告');
  assert.equal(判定通缉星态('responding', 3), '亮');
  assert.equal(判定通缉星态('searching', 3, null), '空心');
  const 空 = 空识别();
  assert.equal(判定通缉星态('searching', 3, 空), '空心');
  const 有 = 空识别();
  写入识别(有, '外貌', 45);
  assert.equal(判定通缉星态('searching', 3, 有), '灰');
  assert.equal(判定通缉星态('searching', 1, 有), '灰');
  assert.equal(判定通缉星态('active', 1), '亮');
  assert.equal(判定通缉星态(undefined, 2), '亮');
  assert.equal(判定通缉星态('active', 99), '亮');
});

test('通缉五态_HUD只做渲染且状态来自领域判定', () => {
  assert.equal(识别退场毫秒, 500);
  assert.equal(雷达呼出毫秒, 8000);
  assert.ok(HUD源码.includes('判定通缉星态('), 'HUD 必须调用领域判定');
  assert.ok(HUD源码.includes('通缉星列表按态(通缉, 星态)'), 'HUD 按显式态出星');
  for (const 对 of ["亮: 'pursuit'", "灰: 'grey'", "空心: 'hollow'", "警告: 'warning'", "全灭: 'empty'"]) {
    assert.ok(HUD源码.includes(对), `星态类表缺 ${对}`);
  }
  assert.ok(HUD样式.includes('.wanted-star.wanted-star-grey {'));
  assert.ok(HUD样式.includes('.wanted-star.wanted-star-hollow {'));
  assert.ok(HUD样式.includes('.wanted-star.wanted-star-warning {'));
});

test('通缉识别_消失动画零点半秒且先退场再移除', () => {
  assert.ok(HUD源码.includes('private 安排识别退场(节点: SVGSVGElement): void {'));
  assert.ok(HUD源码.includes('window.setTimeout(() => {'));
  assert.ok(HUD源码.includes('识别退场毫秒'));
  assert.ok(HUD源码.includes("节点.classList.add('wanted-heat-leaving')"));
  assert.ok(HUD样式.includes('.wanted-heat-icon.wanted-heat-leaving { animation: wanted-heat-out var(--HUD-热退场时长, 0.5s) ease both;'));
  assert.ok(HUD样式.includes('@keyframes wanted-heat-out'));
});

test('小地图_室内隐藏上键呼出与车名铭牌', () => {
  assert.ok(HUD源码.includes('const 室内 = Boolean(状态.室内);'), '室内判定必须读服务端字段');
  assert.ok(HUD源码.includes("event.code !== 'ArrowUp'"), '上方向键呼出');
  assert.ok(HUD源码.includes("window.addEventListener('leonida:radar-summon', this.雷达召唤)"));
  assert.ok(HUD源码.includes("this.小地图?.classList.toggle('radar-hidden', !显示)"));
  assert.ok(HUD源码.includes("this.小地图.dataset.雷达视角 = this.雷达视角"));
  assert.ok(HUD源码.includes('设置雷达视角(视角: unknown): void {'));
  assert.equal(HUD源码.includes('循环雷达视角'), false, '无消费者的循环入口已删除');
  assert.ok(HUD源码.includes('wanted-heat-leaving[data-识别='), '重入时清掉正在退场的同类图标');
  assert.ok(HUD源码.includes("window.addEventListener('leonida:radar-view', this.雷达视角变更)"));
  assert.ok(HUD样式.includes("#minimap-card.panel.radar.radar-hidden { display: none; }"));
  assert.ok(HUD样式.includes("#minimap-card[data-雷达视角='3D'] #minimap-canvas {"));
  assert.ok(HUD源码.includes("id = 'hud-vehicle-name'"), '车名容器');
  assert.ok(HUD源码.includes("window.addEventListener('leonida:world-snapshot', this.快照监听)"));
  assert.ok(HUD源码.includes("详情.entities.find(项 => 项 && String(项.id ?? '') === 载具id)"));
  assert.ok(HUD源码.includes('取载具铭牌(this.载具车型)'));
  assert.ok(HUD源码.includes("取文本('车辆.未知')"), '无铭牌时显示未知车辆而不是默认车名');
  assert.equal(HUD源码.includes('security'), false, '铭牌表不得包含行人变体');
  assert.ok(HUD源码.includes("from '../../shared/domain/载具铭牌.js'"), '铭牌数据必须来自 shared/domain');
  assert.ok(HUD样式.includes('#hud-vehicle-name {'));
  assert.ok(HUD样式.includes("body[data-雷达形状='圆'] #hud-vehicle-name {"));
});

test('载具铭牌_覆盖车型表全部车型且不含行人变体', () => {
  const 车型表 = Object.keys(车型车种映射);
  for (const 车型 of 车型表) assert.ok(取载具铭牌(车型), `车型 ${车型} 缺铭牌`);
  assert.deepEqual([...载具铭牌可知车型].sort(), [...车型表, 'car'].sort(), '可知车型必须由共享车型表派生');
  assert.equal(取载具铭牌('security'), null);
  assert.equal(取载具铭牌('未知变体'), null);
});

test('小地图_触屏隐藏不被覆盖且触屏有呼出入口', () => {
  assert.ok(HUD样式.includes('body.touch-enabled #minimap-card.panel.radar.radar-hidden { display: none; }'), '触屏隐藏需要同权重以上规则');
  const 隐藏规则 = HUD样式.split(/\r?\n/).filter(行 => 行.includes('radar-hidden'));
  assert.equal(隐藏规则.length, 2);
  for (const 行 of 隐藏规则) assert.equal(行.includes('!important'), false, '不得用 !important 压');
  assert.ok(HUD源码.includes("id = 'radar-summon-touch'"));
  assert.ok(HUD源码.includes("this.雷达呼出按钮?.addEventListener('click', this.雷达召唤)"));
  assert.ok(HUD源码.includes("this.雷达呼出按钮?.classList.toggle('hidden', 显示)"));
  assert.ok(HUD样式.includes('body.touch-enabled .radar-summon-touch:not(.hidden)'));
  assert.ok(HUD样式.includes('.radar-summon-touch { display: none; }'), '非触屏不得出现呼出按钮');
});
