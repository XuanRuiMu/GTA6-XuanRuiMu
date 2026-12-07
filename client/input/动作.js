import {
  动作元数据表,
  默认键鼠绑定,
  可改键动作列表,
  快捷栏动作列表,
  快捷栏序号 as 共享快捷栏序号,
  存在动作 as 共享存在动作
} from '../../shared/domain/输入方案.js';

export const 上下文全部 = Object.freeze(['世界', '载具', '潜水', '游泳', '跳伞', '战斗', '界面', '手机', '玩法', '抢劫', '篮球', '双持']);

export const 动作表 = Object.freeze(动作元数据表.map((项) => Object.freeze({
  动作: 项.动作,
  名称键: 项.名称键,
  分组: 项.分组,
  默认键: Object.freeze([...(默认键鼠绑定[项.动作] ?? [])]),
  上下文: Object.freeze([...项.上下文]),
  优先级: 项.优先级,
  类别: 项.类别,
  接入: 项.接入,
  ...(项.软键 === true ? { 软键: true } : {}),
  ...(项.缩放方向 === undefined ? {} : { 缩放方向: 项.缩放方向 })
})));

export const 动作顺序 = Object.freeze(动作表.map((项) => 项.动作));

const 动作索引 = new Map(动作表.map((项) => [项.动作, 项]));

export function 取动作定义(动作) {
  return 动作索引.get(动作) ?? null;
}

export function 存在动作(动作) {
  return 共享存在动作(动作);
}

export const 可改键动作 = 可改键动作列表;

export const 快捷栏动作 = 快捷栏动作列表;

export function 快捷栏序号(动作) {
  return 共享快捷栏序号(动作);
}
