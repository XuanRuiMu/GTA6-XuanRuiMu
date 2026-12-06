export type 船只手感参数 = {
  最高速度: number;
  加速每秒: number;
  阻力每秒: number;
  最小速度: number;
  输入步长秒: number;
  滑行起始毫秒: number;
  滑行距离米: number;
  倒车速度比: number;
};

export const 船只手感_待校准: Readonly<船只手感参数> = Object.freeze({
  最高速度: 18,
  加速每秒: 7,
  阻力每秒: 0.6,
  最小速度: 0.25,
  输入步长秒: 0.025,
  滑行起始毫秒: 150,
  滑行距离米: 30,
  倒车速度比: 0.35
});

export function 推进船只速度(当前速度: number, 有油门: boolean, 步长秒: number): number {
  const 现 = Number.isFinite(当前速度) ? Math.max(0, Math.min(船只手感_待校准.最高速度, 当前速度)) : 0;
  const 步 = Number.isFinite(步长秒) && 步长秒 > 0 ? Math.min(0.1, 步长秒) : 船只手感_待校准.输入步长秒;
  if (有油门) return Math.min(船只手感_待校准.最高速度, 现 + 船只手感_待校准.加速每秒 * 步);
  const 减 = 现 * 船只手感_待校准.阻力每秒 * 步;
  return 现 - 减 < 船只手感_待校准.最小速度 ? 0 : 现 - 减;
}

export function 滑行船只速度(当前速度: number, 步长秒: number): number {
  const 现 = Number.isFinite(当前速度) ? Math.max(0, 当前速度) : 0;
  const 步 = Number.isFinite(步长秒) && 步长秒 > 0 ? 步长秒 : 船只手感_待校准.输入步长秒;
  const 减 = 现 * 船只手感_待校准.阻力每秒 * 步;
  return 现 - 减 < 船只手感_待校准.最小速度 ? 0 : 现 - 减;
}

export function 推算滑行距离(初速 = 船只手感_待校准.最高速度): number {
  let 速 = Math.max(0, Number.isFinite(初速) ? 初速 : 0);
  let 距 = 0;
  const 步 = 船只手感_待校准.输入步长秒;
  for (let 帧 = 0; 帧 < 2000 && 速 > 0; 帧 += 1) {
    距 += 速 * 步;
    速 = 滑行船只速度(速, 步);
  }
  return 距;
}
