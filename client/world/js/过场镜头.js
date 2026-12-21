import { 注册每帧回调 } from './帧回调.js';
import { 取文本 } from '../../locales/index.js';
import {
  采样机位, 生成避让备选, 选择可用机位, 缓动, 切换时长, 切换遮罩,
  避让参数, 默认帧率, 过场参数
} from '../../../shared/domain/镜头语言.js';
import { 演出通用键 } from '../../../shared/domain/演出脚本.js';
import * as THREE from 'three/webgpu';
import { 记录静默异常 } from '../../../shared/domain/静默异常.js';

export const 过场类名 = '过场进行中';
export const 过场遮罩编号 = '过场遮罩';
export const 过场提示编号 = '过场跳过提示';
export const 过场样式路径 = '../../styles/过场.css';

const 最快节拍秒 = 0.05;
const 临时朝向 = new THREE.Vector3();

function 夹取(值, 最小, 最大) {
  const 数 = Number.isFinite(值) ? 值 : 最小;
  return Math.min(最大, Math.max(最小, 数));
}

function 拷贝位置(位置) {
  return Object.freeze({ x: Number(位置?.x) || 0, y: Number(位置?.y) || 0, z: Number(位置?.z) || 0 });
}

function 插值(甲, 乙, 进度) {
  const t = 夹取(进度, 0, 1);
  return { x: 甲.x + (乙.x - 甲.x) * t, y: 甲.y + (乙.y - 甲.y) * t, z: 甲.z + (乙.z - 甲.z) * t };
}

function 距离(甲, 乙) {
  return Math.hypot(乙.x - 甲.x, 乙.y - 甲.y, 乙.z - 甲.z);
}

function 节拍秒数(节拍) {
  return Math.max(最快节拍秒, Number(节拍?.秒) || 0);
}

export class 过场镜头 {
  constructor(选项 = {}) {
    this.相机系统 = 选项.相机系统 ?? null;
    this.取主体 = typeof 选项.取主体 === 'function' ? 选项.取主体 : null;
    this.外部射线 = typeof 选项.射线检测 === 'function' ? 选项.射线检测 : null;
    this.文档 = 选项.文档 ?? (typeof document !== 'undefined' ? document : null);
    this.窗口 = 选项.窗口 ?? (typeof window !== 'undefined' ? window : null);
    this.状态 = null;
    this.接管前 = null;
    this.接管标志 = false;
    this.时间缩放 = 1;
    this.上一帧位置 = null;
    this.最近跳变 = 0;
    this.帧号 = 0;
    this.释放帧回调 = null;
    this.遮罩节点 = null;
    this.提示节点 = null;
    this.键位监听 = null;
  }

  相机() {
    return this.相机系统?.camera ?? null;
  }

  主体位姿() {
    const 主体 = typeof this.取主体 === 'function' ? this.取主体() : null;
    if (主体?.位置) return { 位置: 拷贝位置(主体.位置), 朝向: Number(主体.朝向) || 0 };
    const 实体 = this.相机系统?.controllerManager?.getActiveEntity?.();
    if (实体?.position) return { 位置: 拷贝位置(实体.position), 朝向: Number(实体.heading) || 0 };
    const 相机 = this.相机();
    return { 位置: 拷贝位置(相机?.position ?? { x: 0, y: 1.7, z: 0 }), 朝向: 0 };
  }

  射线() {
    if (this.外部射线) return this.外部射线;
    const 比例 = this.相机系统?.遮挡比例;
    if (typeof 比例 === 'function') {
      return (起点, 终点) => {
        try { return Number(比例.call(this.相机系统, 起点, 终点)) >= 避让参数.遮挡比例阈值; }
        catch { return false; }
      };
    }
    return () => false;
  }

  确保样式() {
    const 文档 = this.文档;
    if (!文档?.head || 文档.getElementById('过场样式表')) return;
    const 链接 = 文档.createElement('link');
    链接.id = '过场样式表';
    链接.rel = 'stylesheet';
    链接.href = new URL(过场样式路径, import.meta.url).href;
    文档.head.appendChild(链接);
  }

