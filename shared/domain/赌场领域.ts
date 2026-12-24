import { 室内场所坐标表 } from './世界锚点派生.js';

export type 赌场游戏 = 'blackjack' | 'roulette' | 'slots';
export type 赌场结果 = { gameId: 赌场游戏; won: boolean; delta: number; balance: number; outcome: string; roundId: string };
export const 赌桌限额: Readonly<Record<赌场游戏, { minimum: number; maximum: number }>> = Object.freeze({ blackjack: Object.freeze({ minimum: 10, maximum: 5000 }), roulette: Object.freeze({ minimum: 10, maximum: 5000 }), slots: Object.freeze({ minimum: 10, maximum: 1000 }) });
const 赌场大厅 = 室内场所坐标表['yu-le-du-chang-da-ting'];
export const 赌场锚点 = Object.freeze({ x: 赌场大厅.锚点.x, z: 赌场大厅.锚点.z, 半径: 15 });
const 限额 = 赌桌限额;

export class 赌场领域 {
  private 序号 = 0;
  private readonly 随机: () => number;
  constructor(random: () => number = Math.random) { this.随机 = random; }
  游玩(gameId: 赌场游戏, balance: number, bet: unknown): 赌场结果 | null {
    if (!Object.hasOwn(限额, gameId) || !Number.isSafeInteger(balance) || balance < 0 || !Number.isSafeInteger(bet)) return null;
    const limit = 限额[gameId];
    const amount = bet as number;
    if (amount < limit.minimum || amount > limit.maximum || amount > balance) return null;
    if (gameId === 'blackjack') return this.二十一点(balance, amount);
    if (gameId === 'roulette') return this.轮盘(balance, amount);
    return this.老虎机(balance, amount);
  }
  private 二十一点(balance: number, bet: number): 赌场结果 {
    const player = this.抽牌();
    const dealer = this.抽牌();
    const won = player > 21 ? false : dealer > 21 || player > dealer;
    const delta = won ? bet : -bet;
    return { gameId: 'blackjack', won, delta, balance: balance + delta, outcome: won ? 'win' : 'lose', roundId: String(++this.序号) };
  }
  private 轮盘(balance: number, bet: number): 赌场结果 {
    const number = Math.floor(this.随机() * 37);
    const won = number === 0;
    const delta = won ? bet * 35 : -bet;
    return { gameId: 'roulette', won, delta, balance: balance + delta, outcome: `number:${number}`, roundId: String(++this.序号) };
  }
  private 老虎机(balance: number, bet: number): 赌场结果 {
    const roll = this.随机();
    const multiplier = roll < 0.01 ? 20 : roll < 0.06 ? 5 : roll < 0.18 ? 2 : 0;
    const delta = bet * multiplier - bet;
    return { gameId: 'slots', won: multiplier > 1, delta, balance: balance + delta, outcome: `multiplier:${multiplier}`, roundId: String(++this.序号) };
  }
  private 抽牌(): number {
    let total = 0;
    for (let index = 0; index < 2; index++) total += Math.min(10, Math.floor(this.随机() * 13) + 1);
    return total;
  }
}
