export const 出血设置存储键 = 'leonida.gore';
export const 血腥度存储键 = 'leonida.goreLevel';
export const 断肢设置存储键 = 'leonida.dismemberment';
export const 血腥度上限 = 3;

export function 夹血腥度(值: unknown): number {
  const 数 = Number(值);
  return Number.isFinite(数) ? Math.max(0, Math.min(血腥度上限, Math.round(数))) : 血腥度上限;
}
