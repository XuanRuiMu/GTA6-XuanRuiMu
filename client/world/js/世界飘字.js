import { 投影到屏幕 } from './画面标记.js';
import { 注册每帧回调 } from './帧回调.js';
import { 取反馈预算, 归一化通知偏好, 通知偏好存储键 } from '../../../shared/domain/反馈编排.js';
import { 解析画质档位 } from '../../../shared/domain/画质档.js';
import { 读取可访问性偏好, 有效减少动效 } from '../../../shared/domain/可访问性偏好.js';
import { 记录静默异常 } from '../../../shared/domain/静默异常.js';

const 层表 = { 下方: null, 上方: null };

const 层样式 = {
  下方: { bottom: '13%' },
  上方: { top: '15%' }
};

const 配色表 = {
  白: 'var(--外观-字-01)',
  黄: 'var(--HUD-体力色)',
  金: 'var(--HUD-奖赏金)',
  红: 'var(--HUD-血条粉)',
  蓝: 'var(--HUD-专注色)',
  白金: 'var(--HUD-白金)',
  橙: 'var(--HUD-抢车橙)',
  中性: 'var(--外观-字-01)'
};

export const 锚定飘字类名 = 'world-float-anchor';
export const 锚定最小缩放 = 0.62;
export const 锚定最大缩放 = 1.15;
export const 锚定衰减距离米 = 60;

export function 世界点有效(点) {
  return Boolean(点) && Number.isFinite(点.x) && Number.isFinite(点.y) && Number.isFinite(点.z);
}

export function 飘字缩放(距离) {
  const 米 = Number.isFinite(距离) ? Math.max(0, 距离) : 0;
  return Math.max(锚定最小缩放, Math.min(锚定最大缩放, 锚定最大缩放 - 米 / 锚定衰减距离米));
}

export function 锚定屏幕位置(世界点, 相机, 宽, 高) {
  if (!世界点有效(世界点)) return null;
  return 投影到屏幕(世界点, 相机, 宽, 高);
}

function 当前画质档() {
  try {
    const 选择 = localStorage.getItem('leonida.quality');
    const 有效 = localStorage.getItem('leonida.quality.effective');
    return 解析画质档位(选择 && 选择 !== 'auto' ? 选择 : 有效) ?? 'medium';
  } catch (错误) {
    记录静默异常('界面', '读取画质档失败', 错误, { 频控: 60 });
    return 'medium';
  }
}

function 减少动效中() {
  try {
    return 有效减少动效(读取可访问性偏好());
  } catch (错误) {
    记录静默异常('界面', '读取减少动效失败', 错误, { 频控: 60 });
    return false;
  }
}

function 取预算() {
  return 取反馈预算(当前画质档());
}

function 帮助文本开启() {
  try {
    return 归一化通知偏好(JSON.parse(localStorage.getItem(通知偏好存储键) || '{}')).帮助文本;
  } catch (错误) {
    记录静默异常('界面', '读取帮助文本开关失败', 错误, { 频控: 60 });
    return true;
  }
}

function 短字(文本) {
  return [...文本].slice(0, 6).join('');
}

const 锚定项表 = new Set();
let 锚定泵 = null;

function 取相机(相机) {
  if (相机 && typeof 相机.project === 'function') return 相机;
  return globalThis.__game?.camera ?? null;
}

export function 推进锚定项(项, 相机, 宽, 高, 现在) {
  if (!项 || !项.元素) return false;
  const 时刻 = Number.isFinite(现在) ? 现在 : 0;
  if (时刻 >= 项.到期毫秒) {
    if (typeof 项.完成 === 'function') 项.完成();
    return false;
  }
  const 取用相机 = 取相机(相机);
  const 屏幕 = 锚定屏幕位置(项.世界点, 取用相机, 宽, 高);
  if (!屏幕) {
    项.可见 = false;
    if (项.元素.style) 项.元素.style.visibility = 'hidden';
    return false;
  }
  const 距离 = 项.世界点 && 取用相机?.position && typeof 取用相机.position.distanceTo === 'function'
    ? 取用相机.position.distanceTo(项.世界点)
    : 0;
  const 缩 = 飘字缩放(距离);
  项.可见 = true;
  if (项.元素.style) {
    项.元素.style.visibility = 'visible';
    项.元素.style.transform = `translate(-50%, -50%) translate(${屏幕.x.toFixed(1)}px, ${屏幕.y.toFixed(1)}px) scale(${缩.toFixed(3)})`;
  }
  项.屏幕 = 屏幕;
  项.缩放 = 缩;
  return true;
}

export function 锚定项数量() {
  return 锚定项表.size;
}

export function 清空锚定项() {
  for (const 项 of 锚定项表) 项.元素?.remove();
  锚定项表.clear();
  if (锚定泵) { 锚定泵(); 锚定泵 = null; }
}

