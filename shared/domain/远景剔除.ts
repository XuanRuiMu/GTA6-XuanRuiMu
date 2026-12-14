export type 远景剔除档 = {
  全显米: number;
  全隐米: number;
};

export const 消防梯远景剔除: Readonly<远景剔除档> = Object.freeze({ 全显米: 50, 全隐米: 64 });
export const 水塔远景剔除: Readonly<远景剔除档> = Object.freeze({ 全显米: 165, 全隐米: 235 });

function 取米(值: unknown): number | null {
  const 数 = Number(值);
  return Number.isFinite(数) && 数 > 0 ? 数 : null;
}

export type 远景剔除配置 = 远景剔除档 | null | undefined;

function 取距平方(档: 远景剔除配置): { 起: number; 止: number } | null {
  const 全显 = 取米(档?.全显米);
  const 全隐 = 取米(档?.全隐米);
  if (全显 === null || 全隐 === null) return null;
  return { 起: Math.min(全显, 全隐) ** 2, 止: Math.max(全显, 全隐) ** 2 };
}

export function 取远景全显平方(档: 远景剔除配置): number {
  const 区间 = 取距平方(档);
  return 区间 ? 区间.起 : 0;
}

export function 取远景全隐平方(档: 远景剔除配置): number {
  const 区间 = 取距平方(档);
  return 区间 ? 区间.止 : 0;
}

export function 远景显示系数(距平方: number, 档: 远景剔除配置): number {
  const 区间 = 取距平方(档);
  const 距 = Number(距平方);
  if (!区间 || !Number.isFinite(距) || 距 <= 0) return 1;
  if (距 <= 区间.起) return 1;
  if (距 >= 区间.止) return 0;
  const 比 = (距 - 区间.起) / (区间.止 - 区间.起);
  return 1 - 比 * 比 * (3 - 2 * 比);
}

export type 平面点 = { x: number; z: number };
export type 空间点 = { x: number; y: number; z: number };

export const 楼体分块米 = 1000;

function 取坐标(值: unknown): number | null {
  const 数 = Number(值);
  return Number.isFinite(数) ? 数 : null;
}

function 取平面距平方(甲: 平面点, 乙: 平面点): number {
  const x1 = 取坐标(甲?.x), z1 = 取坐标(甲?.z), x2 = 取坐标(乙?.x), z2 = 取坐标(乙?.z);
  if (x1 === null || z1 === null || x2 === null || z2 === null) return Infinity;
  const dx = x1 - x2, dz = z1 - z2;
  return dx * dx + dz * dz;
}

function 取空间距平方(甲: 空间点, 乙: 空间点): number {
  const y1 = 取坐标(甲?.y), y2 = 取坐标(乙?.y);
  if (y1 === null || y2 === null) return Infinity;
  const dy = y1 - y2;
  return 取平面距平方(甲, 乙) + dy * dy;
}

export function 取楼体分块键(中心: 平面点, 格边长米: number = 楼体分块米): string {
  const 边 = 取米(格边长米) ?? 楼体分块米;
  const x = 取坐标(中心?.x) ?? 0;
  const z = 取坐标(中心?.z) ?? 0;
  return Math.floor(x / 边) + ',' + Math.floor(z / 边);
}

export type 细节归属 = { 楼体索引: number; 分块键: string };

export function 归属楼体(细节中心: 平面点, 楼体中心表: readonly 平面点[], 格边长米: number = 楼体分块米): 细节归属 {
  const 表 = Array.isArray(楼体中心表) ? 楼体中心表 : [];
  let 最近 = -1;
  let 最近距平方 = Infinity;
  for (let i = 0; i < 表.length; i++) {
    const 距平方 = 取平面距平方(细节中心, 表[i]);
    if (距平方 < 最近距平方) {
      最近距平方 = 距平方;
      最近 = i;
    }
  }
  return { 楼体索引: 最近, 分块键: 最近 < 0 ? '' : 取楼体分块键(表[最近], 格边长米) };
}

export type 细节剔除参数 = { 剔除米: number; 楼体中心?: 空间点 | null };