  确保界面() {
    const 文档 = this.文档;
    if (!文档?.body) return;
    this.确保样式();
    if (!this.遮罩节点 || !this.遮罩节点.isConnected) {
      const 遮罩 = 文档.getElementById(过场遮罩编号) ?? 文档.createElement('div');
      遮罩.id = 过场遮罩编号;
      遮罩.className = '过场遮罩';
      if (!遮罩.isConnected) 文档.body.appendChild(遮罩);
      this.遮罩节点 = 遮罩;
    }
    if (!this.提示节点 || !this.提示节点.isConnected) {
      const 提示 = 文档.getElementById(过场提示编号) ?? 文档.createElement('div');
      提示.id = 过场提示编号;
      提示.className = '过场跳过提示';
      提示.textContent = 取文本(演出通用键.跳过);
      if (!提示.isConnected) 文档.body.appendChild(提示);
      this.提示节点 = 提示;
    }
  }

  接管() {
    if (this.接管标志) return;
    const 相机 = this.相机();
    const 位置 = 拷贝位置(相机?.position ?? { x: 0, y: 1.7, z: 0 });
    const 朝向 = 相机?.getWorldDirection ? 相机.getWorldDirection(临时朝向) : null;
    const 注视 = 朝向
      ? { x: 位置.x + 朝向.x * 10, y: 位置.y + 朝向.y * 10, z: 位置.z + 朝向.z * 10 }
      : (this.相机系统?.currentLookAt ? 拷贝位置(this.相机系统.currentLookAt) : { x: 位置.x, y: 位置.y + 1, z: 位置.z - 10 });
    this.接管前 = Object.freeze({
      位置,
      注视,
      焦距: Number(相机?.fov) || 56,
      四元数: 相机?.quaternion?.clone?.() ?? null,
      预设: typeof this.相机系统?.activePresetId === 'string' ? this.相机系统.activePresetId : ''
    });
    this.接管标志 = true;
    this.上一帧位置 = 位置;
    this.文档?.body?.classList.add(过场类名);
    this.确保界面();
    this.遮罩节点?.classList.add('可见');
    this.提示节点?.classList.add('可见');
    this.绑定跳过键();
  }

  交还() {
    if (!this.接管标志) return;
    const 相机 = this.相机();
    const 前 = this.接管前;
    if (相机 && 前) {
      相机.position?.set?.(前.位置.x, 前.位置.y, 前.位置.z);
      if (前.四元数 && 相机.quaternion) {
        if (typeof 相机.quaternion.copy === 'function') 相机.quaternion.copy(前.四元数);
        else 相机.quaternion = 前.四元数;
      }
      if (Number.isFinite(前.焦距) && 'fov' in 相机) {
        相机.fov = 前.焦距;
        相机.updateProjectionMatrix?.();
      }
      相机.lookAt?.(前.注视.x, 前.注视.y, 前.注视.z);
      this.相机系统?.currentPos?.copy?.(相机.position);
    }
    if (前?.预设 && typeof this.相机系统?.setCameraPreset === 'function') {
      try { this.相机系统.setCameraPreset(前.预设, true); } catch (错误) { 记录静默异常('镜头', '预设恢复失败', 错误, { 频控: 1 }); }
    }
    this.接管标志 = false;
    this.接管前 = null;
    this.上一帧位置 = null;
    this.文档?.body?.classList.remove(过场类名);
    this.遮罩节点?.classList.remove('可见');
    if (this.遮罩节点) this.遮罩节点.style.opacity = '0';
    this.提示节点?.classList.remove('可见');
    this.解绑跳过键();
  }

  绑定跳过键() {
    const 窗口 = this.窗口;
    if (!窗口?.addEventListener || this.键位监听) return;
    this.键位监听 = (事件) => {
      if (事件?.key === 'Escape' || 事件?.key === 'Esc') this.跳过('跳过');
    };
    窗口.addEventListener('keydown', this.键位监听);
  }

  解绑跳过键() {
    if (this.键位监听) this.窗口?.removeEventListener?.('keydown', this.键位监听);
    this.键位监听 = null;
  }

