import { 取文本 } from '../../locales/index.js';
import { 任务完成演出, 任务失败演出, 去色衰减 } from '../../../shared/domain/动画分层.js';
import { 原生任务索引 } from '../../../shared/domain/任务数据.js';
import { 取演出脚本, 演出默认值, 演出通用键 } from '../../../shared/domain/演出脚本.js';
import { 过场参数 } from '../../../shared/domain/镜头语言.js';
import { 过场镜头 } from './过场镜头.js';
import { 字幕系统, 字幕来源 } from './字幕.js';
import { 读取通知偏好 } from '../../ui/设置数据.js';

export function 过场降载开关(接管中) {
  const 降载 = 接管中 === true;
  return Object.freeze({ 更新场景剔除: !降载, 更新远处AI: !降载 });
}

export const 任务演出阶段 = Object.freeze({
  空闲: '空闲',
  黑场: '黑场',
  标题卡: '标题卡',
  简报: '简报',
  目标卡: '目标卡',
  收尾: '收尾'
});

export const 任务演出类名 = Object.freeze({
  黑场: '任务黑场',
  标题卡: '任务标题卡',
  章节: '任务标题卡-章节',
  名称: '任务标题卡-名称'
});

function 种子(文本) {
  let 值 = 2166136261;
  for (let 索引 = 0; 索引 < 文本.length; 索引 += 1) {
    值 ^= 文本.charCodeAt(索引);
    值 = Math.imul(值, 16777619);
  }
  return 值 >>> 0;
}

class 任务演出 {
  constructor({ 相机系统, 音频, 后期 } = {}) {
    this.相机系统 = 相机系统;
    this.音频 = 音频;
    this.后期 = 后期;
    this.状态 = null;
    this.层 = null;
    this.奖励 = null;
    this.去色值 = 0;
    this.演出 = null;
    this.任务状态 = new Map();
    this.收尾记录 = new Set();
    this.过场 = new 过场镜头({ 相机系统, 取主体: () => this.取主角位姿() });
    this.延迟相机预设 = null;
    this.降载 = 过场降载开关(false);
    this.字幕 = new 字幕系统({ 音频, 语音时长: (键) => this.取语音时长(键), 播报: (键) => this.播报(键) });
    this.字幕.启动();
    this.任务监听 = null;
    if (typeof window !== 'undefined' && window.addEventListener) {
      this.任务监听 = (事件) => this.同步任务(事件?.detail);
      window.addEventListener('leonida:missions', this.任务监听);
    }
  }

  取主角位姿() {
    const 实体 = this.相机系统?.controllerManager?.getActiveEntity?.();
    if (实体?.position) return { 位置: 实体.position, 朝向: Number(实体.heading) || 0 };
    return null;
  }

  播报(键) {
    this.音频?.单次?.('talk', null, { intensity: 0.85, voiceSeed: 种子(键) % 12, seed: 种子(键) % 31 });
  }

  取语音时长(键) {
    const 时长 = this.音频?.取语音时长?.(键);
    return Number.isFinite(时长) ? Number(时长) : undefined;
  }

  确保层() {
    if (this.层) return this.层;
    this.过场.确保样式();
    const 层 = document.createElement('div');
    层.id = '任务演出层';
    层.className = '任务演出层';
    层.setAttribute('aria-live', 'polite');
    const 遮罩 = document.createElement('div');
    遮罩.className = '任务演出遮罩';
    const 卡 = document.createElement('div');
    卡.className = '任务演出结算卡';
    const 标题 = document.createElement('div');
    标题.className = '任务演出结算标题';
    const 副标题 = document.createElement('div');
    副标题.className = '任务演出结算副标题';
    const 奖励 = document.createElement('div');
    奖励.className = '任务演出结算奖励';
    卡.append(标题, 副标题, 奖励);
    层.append(遮罩, 卡);
    document.body.appendChild(层);
    this.层 = { 根: 层, 遮罩, 卡, 标题, 副标题, 奖励 };
    return this.层;
  }