export function 取细节剔除米(楼体剔除米: unknown, 视距米: unknown): number {
  const 楼体 = 取米(楼体剔除米);
  if (楼体 === null) return 0;
  const 视距 = 取米(视距米);
  return 视距 === null ? 楼体 : Math.min(楼体, 视距);
}

export function 是否剔除细节(相机位置: 空间点, 细节中心: 空间点, 参数: 细节剔除参数 | null | undefined): boolean {
  const 米 = 取米(参数?.剔除米);
  if (米 === null) return false;
  const 楼体中心 = 参数?.楼体中心 ?? 细节中心;
  const 阈平方 = 米 * 米;
  const 距平方 = 取空间距平方(相机位置, 楼体中心);
  if (!Number.isFinite(距平方)) return false;
  return 距平方 >= 阈平方;
}

export function 取覆盖分块键(minX: unknown, maxX: unknown, minZ: unknown, maxZ: unknown, 格边长米: number = 楼体分块米): string[] {
  const 边 = 取米(格边长米) ?? 楼体分块米;
  const x0 = 取坐标(minX), x1 = 取坐标(maxX), z0 = 取坐标(minZ), z1 = 取坐标(maxZ);
  if (x0 === null || x1 === null || z0 === null || z1 === null) return [];
  const 起X = Math.floor(Math.min(x0, x1) / 边), 止X = Math.floor(Math.max(x0, x1) / 边);
  const 起Z = Math.floor(Math.min(z0, z1) / 边), 止Z = Math.floor(Math.max(z0, z1) / 边);
  const 键: string[] = [];
  for (let gx = 起X; gx <= 止X; gx++) for (let gz = 起Z; gz <= 止Z; gz++) 键.push(gx + ',' + gz);
  return 键;
}

export type 分块可见项 = { 分块键: string; 可见: boolean };
export type 分块可见表 = ReadonlyMap<string, boolean> | Readonly<Record<string, boolean>>;

export function 汇总分块可见(项表: readonly 分块可见项[]): Map<string, boolean> {
  const 表 = new Map<string, boolean>();
  const 列表 = Array.isArray(项表) ? 项表 : [];
  for (const 项 of 列表) {
    const 键 = typeof 项?.分块键 === 'string' ? 项.分块键 : '';
    if (!键) continue;
    表.set(键, (表.get(键) ?? false) || 项.可见 === true);
  }
  return 表;
}

export function 取分块可见(表: 分块可见表 | null | undefined, 键: string): boolean | null {
  if (!表 || typeof 键 !== 'string' || !键) return null;
  let 值: unknown;
  if (typeof (表 as { get?: unknown }).get === 'function') 值 = (表 as ReadonlyMap<string, boolean>).get(键);
  else 值 = (表 as Readonly<Record<string, boolean>>)[键];
  if (值 === true) return true;
  if (值 === false) return false;
  return null;
}

export function 分块可见可信(表: 分块可见表 | null | undefined): boolean {
  if (!表) return false;
  if (typeof (表 as { keys?: unknown }).keys === 'function') return (表 as ReadonlyMap<string, boolean>).size > 0;
  return Object.keys(表 as Readonly<Record<string, boolean>>).length > 0;
}

export function 可信分块可见(表: 分块可见表 | null | undefined): 分块可见表 | null {
  return 分块可见可信(表) && 表 ? 表 : null;
}

export function 分块覆盖可见(表: 分块可见表 | null | undefined, 键表: readonly string[]): boolean {
  const 可信 = 可信分块可见(表);
  const 键s = Array.isArray(键表) ? 键表 : [];
  if (!可信 || !键s.length) return true;
  for (const 键 of 键s) if (取分块可见(可信, 键) !== false) return true;
  return false;
}

export type 分块跟随物件 = { 键表: readonly string[]; 三角形: number; 可见: boolean };
export type 分块跟随统计 = { 物件数: number; 可见数: number; 可见三角形: number; 悬空数: number; 悬空三角形: number };

