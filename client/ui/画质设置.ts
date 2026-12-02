export type 画质档位 = 'low' | 'medium' | 'high' | 'ultra';
export type 画质开关 = { shadows: boolean; reflections: boolean; ao: boolean; bloom: boolean };
export type 画质设置 = {
  preset: 画质档位;
  fpsLimit: number;
  toggles: 画质开关;
  settings: { renderScale: number; ssr: boolean; ao: boolean; shadows: boolean; bloom: number; maxPeds: number; maxTraffic: number };
  frameInterval: number;
};
const 预设: Record<画质档位, 画质设置['settings']> = {
  low: { renderScale: 0.6, ssr: false, ao: false, shadows: false, bloom: 0, maxPeds: 24, maxTraffic: 10 },
  medium: { renderScale: 0.85, ssr: true, ao: true, shadows: true, bloom: 0.2, maxPeds: 40, maxTraffic: 18 },
  high: { renderScale: 1, ssr: true, ao: true, shadows: true, bloom: 0.28, maxPeds: 64, maxTraffic: 28 },
  ultra: { renderScale: 1, ssr: true, ao: true, shadows: true, bloom: 0.36, maxPeds: 96, maxTraffic: 40 }
};
const 帧率选项 = [0, 30, 60, 90, 120, 144, 165, 240];
const 读取 = (key: string, fallback: string) => { try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; } };
const 写入 = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch {} };
export function 默认画质档位(): 画质档位 {
  try { return navigator.hardwareConcurrency <= 4 || matchMedia('(pointer: coarse)').matches ? 'medium' : 'high'; } catch { return 'high'; }
}
export function 计算画质设置(presetValue: 画质档位, fpsValue: number, toggleValue: 画质开关): 画质设置 {
  const base = 预设[presetValue];
  return { preset: presetValue, fpsLimit: fpsValue, toggles: { ...toggleValue }, settings: { ...base, ssr: base.ssr && toggleValue.reflections, ao: base.ao && toggleValue.ao, shadows: base.shadows && toggleValue.shadows, bloom: toggleValue.bloom ? base.bloom : 0 }, frameInterval: fpsValue > 0 ? 1000 / fpsValue : 0 };
}
function 当前设置(): 画质设置 { return 计算画质设置(preset, fpsLimit, toggles); }
let preset = 默认画质档位();
const 保存档位 = 读取('leonida.quality', '');
if (保存档位 in 预设) preset = 保存档位 as 画质档位;
const fpsValue = Number(读取('leonida.fps', '0'));
let fpsLimit = 帧率选项.includes(fpsValue) ? fpsValue : 0;
const toggles: 画质开关 = { shadows: 读取('leonida.shadows', '1') !== '0', reflections: 读取('leonida.ssr', '1') !== '0', ao: 读取('leonida.ao', '1') !== '0', bloom: 读取('leonida.bloom', '1') !== '0' };
function 应用(): void {
  const game = (window as Window & { __game?: { quality?: { 应用设置?(value: 画质设置): void } } }).__game;
  game?.quality?.应用设置?.(当前设置());
  window.dispatchEvent(new CustomEvent('leonida:quality', { detail: 当前设置() }));
}
function 保存(): void {
  写入('leonida.quality', preset); 写入('leonida.fps', String(fpsLimit));
  写入('leonida.shadows', toggles.shadows ? '1' : '0'); 写入('leonida.ssr', toggles.reflections ? '1' : '0');
  写入('leonida.ao', toggles.ao ? '1' : '0'); 写入('leonida.bloom', toggles.bloom ? '1' : '0');
  应用();
}
export function 获取画质设置(): 画质设置 { return 当前设置(); }
export function 画质输入(): { 档位: 画质档位; 帧率: number; 开关: 画质开关 } { return { 档位: preset, 帧率: fpsLimit, 开关: { ...toggles } }; }
export function 应用画质输入(输入: { 档位: string; 帧率: number; 开关: 画质开关 }): void {
  if (输入.档位 in 预设) preset = 输入.档位 as 画质档位;
  if (帧率选项.includes(输入.帧率)) fpsLimit = 输入.帧率;
  toggles.shadows = 输入.开关.shadows === true;
  toggles.reflections = 输入.开关.reflections === true;
  toggles.ao = 输入.开关.ao === true;
  toggles.bloom = 输入.开关.bloom === true;
  保存();
}
export function 初始化画质(): void {
  window.addEventListener('leonida:ready', 应用);
  应用();
}
