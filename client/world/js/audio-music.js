import { 音乐切换秒数, 音乐淡入 } from '../../../shared/domain/手感参数.js';

const 拍长 = { 白天: 60 / 96, 深夜: 60 / 62 };
const 步长 = { 白天: 0.5, 深夜: 1 };
const 根音 = { 白天: 261.63, 深夜: 110 };
const 音阶 = { 白天: [0, 2, 4, 7, 9, 12, 14, 16], 深夜: [0, 3, 5, 7, 10, 12, 15, 19] };
const 和弦 = { 白天: [0, 5, 7, 4], 深夜: [0, 3, 5, 3] };
const 步进 = { 白天: [0, 2, 4, 3, 1, 5, 3, 2, 0, 2, 6, 4, 3, 5, 4, 2], 深夜: [0, 3, 1, 4, 2, 3, 0, 5] };

function 频率(风格, 半音) {
  return 根音[风格] * Math.pow(2, 半音 / 12);
}

export class 程序化电台 {
  constructor(context, output) {
    this.context = context;
    this.总增益 = context.createGain();
    this.总增益.gain.value = 0;
    this.总增益.connect(output);
    this.声部 = { 白天: this.创建声部('白天'), 深夜: this.创建声部('深夜') };
    this.当前风格 = '白天';
    this.声部.白天.增益.gain.value = 1;
    this.声部.深夜.增益.gain.value = 0;
    this.已启动 = false;
    this.已销毁 = false;
    this.节点 = [];
  }

  创建声部(风格) {
    const 增益 = this.context.createGain();
    增益.gain.value = 0;
    增益.connect(this.总增益);
    return { 风格, 增益, 下一拍: 0, 拍号: 0, 编号: 0 };
  }

  播放音符(声部, 类型, 半音, 时间, 时长, 电平) {
    if (this.已销毁) return;
    const ctx = this.context;
    const 增益 = ctx.createGain();
    增益.gain.value = 0;
    增益.connect(声部.增益);
    const 节点 = [增益];
    const 频率值 = 频率(声部.风格, 半音);
    const 结束 = 时间 + 时长;
    const 起音 = 类型 === '铺底' ? 0.35 : 类型 === '低音' ? 0.012 : 0.004;
    const 衰减 = 类型 === '铺底' ? 1.4 : 类型 === '低音' ? 0.55 : 类型 === '铃' ? 0.9 : 0.28;

    if (类型 === '铺底' || 类型 === '低音') {
      const 滤波器 = ctx.createBiquadFilter();
      滤波器.type = 'lowpass';
      滤波器.frequency.value = 类型 === '铺底' ? 900 : 420;
      滤波器.Q.value = 0.4;
      滤波器.connect(增益);
      节点.push(滤波器);
      for (let i = 0; i < (类型 === '铺底' ? 2 : 1); i++) {
        const 振荡 = ctx.createOscillator();
        振荡.type = 类型 === '铺底' ? 'sawtooth' : 'sine';
        振荡.frequency.value = 频率值 * (i ? 1.004 : 0.997);
        const 声像 = ctx.createStereoPanner();
        声像.pan.value = i ? 0.35 : -0.35;
        振荡.connect(声像).connect(滤波器);
        节点.push(振荡, 声像);
        振荡.start(时间);
        振荡.stop(结束 + 0.15);
      }
    } else {
      const 振荡 = ctx.createOscillator();
      振荡.type = 类型 === '铃' ? 'sine' : 'triangle';
      振荡.frequency.value = 频率值;
      const 谐波 = ctx.createOscillator();
      谐波.type = 'sine';
      谐波.frequency.value = 频率值 * (类型 === '铃' ? 2.01 : 3.0);
      const 谐波增益 = ctx.createGain();
      谐波增益.gain.value = 类型 === '铃' ? 0.3 : 0.1;
      振荡.connect(增益);
      谐波.connect(谐波增益).connect(增益);
      节点.push(振荡, 谐波, 谐波增益);
      振荡.start(时间);
      振荡.stop(结束 + 0.05);
      谐波.start(时间);
      谐波.stop(结束 + 0.05);
    }

    增益.gain.setValueAtTime(0, 时间);
    增益.gain.linearRampToValueAtTime(电平, 时间 + 起音);
    增益.gain.setTargetAtTime(电平 * 0.34, 时间 + 起音, 衰减 * 0.45);
    增益.gain.setTargetAtTime(0, Math.max(时间 + 起音, 结束 - 0.12), 0.06);
    const 清理 = setTimeout(() => {
      for (const 节点项 of 节点) 节点项.disconnect();
      增益.disconnect();
      const 位置 = this.节点.indexOf(清理);
      if (位置 >= 0) this.节点.splice(位置, 1);
    }, Math.max(0, (结束 - this.context.currentTime + 0.4) * 1000));
    this.节点.push(清理);
  }