function 安装锚定泵() {
  if (锚定泵 || typeof window === 'undefined') return;
  锚定泵 = 注册每帧回调(() => {
    const 现在 = typeof performance === 'undefined' ? Date.now() : performance.now();
    const 宽 = window.innerWidth;
    const 高 = window.innerHeight;
    for (const 项 of [...锚定项表]) 推进锚定项(项, null, 宽, 高, 现在);
  });
}

function 建锚定项(文本, 选项, 世界点) {
  const 预算 = 取预算();
  if (预算.世界投影上限 <= 0 || 锚定项表.size >= 预算.世界投影上限) return null;
  const 项 = document.createElement('div');
  项.className = `${锚定飘字类名} world-float`;
  项.dataset.worldFloat = '锚定';
  const 强调 = 选项.强调 === true;
  const 配色 = typeof 选项.配色 === 'string' && 选项.配色 ? 选项.配色 : null;
  if (配色) 项.dataset.配色 = 配色;
  const 颜色 = 选项.颜色 || (配色 ? 配色表[配色] : null) || 'var(--外观-字-01)';
  Object.assign(项.style, {
    position: 'fixed',
    left: '0px',
    top: '0px',
    pointerEvents: 'none',
    zIndex: '60',
    whiteSpace: 'nowrap',
    fontSize: 强调 ? '26px' : '20px',
    fontWeight: 强调 ? '800' : '700',
    letterSpacing: '0.02em',
    color: 颜色,
    textShadow: '0 2px 8px var(--外观-字影)',
    visibility: 'hidden'
  });
  if (强调) {
    Object.assign(项.style, { display: 'inline-flex', alignItems: 'center', gap: '6px' });
    const 图标 = document.createElement('span');
    图标.textContent = 选项.图标 || '◈';
    Object.assign(图标.style, {
      display: 'inline-grid',
      placeItems: 'center',
      width: '20px',
      height: '20px',
      borderRadius: '50%',
      border: '1.5px solid currentColor',
      fontSize: '11px',
      fontWeight: '700'
    });
    const 字 = document.createElement('span');
    字.textContent = 短字(文本);
    项.append(图标, 字);
  } else {
    项.textContent = 文本.slice(0, 40);
  }
  const 时长 = Math.max(200, Math.min(4000, Number(选项.时长毫秒) || 1200));
  项.animate?.(
    [
      { opacity: 0, offset: 0 },
      { opacity: 1, offset: 0.18 },
      { opacity: 1, offset: 0.7 },
      { opacity: 0, offset: 1 }
    ],
    { duration: 时长, easing: 'ease-out', fill: 'forwards' }
  );
  document.body.appendChild(项);
  const 现在 = typeof performance === 'undefined' ? Date.now() : performance.now();
  const 记录 = {
    元素: 项,
    世界点: { x: 世界点.x, y: 世界点.y, z: 世界点.z },
    到期毫秒: 现在 + 时长,
    可见: false,
    完成: () => {
      锚定项表.delete(记录);
      项.remove();
      if (锚定项表.size === 0 && 锚定泵) { 锚定泵(); 锚定泵 = null; }
    }
  };
  锚定项表.add(记录);
  安装锚定泵();
  return 记录;
}

function 建层(位置) {
  const 容器 = document.createElement('div');
  容器.id = 位置 === '上方' ? 'world-float-layer-top' : 'world-float-layer';
  Object.assign(容器.style, {
    position: 'fixed',
    left: '50%',
    transform: 'translateX(-50%)',
    display: 'flex',
    flexDirection: 位置 === '上方' ? 'column' : 'column-reverse',
    alignItems: 'center',
    gap: '6px',
    pointerEvents: 'none',
    zIndex: '60',
    textAlign: 'center',
    ...层样式[位置]
  });
  document.body.appendChild(容器);
  return 容器;
}

