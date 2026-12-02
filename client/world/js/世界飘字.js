let 层 = null;

function 建层() {
  const 容器 = document.createElement('div');
  容器.id = 'world-float-layer';
  Object.assign(容器.style, {
    position: 'fixed',
    left: '50%',
    bottom: '24%',
    transform: 'translateX(-50%)',
    display: 'flex',
    flexDirection: 'column-reverse',
    alignItems: 'center',
    gap: '6px',
    pointerEvents: 'none',
    zIndex: '60',
    textAlign: 'center'
  });
  document.body.appendChild(容器);
  return 容器;
}

export function 世界飘字(文本, 选项 = {}) {
  if (typeof 文本 !== 'string' || 文本.trim().length === 0) return null;
  if (typeof document === 'undefined' || !document.body) return null;
  if (!层 || !层.isConnected) 层 = 建层();
  const 强调 = 选项.强调 === true;
  const 时长 = Number.isFinite(选项.时长毫秒) ? Math.min(6000, Math.max(600, 选项.时长毫秒)) : 2200;
  const 项 = document.createElement('div');
  项.className = 强调 ? 'world-float world-float-strong' : 'world-float';
  项.textContent = 文本.slice(0, 120);
  Object.assign(项.style, {
    fontSize: 强调 ? '30px' : '19px',
    fontWeight: 强调 ? '800' : '650',
    letterSpacing: 强调 ? '0.06em' : '0.02em',
    color: 强调 ? '#ffe9a8' : '#f4f8ff',
    textShadow: 强调 ? '0 0 18px rgba(255,196,88,0.85), 0 2px 6px rgba(0,0,0,0.75)' : '0 2px 6px rgba(0,0,0,0.8)',
    whiteSpace: 'nowrap',
    opacity: '0',
    transform: 'translateY(10px) scale(0.94)'
  });
  层.appendChild(项);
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
  if (层 && 层.isConnected) 层.replaceChildren();
}