  确保帧回调() {
    if (this.释放帧回调) return;
    this.释放帧回调 = 注册每帧回调((dt) => this.每帧(dt));
  }

  播放(序列, 选项 = {}) {
    if (!Array.isArray(序列) || 序列.length === 0) return null;
    this.结束('替换');
    this.接管();
    this.确保帧回调();
    const 顺序 = [];
    let 时钟 = 0;
    for (let 索引 = 0; 索引 < 序列.length; 索引 += 1) {
      const 节拍 = 序列[索引];
      顺序.push({ 节拍, 索引, 开始: 时钟 });
      时钟 += 节拍秒数(节拍);
    }
    this.状态 = {
      序列,
      总秒: 时钟,
      已过: 0,
      种子: Number.isFinite(选项.种子) ? Number(选项.种子) : 1,
      联络人: 选项.联络人 ? 拷贝位置(选项.联络人) : null,
      场景点: 选项.场景点 ? 拷贝位置(选项.场景点) : null,
      顺序,
      完成: typeof 选项.完成 === 'function' ? 选项.完成 : null
    };
    this.设置时间缩放(选项.时间缩放 ?? 1);
    return Object.freeze({
      跳过: () => this.跳过('跳过'),
      中断: () => this.结束('打断'),
      播放中: () => this.状态 !== null
    });
  }

  设置时间缩放(倍率) {
    this.时间缩放 = 夹取(倍率, 过场参数.时间缩放最小, 过场参数.时间缩放最大);
    return this.时间缩放;
  }

  当前节拍() {
    if (!this.状态) return null;
    const 项 = this.状态.顺序.find((候选) => this.状态.已过 < 候选.开始 + 节拍秒数(候选.节拍));
    return 项 ?? this.状态.顺序[this.状态.顺序.length - 1];
  }

  计算机位(节拍, 索引, 局部秒, 帧序号) {
    const 主体 = this.主体位姿();
    const 目标点 = 节拍.目标 === '联络人' && this.状态?.联络人
      ? this.状态.联络人
      : 节拍.目标 === '场景' && this.状态?.场景点
        ? this.状态.场景点
        : 主体.位置;
    const 描述 = {
      类型: 节拍.类型,
      主体: 目标点,
      朝向: 主体.朝向,
      种子: this.状态.种子 * 131 + 索引,
      时长: 节拍秒数(节拍),
      第二主体: this.状态.联络人 ?? undefined
    };
    const 进度 = Math.min(1, 局部秒 / 节拍秒数(节拍));
    const 原始 = 采样机位(描述, 进度, 帧序号);
    const 候选 = 生成避让备选(原始, 原始.注视);
    const 选中 = 选择可用机位(候选, 原始.注视, this.射线());
    return { 机位: 选中.机位, 遮挡命中: 选中.命中, 索引: 选中.索引 };
  }

  每帧(dt) {
    if (!this.状态) return;
    const 相机 = this.相机();
    if (!相机) return;
    const 安全dt = Math.min(过场参数.单帧上限秒, Math.max(0, Number(dt) || 0)) * this.时间缩放;
    this.状态.已过 += 安全dt;
    if (this.状态.已过 >= this.状态.总秒) {
      this.结束('完成');
      return;
    }
    const 当前 = this.当前节拍();
    if (!当前) return;
    this.帧号 += 1;
    const 局部秒 = this.状态.已过 - 当前.开始;
    const 结果 = this.计算机位(当前.节拍, 当前.索引, 局部秒, this.帧号);
    let 位置 = 结果.机位.位置;
    if (this.接管前 && this.状态.已过 < 过场参数.接管平滑秒) {
      const 混合 = 缓动('缓入缓出', this.状态.已过 / 过场参数.接管平滑秒);
      位置 = 插值(this.接管前.位置, 位置, 混合);
    }
    this.写出(相机, 位置, 结果.机位);
    this.更新遮罩(当前.节拍.切换 ?? '硬切', 局部秒);
  }