  展示(文本键, 参数, 奖励文本 = '', 副标题文本 = '') {
    if (!读取通知偏好().弹出提示) return;
    this.展示文本(取文本(文本键), 参数.横幅秒, 奖励文本, 副标题文本);
  }

  展示文本(文本, 秒, 奖励文本 = '', 副标题文本 = '') {
    const 层 = this.确保层();
    层.标题.textContent = 文本;
    层.副标题.textContent = 副标题文本;
    层.副标题.style.display = 副标题文本 ? '' : 'none';
    层.奖励.textContent = 奖励文本;
    层.奖励.style.display = 奖励文本 ? '' : 'none';
    层.根.classList.add('可见');
    this.状态 = { 起始: 0, 截止: Math.max(0.5, Number(秒) || 1), 已过: 0 };
  }

  开始(任务id) {
    const id = typeof 任务id === 'string' && 任务id ? 任务id : this.最近活跃任务() ?? '';
    if (this.演出) this.结束演出('替换');
    this.收尾记录.delete(id);
    const 脚本 = 取演出脚本(id);
    const 章节 = 原生任务索引[id]?.章节 ?? 1;
    this.演出 = { 脚本, 阶段: 任务演出阶段.黑场, 已过: 0, 黑场节点: null, 标题节点: null, 章节 };
    this.建黑场();
    if (脚本.环境音 !== 'missionStart') this.音频?.单次?.('missionStart', null, { intensity: 0.9 });
    this.计数 = (this.计数 ?? 0) + 1;
  }

  最近活跃任务() {
    for (const [id, 项] of this.任务状态) if (项.状态 === '进行中') return id;
    return null;
  }

  建黑场() {
    if (typeof document === 'undefined' || !document.body) return;
    const 黑场 = document.createElement('div');
    黑场.className = 任务演出类名.黑场;
    document.body.appendChild(黑场);
    this.演出.黑场节点 = 黑场;
  }

  建标题卡(脚本, 章节) {
    const 卡片 = document.createElement('div');
    卡片.className = 任务演出类名.标题卡;
    const 章节点 = document.createElement('span');
    章节点.className = 任务演出类名.章节;
    章节点.textContent = 取文本('任务.章节').replace('{章节}', String(Math.max(0, Math.floor(章节))));
    const 名称节点 = document.createElement('span');
    名称节点.className = 任务演出类名.名称;
    名称节点.textContent = 脚本.标题卡;
    卡片.append(章节点, 名称节点);
    document.body.appendChild(卡片);
    requestAnimationFrame(() => 卡片.classList.add('可见'));
    this.演出.标题节点 = 卡片;
  }

  推进演出(dt) {
    const 演出 = this.演出;
    if (!演出) return;
    演出.已过 += dt;
    if (演出.阶段 === 任务演出阶段.黑场) {
      if (演出.已过 >= 演出.脚本.黑场秒) {
        演出.阶段 = 任务演出阶段.标题卡;
        演出.已过 = 0;
        演出.黑场节点?.classList.add('淡出');
        this.音频?.单次?.(演出.脚本.环境音, null, { intensity: 0.9 });
        this.建标题卡(演出.脚本, 演出.章节);
      }
      return;
    }
    if (演出.阶段 === 任务演出阶段.标题卡) {
      if (演出.已过 >= 演出默认值.标题卡秒) {
        演出.阶段 = 任务演出阶段.简报;
        演出.已过 = 0;
        演出.标题节点?.classList.remove('可见');
        const 标题 = 演出.标题节点;
        window.setTimeout(() => 标题?.remove(), 320);
        演出.标题节点 = null;
        演出.黑场节点?.remove();
        演出.黑场节点 = null;
        this.启动简报(演出);
      }
      return;
    }
    if (演出.阶段 === 任务演出阶段.目标卡) {
      if (演出.已过 >= 演出默认值.目标卡秒) this.结束演出('完成');
      return;
    }
    if (演出.阶段 === 任务演出阶段.简报) {
      const 实体 = this.相机系统?.controllerManager?.getActiveEntity?.();
      const 速度 = Math.abs(Number(实体?.speed) || 0);
      if (演出.已过 > 过场参数.打断宽限秒 && 速度 > 过场参数.打断速度) {
        this.过场.中断();
        this.跳转目标卡();
      }
    }
  }

