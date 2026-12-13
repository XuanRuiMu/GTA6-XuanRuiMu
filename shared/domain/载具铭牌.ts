import { 车型车种映射 } from './车库领域.js';

export type 载具铭牌 = Readonly<{
  厂牌: string;
  车型: string;
  年款: number;
}>;

const 铭牌表: Readonly<Record<string, 载具铭牌>> = Object.freeze({
  taxi: Object.freeze({ 厂牌: 'Vapid', 车型: 'Taxi', 年款: 2013 }),
  sedan: Object.freeze({ 厂牌: 'Declasse', 车型: 'Asea', 年款: 2013 }),
  suv: Object.freeze({ 厂牌: 'Obey', 车型: 'Rocoto', 年款: 2015 }),
  coupe: Object.freeze({ 厂牌: 'Übermacht', 车型: 'Sentinel', 年款: 2013 }),
  race: Object.freeze({ 厂牌: 'Grotti', 车型: 'Turismo Omaggio', 年款: 2023 }),
  pickup: Object.freeze({ 厂牌: 'Vapid', 车型: 'Sadler', 年款: 2014 }),
  van: Object.freeze({ 厂牌: 'Brute', 车型: 'Pony', 年款: 2013 }),
  minivan: Object.freeze({ 厂牌: 'Bravado', 车型: 'Youga', 年款: 2014 }),
  bus: Object.freeze({ 厂牌: 'MTL', 车型: 'City Bus', 年款: 2013 }),
  bicycle: Object.freeze({ 厂牌: 'Whippet', 车型: 'BMX', 年款: 2020 }),
  boat: Object.freeze({ 厂牌: 'Shitzu', 车型: 'Jetmax', 年款: 2016 }),
  helicopter: Object.freeze({ 厂牌: 'Buckingham', 车型: 'Maverick', 年款: 2013 }),
  plane: Object.freeze({ 厂牌: 'JoBuilt', 车型: 'Mammatus', 年款: 2017 }),
  police: Object.freeze({ 厂牌: 'Vapid', 车型: 'Police Cruiser', 年款: 2013 }),
  car: Object.freeze({ 厂牌: 'Declasse', 车型: 'Asea', 年款: 2013 })
});

export const 载具铭牌可知车型: readonly string[] = Object.freeze([...Object.keys(车型车种映射), 'car']);

export function 取载具铭牌(变体: unknown): 载具铭牌 | null {
  if (typeof 变体 !== 'string') return null;
  const 键 = 变体.trim().toLowerCase();
  if (!键) return null;
  return 铭牌表[键] ?? null;
}