  更新遮罩(切换, 局部秒) {
    if (!this.遮罩节点) return;
    const 时长 = 切换时长(切换);
    const 透 = 时长 > 0 && 局部秒 < 时长 ? 切换遮罩(切换, 局部秒 / 时长) : 0;
    this.遮罩节点.classList.toggle('白闪', 切换 === '白闪' && 透 > 0);
    this.遮罩节点.style.opacity = String(透);
  }

  写出(相机, 位置, 机位点) {
    相机.position?.set?.(位置.x, 位置.y, 位置.z);
    相机.lookAt?.(机位点.注视.x, 机位点.注视.y, 机位点.注视.z);
    if (Number.isFinite(机位点.焦距)) {
      相机.fov = 机位点.焦距;
      相机.updateProjectionMatrix?.();
    }
    this.相机系统?.currentPos?.copy?.(相机.position);
    if (this.上一帧位置) this.最近跳变 = 距离(this.上一帧位置, 位置);
    this.上一帧位置 = 拷贝位置(位置);
  }

  结束(原因 = '完成') {
    if (!this.状态) {
      this.交还();
      return;
    }
    const 完成 = this.状态.完成;
    this.状态 = null;
    this.交还();
    this.帧号 = 0;
    if (完成) 完成(原因);
  }

  跳过(原因 = '跳过') {
    if (!this.状态) return;
    this.结束(原因);
  }

  中断() {
    this.结束('打断');
  }

  接管中() {
    return this.接管标志;
  }

  销毁() {
    this.结束('销毁');
    if (this.释放帧回调) this.释放帧回调();
    this.释放帧回调 = null;
    this.遮罩节点?.remove?.();
    this.提示节点?.remove?.();
    this.遮罩节点 = null;
    this.提示节点 = null;
  }
}

export function 取过场轨迹(序列, 选项 = {}) {
  if (!Array.isArray(序列) || 序列.length === 0) return Object.freeze([]);
  const 帧间隔 = Number.isFinite(选项.帧间隔) ? Number(选项.帧间隔) : 1 / 默认帧率;
  const 总秒 = 序列.reduce((和, 节拍) => 和 + 节拍秒数(节拍), 0);
  const 帧数 = Math.max(1, Math.floor(Number.isFinite(选项.帧数) ? Number(选项.帧数) : 总秒 * 默认帧率));
  const 种子 = Number.isFinite(选项.种子) ? Number(选项.种子) : 1;
  const 射线 = typeof 选项.射线检测 === 'function' ? 选项.射线检测 : () => false;
  const 主体 = 选项.主体 ?? { 位置: { x: 0, y: 0, z: 0 }, 朝向: 0 };
  const 顺序 = [];
  let 时钟 = 0;
  for (let 索引 = 0; 索引 < 序列.length; 索引 += 1) {
    顺序.push({ 节拍: 序列[索引], 索引, 开始: 时钟 });
    时钟 += 节拍秒数(序列[索引]);
  }
  const 结果 = [];
  for (let 帧 = 0; 帧 < 帧数; 帧 += 1) {
    const 时刻 = 帧 * 帧间隔;
    const 当前 = 顺序.find((项) => 时刻 < 项.开始 + 节拍秒数(项.节拍)) ?? 顺序[顺序.length - 1];
    const 目标点 = 当前.节拍.目标 === '联络人' && 选项.联络人 ? 选项.联络人 : 当前.节拍.目标 === '场景' && 选项.场景点 ? 选项.场景点 : 主体.位置;
    const 原始 = 采样机位({
      类型: 当前.节拍.类型,
      主体: 目标点,
      朝向: 主体.朝向,
      种子: 种子 * 131 + 当前.索引,
      时长: 节拍秒数(当前.节拍),
      第二主体: 选项.联络人
    }, Math.min(1, (时刻 - 当前.开始) / 节拍秒数(当前.节拍)), 帧);
    const 选中 = 选择可用机位(生成避让备选(原始, 原始.注视), 原始.注视, 射线);
    结果.push(Object.freeze({ 位置: 选中.机位.位置, 注视: 选中.机位.注视, 焦距: 选中.机位.焦距, 节拍: 当前.索引 }));
  }
  return Object.freeze(结果);
}