  启动简报(演出) {
    const 主角 = this.取主角位姿();
    const 朝向 = 主角?.朝向 ?? 0;
    const 联络人 = 主角
      ? { x: 主角.位置.x + Math.sin(朝向) * 3.4 + Math.cos(朝向) * 1.1, y: 主角.位置.y, z: 主角.位置.z + Math.cos(朝向) * 3.4 - Math.sin(朝向) * 1.1 }
      : undefined;
    this.字幕.入队批(演出.脚本.简报字幕.map((条) => ({
      键: 条.键,
      说话人: 条.说话人,
      优先级: 条.优先级,
      来源: 字幕来源.任务,
      音频秒: 条.音频秒
    })));
    if (typeof window !== 'undefined' && window.dispatchEvent) {
      window.dispatchEvent(new CustomEvent('leonida:cutscene-cast', { detail: { 任务id: 演出.脚本.任务id, 联络人点: 联络人 ?? null, 调度: 演出.脚本.角色调度 } }));
    }
    this.过场.播放(演出.脚本.简报镜头, {
      种子: 种子(演出.脚本.任务id),
      联络人,
      场景点: 主角 ? { x: 主角.位置.x + Math.sin(朝向) * 6, y: 主角.位置.y, z: 主角.位置.z + Math.cos(朝向) * 6 } : undefined,
      完成: () => this.跳转目标卡()
    });
  }

  跳转目标卡() {
    const 演出 = this.演出;
    if (!演出) return;
    演出.阶段 = 任务演出阶段.目标卡;
    演出.已过 = 0;
    const 目标 = 演出.脚本.目标卡;
    const 步骤 = this.任务状态.get(演出.脚本.任务id)?.步骤 ?? '';
    this.字幕.入队({ 键: 目标, 文本: 步骤, 说话人: 演出通用键.旁白, 优先级: '普通', 来源: 字幕来源.任务 });
  }

  结束演出(原因) {
    const 演出 = this.演出;
    this.演出 = null;
    this.过场.中断();
    演出?.黑场节点?.remove();
    演出?.标题节点?.remove();
    if (原因 !== '完成' && this.层) this.层.根.classList.remove('可见');
  }

  完成(奖励额, 任务id) {
    const 金额 = Number.isFinite(奖励额) ? Math.max(0, Math.floor(Number(奖励额))) : 0;
    const id = typeof 任务id === 'string' && 任务id ? 任务id : this.演出?.脚本.任务id ?? this.最近已完成任务() ?? '';
    const 脚本 = 取演出脚本(id);
    if (this.收尾记录.has(id)) return;
    this.收尾记录.add(id);
    const 奖励文本 = 金额 > 0 ? 取文本('任务.奖励飘字').replace('{金额}', String(金额)) : '';
    const 对白键 = 原生任务索引[id]?.对白?.成功 ?? '';
    const 副标题文本 = 对白键 ? 取文本(对白键) : '';
    if (this.演出) this.结束演出('切换');
    this.演出 = { 脚本, 阶段: 任务演出阶段.收尾, 已过: 0, 黑场节点: null, 标题节点: null, 章节: 1 };
    this.过场.播放(脚本.成功镜头, {
      种子: 种子(脚本.任务id) + 7,
      完成: () => {
        this.展示(演出通用键.成功卡, 任务完成演出, 奖励文本, 副标题文本);
        this.演出 = null;
      }
    });
    this.后期?.设置去色?.(0);
    this.音频?.任务完成?.();
    this.计数 = (this.计数 ?? 0) + 1;
  }

  最近已完成任务() {
    for (const [id, 项] of this.任务状态) if (项.状态 === '已完成') return id;
    return null;
  }

