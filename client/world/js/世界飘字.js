import { 投影到屏幕 } from './画面标记.js';
import { 注册每帧回调 } from './帧回调.js';

const 层表 = { 下方: null, 上方: null };

const 层样式 = {
  下方: { bottom: '13%' },
  上方: { top: '15%' }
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
  const 项 = document.createElement('div');
  项.className = `${锚定飘字类名} world-float`;
  项.dataset.worldFloat = '锚定';
  项.textContent = 文本.slice(0, 40);
  const 配色 = typeof 选项.配色 === 'string' && 选项.配色 ? 选项.配色 : null;
  if (配色) 项.dataset.配色 = 配色;
  Object.assign(项.style, {
    position: 'fixed',
    left: '0px',
    top: '0px',
    pointerEvents: 'none',
    zIndex: '60',
    whiteSpace: 'nowrap',
    fontSize: 选项.强调 === true ? '26px' : '20px',
    fontWeight: 选项.强调 === true ? '800' : '700',
    letterSpacing: '0.02em',
    color: 选项.颜色 || '#f4f8ff',
    textShadow: '0 2px 8px rgba(0,0,0,0.85)',
    visibility: 'hidden'
  });
  项.animate?.(
    [
      { opacity: 0, offset: 0 },
      { opacity: 1, offset: 0.18 },
      { opacity: 1, offset: 0.7 },
      { opacity: 0, offset: 1 }
    ],
    { duration: Math.max(600, Math.min(4000, Number(选项.时长毫秒) || 1200)), easing: 'ease-out', fill: 'forwards' }
  );
  document.body.appendChild(项);
  const 时长 = Math.max(600, Math.min(4000, Number(选项.时长毫秒) || 1200));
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
  if (世界点有效(选项.世界点)) return 建锚定项(文本, 选项, 选项.世界点);
  const 位置 = 选项.位置 === '上方' ? '上方' : '下方';
  if (!层表[位置] || !层表[位置].isConnected) 层表[位置] = 建层(位置);
  const 强调 = 选项.强调 === true;
  const 时长 = Number.isFinite(选项.时长毫秒) ? Math.min(6000, Math.max(600, 选项.时长毫秒)) : 2200;
  const 项 = document.createElement('div');
  项.className = 强调 ? 'world-float world-float-strong' : 'world-float';
  项.dataset.worldFloat = 位置;
  const 卡片 = 强调 && 位置 === '上方';
  if (卡片) {
    Object.assign(项.style, {
      display: 'grid',
      gridTemplateColumns: '20px auto',
      columnGap: '8px',
      rowGap: '1px',
      alignItems: 'center',
      padding: '7px 14px 7px 10px',
      borderRadius: '12px',
      background: 'rgba(10,12,18,0.86)',
      border: '1px solid rgba(255,206,110,0.42)',
      boxShadow: '0 6px 20px rgba(0,0,0,0.62)',
      backdropFilter: 'blur(3px)',
      opacity: '0',
      transform: 'translateY(10px) scale(0.94)'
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
      background: '#c81e55',
      border: '1.5px solid rgba(255,214,232,0.9)',
      color: '#fff',
      fontSize: '11px',
      fontWeight: '700'
    });
    const 标题格 = document.createElement('span');
    标题格.textContent = 文本.slice(0, 60);
    Object.assign(标题格.style, {
      fontSize: '16px',
      fontWeight: '800',
      letterSpacing: '0.04em',
      color: '#ffe9a8',
      whiteSpace: 'nowrap'
    });
    const 距离格 = document.createElement('span');
    距离格.textContent = Number.isFinite(选项.距离) ? `${Math.round(选项.距离)} m` : 选项.副标题 || '';
    Object.assign(距离格.style, {
      fontSize: '11px',
      fontWeight: '600',
      letterSpacing: '0.08em',
      color: 'rgba(228,236,248,0.78)',
      whiteSpace: 'nowrap'
    });
    项.append(图标格, 标题格, 距离格);
  } else {
    项.textContent = 文本.slice(0, 120);
    Object.assign(项.style, {
      fontSize: 强调 ? '30px' : '19px',
      fontWeight: 强调 ? '800' : '650',
      letterSpacing: 强调 ? '0.06em' : '0.02em',
      color: 强调 ? '#ffe9a8' : '#f4f8ff',
      textShadow: 强调 ? '0 0 18px rgba(255,196,88,0.85), 0 2px 6px rgba(0,0,0,0.75)' : '0 2px 6px rgba(0,0,0,0.8)',
      whiteSpace: 'nowrap',
      padding: '5px 14px',
      borderRadius: '999px',
      background: 强调 ? 'rgba(28,20,6,0.62)' : 'rgba(8,12,18,0.56)',
      border: 强调 ? '1px solid rgba(255,206,110,0.4)' : '1px solid rgba(180,200,225,0.16)',
      backdropFilter: 'blur(2px)',
      opacity: '0',
      transform: 'translateY(10px) scale(0.94)'
    });
  }
  层表[位置].appendChild(项);
  项.animate(
    [
      { opacity: 0, transform: 'translateY(14px) scale(0.92)' },
      { opacity: 1, transform: 'translateY(0) scale(1)', offset: 0.16 },
      { opacity: 1, transform: 'translateY(-6px) scale(1)', offset: 0.72 },
      { opacity: 0, transform: 'translateY(-26px) scale(0.98)' }
    ],
    { duration: 时长, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)', fill: 'forwards' }
  ).onfinish = () => 项.remove();
  return 项;
}

export function 清空世界飘字() {
  清空锚定项();
  for (const 位置 of Object.keys(层表)) {
    const 容器 = 层表[位置];
    if (容器 && 容器.isConnected) 容器.replaceChildren();
  }
}