export function 统计分块跟随(表: 分块可见表 | null | undefined, 物件表: readonly 分块跟随物件[]): 分块跟随统计 {
  const 列表 = Array.isArray(物件表) ? 物件表 : [];
  let 可见数 = 0, 可见三角形 = 0, 悬空数 = 0, 悬空三角形 = 0;
  for (const 物件 of 列表) {
    if (物件?.可见 !== true) continue;
    const 三角形 = Math.max(0, Number(物件.三角形) || 0);
    可见数 += 1;
    可见三角形 += 三角形;
    if (分块覆盖可见(表, 物件.键表)) continue;
    悬空数 += 1;
    悬空三角形 += 三角形;
  }
  return { 物件数: 列表.length, 可见数, 可见三角形, 悬空数, 悬空三角形 };
}

export const 细节近景米 = 80;
export const 细节远景米 = 150;
export const 细节中景保留比 = 0.5;

export type 细节距离档 = '全显' | '抽稀' | '不画';

export function 取细节距离档(距平方: number, 近景米: number = 细节近景米, 远景米: number = 细节远景米): 细节距离档 {
  const 距 = Number(距平方);
  const 近 = 取米(近景米) ?? 细节近景米;
  const 远 = Math.max(近, 取米(远景米) ?? 细节远景米);
  if (Number.isNaN(距) || 距 <= 近 * 近) return '全显';
  if (距 > 远 * 远) return '不画';
  return '抽稀';
}

export function 取细节抽稀分母(保留比: number = 细节中景保留比): number {
  const 比 = Number(保留比);
  if (!Number.isFinite(比) || 比 <= 0) return Infinity;
  if (比 >= 1) return 1;
  return Math.max(2, Math.round(1 / 比));
}

export function 细节实例保留(档: 细节距离档, 序号: number, 保留比: number = 细节中景保留比): boolean {
  if (档 === '全显') return true;
  if (档 !== '抽稀') return false;
  const 分母 = 取细节抽稀分母(保留比);
  if (!Number.isFinite(分母)) return false;
  const 序 = Math.floor(Number(序号));
  if (!Number.isFinite(序)) return true;
  const 余 = ((序 % 分母) + 分母) % 分母;
  return 余 === 0;
}

export function 需要重判批可见(表变: boolean, 剧变: boolean, 帧计数: number, 兜底帧数: number = 30): boolean {
  if (表变 === true || 剧变 === true) return true;
  const 帧 = Math.floor(Number(帧计数) || 0);
  const 兜底 = Math.max(1, Math.floor(Number(兜底帧数) || 30));
  return 帧 > 0 && 帧 % 兜底 === 0;
}

export function 需要重填细节(签名变: boolean, 剧变: boolean, 距平方: number, 冷却: number, 重填阈平方: number = 324): boolean {
  const 距 = Number(距平方), 阈 = Number(重填阈平方);
  if (签名变 !== true && !(距 >= 阈)) return false;
  if (剧变 === true) return true;
  if (签名变 !== true) return true;
  if (!(距 < 16)) return true;
  return !(Number(冷却) > 0);
}

export function 细节可见(分块: boolean | null | undefined, 相机位置: 空间点, 细节中心: 空间点, 参数: 细节剔除参数 | null | undefined): boolean {
  if (分块 === false) return false;
  return !是否剔除细节(相机位置, 细节中心, 参数);
}

export function 跟随分块可见(分块: boolean | null | undefined, 自身可见: unknown): boolean {
  if (分块 === false) return false;
  return Boolean(自身可见);
}

export type 远景物件参数 = { 剔除米: number; 半径米?: number };

export function 取远景剔除阈平方(剔除米: unknown, 半径米: unknown): number {
  const 米 = 取米(剔除米);
  if (米 === null) return Infinity;
  const 半径 = Math.max(0, 取坐标(半径米) ?? 0);
  return (米 + 半径) ** 2;
}

export function 是否剔除远景物件(相机位置: 空间点, 物件中心: 空间点, 参数: 远景物件参数): boolean {
  const 阈平方 = 取远景剔除阈平方(参数?.剔除米, 参数?.半径米);
  if (!Number.isFinite(阈平方)) return false;
  const 距平方 = 取空间距平方(相机位置, 物件中心);
  if (!Number.isFinite(距平方)) return false;
  return 距平方 >= 阈平方;
}