  失败(任务id) {
    const id = typeof 任务id === 'string' && 任务id ? 任务id : this.演出?.脚本.任务id ?? this.最近活跃任务() ?? '';
    if (this.收尾记录.has(id)) return;
    this.收尾记录.add(id);
    const 脚本 = 取演出脚本(id);
    const 对白键 = 原生任务索引[id]?.对白?.失败 ?? '';
    const 副标题文本 = 对白键 ? 取文本(对白键) : '';
    if (this.演出) this.结束演出('切换');
    this.演出 = { 脚本, 阶段: 任务演出阶段.收尾, 已过: 0, 黑场节点: null, 标题节点: null, 章节: 1 };
    this.过场.播放(脚本.失败镜头, {
      种子: 种子(脚本.任务id) + 13,
      完成: () => {
        this.展示(演出通用键.失败卡, { ...任务失败演出, 横幅秒: 3.2 }, '', 副标题文本);
        this.演出 = null;
      }
    });
    this.音频?.单次?.('missionFailed', null, { intensity: 0.95 });
    this.去色值 = 任务失败演出.去色;
    this.计数 = (this.计数 ?? 0) + 1;
  }

  同步任务(列表) {
    if (!Array.isArray(列表)) return;
    for (const 项 of 列表) {
      if (!项 || typeof 项.id !== 'string') continue;
      const 状态 = typeof 项.状态 === 'string' ? 项.状态 : String(项.status ?? '');
      const 步骤 = typeof 项.步骤描述 === 'string' ? 项.步骤描述 : '';
      const 上次 = this.任务状态.get(项.id);
      this.任务状态.set(项.id, { 状态, 步骤 });
      if (!上次) continue;
      if (上次.状态 !== '进行中' && 状态 === '进行中') this.开始(项.id);
      else if (上次.状态 !== '已完成' && 状态 === '已完成') this.完成(Number(项.奖励现金) || 0, 项.id);
      else if (上次.状态 !== '失败' && 状态 === '失败') this.失败(项.id);
    }
  }

  处理(事件) {
    const 类型 = 事件?.type;
    if (类型 === 'mission:started') this.开始(事件?.payload?.id ?? 事件?.payload?.任务id);
    else if (类型 === 'mission:completed') this.完成(Number(事件?.payload?.reward ?? 事件?.payload?.现金 ?? 0), 事件?.payload?.id ?? 事件?.payload?.任务id);
    else if (类型 === 'mission:failed') this.失败(事件?.payload?.id ?? 事件?.payload?.任务id);
    else if (类型 === 'missions:sync') this.同步任务(事件?.payload);
  }

  过场接管中() {
    return this.过场?.接管中?.() === true;
  }

  请求相机预设(预设) {
    if (!this.过场接管中()) return false;
    this.延迟相机预设 = 预设;
    return true;
  }

  每帧(dt) {
    this.降载 = 过场降载开关(this.过场接管中());
    if (this.延迟相机预设 && !this.过场接管中()) {
      const 预设 = this.延迟相机预设;
      this.延迟相机预设 = null;
      this.相机系统?.setCameraPreset?.(预设, true);
    }
    this.字幕.每帧(dt);
    if (this.演出) this.推进演出(dt);
    if (this.状态) {
      this.状态.已过 += dt;
      if (this.状态.已过 >= this.状态.截止) {
        this.状态 = null;
        if (this.层) this.层.根.classList.remove('可见');
      }
    }
    if (this.去色值 > 0) {
      this.已过去 = (this.已过去 ?? 0) + dt;
      const 值 = 去色衰减(任务失败演出, this.已过去);
      this.后期?.设置去色?.(值);
      if (值 <= 0.001) {
        this.去色值 = 0;
        this.已过去 = 0;
        this.后期?.设置去色?.(0);
      }
    }
  }

  销毁() {
    this.降载 = 过场降载开关(false);
    this.延迟相机预设 = null;
    this.结束演出('销毁');
    this.字幕?.销毁();
    this.过场?.销毁();
    if (this.任务监听) window.removeEventListener('leonida:missions', this.任务监听);
    this.任务监听 = null;
    this.层?.根.remove();
    this.层 = null;
    this.后期?.设置去色?.(0);
  }
}

export { 任务演出 };