export function 世界飘字(文本, 选项 = {}) {
  if (typeof 文本 !== 'string' || 文本.trim().length === 0) return null;
  if (typeof document === 'undefined' || !document.body) return null;
  if (选项.位置 === '下方') return null;
  if (世界点有效(选项.世界点)) return 建锚定项(文本, 选项, 选项.世界点);
  const 位置 = 选项.位置 === '上方' ? '上方' : '下方';
  const 强调 = 选项.强调 === true;
  const 副标题 = typeof 选项.副标题 === 'string' ? 选项.副标题.trim() : '';
  const 卡片 = 强调 && 位置 === '上方' && Boolean(副标题);
  if (卡片 && !帮助文本开启()) return null;
  if (!层表[位置] || !层表[位置].isConnected) 层表[位置] = 建层(位置);
  const 预算 = 取预算();
  if (层表[位置].childElementCount >= 预算.同屏条目上限) 层表[位置].firstElementChild?.remove();
  const 时长 = Number.isFinite(选项.时长毫秒) ? Math.min(6000, Math.max(600, 选项.时长毫秒)) : 2200;
  const 减少 = 减少动效中();
  const 项 = document.createElement('div');
  项.className = 强调 ? 'world-float world-float-strong' : 'world-float';
  项.dataset.worldFloat = 位置;
  if (卡片) {
    Object.assign(项.style, {
      display: 'grid',
      gridTemplateColumns: '20px auto',
      columnGap: '8px',
      rowGap: '1px',
      alignItems: 'center',
      padding: '7px 14px 7px 10px',
      borderRadius: '12px',
      background: 'var(--外观-面-62)',
      border: '1px solid var(--外观-线-39)',
      boxShadow: '0 6px 20px var(--外观-影-03)',
      backdropFilter: 'blur(3px)',
      opacity: '0',
      transform: 减少 ? 'none' : 'translateY(10px) scale(0.94)'
    });
    const 图标格 = document.createElement('span');
    图标格.textContent = 选项.图标 || '◈';
    Object.assign(图标格.style, {
      gridRow: '1 / span 2',
      display: 'grid',
      placeItems: 'center',
      width: '20px',
      height: '20px',
      borderRadius: '50%',
      background: 'var(--外观-面-92)',
      border: '1.5px solid var(--外观-线-68)',
      color: 'var(--外观-字-01)',
      fontSize: '11px',
      fontWeight: '700'
    });
    const 标题格 = document.createElement('span');
    标题格.textContent = 文本.slice(0, 60);
    Object.assign(标题格.style, {
      fontSize: '16px',
      fontWeight: '800',
      letterSpacing: '0.04em',
      color: 'var(--外观-字-64)',
      whiteSpace: 'nowrap'
    });
    const 距离格 = document.createElement('span');
    距离格.textContent = Number.isFinite(选项.距离) ? `${Math.round(选项.距离)} m` : 副标题;
    Object.assign(距离格.style, {
      fontSize: '11px',
      fontWeight: '600',
      letterSpacing: '0.08em',
      color: 'var(--外观-字-46)',
      whiteSpace: 'nowrap'
    });
    项.append(图标格, 标题格, 距离格);
  } else if (强调) {
    Object.assign(项.style, {
      display: 'inline-flex',
      alignItems: 'center',
      gap: '6px',
      fontSize: '30px',
      fontWeight: '800',
      letterSpacing: '0.06em',
      color: 'var(--外观-字-64)',
      textShadow: '0 0 18px var(--外观-字-88), 0 2px 6px var(--外观-影-05)',
      whiteSpace: 'nowrap',
      opacity: '0',
      transform: 减少 ? 'none' : 'translateY(10px) scale(0.94)'
    });
    const 图标 = document.createElement('span');
    图标.textContent = 选项.图标 || '◈';
    Object.assign(图标.style, {
      display: 'inline-grid',
      placeItems: 'center',
      width: '22px',
      height: '22px',
      borderRadius: '50%',
      border: '1.5px solid currentColor',
      fontSize: '12px',
      fontWeight: '700'
    });
    const 字 = document.createElement('span');
    字.textContent = 短字(文本);
    项.append(图标, 字);
  } else {
    项.textContent = 文本.slice(0, 120);
    Object.assign(项.style, {
      fontSize: '19px',
      fontWeight: '650',
      letterSpacing: '0.02em',
      color: 'var(--外观-字-01)',
      textShadow: '0 2px 6px var(--外观-影-12)',
      whiteSpace: 'nowrap',
      padding: '5px 14px',
      borderRadius: '999px',
      background: 'var(--外观-面-31)',
      border: '1px solid var(--外观-线-86)',
      backdropFilter: 'blur(2px)',
      opacity: '0',
      transform: 减少 ? 'none' : 'translateY(10px) scale(0.94)'
    });
  }
  层表[位置].appendChild(项);
  const 动画 = 减少
    ? [
        { opacity: 0, offset: 0 },
        { opacity: 1, offset: 0.16 },
        { opacity: 1, offset: 0.72 },
        { opacity: 0, offset: 1 }
      ]
    : [
        { opacity: 0, transform: 'translateY(14px) scale(0.92)' },
        { opacity: 1, transform: 'translateY(0) scale(1)', offset: 0.16 },
        { opacity: 1, transform: 'translateY(-6px) scale(1)', offset: 0.72 },
        { opacity: 0, transform: 'translateY(-26px) scale(0.98)' }
      ];
  const 播放 = 项.animate?.(动画, { duration: 时长, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)', fill: 'forwards' });
  if (播放) 播放.onfinish = () => 项.remove();
  else window.setTimeout(() => 项.remove(), 时长);
  return 项;
}

export function 清空世界飘字() {
  清空锚定项();
  for (const 位置 of Object.keys(层表)) {
    const 容器 = 层表[位置];
    if (容器 && 容器.isConnected) 容器.replaceChildren();
  }
}