export type 远景楼体实例 = { 中心: 平面点; 剔除米: number; 半径米?: number };
export type 远景细节实例 = { 中心: 平面点; 细节族: string; 三角形?: number };

export type 远景剔除统计 = {
  楼体数: number;
  楼体可见: number;
  细节数: number;
  细节可见: number;
  悬空细节: number;
  悬空分块: string[];
  悬空细节块数: number;
  可见细节三角形: number;
  悬空细节三角形: number;
};

export function 统计远景剔除(
  相机位置: 空间点,
  楼体表: readonly 远景楼体实例[],
  细节表: readonly 远景细节实例[],
  格边长米: number = 楼体分块米,
  分块可见状态: 分块可见表 | null = null
): 远景剔除统计 {
  const 分块可见 = 可信分块可见(分块可见状态);
  const 楼体 = Array.isArray(楼体表) ? 楼体表 : [];
  const 细节 = Array.isArray(细节表) ? 细节表 : [];
  const 中心表 = 楼体.map((b) => ({ x: 取坐标(b?.中心?.x) ?? 0, z: 取坐标(b?.中心?.z) ?? 0 }));
  const 楼体键 = 中心表.map((c) => 取楼体分块键(c, 格边长米));
  const 可见楼体 = 楼体.map((b, i) => {
    const 米 = 取米(b?.剔除米);
    if (米 === null) return true;
    const 半径 = Math.max(0, 取坐标(b?.半径米) ?? 0);
    const 阈平方 = (米 + 半径) ** 2;
    return 取空间距平方(相机位置, { x: 中心表[i].x, y: 0, z: 中心表[i].z }) < 阈平方;
  });

  const 分块可见楼体 = new Map<string, number>();
  楼体键.forEach((键, i) => {
    分块可见楼体.set(键, (分块可见楼体.get(键) ?? 0) + (可见楼体[i] ? 1 : 0));
  });

  let 细节可见 = 0;
  let 可见细节三角形 = 0;
  const 悬空细节三角形表 = new Map<string, number>();
  const 分块距离可见细节 = new Map<string, number>();
  for (const d of 细节) {
    const 中心 = { x: 取坐标(d?.中心?.x) ?? 0, z: 取坐标(d?.中心?.z) ?? 0 };
    const 归属 = 归属楼体(中心, 中心表, 格边长米);
    const 键 = 归属.楼体索引 < 0 ? 取楼体分块键(中心, 格边长米) : 归属.分块键;
    const 参 = 归属.楼体索引 < 0 ? null : { 剔除米: 楼体[归属.楼体索引].剔除米, 楼体中心: { x: 中心表[归属.楼体索引].x, y: 0, z: 中心表[归属.楼体索引].z } };
    if (参 && 是否剔除细节(相机位置, { x: 中心.x, y: 0, z: 中心.z }, 参)) continue;
    const 三角形 = Math.max(0, Number(d?.三角形) || 0);
    分块距离可见细节.set(键, (分块距离可见细节.get(键) ?? 0) + 1);
    悬空细节三角形表.set(键, (悬空细节三角形表.get(键) ?? 0) + 三角形);
    if (取分块可见(分块可见, 键) === false) continue;
    细节可见 += 1;
    可见细节三角形 += 三角形;
  }

  const 悬空分块: string[] = [];
  let 悬空细节 = 0;
  let 悬空细节三角形 = 0;
  for (const [键, 数量] of 分块距离可见细节) {
    const 有楼体 = (分块可见楼体.get(键) ?? 0) > 0;
    const 分块有效 = 有楼体 && 取分块可见(分块可见, 键) !== false;
    if (分块有效) continue;
    悬空分块.push(键);
    悬空细节 += 数量;
    悬空细节三角形 += 悬空细节三角形表.get(键) ?? 0;
  }
  悬空分块.sort();

  return {
    楼体数: 楼体.length,
    楼体可见: 可见楼体.filter(Boolean).length,
    细节数: 细节.length,
    细节可见,
    悬空细节,
    悬空分块,
    悬空细节块数: 悬空分块.length,
    可见细节三角形,
    悬空细节三角形
  };
}
