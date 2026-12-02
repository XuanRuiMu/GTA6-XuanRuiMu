const 层表 = { 下方: null, 上方: null };

const 层样式 = {
  下方: { bottom: '13%' },
  上方: { top: '15%' }
};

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
  for (const 位置 of Object.keys(层表)) {
    const 容器 = 层表[位置];
    if (容器 && 容器.isConnected) 容器.replaceChildren();
  }
}
