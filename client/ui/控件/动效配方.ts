export type 缓动曲线 = [number, number, number, number];

export type 弹簧参数 = {
  type: 'spring';
  stiffness: number;
  damping: number;
  restDelta?: number;
  restSpeed?: number;
  bounce?: number;
};

export type 过渡参数 = {
  duration: number;
  ease: 缓动曲线;
};

export const 缓动 = {
  标准: [0.25, 0.1, 0.25, 1],
  柔和: [0.215, 0.61, 0.355, 1],
  出场: [0.23, 1, 0.32, 1],
  离场: [0, 0, 0.58, 1],
  入场: [0.25, 0.1, 0.35, 1],
  填充: [0.4, 0, 0.2, 1]
} satisfies Record<string, 缓动曲线>;

export const 弹簧 = {
  选中: { type: 'spring', stiffness: 300, damping: 30 },
  滑动: { type: 'spring', stiffness: 300, damping: 35, restDelta: 0.01 },
  高度: { type: 'spring', stiffness: 300, damping: 30, bounce: 0, restDelta: 0.01 },
  滑块: { type: 'spring', stiffness: 300, damping: 25 },
  滑杆: { type: 'spring', stiffness: 400, damping: 32 },
  按压: { type: 'spring', stiffness: 550, damping: 30, restSpeed: 10 },
  弹窗: { type: 'spring', stiffness: 150, damping: 25 },
  提示: { type: 'spring', stiffness: 280, damping: 24 }
} satisfies Record<string, 弹簧参数>;

export const 过渡 = {
  颜色: { duration: 200, ease: 缓动.标准 },
  面板进: { duration: 300, ease: 缓动.入场 },
  面板退: { duration: 150, ease: 缓动.离场 },
  淡入: { duration: 200, ease: 缓动.出场 },
  菜单: { duration: 220, ease: 缓动.柔和 },
  遮罩: { duration: 400, ease: 缓动.柔和 },
  勾选: { duration: 500, ease: 缓动.离场 },
  取消勾选: { duration: 500, ease: 缓动.离场 },
  下拉进: { duration: 200, ease: 缓动.出场 },
  下拉退: { duration: 160, ease: 缓动.离场 },
  填充: { duration: 300, ease: 缓动.填充 }
} satisfies Record<string, 过渡参数>;