  排程(声部, 截止时间) {
    let 排 = 0;
    while (声部.下一拍 < 截止时间 && 排 < 6) {
      const 风格 = 声部.风格;
      const 拍 = 声部.下一拍;
      const 小节 = Math.floor(声部.编号 / 步进[风格].length);
      const 根 = 和弦[风格][小节 % 和弦[风格].length];
      const 格式 = 步进[风格][声部.编号 % 步进[风格].length];
      if (风格 === '白天') {
        const 半音 = 根 + 音阶.白天[格式 % 音阶.白天.length];
        this.播放音符(声部, '拨弦', 半音 + 12, 拍, 0.42, 0.16);
        if (声部.编号 % 8 === 0) {
          for (const 音 of [0, 4, 7]) this.播放音符(声部, '铺底', 根 + 音, 拍, 拍长.白天 * 2.0, 0.045);
          this.播放音符(声部, '低音', 根 - 12, 拍, 拍长.白天 * 0.9, 0.20);
        }
        if (声部.编号 % 4 === 2) this.播放音符(声部, '铃', 根 + 24, 拍, 0.55, 0.05);
      } else {
        const 半音 = 根 + 音阶.深夜[格式 % 音阶.深夜.length];
        if (声部.编号 % 2 === 0) this.播放音符(声部, '铺底', 半音, 拍, 拍长.深夜 * 2.2, 0.055);
        if (声部.编号 % 4 === 0) this.播放音符(声部, '低音', 根 - 12, 拍, 拍长.深夜 * 1.4, 0.22);
        if (声部.编号 % 8 === 5) this.播放音符(声部, '铃', 半音 + 12, 拍, 1.2, 0.045);
      }
      声部.编号 += 1;
      声部.下一拍 += 拍长[风格] * 步长[风格];
      排 += 1;
    }
  }

  启动(now = this.context.currentTime) {
    if (this.已启动 || this.已销毁) return;
    this.已启动 = true;
    const 起始 = now + 0.08;
    this.声部.白天.下一拍 = 起始;
    this.声部.深夜.下一拍 = 起始;
    this.总增益.gain.setValueAtTime(0, now);
    this.总增益.gain.setTargetAtTime(1, now, 0.5);
  }

  切换风格(风格, now = this.context.currentTime) {
    if (this.已销毁 || 风格 === this.当前风格) return;
    if (!this.声部[风格]) return;
    const 秒数 = 音乐切换秒数(风格);
    for (const 名称 of ['白天', '深夜']) {
      const 声部 = this.声部[名称];
      const 目标 = 名称 === 风格 ? 1 : 0;
      声部.增益.gain.cancelScheduledValues(now);
      声部.增益.gain.setTargetAtTime(目标, now, 秒数 / 3.2);
    }
    this.当前风格 = 风格;
  }

  更新(now = this.context.currentTime) {
    if (!this.已启动 || this.已销毁) return;
    const 截止 = now + 0.35;
    for (const 声部 of Object.values(this.声部)) this.排程(声部, 截止);
  }

  设置音量(值, now = this.context.currentTime) {
    if (this.已销毁) return;
    const 音量 = Math.max(0, Math.min(1, Number.isFinite(值) ? 值 : 1));
    this.总增益.gain.cancelScheduledValues(now);
    this.总增益.gain.setTargetAtTime(音乐淡入(音量), now, 0.2);
  }

  销毁() {
    if (this.已销毁) return;
    this.已销毁 = true;
    for (const 计时 of this.节点) clearTimeout(计时);
    this.节点.length = 0;
    for (const 声部 of Object.values(this.声部)) {
      声部.增益.gain.cancelScheduledValues(this.context.currentTime);
      声部.增益.gain.setValueAtTime(0, this.context.currentTime);
    }
    this.总增益.disconnect();
  }
}
