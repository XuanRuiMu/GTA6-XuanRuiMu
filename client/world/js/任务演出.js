import { 取文本 } from '../../locales/index.js';
import { 任务开始演出, 任务完成演出, 任务失败演出, 去色衰减 } from '../../../shared/domain/动画分层.js';

const 提示样式 = 'position:fixed;left:50%;top:18%;transform:translateX(-50%);pointer-events:none;z-index:11;display:flex;flex-direction:column;align-items:center;gap:8px;font-family:"Segoe UI",system-ui,sans-serif;transition:opacity 240ms ease;';

class 任务演出 {
  constructor({ 相机系统, 音频, 后期 }) {
    this.相机系统 = 相机系统;
    this.音频 = 音频;
    this.后期 = 后期;
    this.状态 = null;
    this.层 = null;
    this.奖励 = null;
    this.去色值 = 0;
  }

  确保层() {
    if (this.层) return this.层;
    const 层 = document.createElement('div');
    层.id = '任务演出层';
    层.setAttribute('aria-live', 'polite');
    层.style.cssText = 提示样式;
    const 横幅 = document.createElement('div');
    横幅.style.cssText = 'padding:10px 26px;border-radius:3px;font-size:22px;letter-spacing:2px;font-weight:600;color:#f4efe2;background:linear-gradient(180deg,rgba(16,18,22,0.88),rgba(16,18,22,0.62));border-left:3px solid #e2b04a;opacity:0;transform:translateY(-8px);transition:opacity 220ms ease,transform 220ms ease;';
    const 飘字 = document.createElement('div');
    飘字.style.cssText = 'font-size:17px;color:#ffd97a;text-shadow:0 1px 4px rgba(0,0,0,0.65);opacity:0;transition:opacity 220ms ease;';
    层.append(横幅, 飘字);
    document.body.appendChild(层);
    this.层 = { 根: 层, 横幅, 飘字 };
    return this.层;
  }

  展示(文本键, 参数, 奖励文本 = '') {
    const 层 = this.确保层();
    层.横幅.textContent = 取文本(文本键);
    层.横幅.style.opacity = '1';
    层.横幅.style.transform = 'translateY(0)';
    层.飘字.textContent = 奖励文本;
    层.飘字.style.opacity = 奖励文本 ? '1' : '0';
    this.状态 = { 参数, 起始: 0, 截止: 参数.横幅秒, 已过: 0 };
    this.相机系统?.演出?.(参数);
  }

  开始() {
    this.展示('任务.开始横幅', 任务开始演出);
    this.音频?.单次?.('missionStart', null, { intensity: 0.9 });
    this.音频?.单次?.('talk', null, { intensity: 0.85, voiceSeed: 3, seed: 31 });
    this.计数 = (this.计数 ?? 0) + 1;
  }

  完成(奖励额) {
    const 金额 = Number.isFinite(奖励额) ? Math.max(0, Math.floor(奖励额)) : 0;
    const 文本 = 金额 > 0 ? 取文本('任务.奖励飘字').replace('{金额}', String(金额)) : 取文本('任务.完成横幅');
    this.展示('任务.完成横幅', 任务完成演出, 金额 > 0 ? 文本 : '');
    this.音频?.任务完成?.();
    this.计数 = (this.计数 ?? 0) + 1;
  }

  失败() {
    this.展示('任务.失败横幅', 任务失败演出);
    this.音频?.单次?.('missionFailed', null, { intensity: 0.95 });
    this.去色值 = 任务失败演出.去色;
    this.计数 = (this.计数 ?? 0) + 1;
  }

  处理(事件) {
    const 类型 = 事件?.type;
    if (类型 === 'mission:started') this.开始();
    else if (类型 === 'mission:completed') this.完成(Number(事件?.payload?.reward ?? 事件?.payload?.现金 ?? 0));
    else if (类型 === 'mission:failed') this.失败();
  }

  每帧(dt) {
    if (this.状态) {
      this.状态.已过 += dt;
      if (this.状态.已过 >= this.状态.截止) {
        this.状态 = null;
        if (this.层) {
          this.层.横幅.style.opacity = '0';
          this.层.横幅.style.transform = 'translateY(-8px)';
          this.层.飘字.style.opacity = '0';
        }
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
    this.层?.根.remove();
    this.层 = null;
    this.后期?.设置去色?.(0);
  }
}

export { 任务演出 };
